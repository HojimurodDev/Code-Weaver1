import { z } from 'zod';
import { insertMovieSchema, insertUserSchema, insertMandatoryChannelSchema, movies, telegramUsers, searchLogs, mandatoryChannels } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  // Auth
  auth: {
    login: {
      method: 'POST' as const,
      path: '/api/login',
      input: insertUserSchema,
      responses: {
        200: z.object({ user: z.any() }), // Keeping simple for now
        401: errorSchemas.validation,
      }
    },
    logout: {
      method: 'POST' as const,
      path: '/api/logout',
      responses: {
        200: z.object({ message: z.string() }),
      }
    },
    me: {
      method: 'GET' as const,
      path: '/api/user',
      responses: {
        200: z.object({ user: z.any() }),
        401: z.null(),
      }
    }
  },
  // Movies
  movies: {
    list: {
      method: 'GET' as const,
      path: '/api/movies',
      input: z.object({
        search: z.string().optional(),
        page: z.coerce.number().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof movies.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/movies/:id',
      responses: {
        200: z.custom<typeof movies.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/movies',
      input: insertMovieSchema,
      responses: {
        201: z.custom<typeof movies.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/movies/:id',
      input: insertMovieSchema.partial(),
      responses: {
        200: z.custom<typeof movies.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/movies/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  // Stats
  stats: {
    get: {
      method: 'GET' as const,
      path: '/api/stats',
      responses: {
        200: z.object({
          totalUsers: z.number(),
          totalMovies: z.number(),
          totalSearches: z.number(),
          recentSearches: z.array(z.custom<typeof searchLogs.$inferSelect>()),
        }),
      },
    },
  },
  // Broadcast
  broadcast: {
    send: {
      method: 'POST' as const,
      path: '/api/broadcast',
      input: z.object({
        message: z.string(),
        type: z.enum(['text', 'photo', 'video']),
        fileUrl: z.string().optional(),
        targetUserId: z.string().optional(), // If empty, broadcast to all
      }),
      responses: {
        200: z.object({ success: z.boolean(), count: z.number() }),
      },
    },
  },
  // Users (Subscribers)
  users: {
    list: {
      method: 'GET' as const,
      path: '/api/telegram-users',
      responses: {
        200: z.array(z.custom<typeof telegramUsers.$inferSelect>()),
      },
    },
  },
  // Mandatory Channels
  channels: {
    list: {
      method: 'GET' as const,
      path: '/api/channels',
      responses: {
        200: z.array(z.custom<typeof mandatoryChannels.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/channels',
      input: insertMandatoryChannelSchema,
      responses: {
        201: z.custom<typeof mandatoryChannels.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/channels/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
