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
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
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
    <section className="space-y-2.5">
      <h3 className="px-1 text-[12px] font-semibold uppercase tracking-[0.07em] text-ink-3">
        {title}
      </h3>
      <div className="grid grid-cols-2 gap-2.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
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
              className={`gx-press flex min-h-[112px] flex-col items-start gap-2.5 rounded-[24px] border p-3.5 text-left ${
                item.locked
                  ? 'cursor-not-allowed border-line bg-sunken/50 opacity-80'
                  : 'border-line bg-surface hover:border-line-strong'
              }`}
            >
              <span
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-[16px] ${
                  item.locked ? 'bg-sunken text-ink-3' : item.tone
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 w-full">
                <span className="flex items-center gap-1 text-[15px] font-bold leading-tight text-ink">
                  <span className="truncate">{item.label}</span>
                  {item.locked && (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-ink-3" aria-hidden="true" />
                  )}
                </span>
                <span className="mt-1 line-clamp-2 block text-[12px] font-medium leading-snug text-ink-2">
                  {item.locked && item.lockLabel ? item.lockLabel : item.hint}
                </span>
              </span>
            </button>
          );
        })}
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
      tone: 'bg-brand-soft text-brand-ink',
    },
    {
      key: 'moment',
      label: 'Moment',
      hint: 'A 60s clip, gone in 24h',
      icon: Camera,
      tone: 'bg-coral-soft text-coral-ink',
    },
    {
      key: 'whisper',
      label: 'Whisper',
      hint: 'Anonymous to other students',
      icon: Ghost,
      tone: 'bg-sunken text-ink',
    },
    {
      key: 'poll',
      label: 'Poll',
      hint: 'Let campus vote',
      icon: BarChart3,
      tone: 'bg-sky-soft text-sky-ink',
    },
    {
      key: 'chat',
      label: 'New chat',
      hint: 'Message a classmate',
      icon: MessageSquarePlus,
      tone: 'bg-brand-soft text-brand-ink',
    },
    {
      key: 'group',
      label: 'New group',
      hint: 'Study group, club or hostel',
      icon: Users,
      tone: 'bg-pink-soft text-pink-ink',
    },
  ];

  const life: CreateTile[] = [
    {
      key: 'ask-class',
      label: 'Ask the class',
      hint: 'Jump into your class room',
      icon: HelpCircle,
      tone: 'bg-gold-soft text-gold-ink',
    },
    {
      key: 'upload',
      label: 'Share a file',
      hint: 'Upload past questions',
      icon: BookOpen,
      tone: 'bg-brand-soft text-brand-ink',
    },
  ];

  const staff: CreateTile[] = [
    {
      key: 'notice',
      label: 'Notice',
      hint: 'Official update for your scope',
      icon: Megaphone,
      tone: 'bg-gold-soft text-gold-ink',
      locked: !canPublishNotice,
      lockLabel: 'Class Reps, Lecturers & Admins',
    },
    {
      key: 'radar',
      label: 'Class radar',
      hint: 'Venue change, cancellation, exam',
      icon: Radio,
      tone: 'bg-coral-soft text-coral-ink',
      locked: !canBroadcastRadar,
      lockLabel: 'Class Reps, Lecturers & Admins',
    },
    {
      key: 'event',
      label: 'Timetable',
      hint: 'Schedule a class or exam',
      icon: CalendarPlus,
      tone: 'bg-sky-soft text-sky-ink',
      locked: !canEditTimetable,
      lockLabel: 'Timetable editors & staff',
    },
    {
      key: 'material',
      label: 'Material',
      hint: 'Handout, notes or lab manual',
      icon: FileUp,
      tone: 'bg-brand-soft text-brand-ink',
    },
  ];

  return (
    <GlassSheet
      open={open}
      onClose={onClose}
      title="Create"
      subtitle="Share something with your campus"
    >
      <div className="space-y-6 pb-2 pt-1">
        <TileGrid title="Social" items={social} onPick={pick} />
        <TileGrid title="Campus life" items={life} onPick={pick} />
        <TileGrid title="Staff & class tools" items={staff} onPick={pick} />
      </div>
    </GlassSheet>
  );
};
