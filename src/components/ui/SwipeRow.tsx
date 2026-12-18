import React, { useCallback, useEffect, useRef, useState } from 'react';
import { haptic } from '../../lib/haptics';

export interface SwipeAction {
  key: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  /** `danger` paints coral; `brand` is the affirmative one (pin). */
  tone?: 'default' | 'brand' | 'warn' | 'danger';
}

interface SwipeRowProps {
  children: React.ReactNode;
  /** Revealed by swiping LEFT (Blueprint §08: Mute · Archive). */
  actions: SwipeAction[];
  /** Revealed by swiping RIGHT (Blueprint §08: Pin). */
  leadingActions?: SwipeAction[];
  /** Opens the context sheet; also reachable by right-clicking. */
  onLongPress?: () => void;
  className?: string;
  /** Set while another sheet is open so a list cannot move underneath it. */
  disabled?: boolean;
}

const ACTION_WIDTH = 76;
let openRow: { id: number; close: () => void } | null = null;
let swipeRowSequence = 0;
/** Travel before a press counts as a drag rather than a tap. */
const DRAG_START = 10;
const SNAP_MS = 550;

function toneClass(tone: SwipeAction['tone']): string {
  switch (tone) {
    case 'danger':
      return 'bg-[var(--red-badge)] text-white';
    case 'brand':
      return 'bg-brand-fill text-on-brand';
    case 'warn':
      return 'bg-[#FF9500] text-[#1b1200]';
    default:
      return 'bg-[#6E6E73] text-white';
  }
}

/**
 * Bidirectional swipe row (Blueprint §08):
 *   swipe right → Pin · swipe left → Mute & Archive · long-press → more.
 *
 * Vertical scrolling keeps priority: horizontal drag only starts once |dx| > 10
 * and |dx| > |dy|. A tap after a drag or long-press never opens the chat.
 */
