import React from 'react';
import { haptic } from '../../lib/haptics';

interface SectionTitleProps {
  children: React.ReactNode;
  action?: string;
  onAction?: () => void;
  className?: string;
}

/**
 * Blueprint section header (§07–§11): 22px Instrument Sans display title with
 * an optional brand action kept at a full 44px touch target.
 */
export function SectionTitle({ children, action, onAction, className = '' }: SectionTitleProps) {
  return (
    <div className={`mb-2.5 flex min-h-[44px] items-center justify-between gap-2 px-1 ${className}`}>
      <h2 className="font-display text-[22px] font-bold leading-none tracking-[-0.025em] text-ink">
        {children}
      </h2>
      {action && onAction && (
        <button
          type="button"
          onClick={() => {
            haptic('light');
            onAction();
          }}
          className="gx-press -mr-2 inline-flex min-h-[44px] shrink-0 items-center rounded-full px-3 text-[14px] font-bold text-brand hover:bg-brand-soft/60"
        >
          {action}
        </button>
      )}
    </div>
  );
}
