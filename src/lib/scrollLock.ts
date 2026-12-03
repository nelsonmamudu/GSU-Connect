// Keeps the page behind a sheet or dialog still while it is open.
//
// A counter is used rather than a plain on/off flag so two overlapping layers
// (say a chat preview over the chat list) cannot unlock the page when only one
// of them closes.

import { useEffect } from 'react';

let lockCount = 0;
let savedBodyOverflow = '';
let savedHtmlOverscroll = '';

/** Locks page scrolling; call the returned function to release it. */
export function lockBodyScroll(): () => void {
  lockCount += 1;
  if (lockCount === 1) {
    savedBodyOverflow = document.body.style.overflow;
    savedHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    // Stops the page behind a bottom sheet from rubber-banding on Android.
    document.documentElement.style.overscrollBehavior = 'none';
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    lockCount = Math.max(0, lockCount - 1);
    if (lockCount === 0) {
      document.body.style.overflow = savedBodyOverflow;
      document.documentElement.style.overscrollBehavior = savedHtmlOverscroll;
    }
  };
}

export function useBodyScrollLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    return lockBodyScroll();
  }, [active]);
}
