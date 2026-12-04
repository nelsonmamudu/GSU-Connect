import React, { useMemo, useState } from 'react';
import { ArrowUpRight, BadgeCheck, Flame, Megaphone, MessageCircle, Share2, UserRound } from 'lucide-react';
import {
  Announcement,
  AppUser,
  CalendarEvent,
  CampusConfession,
  formatShortTime,
} from '../types';
import { GlassSegmented } from './ui/Glass';
import { MomentsStrip } from './MomentsStrip';
import { TodayStrip } from './TodayStrip';

type Segment = 'campus' | 'class' | 'official';

interface FeedViewProps {
  currentUser: AppUser;
  announcements: Announcement[];
  confessions: CampusConfession[];
  onOpenNotices: () => void;
  onOpenGist: () => void;
  /** Opens the Gist screen with its composer ready for a campus Gist post. */
  onComposeGist: () => void;
  /** The calendar events the app already loads, for the Today strip. */
  calendarEvents?: CalendarEvent[];
  /** Opens the Campus hub, which owns the timetable and the full calendar. */
  onOpenCampus: () => void;
}

/** Timestamps arrive as ISO strings, epoch numbers or Date objects. */
function toMs(value: Announcement['createdAt'] | CampusConfession['createdAt']): number {
  if (!value) return 0;
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return value;
  if (typeof value === 'object' && 'seconds' in value) {
    return Number((value as { seconds: number }).seconds) * 1000;
  }
  const parsed = Date.parse(String(value));
  return Number.isNaN(parsed) ? 0 : parsed;
}

function scopeLabel(announcement: Announcement): string {
  if (announcement.scopeTier === 'global') return 'Everyone';
  if (announcement.scopeTier === 'faculty') {
    return announcement.targetFaculty || 'Faculty';
  }
  if (announcement.scopeTier === 'level') {
    return announcement.targetLevel || 'Level';
  }
  return announcement.targetDepartment || announcement.scope || 'Department';
}

/** A notice belongs to "My class" when it is aimed at this person's level or department. */
function isForMyClass(announcement: Announcement, user: AppUser): boolean {
  const level = (user.level || '').trim().toLowerCase();
  const department = (user.department || '').trim().toLowerCase();
  const targetLevel = (announcement.targetLevel || '').trim().toLowerCase();
  const targetDepartment = (announcement.targetDepartment || '').trim().toLowerCase();
  if (targetLevel && level && targetLevel === level) return true;
  if (targetDepartment && department && targetDepartment === department) return true;
  return false;
}

