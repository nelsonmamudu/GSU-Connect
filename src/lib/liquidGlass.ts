/**
 * Fingertip illumination for Liquid Glass controls.
 *
 * Apple: "when you interact with Liquid Glass, the material illuminates from
 * within ... starting right under your fingertips, the glow spreads."
 *
 * One delegated listener for the whole app, no React state, no re-renders.
 * It only writes two CSS variables and one attribute on the glass surface under
 * the pointer; styles/liquid.css paints the glow. Dependency-free on purpose:
 * it ships in the first-load bundle.
 */
const SURFACE = '.gx-tabbar, .ds-header-capsule, .lg-lit';

let installed = false;

export function installLiquidGlass(): void {
  if (installed || typeof document === 'undefined') return;
  installed = true;

  let active: HTMLElement | null = null;

  const aim = (el: HTMLElement, e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--lg-x', `${Math.round(e.clientX - r.left)}px`);
    el.style.setProperty('--lg-y', `${Math.round(e.clientY - r.top)}px`);
  };

  const release = () => {
    if (!active) return;
    active.removeAttribute('data-lg-down');
    active = null;
  };

  document.addEventListener(
    'pointerdown',
    (e) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>(SURFACE) ?? null;
      if (!el) return;
      release();
      active = el;
      aim(el, e);
      el.setAttribute('data-lg-down', '');
    },
    { passive: true },
  );

  // The glow follows the finger while it slides across the dock.
  document.addEventListener(
    'pointermove',
    (e) => {
      if (active) aim(active, e);
    },
    { passive: true },
  );

  document.addEventListener('pointerup', release, { passive: true });
  document.addEventListener('pointercancel', release, { passive: true });
  window.addEventListener('blur', release, { passive: true });
}
