import React, { useCallback, useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';

export interface SwipeAction {
  key: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  /** `danger` paints red; `brand` is the affirmative one (pin). */
  tone?: 'default' | 'brand' | 'warn' | 'danger';
}

interface SwipeRowProps {
  children: React.ReactNode;
  actions: SwipeAction[];
  /** Opens the glass context sheet; also reachable by right-clicking. */
  onLongPress?: () => void;
  className?: string;
  /** Set while another sheet is open so a list cannot move underneath it. */
  disabled?: boolean;
}

const ACTION_WIDTH = 52;

/**
 * A list row that reveals quick actions on a horizontal swipe, and opens a
 * context sheet on a long press.
 *
 * Why hand-rolled rather than a drag library:
 *  - Vertical feed scrolling must stay untouched, so the drag is locked to the
 *    horizontal axis and only starts after ~10px of travel;
 *  - A click that follows a drag must not open the conversation, so navigation
 *    is gated on the row actually being at rest;
 *  - A long press must not fire while the finger is moving, so the timer is
 *    cancelled on the first real movement.
 */
export function SwipeRow({
  children,
  actions,
  onLongPress,
  className = '',
  disabled = false,
}: SwipeRowProps) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const open = useRef(false);
  const pointerStart = useRef<{ x: number; y: number; t: number } | null>(null);
  const longPressTimer = useRef<number | null>(null);
  const longPressFired = useRef(false);
  const moved = useRef(false);
  const width = actions.length * ACTION_WIDTH;

  const clearTimer = useCallback(() => {
    if (longPressTimer.current) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }, []);

  const handlePointerDown = (event: React.PointerEvent) => {
    if (disabled) return;
    pointerStart.current = { x: event.clientX, y: event.clientY, t: Date.now() };
    moved.current = false;
    longPressFired.current = false;
    if (onLongPress) {
      clearTimer();
      longPressTimer.current = window.setTimeout(() => {
        longPressFired.current = true;
        onLongPress();
      }, 450);
    }
  };

  const handlePointerMove = (event: React.PointerEvent) => {
    const start = pointerStart.current;
    if (!start) return;
    const dx = Math.abs(event.clientX - start.x);
    const dy = Math.abs(event.clientY - start.y);
    if (dx > 8 || dy > 8) {
      moved.current = true;
      clearTimer();
    }
  };

  const endPress = () => {
    clearTimer();
    pointerStart.current = null;
  };

  const handleClick = (event: React.MouseEvent) => {
    // A click after a swipe or a long press must not also navigate.
    if (longPressFired.current || Math.abs(x.get()) > 4) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  // Translucent rows would otherwise show the buttons behind them at rest.
  const actionsOpacity = useTransform(x, [-width * 0.35, -4, 0], [1, 0.15, 0]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Actions sit behind the row, revealed as it slides. */}
      <motion.div
        aria-hidden={!open.current}
        className="absolute inset-y-0 right-0 flex items-stretch gap-1 py-1 pr-1"
        style={{ width, opacity: actionsOpacity }}
      >
        {actions.map((action) => {
          const tone =
            action.tone === 'danger'
              ? 'bg-danger text-danger-on'
              : action.tone === 'brand'
                ? 'bg-brand text-on-brand'
                : action.tone === 'warn'
                  ? 'bg-warn-bg text-warn border border-warn-line'
                  : 'gx-chip text-ink-soft';
          return (
            <button
              key={action.key}
              type="button"
              onClick={() => {
                action.onClick();
                x.set(0);
                open.current = false;
              }}
              className={`flex w-[48px] flex-col items-center justify-center gap-1 rounded-[14px] text-[10px] font-bold ${tone}`}
            >
              {action.icon}
              <span>{action.label}</span>
            </button>
          );
        })}
      </motion.div>

      <motion.div
        drag={disabled ? false : 'x'}
        dragDirectionLock
        dragConstraints={{ left: -width, right: 0 }}
        dragElastic={{ left: 0.22, right: 0.02 }}
        dragMomentum={false}
        style={{ x }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endPress}
        onPointerCancel={endPress}
        onPointerLeave={endPress}
        onDragEnd={(_, info) => {
          clearTimer();
          const shouldOpen = info.offset.x < -width / 3 || info.velocity.x < -450;
          const next = shouldOpen ? -width : 0;
          open.current = shouldOpen;
          if (reduce) x.set(next);
          else {
            // A small spring, no bounce: the row is content, not a toy.
            const start = x.get();
            const startTime = performance.now();
            const step = () => {
              const t = Math.min(1, (performance.now() - startTime) / 220);
              const eased = 1 - Math.pow(1 - t, 3);
              x.set(start + (next - start) * eased);
              if (t < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
          }
        }}
        onClickCapture={handleClick}
        onContextMenu={(event) => {
          if (!onLongPress) return;
          event.preventDefault();
          onLongPress();
        }}
        className="relative z-10 cursor-pointer touch-pan-y"
      >
        {children}
      </motion.div>
    </div>
  );
}
