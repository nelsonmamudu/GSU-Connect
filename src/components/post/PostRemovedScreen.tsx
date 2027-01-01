import React from 'react';
import { DsChevronLeft as ChevronLeft } from '../system/icons';
import { ShieldAlert, TriangleAlert } from '../system/icons/final';

/**
 * Chapter 05 · Row 123 — Post removed · reason, strike and appeal.
 *
 * The page behind the "Your post was removed" row: what was removed, which
 * rule, the strike count and when it ends, and one clear Appeal button.
 *
 * Door: `?ch05=post-removed`
 */
export const PostRemovedScreen: React.FC<{
  onClose: () => void;
}> = ({ onClose }) => {
  return (
    <div className="ch05-root ch05-post-removed flex flex-1 flex-col bg-surface">
      <div className="flex items-center px-4 pb-2 pt-[max(8px,env(safe-area-inset-top,0px))]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back"
          className="gx-press flex min-h-[44px] items-center gap-1.5 rounded-full text-brand"
        >
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          <span className="text-[17px] font-semibold">Notifications</span>
        </button>
        <h1 className="ml-2 text-[17px] font-semibold text-ink">
          Post removed
        </h1>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pt-3">
        {/* Removed card */}
        <div className="mx-auto max-w-md rounded-[22px] bg-fill p-4">
          <div className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wider text-ink-2">
            <ShieldAlert className="h-[14px] w-[14px]" aria-hidden="true" />
            What was removed
          </div>
          <div className="mt-1.5 rounded-[14px] bg-surface p-3 text-[15px] text-ink-2">
            "…" a post from 2 days ago
          </div>
          <div className="mt-3 text-[13px] font-bold uppercase tracking-wider text-ink-2">Rule</div>
          <div className="text-[16px] font-semibold text-ink">Bullying or harassment</div>
          <div className="mt-1 text-[14px] text-ink-2">It targeted a named student.</div>
        </div>

        {/* Strike row: plain on the surface in light; in dark the design
            plate draws it as a rounded card on the same lifted tone as the
            removed card above (bg-fill, radius 22, ~14px top/bottom, 16px
            left/right). Keep the orange square, text and chevron inside. */}
        <div className="mx-auto mt-3 max-w-md">
          <button
            type="button"
            className="gx-press flex w-full items-center gap-3 px-1 py-3.5 text-left dark:rounded-[22px] dark:bg-fill dark:px-4"
          >
            <span className="grid h-[28px] w-[28px] shrink-0 place-items-center rounded-[8px]" style={{ backgroundColor: '#FF9500' }}>
              <TriangleAlert className="h-[18px] w-[18px] text-white" aria-hidden="true" />
            </span>
            <div className="flex-1">
              <div className="text-[15px] font-semibold text-ink">Strike 1 of 3</div>
              <div className="text-[13px] text-ink-2">Ends on 12 Mar 2027</div>
            </div>
            <svg className="h-5 w-5 shrink-0 text-ink-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m9 5 7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Footer actions */}
      <div className="bg-surface px-5 pb-[max(16px,env(safe-area-inset-bottom,0px))] pt-3">
        <button
          type="button"
          className="gx-press flex h-[48px] w-full items-center justify-center rounded-full bg-brand-fill text-[16px] font-semibold text-on-brand"
        >
          Appeal this decision
        </button>
        <button
          type="button"
          className="gx-press flex h-[44px] w-full items-center justify-center text-[16px] font-semibold text-brand"
        >
          Read the guidelines
        </button>
      </div>
    </div>
  );
};
