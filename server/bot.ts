import { Telegraf, Markup, Context } from 'telegraf';
import { storage } from './storage';
import { type Movie } from "@shared/schema";

// Initialize bot if token is present
const token = process.env.TELEGRAM_BOT_TOKEN;

export const bot = token ? new Telegraf(token) : null;

if (!bot) {
  console.warn("TELEGRAM_BOT_TOKEN not set. Bot will not start.");
} else {
  // Middleware: Check subscription
  bot.use(async (ctx, next) => {
    if (!ctx.from) return next();
    
    // Skip for start command
    if (ctx.message && 'text' in ctx.message && ctx.message.text?.startsWith('/start')) return next();
    
    // Admin commands are exempt
    if (ctx.message && 'text' in ctx.message && ctx.message.text?.startsWith('/panel')) return next();

    try {
      const channels = await storage.getMandatoryChannels();
      if (channels.length === 0) return next();

      const unsubscribedChannels = [];
      for (const channel of channels) {
        try {
          const member = await ctx.telegram.getChatMember(channel.channelId, ctx.from.id);
          if (['left', 'kicked'].includes(member.status)) {
            unsubscribedChannels.push(channel);
          }
        } catch (e) {
          console.error(`Check failed for ${channel.channelId}:`, e);
          // If bot is not admin in channel, skip it or handle error
        }
      }

      if (unsubscribedChannels.length > 0) {
        const buttons = unsubscribedChannels.map(c => [Markup.button.url(c.title, c.inviteLink)]);
        // @ts-ignore
        buttons.push([Markup.button.callback("Obuna bo'ldim ✅", "check_sub")]);
        
        const text = `Botdan foydalanish uchun quyidagi kanallarga obuna bo'ling:`;
        return ctx.reply(text, Markup.inlineKeyboard(buttons));
      }
    } catch (e) {
      console.error("Multi-channel check failed:", e);
    }
    return next();
  });

  bot.action("check_sub", async (ctx) => {
    if (!ctx.from) return;
    try {
      const channels = await storage.getMandatoryChannels();
      const unsubscribedChannels = [];
      for (const channel of channels) {
        try {
          const member = await ctx.telegram.getChatMember(channel.channelId, ctx.from.id);
          if (['left', 'kicked'].includes(member.status)) {
            unsubscribedChannels.push(channel);
          }
        } catch (e) {
          console.error(`Check failed for ${channel.channelId}:`, e);
        }
      }

      if (unsubscribedChannels.length === 0) {
        await ctx.deleteMessage();
        return ctx.reply("Barcha kanallarga obuna tasdiqlandi! Endi kino kodini yoki nomini yuboring.");
      } else {
        return ctx.answerCbQuery("Siz hali barcha kanallarga obuna bo'lmadingiz!", { show_alert: true });
      }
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

  // Admin list - for now hardcoded or can be from env
  const ADMIN_IDS = [1259039376]; // User should replace this with their ID

  const isAdmin = (ctx: Context) => {
    return ctx.from && ADMIN_IDS.includes(ctx.from.id);
  };

  bot.command('panel', async (ctx) => {
    if (!isAdmin(ctx)) return;
    ctx.reply("Admin panelga xush kelibsiz:", Markup.inlineKeyboard([
      [Markup.button.callback("📊 Statistika", "admin_stats")],
      [Markup.button.callback("🎬 Kino qo'shish", "admin_add_movie")],
      [Markup.button.callback("📢 Xabar yuborish", "admin_broadcast")],
      [Markup.button.callback("📺 Majburiy obuna", "admin_channels")]
    ]));
  });

  bot.action("admin_channels", async (ctx) => {
    if (!isAdmin(ctx)) return;
    const channels = await storage.getMandatoryChannels();
    let text = "📺 <b>Majburiy obuna kanallari:</b>\n\n";
    if (channels.length === 0) text += "Hali kanallar qo'shilmagan.";
    else {
      channels.forEach((c, i) => {
        text += `${i + 1}. ${c.title} (${c.channelId})\n`;
      });
    }
    
    const buttons = [
      [Markup.button.callback("➕ Kanal qo'shish", "admin_add_channel")],
      [Markup.button.callback("➖ Kanal o'chirish", "admin_delete_channel")],
      [Markup.button.callback("⬅️ Orqaga", "admin_main")]
    ];
    
    ctx.editMessageText(text, { parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
    ctx.answerCbQuery();
  });

  bot.action("admin_add_channel", async (ctx) => {
    if (!isAdmin(ctx)) return;
    ctx.replyWithHTML("Kanal qo'shish uchun format:\n\n<code>ID | NOMI | LINK</code>\n\nMisol:\n<code>@mychannel | My Channel | https://t.me/mychannel</code>");
    ctx.answerCbQuery();
  });

  bot.action("admin_delete_channel", async (ctx) => {
    if (!isAdmin(ctx)) return;
    const channels = await storage.getMandatoryChannels();
    const buttons = channels.map(c => [Markup.button.callback(`❌ ${c.title}`, `del_chan_${c.id}`)]);
    buttons.push([Markup.button.callback("⬅️ Orqaga", "admin_channels")]);
    ctx.editMessageText("O'chirish uchun kanalni tanlang:", Markup.inlineKeyboard(buttons));
    ctx.answerCbQuery();
  });

  bot.action(/del_chan_(\d+)/, async (ctx) => {
    if (!isAdmin(ctx)) return;
    const id = parseInt(ctx.match[1]);
    await storage.deleteMandatoryChannel(id);
    ctx.answerCbQuery("Kanal o'chirildi");
    // Return to channels list
    const channels = await storage.getMandatoryChannels();
    let text = "📺 <b>Majburiy obuna kanallari:</b>\n\n";
    if (channels.length === 0) text += "Hali kanallar qo'shilmagan.";
    else {
      channels.forEach((c, i) => {
        text += `${i + 1}. ${c.title} (${c.channelId})\n`;
      });
    }
    const buttons = [
      [Markup.button.callback("➕ Kanal qo'shish", "admin_add_channel")],
      [Markup.button.callback("➖ Kanal o'chirish", "admin_delete_channel")],
      [Markup.button.callback("⬅️ Orqaga", "admin_main")]
    ];
    ctx.editMessageText(text, { parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
  });

  bot.action("admin_stats", async (ctx) => {
    if (!isAdmin(ctx)) return;
    const stats = await storage.getStats();
    const text = `📊 <b>Statistika:</b>\n\n` +
                 `👥 Jami foydalanuvchilar: ${stats.totalUsers}\n` +
                 `🎬 Jami kinolar: ${stats.totalMovies}\n` +
                 `🔍 Jami qidiruvlar: ${stats.totalSearches}`;
    ctx.editMessageText(text, { parse_mode: 'HTML', ...Markup.inlineKeyboard([
      [Markup.button.callback("⬅️ Orqaga", "admin_main")]
    ]) });
    ctx.answerCbQuery();
  });

  bot.action("admin_main", async (ctx) => {
    if (!isAdmin(ctx)) return;
    ctx.editMessageText("Admin panelga xush kelibsiz:", Markup.inlineKeyboard([
      [Markup.button.callback("📊 Statistika", "admin_stats")],
      [Markup.button.callback("🎬 Kino qo'shish", "admin_add_movie")],
      [Markup.button.callback("📢 Xabar yuborish", "admin_broadcast")]
    ]));
    ctx.answerCbQuery();
  });

  bot.action("admin_add_movie", async (ctx) => {
    if (!isAdmin(ctx)) return;
    ctx.replyWithHTML("Kino qo'shish uchun quyidagi formatda yuboring:\n\n<code>KOD | NOMI | YILI | KO'RISH_LINKI | YUKLAB_OLISH_LINKI</code>\n\nMisol:\n<code>A102 | Qasoskorlar | 2019 | https://... | https://...</code>");
    ctx.answerCbQuery();
  });

  bot.on('text', async (ctx) => {
    if (!ctx.from) return;
    const text = ctx.message.text.trim();
    
    // Admin movie adding logic
    if (isAdmin(ctx) && text.includes('|')) {
      const parts = text.split('|').map(p => p.trim());
      
      // Check if it's a channel adding
      if (parts[0].startsWith('@') && parts.length === 3) {
        try {
          await storage.createMandatoryChannel({
            channelId: parts[0],
            title: parts[1],
            inviteLink: parts[2]
          });
          return ctx.reply("✅ Kanal muvaffaqiyatli qo'shildi!");
        } catch (e) {
          return ctx.reply("❌ Xatolik! Kanal allaqachon mavjud bo'lishi mumkin.");
        }
      }

      // Movie adding
      if (parts.length >= 4) {
        try {
          await storage.createMovie({
            code: parts[0],
            title: parts[1],
            year: parseInt(parts[2]),
            watchLink: parts[3],
            downloadLink: parts[4] || null
          });
          return ctx.reply("✅ Kino muvaffaqiyatli qo'shildi!");
        } catch (e) {
          return ctx.reply("❌ Xatolik! Kod band bo'lishi mumkin.");
        }
      }
    }
    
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

  // Multi-channel unsubscription checker (Interval)
  setInterval(async () => {
    if (!bot) return;
    try {
      const channels = await storage.getMandatoryChannels();
      if (channels.length === 0) return;
      
      const users = await storage.getAllTelegramUsers();
      for (const user of users) {
        if (!user.isSubscribed) continue;

        const unsubscribed = [];
        for (const channel of channels) {
          try {
            const member = await bot.telegram.getChatMember(channel.channelId, parseInt(user.telegramId));
            if (['left', 'kicked'].includes(member.status)) {
              unsubscribed.push(channel);
            }
          } catch (e) {
            // Probably bot not admin or user never started
          }
        }

        if (unsubscribed.length > 0) {
          const channelList = unsubscribed.map(c => `• ${c.title}`).join('\n');
          const buttons = unsubscribed.map(c => [Markup.button.url(c.title, c.inviteLink)]);
          // @ts-ignore
          buttons.push([Markup.button.callback("Obuna bo'ldim ✅", "check_sub")]);
          
          try {
            await bot.telegram.sendMessage(user.telegramId, 
              `⚠️ <b>Hurmatli foydalanuvchi!</b>\n\nSiz quyidagi majburiy kanallardan chiqib ketdingiz:\n${channelList}\n\nBotdan foydalanishda davom etish uchun qayta obuna bo'ling.`,
              { parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) }
            );
          } catch (e) {
            // User might have blocked the bot
          }
        }
      }
    } catch (e) {
      console.error("Unsubscription check interval error:", e);
    }
  }, 1000 * 60 * 60); // Check every hour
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
