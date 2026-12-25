import React, { type ReactNode } from 'react';
import { useFeatureFlag } from '../../config/featureFlags';
import type { FeatureKey } from '../../config/featureRegistry';

interface FeatureGateProps {
  feature: FeatureKey;
  fallback?: ReactNode;
  children: ReactNode;
}

/**
 * Renders children only while a switch is on. When the switch is off the
 * feature is absent: no placeholder, no greyed-out view and no route content.
 */
export const FeatureGate: React.FC<FeatureGateProps> = ({
  feature,
  fallback = null,
  children,
}) => {
  const enabled = useFeatureFlag(feature);
  return enabled ? <>{children}</> : <>{fallback}</>;
};
