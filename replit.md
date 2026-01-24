# Telegram Movie Bot Admin Panel

## Overview

This is a full-stack web application for managing a Telegram movie bot. The system consists of:

1. **React Admin Panel** - A web interface for managing movies, viewing users, sending broadcasts, and monitoring statistics
2. **Express.js API Backend** - RESTful API serving the admin panel and the Telegram bot
3. **Telegram Bot** - A Telegraf-based bot that allows users to search and access movies via Telegram
4. **PostgreSQL Database** - Stores movies, users, telegram subscribers, and search logs

The application is designed for Uzbek-speaking users, with all user-facing text in Uzbek language.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight alternative to React Router)
- **State Management**: TanStack React Query for server state
- **Styling**: Tailwind CSS with shadcn/ui component library
- **Form Handling**: React Hook Form with Zod validation
- **Build Tool**: Vite

The frontend follows a pages-based structure with:
- Protected routes requiring authentication
- Reusable layout shell component
- Custom hooks for data fetching (movies, users, stats, auth)
- Shared type definitions from the `@shared` path alias

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database ORM**: Drizzle ORM with PostgreSQL
- **Bot Framework**: Telegraf for Telegram bot functionality
- **API Pattern**: RESTful endpoints defined in `shared/routes.ts`

Key backend components:
- `server/routes.ts` - API endpoint handlers
- `server/storage.ts` - Database abstraction layer (IStorage interface)
- `server/bot.ts` - Telegram bot logic with channel subscription checks
- `server/db.ts` - Database connection using node-postgres

### Database Schema
Located in `shared/schema.ts`:
- `users` - Admin users for the web panel
- `movies` - Movie catalog with unique codes, titles, watch/download links
- `telegramUsers` - Bot subscribers tracking
- `searchLogs` - Search analytics for statistics

### Shared Code
The `shared/` directory contains:
- `schema.ts` - Drizzle table definitions and Zod validation schemas
- `routes.ts` - API route definitions with type-safe request/response schemas

### Build System
- Development: tsx for running TypeScript directly
- Production: Custom build script using esbuild (server) and Vite (client)
- Database migrations: Drizzle Kit with `db:push` command

## External Dependencies

### Database
- **PostgreSQL** - Primary database, connection via `DATABASE_URL` environment variable
- **Drizzle ORM** - Type-safe database queries and migrations

### Telegram Integration
- **Telegraf** - Telegram bot framework
- **Required Environment Variables**:
  - `TELEGRAM_BOT_TOKEN` - Bot authentication token
  - `REQUIRED_CHANNEL` - Channel username for subscription verification (e.g., "@mychannel")

### UI Components
- **shadcn/ui** - Pre-built accessible components based on Radix UI primitives
- **Lucide React** - Icon library
- **date-fns** - Date formatting utilities

### Session Management
- **connect-pg-simple** - PostgreSQL session store (available but authentication is currently simplified)