import React from 'react';
import { DsChevronLeft as ChevronLeft } from '../system/icons';

/**
 * Chapter 05 · Row 100 — Archived posts.
 *
 * Archive hides a post from your profile and feeds without deleting it. Only
 * you can see them here and put them back. Reached from Profile › menu ›
 * Archive.
 *
 * Door: `?ch05=post-archived`
 */
export const PostArchivedScreen: React.FC<{
  onClose: () => void;
}> = ({ onClose }) => {
  const photos = ['/launch/people-3.jpg', '/launch/people-9.jpg', '/launch/people-1.jpg', '/launch/people-11.jpg'];

  return (
    <div className="ch05-root ch05-post-archived flex flex-1 flex-col bg-surface">
      <div className="flex items-center px-4 pb-2 pt-[max(8px,env(safe-area-inset-top,0px))]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back"
          className="gx-press flex min-h-[44px] items-center gap-1 rounded-full text-brand"
        >
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          <span className="text-[17px] font-semibold">Profile</span>
        </button>
        <h1 className="absolute left-1/2 w-full -translate-x-1/2 text-center text-[17px] font-semibold text-ink">
          Archive
        </h1>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-4 pt-1">
        <p className="pb-2 text-[13.5px] text-ink-2">Only you can see these posts.</p>

        <div className="grid grid-cols-3 gap-[2px]">
          {photos.map((src) => (
            <img
              key={src}
              src={src}
              alt=""
              className="aspect-square w-full object-cover"
            />
          ))}
        </div>

        <div className="pt-4">
          <button
            type="button"
            className="gx-press flex h-[48px] w-full items-center justify-center rounded-full bg-brand-fill text-[16px] font-semibold text-on-brand"
          >
            Put 1 selected back on my profile
          </button>
        </div>
      </div>
    </div>
  );
};
