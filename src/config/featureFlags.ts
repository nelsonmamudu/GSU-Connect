/**
 * Runtime feature switch store.
 *
 * Starts with the registry defaults (today's values) so the interface works
 * offline and before the first read. The app calls loadFeatureFlags() after
 * sign-in; a successful read replaces known keys with the server values. If the
 * server cannot be reached the defaults stay in place.
 */
import { useSyncExternalStore } from 'react';
import { supabase } from '../lib/supabase';
import { FEATURE_FLAG_DEFAULTS, type FeatureKey } from './featureRegistry';

type FeatureValues = Record<FeatureKey, boolean>;

interface FeatureFlagState {
  values: FeatureValues;
  version: number;
}

let state: FeatureFlagState = {
  values: { ...FEATURE_FLAG_DEFAULTS },
  version: 0,
};

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function isFeatureKey(value: string): value is FeatureKey {
  return value in FEATURE_FLAG_DEFAULTS;
}

function setState(next: FeatureValues) {
  state = { values: next, version: state.version + 1 };
  emit();
}

/** Current switch value. Outside React this always reads the latest loaded state. */
export function isFeatureEnabled(key: FeatureKey): boolean {
  return state.values[key] ?? FEATURE_FLAG_DEFAULTS[key];
}

/** Apply server rows (or one admin toggle) to the live store. Unknown keys are ignored. */
export function applyFeatureFlags(rows: Array<{ key: string; enabled: boolean }>): void {
  const next: FeatureValues = { ...state.values };
  let changed = false;
  for (const row of rows) {
    if (!row || typeof row.key !== 'string' || !isFeatureKey(row.key)) continue;
    const enabled = Boolean(row.enabled);
    if (next[row.key] !== enabled) {
      next[row.key] = enabled;
      changed = true;
    }
  }
  if (changed) setState(next);
}

/** Reset to the registry defaults. Used when the session ends and by tests. */
export function resetFeatureFlags(): void {
  const next = { ...FEATURE_FLAG_DEFAULTS };
  const changed = (Object.keys(next) as FeatureKey[]).some((key) => state.values[key] !== next[key]);
  if (changed) setState(next);
}

/**
 * Read every switch from the server. Returns false and keeps the current values
 * when the read fails, so a network error never hides or reveals a feature.
 */
export async function loadFeatureFlags(): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('app_feature_flags');
    if (error) return false;
    const rows = Array.isArray(data) ? data : [];
    applyFeatureFlags(rows as Array<{ key: string; enabled: boolean }>);
    return true;
  } catch {
    return false;
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Re-render when one switch changes. */
export function useFeatureFlag(key: FeatureKey): boolean {
  return useSyncExternalStore(
    subscribe,
    () => state.values[key] ?? FEATURE_FLAG_DEFAULTS[key],
    () => FEATURE_FLAG_DEFAULTS[key],
  );
}

/** Increments whenever any switch changes, so screens can refresh data. */
export function useFeatureFlagsVersion(): number {
  return useSyncExternalStore(
    subscribe,
    () => state.version,
    () => 0,
  );
}

/** Test helper: set the live store without a network call. */
export function __setFeatureFlagsForTests(values: Partial<FeatureValues>): void {
  setState({ ...state.values, ...values });
}
