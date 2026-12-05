import React from 'react';
import { haptic } from '../../lib/haptics';
import { Spinner } from './Spinner';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'gray'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'dangerSolid'
  | 'glass';

export type ButtonSize = 'sm' | 'md' | 'lg';

const base =
  'gx-press inline-flex items-center justify-center gap-2 font-semibold rounded-full transition-[background-color,color,transform,opacity] cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:ring-focus aria-disabled:opacity-60 aria-disabled:cursor-not-allowed';

// Final §3.3: Primary 50pt · Medium 42–44 · Small 32–44. All boxes stay ≥44px
// tall so tests/touch-targets.test.mjs (real getBoundingClientRect ≥ 44) holds.
const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-4 text-[14px]',
  md: 'min-h-[44px] px-5 text-[15px]',
  lg: 'min-h-[50px] px-6 text-[17px]',
};

// Final §5 Button: Primary tint fill + specular top bevel · Secondary tintBg +
// tint text · Gray system --fill · Destructive red tint (solid red only inside
// confirm alerts, at an AA-safe #D92D20 so white text clears 4.95:1).
const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-fill hover:bg-brand-fill-hover text-on-brand shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_12px_rgba(10,122,79,0.28)]',
  secondary: 'bg-tint-bg text-brand hover:bg-brand-soft',
  gray: 'bg-fill text-ink hover:bg-fill-2',
  outline:
    'bg-surface border border-line text-ink hover:border-line-strong hover:bg-sunken/60',
  ghost: 'text-ink-2 hover:bg-fill hover:text-ink',
  danger: 'bg-[rgba(255,59,48,0.12)] text-[#c2261d] hover:bg-[rgba(255,59,48,0.18)] dark:bg-coral-soft dark:text-coral-ink dark:hover:bg-coral-soft/80',
  dangerSolid:
    'bg-[#d92d20] hover:bg-[#c7251b] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_12px_rgba(217,45,32,0.28)]',
  // No paint of its own: the element carries the surface classes instead.
  glass: '',
};

/**
 * Both labels occupy the same grid cell, so the button is always at least as
 * wide as the wider of the two. A busy label like "Checking…" therefore cannot
 * make the button jump under the user's finger.
 */
function ButtonLabel({
  busy,
  busyLabel,
  children,
}: {
  busy: boolean;
  busyLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-grid items-center min-w-0">
      <span
        className={`col-start-1 row-start-1 inline-flex items-center justify-center gap-2 ${
          busy ? 'invisible' : ''
        }`}
      >
        {children}
      </span>
      {busy && busyLabel && (
        <span className="col-start-1 row-start-1 text-center">{busyLabel}</span>
      )}
    </span>
  );
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  full?: boolean;
  loading?: boolean;
  /** Label announced while `loading` is true. */
  loadingLabel?: string;
}

/**
 * Busy is not disabled. While `loading` is true the button keeps focus and stays
 * in the tab order, reports `aria-busy`, and ignores presses — greying it out
 * with the `disabled` attribute would drop the user's place mid-request.
 * Double-submit protection therefore has to live in the owning handler too.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  full,
  loading,
  loadingLabel,
  className = '',
  children,
  disabled,
  type = 'button',
  onClick,
  ...rest
}: ButtonProps) {
  const busy = Boolean(loading);
  return (
    <button
      type={type}
      disabled={disabled}
      aria-disabled={busy || undefined}
      aria-busy={busy || undefined}
      onClick={(e) => {
        if (busy) {
          e.preventDefault();
          return;
        }
        haptic(variant === 'dangerSolid' ? 'warning' : 'light');
        onClick?.(e);
      }}
      className={`${base} ${sizes[size]} ${variants[variant]} ${full ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {busy && <Spinner className="w-4 h-4" label={loadingLabel} />}
      <ButtonLabel busy={busy} busyLabel={loadingLabel}>
        {children}
      </ButtonLabel>
    </button>
  );
}
