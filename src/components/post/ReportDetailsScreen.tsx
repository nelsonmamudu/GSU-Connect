import React, { useState } from 'react';
import { DsChevronLeft as ChevronLeft, DsSend as Send } from '../system/icons';
import { useToast } from '../system/Toast';
import { haptic } from '../../lib/haptics';

/**
 * Chapter 05 · Row 112 — Report · add details.
 *
 * After choosing a report reason, the student adds optional context before
 * sending. Self-harm reasons skip this screen and go straight to "Get help
 * now"; everything else lands here. Back/close returns to the previous screen.
 *
 * Door: `?ch05=report-details`
 */
export const ReportDetailsScreen: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const toast = useToast();
  const [details, setDetails] = useState('');

  const handleSend = () => {
    haptic('light');
    toast.show('Report sent');
    onClose();
  };

  return (
    <div className="ch05-root ch05-report flex flex-1 flex-col bg-surface">
      <div className="flex items-center gap-2 px-4 pb-2 pt-[max(8px,env(safe-area-inset-top,0px))]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back"
          className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink"
        >
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        <h1 className="text-[17px] font-semibold text-ink">Report</h1>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pt-3">
        <h2 className="text-[24px] font-bold tracking-[-0.02em] text-ink">
          Anything else we should know?
        </h2>
        <p className="mt-1 text-[14px] text-ink-2">
          Optional. Reports are confidential.
        </p>

        <label className="mt-5 block">
          <span className="block text-[13px] font-semibold text-ink-2">Details</span>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Tell us what happened"
            autoFocus
            className="mt-1.5 min-h-[140px] w-full resize-none rounded-[14px] border border-line bg-fill px-3.5 py-3 text-[17px] leading-snug text-ink outline-none placeholder:text-ink-3 focus:border-brand"
          />
        </label>
      </div>

      <div className="border-t border-line bg-surface px-5 pb-[max(16px,env(safe-area-inset-bottom,0px))] pt-3">
        <button
          type="button"
          onClick={handleSend}
          className="gx-press flex h-[48px] w-full items-center justify-center gap-2 rounded-full bg-brand-fill text-[16px] font-semibold text-on-brand"
        >
          <Send className="h-5 w-5" aria-hidden="true" />
          Send report
        </button>
      </div>
    </div>
  );
};
