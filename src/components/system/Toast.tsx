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
  const [item, setItem] = useState<ToastMessage | null>(null);
  const timer = useRef<number | null>(null);
  const activeId = useRef<string | null>(null);
  const exitTimer = useRef<number | null>(null);
  const [exiting, setExiting] = useState(false);

  const clearTimer = useCallback(() => {
    if (timer.current) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const dismiss = useCallback((id?: string) => {
    if (id && activeId.current !== id) return;
    activeId.current = null;
    clearTimer();
    if (exitTimer.current) window.clearTimeout(exitTimer.current);
    if (!item) return;
    setExiting(true);
    exitTimer.current = window.setTimeout(() => {
      setItem(null);
      setExiting(false);
      exitTimer.current = null;
    }, shouldReduceMotion() ? 0 : 300);
  }, [clearTimer, item]);

  const show = useCallback(
    (text: string, tone: ToastTone = 'info', durationMs = 3200) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      // One toast at a time: a new message replaces the one already showing.
      clearTimer();
      if (exitTimer.current) window.clearTimeout(exitTimer.current);
      exitTimer.current = null;
      setExiting(false);
      activeId.current = id;
      setItem({ id, text, tone });
      timer.current = window.setTimeout(() => {
        if (activeId.current === id) dismiss(id);
      }, durationMs);
    },
    [clearTimer, dismiss],
  );

  useEffect(() => () => { clearTimer(); if (exitTimer.current) window.clearTimeout(exitTimer.current); }, [clearTimer]);
  useEffect(() => {
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<{ text?: string; tone?: ToastTone }>).detail;
      if (detail?.text) show(detail.text, detail.tone ?? 'info');
    };
    window.addEventListener('gsu:toast', onToast);
    return () => window.removeEventListener('gsu:toast', onToast);
  }, [show]);

  const api = useMemo(() => ({ show, dismiss }), [show, dismiss]);
  const Icon = icons[item?.tone ?? 'info'];

  return (
    <ToastContext.Provider value={api}>
      {children}
      <OverlayPortal>
        <div
          aria-live="polite"
          aria-atomic="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-[65] flex flex-col items-center gap-2 px-4"
          style={{ top: 'calc(env(safe-area-inset-top, 0px) + 8px)' }}
        >
          {item && (
            <div
              key={item.id}
              role="status"
              data-tone={item.tone}
              className="ds-toast glass-strong pointer-events-auto"
              style={{
                animation: shouldReduceMotion() ? undefined : exiting
                  ? 'toastOut 300ms ease-in both'
                  : 'toastIn 500ms var(--spring) both',
              }}
            >
              <Icon className={`h-[18px] w-[18px] shrink-0 ${tones[item.tone]}`} />
              <span className="min-w-0 flex-1">{item.text}</span>
            </div>
          )}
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
