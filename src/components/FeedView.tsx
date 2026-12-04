import React, { useMemo, useState } from 'react';
import { ArrowUpRight, BadgeCheck, ChevronRight, Flame, MessageCircle, Share2, UserRound } from 'lucide-react';
import {
  Announcement,
  AppUser,
  CalendarEvent,
  CampusConfession,
  formatShortTime,
} from '../types';
import { MomentsStrip } from './MomentsStrip';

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
    /* Full-bleed row with a hairline, the way the prototype's feed reads: no box
       inside a box, just the page and a divider. */
    <article className="border-b border-line bg-surface px-4 pt-4 pb-3">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-md bg-brand-subtle px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.07em] text-brand">
          <BadgeCheck className="h-3 w-3" aria-hidden="true" />
          Notice
        </span>
        <span className="truncate text-[12px] font-semibold text-ink-muted">
          {scopeLabel(announcement)}
        </span>
        {announcement.createdAt && (
          <span className="ml-auto shrink-0 text-[11.5px] font-medium text-ink-muted">
            {formatShortTime(announcement.createdAt)}
          </span>
        )}
      </div>

      <h2 className="mt-2.5 font-display text-[17px] font-bold leading-snug tracking-tight text-ink">
        {announcement.title}
      </h2>
      {announcement.body && (
        <p className="mt-1.5 line-clamp-3 text-[15px] leading-[1.45] text-ink-body">
          {announcement.body}
        </p>
      )}

      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="truncate text-[12px] font-semibold text-ink-muted">
          {announcement.authorName}
        </span>
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex shrink-0 items-center gap-1 text-[13px] font-bold text-brand cursor-pointer"
        >
          Read notice
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </button>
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
    <article className="border-b border-line bg-surface px-4 pt-4 pb-3">
        {/* Author line: named posts show a face, anonymous ones state the rule. */}
        <div className="flex items-center gap-2.5">
          {named ? (
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-subtle text-[12px] font-bold text-brand">
              {authorName
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w.charAt(0))
                .join('')
                .toUpperCase()}
            </span>
          ) : (
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sunken text-ink-muted">
              <UserRound className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[15px] font-bold text-ink">
              {named ? authorName : 'Anonymous'}
            </p>
            <p className="truncate text-[11.5px] font-medium text-ink-muted">
              {named ? 'Posted with their name' : 'Name hidden from everyone'}
            </p>
          </div>
          {confession.createdAt && (
            <span className="shrink-0 text-[11.5px] font-medium text-ink-muted">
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
          <p className="text-[11px] font-medium leading-snug text-ink-muted">
            Posted anonymously — no name is shown on this post.
          </p>
        )}

      {/* Tactile action bar. Every control routes to the Gist screen that owns the real flow. */}
      <div className="gx-action-bar">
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
    <div className="bg-transparent pb-4">
      {/* One slim official strip — the only place notices leak into Home. */}
      <button
        type="button"
        onClick={onOpenNotices}
        className="mx-4 mb-3 flex items-center gap-2.5 rounded-2xl bg-brand-subtle px-3.5 py-2.5 text-left cursor-pointer"
      >
        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">
          {currentUser.department || 'Campus'}
          {classNotices.length > 0
            ? ` · ${classNotices.length} notice${classNotices.length === 1 ? '' : 's'} for your class`
            : ' · scoped to you'}
        </span>
        <span className="flex shrink-0 items-center text-[12px] font-bold text-brand">
          Notices
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </button>

      <MomentsStrip currentUserId={currentUser.uid} />

      {/* Underline segments: the prototype's Home tabs, not a pill switcher. */}
      <div className="sticky top-14 z-10 flex border-b border-line bg-canvas px-2">
        {(
          [
            { key: 'campus', label: 'For you' },
            { key: 'class', label: 'My class' },
            { key: 'official', label: 'Notices' },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setSegment(item.key)}
            aria-current={segment === item.key ? 'true' : undefined}
            className="relative flex-1 py-3 text-[14px] font-bold cursor-pointer"
          >
            <span className={segment === item.key ? 'text-ink' : 'text-ink-muted'}>
              {item.label}
            </span>
            {segment === item.key && (
              <span className="absolute inset-x-6 bottom-0 h-[3px] rounded-full bg-brand" />
            )}
          </button>
        ))}
        <button
          type="button"
          onClick={onOpenGist}
          className="relative flex-1 py-3 text-[14px] font-bold cursor-pointer"
        >
          <span className="text-ink-muted">Gist</span>
        </button>
      </div>

      <button
        type="button"
        onClick={onComposeGist}
        className="flex w-full items-center gap-3 border-b border-line bg-surface px-4 py-3 text-left cursor-pointer"
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-subtle text-[12px] font-bold text-brand">
          {currentUser.fullName
            .split(/\s+/)
            .slice(0, 2)
            .map((w) => w.charAt(0))
            .join('')
            .toUpperCase()}
        </span>
        <span className="flex-1 rounded-full bg-sunken px-4 py-2.5 text-left text-[14px] text-ink-muted">
          What&apos;s happening on campus?
        </span>
      </button>

      {mixed.length === 0 ? (
        <div className="px-8 py-16 text-center">
          <div className="text-5xl">🪑</div>
          <div className="mt-3 font-display text-lg font-bold text-ink">Quiet in the back row</div>
          <p className="mt-1 text-sm text-ink-muted">{emptyCopy}</p>
          <button
            type="button"
            onClick={onComposeGist}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-brand px-5 text-[13px] font-bold text-on-brand cursor-pointer"
          >
            Open Gist
          </button>
        </div>
      ) : (
        /* Full-bleed rows on a phone; columns only once there is room. */
        <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-3 md:px-3 2xl:grid-cols-3 [&>*]:min-w-0">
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
          <p className="col-span-full px-4 py-8 text-center text-xs font-medium text-ink-muted">
            You&apos;re all caught up 🎉
          </p>
        </div>
      )}
    </div>
  );
};
