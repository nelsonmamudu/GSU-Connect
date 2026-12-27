import React from 'react';
import {
  DsCheck,
  DsChevronRight as ChevronRight,
  DsRadio as Radio,
} from '../system/icons';
import {
  ANNOUNCEMENT_AUDIENCE_LABELS,
  formatShortTime,
  toMillis,
  type Announcement,
  type ChatThread,
} from '../../types';
import { haptic } from '../../lib/haptics';

/**
 * Home → Campus: what offices and classes post, in one calm stream.
 *
 * This is NOT the Campus tab. That one is the toolbox — timetable, library,
 * notices board, GPA, check-in. This one is a reading surface: verified notices
 * from the registry, faculty, department and level, plus the live class updates
 * that sit on a class group. The design draws it as content, so it is a card
 * family here, never a menu of tools.
 *
 * Strictly read-only for now: a notice opens the notice, a class update opens the
 * class chat. Publishing lives on the Campus tab where the composer belongs.
 */
interface HomeCampusStreamProps {
  announcements: Announcement[];
  /** Class groups with a live radar status; the newest update leads the stream. */
  classUpdates?: ChatThread[];
  loading?: boolean;
  onOpenNotice: (noticeId: string | null) => void;
  onOpenChat: (chatId: string) => void;
  onOpenNoticeBoard: () => void;
}

const OFFICIAL_ROLES = new Set(['lecturer', 'dept_admin', 'faculty_admin', 'founder']);
const isOfficial = (notice: Announcement) => OFFICIAL_ROLES.has(notice.authorRole);

