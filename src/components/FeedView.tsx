import React, { useMemo, useState } from 'react';
import { ArrowUpRight, BadgeCheck, Flame, Megaphone } from 'lucide-react';
import { Announcement, AppUser, CampusConfession, formatShortTime } from '../types';
import { GlassSegmented } from './ui/Glass';
import { MomentsStrip } from './MomentsStrip';

type Segment = 'campus' | 'class' | 'official';

interface FeedViewProps {
  currentUser: AppUser;
  announcements: Announcement[];
  confessions: CampusConfession[];
  onOpenNotices: () => void;
  onOpenGist: () => void;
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
    <article className="overflow-hidden rounded-xl border border-line border-l-[3px] border-l-brand bg-surface shadow-resting">
      <div className="space-y-2 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-subtle px-2.5 py-1 text-[12px] font-bold text-brand">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Official
          </span>
          <span className="rounded-full border border-line px-2 py-0.5 text-[12px] font-semibold text-ink-muted">
            {scopeLabel(announcement)}
          </span>
          {announcement.createdAt && (
            <span className="ml-auto text-[12px] tabular-nums text-ink-muted">
              {formatShortTime(announcement.createdAt)}
            </span>
          )}
        </div>

        <h2 className="font-display text-[16px] font-bold leading-snug text-ink">
          {announcement.title}
        </h2>
        {announcement.body && (
          <p className="line-clamp-3 text-[14px] leading-relaxed text-ink-body">
            {announcement.body}
          </p>
        )}

        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="min-w-0 truncate text-[12.5px] font-semibold text-ink-muted">
            {announcement.authorName}
          </span>
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg px-2 text-[13px] font-bold text-brand hover:bg-brand-subtle"
          >
            Open notice board
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

function GistCard({
  confession,
  onOpen,
}: {
  confession: CampusConfession;
  onOpen: () => void;
}) {
  return (
    <article className="rounded-xl border border-line bg-surface p-4 shadow-resting">
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-sunken px-2.5 py-1 text-[12px] font-bold capitalize text-ink-soft">
          {confession.category.replace(/[-_]/g, ' ')}
        </span>
        <span className="rounded-full border border-line px-2 py-0.5 text-[12px] font-semibold text-ink-muted">
          Gist
        </span>
        {confession.createdAt && (
          <span className="ml-auto text-[12px] tabular-nums text-ink-muted">
            {formatShortTime(confession.createdAt)}
          </span>
        )}
      </div>

      <p className="mt-2 line-clamp-4 text-[14.5px] leading-relaxed text-ink">
        {confession.text}
      </p>

      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink-muted">
          <Flame className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          {confession.upvoteCount}
        </span>
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2 text-[13px] font-bold text-brand hover:bg-brand-subtle"
        >
          Open Gist
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

/**
 * Feed is the "Belong" surface: one scoped stream built from the two things the
 * app already publishes — official notices and the campus Gist. Nothing here is
 * sample data, and nothing needed a new table, so the tab is real on day one.
 *
 * The three segments are the blueprint's Campus · My Class · Official. "My
 * class" is a scope test on the notice's own target fields, not a guess.
 */
export const FeedView: React.FC<FeedViewProps> = ({
  currentUser,
  announcements,
  confessions,
  onOpenNotices,
  onOpenGist,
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
      ? 'No official notices yet. When a lecturer or rep posts one, it lands here first.'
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
            { key: 'official', label: 'Official' },
          ]}
          value={segment}
          onChange={(next) => setSegment(next as Segment)}
        />
      </div>

      <MomentsStrip currentUserId={currentUser.uid} />

      {mixed.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface p-6 text-center">
          <span className="mx-auto mb-2 grid h-12 w-12 place-items-center rounded-xl bg-brand-subtle text-brand">
            <Megaphone className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="text-[14px] font-semibold text-ink">{emptyCopy}</p>
          <button
            type="button"
            onClick={onOpenGist}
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
