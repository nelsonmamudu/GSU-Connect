import React from 'react';

/**
 * Final §3 / §5 badges:
 * - Soft label tones use 7px rounded chips (`--tint-bg` / soft tint + AA ink).
 * - `unread` = solid GSU Green + white capsule (chat unread ONLY).
 * - `system` = solid system Red + white capsule (bell / urgent notice alerts).
 */
export type BadgeTone =
  | 'neutral'
  | 'brand'
  | 'warn'
  | 'info'
  | 'danger'
  | 'unread'
  | 'system';

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-fill text-ink-2',
  brand: 'bg-tint-bg text-brand',
  warn: 'bg-gold-soft text-gold-ink',
  info: 'bg-sky-soft text-sky-ink',
  danger: 'bg-coral-soft text-coral-ink',
  unread: 'bg-brand-fill text-on-brand',
  system: 'bg-[var(--red-badge)] text-white',
};

export interface BadgeProps {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}

export function Badge({ tone = 'neutral', className = '', children }: BadgeProps) {
  const isCount = tone === 'unread' || tone === 'system';
  return (
    <span
      className={`inline-flex items-center justify-center gap-1 text-[12px] font-semibold leading-none tabular-nums ${
        isCount
          ? 'min-w-[21px] h-[21px] rounded-full px-1.5 font-bold'
          : 'rounded-full px-2 py-[3px]'
      } ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
