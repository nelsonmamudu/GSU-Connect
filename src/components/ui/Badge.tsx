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
  unread: 'bg-brand-fill text-white',
  system: 'bg-[#ff3b30] text-white',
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
          : 'rounded-[7px] px-[7px] py-[3px]'
      } ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
