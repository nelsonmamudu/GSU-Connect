import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Car,
  CalendarDays,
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
import { useFeatureFlag } from '../config/featureFlags';
import { topModal, useDialogFocus } from '../lib/dialogFocus';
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
      <h3 className="mb-2 px-1 text-[13px] font-semibold text-ink-2">
        {title}
      </h3>
      {/* Original A uses two columns with visible descriptions. The grid grows
          vertically at large text sizes; every tile retains a real hit target. */}
      <div className="grid grid-cols-2 gap-2.5">
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-label={item.label}
            aria-describedby={`create-hint-${item.key}`}
            aria-disabled={item.locked || undefined}
            onClick={() => {
              haptic('light');
              if (item.locked) {
                onLocked();
                return;
              }
              onPick(item.key);
            }}
            className={`gx-press relative flex min-h-[96px] flex-col items-start rounded-[20px] bg-surface p-3.5 text-left shadow-[0_0_0_0.5px_var(--line)] transition-colors ${focusRing} ${
              item.locked ? 'opacity-55' : 'hover:bg-sunken/60'
            }`}
          >
            {item.locked ? (
              <Lock
                className="absolute right-1.5 top-1.5 h-3 w-3 text-ink-2"
                aria-hidden="true"
              />
            ) : null}
            <IconTile icon={item.icon} tone={item.tone} size="md" className="mb-2 h-9 w-9 rounded-[11px]" />
            <span className="w-full break-words text-[16px] font-semibold leading-tight text-ink">
              {item.label}
            </span>
            <span id={`create-hint-${item.key}`} className="text-[12px] leading-[1.2] text-ink-2">{item.hint}</span>
            {item.locked ? (
              <span className="text-[10px] font-medium leading-none text-ink-3">Staff only</span>
            ) : null}
          </button>
        ))}
      </div>
    </section>
  );
}

/**
 * Final §7.16 Create sheet: Social (4) · Chat (2) · Campus life (4) · Staff &
 * class reps (2). Locked staff tiles stay tappable and explain why.
 * Event is retained separately under More campus tools. Tiles for a feature
 * whose switch is off are absent, not greyed out.
 */
export const CreateSheet: React.FC<CreateSheetProps> = ({
  open,
  onClose,
  canPublishNotice,
  canBroadcastRadar = false,
  onPick,
}) => {
  const momentsEnabled = useFeatureFlag('moments');
  const confessionsEnabled = useFeatureFlag('confessions');
  const marketplaceEnabled = useFeatureFlag('marketplace');
  const ridesErrandsEnabled = useFeatureFlag('rides_errands');
  const [staffAlertOpen, setStaffAlertOpen] = useState(false);
  const okRef = useRef<HTMLButtonElement | null>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const pickedRef = useRef(false);
  useDialogFocus(staffAlertOpen, alertRef);
  useEffect(() => { if (open) pickedRef.current = false; }, [open]);
  useEffect(() => {
    if (!staffAlertOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || topModal() !== alertRef.current) return;
      event.preventDefault(); event.stopImmediatePropagation(); setStaffAlertOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [staffAlertOpen]);

  useEffect(() => {
    if (!open) setStaffAlertOpen(false);
  }, [open]);

  useEffect(() => {
    if (staffAlertOpen) okRef.current?.focus();
  }, [staffAlertOpen]);

  useAndroidBack(staffAlertOpen, () => setStaffAlertOpen(false));
  useBodyScrollLock(staffAlertOpen);

  const pick = (action: CreateAction) => {
    if (pickedRef.current || !open) return;
    pickedRef.current = true;
    onClose();
    onPick(action);
  };

  const social: CreateTile[] = [
    ...(confessionsEnabled
      ? [
          {
            key: 'post' as const,
            label: 'Post',
            hint: 'Text or photo, under your name',
            icon: PenLine,
            tone: 'green' as const,
          },
        ]
      : []),
    ...(momentsEnabled
      ? [
          {
            key: 'moment' as const,
            label: 'Moment',
            hint: 'A 60s clip, gone in 24h',
            icon: Camera,
            tone: 'red' as const,
          },
        ]
      : []),
    ...(confessionsEnabled
      ? [
          {
            key: 'whisper' as const,
            label: 'Whisper',
            hint: 'Anonymous to other students',
            icon: EyeOff,
            tone: 'dark' as const,
          },
          {
            key: 'poll' as const,
            label: 'Poll',
            hint: 'Let campus vote',
            icon: BarChart3,
            tone: 'blue' as const,
          },
        ]
      : []),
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
    ...(marketplaceEnabled
      ? [
          {
            key: 'sell' as const,
            label: 'Sell an item',
            hint: 'List in Market',
            icon: ShoppingBag,
            tone: 'orange' as const,
          },
        ]
      : []),
    ...(ridesErrandsEnabled
      ? [
          {
            key: 'ride' as const,
            label: 'Offer a ride',
            hint: 'Share the fare',
            icon: Car,
            tone: 'teal' as const,
          },
        ]
      : []),
  ];

  const more: CreateTile[] = [
    {
      key: 'event',
      label: 'Event',
      hint: 'Add to the timetable',
      icon: CalendarDays,
      tone: 'red',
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
        size="tall"
        morphOrigin="fab"
      >
        <div className="space-y-5 px-1 pb-8 pt-1">
          <TileGrid title="Social" items={social} onPick={pick} onLocked={() => setStaffAlertOpen(true)} />
          <TileGrid title="Chat" items={chat} onPick={pick} onLocked={() => setStaffAlertOpen(true)} />
          <TileGrid title="Campus life" items={life} onPick={pick} onLocked={() => setStaffAlertOpen(true)} />
          <TileGrid title="Staff & class reps" items={staff} onPick={pick} onLocked={() => setStaffAlertOpen(true)} />
          <TileGrid title="More campus tools" items={more} onPick={pick} onLocked={() => setStaffAlertOpen(true)} />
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
              ref={alertRef}
              tabIndex={-1}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="create-staff-lock-title"
              aria-describedby="create-staff-lock-body"
              className="gx-alert-pop glass-sheet relative w-full max-w-[272px] overflow-hidden rounded-[30px] px-[18px] pb-4 pt-[22px] text-center shadow-float"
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
