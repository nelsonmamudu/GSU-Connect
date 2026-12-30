/**
 * Renders its children only while the switch is on.
 *
 * Use this for a whole surface (a tab, a section of Settings, a composer). For a
 * single control use `useFeature()` and leave the control out of the tree
 * entirely — a disabled or greyed button is not "hidden", it is a promise the
 * feature is coming, and that is not what the launch scope promises.
 */
import type { ReactNode } from 'react';
import { useFeature } from '../../lib/featureFlags';
import type { FeatureKey } from '../../config/features';

interface FeatureGateProps {
  feature: FeatureKey;
  children: ReactNode;
  /** Rendered while the switch is off. Omit for nothing at all. */
  fallback?: ReactNode;
}

export function FeatureGate({ feature, children, fallback = null }: FeatureGateProps) {
  const on = useFeature(feature);
  return <>{on ? children : fallback}</>;
}
