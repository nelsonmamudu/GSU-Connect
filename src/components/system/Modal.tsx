import React, { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { OverlayPortal } from '../ui/OverlayPortal';
import { useDialogFocus } from '../../lib/dialogFocus';
import { usePrefersReducedMotion, useSheetOpen } from '../ui/Glass';
import { focusRing } from '../ui/styles';

/**
 * Modal.
 *
 * A task that stops the flow: one decision, one short form, one confirmation.
 * A sheet is for browsing; a modal is for finishing. It is centred, capped at
 * 420px, and never taller than the viewport minus the safe areas.
 *
 * Escape and the Android back button dismiss it through the shared overlay
 * stack, so a modal above a sheet closes first.
 */
export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: React.ReactNode;
  /** Pinned actions. Two buttons at most; the primary goes on the right. */
  footer?: React.ReactNode;
  /** Hides the header close button when the footer already offers Cancel. */
  hideClose?: boolean;
}

export function Modal({ open, onClose, title, description, children, footer, hideClose }: ModalProps) {
  const reduce = usePrefersReducedMotion();
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLElement | null>(null);
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);

  useSheetOpen(open, onClose, panelRef);
  useDialogFocus(open && mounted, panelRef);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const frame = requestAnimationFrame(() => setShown(true));
      return () => cancelAnimationFrame(frame);
    }
    setShown(false);
    const timer = window.setTimeout(() => setMounted(false), reduce ? 120 : 360);
    return () => window.clearTimeout(timer);
  }, [open, reduce]);

  if (!mounted) return null;

  return (
    <OverlayPortal>
      <div
        className="fixed inset-0 z-[75] grid place-items-center px-4"
        style={{
          paddingTop: 'max(16px, env(safe-area-inset-top, 0px))',
          paddingBottom: 'max(16px, env(safe-area-inset-bottom, 0px))',
        }}
      >
        <button
          type="button"
          tabIndex={-1}
          aria-label="Close"
          onClick={onClose}
          className="absolute inset-0 cursor-default bg-[rgba(16,14,11,0.45)] transition-opacity duration-[260ms] dark:bg-[rgba(0,0,0,0.68)]"
          style={{ opacity: shown ? 1 : 0 }}
        />
        <section
          ref={panelRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={description ? descriptionId : undefined}
          className="glass-strong relative flex w-full max-w-[420px] flex-col overflow-hidden rounded-[28px] outline-none"
          style={{
            maxHeight: 'calc(100dvh - 48px)',
            transform: reduce || shown ? 'none' : 'scale(.7)',
            transformOrigin: 'center',
            opacity: shown ? 1 : 0,
            transition: reduce
              ? 'opacity 120ms ease-out'
              : 'transform 450ms var(--spring), opacity 260ms ease-out',
          }}
        >
          <div className="flex items-start justify-between gap-3 px-5 pb-2 pt-5">
            <div className="min-w-0">
              <h2 id={titleId} className="ds-headline break-words">
                {title}
              </h2>
              {description && (
                <p id={descriptionId} className="ds-subtitle mt-1">
                  {description}
                </p>
              )}
            </div>
            {!hideClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${title}`}
                className={`-mr-1 -mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-full ${focusRing}`}
              >
                <span className="grid h-[34px] w-[34px] place-items-center rounded-full bg-fill text-ink-2">
                  <X className="h-[17px] w-[17px]" aria-hidden="true" />
                </span>
              </button>
            )}
          </div>
          {children && (
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4 pt-2">
              {children}
            </div>
          )}
          {footer && (
            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-line px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom,0px))]">
              {footer}
            </div>
          )}
        </section>
      </div>
    </OverlayPortal>
  );
}
