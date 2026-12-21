import React, { useEffect, useRef } from 'react';

/**
 * The painted copy of the layer behind a glass surface.
 *
 * Safari can bend the real backdrop from `backdrop-filter: url(...)`. Chromium
 * (and so the Android WebView) cannot, so this component paints the ambient
 * layer that sits behind the floating chrome, warps that copy with the shared
 * displacement filter, and blends it back at low strength. It is static while
 * the page is still, and shifts a few pixels while the page scrolls, which is
 * the only thing that animates. It is off under reduced motion, low RAM, Lite,
 * reduced transparency and increased contrast.
 *
 * Mount it as the FIRST child of a positioned glass element. Later siblings
 * paint above it, so text and controls are never covered. A caller may pass
 * `style` to tune one surface (the tab bar concentrates its bend on the rim);
 * the quality gates in glass.css still hide the layer wholesale.
 */
export const GlassBend: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className = '', style }) => {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const element = ref.current;
      if (!element) return;
      // A 6% parallax, capped at 24px. The filter itself never changes, so the
      // engine can cache the warped layer and only move it.
      const shift = Math.min(24, Math.abs(window.scrollY) * 0.06);
      element.style.setProperty('--gx-bend-shift', `${shift.toFixed(1)}px`);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return <span ref={ref} aria-hidden="true" className={`gx-bend ${className}`} style={style} />;
};
