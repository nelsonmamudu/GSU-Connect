/** Pointer-following specular highlight for the functional Liquid Glass layer. */
const GLASS_SELECTOR = '.glass, .glass-chrome, .glass-rail, .glass-pill, .glass-strong, .glass-sheet, .gx-sheet, .glass-pop, .glass-bar, .glass-dark';

export function installGlassPointerHighlight(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  let current: HTMLElement | null = null;
  const clear = () => {
    current?.style.removeProperty('--gx-glass-x');
    current?.style.removeProperty('--gx-glass-y');
    current = null;
  };
  document.addEventListener('pointermove', (event: PointerEvent) => {
    const target = event.target;
    const glass = target instanceof Element ? target.closest<HTMLElement>(GLASS_SELECTOR) : null;
    if (!glass) {
      clear();
      return;
    }
    const rect = glass.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (current !== glass) clear();
    current = glass;
    const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
    glass.style.setProperty('--gx-glass-x', `${x.toFixed(1)}%`);
    glass.style.setProperty('--gx-glass-y', `${y.toFixed(1)}%`);
  }, { passive: true });
  document.addEventListener('pointerout', (event: PointerEvent) => {
    if (!current || !(event.target instanceof Node) || !current.contains(event.target)) return;
    if (event.relatedTarget instanceof Node && current.contains(event.relatedTarget)) return;
    clear();
  }, { passive: true });
}
