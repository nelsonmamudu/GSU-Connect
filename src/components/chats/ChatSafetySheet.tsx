import React, { useEffect, useRef } from 'react';
import { ChevronRight } from 'lucide-react';
import { GlassSheet } from '../ui/Glass';
import { OverlayPortal } from '../ui/OverlayPortal';
import { topModal, useDialogFocus } from '../../lib/dialogFocus';
import { useAndroidBack } from '../../lib/backButton';
import { CHAT_SAFETY_REASONS, type ChatSafetyReason } from '../../services/supabaseService';

export type ChatSafetyAction = 'report' | 'block' | 'leave' | 'managed';
interface Props {
  action: ChatSafetyAction | null;
  firstName: string;
  blocked: boolean;
  classRoom: boolean;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
  onReport: (reason: ChatSafetyReason) => void;
}

function SafetyConfirmation({ action, firstName, blocked, classRoom, busy, error, onClose, onConfirm }: Props) {
  const dialog = useRef<HTMLDivElement>(null);
  useDialogFocus(true, dialog);
  useAndroidBack(true, () => { if (!busy) onClose(); return true; });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || topModal() !== dialog.current) return;
      event.preventDefault(); event.stopImmediatePropagation();
      if (!busy) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [busy, onClose]);
  const title = action === 'block' ? `${blocked ? 'Unblock' : 'Block'} ${firstName}?`
    : action === 'managed' ? classRoom ? "You can't leave a class room" : 'You can’t leave this campus room' : 'Leave this group?';
  return <OverlayPortal>
    <div className="fixed inset-0 z-[100] bg-black/30" onClick={event => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className="glass-strong gx-rim absolute left-1/2 top-1/2 -mt-[90px] w-[292px] max-w-[calc(100vw-28px)] -translate-x-1/2 overflow-hidden rounded-[30px] text-center outline-none">
        <div className="px-5 pb-4 pt-[22px]">
          <h2 style={{textWrap: 'wrap'}} className="text-[17px] font-bold leading-[1.2] text-ink">{title}</h2>
          <p style={{textWrap: 'wrap'}} className="mt-1 text-[13px] leading-[1.2] text-ink-2">
            {action === 'managed' ? classRoom ? 'Class rooms follow your department and level. Mute it instead.' : 'This room is managed by GSU. Mute it instead.'
              : action === 'leave' ? "You'll stop receiving messages."
              : blocked ? 'This member will be able to message you again.' : 'They won’t be able to message you. They aren’t told. Blocking does not remove messages already shared in group conversations.'}
          </p>
          {busy && <p role="status" className="mt-3 text-sm text-ink-2">Saving…</p>}
          {error && <p role="alert" className="mt-3 text-sm text-coral-ink">{error}</p>}
        </div>
        <div className="flex flex-col gap-2 px-[14px] pb-[14px]">
          <button type="button" disabled={busy} onClick={onConfirm} className={`min-h-[44px] rounded-full px-4 text-[15px] font-semibold disabled:opacity-50 ${action === 'managed' ? 'bg-fill text-ink' : 'bg-coral-soft text-coral-ink'}`}>
            {busy ? 'Please wait…' : action === 'managed' ? 'Mute instead' : action === 'leave' ? 'Leave group' : blocked ? 'Unblock' : 'Block'}
          </button>
          <button type="button" disabled={busy} onClick={onClose} className="min-h-[44px] rounded-full bg-fill px-4 text-[15px] font-semibold text-ink disabled:opacity-50">Cancel</button>
        </div>
      </div>
    </div>
  </OverlayPortal>;
}

export function ChatSafetySheet(props: Props) {
  const { action, busy, error, onClose, onReport } = props;
  if (action && action !== 'report') return <SafetyConfirmation {...props} />;
  return <GlassSheet open={action === 'report'} compactHeader title="Report" onClose={() => { if (!busy) onClose(); }}>
    <p className="-mt-1 mb-2 text-[13px] leading-snug text-ink-2">Reports are private. Admins review them and may contact you.</p>
    <div className="gx-list-group -mx-1">
      {CHAT_SAFETY_REASONS.map(reason => <button key={reason} type="button" disabled={busy} onClick={() => onReport(reason)} className="gx-list-row flex min-h-[52px] w-full items-center gap-3 px-4 py-3 text-left text-[17px] disabled:opacity-50">
        <span className="flex-1">{reason}</span><ChevronRight className="h-4 w-4 text-ink-3" aria-hidden="true" />
      </button>)}
    </div>
    {busy && <p role="status" className="mt-3 text-sm text-ink-2">Sending report…</p>}
    {error && <p role="alert" className="mt-3 rounded-2xl bg-coral-soft p-3 text-sm text-coral-ink">{error}</p>}
  </GlassSheet>;
}
