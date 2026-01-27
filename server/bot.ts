import { Telegraf, Markup, Context, Scenes, session } from 'telegraf';
import { storage } from './storage';
import { type Movie, type InsertMovie, type InsertMandatoryChannel } from "@shared/schema";

interface MovieSession extends Scenes.SceneSessionData {
  movieData: Partial<InsertMovie>;
  channelData: Partial<InsertMandatoryChannel>;
  broadcastData: {
    target?: 'all' | 'single';
    type?: 'simple' | 'forward';
    userId?: string;
  };
  setting_step?: 'trailer' | 'movie';
}

interface MyContext extends Context {
  session: MovieSession;
  scene: Scenes.SceneContextScene<MyContext, MovieSession>;
}

// Scenes setup
const addMovieScene = new Scenes.BaseScene<MyContext>('add_movie');

addMovieScene.enter((ctx) => {
  ctx.session.movieData = {};
  ctx.reply("Kino qo'shish boshlandi. Birinchi bo'lib kino uchun triller (video) yoki rasm yuboring:");
});

addMovieScene.on(['video', 'photo'], (ctx) => {
  if ('video' in ctx.message) {
    ctx.session.movieData.trailer = ctx.message.video.file_id;
  } else if ('photo' in ctx.message) {
    ctx.session.movieData.image = ctx.message.photo[ctx.message.photo.length - 1].file_id;
  }
  ctx.reply("Kino nomini yuboring:");
  return ctx.scene.enter('add_movie_title');
});

const addMovieTitle = new Scenes.BaseScene<MyContext>('add_movie_title');
addMovieTitle.on('text', (ctx) => {
  ctx.session.movieData.title = ctx.message.text;
  ctx.reply("Kino ishlab chiqarilgan davlatni yuboring:");
  return ctx.scene.enter('add_movie_country');
});

const addMovieCountry = new Scenes.BaseScene<MyContext>('add_movie_country');
addMovieCountry.on('text', (ctx) => {
  ctx.session.movieData.country = ctx.message.text;
  ctx.reply("Kino yili (masalan: 2024) yuboring:");
  return ctx.scene.enter('add_movie_year');
});

const addMovieYear = new Scenes.BaseScene<MyContext>('add_movie_year');
addMovieYear.on('text', (ctx) => {
  const year = parseInt(ctx.message.text);
  if (isNaN(year)) return ctx.reply("Yilni son ko'rinishida yuboring:");
  ctx.session.movieData.year = year;
  ctx.reply("Kino tili (masalan: O'zbek tili) yuboring:");
  return ctx.scene.enter('add_movie_lang');
});

const addMovieLang = new Scenes.BaseScene<MyContext>('add_movie_lang');
addMovieLang.on('text', (ctx) => {
  ctx.session.movieData.language = ctx.message.text;
  ctx.reply("Kino haqida qisqacha ma'lumot yuboring:");
  return ctx.scene.enter('add_movie_desc');
});

const addMovieDesc = new Scenes.BaseScene<MyContext>('add_movie_desc');
addMovieDesc.on('text', (ctx) => {
  ctx.session.movieData.description = ctx.message.text;
  ctx.reply("Kino kodini yuboring (masalan: A105):");
  return ctx.scene.enter('add_movie_code');
});

const addMovieCode = new Scenes.BaseScene<MyContext>('add_movie_code');
addMovieCode.on('text', (ctx) => {
  ctx.session.movieData.code = ctx.message.text;
  ctx.reply("Endi kinoning to'liq qismini (video) yuboring:");
  return ctx.scene.enter('add_movie_file');
});

const addMovieFile = new Scenes.BaseScene<MyContext>('add_movie_file');
addMovieFile.on('video', async (ctx) => {
  ctx.session.movieData.movieFile = ctx.message.video.file_id;
  
  const m = ctx.session.movieData;
  const summary = `🎬 <b>Ma'lumotlar tekshiruvi:</b>\n\n` +
    `Nomi: ${m.title}\n` +
    `Yili: ${m.year}\n` +
    `Davlat: ${m.country}\n` +
    `Til: ${m.language}\n` +
    `Kod: ${m.code}\n\n` +
    `Ma'lumot: ${m.description}\n\n` +
    `Shu ma'lumotlar to'g'rimi?`;

  await ctx.replyWithHTML(summary, Markup.inlineKeyboard([
    [Markup.button.callback("Ha ✅", "confirm_save_movie"), Markup.button.callback("Yo'q ❌", "cancel_movie")]
  ]));
});

