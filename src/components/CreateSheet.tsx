import React from 'react';
import { ArrowRight, Camera, Lock, Megaphone, MessageSquarePlus, PenLine, Users } from 'lucide-react';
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
  /** Icon badge tone. Distinct per row so the sheet is scannable, not five greens. */
  tone: string;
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
      tone: 'bg-brand-subtle text-brand',
    },
    {
      key: 'moment',
      label: 'Add a Moment',
      hint: 'A photo that disappears after 24 hours',
      icon: Camera,
      tone: 'bg-accent-subtle text-accent',
    },
    {
      key: 'chat',
      label: 'Start a chat',
      hint: 'Message a classmate or a group',
      icon: MessageSquarePlus,
      tone: 'bg-info-bg text-info',
    },
    {
      key: 'group',
      label: 'New group',
      hint: 'For a study group, club or hostel',
      icon: Users,
      tone: 'bg-success-bg text-success',
    },
    {
      key: 'notice',
      label: 'Post an official notice',
      hint: canPublishNotice
        ? 'Addressed to your class or department'
        : 'Requires Class Rep, Lecturer or above',
      icon: Megaphone,
      tone: 'bg-warn-bg text-warn',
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
              className={`group flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${
                row.locked
                  ? 'cursor-not-allowed border-line bg-sunken/60'
                  : 'cursor-pointer border-line bg-surface hover:border-line-strong hover:bg-sunken/60 active:scale-[0.995]'
              }`}
            >
              <span
                className={`grid h-11 w-11 shrink-0 place-items-center self-start rounded-xl shadow-resting ${
                  row.locked ? 'bg-sunken text-ink-muted' : row.tone
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                  <span className="text-[14.5px] font-bold leading-tight text-ink">
                    {row.label}
                  </span>
                  {row.locked ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-sunken px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.06em] text-ink-muted">
                      <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                      {row.lockedHint}
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-md bg-success-bg px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.06em] text-success">
                      Open
                    </span>
                  )}
                </span>
                <span className="mt-1 block text-[12px] leading-snug text-ink-muted">
                  {row.hint}
                </span>
              </span>
              <ArrowRight
                className={`h-4 w-4 shrink-0 transition-transform ${
                  row.locked
                    ? 'text-line-strong'
                    : 'text-ink-muted group-hover:translate-x-0.5 group-hover:text-brand'
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </GlassSheet>
  );
};
