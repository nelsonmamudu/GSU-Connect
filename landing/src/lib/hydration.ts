import { createContext, useContext, useEffect, useLayoutEffect, useRef } from 'react';
import { useAnimationControls, useReducedMotion, type TargetAndTransition } from 'motion/react';

export const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export const LandingHydrationContext = createContext(false);

export function useLandingHydrated() {
  return useContext(LandingHydrationContext);
}

/**
 * Keep prerendered content visible, then start a Motion entrance after React has
 * hydrated. This avoids hidden server HTML and still lets below-fold content
 * wait until it enters the viewport.
 */
export function useHydratedEntrance({
  from,
  to,
  active = true,
}: {
  from: TargetAndTransition;
  to: TargetAndTransition;
  active?: boolean;
}) {
  const controls = useAnimationControls();
  const hydrated = useLandingHydrated();
  const reduce = useReducedMotion();
  const initialized = useRef(false);
  const wasActive = useRef(false);
  const latest = useRef({ from, to, active, reduce });
  latest.current = { from, to, active, reduce };

  useIsomorphicLayoutEffect(() => {
    if (!hydrated) return;
    initialized.current = true;
    const current = latest.current;
    controls.set(current.reduce ? current.to : current.from);
    wasActive.current = current.active;
    if (current.active && !current.reduce) void controls.start(current.to);
  }, [hydrated, controls]);

  useEffect(() => {
    const current = latest.current;
    if (!hydrated || !initialized.current || !current.active || current.reduce || wasActive.current) return;
    wasActive.current = true;
    void controls.start(current.to);
  }, [active, hydrated, controls]);

  return controls;
}
