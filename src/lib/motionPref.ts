/**
 * Whether springs and transitions should collapse.
 *
 * The explicit Settings → Appearance → Reduce motion preference always wins;
 * OS `prefers-reduced-motion: reduce` is also honoured on web and in the native
 * shell so platform accessibility settings never leave a motion path running.
 *
 * Dependency-free on purpose: it ships in the first-load bundle.
 */
export function shouldReduceMotion(): boolean {
  if (typeof document === 'undefined') return false;
  const root = document.documentElement;
  if (root.dataset.reduceMotion === 'true') return true;
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
