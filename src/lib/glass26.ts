/**
 * Liquid Glass 26 · behaviours that CSS alone cannot do.
 *
 *  - Tab bar shrink: scrolling down tucks the floating tab bar into an
 *    icon-only capsule; scrolling up (or touching it) expands it again.
 *  - Scroll edge: flags when content is scrolled underneath the top chrome or
 *    the tab bar, so the soft edge blur only shows when it has a job to do.
 *
 * It listens at the document in the capture phase, so it works for whichever
 * element happens to be the scroller on a given screen, and never touches
 * React state.
 */
const root = document.documentElement;
const last = new WeakMap<EventTarget, number>();
let minimised = false;
let raf = 0;

function setMin(v: boolean) {
  if (v === minimised) return;
  minimised = v;
  root.classList.toggle('g26-min', v);
}

function onScroll(e: Event) {
  const t = e.target;
  const el = t instanceof Document ? document.scrollingElement : t instanceof HTMLElement ? t : null;
  if (!el) return;
  // Only tall scrollers: ignore carousels, chip rows and small inner lists.
  if (el.clientHeight < 240 || el.scrollHeight - el.clientHeight < 80) return;
  const top = el.scrollTop;
  const prev = last.get(el) ?? top;
  last.set(el, top);
  const dy = top - prev;
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    root.classList.toggle('g26-scrolled', top > 6);
    root.classList.toggle('g26-underbar', el.scrollHeight - el.clientHeight - top > 24);
    if (dy > 6 && top > 48) setMin(true);
    else if (dy < -6 || top <= 12) setMin(false);
  });
}

export function installGlass26() {
  if (typeof window === 'undefined' || (window as unknown as { __g26?: boolean }).__g26) return;
  (window as unknown as { __g26?: boolean }).__g26 = true;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.addEventListener('scroll', onScroll, { capture: true, passive: true });
  // Touching the tab bar always expands it, like iOS.
  document.addEventListener(
    'pointerdown',
    (ev) => {
      const t = ev.target as Element | null;
      if (minimised && t?.closest?.('.gx-tabbar')) setMin(false);
    },
    true,
  );
  // A tab switch lands on a new screen: start expanded and unflagged.
  document.addEventListener(
    'click',
    (ev) => {
      if ((ev.target as Element | null)?.closest?.('.gx-tab')) {
        setMin(false);
        root.classList.remove('g26-scrolled', 'g26-underbar');
      }
    },
    true,
  );
}
