/**
 * The client side of the switch system.
 *
 * A switch has three states, and they must not be confused:
 *   - the registry default (src/config/features.ts) — what a fresh install gets,
 *     and what the app uses until the server answers;
 *   - the live value from `public.feature_flags` — what an admin set today;
 *   - the server refusal — the only one an attacker cannot ignore.
 *
 * So: hide with the live value, but never rely on hiding alone. A feature that
 * is off must also be refused by the server (trigger or require_feature), and
 * `tests/feature-switches.test.ts` checks that every dark feature says how.
 *
 * Usage in a component:
 *   const callsOn = useFeature('voice_calls');
 * In plain code (a service, a handler):
 *   if (!featureEnabled('anonymous_comments')) return;
 */
import { useEffect, useSyncExternalStore } from 'react';
import { FEATURES, featureDefault, isFeatureKey, type FeatureKey } from '../config/features';

export type FeatureSnapshot = Partial<Record<FeatureKey, boolean>>;

type FlagReader = () => Promise<Record<string, unknown>>;

/**
 * Reads the switches from the server. Loaded lazily so this module stays pure
 * enough to unit-test, and so a missing Supabase session cannot break a test or
 * a boot.
 */
let reader: FlagReader = async () => {
  const { supabase } = await import('./supabase');
  const { data, error } = await supabase.rpc('feature_flags_public');
  if (error) throw error;
  return (data ?? {}) as Record<string, unknown>;
};

/** Test seam: swap the reader for a fake, or pass null to restore the real one. */
export function __setFeatureReader(next: FlagReader | null): void {
  reader = next ?? (async () => {
    const { supabase } = await import('./supabase');
    const { data, error } = await supabase.rpc('feature_flags_public');
    if (error) throw error;
    return (data ?? {}) as Record<string, unknown>;
  });
}

let snapshot: FeatureSnapshot | null = null;
let inFlight: Promise<void> | null = null;
let lastLoadedAt = 0;
const listeners = new Set<() => void>();

const REFRESH_AFTER_MS = 5 * 60 * 1000;

function emit(): void {
  listeners.forEach((fn) => fn());
}

/** Test seam: pretend the server answered, or reset with null. */
export function __setFeatureSnapshot(next: FeatureSnapshot | null): void {
  snapshot = next;
  lastLoadedAt = next ? Date.now() : 0;
  emit();
}

export function subscribeToFeatureFlags(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * Reads every switch in one call. Cheap and safe to call repeatedly: it runs
 * once at a time, and at most once every five minutes unless forced.
 */
export async function loadFeatureFlags(force = false): Promise<void> {
  if (inFlight) return inFlight;
  if (!force && snapshot && Date.now() - lastLoadedAt < REFRESH_AFTER_MS) return;
  inFlight = (async () => {
    try {
      const raw = await reader();
      const next: FeatureSnapshot = {};
      for (const key of Object.keys(raw)) {
        if (isFeatureKey(key)) next[key] = raw[key] === true;
      }
      snapshot = next;
      lastLoadedAt = Date.now();
      emit();
    } catch {
      // Offline, or the function is not deployed yet. Defaults stand.
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}

/** The live value if the server has answered, otherwise the registry default. */
export function featureEnabled(key: FeatureKey): boolean {
  const live = snapshot?.[key];
  return typeof live === 'boolean' ? live : featureDefault(key);
}

/** All known switches, resolved. */
export function featureMap(): Record<FeatureKey, boolean> {
  const out = {} as Record<FeatureKey, boolean>;
  for (const key of Object.keys(FEATURES) as FeatureKey[]) out[key] = featureEnabled(key);
  return out;
}

/** Component form. Loads the switches the first time anything asks. */
export function useFeature(key: FeatureKey): boolean {
  const value = useSyncExternalStore(
    subscribeToFeatureFlags,
    () => featureEnabled(key),
    () => featureDefault(key),
  );
  useEffect(() => {
    if (snapshot === null) void loadFeatureFlags();
  }, []);
  return value;
}

/** For screens that need several switches at once. */
export function useFeatures(keys: FeatureKey[]): boolean[] {
  return keys.map((k) => useFeature(k));
}
