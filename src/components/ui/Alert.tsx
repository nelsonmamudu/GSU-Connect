import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { haptic } from '../../lib/haptics';
import { focusRing } from './styles';

export type AlertVariant = 'error' | 'success' | 'info' | 'warn';

const tones: Record<AlertVariant, string> = {
  error: 'bg-coral-soft border-danger-line text-coral-ink',
  success: 'bg-tint-bg border-success-line text-brand',
  info: 'bg-sky-soft border-info-line text-sky-ink',
  warn: 'bg-gold-soft border-warn-line text-gold-ink',
};

// Colour is never the only signal: every tone carries an icon as well.
const icons: Record<AlertVariant, React.ComponentType<{ className?: string }>> = {
  error: AlertCircle,
  success: CheckCircle2,
  info: Info,
  warn: AlertTriangle,
};

export interface AlertProps {
  variant?: AlertVariant;
  /** Defaults to `alert` for errors/warnings, `status` otherwise. */
  role?: 'alert' | 'status';
  onDismiss?: () => void;
  dismissLabel?: string;
  className?: string;
  children: React.ReactNode;
}

/** Final §5 inline notice: 14px radius soft tint, 14px text, icon + optional 44px dismiss. */
export function Alert({
  variant = 'info',
  role,
  onDismiss,
  dismissLabel = 'Dismiss message',
  className = '',
  children,
}: AlertProps) {
  const resolvedRole = role ?? (variant === 'error' || variant === 'warn' ? 'alert' : 'status');
  const Icon = icons[variant];
  return (
    <div
      role={resolvedRole}
      className={`flex items-start gap-2.5 rounded-[14px] border px-3.5 py-3 text-left text-[14px] leading-snug ${tones[variant]} ${className}`}
    >
      <Icon className="mt-0.5 h-[18px] w-[18px] shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">{children}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={() => {
            haptic('light');
            onDismiss();
          }}
          aria-label={dismissLabel}
          className={`gx-press -mr-2 -my-2.5 grid h-11 w-11 shrink-0 cursor-pointer place-items-center self-center rounded-full opacity-70 hover:opacity-100 ${focusRing}`}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
