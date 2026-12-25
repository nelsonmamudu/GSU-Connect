/**
 * Compatibility view of the legacy launch scope.
 *
 * The single source of truth is featureRegistry.ts and the live store in
 * featureFlags.ts. These getters keep older imports working while every screen
 * reads the runtime switch value.
 */
import { isFeatureEnabled, useFeatureFlag } from './featureFlags';

export const LAUNCH_SCOPE = {
  get marketplace() {
    return isFeatureEnabled('marketplace');
  },
  get ridesErrands() {
    return isFeatureEnabled('rides_errands');
  },
  get anonymousFeed() {
    return isFeatureEnabled('confessions');
  },
  get anonymousComments() {
    return isFeatureEnabled('anonymous_comments');
  },
  get voiceCalls() {
    return isFeatureEnabled('voice_calls');
  },
} as const;

export type LaunchFeature = keyof typeof LAUNCH_SCOPE;

const LAUNCH_FEATURE_KEYS: Record<LaunchFeature, Parameters<typeof isFeatureEnabled>[0]> = {
  marketplace: 'marketplace',
  ridesErrands: 'rides_errands',
  anonymousFeed: 'confessions',
  anonymousComments: 'anonymous_comments',
  voiceCalls: 'voice_calls',
};

export function isLaunchFeatureEnabled(feature: LaunchFeature): boolean {
  return isFeatureEnabled(LAUNCH_FEATURE_KEYS[feature]);
}

export function useLaunchFeature(feature: LaunchFeature): boolean {
  return useFeatureFlag(LAUNCH_FEATURE_KEYS[feature]);
}
