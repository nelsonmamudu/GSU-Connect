import React from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarPlus,
  Camera,
  FileUp,
  Ghost,
  HelpCircle,
  Lock,
  Megaphone,
  MessageSquarePlus,
  PenLine,
  Radio,
  Users,
} from 'lucide-react';
import { GlassSheet } from './ui/Glass';
import { IconTile, type IconTileTone } from './ui/IconTile';
import { focusRing } from './ui/styles';
import { haptic } from '../lib/haptics';

export type CreateAction =
  | 'post'
  | 'moment'
  | 'whisper'
  | 'poll'
  | 'chat'
  | 'group'
  | 'ask-class'
  | 'upload'
  | 'material'
  | 'notice'
  | 'radar'
  | 'event';

interface CreateSheetProps {
  open: boolean;
  onClose: () => void;
  /** Publishing a notice needs a Class Rep, Lecturer or admin role/grant. */
  canPublishNotice: boolean;
  /** Broadcasting Live Class Radar needs a content-moderator role. */
  canBroadcastRadar?: boolean;
  /** Adding timetable events needs timetable edit rights. */
  canEditTimetable?: boolean;
  onPick: (action: CreateAction) => void;
}

interface CreateTile {
  key: CreateAction;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  tone: IconTileTone;
  locked?: boolean;
  lockLabel?: string;
}

function TileGrid({
  title,
  items,
  onPick,
}: {
  title: string;
  items: CreateTile[];
  onPick: (action: CreateAction) => void;
}) {
  return (
    <section>
      <h3 className="mb-2 px-1 text-[13px] font-medium uppercase tracking-[0.05em] text-ink-2">
        {title}
      </h3>
      <div className="grid grid-cols-2 gap-2.5">
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            disabled={item.locked}
            aria-disabled={item.locked || undefined}
            onClick={() => {
              if (item.locked) return;
              haptic('light');
              onPick(item.key);
            }}
            className={`gx-press flex min-h-[106px] flex-col items-start gap-2.5 rounded-[22px] bg-surface p-3.5 text-left shadow-[0_0_0_0.5px_var(--line)] transition-colors ${focusRing} ${
              item.locked
                ? 'cursor-not-allowed opacity-55'
                : 'hover:bg-sunken/60'
            }`}
          >
            <span className="flex w-full items-center justify-between">
              <IconTile
                icon={item.icon}
                tone={item.locked ? 'gray' : item.tone}
                size="md"
              />
              {item.locked && (
                <Lock className="h-3.5 w-3.5 shrink-0 text-ink-2" aria-hidden="true" />
              )}
            </span>
            <span className="w-full min-w-0">
              <span className="block truncate text-[15px] font-bold leading-tight text-ink">
                {item.label}
              </span>
              <span className="mt-1 line-clamp-2 block text-[12px] leading-snug text-ink-2">
                {item.locked && item.lockLabel ? item.lockLabel : item.hint}
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

/**
 * One merged Create sheet (Blueprint §04): social, campus life and staff tools.
 *
 * Staff-only actions stay visible with a lock and say who can use them, so a
 * student learns the path instead of hunting for a hidden button. Every
 * unlocked tile routes into the existing screen that owns that composer.
 */
export const CreateSheet: React.FC<CreateSheetProps> = ({
  open,
  onClose,
  canPublishNotice,
  canBroadcastRadar = false,
  canEditTimetable = false,
  onPick,
}) => {
  const pick = (action: CreateAction) => {
    onClose();
    onPick(action);
  };

  const social: CreateTile[] = [
    {
      key: 'post',
      label: 'Post',
      hint: 'Text or photo, under your name',
      icon: PenLine,
      tone: 'green',
    },
    {
      key: 'moment',
      label: 'Moment',
      hint: 'A 60s clip, gone in 24h',
      icon: Camera,
      tone: 'red',
    },
    {
      key: 'whisper',
      label: 'Whisper',
      hint: 'Anonymous to other students',
      icon: Ghost,
      tone: 'dark',
    },
    {
      key: 'poll',
      label: 'Poll',
      hint: 'Let campus vote',
      icon: BarChart3,
      tone: 'blue',
    },
    {
      key: 'chat',
      label: 'New chat',
      hint: 'Message a classmate',
      icon: MessageSquarePlus,
      tone: 'green',
    },
    {
      key: 'group',
      label: 'New group',
      hint: 'Study group, club or hostel',
      icon: Users,
      tone: 'purple',
    },
  ];

  const life: CreateTile[] = [
    {
      key: 'ask-class',
      label: 'Ask the class',
      hint: 'Jump into your class room',
      icon: HelpCircle,
      tone: 'gold',
    },
    {
      key: 'upload',
      label: 'Share a file',
      hint: 'Upload past questions',
      icon: BookOpen,
      tone: 'blue',
    },
    {
      key: 'material',
      label: 'Material',
      hint: 'Handout, notes or lab manual',
      icon: FileUp,
      tone: 'teal',
    },
  ];

  const staff: CreateTile[] = [
    {
      key: 'notice',
      label: 'Notice',
      hint: 'Official update for your scope',
      icon: Megaphone,
      tone: 'orange',
      locked: !canPublishNotice,
      lockLabel: 'Class Reps, Lecturers & Admins',
    },
    {
      key: 'radar',
      label: 'Class radar',
      hint: 'Venue change, cancellation, exam',
      icon: Radio,
      tone: 'red',
      locked: !canBroadcastRadar,
      lockLabel: 'Class Reps, Lecturers & Admins',
    },
    {
      key: 'event',
      label: 'Timetable',
      hint: 'Schedule a class or exam',
      icon: CalendarPlus,
      tone: 'teal',
      locked: !canEditTimetable,
      lockLabel: 'Timetable editors & staff',
    },
  ];

  return (
    <GlassSheet
      open={open}
      onClose={onClose}
      title="Create"
      subtitle="Share something with your campus"
    >
      <div className="space-y-6 px-1 pb-2 pt-1">
        <TileGrid title="Social" items={social} onPick={pick} />
        <TileGrid title="Campus life" items={life} onPick={pick} />
        <TileGrid title="Staff & class tools" items={staff} onPick={pick} />
      </div>
    </GlassSheet>
  );
};
