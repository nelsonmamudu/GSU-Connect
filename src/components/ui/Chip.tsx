import React from 'react';
import { focusRing } from './styles';
import { haptic } from '../../lib/haptics';

export interface ChipProps {
  /** Selected chips read as filled, not just outlined. */
  active?: boolean;
  /** Rendered tabular so a changing count cannot shift the label. */
  count?: number;
  onClick?: () => void;
  /** Optional accessible label when the visible text alone is ambiguous. */
  label?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Filter chip. Resting, hover and active are three visually distinct states,
 * and `aria-pressed` carries the state to assistive tech so colour is never the
 * only signal.
 */
export function Chip({
  active,
  count,
  onClick,
  label,
  className = '',
  children,
}: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={Boolean(active)}
      aria-label={label}
      onClick={() => {
        haptic('selection');
        onClick?.();
      }}
      className={`gx-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-[13px] font-semibold transition-colors cursor-pointer ${focusRing} ${
        active
          ? 'chip-selected'
          : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink'
      } ${className}`}
    >
      <span>{children}</span>
      {typeof count === 'number' && <span className="tabular-nums">({count})</span>}
    </button>
  );
}

export interface ChipRowProps {
  label: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Filter chips that wrap onto extra lines when the row is too narrow. A sideways
 * scroller used to hide the last filters on a phone with no sign they existed.
 */
export function ChipRow({ label, className = '', children }: ChipRowProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`flex min-w-0 flex-wrap gap-1.5 py-0.5 ${className}`}
    >
      {children}
    </div>
  );
}
