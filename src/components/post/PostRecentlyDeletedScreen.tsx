import React from 'react';
import { DsChevronLeft as ChevronLeft } from '../system/icons';

/**
 * Chapter 05 · Row 99 — Recently deleted.
 *
 * Deleted posts wait here for 30 days with a countdown. Restore puts them
 * back with their comments and likes. After 30 days they are removed
 * automatically.
 *
 * Door: `?ch05=post-recently-deleted`
 */
export const PostRecentlyDeletedScreen: React.FC<{
  onClose: () => void;
}> = ({ onClose }) => {
  const items = [
    { title: 'Faculty Week day 1 and the energy is unreal 🔥', // emoji-allow: user-content
      days: '26 days left', photo: '/launch/people-5.jpg' },
    { title: 'Study group tonight, library 3rd floor', days: '11 days left', photo: '/launch/people-7.jpg' },
  ];

  return (
    <div className="ch05-root ch05-post-recently-deleted flex flex-1 flex-col bg-surface">
      <div className="flex items-center px-4 pb-2 pt-[max(8px,env(safe-area-inset-top,0px))]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back"
          className="gx-press flex min-h-[44px] items-center gap-1.5 rounded-full text-brand"
        >
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          <span className="text-[17px] font-semibold">Settings</span>
        </button>
        <h1 className="ml-2 text-[17px] font-semibold text-ink">
          Recently deleted
        </h1>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pt-1 pb-2">
        <p className="text-[13.5px] text-ink-2">
          Posts are kept here for 30 days, then deleted for good. Only you can see this.
        </p>

        <div className="mt-3 space-y-4">
          {items.map((item) => (
            <div key={item.title} className="flex items-center gap-3">
              <img
                src={item.photo}
                alt=""
                className="h-[56px] w-[56px] shrink-0 rounded-[14px] object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold text-ink">{item.title}</div>
                <div className="text-[13px] text-ink-2">{item.days}</div>
              </div>
              <button
                type="button"
                className="gx-press shrink-0 rounded-full bg-ds-mint px-4 py-2 text-[14px] font-semibold text-brand"
              >
                Restore
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
