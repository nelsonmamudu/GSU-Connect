import React from 'react';
import { BarChart3, CalendarDays, Camera, Contact, FileText, Image } from 'lucide-react';
import { GlassSheet } from '../ui/Glass';
import { IconTile, type IconTileTone } from '../ui/IconTile';
import { haptic } from '../../lib/haptics';

interface Props {
  open: boolean;
  group: boolean;
  onClose: () => void;
  onPhoto: () => void;
  onCamera: () => void;
  onFile: () => void;
  onPoll: () => void;
  onEvent: () => void;
  onContact: () => void;
}

/** Final attachment grid. Keep genuine Event support rather than copying the
 * reference's simulated Location action; file/camera clicks stay synchronous. */
export function ChatAttachSheet({open, group, onClose, onPhoto, onCamera, onFile, onPoll, onEvent, onContact}: Props) {
  const items: {label: string; icon: React.ComponentType<{className?: string}>; tone: IconTileTone; pick: () => void}[] = [
    {label:'Photo',icon:Image,tone:'blue',pick:onPhoto},
    {label:'Camera',icon:Camera,tone:'red',pick:onCamera},
    {label:'File',icon:FileText,tone:'orange',pick:onFile},
    ...(group ? [{label:'Poll',icon:BarChart3,tone:'green' as const,pick:onPoll}] : []),
    {label:'Event',icon:CalendarDays,tone:'teal',pick:onEvent},
    {label:'Contact',icon:Contact,tone:'purple',pick:onContact},
  ];
  return <GlassSheet open={open} onClose={onClose} title="Attach">
    <div role="group" aria-label="Attach to message" className="grid grid-cols-3 gap-x-2 gap-y-4 py-2">
      {items.map(item=><button
        key={item.label}
        type="button"
        onClick={()=>{haptic('light');onClose();item.pick();}}
        className="gx-press flex min-h-[88px] min-w-[44px] flex-col items-center justify-start gap-2 rounded-2xl px-1 py-1 text-center text-[14px] font-medium text-ink focus-visible:outline-2 focus-visible:outline-focus"
      >
        <IconTile icon={item.icon} tone={item.tone} size="attach"/>
        <span className="max-w-full break-words">{item.label}</span>
      </button>)}
    </div>
  </GlassSheet>;
}
