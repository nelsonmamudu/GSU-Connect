import React from 'react';
import { DsClose as Close } from '../system/icons';
import { Download } from '../system/icons/final';
import { useToast } from '../system/Toast';
import { haptic } from '../../lib/haptics';

/**
 * Chapter 05 · Row 114 — Photo full screen.
 *
 * Always dark. Pinch to zoom, swipe left/right through a multi-photo post,
 * swipe down to close, tap for Save. Counter shows 2/3. Save → toast
 * "Saved to your phone".
 *
 * Door: `?ch05=photo-fullscreen`
 */
export const PhotoFullscreen: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const toast = useToast();

  const handleSave = () => {
    haptic('light');
    toast.show('Saved to your phone');
  };

  return (
    <div className="ch05-photo-fs fixed inset-0 z-[140] flex flex-col bg-black">
      {/* Photo */}
      <img
        src="/post-photo-campus.jpg"
        alt="Post photo"
        className="absolute inset-x-0 top-[120px] h-[560px] w-full object-cover"
      />

      {/* Top bar: close, counter, save */}
      <div className="absolute inset-x-0 top-[62px] flex items-center justify-between px-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="gx-press grid h-11 w-11 place-items-center rounded-full bg-black/45 text-white"
        >
          <Close className="h-6 w-6" aria-hidden="true" />
        </button>
        <span className="rounded-full bg-black/45 px-3 py-1 text-[13px] font-semibold text-white">
          2 / 3
        </span>
        <button
          type="button"
          onClick={handleSave}
          aria-label="Save photo"
          className="gx-press grid h-11 w-11 place-items-center rounded-full bg-black/45 text-white"
        >
          <Download className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      {/* Pagination dots */}
      <div className="absolute inset-x-0 bottom-[44px] flex justify-center gap-1.5">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={`h-[6px] rounded-full ${i === 1 ? 'w-[18px] bg-white' : 'w-[6px] bg-white/40'}`}
          />
        ))}
      </div>
    </div>
  );
};