export function SwipeRow({
  children,
  actions,
  leadingActions = [],
  onLongPress,
  className = '',
  disabled = false,
}: SwipeRowProps) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [closingOther, setClosingOther] = useState(false);
  const rowId = useRef(++swipeRowSequence);
  const restOffset = useRef(0);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const dragStartX = useRef(0);
  const dragged = useRef(false);
  const lastMove = useRef({ x: 0, at: 0, velocity: 0 });
  const longPressTimer = useRef<number | null>(null);
  const longPressFired = useRef(false);
  const moved = useRef(false);
  const hapticSide = useRef<0 | -1 | 1>(0);

  const leftWidth = leadingActions.length * ACTION_WIDTH;
  const rightWidth = actions.length * ACTION_WIDTH;
  const leftOpen = restOffset.current > 0 && leftWidth > 0;
  const rightOpen = restOffset.current < 0 && rightWidth > 0;

  const clearTimer = useCallback(() => {
    if (longPressTimer.current) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimer();
      if (openRow?.id === rowId.current) openRow = null;
    };
  }, [clearTimer]);

  const close = useCallback((fromOther = false) => {
    restOffset.current = 0;
    setOffset(0);
    setClosingOther(fromOther);
    if (openRow?.id === rowId.current) openRow = null;
    if (fromOther) window.setTimeout(() => setClosingOther(false), 510);
  }, []);

  const closeAnotherRow = () => {
    if (openRow && openRow.id !== rowId.current) openRow.close();
  };

  const handlePointerDown = (event: React.PointerEvent) => {
    if (disabled) return;
    // Only primary pointer (touch / left mouse) drags.
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    closeAnotherRow();
    pointerStart.current = { x: event.clientX, y: event.clientY };
    dragStartX.current = restOffset.current;
    dragged.current = false;
    moved.current = false;
    longPressFired.current = false;
    hapticSide.current = restOffset.current > 0 ? 1 : restOffset.current < 0 ? -1 : 0;
    lastMove.current = { x: event.clientX, at: performance.now(), velocity: 0 };
    if (onLongPress && restOffset.current === 0) {
      clearTimer();
      longPressTimer.current = window.setTimeout(() => {
        longPressFired.current = true;
        haptic('selection');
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
    if (!dragged.current && Math.abs(dy) > Math.abs(dx)) return;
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

    const raw = dragStartX.current + dx;
    let next: number;
    if (raw > leftWidth) next = leftWidth + (raw - leftWidth) * 0.2;
    else if (raw < -rightWidth) next = -rightWidth + (raw + rightWidth) * 0.2;
    else next = raw;
    if (leftWidth === 0 && next > 0) next = 0;
    if (rightWidth === 0 && next < 0) next = 0;

    const side: 0 | -1 | 1 =
      next > leftWidth / 3 && leftWidth > 0 ? 1 : next < -rightWidth / 3 && rightWidth > 0 ? -1 : 0;
    if (side !== hapticSide.current) {
      hapticSide.current = side;
      if (side !== 0) haptic('selection');
    }
    setOffset(next);
  };

  const endPress = () => {
    clearTimer();
    pointerStart.current = null;
    if (!dragged.current) return;
    dragged.current = false;
    setDragging(false);
    let target = 0;
    if (leftWidth > 0 && (offset > leftWidth / 2 || lastMove.current.velocity > 0.5) && offset > 0) {
      target = leftWidth;
    } else if (
      rightWidth > 0 &&
      (offset < -rightWidth / 2 || lastMove.current.velocity < -0.5) &&
      offset < 0
    ) {
      target = -rightWidth;
    }
    if (target !== 0) {
      closeAnotherRow();
      openRow = { id: rowId.current, close: () => close(true) };
    } else if (openRow?.id === rowId.current) {
      openRow = null;
    }
    restOffset.current = target;
    setOffset(target);
  };

  const handleClick = (event: React.MouseEvent) => {
    if (longPressFired.current || moved.current) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    // Tapping an already-open row closes it instead of opening the chat.
    if (restOffset.current !== 0) {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  };

  const leftReveal = leftWidth > 0 ? Math.min(1, Math.max(0, offset / (leftWidth * 0.3))) : 0;
  const rightReveal = rightWidth > 0 ? Math.min(1, Math.max(0, -offset / (rightWidth * 0.3))) : 0;

  const renderButtons = (list: SwipeAction[], side: 'left' | 'right') => (
    <div
      aria-hidden={side === 'left' ? !leftOpen : !rightOpen}
      className={`absolute inset-y-0 ${side === 'left' ? 'left-0' : 'right-0'} flex items-stretch`}
      style={{
        width: side === 'left' ? leftWidth : rightWidth,
        opacity: side === 'left' ? leftReveal : rightReveal,
        pointerEvents: (side === 'left' ? leftOpen : rightOpen) ? 'auto' : 'none',
        transition: dragging ? 'none' : `opacity ${closingOther ? 500 : SNAP_MS}ms var(--spring)`,
      }}
    >
      {list.map((action) => (
        <button
          key={action.key}
          type="button"
          tabIndex={(side === 'left' ? leftOpen : rightOpen) ? 0 : -1}
          aria-label={action.label}
          onClick={() => {
            haptic('light');
            action.onClick();
            close();
          }}
          className={`flex min-h-[44px] w-[76px] flex-col items-center justify-center gap-1 text-[12px] font-semibold ${toneClass(action.tone)}`}
        >
          {action.icon}
          <span>{action.label}</span>
        </button>
      ))}
    </div>
  );

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {leadingActions.length > 0 && renderButtons(leadingActions, 'left')}
      {actions.length > 0 && renderButtons(actions, 'right')}

      <div
        style={{
          transform: `translate3d(${offset}px, 0, 0)`,
          transition: dragging ? 'none' : `transform ${closingOther ? 500 : SNAP_MS}ms var(--spring)`,
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endPress}
        onPointerCancel={endPress}
        onClickCapture={handleClick}
        onContextMenu={(event) => {
          if (!onLongPress) return;
          event.preventDefault();
          onLongPress();
        }}
        className="relative z-10 cursor-pointer touch-pan-y bg-surface"
      >
        {children}
      </div>
    </div>
  );
}
