import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';

/**
 * Solid soft primitives.
 *
 * Three shared behaviours live here so every screen gets the same physics:
 *
 *  - `GlassSheet` slides up from the bottom, dismisses on a fast flick or a long
 *    pull from its header, and never traps focus behind the sheet.
 *  - `GlassSegmented` is one gliding highlight rather than two fading fills, so
 *    switching reads as a single object moving.
 *  - `useSheetOpen` is the keyboard-safe dismiss hook both use.
 *
 * All of it is CSS transforms and transitions driven by React state: the
 * animation library that used to back these cost 43 KB gzipped on first load and
 * ran its springs on the main thread, which is the wrong trade on a 3 GB Android.
 * Reduced motion is honoured once, here.
 */

function usePrefersReducedMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduce(query.matches);
    const onChange = (event: MediaQueryListEvent) => setReduce(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return reduce;
}

/** Pop the highlight once per tab change, so the travel and the settle read apart. */
function usePopOnChange(value: unknown, reduce: boolean): boolean {
  const [pop, setPop] = useState(false);
  useEffect(() => {
    if (reduce) return;
    setPop(true);
    const timer = window.setTimeout(() => setPop(false), 460);
    return () => window.clearTimeout(timer);
  }, [value, reduce]);
  return pop;
}

/**
 * The gliding highlight for the tab capsule.
 *
 * Split into its own component so the settle animation is driven once per tab
 * change (a component that re-renders every few seconds must not replay it).
 */
export function TabGlide({ index }: { index: number }) {
  const reduce = usePrefersReducedMotion();
  const pop = usePopOnChange(index, reduce);

  return (
    <span
      aria-hidden="true"
      className="gx-tab-glide"
      style={{
        width: 'calc((100% - 12px) / 5)',
        transform: `translate3d(${index * 100}%, 0, 0)`,
        transition: reduce
          ? 'none'
          : 'transform 420ms cubic-bezier(0.32, 0.72, 0, 1)',
      }}
    >
      <span className={pop ? 'gx-glide-pop block h-full w-full rounded-full' : 'block h-full w-full'} />
    </span>
  );
}

export function useSheetOpen(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);
}

interface GlassSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /** Small text or a control shown on the right of the header. */
  action?: React.ReactNode;
  children: React.ReactNode;
  /** Pinned under the scroll area (composer send row, primary action). */
  footer?: React.ReactNode;
  /** Taller sheets for composers and viewers. */
  size?: 'default' | 'tall';
}

interface DragState {
  startY: number;
  lastY: number;
  lastAt: number;
  travelled: number;
  velocity: number;
}

