import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  Clock,
  FileText,
  Megaphone,
  MessageCircle,
  Search,
  TrendingUp,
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
import { openOrCreateDmChat, searchPeople } from '../services/supabaseService';
import { fetchTrendingTopics } from '../services/postEngagementService';
import { ListGroup, ListRow } from './ui/ListGroup';
import { StateBlock } from './ui/StateBlock';
import { RoleBadge } from './RoleBadge';
import { UserAvatar } from './UserAvatar';
import { avatarGradientClass } from '../lib/avatarGradient';
import { UserProfileModal } from './UserProfileModal';
import { topModal } from '../lib/dialogFocus';
import { haptic } from '../lib/haptics';
import { FilePreviewModal } from './FilePreviewModal';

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
  /** Open an existing chat row. Falls back to the DM opener when absent. */
  onOpenChat?: (chatId: string) => void;
  onOpenPerson?: (uid: string) => void;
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
  onOpenChat,
  onOpenPerson,
}) => {
  const [query, setRawQuery] = useState(initialQuery.slice(0, 200));
  const setQuery = (value: string) => {
    const next = value.slice(0, 200);
    setFileError(null);
    setRawQuery(next);
    onQueryChange?.(next);
  };
  const [recents, setRecents] = useState<string[]>(() => readRecents(currentUser.uid));
  const [previewResource, setPreviewResource] = useState<AcademicResource | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [directory, setDirectory] = useState<{query: string; users: AppUser[]; error: boolean} | null>(null);
  const [directoryRetry, setDirectoryRetry] = useState(0);
  const [selectedUser, setSelectedUser] = useState<AppUser | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const liveRef = useRef(true);
  const selectionRef = useRef(0);
  const selectUser = (user: AppUser | null) => {
    selectionRef.current += 1;
    if (user && onOpenPerson) { setSelectedUser(null); onOpenPerson(user.uid); return; }
    setSelectedUser(user);
  };
  useEffect(() => { liveRef.current = true; return () => { liveRef.current = false; selectionRef.current += 1; }; }, []);

  useEffect(() => {
    const t = window.setTimeout(() => inputRef.current?.focus(), 120);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !selectedUser && !previewResource && !topModal()) { e.preventDefault(); onBack(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack, selectedUser, previewResource]);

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
  useEffect(() => {
    if (q.length < 2) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const users = await searchPeople(q);
        if (!cancelled) setDirectory({query: q, users, error: false});
      } catch {
        if (!cancelled) setDirectory({query: q, users: [], error: true});
      }
    }, 280);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [q, directoryRetry]);
  const directoryPending = q.length >= 2 && directory?.query !== q;
  const directoryFailed = q.length >= 2 && directory?.query === q && directory.error;


  const chatResults = useMemo(() => {
    if (!q) return [];
    return chats
      .filter((chat) => {
        if (chat.type === 'dm') {
          const peerId = (chat.participantIds || []).find((id) => id !== currentUser.uid);
          const peer = approvedUsers.find((u) => u.uid === peerId);
          return (peer?.fullName || chat.name || '').toLowerCase().includes(q);
        }
        return `${chat.name || ''} ${chat.lastMessageText || ''}`.toLowerCase().includes(q);
      })
      .slice(0, 6);
  }, [chats, approvedUsers, currentUser.uid, q]);

  const chatTitle = (chat: ChatThread) => {
    if (chat.type === 'dm') {
      const peerId = (chat.participantIds || []).find((id) => id !== currentUser.uid);
      return approvedUsers.find((u) => u.uid === peerId)?.fullName || chat.name || 'Direct message';
    }
    return chat.name || 'Chat';
  };

  const people = useMemo(() => {
    if (!q) return [];
    const byId = new Map(approvedUsers.map(user => [user.uid, user]));
    if (directory?.query === q) for (const user of directory.users) {
      // The name-search RPC has fewer public columns than the loaded directory.
      // Keep local study courses/faculty/avatar metadata for an existing match.
      if (!byId.has(user.uid)) byId.set(user.uid, user);
    }
    return [...byId.values()]
      .filter((u) => u.uid !== currentUser.uid && u.status === 'approved')
      .filter((u) =>
        [u.fullName, u.department, u.faculty, ...(u.studyCourses || [])]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q),
      );
  }, [approvedUsers, currentUser.uid, q, directory]);

  const notices = useMemo(() => {
    if (!q) return [];
    return announcements
      .filter((n) => !n.status || n.status === 'approved')
      .filter((n) => `${n.title} ${n.body}`.toLowerCase().includes(q));
  }, [announcements, q]);

  const posts = useMemo(() => {
    if (!q) return [];
    return confessions
      .filter((p) => p.status === 'approved' && p.postAs === 'named')
      .filter((p) => !p.audience || p.audience === 'everyone' || (Boolean(currentUser.department.trim()) && (p.authorDepartment || '').trim().toLowerCase() === currentUser.department.trim().toLowerCase()))
      .filter((p) => !p.expiresAt || p.expiresAt.toMillis() > nowMs)
      .filter((p) => `${p.text} ${p.poll?.question || ''}`.toLowerCase().includes(q));
  }, [confessions, q, currentUser.department, nowMs]);

  const files = useMemo(() => {
    if (!q) return [];
    return resources
      .filter((r) => !r.approvalStatus || r.approvalStatus === 'approved')
      .filter((r) => `${r.title} ${r.courseCode || ''} ${r.department || ''}`.toLowerCase().includes(q));
  }, [resources, q]);

  const hasResults = chatResults.length + people.length + notices.length + posts.length + files.length > 0;
  const selectedDm = selectedUser
    ? chats.find(
        (c) => c.type === 'dm' && (c.participantIds || []).includes(selectedUser.uid) && (c.participantIds || []).includes(currentUser.uid),
      )
    : undefined;
  // Real trending topics from recent Pulse posts in this account's scope.
  // The server applies the same visibility rule as the feed and returns an
  // empty list until enough posts name a topic, so this stays quiet then.
  const [trendingTerms, setTrendingTerms] = useState<string[] | null>(null);
  useEffect(() => {
    let alive = true;
    fetchTrendingTopics(6)
      .then((topics) => { if (alive) setTrendingTerms(topics.map((topic) => topic.term)); })
      .catch(() => { if (alive) setTrendingTerms([]); });
    return () => { alive = false; };
  }, []);

  const commitAnd = (fn: () => void) => {
    remember(query);
    haptic('light');
    fn();
  };

  return (
    <div className="pb-10 min-[1000px]:pb-10">
      {/* Final `nobar` search header: 42px back circle + glass field */}
      <div className="sticky top-0 z-30 pt-[env(safe-area-inset-top,0px)]">
        <div className="glass-bar">
          <div className="mx-auto flex h-[44px] w-full max-w-[720px] items-center gap-2 px-[14px]">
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
                <ChevronLeft className="h-[22px] w-[22px]" strokeWidth={2.4} aria-hidden="true" />
              </span>
            </button>
            <label className="glass flex h-[42px] min-w-0 flex-1 items-center gap-2 rounded-full px-3.5">
              <Search className="h-[18px] w-[18px] shrink-0 text-ink-2" aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                maxLength={200}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search people, notices, files, posts"
                aria-label="Search campus"
                onKeyDown={(e) => {
                  // Recents should reflect what a student actually looked for,
                  // not only the results they happened to tap.
                  if (e.key === 'Enter' && query.trim().length >= 2) remember(query);
                }}
                autoComplete="off"
                className="h-full w-0 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-2 [&::-webkit-search-cancel-button]:hidden"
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

      <div className="mx-auto w-full max-w-[720px] space-y-[22px] px-4 pt-[22px] gx-search-results">
        {directoryPending && (
          <div aria-label="Searching results" role="status" className="space-y-3">
            <p className="text-[13px] text-ink-2">Searching campus directory…</p>
            <div aria-hidden="true" className="space-y-2">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="gx-skel flex min-h-[64px] items-center gap-3 rounded-[18px] px-3 ring-1 ring-line">
                  <span className="h-10 w-10 shrink-0 rounded-full bg-fill" />
                  <span className="min-w-0 flex-1 space-y-2">
                    <span className="block h-3 w-2/5 rounded-full bg-fill" />
                    <span className="block h-2.5 w-3/5 rounded-full bg-fill" />
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        {directoryFailed && <div role="alert" className="rounded-2xl bg-coral-soft p-3 text-[13px] text-coral-ink">
          <p>Campus directory search is unavailable. Loaded matches are still shown.</p>
          <button type="button" onClick={() => { setDirectory(null); setDirectoryRetry(value => value + 1); }} className="mt-1 min-h-[44px] rounded-full px-3 font-semibold underline">Retry search</button>
        </div>}
        {fileError && <div role="alert" className="rounded-2xl bg-coral-soft p-3 text-[13px] text-coral-ink"><p>{fileError}</p><button type="button" onClick={() => commitAnd(onOpenLibrary)} className="min-h-[44px] rounded-full px-3 font-semibold underline">Open Library</button></div>}
        {!q ? (
          <>
            <section aria-label="Recent searches">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="px-1 text-[20px] font-bold text-ink">Recent</h2>
                <button
                  type="button"
                  onClick={() => {
                    setRecents([]);
                    try {
                      window.localStorage.removeItem(recentKey(currentUser.uid));
                    } catch {
                      // Ignore storage failures.
                    }
                  }}
                  aria-label="Clear recent searches"
                  disabled={recents.length === 0}
                  className="gx-press inline-flex min-h-[44px] items-center rounded-full px-3 text-[14px] font-semibold text-brand disabled:opacity-40"
                >
                  Clear
                </button>
              </div>
              {recents.length === 0 ? (
                <p className="px-1 text-[13px] text-ink-2">No recent searches</p>
              ) : (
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
              )}
            </section>

            <section aria-label="Trending on campus" className="space-y-2">
              <h2 className="px-1 text-[20px] font-bold text-ink">Trending on campus</h2>
              {trendingTerms !== null && trendingTerms.length === 0 ? (
                <p className="px-1 text-[13px] text-ink-2">Not enough campus posts yet to show topics. Topics appear here as students post.</p>
              ) : (
              <div className="flex flex-wrap gap-2">
                {(trendingTerms ?? []).map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-surface px-3.5 text-[13px] font-semibold text-ink-2 ring-1 ring-line"
                  >
                    <TrendingUp className="h-[15px] w-[15px] shrink-0 text-brand" aria-hidden="true" />
                    {term}
                  </button>
                ))}
              </div>
              )}
            </section>
          </>
        ) : !hasResults ? (
          directoryPending || directoryFailed ? null : <StateBlock
            icon={Search}
            title={`No results for “${query.trim()}”`}
            body="Check the spelling or try a course code like CSC 205."
            actionLabel="Clear search"
            onAction={() => { setQuery(''); inputRef.current?.focus(); }}
          />
        ) : (
          <>
            {chatResults.length > 0 && (
              <section aria-label="Chat results" className="space-y-2">
                <h2 className="px-1 text-[14px] font-semibold text-ink-2">Chats</h2>
                <ListGroup plain>
                  {chatResults.map((chat) => (
                    <ListRow
                      wrap
                      key={chat.id}
                      icon={MessageCircle}
                      tone="green"
                      title={chatTitle(chat)}
                      subtitle={chat.lastMessageText || 'No messages yet'}
                      chevron
                      onClick={() => commitAnd(() => (onOpenChat ?? onStartDm)(chat.id))}
                    />
                  ))}
                </ListGroup>
              </section>
            )}

            {people.length > 0 && (
              <section aria-label="People results" className="space-y-2">
                <h2 className="px-1 text-[14px] font-semibold text-ink-2">People</h2>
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
                          className="!h-[34px] !w-[34px] !text-[13px]"
                          roundedClass="rounded-full"
                          fallbackClassName={avatarGradientClass(u.uid || u.fullName)}
                        />
                      }
                      title={
                        <span className="inline-flex flex-wrap items-center gap-1.5">
                          {u.fullName}
                          <RoleBadge role={u.role} compact />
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
                <h2 className="px-1 text-[14px] font-semibold text-ink-2">Notices</h2>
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
                <h2 className="px-1 text-[14px] font-semibold text-ink-2">Posts</h2>
                <ListGroup plain>
                  {posts.map((p) => (
                    <ListRow
                      wrap
                      key={p.id}
                      leading={
                        <UserAvatar
                          name={p.authorName || 'GSU Student'}
                          size="sm"
                          className="!h-[34px] !w-[34px] !text-[13px]"
                          roundedClass="rounded-full"
                          fallbackClassName={avatarGradientClass(p.authorName || p.id)}
                        />
                      }
                      title={<span className="font-normal">{(p.text || p.poll?.question || '').slice(0, 50)}</span>}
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
                <h2 className="px-1 text-[14px] font-semibold text-ink-2">Library</h2>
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
                      onClick={() => commitAnd(() => {
                        setFileError(null);
                        if (!f.fileData) { setFileError('This file is unavailable. Open Library to refresh its details.'); return; }
                        setPreviewResource(f);
                      })}
                    />
                  ))}
                </ListGroup>
              </section>
            )}
          </>
        )}
      </div>

      <FilePreviewModal file={previewResource ? {fileName: previewResource.fileName || previewResource.title, mimeType: previewResource.mimeType, dataUrl: previewResource.fileData, subtitle: [previewResource.courseCode, previewResource.category].filter(Boolean).join(' · ')} : null} onClose={() => setPreviewResource(null)} />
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
