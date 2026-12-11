import React, { useRef } from 'react';
import { OverlayPortal } from '../ui/OverlayPortal';
import { useSheetOpen } from '../ui/Glass';
import { useDialogFocus } from '../../lib/dialogFocus';

export function DeleteConversationDialog({ onClose, onConfirm }: { onClose: () => void; onConfirm: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useSheetOpen(true, onClose, ref);
  useDialogFocus(true, ref);
  return <OverlayPortal>
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/30 p-4" onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label="Delete this chat?" tabIndex={-1} className="glass-strong gx-rim w-[292px] max-w-full max-h-[calc(100dvh-24px)] overflow-y-auto overscroll-contain rounded-[30px] text-center outline-none">
        <div className="px-5 pb-4 pt-[22px]">
          <h2 className="text-[17px] font-bold text-ink">Delete this chat?</h2>
          <p className="mt-1 text-[13px] leading-snug text-ink-2">Hide this conversation from this account’s chat list on this device. Messages are not erased and you remain a member. New messages or reopening the conversation can bring it back.</p>
        </div>
        <div className="flex flex-col gap-2 px-[14px] pb-[14px]">
          <button type="button" onClick={onConfirm} className="min-h-[44px] rounded-full bg-coral-soft px-4 text-[15px] font-semibold text-coral-ink">Delete chat</button>
          <button type="button" onClick={onClose} className="min-h-[44px] rounded-full bg-fill px-4 text-[15px] font-semibold text-ink">Cancel</button>
        </div>
      </div>
    </div>
  </OverlayPortal>;
}
