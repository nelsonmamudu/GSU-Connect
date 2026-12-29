/**
 * What changed, per policy version (Door Book p.535).
 *
 * Before this existed the re-acceptance screen could only say "we updated our terms": the version
 * string lived in `app_settings.policy_version` and nothing explained the difference. p.535 draws
 * the explanation — a card per change, with the words that make it acceptable — so the summary is
 * stored with the version it describes:
 *
 *   app_settings key `policy_change_summary`, value JSON
 *   {
 *     "current":  "<version the rows below describe>",
 *     "versions": { "<version>": { "lead": "…", "changes": [ { "icon", "title", "body" } ] } }
 *   }
 *
 * Reads only. `scripts/staging-seed.sql` holds the staging row for the current version; the
 * migration that creates the table entry is the pass-7 staging migration, and nothing in this file
 * runs against production.
 *
 * A version with no row is not an error: the caller keeps the Book's p.535 copy on screen. That is
 * deliberate — the gate must never be unable to render, because a user who cannot see the screen
 * cannot accept and cannot get into the app.
 */
import { supabase } from './supabase';
import type { PolicyChange } from '../components/auth/TermsNewScreen';

export const POLICY_SUMMARY_KEY = 'policy_change_summary';

export type PolicySummary = { lead?: string; changes: PolicyChange[]; version: string };

/** One fetch per version per session; the gate re-renders on every focus change. */
const cache = new Map<string, PolicySummary | null>();

function pick(record: unknown, version: string): PolicySummary | null {
  if (!record || typeof record !== 'object') return null;
  const root = record as { current?: unknown; versions?: unknown };
  const versions = root.versions;
  if (!versions || typeof versions !== 'object') return null;
  const wanted = (version || String(root.current || '')).trim();
  const entries = versions as Record<string, unknown>;
  const entry = (wanted && entries[wanted]) || entries.current;
  if (!entry || typeof entry !== 'object') return null;
  const e = entry as { lead?: unknown; changes?: unknown };
  if (!Array.isArray(e.changes)) return null;
  const changes = e.changes
    .filter((c): c is Record<string, unknown> => Boolean(c) && typeof c === 'object')
    .filter((c) => typeof c.title === 'string' && typeof c.body === 'string')
    .map((c) => ({
      icon: c.icon === 'key' || c.icon === 'trash' ? (c.icon as PolicyChange['icon']) : ('file' as const),
      title: String(c.title),
      body: String(c.body),
    }));
  if (!changes.length) return null;
  return {
    changes,
    lead: typeof e.lead === 'string' && e.lead.trim() ? e.lead : undefined,
    version: wanted,
  };
}

/** The change summary for `version`, or null when nothing is stored for it. Never throws. */
export async function fetchPolicySummary(version: string): Promise<PolicySummary | null> {
  const key = (version || 'current').trim();
  if (cache.has(key)) return cache.get(key) ?? null;
  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', POLICY_SUMMARY_KEY)
      .maybeSingle();
    const value = (data as { value?: unknown } | null)?.value;
    const raw = typeof value === 'string' ? JSON.parse(value) : value;
    const found = pick(raw, key);
    cache.set(key, found);
    if (error) return null;
    return found;
  } catch {
    cache.set(key, null);
    return null;
  }
}

/** Test seam: a stored document shaped like the row, without touching Supabase. */
export function parsePolicySummaryDocument(record: unknown, version: string): PolicySummary | null {
  return pick(record, version);
}

export function clearPolicySummaryCache(): void {
  cache.clear();
}
