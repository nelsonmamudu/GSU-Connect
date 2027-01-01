import React from 'react';
import { DsChevronLeft as ChevronLeft } from '../system/icons';
import { ThumbTack, MessageCircleOff, Heart, MessageCircle, Repeat2, Bookmark, BadgeCheck, MoreHorizontal } from '../system/icons/final';
import { UserAvatar } from '../UserAvatar';

/**
 * Chapter 05 · Row 101 — Post · pinned, comments off and edited.
 *
 * Three sub-states of the same post surface, each shown one at a time:
 *   - `pinned`       — a pin on top of the profile grid
 *   - `comments-off` — the comment box replaced by a lock line
 *   - `edited`       — a quiet "Edited" label with the edit time
 *
 * Door: `?ch05=post-pinned` / `?ch05=post-comments-off` / `?ch05=post-edited`
 */
export type PostStateVariant = 'pinned' | 'comments-off' | 'edited';

export const PostStatesScreen: React.FC<{
  variant: PostStateVariant;
  onClose: () => void;
}> = ({ variant, onClose }) => {
  const showPin = variant === 'pinned';
  const showCommentsOff = variant === 'comments-off';
  const showEdited = variant === 'edited';
  const editedLabel = showEdited ? ' · Edited' : '';

  return (
    <div className="ch05-root ch05-post-states flex flex-1 flex-col bg-surface">
      <div className="flex items-center px-4 pb-2 pt-[max(8px,env(safe-area-inset-top,0px))]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back"
          className="gx-press grid h-11 w-11 place-items-center rounded-full text-brand"
        >
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        <h1 className="w-full text-center text-[17px] font-semibold text-ink">Post</h1>
        <div className="w-11" />
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Pinned label */}
        {showPin && (
          <div className="flex items-center gap-1.5 px-4 pt-1 text-[13px] font-semibold text-ink-2">
            <ThumbTack className="h-[14px] w-[14px]" aria-hidden="true" />
            Pinned to your profile
          </div>
        )}

        {/* Author row */}
        <div className="flex items-center gap-2 px-4 pt-2">
          <button type="button" className="shrink-0 min-h-[44px] min-w-[44px]">
            <UserAvatar name="Amina Bello" photoURL="/launch/people-1.jpg" size="md" />
          </button>
          <div className="flex-1">
            <div className="flex items-center gap-1">
              <span className="text-[15px] font-semibold text-ink">Amina Bello</span>
              <BadgeCheck className="h-[14px] w-[14px] text-brand" aria-hidden="true" />
            </div>
            <div className="text-[12px] text-ink-2">Computer Science · 5h{editedLabel}</div>
          </div>
          <button
            type="button"
            aria-label="More"
            className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2"
          >
            <MoreHorizontal className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>

        {/* Post text */}
        <div className="px-4 pt-2 text-[17px] leading-snug text-ink">
          Shipping my first mobile app this weekend 💻{/* emoji-allow: user-content */}
        </div>

        {/* Photo */}
        <img
          src="/launch/people-10.jpg"
          alt=""
          className="mx-4 mt-3 aspect-[4/3] w-auto max-w-full rounded-[22px] object-cover"
        />

        {/* Engagement bar */}
        <div className="flex items-center gap-5 px-5 pt-3 text-[13px] text-ink-2">
          <span className="flex items-center gap-1">
            <Heart className="h-[16px] w-[16px]" aria-hidden="true" />212
          </span>
          <span className="flex items-center gap-1">
            <MessageCircle className="h-[16px] w-[16px]" aria-hidden="true" />34
          </span>
          <span className="flex items-center gap-1">
            <Repeat2 className="h-[16px] w-[16px]" aria-hidden="true" />6
          </span>
          <span className="ml-auto">
            <Bookmark className="h-[16px] w-[16px]" aria-hidden="true" />
          </span>
        </div>

        {/* Comments off line */}
        {showCommentsOff && (
          <div className="mx-4 mt-3 flex items-center gap-2 rounded-[16px] bg-fill px-4 py-3 text-[14px] text-ink-2">
            <MessageCircleOff className="h-[17px] w-[17px]" aria-hidden="true" />
            Comments are turned off for this post
          </div>
        )}
      </div>
    </div>
  );
};
