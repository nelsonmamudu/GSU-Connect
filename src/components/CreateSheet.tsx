import React from 'react';
import { Camera, Lock, Megaphone, MessageSquarePlus, PenLine, Users } from 'lucide-react';
import { GlassSheet } from './ui/Glass';

export type CreateAction = 'gist' | 'moment' | 'chat' | 'group' | 'notice';

interface CreateSheetProps {
  open: boolean;
  onClose: () => void;
  /** Posting a notice needs a role; everyone else sees it locked. */
  canPublishNotice: boolean;
  onPick: (action: CreateAction) => void;
}

interface ActionRow {
  key: CreateAction;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  locked?: boolean;
  lockedHint?: string;
}

/**
 * One door for everything you can create. Locked rows stay visible and say what
 * would unlock them, so a first-year student can see the path to posting an
 * official notice instead of wondering why the button is missing.
 *
 * Every row routes to the screen that already owns that composer. Nothing here
 * writes data itself, so there is one implementation of each create flow.
 */
export const CreateSheet: React.FC<CreateSheetProps> = ({
  open,
  onClose,
  canPublishNotice,
  onPick,
}) => {
  const actions: ActionRow[] = [
    {
      key: 'gist',
      label: 'Share a Gist',
      hint: 'A short campus post, anonymous or named',
      icon: PenLine,
    },
    {
      key: 'moment',
      label: 'Add a Moment',
      hint: 'A photo that disappears after 24 hours',
      icon: Camera,
    },
    {
      key: 'chat',
      label: 'Start a chat',
      hint: 'Message a classmate or a group',
      icon: MessageSquarePlus,
    },
    {
      key: 'group',
      label: 'New group',
      hint: 'For a study group, club or hostel',
      icon: Users,
    },
    {
      key: 'notice',
      label: 'Post an official notice',
      hint: canPublishNotice
        ? 'Addressed to your class or department'
        : 'Requires Class Rep, Lecturer or above',
      icon: Megaphone,
      locked: !canPublishNotice,
      lockedHint: 'Class Rep or above',
    },
  ];

  const pick = (row: ActionRow) => {
    if (row.locked) return;
    onClose();
    onPick(row.key);
  };

  return (
    <GlassSheet
      open={open}
      onClose={onClose}
      title="Create"
      subtitle="Everything starts here"
    >
      <div className="space-y-2 pb-2">
        {actions.map((row) => {
          const Icon = row.icon;
          return (
            <button
              key={row.key}
              type="button"
              onClick={() => pick(row)}
              aria-disabled={row.locked || undefined}
              className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                row.locked
                  ? 'cursor-not-allowed border-line bg-sunken'
                  : 'cursor-pointer border-line bg-surface hover:border-line-strong hover:bg-sunken'
              }`}
            >
              <span
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
                  row.locked ? 'bg-sunken text-ink-muted' : 'bg-brand-subtle text-brand'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[14.5px] font-bold text-ink">
                  {row.label}
                  {row.locked && (
                    <Lock className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                  )}
                </span>
                <span className="block text-[12.5px] leading-snug text-ink-muted">
                  {row.hint}
                </span>
              </span>
              {row.locked && (
                <span className="shrink-0 rounded-full border border-line px-2 py-1 text-[12px] font-semibold text-ink-muted">
                  {row.lockedHint}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </GlassSheet>
  );
};