export function GlassSheet({
  open,
  onClose,
  title,
  subtitle,
  action,
  children,
  footer,
  size = 'default',
}: GlassSheetProps) {
  const reduce = usePrefersReducedMotion();
  const titleId = useId();
  useSheetOpen(open, onClose);

  // Stay mounted for the exit transition, so closing is not a hard cut.
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  const drag = useRef<DragState | null>(null);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const frame = requestAnimationFrame(() => setShown(true));
      return () => cancelAnimationFrame(frame);
    }
    setShown(false);
    const timer = window.setTimeout(() => {
      setMounted(false);
      setDragY(0);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [open]);

  const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduce) return;
    if (event.target instanceof Element && event.target.closest('button, a, input, select, textarea')) return;
    drag.current = {
      startY: event.clientY,
      lastY: event.clientY,
      lastAt: performance.now(),
      travelled: 0,
      velocity: 0,
    };
    setDragging(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const moveDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (!state) return;
    const travelled = Math.max(0, event.clientY - state.startY);
    const now = performance.now();
    const elapsed = now - state.lastAt;
    if (elapsed > 0) state.velocity = (event.clientY - state.lastY) / elapsed;
    state.lastY = event.clientY;
    state.lastAt = now;
    state.travelled = travelled;
    setDragY(travelled);
  };

  const endDrag = () => {
    const state = drag.current;
    drag.current = null;
    setDragging(false);
    setDragY(0);
    if (!state) return;
    // A flick down closes even if it did not travel far; a slow pull has to
    // clear a quarter of the sheet.
    const flicked = state.velocity > 0.65 && state.travelled > 24;
    const pulled = state.travelled > 170;
    if (flicked || pulled) onClose();
  };

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-[rgba(16,14,11,0.45)] transition-opacity duration-200 dark:bg-[rgba(0,0,0,0.68)]"
        style={{ opacity: shown ? 1 : 0 }}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="gx-sheet gx-rim relative flex w-full max-w-xl flex-col overflow-hidden outline-none"
        style={{
          height: size === 'tall' ? '90dvh' : 'auto',
          maxHeight: '92dvh',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          transform:
            reduce || shown ? `translate3d(0, ${dragY}px, 0)` : 'translate3d(0, 100%, 0)',
          opacity: reduce ? (shown ? 1 : 0) : 1,
          transition: dragging
            ? 'none'
            : reduce
              ? 'opacity 150ms ease-out'
              : 'transform 300ms cubic-bezier(0.32, 0.72, 0, 1)',
        }}
      >
        <div
          className="relative z-10 flex shrink-0 items-start justify-between gap-3 px-5 pb-3 pt-3"
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          style={{ touchAction: dragging ? 'none' : 'pan-y' }}
        >
          <div className="min-w-0">
            <div
              aria-hidden="true"
              className="mx-auto mb-3 h-1 w-10 rounded-full bg-ink-muted/35 sm:hidden"
            />
            <h2
              id={titleId}
              className="truncate font-display text-lg font-extrabold tracking-tight text-ink"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-[12.5px] leading-snug text-ink-muted">{subtitle}</p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {action}
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="gx-chip gx-press-sm grid h-9 w-9 place-items-center text-ink-soft"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">
          {children}
        </div>

        {footer && (
          <div
            className="relative z-10 shrink-0 border-t px-4 pt-3 pb-3"
            style={{ borderColor: 'var(--gx-hairline)', background: 'var(--gx-glass-strong)' }}
          >
            {footer}
          </div>
        )}
      </section>
    </div>
  );
}

interface SegmentItem<T extends string> {
  key: T;
  label: string;
  count?: number;
}

interface GlassSegmentedProps<T extends string> {
  items: SegmentItem<T>[];
  value: T;
  onChange: (key: T) => void;
  label: string;
  className?: string;
}

/**
 * Segmented control whose highlight is measured from the real buttons rather
 * than assumed equal widths, so a longer label ("Following") does not knock the
 * pill off-centre.
 */
export function GlassSegmented<T extends string>({
  items,
  value,
  onChange,
  label,
  className = '',
}: GlassSegmentedProps<T>) {
  const reduce = usePrefersReducedMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [rect, setRect] = useState<{ left: number; width: number } | null>(null);
  const pop = usePopOnChange(value, reduce);

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const active = track.querySelector<HTMLElement>(`[data-seg="${value}"]`);
    if (!active) return;
    setRect({ left: active.offsetLeft, width: active.offsetWidth });
  }, [value]);

  useEffect(() => {
    measure();
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [measure, items.length]);

  return (
    <div
      ref={trackRef}
      role="tablist"
      aria-label={label}
      className={`gx-seg relative ${className}`}
    >
      {rect && (
        <span
          aria-hidden="true"
          className={`gx-seg-thumb ${pop ? 'gx-seg-pop' : ''}`}
          style={{
            left: rect.left,
            width: rect.width,
            transition: reduce
              ? 'none'
              : 'left 320ms cubic-bezier(0.32, 0.72, 0, 1), width 320ms cubic-bezier(0.32, 0.72, 0, 1)',
          }}
        />
      )}
      {items.map((item) => {
        const active = item.key === value;
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            data-seg={item.key}
            aria-selected={active}
            onClick={() => onChange(item.key)}
            className={`gx-press relative z-10 inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-colors ${
              active ? 'text-ink' : 'text-ink-muted hover:text-ink-soft'
            }`}
          >
            {item.label}
            {typeof item.count === 'number' && item.count > 0 && (
              <span className="rounded-full bg-brand/15 px-1.5 text-[12px] font-bold tabular-nums text-brand">
                {item.count > 99 ? '99+' : item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