// Channel Scenes
const addChannelScene = new Scenes.BaseScene<MyContext>('add_channel');
addChannelScene.enter((ctx) => {
  ctx.session.channelData = {};
  ctx.reply("Kanal nomini yuboring (masalan: Shaxsiy Blog):");
});
addChannelScene.on('text', (ctx) => {
  ctx.session.channelData.title = ctx.message.text;
  ctx.reply("Kanal havolasini yuboring (masalan: https://t.me/...):");
  return ctx.scene.enter('add_channel_link');
});

const addChannelLink = new Scenes.BaseScene<MyContext>('add_channel_link');
addChannelLink.on('text', (ctx) => {
  ctx.session.channelData.inviteLink = ctx.message.text;
  ctx.reply("Kanal ID'sini yuboring (masalan: @kanal yoki -100...):");
  return ctx.scene.enter('add_channel_id');
});

const addChannelId = new Scenes.BaseScene<MyContext>('add_channel_id');
addChannelId.on('text', async (ctx) => {
  ctx.session.channelData.channelId = ctx.message.text;
  try {
    // @ts-ignore
    await storage.createMandatoryChannel(ctx.session.channelData);
    ctx.reply("✅ Kanal majburiy obuna ro'yxatiga qo'shildi!");
  } catch (e) {
    ctx.reply("❌ Xatolik yuz berdi kanalni saqlashda.");
  }
  return ctx.scene.leave();
});

// Broadcast Scenes
const broadcastTargetScene = new Scenes.BaseScene<MyContext>('broadcast_target');
broadcastTargetScene.enter((ctx) => {
  ctx.reply("Xabar yuborish bo'limi:", Markup.inlineKeyboard([
    [Markup.button.callback("👤 Bitta foydalanuvchiga", "target_single")],
    [Markup.button.callback("👥 Barcha foydalanuvchilarga", "target_all")],
    [Markup.button.callback("⬅️ Orqaga", "admin_main")]
  ]));
});

broadcastTargetScene.action("target_single", (ctx) => {
  ctx.session.broadcastData = { target: 'single' };
  ctx.reply("Foydalanuvchi Telegram ID sini yuboring:");
  return ctx.scene.enter('broadcast_user_id');
});

broadcastTargetScene.action("target_all", (ctx) => {
  ctx.session.broadcastData = { target: 'all' };
  ctx.reply("Yuborish turini tanlang:", Markup.inlineKeyboard([
    [Markup.button.callback("📝 Oddiy xabar", "type_simple"), Markup.button.callback("↪️ Forward", "type_forward")],
    [Markup.button.callback("⬅️ Orqaga", "admin_broadcast")]
  ]));
  ctx.answerCbQuery();
  return ctx.scene.enter('broadcast_type_selection');
});

const broadcastUserId = new Scenes.BaseScene<MyContext>('broadcast_user_id');
broadcastUserId.on('text', (ctx) => {
  ctx.session.broadcastData.userId = ctx.message.text;
  ctx.reply("Yuborish turini tanlang:", Markup.inlineKeyboard([
    [Markup.button.callback("📝 Oddiy xabar", "type_simple"), Markup.button.callback("↪️ Forward", "type_forward")],
    [Markup.button.callback("⬅️ Orqaga", "admin_broadcast")]
  ]));
  return ctx.scene.enter('broadcast_type_selection');
});

const broadcastTypeSelection = new Scenes.BaseScene<MyContext>('broadcast_type_selection');
broadcastTypeSelection.action("type_simple", (ctx) => {
  ctx.session.broadcastData.type = 'simple';
  ctx.reply("Xabarni yuboring (matn, rasm, video...):");
  ctx.answerCbQuery();
  return ctx.scene.enter('broadcast_content');
});

broadcastTypeSelection.action("type_forward", (ctx) => {
  ctx.session.broadcastData.type = 'forward';
  ctx.reply("Forward qilinadigan xabarni yuboring:");
  ctx.answerCbQuery();
  return ctx.scene.enter('broadcast_content');
});

