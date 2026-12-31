import React from 'react';
import {
  DsChevronLeft as ChevronLeft,
  DsHeart as Heart,
  DsMessage as MessageCircle,
  DsRepeat as Repeat,
  DsSend as Send,
  DsBookmark as Bookmark,
} from '../system/icons';

/**
 * Chapter 05 · Row 125 — Links · preview inside a post.
 *
 * A pasted link becomes a clean preview card. Tapping asks once before
 * leaving the app. Reported links show a red warning.
 *
 * Door: `?ch05=link-preview`
 */
export const LinkPreviewScreen: React.FC<{
  onOpenLeaving: () => void;
  onBack: () => void;
}> = ({ onOpenLeaving, onBack }) => {
  return (
    <div className="ch05-root ch05-link-preview flex flex-1 flex-col bg-surface">
      {/* Nav bar */}
      <div className="flex items-center gap-2 px-4 pb-2 pt-[max(8px,env(safe-area-inset-top,0px))]">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="gx-press grid h-11 w-11 place-items-center rounded-full text-ink"
        >
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Author row */}
        <div className="flex items-center gap-2.5 px-4 pt-2">
          <div
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[14px] font-bold text-white"
            style={{ background: 'linear-gradient(135deg, #ff9500, #ff2d55)' }}
          >
            E
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-semibold text-ink">Economics Guild</div>
            <div className="text-[13px] text-ink-2">Economics · 4h</div>
          </div>
        </div>

        {/* Post text */}
        <p className="mt-2 px-4 text-[16px] leading-snug text-ink">
          Scholarship deadline is this Friday, don't sleep on it 👇 // emoji-allow: user-content
        </p>

        {/* Link preview card */}
        <button
          type="button"
          onClick={onOpenLeaving}
          aria-label="Open link"
          className="mx-4 mt-3 block w-[calc(100%-2rem)] overflow-hidden rounded-[20px] bg-surface shadow-[0_0_0_1px_var(--line)]"
        >
          <img
            src="/post-photo-campus.jpg"
            alt="Link preview"
            className="h-[140px] w-full object-cover"
          />
          <div className="p-3">
            <div className="text-[12px] uppercase tracking-wide text-ink-2">tetfund.gov.ng</div>
            <div className="text-[15px] font-semibold text-ink">
              TETFund undergraduate scholarship 2026/27
            </div>
          </div>
        </button>

        {/* Engagement bar */}
        <div className="mt-3 flex items-center justify-between border-t border-line px-4 py-2.5 text-ink-2">
          <div className="flex gap-5">
            <span className="flex items-center gap-1.5">
              <Heart className="h-6 w-6" aria-hidden="true" />
              73
            </span>
            <span className="flex items-center gap-1.5">
              <MessageCircle className="h-6 w-6" aria-hidden="true" />
              18
            </span>
            <span className="flex items-center gap-1.5">
              <Repeat className="h-6 w-6" aria-hidden="true" />
              9
            </span>
          </div>
          <div className="flex gap-4">
            <button type="button" aria-label="Share" className="gx-press grid h-11 w-11 place-items-center rounded-full text-ink">
              <Send className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" aria-label="Bookmark" className="gx-press grid h-11 w-11 place-items-center rounded-full text-ink">
              <Bookmark className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
