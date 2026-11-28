import { sql } from 'drizzle-orm';
import { db, isDatabaseConfigured } from '@/db';
import { handleRouteError, jsonOk } from '@/lib/http';
import type { HealthResponse } from '@/types/api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Liveness + database connectivity probe used by Vercel and the pilot rollout.
 *
 * - 200 `database: "ok"` when a `select 1` succeeds against Supabase Postgres.
 * - 200 `database: "unconfigured"` when DATABASE_URL is absent (local preview).
 * - 503 when DATABASE_URL is set but the database cannot be reached.
 */
export async function GET() {
  const timestamp = new Date().toISOString();

  if (!isDatabaseConfigured()) {
    const body: HealthResponse = {
      status: 'ok',
      service: 'gsu-connect',
      database: 'unconfigured',
      latencyMs: null,
      timestamp,
      message:
        'DATABASE_URL is not set, so no database connectivity was attempted.',
    };
    return jsonOk(body);
  }

  const startedAt = Date.now();

  try {
    await db.execute(sql`select 1`);
    const body: HealthResponse = {
      status: 'ok',
      service: 'gsu-connect',
      database: 'ok',
      latencyMs: Date.now() - startedAt,
      timestamp,
    };
    return jsonOk(body);
  } catch (error) {
    console.error('[health] database check failed:', error);
    const body: HealthResponse = {
      status: 'error',
      service: 'gsu-connect',
      database: 'error',
      latencyMs: Date.now() - startedAt,
      timestamp,
      message: 'Database connectivity check failed.',
    };
    return jsonOk(body, 503);
  }
}