const broadcastContent = new Scenes.BaseScene<MyContext>('broadcast_content');
broadcastContent.on('message', async (ctx) => {
  const data = ctx.session.broadcastData;
  const users = data.target === 'all' 
    ? await storage.getAllTelegramUsers() 
    : [{ telegramId: data.userId }];

  let success = 0;
  let fail = 0;

  for (const user of users) {
    if (!user.telegramId) continue;
    try {
      if (data.type === 'forward') {
        await ctx.telegram.forwardMessage(user.telegramId, ctx.chat!.id, ctx.message.message_id);
      } else {
        await ctx.telegram.copyMessage(user.telegramId, ctx.chat!.id, ctx.message.message_id);
      }
      success++;
    } catch (e) {
      fail++;
    }
  }

  ctx.reply(`Xabar yuborish yakunlandi:\n✅ Muvaffaqiyatli: ${success}\n❌ Xatolik: ${fail}`);
  return ctx.scene.leave();
});

// Initialize bot if token is present
const token = process.env.TELEGRAM_BOT_TOKEN;

export const bot = token ? new Telegraf<MyContext>(token) : null;

if (!bot) {
  console.warn("TELEGRAM_BOT_TOKEN not set. Bot will not start.");
} else {
  const stage = new Scenes.Stage<MyContext>([
    addMovieScene, addMovieTitle, addMovieCountry, addMovieYear, 
    addMovieLang, addMovieDesc, addMovieCode, addMovieFile,
    addChannelScene, addChannelLink, addChannelId,
    broadcastTargetScene, broadcastUserId, broadcastTypeSelection, broadcastContent
  ]);
  bot.use(session());
  bot.use(stage.middleware());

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
    
    // Create/update user
    await storage.createOrUpdateTelegramUser({
      telegramId: ctx.from.id.toString(),
      username: ctx.from.username,
      firstName: ctx.from.first_name
    });

    // Handle deep links (e.g., /start A105)
    const payload = ctx.payload;
    if (payload) {
      const movie = await storage.getMovieByCode(payload);
      if (movie) {
        await sendMovie(ctx, movie);
        return;
      }
    }

    ctx.reply("Assalomu alaykum! Kino botiga xush kelibsiz. \nKino kodini yoki nomini yuboring.");
  });

  // Admin list
  const ADMIN_IDS = [1259039376]; 

  const isAdmin = (ctx: MyContext) => {
    return ctx.from && ADMIN_IDS.includes(ctx.from.id);
  };

  bot.command('panel', async (ctx) => {
    if (!isAdmin(ctx)) return;
    const text = "💎 <b>Admin panelga xush kelibsiz:</b>";
    const buttons = [
      [Markup.button.callback("📊 Statistika", "admin_stats")],
      [Markup.button.callback("🎬 Kino qo'shish", "admin_add_movie")],
      [Markup.button.callback("⚙️ Sozlamalar", "admin_settings")],
      [Markup.button.callback("📺 Majburiy obuna", "admin_channels")],
      [Markup.button.callback("📢 Xabar yuborish", "admin_broadcast")]
    ];
    await ctx.replyWithHTML(text, Markup.inlineKeyboard(buttons));
  });

  bot.action("admin_channels", async (ctx) => {
    if (!isAdmin(ctx)) return;
    const channels = await storage.getMandatoryChannels();
    let text = "📺 <b>Majburiy obuna kanallari:</b>\n\n";
    if (channels.length === 0) text += "Hali kanallar qo'shilmagan.";
    else {
      channels.forEach((c, i) => {
        text += `${i + 1}. ${c.title} (<code>${c.channelId}</code>)\n`;
      });
    }
    
    const buttons = [
      [Markup.button.callback("➕ Kanal qo'shish", "admin_add_channel")],
      [Markup.button.callback("➖ Kanal o'chirish", "admin_delete_channel")],
      [Markup.button.callback("⬅️ Orqaga", "admin_main")]
    ];
    
    try {
      await ctx.editMessageText(text, { parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
    } catch (e) {
      await ctx.replyWithHTML(text, Markup.inlineKeyboard(buttons));
    }
    ctx.answerCbQuery();
  });

  bot.action("admin_add_channel", async (ctx) => {
    if (!isAdmin(ctx)) return;
    ctx.answerCbQuery();
    return ctx.scene.enter('add_channel');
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
    
    // Refresh the view
    const channels = await storage.getMandatoryChannels();
    let text = "📺 <b>Majburiy obuna kanallari:</b>\n\n";
    if (channels.length === 0) text += "Hali kanallar qo'shilmagan.";
    else {
      channels.forEach((c, i) => {
        text += `${i + 1}. ${c.title} (<code>${c.channelId}</code>)\n`;
      });
    }
    const buttons = [
      [Markup.button.callback("➕ Kanal qo'shish", "admin_add_channel")],
      [Markup.button.callback("➖ Kanal o'chirish", "admin_delete_channel")],
      [Markup.button.callback("⬅️ Orqaga", "admin_main")]
    ];
    ctx.editMessageText(text, { parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
  });

  bot.action("confirm_save_movie", async (ctx) => {
    const m = ctx.session.movieData;
    try {
      // @ts-ignore
      const movie = await storage.createMovie(m);
      
      const trailerChan = await storage.getSetting('trailer_channel');
      const movieChan = await storage.getSetting('movie_channel');
      
      const caption = `🔥 <b>YANGI KINO</b> 🔥\n\n` +
        `💎 <b>${m.title}</b> (${m.year})\n\n` +
        `🌍 Davlat: <b>${m.country}</b>\n` +
        `🗣 Til: <b>${m.language}</b>\n` +
        `🔑 Kod: <code>${m.code}</code>\n\n` +
        `📝 Ma'lumot: <i>${m.description}</i>`;

      const botUsername = ctx.botInfo?.username;
      const shareUrl = `https://t.me/share/url?url=https://t.me/${botUsername}?start=${m.code}`;
      const botUrl = `https://t.me/${botUsername}?start=${m.code}`;

      const buttons = [
        [Markup.button.url("⭐ Ko'rish", botUrl)],
        [Markup.button.url("📲 Do'stlarga ulashish", shareUrl)]
      ];

      // Post to trailer channel
      if (trailerChan) {
        try {
          if (m.trailer) {
            await ctx.telegram.sendVideo(trailerChan, m.trailer, { caption, parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
          } else if (m.image) {
            await ctx.telegram.sendPhoto(trailerChan, m.image, { caption, parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
          }
        } catch (e) {
          console.error("Error posting to trailer channel:", e);
        }
      }

      // Post to movie channel
      if (movieChan) {
        try {
          await ctx.telegram.sendMessage(movieChan, caption, { parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
        } catch (e) {
          console.error("Error posting to movie channel:", e);
        }
      }

      await ctx.editMessageText("✅ Kino saqlandi va kanallarga yuborildi!");
      return ctx.scene.leave();
    } catch (e) {
      console.error("Error saving movie:", e);
      ctx.reply("❌ Xatolik yuz berdi saqlashda.");
    }
  });

  bot.action("cancel_movie", (ctx) => {
    ctx.reply("❌ Bekor qilindi.");
    return ctx.scene.leave();
  });

  bot.action("admin_add_movie", (ctx) => {
    if (!isAdmin(ctx)) return;
    return ctx.scene.enter('add_movie');
  });

  bot.action("admin_settings", async (ctx) => {
    if (!isAdmin(ctx)) return;
    const trailerChan = await storage.getSetting('trailer_channel') || "Sozlanmagan";
    const movieChan = await storage.getSetting('movie_channel') || "Sozlanmagan";
    
    const text = `⚙️ <b>Sozlamalar:</b>\n\n` +
                 `📺 Triller kanali: <code>${trailerChan}</code>\n` +
                 `🎬 Kino kanali: <code>${movieChan}</code>\n\n` +
                 `Kanal ID'sini o'zgartirish uchun tugmani bosing:`;
                 
    const buttons = [
      [Markup.button.callback("📺 Triller kanalini sozlash", "set_trailer_chan")],
      [Markup.button.callback("🎬 Kino kanalini sozlash", "set_movie_chan")],
      [Markup.button.callback("⬅️ Orqaga", "admin_main")]
    ];
    
    ctx.editMessageText(text, { parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
    ctx.answerCbQuery();
  });

  bot.action("set_trailer_chan", (ctx) => {
    if (!isAdmin(ctx)) return;
    ctx.session.setting_step = 'trailer';
    ctx.reply("Triller kanali ID'sini yuboring (masalan: -100...):");
    ctx.answerCbQuery();
  });

  bot.action("set_movie_chan", (ctx) => {
    if (!isAdmin(ctx)) return;
    ctx.session.setting_step = 'movie';
    ctx.reply("Kino kanali ID'sini yuboring (masalan: -100...):");
    ctx.answerCbQuery();
  });

  bot.on('text', async (ctx, next) => {
    if (!ctx.from || !isAdmin(ctx)) return next();
    const text = ctx.message.text.trim();
    
    if (ctx.session.setting_step === 'trailer') {
      await storage.updateSetting('trailer_channel', text);
      ctx.session.setting_step = undefined;
      return ctx.reply("✅ Triller kanali muvaffaqiyatli saqlandi!");
    }
    
    if (ctx.session.setting_step === 'movie') {
      await storage.updateSetting('movie_channel', text);
      ctx.session.setting_step = undefined;
      return ctx.reply("✅ Kino kanali muvaffaqiyatli saqlandi!");
    }

    if (text.startsWith('ID |')) {
      // Logic removed, now using Scenes
      return next();
    }
    
    return next();
  });

  bot.on('text', async (ctx) => {
    if (!ctx.from) return;
    const text = ctx.message.text.trim();
    if (text.startsWith('/')) return;
    
    let movie = await storage.getMovieByCode(text);
    let type: 'code' | 'name' = 'code';

    if (!movie) {
      type = 'name';
      const movies = await storage.getMovies(text);
      if (movies.length > 0) {
        if (movies.length === 1) {
          movie = movies[0];
        } else {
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

    await storage.logSearch({
      telegramId: ctx.from.id.toString(),
      query: text,
      type: type,
      found: !!movie
    });

    if (movie) {
      await sendMovie(ctx, movie);
    } else {
      ctx.reply("Kino topilmadi 😔.");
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

  bot.action("admin_main", async (ctx) => {
    if (!isAdmin(ctx)) return;
    const text = "💎 <b>Admin panelga xush kelibsiz:</b>";
    const buttons = [
      [Markup.button.callback("📊 Statistika", "admin_stats")],
      [Markup.button.callback("🎬 Kino qo'shish", "admin_add_movie")],
      [Markup.button.callback("⚙️ Sozlamalar", "admin_settings")],
      [Markup.button.callback("📺 Majburiy obuna", "admin_channels")],
      [Markup.button.callback("📢 Xabar yuborish", "admin_broadcast")]
    ];
    try {
      await ctx.editMessageText(text, { parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
    } catch (e) {
      await ctx.replyWithHTML(text, Markup.inlineKeyboard(buttons));
    }
    ctx.answerCbQuery();
  });

  bot.action("admin_broadcast", (ctx) => {
    if (!isAdmin(ctx)) return;
    ctx.answerCbQuery();
    return ctx.scene.enter('broadcast_target');
  });

  bot.action("admin_stats", async (ctx) => {
    if (!isAdmin(ctx)) return;
    const stats = await storage.getStats();
    const text = `📊 <b>Statistika:</b>\n\n` +
                 `👥 Jami foydalanuvchilar: ${stats.totalUsers}\n` +
                 `🎬 Jami kinolar: ${stats.totalMovies}\n` +
                 `🔍 Jami qidiruvlar: ${stats.totalSearches}`;
    try {
      await ctx.editMessageText(text, { parse_mode: 'HTML', ...Markup.inlineKeyboard([
        [Markup.button.callback("⬅️ Orqaga", "admin_main")]
      ]) });
    } catch (e) {
      await ctx.replyWithHTML(text, Markup.inlineKeyboard([
        [Markup.button.callback("⬅️ Orqaga", "admin_main")]
      ]));
    }
    ctx.answerCbQuery();
  });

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
            if (['left', 'kicked'].includes(member.status)) unsubscribed.push(channel);
          } catch (e) {}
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
          } catch (e) {}
        }
      }
    } catch (e) {}
  }, 1000 * 60 * 60);
}

async function sendMovie(ctx: Context, movie: Movie) {
  const caption = `🎬 <b>${movie.title}</b> (${movie.year})\n\n🚩 Davlat: ${movie.country}\n👅 Til: ${movie.language}\n🔑 Kod: <code>${movie.code}</code>\n\n🤖 @${ctx.botInfo?.username}`;
  
  const botUsername = ctx.botInfo?.username;
  const shareUrl = `https://t.me/share/url?url=https://t.me/${botUsername}?start=${movie.code}`;
  
  const buttons = [
    [Markup.button.url("🚀 Do'stlarga yuborish", shareUrl)]
  ];

  if (movie.movieFile) {
    await ctx.replyWithVideo(movie.movieFile, { caption, parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
  } else {
    await ctx.replyWithHTML(caption, Markup.inlineKeyboard(buttons));
  }
}