function NoticeCard({
  announcement,
  onOpen,
}: {
  announcement: Announcement;
  onOpen: () => void;
}) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-line-strong">
      {/* Institutional accent: a fixed colour band, so a notice never reads as a social post. */}
      <div className="h-[3px] w-full bg-brand" aria-hidden="true" />
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-brand-subtle px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.07em] text-brand">
            <BadgeCheck className="h-3 w-3" aria-hidden="true" />
            Notice
          </span>
          <span className="truncate rounded-md bg-sunken px-2 py-1 text-[10.5px] font-bold uppercase tracking-[0.05em] text-ink-muted">
            {scopeLabel(announcement)}
          </span>
          {announcement.createdAt && (
            <span className="type-timestamp ml-auto shrink-0">
              {formatShortTime(announcement.createdAt)}
            </span>
          )}
        </div>

        <h2 className="type-card-title text-[15.5px] leading-snug">
          {announcement.title}
        </h2>
        {announcement.body && (
          <p className="line-clamp-3 text-[13.5px] leading-relaxed text-ink-body">
            {announcement.body}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-2.5">
          <span className="min-w-0">
            <span className="block line-clamp-2 text-[12px] font-bold leading-tight text-ink-soft">
              {announcement.authorName}
            </span>
            <span className="block text-[10.5px] font-semibold uppercase tracking-[0.05em] text-ink-muted">
              Notice issuer
            </span>
          </span>
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg bg-brand-subtle px-2.5 text-[12px] font-bold text-brand transition-colors hover:bg-brand hover:text-on-brand cursor-pointer"
          >
            Open notice board
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

/* Category pills carry their own tone so a confession never looks like a notice. */
const GIST_CATEGORY_TONE: Record<string, string> = {
  confession: 'bg-accent-subtle text-accent-deep',
  gist: 'bg-brand-subtle text-brand',
  'campus gist': 'bg-brand-subtle text-brand',
  'lecture hall': 'bg-info-bg text-info',
  'off-campus': 'bg-warn-bg text-warn',
  'off campus': 'bg-warn-bg text-warn',
};

function gistCategoryLabel(category: string): string {
  const words = category.replace(/[-_]/g, ' ').trim();
  return words.replace(/\b\w/g, (c) => c.toUpperCase());
}

function GistCard({
  confession,
  onOpen,
}: {
  confession: CampusConfession;
  onOpen: () => void;
}) {
  const categoryText = gistCategoryLabel(confession.category);
  const tone = GIST_CATEGORY_TONE[categoryText.toLowerCase()] ?? 'bg-sunken text-ink-soft';
  const anonymous = (confession.postAs ?? 'anonymous') !== 'named';
  const authorName = (confession.authorName || '').trim();
  const named = !anonymous && Boolean(authorName);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-line-strong">
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        {/* Author line: named posts show a face, anonymous ones state the rule. */}
        <div className="flex items-center gap-2.5">
          {named ? (
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-subtle text-[11px] font-bold text-brand">
              {authorName
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w.charAt(0))
                .join('')
                .toUpperCase()}
            </span>
          ) : (
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sunken text-ink-muted">
              <UserRound className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-bold leading-tight text-ink">
              {named ? authorName : 'Anonymous'}
            </p>
            <p className="truncate text-[10.5px] font-medium leading-tight text-ink-muted">
              {named ? 'Posted with their name' : 'Name hidden from everyone'}
            </p>
          </div>
          {confession.createdAt && (
            <span className="type-timestamp shrink-0">
              {formatShortTime(confession.createdAt)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className={`inline-flex items-center rounded-md px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.07em] ${tone}`}
          >
            {categoryText}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-[10px] font-bold uppercase tracking-[0.05em] text-ink-muted">
            Gist
          </span>
        </div>

        <p className="line-clamp-5 text-[14px] leading-relaxed text-ink">
          {confession.text}
        </p>

        {named ? null : (
          <p className="text-[10.5px] font-medium leading-snug text-ink-muted">
            Posted anonymously — no name is shown on this post.
          </p>
        )}
      </div>

      {/* Tactile action bar. Every control routes to the Gist screen that owns the real flow. */}
      <div className="gx-action-bar px-1.5 pb-1.5">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Like, ${confession.upvoteCount} so far`}
          aria-pressed={confession.upvotedByMe}
          data-active={confession.upvotedByMe ? 'true' : undefined}
          className="gx-action cursor-pointer"
        >
          <Flame
            className={`h-4 w-4 ${confession.upvotedByMe ? 'fill-current text-accent-deep' : ''}`}
            aria-hidden="true"
          />
          <span className="tabular-nums">{confession.upvoteCount || 'Like'}</span>
        </button>
        <button type="button" onClick={onOpen} className="gx-action cursor-pointer">
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>Comment</span>
        </button>
        <button type="button" onClick={onOpen} className="gx-action cursor-pointer">
          <Share2 className="h-4 w-4" aria-hidden="true" />
          <span>Share</span>
        </button>
      </div>
    </article>
  );
}

/**
 * Feed is the "Belong" surface: one scoped stream built from the two things the
 * app already publishes — notices and the campus Gist. Nothing here is sample
 * data, and nothing needed a new table, so the tab is real on day one.
 *
 * The three segments are the blueprint's Campus · My Class · Notices. "My
 * class" is a scope test on the notice's own target fields, not a guess.
 */
export const FeedView: React.FC<FeedViewProps> = ({
  currentUser,
  announcements,
  confessions,
  onOpenNotices,
  onOpenGist,
  onComposeGist,
  calendarEvents = [],
  onOpenCampus,
}) => {
  const [segment, setSegment] = useState<Segment>('campus');

  const classNotices = useMemo(
    () => announcements.filter((announcement) => isForMyClass(announcement, currentUser)),
    [announcements, currentUser]
  );

  const mixed = useMemo(() => {
    const notices = segment === 'official' ? announcements : segment === 'class' ? classNotices : announcements;
    const posts = segment === 'official' ? [] : confessions;
    const rows = [
      ...notices.map((announcement) => ({
        kind: 'notice' as const,
        at: toMs(announcement.createdAt),
        announcement,
      })),
      ...posts.map((confession) => ({
        kind: 'gist' as const,
        at: toMs(confession.createdAt),
        confession,
      })),
    ];
    return rows.sort((a, b) => b.at - a.at).slice(0, 40);
  }, [segment, announcements, classNotices, confessions]);

  const emptyCopy =
    segment === 'official'
      ? 'No notices yet. When a lecturer or rep posts one, it lands here first.'
      : segment === 'class'
        ? 'Nothing addressed to your department or level yet.'
        : 'Nothing on campus yet. Share the first Gist.';

  return (
    <div className="space-y-4 bg-transparent">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="type-page-title">
            Feed
          </h1>
          <p className="text-[12.5px] font-medium text-ink-muted">
            {currentUser.department || 'Campus'} · scoped to you
          </p>
        </div>
        <GlassSegmented
          className="w-full sm:w-auto"
          label="Feed scope"
          items={[
            { key: 'campus', label: 'Campus' },
            { key: 'class', label: 'My Class' },
            { key: 'official', label: 'Notices' },
          ]}
          value={segment}
          onChange={(next) => setSegment(next as Segment)}
        />
      </div>

      <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-subtle text-[12px] font-bold text-brand">
          {currentUser.fullName
            .split(/\s+/)
            .slice(0, 2)
            .map((w) => w.charAt(0))
            .join('')
            .toUpperCase()}
        </span>
        <button
          type="button"
          onClick={onComposeGist}
          className="min-h-[40px] flex-1 rounded-full bg-sunken px-4 text-left text-[13px] font-medium text-ink-muted transition-colors hover:bg-canvas cursor-pointer"
        >
          Share something with your campus…
        </button>
      </div>

      <TodayStrip events={calendarEvents} onOpenCampus={onOpenCampus} />

      <MomentsStrip currentUserId={currentUser.uid} />

      {mixed.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface p-6 text-center">
          <span className="mx-auto mb-2 grid h-12 w-12 place-items-center rounded-xl bg-brand-subtle text-brand">
            <Megaphone className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="text-[14px] font-semibold text-ink">{emptyCopy}</p>
          <button
            type="button"
            onClick={onComposeGist}
            className="mt-3 inline-flex min-h-[44px] items-center rounded-lg bg-brand px-4 text-[13px] font-bold text-on-brand"
          >
            Open Gist
          </button>
        </div>
      ) : (
        /* Two columns once there is room: on a desktop the feed should use the
           workspace it is given instead of stacking a phone-width column. */
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3 [&>*]:min-w-0">
          {mixed.map((row) =>
            row.kind === 'notice' ? (
              <NoticeCard
                key={`n-${row.announcement.id}`}
                announcement={row.announcement}
                onOpen={onOpenNotices}
              />
            ) : (
              <GistCard
                key={`g-${row.confession.id}`}
                confession={row.confession}
                onOpen={onOpenGist}
              />
            )
          )}
          <p className="py-4 text-center text-[12.5px] font-medium text-ink-muted">
            You&apos;re all caught up. Fresh posts only, no endless scroll.
          </p>
        </div>
      )}
    </div>
  );
};
