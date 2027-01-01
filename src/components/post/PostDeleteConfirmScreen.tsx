import React from 'react';
import { Archive, Trash2 } from '../system/icons/final';
import { Home, Compass, Plus, MessageCircle, GraduationCap } from '../system/icons/final';

/**
 * Chapter 05 · Row 98 — Delete post · confirm.
 *
 * The confirm alert before a post is deleted. Delete moves the post to
 * Recently deleted for 30 days (the Terms say so) and it disappears from
 * everyone's feed now. Archive is offered as the gentler choice.
 *
 * The background plate draws the loading skeleton rows and the bottom dock
 * tab bar, both dimmed behind the alert scrim. No Post header is drawn.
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
      {/* Background plate: the loading skeleton rows and the bottom dock,
          both behind the alert scrim. No Post header is drawn. */}
      <div className="flex-1 overflow-hidden px-4 pt-4">
        {/* Skeleton rows: six rows, each with a round avatar circle on the
            left and two bars to the right, the top bar longer than the bottom. */}
        <div className="space-y-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="h-10 w-10 shrink-0 rounded-full bg-fill" />
              <div className="flex flex-1 flex-col gap-2">
                <div className="h-3 w-3/4 rounded-full bg-fill" />
                <div className="h-3 w-1/2 rounded-full bg-fill" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom dock: a rounded pill bar with Home (active), Explore, the
          green + button, Chats (red badge 3) and Campus, each with a label. */}
      <div className="px-4 pb-[max(8px,env(safe-area-inset-bottom,0px))]">
        <div className="mx-auto flex w-full max-w-[420px] items-center justify-between rounded-[33px] border border-line bg-fill p-[5px]">
          <div className="flex flex-1 flex-col items-center gap-[3px]">
            <Home className="h-[23px] w-[23px] text-brand" fill="currentColor" aria-hidden="true" />
            <span className="text-[10.5px] font-semibold leading-none text-brand">Home</span>
          </div>
          <div className="flex flex-1 flex-col items-center gap-[3px]">
            <Compass className="h-[23px] w-[23px] text-ink-2" aria-hidden="true" />
            <span className="text-[10.5px] font-semibold leading-none text-ink-2">Explore</span>
          </div>
          <div className="grid h-[50px] w-[54px] shrink-0 place-items-center rounded-full bg-brand-fill">
            <Plus className="h-[26px] w-[26px] text-on-brand" strokeWidth={2.6} aria-hidden="true" />
          </div>
          <div className="flex flex-1 flex-col items-center gap-[3px]">
            <span className="relative">
              <MessageCircle className="h-[23px] w-[23px] text-ink-2" aria-hidden="true" />
              <span className="absolute -right-2.5 -top-1.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-[var(--red-badge)] px-1 text-[11px] font-bold leading-none tabular-nums text-white">
                3
              </span>
            </span>
            <span className="text-[10.5px] font-semibold leading-none text-ink-2">Chats</span>
          </div>
          <div className="flex flex-1 flex-col items-center gap-[3px]">
            <GraduationCap className="h-[23px] w-[23px] text-ink-2" aria-hidden="true" />
            <span className="text-[10.5px] font-semibold leading-none text-ink-2">Campus</span>
          </div>
        </div>
      </div>

      {/* Alert card */}
      <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 px-8">
        <div className="w-full max-w-[290px] overflow-hidden rounded-[30px] bg-surface shadow-[0_12px_40px_rgba(0,0,0,0.18)]">
          <div className="px-5 pb-5 pt-6">
            <div className="text-center text-[17px] font-semibold text-ink">Delete this post?</div>
            <div className="mt-1 text-center text-[14px] leading-snug text-ink-2">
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
