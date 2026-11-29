import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import { X } from 'lucide-react';

/**
 * Liquid Glass primitives.
 *
 * Three shared behaviours live here so every screen gets the same physics:
 *
 *  - `GlassSheet` slides up from the bottom with a rubber-banded drag, dismisses
 *    on a fast flick (velocity-aware) or a long pull, and never traps focus
 *    behind the sheet.
 *  - `GlassSegmented` is one gliding highlight rather than two fading fills, so
 *    switching reads as a single object moving — and it stretches slightly while
 *    travelling, the way a physical pill would.
 *  - `useSheetOpen` is the keyboard-safe dismiss hook both use.
 *
 * Reduced motion is honoured once, here: sheets fade instead of sliding, drag
 * stays but the spring becomes instant.
 */

/**
 * The gliding highlight for the tab capsule.
 *
 * Split into its own component so the stretch animation is driven once per tab
 * change (a component that re-renders every few seconds must not replay its
 * keyframes). The travel itself is a spring, so it stays interruptible: tapping
 * another tab mid-flight redirects from the current position.
 */
export function TabGlide({ index }: { index: number }) {
  const reduce = useReducedMotion();
  const scaleX = useMotionValue(1);

  useEffect(() => {
    if (reduce) return;
    const controls = animate(scaleX, [1, 1.07, 1], {
      duration: 0.44,
      times: [0, 0.5, 1],
      ease: 'easeInOut',
    });
    return () => controls.stop();
  }, [index, reduce, scaleX]);

  return (
    <motion.span
      aria-hidden="true"
      className="gx-tab-glide"
      initial={false}
      animate={{ x: `${index * 100}%` }}
      transition={{ type: 'spring', stiffness: 420, damping: 38, mass: 0.7 }}
      style={{ width: 'calc((100% - 12px) / 5)', scaleX }}
    />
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
  const reduce = useReducedMotion();
  const titleId = useId();
  useSheetOpen(open, onClose);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <motion.button
            type="button"
            aria-label="Close"
            tabIndex={-1}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.2 }}
            onClick={onClose}
            className="absolute inset-0 cursor-default bg-[rgba(6,20,15,0.42)] backdrop-blur-[10px] dark:bg-[rgba(2,8,6,0.6)]"
          />
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={reduce ? { opacity: 0 } : { y: '100%' }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: '100%' }}
            transition={
              reduce
                ? { duration: 0.15 }
                : { type: 'spring', stiffness: 380, damping: 38, mass: 0.9 }
            }
            drag="y"
            dragElastic={{ top: 0, bottom: 0.55 }}
            dragConstraints={{ top: 0, bottom: 0 }}
            onDragEnd={(_, info) => {
              // A flick down (fast velocity) closes even if it did not travel far;
              // a slow pull has to clear a quarter of the sheet.
              const flicked = info.velocity.y > 650 && info.offset.y > 24;
              const pulled = info.offset.y > 170;
              if (flicked || pulled) onClose();
            }}
            className="gx-sheet gx-rim relative flex w-full max-w-xl flex-col overflow-hidden outline-none"
            style={{
              height: size === 'tall' ? '90dvh' : 'auto',
              maxHeight: '92dvh',
              paddingBottom: 'env(safe-area-inset-bottom, 0px)',
            }}
          >
            <div className="relative z-10 flex shrink-0 items-start justify-between gap-3 px-5 pb-3 pt-3">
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
          </motion.section>
        </div>
      )}
    </AnimatePresence>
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
  const reduce = useReducedMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [rect, setRect] = useState<{ left: number; width: number } | null>(null);
  const thumbScale = useMotionValue(1);

  useEffect(() => {
    if (reduce) return;
    const controls = animate(thumbScale, [1, 1.045, 1], {
      duration: 0.34,
      times: [0, 0.55, 1],
      ease: 'easeInOut',
    });
    return () => controls.stop();
  }, [value, reduce, thumbScale]);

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
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{ left: rect.left, width: rect.width }}
          transition={{
            left: { type: 'spring', stiffness: 420, damping: 38 },
            width: { type: 'spring', stiffness: 420, damping: 38 },
          }}
          className="gx-seg-thumb"
          style={{ left: rect.left, width: rect.width, scaleX: thumbScale }}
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
            className={`gx-press relative z-10 inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-colors ${
              active ? 'text-ink' : 'text-ink-muted hover:text-ink-soft'
            }`}
          >
            {item.label}
            {typeof item.count === 'number' && item.count > 0 && (
              <span className="rounded-full bg-brand/15 px-1.5 text-[10.5px] font-bold tabular-nums text-brand">
                {item.count > 99 ? '99+' : item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
