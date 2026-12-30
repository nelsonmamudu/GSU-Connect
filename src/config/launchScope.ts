/**
 * The owner-approved first-release scope.
 *
 * Kept for the screens that already read it; the values now come from the one
 * registry in `features.ts` so there is not a second list to keep in step.
 *
 * New code should not import this. Use `useFeature('key')` in a component or
 * `featureEnabled('key')` elsewhere, so the value is the live one an admin set,
 * not the one baked in at build time.
 *
 * `false` means the feature is not offered in this release. The interface must
 * not link to it and the workspace should not fetch or subscribe to its tables,
 * so a stale/old client is not the only thing keeping it quiet. That is still
 * only half the job: the server refuses writes for a dark feature through
 * `phase1_private.enforce_feature_flag()` / `require_feature()`. See
 * docs/feature-switches.md for the written list and what each one needs before
 * it can be turned on.
 */
import { featureDefault } from './features';

export const LAUNCH_SCOPE = {
  marketplace: featureDefault('marketplace'),
  ridesErrands: featureDefault('rides_errands'),
  /** The anonymous campus feed is part of this release; comments stay gated. */
  anonymousFeed: true,
  anonymousComments: featureDefault('anonymous_comments'),
  /** One-to-one voice calls are a limited pilot and stay hidden until gated. */
  voiceCalls: featureDefault('voice_calls'),
} as const;

export type LaunchFeature = keyof typeof LAUNCH_SCOPE;

export function isLaunchFeatureEnabled(feature: LaunchFeature): boolean {
  return Boolean(LAUNCH_SCOPE[feature]);
}
