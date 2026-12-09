import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Car,
  Camera,
  EyeOff,
  FileText,
  Lock,
  Megaphone,
  MessageCircle,
  PenLine,
  Radio,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { GlassSheet } from './ui/Glass';
import { OverlayPortal } from './ui/OverlayPortal';
import { IconTile, type IconTileTone } from './ui/IconTile';
import { focusRing } from './ui/styles';
import { haptic } from '../lib/haptics';
import { useAndroidBack } from '../lib/backButton';
import { useBodyScrollLock } from '../lib/scrollLock';

export type CreateAction =
  | 'post'
  | 'moment'
  | 'whisper'
  | 'poll'
  | 'chat'
  | 'group'
  | 'ask-class'
  | 'upload'
  | 'sell'
  | 'ride'
  | 'notice'
  | 'radar'
  /** Programmatic doors kept for Library category & Timetable compose deep links. */
  | 'material'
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
  soon?: boolean;
}

function TileGrid({
  title,
  items,
  onPick,
  onLocked,
}: {
  title: string;
  items: CreateTile[];
  onPick: (action: CreateAction) => void;
  onLocked: () => void;
}) {
  return (
    <section aria-label={title}>
      <h3 className="mb-2 px-1 text-[13px] font-medium uppercase tracking-[0.05em] text-ink-2">
        {title}
      </h3>
      {/* Prototype parity: square tiles four across, label only, so the whole
          sheet is scanned in one look instead of two long scrolls. The hint
          stays as the accessible description rather than visible sub-copy. */}
      <div className="grid grid-cols-4 gap-2.5">
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-disabled={item.locked || undefined}
            aria-label={`${item.label}. ${item.hint}${item.locked ? '. Staff and class reps only' : ''}`}
            onClick={() => {
              haptic('light');
              if (item.locked) {
                onLocked();
                return;
              }
              onPick(item.key);
            }}
            className={`gx-press flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-[20px] bg-surface p-2 text-center shadow-[0_0_0_0.5px_var(--line)] transition-colors ${focusRing} ${
              item.locked ? 'opacity-55' : 'hover:bg-sunken/60'
            }`}
          >
            <span className="relative">
              <IconTile icon={item.icon} tone={item.tone} size="md" />
              {item.locked ? (
                <span className="absolute -bottom-1 -right-1 grid h-4 w-4 place-items-center rounded-full bg-surface text-ink-2 ring-1 ring-line">
                  <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                </span>
              ) : item.soon ? (
                <span className="absolute -right-3 -top-1 rounded-full bg-gold-soft px-1.5 text-[10px] font-semibold text-gold-ink">
                  Soon
                </span>
              ) : null}
            </span>
            <span className="w-full text-[12.5px] font-semibold leading-tight text-ink">
              {item.label}
            </span>
            {item.locked ? (
              <span className="text-[10.5px] leading-none text-ink-muted">Staff only</span>
            ) : null}
          </button>
        ))}
      </div>
    </section>
  );
}

/**
 * Final §7.16 Create sheet: Social (4) · Chat (2) · Campus life (4) · Staff &
 * class reps (2). Locked staff tiles stay tappable and explain why; Market and
 * Rides route to Explore's Coming-soon previews while launch scope keeps them off.
 */
export const CreateSheet: React.FC<CreateSheetProps> = ({
  open,
  onClose,
  canPublishNotice,
  canBroadcastRadar = false,
  onPick,
}) => {
  const [staffAlertOpen, setStaffAlertOpen] = useState(false);
  const okRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) setStaffAlertOpen(false);
  }, [open]);

  useEffect(() => {
    if (staffAlertOpen) okRef.current?.focus();
  }, [staffAlertOpen]);

  useAndroidBack(staffAlertOpen, () => setStaffAlertOpen(false));
  useBodyScrollLock(staffAlertOpen);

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
      icon: EyeOff,
      tone: 'dark',
    },
    {
      key: 'poll',
      label: 'Poll',
      hint: 'Let campus vote',
      icon: BarChart3,
      tone: 'blue',
    },
  ];

  const chat: CreateTile[] = [
    {
      key: 'chat',
      label: 'New chat',
      hint: 'Message a classmate',
      icon: MessageCircle,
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
      icon: BookOpen,
      tone: 'gold',
    },
    {
      key: 'upload',
      label: 'Share a file',
      hint: 'Upload past questions',
      icon: FileText,
      tone: 'blue',
    },
    {
      key: 'sell',
      label: 'Sell an item',
      hint: 'List in Market',
      icon: ShoppingBag,
      tone: 'orange',
    },
    {
      key: 'ride',
      label: 'Offer a ride',
      hint: 'Share the fare',
      icon: Car,
      tone: 'teal',
    },
  ];

  const staff: CreateTile[] = [
    {
      key: 'notice',
      label: 'Notice',
      hint: 'Class reps, lecturers & admins',
      icon: Megaphone,
      tone: 'orange',
      locked: !canPublishNotice,
    },
    {
      key: 'radar',
      label: 'Class radar',
      hint: 'Quick check: is class holding?',
      icon: Radio,
      tone: 'red',
      locked: !canBroadcastRadar,
    },
  ];

  return (
    <>
      <GlassSheet
        open={open}
        onClose={onClose}
        title="Create"
        subtitle="Share something with your campus"
        size="tall"
      >
        <div className="space-y-5 px-1 pb-8 pt-1">
          <TileGrid title="Social" items={social} onPick={pick} onLocked={() => setStaffAlertOpen(true)} />
          <TileGrid title="Chat" items={chat} onPick={pick} onLocked={() => setStaffAlertOpen(true)} />
          {/* Notice and Class radar belong in Campus life and lock in place, as
              the prototype does — a separate "Staff" section reads as a
              second-class area and hides the lock from the people it affects. */}
          <TileGrid
            title="Campus life"
            items={[...life, ...staff]}
            onPick={pick}
            onLocked={() => setStaffAlertOpen(true)}
          />
        </div>
      </GlassSheet>

      {staffAlertOpen && (
        <OverlayPortal>
          <div className="fixed inset-0 z-[85] grid place-items-center px-6">
            <button
              type="button"
              aria-label="Dismiss"
              tabIndex={-1}
              onClick={() => setStaffAlertOpen(false)}
              className="absolute inset-0 cursor-default bg-black/35"
            />
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="create-staff-lock-title"
              aria-describedby="create-staff-lock-body"
              className="glass-sheet relative w-full max-w-[320px] rounded-[24px] p-5 text-center shadow-float"
            >
              <h3 id="create-staff-lock-title" className="text-[17px] font-bold text-ink">
                Staff &amp; class reps only
              </h3>
              <p id="create-staff-lock-body" className="mt-1.5 text-[14px] leading-snug text-ink-2">
                Notices and Class radar are for class reps, lecturers and department admins.
              </p>
              <div className="mt-4 flex justify-center">
                <button
                  ref={okRef}
                  type="button"
                  onClick={() => setStaffAlertOpen(false)}
                  className={`gx-press inline-flex min-h-[44px] min-w-[120px] items-center justify-center rounded-full bg-brand-fill px-5 text-[15px] font-semibold text-on-brand ${focusRing}`}
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        </OverlayPortal>
      )}
    </>
  );
};
