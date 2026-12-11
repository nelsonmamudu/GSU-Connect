/* 
 * CampusView.tsx — the campus feed + hero. Modernized to the prototype
 * design (gradient hero, glass search, toolkit tiles, post composer, live
 * feed with upvotes, comments, and creator-styled post rows).
 */
import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Flame,
  Heart,
  Image as ImageIcon,
  Megaphone,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Search,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { Avatar } from './ui/Avatar';
import { Button } from './ui/Button';
import { GlassSheet } from './ui/Glass';
import { UserAvatar } from './UserAvatar';
import { StateBlock } from './ui/StateBlock';
import { SkeletonRows } from './ui/DataState';
import { IconTile, type IconTileTone } from './ui/IconTile';
import { SectionTitle } from './ui/SectionTitle';
import { ListGroup, ListRow } from './ui/ListGroup';
import { haptic } from '../lib/haptics';
import { avatarGradientClass } from '../lib/avatarGradient';
import { isOfficialChat } from '../lib/chatPresentation';
import { readSavedPostIds } from '../lib/postEngagement';
import { formatShortTime } from '../types';
import type { AppUser, CampusConfession, ChatThread, Moment } from '../types';

interface CampusViewProps {
  currentUser: AppUser;
  posts: CampusConfession[];
  postsLoading?: boolean;
  onOpenPost?: (postId: string) => void;
  onComposePost?: () => void;
  onOpenMoments?: () => void;
  onOpenStudyPartners?: () => void;
  onOpenGroups?: () => void;
  onOpenRepository?: () => void;
  onOpenCalendar?: () => void;
  onOpenPeople?: () => void;
  onOpenChats?: () => void;
  onOpenProfile?: () => void;
  onOpenSettings?: () => void;
  onOpenNotifications?: () => void;
  onOpenSearch?: () => void;
  unreadNotifications?: number;
  unreadMessages?: number;
  moments?: Moment[];
  momentsLoading?: boolean;
  onOpenMoment?: (momentId: string) => void;
  onAddMoment?: () => void;
  onRetryPosts?: () => void;
  onRetryMoments?: () => void;
  postsError?: string | null;
  momentsError?: string | null;
  onOpenEvent?: (eventId: string) => void;
  events?: { id: string; title: string; date: string; time?: string; location?: string }[];
  onOpenGroup?: (groupId: string) => void;
  groups?: { id: string; name: string; memberCount: number; unread?: number }[];
  onOpenOfficialNotice?: (noticeId: string) => void;
  officialNotices?: { id: string; title: string; body: string; createdAt: string }[];
  onOpenLiveClass?: (classId: string) => void;
  liveClasses?: { id: string; title: string; instructor: string; startTime: string }[];
  onOpenStudyGroup?: (groupId: string) => void;
  studyGroups?: { id: string; name: string; course: string; memberCount: number }[];
  onOpenResource?: (resourceId: string) => void;
  resources?: { id: string; title: string; course: string; type: string }[];
  onOpenChat?: (threadId: string) => void;
  onOpenFeed?: () => void;
  onOpenCampus?: () => void;
  onOpenPulse?: () => void;
  onOpenTab?: (tab: 'campus' | 'people' | 'chats' | 'repository' | 'profile') => void;
  activeTab?: 'campus' | 'people' | 'chats' | 'repository' | 'profile';
}

const HERO_GRADIENT = 'linear-gradient(135deg, #0f5c3f 0%, #12694a 45%, #1a8a61 100%)';
const TILE_GRADIENTS: Record<IconTileTone, string> = {
  green: 'linear-gradient(135deg, #12694a, #1a8a61)',
  blue: 'linear-gradient(135deg, #0a84ff, #5ac8fa)',
  gold: 'linear-gradient(135deg, #c79a00, #ffd766)',
  orange: 'linear-gradient(135deg, #e8590c, #ff8c42)',
  purple: 'linear-gradient(135deg, #8b5cf6, #c4b5fd)',
  coral: 'linear-gradient(135deg, #e03131, #ff6b6b)',
  teal: 'linear-gradient(135deg, #0891b2, #22d3ee)',
  gray: 'linear-gradient(135deg, #4b5563, #9ca3af)',
};

