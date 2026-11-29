import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

/**
 * Drizzle Kit configuration.
 *
 * `dbCredentials.url` is read from DATABASE_URL only — use the Supabase pooled
 * connection string (port 6543) for the app runtime, and the direct connection
 * (port 5432) for `drizzle-kit push` when pgBouncer blocks DDL.
 */
export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url:
      process.env.DATABASE_URL_UNPOOLED ??
      process.env.DIRECT_URL ??
      process.env.DATABASE_URL ??
      '',
  },
  verbose: true,
  strict: false,
});
