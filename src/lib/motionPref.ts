/**
 * Whether springs and transitions should collapse.
 *
 * Android Battery Saver (and "Remove animations") forces WebView
 * `prefers-reduced-motion: reduce` even when the student never turned on
 * Settings → Reduce motion. Inside the installed app only the explicit in-app
 * setting (`<html data-reduce-motion="true">`) opts out; on the open web the OS
 * media query stays fully honoured.
 *
 * Dependency-free on purpose: it ships in the first-load bundle.
 */
export function shouldReduceMotion(): boolean {
  if (typeof document === 'undefined') return false;
  const root = document.documentElement;
  if (root.dataset.reduceMotion === 'true') return true;
  if (root.dataset.nativeShell === 'true') return false;
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
