import React, { useEffect, useRef } from 'react';
import { ChevronLeft } from 'lucide-react';
import { OverlayPortal } from './ui/OverlayPortal';
import { topModal, useDialogFocus } from '../lib/dialogFocus';
import { useAndroidBack } from '../lib/backButton';
import { useBodyScrollLock } from '../lib/scrollLock';

/** Full-height reading destination; the board stays mounted to retain search,
 * filter, scroll and its connected focus opener. No synthetic history entry. */
export function NoticeDetailScreen({ onBack, children }: { onBack: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(true, ref);
  useBodyScrollLock(true);
  useAndroidBack(true, () => { onBack(); return true; });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && topModal() === ref.current) {
        event.preventDefault();
        event.stopImmediatePropagation();
        onBack();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onBack]);
  return <OverlayPortal>
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Notice detail" className="fixed inset-0 z-50 overflow-y-auto bg-bg outline-none">
      <div className="mx-auto min-h-full w-full max-w-[760px] pb-[max(24px,env(safe-area-inset-bottom))]">
        <header className="glass-bar sticky top-0 z-10 flex min-h-[56px] items-center gap-2 px-3 pt-[env(safe-area-inset-top,0px)]">
          <button type="button" onClick={onBack} aria-label="Back to notice board" className="gx-press glass grid h-11 w-11 shrink-0 place-items-center rounded-full text-brand"><ChevronLeft className="h-[22px] w-[22px]" aria-hidden="true" /></button>
          <h2 className="flex-1 pr-11 text-center text-[17px] font-semibold text-ink">Notice</h2>
        </header>
        {children}
      </div>
    </div>
  </OverlayPortal>;
}
