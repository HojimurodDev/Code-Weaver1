import { pgTable, text, serial, integer, boolean, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Admin Users
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

// Movies
export const movies = pgTable("movies", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 20 }).notNull().unique(), // e.g. A102
  title: text("title").notNull(),
  year: integer("year"),
  country: text("country"),
  language: text("language"),
  description: text("description"),
  image: text("image"), // URL to image or file_id
  trailer: text("trailer"), // URL to trailer or file_id
  watchLink: text("watch_link").notNull(),
  downloadLink: text("download_link"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Settings (New table for channel configurations)
export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(), // 'trailer_channel', 'movie_channel'
  value: text("value").notNull(),
});

// Telegram Users (Subscribers)
export const telegramUsers = pgTable("telegram_users", {
  id: serial("id").primaryKey(),
  telegramId: varchar("telegram_id", { length: 50 }).notNull().unique(),
  username: text("username"),
  firstName: text("first_name"),
  isSubscribed: boolean("is_subscribed").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Search Logs (Statistics)
export const searchLogs = pgTable("search_logs", {
  id: serial("id").primaryKey(),
  telegramId: varchar("telegram_id", { length: 50 }).notNull(),
  query: text("query").notNull(),
  type: varchar("type", { length: 20 }).notNull(), // 'code' or 'name'
  found: boolean("found").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Mandatory Channels
export const mandatoryChannels = pgTable("mandatory_channels", {
  id: serial("id").primaryKey(),
  channelId: varchar("channel_id", { length: 50 }).notNull().unique(), // e.g. "@mychannel"
  title: text("title").notNull(),
  inviteLink: text("invite_link").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Schemas
export const insertUserSchema = createInsertSchema(users).pick({ username: true, password: true });
export const insertMovieSchema = createInsertSchema(movies).omit({ id: true, createdAt: true });
export const insertSettingSchema = createInsertSchema(settings).omit({ id: true });
export const insertTelegramUserSchema = createInsertSchema(telegramUsers).omit({ id: true, createdAt: true });
export const insertSearchLogSchema = createInsertSchema(searchLogs).omit({ id: true, createdAt: true });
export const insertMandatoryChannelSchema = createInsertSchema(mandatoryChannels).omit({ id: true, createdAt: true });

// Types
export type User = typeof users.$inferSelect;
export type Movie = typeof movies.$inferSelect;
export type Setting = typeof settings.$inferSelect;
export type TelegramUser = typeof telegramUsers.$inferSelect;
export type SearchLog = typeof searchLogs.$inferSelect;
export type MandatoryChannel = typeof mandatoryChannels.$inferSelect;

export type InsertMovie = z.infer<typeof insertMovieSchema>;
export type InsertSetting = z.infer<typeof insertSettingSchema>;
export type InsertMandatoryChannel = z.infer<typeof insertMandatoryChannelSchema>;
