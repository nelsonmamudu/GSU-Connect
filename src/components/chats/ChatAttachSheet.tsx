import React from 'react';
import {
  BarChart3,
  CalendarDays,
  Camera,
  UserRound,
  FileText,
  Image,
  MapPin,
} from 'lucide-react';
import { GlassSheet } from '../ui/Glass';
import { IconTile, type IconTileTone } from '../ui/IconTile';
import { haptic } from '../../lib/haptics';

interface Props {
  open: boolean;
  onClose: () => void;
  onPhoto: () => void;
  onCamera: () => void;
  onFile: () => void;
  onPoll: () => void;
  onEvent: () => void;
  onLocation: () => void;
  onContact: () => void;
}

/** Source six-tile grid. Unsupported actions explain limits; no fake sends. */
export function ChatAttachSheet({
  open,
  onClose,
  onPhoto,
  onCamera,
  onFile,
  onPoll,
  onEvent,
  onLocation,
  onContact,
}: Props) {
  const items: {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    tone: IconTileTone;
    pick: () => void;
  }[] = [
    { label: 'Photo', icon: Image, tone: 'blue', pick: onPhoto },
    { label: 'Camera', icon: Camera, tone: 'red', pick: onCamera },
    { label: 'File', icon: FileText, tone: 'orange', pick: onFile },
    { label: 'Poll', icon: BarChart3, tone: 'green', pick: onPoll },
    { label: 'Location', icon: MapPin, tone: 'teal', pick: onLocation },
    { label: 'Contact', icon: UserRound, tone: 'purple', pick: onContact },
  ];
  return (
    <GlassSheet open={open} onClose={onClose} title="Attach">
      <div
        role="group"
        aria-label="Attach to message"
        className="gx-attach-grid grid grid-cols-3 gap-x-2 gap-y-4 py-2"
      >
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => {
              haptic('light');
              onClose();
              item.pick();
            }}
            className="gx-press flex min-h-[88px] min-w-[44px] flex-col items-center justify-start gap-2 rounded-2xl px-1 py-1 text-center text-[14px] font-medium text-ink focus-visible:outline-2 focus-visible:outline-focus"
          >
            <IconTile icon={item.icon} tone={item.tone} size="attach" />
            <span className="max-w-full break-words">{item.label}</span>
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          haptic('light');
          onClose();
          onEvent();
        }}
        className="gx-press mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-4 text-[14px] font-medium text-brand"
      >
        <CalendarDays className="h-5 w-5" aria-hidden="true" />
        Share an event
      </button>
    </GlassSheet>
  );
}
