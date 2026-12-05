import React from 'react';
import { focusRing } from './styles';
import { haptic } from '../../lib/haptics';

export interface ChipProps {
  /** Selected chips fill with GSU Green + white (Final §5). */
  active?: boolean;
  /** Rendered as a tabular count pill so a changing count cannot shift the label. */
  count?: number;
  onClick?: () => void;
  /** Optional accessible label when the visible text alone is ambiguous. */
  label?: string;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Final §5 Chip: resting = white + 0.5px hairline, 14px medium; selected =
 * tint fill + white; optional count pill (grey fill resting, white@25% when on).
 * Real box stays ≥44px tall per the repo's touch-target guardrail.
 */
export function Chip({
  active,
  count,
  onClick,
  label,
  disabled,
  className = '',
  children,
}: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={Boolean(active)}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        haptic('selection');
        onClick?.();
      }}
      className={`gx-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-[14px] transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${focusRing} ${
        active
          ? 'chip-selected font-semibold'
          : 'border-line bg-surface font-medium text-ink-2 hover:border-line-strong hover:text-ink'
      } ${className}`}
    >
      <span>{children}</span>
      {typeof count === 'number' && (
        <span
          className={`rounded-[8px] px-1.5 py-0.5 text-[12px] font-bold leading-none tabular-nums ${
            active ? 'bg-white/25 text-white' : 'bg-fill-2 text-ink-2'
          }`}
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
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
      className={`flex min-w-0 flex-wrap gap-2 py-0.5 ${className}`}
    >
      {children}
    </div>
  );
}
