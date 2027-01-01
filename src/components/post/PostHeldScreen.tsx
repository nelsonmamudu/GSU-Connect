import React from 'react';
import { DsChevronLeft as ChevronLeft } from '../system/icons';
import { Hourglass } from '../system/icons/final';

/**
 * Chapter 05 · Row 122 — Post held for review.
 *
 * If a post names a person or trips a rule, the writer sees it is waiting
 * rather than a silent failure. Most are cleared in minutes.
 *
 * Door: `?ch05=post-held`
 */
export const PostHeldScreen: React.FC<{
  onClose: () => void;
}> = ({ onClose }) => {
  return (
    <div className="ch05-root ch05-post-held flex flex-1 flex-col bg-surface">
      <div className="flex items-center px-4 pb-2 pt-[max(8px,env(safe-area-inset-top,0px))]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back"
          className="gx-press grid h-11 w-11 place-items-center rounded-full text-brand"
        >
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        <h1 className="w-full text-center text-[17px] font-semibold text-ink">Your post</h1>
        <div className="w-11" />
      </div>

      <div className="flex-1 overflow-y-auto px-4 pt-2">
        {/* Waiting banner */}
        <div className="mx-auto mt-2 max-w-md rounded-[22px] border border-gold/50 bg-gold/10 p-4">
          <div className="flex items-center gap-2 text-[15px] font-bold text-gold-ink">
            <Hourglass className="h-[17px] w-[17px]" aria-hidden="true" />
            Waiting for a quick check
          </div>
          <p className="mt-1 text-[14px] leading-snug text-ink">
            Posts that mention a person by name are checked before they go live. This usually takes a few minutes.
          </p>
        </div>

        {/* Held post preview: a white box with a thin border and normal dark text */}
        <div className="mx-auto mt-3 max-w-md rounded-[22px] border border-line bg-surface p-4">
          <p className="text-[16px] leading-snug text-ink">
            Dr. A. keeps cancelling classes and nobody says anything…
          </p>
        </div>
      </div>

      {/* Footer actions */}
      <div className="bg-surface px-5 pb-[max(16px,env(safe-area-inset-bottom,0px))] pt-3">
        <button
          type="button"
          className="gx-press flex h-[48px] w-full items-center justify-center rounded-full bg-fill text-[16px] font-semibold text-ink"
        >
          Edit post
        </button>
        <button
          type="button"
          className="gx-press flex h-[44px] w-full items-center justify-center text-[16px] font-semibold text-brand"
        >
          Why was this held?
        </button>
      </div>
    </div>
  );
};
