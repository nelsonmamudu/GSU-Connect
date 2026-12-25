import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { BACK_PRIORITY, pushBackHandler } from '../../lib/backButton';
import { lockBodyScroll } from '../../lib/scrollLock';
import { topModal, useDialogFocus } from '../../lib/dialogFocus';
import { haptic } from '../../lib/haptics';
import { focusRing } from './styles';
import { OverlayPortal } from './OverlayPortal';
import { shouldReduceMotion } from '../../lib/motionPref';

/**
 * Floating chrome primitives (GSU Connect 2.0).
 *
 * Liquid Glass material comes from `styles/glass.css`; these components own the
 * interaction physics on top of it:
 *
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

export function usePrefersReducedMotion(): boolean {
  const [reduce, setReduce] = useState(shouldReduceMotion);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const query =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const sync = () => setReduce(shouldReduceMotion());
    sync();
    query?.addEventListener('change', sync);
    window.addEventListener('gsu:display-prefs-changed', sync);
    return () => {
      query?.removeEventListener('change', sync);
      window.removeEventListener('gsu:display-prefs-changed', sync);
    };
  }, []);
  return reduce;
}

function animateGlideStretch(node: HTMLElement | null, distance: number, reduce: boolean) {
  if (!node || reduce || distance <= 0) return;
  const amount = 1 + Math.min(0.7, distance / 170);
  const easing = getComputedStyle(document.documentElement).getPropertyValue('--spring').trim() || 'cubic-bezier(.34,1.45,.5,1)';
  node.getAnimations().forEach((animation) => animation.cancel());
  if (typeof node.animate === 'function') {
    node.animate(
      [
        { transform: 'scale(1,1)' },
        { transform: `scale(${amount},.9)`, offset: 0.35, easing },
        { transform: 'scale(1,1)' },
      ],
      { duration: 560, easing, fill: 'none' },
    );
    return;
  }
  node.style.transition = `transform 560ms ${easing}`;
  node.style.transform = `scale(${amount},.9)`;
  window.setTimeout(() => { node.style.transform = 'scale(1,1)'; }, 200);
}

/**
 * The gliding highlight for the tab capsule.
 *
 * Split into its own component so the settle animation is driven once per tab
 * change (a component that re-renders every few seconds must not replay it).
 */
export function TabGlide({
  index,
  count = 4,
  inset = 6,
  className = '',
}: {
  index: number;
  count?: number;
  inset?: number;
  className?: string;
}) {
  const reduce = usePrefersReducedMotion();
  const innerRef = useRef<HTMLSpanElement | null>(null);
  const previousIndex = useRef<number | null>(null);
  const safeCount = Math.max(1, count);
  const safeIndex = Math.min(Math.max(0, index), safeCount - 1);

  useEffect(() => {
    const old = previousIndex.current;
    previousIndex.current = safeIndex;
    if (old === null || old === safeIndex) return;
    const width = innerRef.current?.parentElement?.getBoundingClientRect().width ?? 0;
    animateGlideStretch(innerRef.current, Math.abs(safeIndex - old) * width, reduce);
  }, [safeIndex, reduce]);

  return (
    <span
      aria-hidden="true"
      className={`gx-tab-glide ${className}`}
      style={{
        left: `${inset}px`,
        width: `calc((100% - ${inset * 2}px) / ${safeCount})`,
        transform: `translate3d(${safeIndex * 100}%, 0, 0)`,
        transition: reduce ? 'none' : 'transform 550ms var(--spring)',
      }}
    >
      <span ref={innerRef} className="block h-full w-full rounded-full" />
    </span>
  );
}

export function useSheetOpen(
  open: boolean,
  onClose: () => void,
  dialogRef?: React.RefObject<HTMLElement | null>,
) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const close = () => onCloseRef.current();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      const modal = topModal();
      // The picker above a composer dismisses first. An unscoped legacy host
      // hook must not also close the composer behind its GlassSheet child.
      if (dialogRef ? modal !== dialogRef.current : modal?.classList.contains('gx-sheet')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
    };
    document.addEventListener('keydown', onKey);
    // Android hardware back closes the top sheet before any tab/chat navigation.
    const unregisterBack = pushBackHandler(() => {
      close();
      return true;
    }, BACK_PRIORITY.overlay);
    // Share the ref-counted lock with host views (Chats/Profile/Announcements);
    // saving/restoring `previous` here raced their cleanup and left body stuck
    // at `overflow: hidden` (which also breaks sticky headers after Escape).
    const unlockScroll = lockBodyScroll();
    return () => {
      document.removeEventListener('keydown', onKey);
      unregisterBack();
      unlockScroll();
    };
  }, [open, dialogRef]);
}

