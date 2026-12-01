import React, { useCallback, useRef, useState } from 'react';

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
  /** Opens the context sheet; also reachable by right-clicking. */
  onLongPress?: () => void;
  className?: string;
  /** Set while another sheet is open so a list cannot move underneath it. */
  disabled?: boolean;
}

const ACTION_WIDTH = 52;
/** Travel before a press counts as a drag rather than a tap. */
const DRAG_START = 10;
const SNAP_MS = 220;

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
 *
 * The offset is plain state with a CSS snap, so nothing runs per frame once the
 * finger lifts.
 */
export function SwipeRow({
  children,
  actions,
  onLongPress,
  className = '',
  disabled = false,
}: SwipeRowProps) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const open = useRef(false);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const dragStartX = useRef(0);
  const dragged = useRef(false);
  const lastMove = useRef<{ x: number; at: number; velocity: number }>({ x: 0, at: 0, velocity: 0 });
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
    pointerStart.current = { x: event.clientX, y: event.clientY };
    dragStartX.current = open.current ? -width : 0;
    dragged.current = false;
    moved.current = false;
    longPressFired.current = false;
    lastMove.current = { x: event.clientX, at: performance.now(), velocity: 0 };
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
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
      moved.current = true;
      clearTimer();
    }
    if (Math.abs(dy) > Math.abs(dx)) return;
    if (!dragged.current && Math.abs(dx) < DRAG_START) return;
    if (!dragged.current) {
      dragged.current = true;
      setDragging(true);
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
    const now = performance.now();
    const elapsed = now - lastMove.current.at;
    if (elapsed > 0) lastMove.current.velocity = (event.clientX - lastMove.current.x) / elapsed;
    lastMove.current = { x: event.clientX, at: now, velocity: lastMove.current.velocity };

    // Resist pulling past the exposed width or past closed.
    const raw = dragStartX.current + dx;
    const next =
      raw > 0 ? raw * 0.12 : raw < -width ? -width + (raw + width) * 0.22 : raw;
    setOffset(next);
  };

  const endPress = () => {
    clearTimer();
    pointerStart.current = null;
    if (!dragged.current) return;
    dragged.current = false;
    setDragging(false);
    const shouldOpen = offset < -width / 3 || lastMove.current.velocity < -0.45;
    open.current = shouldOpen;
    setOffset(shouldOpen ? -width : 0);
  };

  const handleClick = (event: React.MouseEvent) => {
    // A click after a swipe or a long press must not also navigate.
    if (longPressFired.current || moved.current) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const revealed = Math.min(1, Math.max(0, -offset / (width * 0.35)));

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Actions sit behind the row, revealed as it slides. */}
      <div
        aria-hidden={!open.current}
        className="absolute inset-y-0 right-0 flex items-stretch gap-1 py-1 pr-1"
        style={{ width, opacity: revealed, transition: dragging ? 'none' : `opacity ${SNAP_MS}ms ease-out` }}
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
                setOffset(0);
                open.current = false;
              }}
              className={`flex w-[48px] flex-col items-center justify-center gap-1 rounded-[14px] text-[12px] font-bold ${tone}`}
            >
              {action.icon}
              <span>{action.label}</span>
            </button>
          );
        })}
      </div>

      <div
        style={{
          transform: `translate3d(${offset}px, 0, 0)`,
          transition: dragging ? 'none' : `transform ${SNAP_MS}ms cubic-bezier(0.32, 0.72, 0, 1)`,
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endPress}
        onPointerCancel={endPress}
        onPointerLeave={endPress}
        onClickCapture={handleClick}
        onContextMenu={(event) => {
          if (!onLongPress) return;
          event.preventDefault();
          onLongPress();
        }}
        className="relative z-10 cursor-pointer touch-pan-y"
      >
        {children}
      </div>
    </div>
  );
}
