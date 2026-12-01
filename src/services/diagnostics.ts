// Reading crash reports (founder only).
//
// The table itself has no client access; this goes through the
// `client_errors_recent` function, which raises 42501 for anyone who is not the
// founder. The API answers 403 in that case and the panel shows why, rather than
// an empty list that looks like "no crashes".
import { supabase } from '../lib/supabase';

export interface CrashReport {
  id: number;
  createdAt: string;
  kind: string | null;
  message: string;
  stack: string | null;
  route: string | null;
  release: string | null;
  userAgent: string | null;
}

interface CrashReportRow {
  id: number;
  created_at: string;
  kind: string | null;
  message: string;
  stack: string | null;
  route: string | null;
  release: string | null;
  user_agent: string | null;
}

export async function fetchCrashReports(limit = 50): Promise<CrashReport[]> {
  const { data, error } = await supabase.rpc('client_errors_recent', { p_limit: limit });
  if (error) {
    if (error.code === '42501' || /not authorized/i.test(error.message || '')) {
      throw new Error('Only the founder can read crash reports.');
    }
    if (error.code === '42883' || /does not exist/i.test(error.message || '')) {
      throw new Error('Crash reports are not set up on this database yet.');
    }
    throw new Error(error.message || 'Could not load crash reports.');
  }
  return ((data ?? []) as CrashReportRow[]).map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    kind: row.kind,
    message: row.message,
    stack: row.stack,
    route: row.route,
    release: row.release,
    userAgent: row.user_agent,
  }));
}
