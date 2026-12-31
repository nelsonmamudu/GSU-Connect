import React, { useState } from 'react';
import { DsCheck as Check } from '../system/icons';
import { useToast } from '../system/Toast';
import { haptic } from '../../lib/haptics';

/**
 * Chapter 05 · Row 128 — Edit post.
 *
 * Caption, tags and audience can be edited for 24 hours. An "Edited" label
 * appears afterwards. Photos can't be swapped. Way in: Edit from the post's
 * own menu.
 *
 * Door: `?ch05=post-edit`
 */
export const PostEditScreen: React.FC<{ onClose: () => void; onSaved?: () => void }> = ({
  onClose,
  onSaved,
}) => {
  const toast = useToast();
  const [caption, setCaption] = useState(
    'Faculty Week day 1 and the energy is unmatched 🔥 #FacultyWeek', // emoji-allow: user-content
  );

  const handleDone = () => {
    haptic('light');
    toast.show('Post updated');
    onSaved?.();
    onClose();
  };

  // Split the caption so the #tag renders in green, matching the design.
  const captionParts = caption.split(/(#\w+)/g);

  return (
    <div className="ch05-root ch05-post-edit flex flex-1 flex-col bg-surface">
      {/* Nav bar */}
      <div className="flex items-center justify-between px-4 pb-2 pt-[max(8px,env(safe-area-inset-top,0px))]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cancel"
          className="gx-press min-h-[44px] text-[17px] font-semibold text-brand"
        >
          Cancel
        </button>
        <h1 className="text-[17px] font-semibold text-ink">Edit post</h1>
        <button
          type="button"
          onClick={handleDone}
          aria-label="Done"
          className="gx-press grid h-11 w-11 place-items-center rounded-full bg-brand-fill text-on-brand"
        >
          <Check className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pt-3">
        {/* Photo + caption */}
        <div className="flex gap-3">
          <img
            src="/post-photo-campus.jpg"
            alt="Post photo"
            className="h-[110px] w-[86px] shrink-0 rounded-[16px] object-cover"
          />
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            autoFocus
            className="flex-1 resize-none text-[18px] leading-snug text-ink outline-none"
            rows={4}
          />
        </div>

        {/* Tag preview: the #tag in green as the design draws it */}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {captionParts.filter((p) => p.startsWith('#')).map((tag, i) => (
            <span
              key={i}
              className="rounded-full bg-brand/10 px-3 py-1 text-[14px] font-semibold text-brand"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* Edit window note */}
        <div className="mt-5 rounded-[16px] bg-fill px-4 py-3 text-[13px] text-ink-2">
          You can edit this post for 22 more hours.
        </div>
      </div>
    </div>
  );
};
