import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  Clock,
  FileText,
  Megaphone,
  Search,
  X,
} from 'lucide-react';
import {
  ANNOUNCEMENT_AUDIENCE_LABELS,
  formatShortTime,
  type AcademicResource,
  type Announcement,
  type AppUser,
  type CampusConfession,
  type ChatThread,
} from '../types';
import { openOrCreateDmChat } from '../services/supabaseService';
import { ListGroup, ListRow } from './ui/ListGroup';
import { StateBlock } from './ui/StateBlock';
import { RoleBadge } from './RoleBadge';
import { UserAvatar } from './UserAvatar';
import { avatarGradientClass } from '../lib/avatarGradient';
import { UserProfileModal } from './UserProfileModal';
import { topModal } from '../lib/dialogFocus';
import { haptic } from '../lib/haptics';

/**
 * Recent searches belong to the signed-in account, not the device.
 *
 * This used to be one fixed `gsu_search_recent_v1` key that sign-out never
 * cleared, so on a shared or handed-over phone the next student saw the
 * previous one's searches under Recent. Keying by uid matches every other
 * per-account store here, and clearAuthLocalState drops the whole prefix at
 * sign-out so a signed-out device keeps no query history at all.
 */
const recentKey = (uid: string) => `gsu_search_recent_${uid}`;

function readRecents(uid: string): string[] {
  if (!uid) return [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(recentKey(uid)) || '[]');
    if (!Array.isArray(parsed)) return [];
    const unique = new Map<string, string>();
    for (const value of parsed) {
      if (typeof value !== 'string') continue;
      const clean = value.trim().slice(0, 200);
      if (clean && !unique.has(clean.toLowerCase())) unique.set(clean.toLowerCase(), clean);
      if (unique.size === 8) break;
    }
    return [...unique.values()];
  } catch {
    return [];
  }
}

interface SearchScreenProps {
  currentUser: AppUser;
  approvedUsers: AppUser[];
  announcements: Announcement[];
  confessions: CampusConfession[];
  resources: AcademicResource[];
  chats: ChatThread[];
  nowMs: number;
  onlineUserIds?: Set<string>;
  initialQuery?: string;
  onQueryChange?: (query: string) => void;
  onBack: () => void;
  onOpenNotice: (noticeId: string) => void;
  onOpenPost: (postId: string) => void;
  onOpenLibrary: () => void;
  onStartDm: (chatId: string) => void;
}