export const CampusView: React.FC<CampusViewProps> = ({
  currentUser,
  posts,
  postsLoading,
  onOpenPost,
  onComposePost,
  onOpenMoments,
  onOpenStudyPartners,
  onOpenGroups,
  onOpenRepository,
  onOpenCalendar,
  onOpenPeople,
  onOpenChats,
  onOpenProfile,
  onOpenSettings,
  onOpenNotifications,
  onOpenSearch,
  unreadNotifications = 0,
  unreadMessages = 0,
  moments = [],
  momentsLoading,
  onOpenMoment,
  onAddMoment,
  onRetryPosts,
  onRetryMoments,
  postsError,
  momentsError,
  onOpenEvent,
  events = [],
  onOpenGroup,
  groups = [],
  onOpenOfficialNotice,
  officialNotices = [],
  onOpenLiveClass,
  liveClasses = [],
  onOpenStudyGroup,
  studyGroups = [],
  onOpenResource,
  resources = [],
  onOpenChat,
  onOpenFeed,
  onOpenCampus,
  onOpenPulse,
  onOpenTab,
  activeTab = 'campus',
}) => {
  const [query, setQuery] = useState('');
  const [toolkitOpen, setToolkitOpen] = useState(false);
  const savedIds = useMemo(() => readSavedPostIds(currentUser.uid), [currentUser.uid]);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter((p) =>
      (p.text || '').toLowerCase().includes(q) ||
      (p.authorName || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q),
    );
  }, [posts, query]);

  const upcomingEvent = events[0];
  const featuredMoments = moments.slice(0, 6);

  const toolkit: { id: string; label: string; icon: React.ElementType; tone: IconTileTone; onClick?: () => void }[] = [
    { id: 'study', label: 'Study partners', icon: BookOpen, tone: 'blue', onClick: onOpenStudyPartners },
    { id: 'repo', label: 'Repository', icon: BookOpen, tone: 'purple', onClick: onOpenRepository },
    { id: 'calendar', label: 'Calendar', icon: CalendarDays, tone: 'orange', onClick: onOpenCalendar },
    { id: 'groups', label: 'Groups', icon: Users, tone: 'green', onClick: onOpenGroups },
    { id: 'people', label: 'People', icon: Users, tone: 'teal', onClick: onOpenPeople },
    { id: 'chats', label: 'Chats', icon: MessageCircle, tone: 'coral', onClick: onOpenChats },
  ];

  return (
    <div data-shell-screen="campus" className="mx-auto w-full max-w-[760px] space-y-5 pb-6">
      {/* Hero */}
      <section
        aria-label="Campus hero"
        className="relative overflow-hidden rounded-[28px] px-5 py-6 text-white shadow-[0_18px_36px_rgba(15,92,63,0.35)]"
        style={{ background: HERO_GRADIENT }}
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 -left-8 h-32 w-32 rounded-full bg-gold/20 blur-2xl" />
        <div className="relative z-[1]">
          <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-white/80">GSU Connect</p>
          <h1 className="mt-1 font-display text-[26px] font-bold leading-tight tracking-[-0.02em]">
            Good to see you, {currentUser.fullName.split(' ')[0]}.
          </h1>
          <p className="mt-1.5 max-w-[46ch] text-[14px] leading-snug text-white/85">
            {currentUser.department} · {currentUser.level} · {currentUser.idNumber}
          </p>
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => { haptic('light'); onComposePost?.(); }}
              className="gx-press inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white/15 px-4 text-[14px] font-semibold text-white backdrop-blur-sm ring-1 ring-white/25 hover:bg-white/25"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New post
            </button>
            <button
              type="button"
              onClick={() => { haptic('light'); onOpenMoments?.(); }}
              className="gx-press inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white/15 px-4 text-[14px] font-semibold text-white backdrop-blur-sm ring-1 ring-white/25 hover:bg-white/25"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Moments
            </button>
          </div>
        </div>
      </section>

      {/* Glass search */}
      <div className="glass-bar sticky top-0 z-10 -mx-4 px-4 py-2.5">
        <label className="flex min-h-[44px] items-center gap-2.5 rounded-full bg-fill px-4">
          <Search className="h-4 w-4 shrink-0 text-ink-2" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search campus feed"
            aria-label="Search campus feed"
            className="h-11 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-2"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="grid h-8 w-8 place-items-center rounded-full text-ink-2 hover:text-ink">
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
      </div>

      {/* Toolkit tiles */}
      <section aria-label="Campus toolkit" className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2">Toolkit</h2>
          <button type="button" onClick={() => setToolkitOpen(true)} className="text-[13px] font-semibold text-brand">See all</button>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {toolkit.slice(0, 6).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => { haptic('light'); t.onClick?.(); }}
                className="gx-press flex flex-col items-center gap-2 rounded-[22px] bg-surface p-3 text-center ring-[0.5px] ring-line hover:bg-sunken/40"
              >
                <span
                  className="grid h-11 w-11 place-items-center rounded-2xl text-white shadow-[inset_0_1.5px_0_rgba(255,255,255,0.25)]"
                  style={{ background: TILE_GRADIENTS[t.tone] }}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-[12.5px] font-semibold leading-tight text-ink">{t.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Moments strip */}
      {featuredMoments.length > 0 && (
        <section aria-label="Moments" className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2">Moments</h2>
            <button type="button" onClick={() => onOpenMoments?.()} className="text-[13px] font-semibold text-brand">See all</button>
          </div>
          <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1">
            {featuredMoments.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => { haptic('light'); onOpenMoment?.(m.id); }}
                className="relative h-[104px] w-[72px] shrink-0 overflow-hidden rounded-2xl bg-sunken ring-[0.5px] ring-line"
              >
                {m.posterUrl ? (
                  <img src={m.posterUrl} alt="Moment" loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full w-full place-items-center text-ink-3"><ImageIcon className="h-5 w-5" /></div>
                )}
                <span className="absolute bottom-1.5 right-1.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
                  {m.durationSeconds}s
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => { haptic('light'); onAddMoment?.(); }}
              className="grid h-[104px] w-[72px] shrink-0 place-items-center rounded-2xl border-2 border-dashed border-line bg-surface text-ink-2 hover:text-brand"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>
        </section>
      )}

      {/* Official notices */}
      {officialNotices.length > 0 && (
        <section aria-label="Official notices" className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2">Official notices</h2>
          </div>
          <div className="space-y-2.5">
            {officialNotices.slice(0, 3).map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => { haptic('light'); onOpenOfficialNotice?.(n.id); }}
                className="block w-full rounded-[22px] bg-surface p-4 text-left ring-[0.5px] ring-line hover:bg-sunken/40"
              >
                <span className="flex items-center gap-2 text-[12px] font-semibold text-brand">
                  <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                  Official
                </span>
                <p className="mt-1 text-[15px] font-bold text-ink">{n.title}</p>
                <p className="mt-0.5 line-clamp-2 text-[13px] text-ink-2">{n.body}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Feed */}
      <section aria-label="Campus feed" className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2">Campus feed</h2>
          {unreadNotifications > 0 && (
            <span className="rounded-full bg-coral-soft px-2 py-0.5 text-[12px] font-semibold text-coral-ink">
              {unreadNotifications} new
            </span>
          )}
        </div>

        {postsLoading && filteredPosts.length === 0 ? (
          <SkeletonRows label="Loading campus feed…" rows={4} className="-mx-4" />
        ) : postsError && filteredPosts.length === 0 ? (
          <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
            <StateBlock kind="error" title="Could not load feed" body={postsError} actionLabel="Try again" onAction={onRetryPosts} />
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
            <StateBlock
              kind="empty"
              icon={Sparkles}
              title="No posts yet"
              body="Be the first to share something with campus."
              actionLabel={onComposePost ? 'Write a post' : undefined}
              onAction={onComposePost}
            />
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPosts.map((post) => {
              const saved = savedIds.has(post.id);
              const initials = (post.authorName || 'GS').split(' ').map((s) => s[0]).join('').slice(0, 2).toUpperCase();
              return (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => { haptic('light'); onOpenPost?.(post.id); }}
                  className="block w-full rounded-[22px] bg-surface p-4 text-left ring-[0.5px] ring-line hover:bg-sunken/40"
                >
                  <div className="flex items-start gap-3">
                    <UserAvatar
                      name={post.authorName || 'GSU Student'}
                      size="md"
                      fallbackClassName={avatarGradientClass(post.authorName || post.id)}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[15px] font-semibold text-ink">{post.authorName || 'GSU Student'}</span>
                        <span className="shrink-0 text-[12px] text-ink-3">{formatShortTime(post.createdAt)}</span>
                      </div>
                      <span className="text-[12.5px] text-ink-2">{post.category || 'Campus'}</span>
                      {post.text && (
                        <p className="mt-2 line-clamp-4 whitespace-pre-wrap break-words text-[15px] leading-snug text-ink">{post.text}</p>
                      )}
                      {post.poll?.question && (
                        <div className="mt-2 rounded-2xl bg-sunken px-3 py-2.5">
                          <p className="text-[14px] font-bold text-ink">{post.poll.question}</p>
                          <p className="mt-0.5 text-[12px] text-ink-2">{post.poll.options?.length ?? 0} options · tap to vote</p>
                        </div>
                      )}
                      <div className="mt-3 flex items-center gap-4 text-[13px] text-ink-2">
                        <span className="inline-flex items-center gap-1.5">
                          <Heart className="h-4 w-4" aria-hidden="true" />
                          {post.upvotes ?? 0}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MessageCircle className="h-4 w-4" aria-hidden="true" />
                          {post.commentCount ?? 0}
                        </span>
                        {saved && (
                          <span className="inline-flex items-center gap-1.5 text-brand">
                            <Sparkles className="h-4 w-4" aria-hidden="true" />
                            Saved
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Toolkit sheet */}
      <GlassSheet open={toolkitOpen} onClose={() => setToolkitOpen(false)} title="Campus toolkit" subtitle="Quick access to every part of GSU Connect.">
        <div className="grid grid-cols-2 gap-2.5">
          {toolkit.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => { haptic('light'); setToolkitOpen(false); t.onClick?.(); }}
                className="gx-press flex items-center gap-3 rounded-[22px] bg-surface p-3.5 text-left ring-[0.5px] ring-line hover:bg-sunken/40"
              >
                <span
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl text-white"
                  style={{ background: TILE_GRADIENTS[t.tone] }}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-[14px] font-semibold text-ink">{t.label}</span>
              </button>
            );
          })}
        </div>
      </GlassSheet>
    </div>
  );
};
