import { Telegraf, Markup, Context } from 'telegraf';
import { storage } from './storage';

// Initialize bot if token is present
const token = process.env.TELEGRAM_BOT_TOKEN;
const channel = process.env.REQUIRED_CHANNEL; // e.g. "@mychannel"

export const bot = token ? new Telegraf(token) : null;

if (!bot) {
  console.warn("TELEGRAM_BOT_TOKEN not set. Bot will not start.");
} else {
  // Middleware: Check subscription
  bot.use(async (ctx, next) => {
    if (!channel || !ctx.from) return next();
    
    // Skip for private chats with admin commands if needed, strictly check for movie usage
    // For now, check everyone except when they are running start (to allow start message)
    if (ctx.message && 'text' in ctx.message && ctx.message.text?.startsWith('/start')) return next();

    try {
      const member = await ctx.telegram.getChatMember(channel, ctx.from.id);
      if (['left', 'kicked'].includes(member.status)) {
        return ctx.reply(`Botdan foydalanish uchun kanalimizga obuna bo'ling: ${channel}`, 
          Markup.inlineKeyboard([
            Markup.button.url("Kanalga o'tish", `https://t.me/${channel.replace('@', '')}`),
            Markup.button.callback("Obuna bo'ldim ✅", "check_sub")
          ])
        );
      }
    } catch (e) {
      console.error("Channel check failed:", e);
    }
    return next();
  });

  bot.action("check_sub", async (ctx) => {
    if (!channel || !ctx.from) return;
    try {
      const member = await ctx.telegram.getChatMember(channel, ctx.from.id);
      if (['left', 'kicked'].includes(member.status)) {
        return ctx.answerCbQuery("Siz hali kanalga obuna bo'lmadingiz!", { show_alert: true });
      }
      await ctx.deleteMessage();
      await ctx.reply("Obuna tasdiqlandi! Endi kino kodini yoki nomini yuboring.");
    } catch (e) {
      ctx.answerCbQuery("Xatolik yuz berdi.");
    }
  });

  bot.start(async (ctx) => {
    if (!ctx.from) return;
    await storage.createOrUpdateTelegramUser({
      telegramId: ctx.from.id.toString(),
      username: ctx.from.username,
      firstName: ctx.from.first_name
    });
    ctx.reply("Assalomu alaykum! Kino botiga xush kelibsiz. \nKino kodini yoki nomini yuboring.");
  });

  bot.on('text', async (ctx) => {
    if (!ctx.from) return;
    const text = ctx.message.text.trim();
    
    // Ignore commands
    if (text.startsWith('/')) return;

    // Determine type: Code if it matches pattern (e.g. A102), else Name
    // Assuming code is alphanumeric, short, no spaces usually, but let's say if length < 10 and starts with Letter + Number?
    // Let's rely on simple heuristic: If user sends exact code match, it's a code. 
    // Or if it looks like "A102"
    
    let movie = await storage.getMovieByCode(text);
    let type: 'code' | 'name' = 'code';

    if (!movie) {
      // Try search by name
      type = 'name';
      const movies = await storage.getMovies(text);
      if (movies.length > 0) {
        // If multiple found, show list or top one? 
        // Let's show top 5 results as buttons if multiple
        if (movies.length === 1) {
          movie = movies[0];
        } else {
          // Show list
          const buttons = movies.slice(0, 5).map(m => Markup.button.callback(`${m.code} - ${m.title}`, `movie_${m.id}`));
          await storage.logSearch({
            telegramId: ctx.from.id.toString(),
            query: text,
            type: 'name',
            found: true
          });
          return ctx.reply("Natijalar:", Markup.inlineKeyboard(buttons, { columns: 1 }));
        }
      }
    }

    // Log the search
    await storage.logSearch({
      telegramId: ctx.from.id.toString(),
      query: text,
      type: type,
      found: !!movie
    });

    if (movie) {
      await sendMovie(ctx, movie);
    } else {
      ctx.reply("Kino topilmadi 😔. Kodni yoki nomni to'g'ri yozganingizga ishonch hosil qiling.");
    }
  });

  bot.action(/movie_(\d+)/, async (ctx) => {
    const id = parseInt(ctx.match[1]);
    const movie = await storage.getMovie(id);
    if (movie) {
      await sendMovie(ctx, movie);
    } else {
      ctx.answerCbQuery("Kino topilmadi");
    }
  });

  // Inline Query
  bot.on('inline_query', async (ctx) => {
    const query = ctx.inlineQuery.query;
    if (!query) return;

    const movies = await storage.getMovies(query);
    const results = movies.slice(0, 10).map(m => ({
      type: 'article',
      id: m.id.toString(),
      title: `${m.code} - ${m.title} (${m.year})`,
      description: "Tomosha qilish uchun bosing",
      input_message_content: {
        message_text: `🎬 ${m.title}\nKod: ${m.code}`
      },
      reply_markup: {
        inline_keyboard: [
          [Markup.button.url("🎬 Tomosha qilish", m.watchLink)],
          ...(m.downloadLink ? [[Markup.button.url("⬇️ Yuklab olish", m.downloadLink)]] : [])
        ]
      }
    }));

    // @ts-ignore
    ctx.answerInlineQuery(results);
  });
}

async function sendMovie(ctx: Context, movie: Movie) {
  const caption = `🎬 <b>${movie.title}</b> (${movie.year})\n\n🔑 Kod: <code>${movie.code}</code>\n\n🤖 @${ctx.botInfo?.username}`;
  const buttons = [
    Markup.button.url("🎬 Tomosha qilish", movie.watchLink)
  ];
  if (movie.downloadLink) {
    buttons.push(Markup.button.url("⬇️ Yuklab olish", movie.downloadLink));
  }

  await ctx.replyWithHTML(caption, Markup.inlineKeyboard(buttons.map(b => [b])));
}
