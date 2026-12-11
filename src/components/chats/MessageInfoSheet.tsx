import React from 'react';
import { Check, CheckCheck } from 'lucide-react';
import type { ChatMessage, ChatReadReceipt } from '../../types';
import { GlassSheet } from '../ui/Glass';

export function MessageInfoSheet({message, receipts, queued, onClose}: {
  message: ChatMessage | null;
  receipts: ChatReadReceipt[];
  queued: boolean;
  onClose: () => void;
}) {
  const sent = message?.createdAt?.toMillis() ?? 0;
  const readers = sent > 0 && !queued ? receipts.filter(r => r.uid !== message?.senderId && (r.lastReadAt?.toMillis() ?? 0) >= sent) : [];
  const firstRead = readers.length ? Math.min(...readers.map(r => r.lastReadAt!.toMillis())) : 0;
  const time = (ms: number) => new Date(ms).toLocaleTimeString('en-US', {hour:'2-digit',minute:'2-digit'});
  return <GlassSheet open={Boolean(message)} title="Message info" onClose={onClose}>
    <div className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line">
      {[
        {label:'Read',value:firstRead ? time(firstRead) : 'Not confirmed',Icon:CheckCheck},
        {label:'Delivered',value:firstRead ? 'Confirmed by read receipt' : 'Not confirmed',Icon:CheckCheck},
        {label:'Sent',value:queued ? 'Queued · not sent' : sent ? time(sent) : 'Not available',Icon:Check},
      ].map(({label,value,Icon})=><div key={label} className="flex min-h-[52px] items-center gap-3 border-b border-line px-4 py-3 last:border-0">
        <Icon className={`h-5 w-5 shrink-0 ${label==='Read' ? 'text-blue-ink' : 'text-ink-2'}`} aria-hidden="true" />
        <span className="flex-1 text-[17px] text-ink">{label}</span>
        <span className="max-w-[55%] text-right text-[14px] text-ink-2">{value}</span>
      </div>)}
    </div>
    <p className="mt-3 text-[13px] leading-relaxed text-ink-2">Read status comes from synchronized room receipts. The server does not report a separate delivery timestamp.</p>
  </GlassSheet>;
}
