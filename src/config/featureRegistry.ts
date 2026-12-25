/**
 * One registry of feature switch keys shared by the client and the database.
 *
 * The keys are snake_case and match public.feature_flags.key. The values are
 * today's server values and act as the client fallback when the server cannot
 * be reached. A change here must also be made in
 * supabase/migrations/20261332_switch_registry.sql; tests/feature-registry.test.ts
 * fails when the two drift apart.
 */
export const FEATURE_FLAG_DEFAULTS = {
  moments: true,
  confessions: true,
  class_checkin: true,
  marketplace: false,
  rides_errands: false,
  anonymous_comments: false,
  voice_calls: false,
} as const;

export type FeatureKey = keyof typeof FEATURE_FLAG_DEFAULTS;

export const FEATURE_KEYS = Object.keys(FEATURE_FLAG_DEFAULTS) as FeatureKey[];

export interface FeatureMeta {
  label: string;
  description: string;
}

export const FEATURE_META: Record<FeatureKey, FeatureMeta> = {
  moments: { label: 'Moments', description: '24-hour video moments.' },
  confessions: {
    label: 'Gist confessions',
    description: 'Anonymous Gist posts, comments and upvotes.',
  },
  class_checkin: {
    label: 'Class check-in',
    description: 'Lecturers and reps opening class check-in sessions and students checking in.',
  },
  marketplace: {
    label: 'Marketplace',
    description: 'Server-side guard; the client launch scope still hides the feature.',
  },
  rides_errands: {
    label: 'Rides and errands',
    description: 'Server-side guard; the client launch scope still hides the feature.',
  },
  anonymous_comments: {
    label: 'Anonymous comments',
    description: 'Server-side guard; the client launch scope still hides the feature.',
  },
  voice_calls: {
    label: 'Voice calls',
    description: 'One-to-one voice calls.',
  },
};
