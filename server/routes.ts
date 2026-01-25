import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { bot } from "./bot";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // === Auth (Mock for now, or session based) ===
  app.post(api.auth.login.path, async (req, res) => {
    // For admin panel, simple hardcoded check or DB check
    const { username, password } = req.body;
    const user = await storage.getUserByUsername(username);
    
    if (!user || user.password !== password) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    
    // In a real app, set session/cookie here
    // req.session.userId = user.id;
    res.json({ user: { id: user.id, username: user.username } });
  });

  app.post(api.auth.logout.path, (req, res) => {
    // req.session.destroy();
    res.json({ message: "Logged out" });
  });

  app.get(api.auth.me.path, (req, res) => {
    // if (!req.session.userId) return res.status(401).send();
    // For now, return a mock user if they have the right header or just mock it for demo
    // The frontend will likely just use the response from Login to store state
    res.json({ user: { id: 1, username: "admin" } }); 
  });

  // === Movies ===
  app.get(api.movies.list.path, async (req, res) => {
    const search = req.query.search as string | undefined;
    const movies = await storage.getMovies(search);
    res.json(movies);
  });

  app.get(api.movies.get.path, async (req, res) => {
    const movie = await storage.getMovie(Number(req.params.id));
    if (!movie) return res.status(404).json({ message: "Not found" });
    res.json(movie);
  });

  app.post(api.movies.create.path, async (req, res) => {
    try {
      const input = api.movies.create.input.parse(req.body);
      const movie = await storage.createMovie(input);
      res.status(201).json(movie);
    } catch (e) {
      res.status(400).json({ message: "Validation error" });
    }
  });

  app.put(api.movies.update.path, async (req, res) => {
    try {
      const input = api.movies.update.input.parse(req.body);
      const movie = await storage.updateMovie(Number(req.params.id), input);
      res.json(movie);
    } catch (e) {
      res.status(400).json({ message: "Validation error" });
    }
  });

  app.delete(api.movies.delete.path, async (req, res) => {
    await storage.deleteMovie(Number(req.params.id));
    res.status(204).send();
  });

  // === Stats ===
  app.get(api.stats.get.path, async (req, res) => {
    const stats = await storage.getStats();
    res.json(stats);
  });

  // === Users ===
  app.get(api.users.list.path, async (req, res) => {
    const users = await storage.getAllTelegramUsers();
    res.json(users);
  });

  // === Mandatory Channels ===
  app.get(api.channels.list.path, async (req, res) => {
    const channels = await storage.getMandatoryChannels();
    res.json(channels);
  });

  app.post(api.channels.create.path, async (req, res) => {
    try {
      const input = api.channels.create.input.parse(req.body);
      const channel = await storage.createMandatoryChannel(input);
      res.status(201).json(channel);
    } catch (e) {
      res.status(400).json({ message: "Validation error" });
    }
  });

  app.delete(api.channels.delete.path, async (req, res) => {
    await storage.deleteMandatoryChannel(Number(req.params.id));
    res.status(204).send();
  });

  // === Broadcast ===
  app.post(api.broadcast.send.path, async (req, res) => {
    if (!bot) {
      return res.status(500).json({ message: "Bot not configured" });
    }

    const { message, type, fileUrl, targetUserId } = req.body;
    let targets: string[] = [];

    if (targetUserId) {
      targets = [targetUserId];
    } else {
      const users = await storage.getAllTelegramUsers();
      targets = users.map(u => u.telegramId);
    }

    let successCount = 0;

    // Async broadcast in background to not block response
    (async () => {
      for (const id of targets) {
        try {
          if (type === 'text') {
            await bot.telegram.sendMessage(id, message);
          } else if (type === 'photo' && fileUrl) {
            await bot.telegram.sendPhoto(id, fileUrl, { caption: message });
          } else if (type === 'video' && fileUrl) {
            await bot.telegram.sendVideo(id, fileUrl, { caption: message });
          }
          successCount++;
          // Flood protection delay
          await new Promise(resolve => setTimeout(resolve, 50)); 
        } catch (e) {
          console.error(`Failed to send to ${id}:`, e);
        }
      }
    })();

    // Return immediate success acknowledgement
    res.json({ success: true, count: targets.length });
  });

  // === Bot Launch ===
  if (bot) {
    // Set webhook if in production (Replit env) or polling
    // For simplicity in development/replit, we use polling or just launch
    // NOTE: In Replit, webhooks are better if port 5000 is public, but polling is easier to setup without domain config.
    // However, Replit puts app to sleep. Polling might stop.
    // Ideally use Webhook.
    
    // For now, simple launch() which uses polling by default
    console.log("Starting Telegram Bot...");
    bot.launch(() => {
        console.log("Bot started!");
    }).catch(err => {
        console.error("Bot failed to start:", err);
    });

    // Graceful stop
    process.once('SIGINT', () => bot!.stop('SIGINT'));
    process.once('SIGTERM', () => bot!.stop('SIGTERM'));
  }

  // === Seeding ===
  await seed();

  return httpServer;
}

async function seed() {
  const existingUser = await storage.getUserByUsername("admin");
  if (!existingUser) {
    await storage.createUser({ username: "admin", password: "password" });
    console.log("Seeded admin user");
  }

  const movies = await storage.getMovies();
  if (movies.length === 0) {
    await storage.createMovie({
      code: "A101",
      title: "O'rgimchak odam: Uyga yo'l yo'q",
      year: 2021,
      watchLink: "https://example.com/watch/1",
      downloadLink: "https://example.com/download/1"
    });
    await storage.createMovie({
      code: "A102",
      title: "Qasoskorlar: Intiho",
      year: 2019,
      watchLink: "https://example.com/watch/2",
      downloadLink: "https://example.com/download/2"
    });
    console.log("Seeded movies");
  }
}
