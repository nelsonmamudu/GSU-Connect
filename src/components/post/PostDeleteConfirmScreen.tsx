import React from 'react';
import { DsChevronLeft as ChevronLeft } from '../system/icons';
import { Archive, Trash2 } from '../system/icons/final';

/**
 * Chapter 05 · Row 98 — Delete post · confirm.
 *
 * The confirm alert before a post is deleted. Delete moves the post to
 * Recently deleted for 30 days (the Terms say so) and it disappears from
 * everyone's feed now. Archive is offered as the gentler choice.
 *
 * Door: `?ch05=post-delete-confirm`
 */
export const PostDeleteConfirmScreen: React.FC<{
  onClose: () => void;
  onArchive: () => void;
  onDelete: () => void;
}> = ({ onClose, onArchive, onDelete }) => {
  return (
    <div className="ch05-root ch05-post-delete-confirm flex flex-1 flex-col bg-surface">
      <div className="relative flex items-center px-4 pb-2 pt-[max(8px,env(safe-area-inset-top,0px))]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back"
          className="gx-press absolute left-4 grid h-11 w-11 place-items-center rounded-full text-ink"
        >
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        <h1 className="w-full text-center text-[17px] font-semibold text-ink">Post</h1>
      </div>

      {/* Dim the post behind the alert */}
      <div className="flex-1 overflow-hidden">
        <div className="mx-4 mt-4 rounded-[22px] bg-fill p-4 opacity-50">
          <div className="text-[15px] font-semibold text-ink-2">Shipping my first mobile app this weekend 💻{/* emoji-allow: user-content */}</div>
        </div>
      </div>

      {/* Alert card */}
      <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 px-8">
        <div className="w-full max-w-[290px] overflow-hidden rounded-[30px] bg-surface shadow-[0_12px_40px_rgba(0,0,0,0.18)]">
          <div className="px-5 pb-5 pt-6">
            <div className="text-[17px] font-semibold text-ink">Delete this post?</div>
            <div className="mt-1 text-[14px] leading-snug text-ink-2">
              It will be removed for everyone. You can restore it from Recently deleted for 30 days.
            </div>
          </div>
          <div className="flex flex-col">
            <button
              type="button"
              onClick={onArchive}
              className="gx-press flex h-[48px] items-center justify-center border-t border-line text-[17px] text-brand"
            >
              Archive instead
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="gx-press flex h-[48px] items-center justify-center border-t border-line font-semibold text-[17px] text-red"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={onClose}
              className="gx-press flex h-[48px] items-center justify-center border-t border-line text-[17px] text-brand"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Keep icon imports referenced for tree-shaking clarity
void Archive;
void Trash2;
