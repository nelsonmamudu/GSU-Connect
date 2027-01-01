import React from 'react';
import {
  Search,
  Bell,
  Heart,
  MessageCircle,
  Repeat2,
  Bookmark,
  BadgeCheck,
  Home,
  Compass,
  GraduationCap,
  Plus,
} from '../system/icons/final';

/**
 * Chapter 05 · Row 125 — Links · preview inside a post.
 *
 * A pasted link becomes a clean preview card. Tapping asks once before
 * leaving the app. Reported links show a red warning.
 *
 * The design draws this as a feed screen: the GSU Connect top bar
 * (avatar, search, bell), the For You / Connections / Campus tabs,
 * a post card by Sani Garba with his verified mark, the link preview
 * card, the engagement bar, and the bottom dock.
 *
 * Door: `?ch05=link-preview`
 */
export const LinkPreviewScreen: React.FC<{
  onOpenLeaving: () => void;
  onBack: () => void;
}> = ({ onOpenLeaving, onBack }) => {
  return (
    <div className="ch05-root ch05-link-preview flex flex-1 flex-col bg-surface">
      {/* GSU Connect top bar */}
      <div className="flex items-center justify-between px-4 pb-2 pt-[max(8px,env(safe-area-inset-top,0px))]">
        <div
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[14px] font-bold text-white"
          style={{ background: 'linear-gradient(135deg, #0a7a4f, #12a56c)' }}
        >
          G
        </div>
        <div className="flex h-9 flex-1 items-center gap-2 rounded-full bg-fill px-4 text-ink-3">
          <Search className="h-4 w-4" aria-hidden="true" />
          Search
        </div>
        <button
          type="button"
          aria-label="Notifications"
          className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink"
        >
          <Bell className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* For You / Connections / Campus tabs */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-2">
        {[
          { label: 'For You', active: true },
          { label: 'Connections', active: false },
          { label: 'Campus', active: false },
        ].map((tab) => (
          <button
            key={tab.label}
            type="button"
            className={`gx-press shrink-0 rounded-full px-4 py-1.5 text-[14px] font-semibold ${
              tab.active ? 'bg-ink text-bg' : 'bg-fill text-ink-2'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Post card */}
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <div className="rounded-[24px] bg-surface p-4 ring-[0.5px] ring-line">
          {/* Author row */}
          <div className="flex items-center gap-2.5">
            <div
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[14px] font-bold text-white"
              style={{ background: 'linear-gradient(135deg, #0a7a4f, #12a56c)' }}
            >
              S
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <span className="truncate text-[15px] font-semibold text-ink">
                  Sani Garba
                </span>
                <BadgeCheck className="h-[16px] w-[16px] shrink-0 text-sky" aria-hidden="true" />
              </div>
              <div className="truncate text-[13px] text-ink-2">
                Computer Science · 4h
              </div>
            </div>
          </div>

          {/* Post text */}
          <p className="mt-2 text-[16px] leading-snug text-ink">
            Scholarship deadline is this Friday, don't sleep on it 👇 {/* emoji-allow: user-content */}
          </p>

          {/* Link preview card */}
          <button
            type="button"
            onClick={onOpenLeaving}
            aria-label="Open link"
            className="mt-3 block w-full overflow-hidden rounded-[20px] bg-surface shadow-[0_0_0_1px_var(--line)]"
          >
            <img
              src="/post-photo-campus.jpg"
              alt="Link preview"
              className="h-[140px] w-full object-cover"
            />
            <div className="p-3">
              <div className="text-[12px] uppercase tracking-wide text-ink-2">
                tetfund.gov.ng
              </div>
              <div className="text-[15px] font-semibold text-ink">
                TETFund undergraduate scholarship 2026/27
              </div>
            </div>
          </button>

          {/* Engagement bar */}
          <div className="mt-3 flex items-center justify-between border-t border-line px-0 py-2.5 text-ink-2">
            <div className="flex gap-5">
              <button type="button" aria-label="Like" className="gx-press flex min-h-[44px] items-center gap-1.5">
                <Heart className="h-6 w-6" aria-hidden="true" />
                73
              </button>
              <button type="button" aria-label="Comments" className="gx-press flex min-h-[44px] items-center gap-1.5">
                <MessageCircle className="h-6 w-6" aria-hidden="true" />
                18
              </button>
              <button type="button" aria-label="Reshare" className="gx-press flex min-h-[44px] items-center gap-1.5">
                <Repeat2 className="h-6 w-6" aria-hidden="true" />
                9
              </button>
            </div>
            <button type="button" aria-label="Bookmark" className="gx-press grid h-11 w-11 place-items-center rounded-full text-ink">
              <Bookmark className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom dock: Home · Explore · Create · Chats · Campus */}
      <div className="flex items-center justify-around border-t border-line px-4 pb-[max(8px,env(safe-area-inset-bottom,0px))] pt-2">
        <button type="button" aria-label="Home" className="gx-press grid h-11 w-11 place-items-center rounded-full text-brand">
          <Home className="h-6 w-6" aria-hidden="true" />
        </button>
        <button type="button" aria-label="Explore" className="gx-press grid h-11 w-11 place-items-center rounded-full text-ink-2">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </button>
        <button type="button" aria-label="Create" className="gx-press grid h-11 w-11 place-items-center rounded-full bg-brand-fill text-on-brand">
          <Plus className="h-6 w-6" aria-hidden="true" />
        </button>
        <button type="button" aria-label="Chats" className="gx-press grid h-11 w-11 place-items-center rounded-full text-ink-2">
          <MessageCircle className="h-6 w-6" aria-hidden="true" />
        </button>
        <button type="button" aria-label="Campus" className="gx-press grid h-11 w-11 place-items-center rounded-full text-ink-2">
          <GraduationCap className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
