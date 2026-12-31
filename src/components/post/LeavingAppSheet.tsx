import React from 'react';
import { ExternalLink } from '../system/icons/final';
import { useToast } from '../system/Toast';
import { haptic } from '../../lib/haptics';

/**
 * Chapter 05 · Row 126 — Links · leaving GSU Connect.
 *
 * The only interruption before an outside link. One line, the real address,
 * two buttons. Open link → in-app/system browser. Cancel → closes.
 *
 * Door: `?ch05=leaving-app`
 */
export const LeavingAppSheet: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const toast = useToast();

  const handleOpen = () => {
    haptic('light');
    toast.show('Opening link…');
    onClose();
  };

  return (
    <div className="ch05-root ch05-leaving-app flex flex-1 flex-col">
      <div className="ch05-scrim absolute inset-0 z-40 bg-black/35" onClick={onClose} aria-hidden="true" />
      <div className="ch05-sheet absolute inset-x-0 bottom-0 z-50 rounded-t-[28px] bg-surface px-6 pb-6 pt-4 shadow-[0_-8px_40px_rgba(0,0,0,0.18)]">
        {/* Drag handle */}
        <div className="mx-auto h-[5px] w-10 rounded-full bg-line mb-4" />

        <div className="px-6 pt-2 text-center">
          {/* Icon */}
          <div className="mx-auto flex h-[52px] w-[52px] items-center justify-center rounded-full bg-fill">
            <ExternalLink className="h-6 w-6 text-ink" aria-hidden="true" />
          </div>

          {/* Title */}
          <h2 className="mt-3 text-[20px] font-bold text-ink">You're leaving GSU Connect</h2>

          {/* URL */}
          <p className="mt-1 break-all text-[14px] text-ink-2">tetfund.gov.ng/scholarship-2026</p>

          {/* Buttons */}
          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={handleOpen}
              className="gx-press flex h-[48px] w-full items-center justify-center rounded-full bg-brand-fill text-[16px] font-semibold text-on-brand"
            >
              Open link
            </button>
            <button
              type="button"
              onClick={onClose}
              className="gx-press flex h-[48px] w-full items-center justify-center rounded-full text-[16px] font-semibold text-ink-2"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
