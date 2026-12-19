import React, { useEffect, useRef, useState } from 'react';
import {
  Loader2,
  Megaphone,
  Search,
  Users,
} from 'lucide-react';
import { type AppUser, formatCompactLevelLabel } from '../../types';
import { getCachedDmChatId, openOrCreateDmChat } from '../../services/supabaseService';
import { haptic } from '../../lib/haptics';
import { GlassSheet } from '../ui/Glass';
import { ListGroup, ListRow } from '../ui/ListGroup';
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
  onFindPeople?: () => void;
  onOpenAnnouncements?: (scope: 'all') => void;
  onSelectChat: (chatId: string) => void;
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
  onFindPeople,
  onOpenAnnouncements,
  onSelectChat,
  onClose,
}) => {
  const [error, setError] = useState<string | null>(null);
  const active = useRef(false);
  useEffect(() => {
    active.current = open;
    return () => { active.current = false; };
  }, [open]);

  return (
    <GlassSheet
      open={open}
      onClose={onClose}
      title="New chat"
    >
      <div className="-mx-1">
      <div className="ds-search mb-2.5">
        <Search className="h-[18px] w-[18px] shrink-0 text-ink-3" aria-hidden="true" />
        <input
          type="search"
          value={newChatQuery}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search classmates and staff"
          aria-label="Search people to message"
        />
      </div>
      {!newChatQuery.trim() && (
        <ListGroup label="Start a conversation">
          <ListRow
            title={<span className="text-[17px] font-normal">New group</span>}
            subtitle="Create a community for a faculty, department or set"
            icon={Users}
            tone="green"
            className="[&_.leading-snug]:leading-[normal]"
            chevron
            wrap
            disabled={newChatBusyUid !== null}
            onClick={onOpenCreateGroup}
          />
          <ListRow
            title={<span className="text-[17px] font-normal">Find people</span>}
            subtitle="Search classmates and staff, then message them"
            icon={Search}
            tone="blue"
            className="[&_.leading-snug]:leading-[normal]"
            chevron
            wrap
            onClick={() => { onClose(); (onFindPeople ?? onBrowsePeople)(); }}
          />
          {canPostNotice && onOpenAnnouncements && (
            <ListRow
              title="Post a notice"
              subtitle="For class reps, helpers and staff"
              icon={Megaphone}
              tone="gold"
              chevron
              wrap
              onClick={() => { onClose(); onOpenAnnouncements('all'); }}
            />
          )}
        </ListGroup>
      )}
      {error && (
        <p role="alert" className="mt-3 rounded-2xl border border-danger-line bg-danger-bg px-4 py-3 text-[14px] text-danger">
          {error}
        </p>
      )}
      {newChatBusyUid && <p role="status" className="mt-3 text-[13px] text-ink-2">Opening conversation…</p>}

      <h3 className="mb-1.5 mt-5 px-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-2">
        {newChatQuery.trim() ? 'People' : 'Suggested'}
      </h3>
      {newChatPeople.length === 0 ? (
        <div className="space-y-2 px-1 py-4 text-center">
          <p role="status" className="text-[14px] text-ink-2">
            {newChatQuery.trim() ? `No one matches “${newChatQuery.trim()}”.` : 'No suggestions yet.'}
          </p>
          <button
            type="button"
            onClick={() => { onClose(); onBrowsePeople(); }}
            className="gx-press min-h-[44px] rounded-full bg-tint-bg px-4 text-[14px] font-semibold text-brand"
          >
            Find people in the directory
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line">
          {newChatPeople.map((person, idx) => (
            <button
              key={person.uid}
              data-person-id={person.uid}
              type="button"
              disabled={newChatBusyUid !== null}
              onClick={async () => {
                haptic('light');
                setError(null);
                // Existing cached conversations remain reachable offline; only
                // starting a new server conversation needs connectivity.
                if (!navigator.onLine && !getCachedDmChatId(currentUser.uid, person.uid)) {
                  setError('You appear to be offline. Check your connection and try again.');
                  return;
                }
                onBusyUidChange(person.uid);
                try {
                  const dmChatId = await openOrCreateDmChat(currentUser, person);
                  if (active.current) {
                    onClose();
                    onSelectChat(dmChatId);
                  }
                } catch (err) {
                  if (active.current) {
                    const message = err instanceof Error ? err.message : '';
                    setError(!navigator.onLine || /failed to fetch|networkerror|load failed/i.test(message)
                      ? 'You appear to be offline. Check your connection and try again.'
                      : message || 'Could not open direct chat. Try again.');
                  }
                } finally {
                  onBusyUidChange(null);
                }
              }}
              className={`relative flex min-h-[68px] w-full items-center gap-3 px-4 py-3 text-left hover:bg-fill/50 disabled:opacity-60 ${
                idx > 0 ? 'before:absolute before:left-[60px] before:right-0 before:top-0 before:h-px before:bg-line/60' : ''
              }`}
            >
              <UserAvatar
                name={person.fullName}
                photoURL={person.photoURL}
                avatarId={person.avatarId}
                size="lg"
                roundedClass="rounded-full"
              />
              <span className="min-w-0 flex-1">
                <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
                  <span className="max-w-full break-words text-[17px] font-normal leading-[1.2] text-ink">
                    {person.fullName}
                  </span>
                  <RoleBadge role={person.role} showStudent={false} compact />
                </span>
                {/* Full department · level, wrapped — never ellipsised. */}
                <span className="mt-0.5 block break-words text-[13px] leading-[1.2] text-ink-2">
                  {person.department}{person.level ? ` · ${formatCompactLevelLabel(person.level, person.is_alumni)}` : ''}
                </span>
              </span>
              {newChatBusyUid === person.uid ? (
                <Loader2
                  className="h-4 w-4 shrink-0 gx-spin text-brand"
                  aria-hidden="true"
                />
              ) : null}
            </button>
          ))}
        </div>
      )}
      </div>
    </GlassSheet>
  );
};
