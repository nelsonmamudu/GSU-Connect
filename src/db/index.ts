import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

export * from './schema';

type Database = NodePgDatabase<typeof schema>;

/**
 * Serverless-safe Postgres pool.
 *
 * - Uses Supabase's pooled connection string (port 6543, pgBouncer transaction
 *   mode). `pg` issues unnamed prepared statements, so no `prepare: false`
 *   shim is required for this driver.
 * - Cached on `globalThis` so hot reloads / warm serverless invocations reuse a
 *   single pool instead of exhausting Supabase connections.
 * - Never imported from a Client Component: `DATABASE_URL` must stay server
 *   side, and only `NEXT_PUBLIC_SUPABASE_URL` / anon key may reach the browser.
 */

const globalForDb = globalThis as unknown as {
  __gsuConnectPool?: Pool;
  __gsuConnectDb?: Database;
};

function needsSsl(connectionString: string): boolean {
  if (/sslmode=disable/i.test(connectionString)) return false;
  if (/sslmode=(require|verify-ca|verify-full)/i.test(connectionString)) {
    return true;
  }
  // Local development databases never need TLS; hosted Supabase always does.
  return !/@(localhost|127\.0\.0\.1|0\.0\.0\.0)(:|\/)/i.test(connectionString);
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      'DATABASE_URL is not set. Add your Supabase pooled connection string (port 6543) to the server environment.'
    );
  }

  const pool = new Pool({
    connectionString,
    max: process.env.NODE_ENV === 'production' ? 3 : 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    ssl: needsSsl(connectionString)
      ? { rejectUnauthorized: false }
      : undefined,
  });

  // An idle client error must not crash the Node process.
  pool.on('error', (error) => {
    console.error('[db] idle client error', error.message);
  });

  return pool;
}

function getPool(): Pool {
  if (!globalForDb.__gsuConnectPool) {
    globalForDb.__gsuConnectPool = createPool();
  }
  return globalForDb.__gsuConnectPool;
}

function getDb(): Database {
  if (!globalForDb.__gsuConnectDb) {
    globalForDb.__gsuConnectDb = drizzle(getPool(), { schema });
  }
  return globalForDb.__gsuConnectDb;
}

/**
 * Lazy singleton Drizzle client. Accessing `db` touches the pool factory, so a
 * missing `DATABASE_URL` throws where it is used (inside a route handler) rather
 * than at module load / build time.
 */
export const db: Database = new Proxy({} as Database, {
  get(_target, property, receiver) {
    return Reflect.get(getDb() as object, property, receiver);
  },
});

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getDbPool(): Pool {
  return getPool();
}

export type { Database };
export { schema };
