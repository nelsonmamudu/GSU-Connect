import React, { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import { OverlayPortal } from '../ui/OverlayPortal';
import { shouldReduceMotion } from '../../lib/motionPref';

/**
 * Toasts.
 *
 * A toast confirms something that already happened and needs no decision:
 * "Copied", "Saved", "Invite sent". It never carries an action the student must
 * take, because it leaves on its own.
 *
 * Placed above the floating tab bar, never behind it, and it keeps out of the
 * safe area. Announced with `role="status"`, so a screen reader hears it without
 * losing focus.
 */

export type ToastTone = 'info' | 'success' | 'danger';

export interface ToastMessage {
  id: string;
  text: string;
  tone: ToastTone;
}

interface ToastApi {
  show: (text: string, tone?: ToastTone, durationMs?: number) => void;
  dismiss: (id?: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const icons: Record<ToastTone, React.ComponentType<{ className?: string }>> = {
  info: Info,
  success: CheckCircle2,
  danger: TriangleAlert,
};

const tones: Record<ToastTone, string> = {
  info: 'text-ink-2',
  success: 'text-brand',
  danger: 'text-danger',
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastMessage[]>([]);
  const timers = useRef(new Map<string, number>());

  const dismiss = useCallback((id?: string) => {
    setItems((prev) => (id ? prev.filter((item) => item.id !== id) : []));
    if (id) {
      const timer = timers.current.get(id);
      if (timer) window.clearTimeout(timer);
      timers.current.delete(id);
    } else {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      timers.current.clear();
    }
  }, []);

  const show = useCallback(
    (text: string, tone: ToastTone = 'info', durationMs = 3200) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setItems((prev) => [...prev.slice(-2), { id, text, tone }]);
      const timer = window.setTimeout(() => dismiss(id), durationMs);
      timers.current.set(id, timer);
    },
    [dismiss],
  );

  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((timer) => window.clearTimeout(timer));
      map.clear();
    };
  }, []);

  const api = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <OverlayPortal>
        <div
          aria-live="polite"
          aria-atomic="false"
          className="pointer-events-none fixed inset-x-0 z-[65] flex flex-col items-center gap-2 px-4"
          style={{
            // Clears the 66px tab capsule and the home indicator on every phone.
            bottom: 'calc(env(safe-area-inset-bottom, 0px) + 96px)',
          }}
        >
          {items.map((item) => {
            const Icon = icons[item.tone];
            return (
              <div
                key={item.id}
                role="status"
                data-tone={item.tone}
                className="ds-toast pointer-events-auto"
                style={{
                  animation: shouldReduceMotion() ? undefined : 'sheet-rise var(--gx-d-sheet) var(--gx-ease-out) both',
                }}
              >
                <Icon className={`h-[18px] w-[18px] shrink-0 ${tones[item.tone]}`} />
                <span className="min-w-0 flex-1">{item.text}</span>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss"
                  className="hit-44 -mr-1 grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-3 active:bg-fill"
                >
                  <span aria-hidden="true" className="text-[17px] leading-none">
                    ×
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </OverlayPortal>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}

/** Local, provider-free toast for a single screen's own confirmation. */
export function InlineToast({
  text,
  tone = 'success',
  onDismiss,
}: {
  text: string;
  tone?: ToastTone;
  onDismiss?: () => void;
}) {
  const id = useId();
  const Icon = icons[tone];
  return (
    <div role="status" id={id} className="ds-toast" data-tone={tone}>
      <Icon className={`h-[18px] w-[18px] shrink-0 ${tones[tone]}`} />
      <span className="min-w-0 flex-1">{text}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="hit-44 -mr-1 grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-3 active:bg-fill"
        >
          <span aria-hidden="true" className="text-[17px] leading-none">
            ×
          </span>
        </button>
      )}
    </div>
  );
}