interface GlassSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /** Descriptive content begins immediately below the header (e.g. Report). */
  compactHeader?: boolean;
  /** Small text or a control shown on the right of the header. */
  action?: React.ReactNode;
  children: React.ReactNode;
  /** Pinned under the scroll area (composer send row, primary action). */
  footer?: React.ReactNode;
  /** Taller sheets for composers and viewers. */
  size?: 'default' | 'tall';
  /** Morph from the detached bottom-right `+` FAB instead of a flat bottom slide. */
  morphOrigin?: 'bottom' | 'fab';
  /** Put the round close button on the left side of the sheet header (e.g. My card). */
  closePosition?: 'right' | 'left';
  /**
   * Draw no header at all. The caller owns the top line (a live code has "End"
   * and the course there, not a title and a close button), and the title stays
   * as the accessible name.
   */
  bare?: boolean;
}

interface DragState {
  startY: number;
  lastY: number;
  lastAt: number;
  travelled: number;
  velocity: number;
  crossedThreshold: boolean;
}

export function GlassSheet({
  open,
  onClose,
  title,
  subtitle,
  compactHeader = false,
  action,
  children,
  footer,
  size = 'default',
  morphOrigin = 'bottom',
  closePosition = 'right',
  bare = false,
}: GlassSheetProps) {
  const reduce = usePrefersReducedMotion();
  const titleId = useId();
  const dialogRef = useRef<HTMLElement | null>(null);
  useSheetOpen(open, onClose, dialogRef);

  // Stay mounted for the exit transition, so closing is not a hard cut.
  const [mounted, setMounted] = useState(open);
  useDialogFocus(open && mounted, dialogRef);
  const [shown, setShown] = useState(false);
  const drag = useRef<DragState | null>(null);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [settlingBack, setSettlingBack] = useState(false);
  /**
   * When the sheet was mounted, so a press already in progress can be ignored.
   *
   * A sheet that opens *from a long press* mounts while the finger is still
   * down; the release then arrives as a click on the backdrop that just
   * appeared under it, and dismissing on it shuts the sheet the moment it
   * opens. Every chat app keeps the menu open on release, so a backdrop click
   * inside the opening grace window is not a dismissal.
   */
  const mountedAtRef = useRef(Date.now());

  useEffect(() => {
    if (open) {
      setMounted(true);
      setDragY(0);
      setSettlingBack(false);
      const frame = requestAnimationFrame(() => setShown(true));
      return () => cancelAnimationFrame(frame);
    }
    setShown(false);
    // Fallback in case a WebView drops the transform transition event.
    const timer = window.setTimeout(() => {
      setMounted(false);
      setDragY(0);
    }, reduce ? 210 : 480);
    return () => window.clearTimeout(timer);
  }, [open, reduce]);

  const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduce) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (
      event.target instanceof Element &&
      event.target.closest('button, a, input, select, textarea')
    )
      return;
    drag.current = {
      startY: event.clientY,
      lastY: event.clientY,
      lastAt: performance.now(),
      travelled: 0,
      velocity: 0,
      crossedThreshold: false,
    };
    setSettlingBack(false);
    setDragging(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const moveDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (!state) return;
    const raw = event.clientY - state.startY;
    // Downward pull tracks 1:1; pulling up past the top meets rubber-band resistance.
    const travelled = raw >= 0 ? raw : -Math.min(28, Math.pow(-raw, 0.72));
    const now = performance.now();
    const elapsed = now - state.lastAt;
    if (elapsed > 0) {
      const instant = (event.clientY - state.lastY) / elapsed;
      state.velocity = state.velocity * 0.6 + instant * 0.4;
    }
    state.lastY = event.clientY;
    state.lastAt = now;
    state.travelled = travelled;
    // One selection tick as the thumb crosses 110pt, with hysteresis so hovering
    // on the boundary never turns into a buzz.
    if (travelled >= 110 && !state.crossedThreshold) {
      state.crossedThreshold = true;
      haptic('selection');
    } else if (travelled < 92) {
      state.crossedThreshold = false;
    }
    setDragY(travelled);
  };

  const endDrag = () => {
    const state = drag.current;
    drag.current = null;
    setDragging(false);
    if (!state) return;
    // Final §3.5: a flick down closes early; a slow pull dismisses past 110pt.
    const flicked = state.velocity > 0.65 && state.travelled > 24;
    const pulled = state.travelled > 110;
    if (flicked || pulled) {
      // Keep the current offset: `shown -> false` then coasts from the finger to
      // 100% instead of snapping back to 0 for a frame before sliding away.
      haptic('light');
      onClose();
      return;
    }
    setSettlingBack(true);
    setDragY(0);
  };

  if (!mounted) return null;

  return (
    <OverlayPortal>
    <div className="fixed inset-0 z-[70] flex items-end justify-center px-2 pb-[max(8px,env(safe-area-inset-bottom,0px))]">
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={() => {
          if (Date.now() - mountedAtRef.current < 400) return;
          onClose();
        }}
        className="absolute inset-0 cursor-default bg-[rgba(16,14,11,0.45)] transition-opacity duration-[260ms] dark:bg-[rgba(0,0,0,0.68)]"
        style={{
          opacity: shown ? Math.max(0.12, 1 - Math.max(0, dragY) / 320) : 0,
          transition: dragging ? 'none' : undefined,
        }}
      />
      <section
        ref={dialogRef}
        tabIndex={-1}
        data-sheet-open={open ? 'true' : 'false'}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onTransitionEnd={(event) => {
          if (event.target === event.currentTarget && event.propertyName === 'transform' && settlingBack) {
            setSettlingBack(false);
          }
          if (
            !open &&
            event.target === event.currentTarget &&
            (event.propertyName === 'transform' || (reduce && event.propertyName === 'opacity'))
          ) {
            setMounted(false);
            setDragY(0);
          }
        }}
        className="gx-sheet gx-rim relative flex w-full max-w-xl flex-col overflow-hidden outline-none"
        style={{
          height: size === 'tall' ? '90dvh' : 'auto',
          maxHeight: 'calc(100dvh - 24px)',
          transformOrigin: morphOrigin === 'fab' ? 'calc(100% - 46px) calc(100% - 36px)' : '50% 100%',
          transform: reduce
            ? 'none'
            : shown
              ? `translate3d(0, ${dragY}px, 0) scale(1)`
              : morphOrigin === 'fab'
                ? 'translate3d(24px, 48px, 0) scale(0.18)'
                : open ? 'translate3d(0, 100%, 0)' : 'translate3d(0, 105%, 0)',
          opacity: reduce ? (shown ? 1 : 0) : morphOrigin === 'fab' ? (shown ? 1 : 0) : 1,
          transition: dragging
            ? 'none'
            : reduce
              ? 'opacity 170ms ease-out'
              : settlingBack
                ? 'transform 560ms var(--spring)'
                : morphOrigin === 'fab'
                  ? 'transform 540ms var(--spring), opacity 220ms ease-out'
                  : 'transform 430ms var(--out)',
        }}
      >
        {bare ? (
          // No chrome: the caller's own top line is the header. The heading
          // stays for the accessible name, and there is nothing to drag by.
          <h2 id={titleId} className="sr-only">
            {title}
          </h2>
        ) : (
        <div
          className="relative z-10 shrink-0"
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          style={{ touchAction: 'none' }}
        >
          {/* Final §5 Sheet: grabber centred across the full sheet width. */}
          <div className="flex justify-center pb-1 pt-2.5">
            <span aria-hidden="true" className="h-[5px] w-[38px] rounded-full bg-ink-3/35" />
          </div>
          <div className={`flex items-start justify-between gap-3 px-5 pt-1 ${compactHeader ? 'pb-0' : 'pb-3'}`}>
            {closePosition === 'left' ? (
              <>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={`Close ${title}`}
                  className={`gx-press-sm -ml-1.5 grid h-11 w-11 shrink-0 place-items-center rounded-full ${focusRing}`}
                >
                  <span className="grid h-[34px] w-[34px] place-items-center rounded-full bg-fill text-ink-2">
                    <X className="h-[17px] w-[17px]" aria-hidden="true" />
                  </span>
                </button>
                <div className="min-w-0 flex-1 pt-2 text-center">
                  <h2
                    id={titleId}
                    className="break-words font-display text-[20px] font-bold leading-[1.2] text-ink"
                  >
                    {title}
                  </h2>
                </div>
                <div className="flex min-w-[44px] shrink-0 items-center justify-end gap-1.5">
                  {action}
                </div>
              </>
            ) : (
              <>
                <div className="min-w-0 pt-1.5">
                  <h2
                    id={titleId}
                    className="break-words font-display text-[20px] font-bold leading-[1.2] text-ink"
                  >
                    {title}
                  </h2>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {action}
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label={`Close ${title}`}
                    className={`gx-press-sm grid h-11 w-11 shrink-0 place-items-center rounded-full ${focusRing}`}
                  >
                    <span className="grid h-[34px] w-[34px] place-items-center rounded-full bg-fill text-ink-2">
                      <X className="h-[17px] w-[17px]" aria-hidden="true" />
                    </span>
                  </button>
                </div>
              </>
            )}
          </div>
          {subtitle && <p className="-mt-1 break-words px-5 pb-3 text-[15px] leading-snug text-ink-2">{subtitle}</p>}
        </div>
        )}

        <div className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">
          {children}
        </div>

        {footer && (
          <div
            className="gx-sheet-footer relative z-10 shrink-0 border-t px-4 pt-3 pb-3"
            style={{ borderColor: 'var(--gx-hairline)', background: 'var(--gx-glass-strong)' }}
          >
            {footer}
          </div>
        )}
      </section>
    </div>
    </OverlayPortal>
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
  const thumbInnerRef = useRef<HTMLSpanElement | null>(null);
  const previousRect = useRef<{ left: number; width: number } | null>(null);

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const active = track.querySelector<HTMLElement>(`[data-seg="${value}"]`);
    if (!active) return;
    // Original A's material has a 2px inset on both sides. Keep real button
    // proportions, including fractional pixels, inside that visual track.
    const bounds = track.getBoundingClientRect();
    const button = active.getBoundingClientRect();
    const scale = Math.max(0, bounds.width - 4) / Math.max(1, bounds.width);
    setRect({ left: 2 + (button.left - bounds.left) * scale, width: button.width * scale });
  }, [value]);

  useEffect(() => {
    measure();
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [measure, items.length]);

  useEffect(() => {
    if (!rect) return;
    const old = previousRect.current;
    previousRect.current = rect;
    if (!old) return;
    animateGlideStretch(thumbInnerRef.current, Math.abs(rect.left - old.left), reduce);
  }, [rect, reduce]);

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
          className="gx-seg-thumb"
          style={{
            left: rect.left,
            width: rect.width,
            transition: reduce
              ? 'none'
              : 'left 500ms var(--spring), width 500ms var(--spring)',
          }}
        >
          <span ref={thumbInnerRef} aria-hidden="true" className="block h-full w-full rounded-[inherit]" />
        </span>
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
            tabIndex={active ? 0 : -1}
            onFocus={(event) => event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })}
            onKeyDown={(event) => {
              const current = items.findIndex(candidate => candidate.key === value);
              const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : event.key === 'ArrowRight' ? (current + 1) % items.length : event.key === 'ArrowLeft' ? (current + items.length - 1) % items.length : -1;
              if (next < 0) return;
              event.preventDefault();
              haptic('selection');
              onChange(items[next].key);
              const buttons = event.currentTarget.parentElement?.querySelectorAll<HTMLElement>('[data-seg]');
              buttons?.[next]?.focus();
            }}
            onClick={() => {
              haptic('selection');
              onChange(item.key);
            }}
            className={`hit-44 gx-press relative z-10 inline-flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[11px] px-3 text-[13px] transition-colors ${
              active
                ? rect
                  ? 'font-semibold text-ink'
                  : 'bg-surface font-semibold text-ink shadow-sm dark:bg-[#3a413e]'
                : 'font-medium text-ink-2 hover:text-ink'
            }`}
          >
            {item.label}
            {typeof item.count === 'number' && item.count > 0 && (
              <span className="rounded-[8px] bg-fill-2 px-1.5 py-0.5 text-[12px] font-bold leading-none tabular-nums text-ink-2">
                {item.count > 99 ? '99+' : item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
