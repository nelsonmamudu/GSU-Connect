import React from 'react';
import {
  ChevronRight,
  Loader2,
  Megaphone,
  MessageSquare,
  Search,
  Users,
} from 'lucide-react';
import { type AppUser, formatCompactLevelLabel } from '../../types';
import { openOrCreateDmChat } from '../../services/supabaseService';
import { haptic } from '../../lib/haptics';
import { GlassSheet } from '../ui/Glass';
import { RoleBadge } from '../RoleBadge';
import { UserAvatar } from '../UserAvatar';

export interface NewChatSheetProps {
  open: boolean;
  currentUser: AppUser;
  newChatQuery: string;
  onQueryChange: (q: string) => void;
  newChatPeople: AppUser[];
  newChatBusyUid: string | null;
  onBusyUidChange: (uid: string | null) => void;
  canPostNotice: boolean;
  onOpenCreateGroup: () => void;
  onBrowsePeople: () => void;
  onOpenAnnouncements?: (scope: 'all') => void;
  onSelectChat: (chatId: string) => void;
  onError: (msg: string) => void;
  onClose: () => void;
}

export const NewChatSheet: React.FC<NewChatSheetProps> = ({
  open,
  currentUser,
  newChatQuery,
  onQueryChange,
  newChatPeople,
  newChatBusyUid,
  onBusyUidChange,
  canPostNotice,
  onOpenCreateGroup,
  onBrowsePeople,
  onOpenAnnouncements,
  onSelectChat,
  onError,
  onClose,
}) => {
  return (
    <GlassSheet
      open={open}
      onClose={onClose}
      title="New chat"
      subtitle="Message a classmate, start a group or post a notice"
    >
      <label className="mb-3 flex min-h-[46px] items-center gap-2.5 rounded-full bg-fill px-4">
        <Search className="h-4 w-4 shrink-0 text-ink-2" aria-hidden="true" />
        <input
          type="search"
          value={newChatQuery}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search name or department"
          aria-label="Search people to message"
          className="h-11 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-2"
        />
      </label>
      <div className={`space-y-2 ${newChatQuery.trim() ? 'hidden' : ''}`}>
        <button
          type="button"
          onClick={() => {
            haptic('light');
            onOpenCreateGroup();
          }}
          className="flex min-h-[68px] w-full items-center gap-3.5 rounded-[24px] border border-line bg-surface p-3.5 text-left transition-colors hover:bg-sunken/50"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand text-on-brand">
            <Users className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-bold text-ink">New group</span>
            <span className="block text-[13px] leading-snug text-ink-2">
              Create a community for a faculty, department or set
            </span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-ink-3" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => {
            haptic('light');
            onClose();
            onBrowsePeople();
          }}
          className="flex min-h-[68px] w-full items-center gap-3.5 rounded-[24px] border border-line bg-surface p-3.5 text-left transition-colors hover:bg-sunken/50"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-ink">
            <Search className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-bold text-ink">Find people</span>
            <span className="block text-[13px] leading-snug text-ink-2">
              Search classmates and staff, then message them
            </span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-ink-3" aria-hidden="true" />
        </button>

        {canPostNotice && onOpenAnnouncements && (
          <button
            type="button"
            onClick={() => {
              haptic('light');
              onClose();
              onOpenAnnouncements('all');
            }}
            className="flex min-h-[68px] w-full items-center gap-3.5 rounded-[24px] border border-line bg-surface p-3.5 text-left transition-colors hover:bg-sunken/50"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gold-soft text-gold-ink">
              <Megaphone className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-bold text-ink">Post a notice</span>
              <span className="block text-[13px] leading-snug text-ink-2">
                For class reps, helpers and staff
              </span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-ink-3" aria-hidden="true" />
          </button>
        )}
      </div>

      <h3 className="mb-1.5 mt-5 px-1 text-[13px] font-semibold uppercase tracking-[0.05em] text-ink-2">
        {newChatQuery.trim() ? 'People' : 'Suggested'}
      </h3>
      {newChatPeople.length === 0 ? (
        <p className="px-1 py-6 text-center text-[14px] text-ink-2">
          No one matches “{newChatQuery.trim()}”. Try Find people for the full directory.
        </p>
      ) : (
        <div className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line">
          {newChatPeople.map((person, idx) => (
            <button
              key={person.uid}
              type="button"
              disabled={newChatBusyUid !== null}
              onClick={async () => {
                haptic('light');
                onBusyUidChange(person.uid);
                try {
                  const dmChatId = await openOrCreateDmChat(currentUser, person);
                  onClose();
                  onSelectChat(dmChatId);
                } catch (err) {
                  onError(
                    err instanceof Error ? err.message : 'Could not open direct chat.',
                  );
                } finally {
                  onBusyUidChange(null);
                }
              }}
              className={`flex min-h-[60px] w-full items-center gap-3 px-3.5 py-2 text-left hover:bg-fill/50 disabled:opacity-60 ${
                idx > 0 ? 'border-t border-line/60' : ''
              }`}
            >
              <UserAvatar
                name={person.fullName}
                photoURL={person.photoURL}
                avatarId={person.avatarId}
                size="md"
                roundedClass="rounded-full"
              />
              <span className="min-w-0 flex-1">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="truncate text-[16px] font-semibold text-ink">
                    {person.fullName}
                  </span>
                  <RoleBadge role={person.role} showStudent={false} />
                </span>
                <span className="mt-0.5 block truncate text-[13px] text-ink-2">
                  {person.department} ·{' '}
                  {formatCompactLevelLabel(person.level, person.is_alumni)}
                </span>
              </span>
              {newChatBusyUid === person.uid ? (
                <Loader2
                  className="h-4 w-4 shrink-0 animate-spin text-brand"
                  aria-hidden="true"
                />
              ) : (
                <MessageSquare className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              )}
            </button>
          ))}
        </div>
      )}
    </GlassSheet>
  );
};
