// Read-only founder identity lookup. Canonical profile rows now preserve the
// `founder` role directly; this protected lookup remains a fail-closed fallback
// for stale cached profiles and owner-only workspace checks.
import { supabase } from '../lib/supabase';

let founderPromise: Promise<string | null> | null = null;

export function fetchFounderAccount(): Promise<string | null> {
  if (!founderPromise) {
    founderPromise = Promise.resolve(supabase.rpc('founder_account'))
      .then(({ data, error }) => {
        if (error) return null;
        return typeof data === 'string' && data ? data : null;
      })
      .catch(() => null);
  }
  return founderPromise ?? Promise.resolve(null);
}

/** True only when the existing server-side owner check succeeds for this session. */
export async function isCurrentUserFounder(): Promise<boolean> {
  const { data, error } = await supabase.rpc('elevated_workspace_access');
  return !error && data === true;
}

/** Test helper: forget a cached lookup (for example after signing out). */
export function resetFounderCache(): void {
  founderPromise = null;
}