const HomeCampusStream: React.FC<HomeCampusStreamProps> = ({
  announcements,
  classUpdates = [],
  loading = false,
  onOpenNotice,
  onOpenChat,
  onOpenNoticeBoard,
}) => {
  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading campus posts">
        {[0, 1, 2].map((i) => (
          <div key={i} className="gx-skel h-[118px] rounded-[22px]" />
        ))}
      </div>
    );
  }

  const updates = classUpdates.filter((chat) => chat.radarStatus);
  /* The board carries one class row whether or not the radar is live: the
     design's row is the class group's latest message. */
  const classRow = updates[0] ?? classUpdates[0] ?? null;
  const official = announcements.filter(isOfficial);
  const top = official[0] ?? announcements[0] ?? null;
  /* The board the design draws: one pinned notice, then what is due — the live
     class update, and the notice that expires soonest. */
  /* `expiresAt` is an AppTimestamp, not a date string: reading it through
     Date/String() yields Invalid Date and the card printed "Closes in NaN days".
     toMillis() is the one conversion the app uses for these columns. */
  const dueAt = (notice: Announcement | null | undefined) =>
    notice?.expiresAt ? toMillis(notice.expiresAt, Number.NaN) : Number.NaN;
  const soonest = announcements
    .filter((notice) => notice.id !== top?.id && notice.expiresAt)
    .sort((a, b) => {
      const am = dueAt(a);
      const bm = dueAt(b);
      return (Number.isFinite(am) ? am : Infinity) - (Number.isFinite(bm) ? bm : Infinity);
    })[0];

  if (!announcements.length && !updates.length) {
    return (
      <div className="gx-float rounded-[22px] bg-surface p-5 text-center">
        <p className="text-[15px] font-semibold text-ink">Nothing on the board yet</p>
        <p className="mt-1 text-[13px] leading-snug text-ink-2">
          Registry, faculty and class notices land here the moment they are approved.
        </p>
      </div>
    );
  }

  const dueMs = dueAt(soonest);
  const daysLeft = Number.isFinite(dueMs)
    ? Math.max(0, Math.ceil((dueMs - Date.now()) / 86400000))
    : null;

  return (
    <div className="space-y-2.5">
      {top ? (
        <article
          aria-label="Pinned official notice"
          className="rounded-[22px] p-4"
          style={{ background: 'var(--gold-soft)', boxShadow: 'inset 0 0 0 0.5px color-mix(in srgb, var(--gold) 45%, transparent)' }}
        >
          <div className="flex items-center gap-2">
            <span
              className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-white"
              style={{ background: 'var(--gold)' }}
              aria-hidden="true"
            >
              <DsCheck className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0 flex-1 truncate text-[12.5px] font-bold text-ink">{top.authorName}</span>
            {isOfficial(top) ? (
              <span
                className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em]"
                style={{ background: 'var(--gold)', color: '#3a2600' }}
              >
                Important
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-[12px] text-ink-2">
            {isOfficial(top) ? 'Official notice' : 'Notice'} ·{' '}
            {top.createdAt ? formatShortTime(top.createdAt) : 'Today'}
          </p>
          <button
            type="button"
            onClick={() => {
              haptic('light');
              onOpenNotice(top.id);
            }}
            className="mt-1.5 block w-full text-left"
          >
            <p className="text-[18px] font-semibold leading-snug text-ink">{top.title}</p>
            {top.body ? <p className="mt-1 line-clamp-2 text-[14px] leading-[19px] text-ink-2">{top.body}</p> : null}
          </button>
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="truncate text-[12px] font-semibold" style={{ color: 'var(--gold-ink)' }}>
              {top.audienceValue || top.scope || 'School-wide'}
            </span>
            <button
              type="button"
              onClick={() => {
                haptic('light');
                onOpenNotice(top.id);
              }}
              className="hit-44 shrink-0 text-[14px] font-semibold text-brand"
            >
              Read notice
            </button>
          </div>
        </article>
      ) : null}

      {classRow ? (
        <button
          key={classRow.id}
          type="button"
          onClick={() => {
            haptic('light');
            onOpenChat(classRow.id);
          }}
          className="gx-press flex w-full items-center gap-3 rounded-[18px] p-3.5 text-left"
          style={{ background: 'var(--sunken)' }}
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface text-brand-ink">
            <Radio className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold text-ink">
              {classRow.radarCourseCode ? `${classRow.radarCourseCode} · Class group` : classRow.name}
            </span>
            <span className="mt-0.5 block truncate text-[13px] text-ink-2">
              {classRow.radarStatus
                ? [classRow.radarUpdatedByName, classRow.radarStatus].filter(Boolean).join(': ') +
                  (classRow.radarVenue ? ` · ${classRow.radarVenue}` : '')
                : [classRow.lastMessageSender, classRow.lastMessageText].filter(Boolean).join(': ')}
            </span>
          </span>
          <ChevronRight className="h-[18px] w-[18px] shrink-0 text-ink-3" aria-hidden="true" />
        </button>
      ) : null}

      {soonest ? (
        <button
          type="button"
          onClick={() => {
            haptic('light');
            onOpenNotice(soonest.id);
          }}
          className="gx-press flex w-full items-center gap-3 rounded-[18px] p-3.5 text-left"
          style={{ background: 'var(--sunken)' }}
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface" style={{ color: 'var(--gold-ink)' }}>
            <DsCheck className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold text-ink">Deadline · {soonest.title}</span>
            <span className="mt-0.5 block truncate text-[13px] text-ink-2">
              {/* No readable expiry, no number: the row states that it closes
                  soon rather than inventing a count of days. */}
              {daysLeft === null
                ? 'Closes soon'
                : daysLeft === 0
                  ? 'Closes today'
                  : `Closes in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`}
            </span>
          </span>
          <ChevronRight className="h-[18px] w-[18px] shrink-0 text-ink-3" aria-hidden="true" />
        </button>
      ) : null}

      <button
        type="button"
        onClick={() => {
          haptic('light');
          onOpenNoticeBoard();
        }}
        className="gx-press flex min-h-[44px] w-full items-center justify-center gap-1 text-[14px] font-semibold text-brand"
      >
        All notices
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};

export default HomeCampusStream;
