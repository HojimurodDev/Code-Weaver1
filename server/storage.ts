import { db } from "./db";
import {
  users, movies, telegramUsers, searchLogs, mandatoryChannels, settings,
  type User,
  type Movie, type InsertMovie,
  type TelegramUser,
  type SearchLog,
  type MandatoryChannel,
  type InsertMandatoryChannel,
  type Setting, type InsertSetting
} from "@shared/schema";
import { eq, ilike, desc, sql } from "drizzle-orm";

export interface IStorage {
  // Users (Admin)
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: { username: string, password: string }): Promise<User>;

  // Movies
  getMovies(search?: string): Promise<Movie[]>;
  getMovie(id: number): Promise<Movie | undefined>;
  getMovieByCode(code: string): Promise<Movie | undefined>;
  createMovie(movie: InsertMovie): Promise<Movie>;
  updateMovie(id: number, movie: Partial<InsertMovie>): Promise<Movie>;
  deleteMovie(id: number): Promise<void>;

  // Telegram Users
  getTelegramUser(telegramId: string): Promise<TelegramUser | undefined>;
  createOrUpdateTelegramUser(user: { telegramId: string, username?: string, firstName?: string }): Promise<TelegramUser>;
  getAllTelegramUsers(): Promise<TelegramUser[]>;

  // Stats
  logSearch(log: { telegramId: string, query: string, type: 'code' | 'name', found: boolean }): Promise<void>;
  getStats(): Promise<{
    totalUsers: number,
    totalMovies: number,
    totalSearches: number,
    recentSearches: SearchLog[]
  }>;

  // Mandatory Channels
  getMandatoryChannels(): Promise<MandatoryChannel[]>;
  createMandatoryChannel(channel: InsertMandatoryChannel): Promise<MandatoryChannel>;
  deleteMandatoryChannel(id: number): Promise<void>;

  // Settings
  getSetting(key: string): Promise<string | undefined>;
  updateSetting(key: string, value: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }
  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }
  async createUser(insertUser: { username: string, password: string }): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // Movies
  async getMovies(search?: string): Promise<Movie[]> {
    if (search) {
      return db.select().from(movies).where(
        sql`${movies.title} ILIKE ${`%${search}%`} OR ${movies.code} ILIKE ${`%${search}%`}`
      ).orderBy(desc(movies.createdAt));
    }
    return db.select().from(movies).orderBy(desc(movies.createdAt));
  }
  async getMovie(id: number): Promise<Movie | undefined> {
    const [movie] = await db.select().from(movies).where(eq(movies.id, id));
    return movie;
  }
  async getMovieByCode(code: string): Promise<Movie | undefined> {
    const [movie] = await db.select().from(movies).where(eq(movies.code, code));
    return movie;
  }
  async createMovie(insertMovie: InsertMovie): Promise<Movie> {
    const [movie] = await db.insert(movies).values(insertMovie).returning();
    return movie;
  }
  async updateMovie(id: number, updates: Partial<InsertMovie>): Promise<Movie> {
    const [movie] = await db.update(movies).set(updates).where(eq(movies.id, id)).returning();
    return movie;
  }
  async deleteMovie(id: number): Promise<void> {
    await db.delete(movies).where(eq(movies.id, id));
  }

  // Telegram Users
  async getTelegramUser(telegramId: string): Promise<TelegramUser | undefined> {
    const [user] = await db.select().from(telegramUsers).where(eq(telegramUsers.telegramId, telegramId));
    return user;
  }
  async createOrUpdateTelegramUser(input: { telegramId: string, username?: string, firstName?: string }): Promise<TelegramUser> {
    const existing = await this.getTelegramUser(input.telegramId);
    if (existing) {
      const [updated] = await db.update(telegramUsers)
        .set({ ...input, isSubscribed: true }) // Re-subscribe if came back
        .where(eq(telegramUsers.id, existing.id))
        .returning();
      return updated;
    }
    const [newUser] = await db.insert(telegramUsers).values({ ...input, isSubscribed: true }).returning();
    return newUser;
  }
  async getAllTelegramUsers(): Promise<TelegramUser[]> {
    return db.select().from(telegramUsers);
  }

  // Stats
  async logSearch(log: { telegramId: string, query: string, type: 'code' | 'name', found: boolean }): Promise<void> {
    await db.insert(searchLogs).values(log);
  }
  async getStats() {
    const [userCount] = await db.select({ count: sql<number>`count(*)` }).from(telegramUsers);
    const [movieCount] = await db.select({ count: sql<number>`count(*)` }).from(movies);
    const [searchCount] = await db.select({ count: sql<number>`count(*)` }).from(searchLogs);
    const recentSearches = await db.select().from(searchLogs).orderBy(desc(searchLogs.createdAt)).limit(10);

    return {
      totalUsers: Number(userCount.count),
      totalMovies: Number(movieCount.count),
      totalSearches: Number(searchCount.count),
      recentSearches
    };
  }

  // Mandatory Channels
  async getMandatoryChannels(): Promise<MandatoryChannel[]> {
    return db.select().from(mandatoryChannels);
  }
  async createMandatoryChannel(insertChannel: InsertMandatoryChannel): Promise<MandatoryChannel> {
    const [channel] = await db.insert(mandatoryChannels).values(insertChannel).returning();
    return channel;
  }
  async deleteMandatoryChannel(id: number): Promise<void> {
    await db.delete(mandatoryChannels).where(eq(mandatoryChannels.id, id));
  }

  // Settings
  async getSetting(key: string): Promise<string | undefined> {
    const [setting] = await db.select().from(settings).where(eq(settings.key, key));
    return setting?.value;
  }
  async updateSetting(key: string, value: string): Promise<void> {
    const existing = await this.getSetting(key);
    if (existing !== undefined) {
      await db.update(settings).set({ value }).where(eq(settings.key, key));
    } else {
      await db.insert(settings).values({ key, value });
    }
  }
}

export const storage = new DatabaseStorage();