/** Final §7.13 pushed Search: one field across People, Notices, Posts and Library. */
const SearchScreenBody: React.FC<SearchScreenProps> = ({
  currentUser,
  approvedUsers,
  announcements,
  confessions,
  resources,
  chats,
  nowMs,
  onlineUserIds,
  initialQuery = '',
  onQueryChange,
  onBack,
  onOpenNotice,
  onOpenPost,
  onOpenLibrary,
  onStartDm,
}) => {
  const [query, setRawQuery] = useState(initialQuery.slice(0, 200));
  const setQuery = (value: string) => {
    const next = value.slice(0, 200);
    setRawQuery(next);
    onQueryChange?.(next);
  };
  const [recents, setRecents] = useState<string[]>(() => readRecents(currentUser.uid));
  const [selectedUser, setSelectedUser] = useState<AppUser | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const liveRef = useRef(true);
  const selectionRef = useRef(0);
  const selectUser = (user: AppUser | null) => { selectionRef.current += 1; setSelectedUser(user); };
  useEffect(() => { liveRef.current = true; return () => { liveRef.current = false; selectionRef.current += 1; }; }, []);

  useEffect(() => {
    const t = window.setTimeout(() => inputRef.current?.focus(), 120);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !selectedUser && !topModal()) { e.preventDefault(); onBack(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack, selectedUser]);

  const remember = (term: string) => {
    const clean = term.trim().slice(0, 200);
    if (!clean) return;
    const next = [clean, ...recents.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
    setRecents(next);
    try {
      window.localStorage.setItem(recentKey(currentUser.uid), JSON.stringify(next));
    } catch {
      // Ignore storage failures.
    }
  };

  const q = query.trim().toLowerCase();

  const people = useMemo(() => {
    if (!q) return [];
    return approvedUsers
      .filter((u) => u.uid !== currentUser.uid)
      .filter((u) =>
        [u.fullName, u.department, u.faculty, ...(u.studyCourses || [])]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 6);
  }, [approvedUsers, currentUser.uid, q]);

  const notices = useMemo(() => {
    if (!q) return [];
    return announcements
      .filter((n) => !n.status || n.status === 'approved')
      .filter((n) => `${n.title} ${n.body}`.toLowerCase().includes(q))
      .slice(0, 5);
  }, [announcements, q]);

  const posts = useMemo(() => {
    if (!q) return [];
    return confessions
      .filter((p) => p.status === 'approved' && p.postAs === 'named')
      .filter((p) => !p.audience || p.audience === 'everyone' || (Boolean(currentUser.department.trim()) && (p.authorDepartment || '').trim().toLowerCase() === currentUser.department.trim().toLowerCase()))
      .filter((p) => !p.expiresAt || p.expiresAt.toMillis() > nowMs)
      .filter((p) => `${p.text} ${p.poll?.question || ''}`.toLowerCase().includes(q))
      .slice(0, 5);
  }, [confessions, q, currentUser.department, nowMs]);

  const files = useMemo(() => {
    if (!q) return [];
    return resources
      .filter((r) => !r.approvalStatus || r.approvalStatus === 'approved')
      .filter((r) => `${r.title} ${r.courseCode || ''} ${r.department || ''}`.toLowerCase().includes(q))
      .slice(0, 5);
  }, [resources, q]);

  const highlights = useMemo(
    () =>
      announcements
        .filter((n) => !n.status || n.status === 'approved')
        .slice(0, 4),
    [announcements],
  );

  const hasResults = people.length + notices.length + posts.length + files.length > 0;
  const selectedDm = selectedUser
    ? chats.find(
        (c) => c.type === 'dm' && (c.participantIds || []).includes(selectedUser.uid) && (c.participantIds || []).includes(currentUser.uid),
      )
    : undefined;

  const commitAnd = (fn: () => void) => {
    remember(query);
    haptic('light');
    fn();
  };

  return (
    <div className="pb-10">
      {/* Final `nobar` search header: 42px back circle + glass field */}
      <div className="sticky top-0 z-30 pt-[env(safe-area-inset-top,0px)]">
        <div className="glass-bar">
          <div className="mx-auto flex h-[64px] w-full max-w-[720px] items-center gap-2 px-3">
            <button
              type="button"
              onClick={() => {
                haptic('light');
                onBack();
              }}
              aria-label="Back"
              data-shell-back="true"
              className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full"
            >
              <span className="glass grid h-[42px] w-[42px] place-items-center rounded-full text-brand">
                <ChevronLeft className="h-[22px] w-[22px]" aria-hidden="true" />
              </span>
            </button>
            <label className="glass flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full px-3.5">
              <Search className="h-[18px] w-[18px] shrink-0 text-ink-2" aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                maxLength={200}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                // Prototype field says 'Search GSU Connect': the screen covers
                // people, notices, posts and files, so naming one of them in the
                // placeholder understated what one box searches.
                placeholder="Search GSU Connect"
                aria-label="Search campus"
                onKeyDown={(e) => {
                  // Recents should reflect what a student actually looked for,
                  // not only the results they happened to tap.
                  if (e.key === 'Enter' && query.trim().length >= 2) remember(query);
                }}
                autoComplete="off"
                className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-2 [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </label>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[720px] space-y-5 px-4 pt-3">
        <p className="text-[13px] leading-snug text-ink-2">Searches currently loaded people, notices, posts and files. More may be available in their own sections.</p>
        {!q ? (
          <>
            {recents.length === 0 && (
              <section aria-label="Suggested searches">
                <h2 className="mb-2 text-[20px] font-bold text-ink">Try searching</h2>
                <div className="flex flex-wrap gap-2">
                  {[currentUser.department, ...(currentUser.studyCourses || []).slice(0, 2), 'Exam timetable', 'Past questions']
                    .filter((term, i, all): term is string => Boolean(term) && all.indexOf(term) === i)
                    .slice(0, 5)
                    .map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => {
                          setQuery(term);
                          remember(term);
                        }}
                        className="gx-press inline-flex min-h-[44px] max-w-full items-center gap-1.5 rounded-full bg-surface px-4 text-[14px] font-semibold text-ink-2 ring-1 ring-line"
                      >
                        <Search className="h-3.5 w-3.5 shrink-0 text-ink-3" aria-hidden="true" />
                        <span className="truncate">{term}</span>
                      </button>
                    ))}
                </div>
              </section>
            )}

            {recents.length > 0 && (
              <section aria-label="Recent searches">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-[20px] font-bold text-ink">Recent</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setRecents([]);
                      try {
                        window.localStorage.removeItem(recentKey(currentUser.uid));
                      } catch {
                        // Ignore.
                      }
                    }}
                    aria-label="Clear recent searches"
                    className="gx-press inline-flex min-h-[44px] items-center rounded-full px-3 text-[14px] font-semibold text-brand"
                  >
                    Clear
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {recents.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setQuery(r)}
                      className="gx-press inline-flex min-h-[44px] max-w-full items-center gap-1.5 rounded-full bg-surface px-4 text-[14px] font-semibold text-ink-2 ring-1 ring-line"
                    >
                      <Clock className="h-3.5 w-3.5 shrink-0 text-ink-3" aria-hidden="true" />
                      <span className="truncate">{r}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            <section aria-label="Campus highlights" className="space-y-2">
              <h2 className="text-[20px] font-bold text-ink">Campus highlights</h2>
              {highlights.length > 0 ? (
                <ListGroup plain>
                  {highlights.map((n, i) => (
                    <ListRow
                      wrap
                      key={n.id}
                      leading={
                        <span className="grid w-6 place-items-center text-[16px] font-bold text-ink-3 tabular-nums">
                          {i + 1}
                        </span>
                      }
                      title={n.title}
                      subtitle={`${ANNOUNCEMENT_AUDIENCE_LABELS[n.audienceKind || 'school']} · ${formatShortTime(n.createdAt)}`}
                      onClick={() => onOpenNotice(n.id)}
                    />
                  ))}
                </ListGroup>
              ) : (
                <p className="text-[14px] text-ink-2">
                  Search classmates, lecturers, official notices, course codes or Pulse posts.
                </p>
              )}
            </section>
          </>
        ) : !hasResults ? (
          <StateBlock
            icon={Search}
            title={`No results for “${query.trim()}”`}
            body="Check the spelling or try a course code like CSC 205."
            actionLabel="Clear search"
            onAction={() => { setQuery(''); inputRef.current?.focus(); }}
          />
        ) : (
          <>
            {people.length > 0 && (
              <section aria-label="People results" className="space-y-2">
                <h2 className="text-[13px] font-semibold uppercase tracking-[0.05em] text-ink-2">People</h2>
                <ListGroup plain>
                  {people.map((u) => (
                    <ListRow
                      wrap
                      key={u.uid}
                      leading={
                        <UserAvatar
                          name={u.fullName}
                          photoURL={u.photoURL}
                          avatarId={u.avatarId}
                          size="sm"
                          roundedClass="rounded-full"
                          fallbackClassName={avatarGradientClass(u.uid || u.fullName)}
                        />
                      }
                      title={
                        <span className="inline-flex flex-wrap items-center gap-1.5">
                          {u.fullName}
                          <RoleBadge role={u.role} />
                        </span>
                      }
                      subtitle={u.department || u.faculty || 'GSU'}
                      chevron
                      onClick={() => commitAnd(() => selectUser(u))}
                    />
                  ))}
                </ListGroup>
              </section>
            )}

            {notices.length > 0 && (
              <section aria-label="Notice results" className="space-y-2">
                <h2 className="text-[13px] font-semibold uppercase tracking-[0.05em] text-ink-2">Notices</h2>
                <ListGroup>
                  {notices.map((n) => (
                    <ListRow
                      wrap
                      key={n.id}
                      icon={Megaphone}
                      tone="orange"
                      title={n.title}
                      subtitle={`${ANNOUNCEMENT_AUDIENCE_LABELS[n.audienceKind || 'school']} · ${formatShortTime(n.createdAt)}`}
                      chevron
                      onClick={() => commitAnd(() => onOpenNotice(n.id))}
                    />
                  ))}
                </ListGroup>
              </section>
            )}

            {posts.length > 0 && (
              <section aria-label="Post results" className="space-y-2">
                <h2 className="text-[13px] font-semibold uppercase tracking-[0.05em] text-ink-2">Posts</h2>
                <ListGroup plain>
                  {posts.map((p) => (
                    <ListRow
                      wrap
                      key={p.id}
                      leading={
                        <UserAvatar
                          name={p.authorName || 'GSU Student'}
                          size="sm"
                          roundedClass="rounded-full"
                          fallbackClassName={avatarGradientClass(p.authorName || p.id)}
                        />
                      }
                      title={<span className="line-clamp-1 font-normal">{p.text}</span>}
                      subtitle={`${p.authorName || 'GSU Student'} · ${formatShortTime(p.createdAt)}`}
                      chevron
                      onClick={() => commitAnd(() => onOpenPost(p.id))}
                    />
                  ))}
                </ListGroup>
              </section>
            )}

            {files.length > 0 && (
              <section aria-label="Library results" className="space-y-2">
                <h2 className="text-[13px] font-semibold uppercase tracking-[0.05em] text-ink-2">Library</h2>
                <ListGroup>
                  {files.map((f) => (
                    <ListRow
                      wrap
                      key={f.id}
                      icon={!f.approvalStatus || f.approvalStatus === 'approved' ? FileText : BookOpen}
                      tone="blue"
                      title={f.title}
                      subtitle={[f.courseCode, f.category].filter(Boolean).join(' · ')}
                      chevron
                      onClick={() => commitAnd(onOpenLibrary)}
                    />
                  ))}
                </ListGroup>
              </section>
            )}
          </>
        )}
      </div>

      {selectedUser && (
        <UserProfileModal
          currentUser={currentUser}
          targetUser={selectedUser}
          dmChat={selectedDm}
          nowMs={nowMs}
          isOnline={onlineUserIds?.has(selectedUser.uid)}
          onClose={() => selectUser(null)}
          onMessage={async (target) => {
            const selection = selectionRef.current;
            const chatId = await openOrCreateDmChat(currentUser, target);
            if (!liveRef.current || selection !== selectionRef.current) return;
            selectUser(null);
            onStartDm(chatId);
          }}
        />
      )}
    </div>
  );
};

// Account switches reset both visible recents and pending profile/DM work.
export const SearchScreen: React.FC<SearchScreenProps> = props => <SearchScreenBody key={props.currentUser.uid} {...props} />;
