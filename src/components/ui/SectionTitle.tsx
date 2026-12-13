import React from 'react';
import { haptic } from '../../lib/haptics';

interface SectionTitleProps {
  children: React.ReactNode;
  action?: string;
  onAction?: () => void;
  /** `sm` renders the 13px uppercase muted group label used above inset lists. */
  size?: 'lg' | 'sm';
  className?: string;
}

/**
 * Final §5 section header (`.shd`): Title 3 (20px bold) with an optional brand
 * action kept at a full 44px touch target; `size="sm"` is the 13px uppercase
 * inset-group label (`.shd.sm`).
 */
export function SectionTitle({
  children,
  action,
  onAction,
  size = 'lg',
  className = '',
}: SectionTitleProps) {
  return (
    <div
      className={`gx-section-title flex min-h-[44px] items-center justify-between gap-2 px-1 ${
        size === 'sm' ? 'mb-1.5 pt-2' : 'mb-2.5'
      } ${className}`}
    >
      <h2
        className={
          size === 'sm'
            ? 'text-[13px] font-medium uppercase leading-none tracking-[0.05em] text-ink-2'
            : 'font-display text-[20px] font-bold leading-tight text-ink'
        }
      >
        {children}
      </h2>
      {action && onAction && (
        <button
          type="button"
          onClick={() => {
            haptic('light');
            onAction();
          }}
          className="gx-section-action gx-press -mr-2 inline-flex min-h-[44px] shrink-0 items-center rounded-full px-3 text-[15px] font-medium text-brand hover:bg-tint-bg"
        >
          {action}
        </button>
      )}
      {action && !onAction && (
        <span className="gx-section-action shrink-0 pr-1 text-[14px] font-normal leading-none text-ink-2">
          {action}
        </span>
      )}
    </div>
  );
}
