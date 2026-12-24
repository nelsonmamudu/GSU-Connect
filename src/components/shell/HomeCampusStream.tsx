import React from 'react';
import {
  DsCheck,
  DsChevronRight as ChevronRight,
  DsRadio as Radio,
} from '../system/icons';
import {
  ANNOUNCEMENT_AUDIENCE_LABELS,
  formatShortTime,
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
          <div key={i} className="gx-skeleton h-[118px] rounded-[22px]" />
        ))}
      </div>
    );
  }

  const updates = classUpdates.filter((chat) => chat.radarStatus);

  if (!announcements.length && !updates.length) {
    return (
      <div className="gx-float rounded-[22px] bg-surface p-6 text-center">
        <p className="text-[15px] font-semibold text-ink">Nothing from your offices or classes yet</p>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
          Notices from the registry, your faculty, your department and your level land here, beside
          what your lecturers and class reps post.
        </p>
        <button
          type="button"
          onClick={() => {
            haptic('light');
            onOpenNoticeBoard();
          }}
          className="gx-press mt-3 inline-flex min-h-[44px] items-center gap-1 rounded-full bg-brand-soft px-4 text-[14px] font-semibold text-brand-ink"
        >
          Open the notice board
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {updates.slice(0, 2).map((chat) => (
        <button
          key={chat.id}
          type="button"
          onClick={() => {
            haptic('light');
            onOpenChat(chat.id);
          }}
          className="gx-press gx-float flex w-full items-center gap-3 rounded-[22px] bg-surface p-3.5 text-left"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-ink">
            <Radio className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-3">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-fill" aria-hidden="true" />
              Class update
            </span>
            <span className="mt-0.5 block truncate text-[15px] font-semibold text-ink">
              {chat.radarCourseCode ? `${chat.radarCourseCode} · ` : ''}
              {chat.name}
            </span>
            <span className="mt-0.5 block truncate text-[13px] text-ink-2">
              {[chat.radarStatus, chat.radarVenue, chat.radarNote].filter(Boolean).join(' · ')}
            </span>
          </span>
          <ChevronRight className="h-[18px] w-[18px] shrink-0 text-ink-3" aria-hidden="true" />
        </button>
      ))}

      {announcements.slice(0, 12).map((notice) => {
        const official = isOfficial(notice);
        const audience = notice.audienceKind
          ? ANNOUNCEMENT_AUDIENCE_LABELS[notice.audienceKind]
          : notice.scope || 'Campus';
        return (
          <article key={notice.id} className="gx-float rounded-[22px] bg-surface p-4">
            <div className="flex items-center gap-2">
              <span
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                  official ? 'bg-[var(--gold-soft)] text-[var(--gold-ink)]' : 'bg-brand-soft text-brand-ink'
                }`}
                aria-hidden="true"
              >
                {official ? <DsCheck className="h-3.5 w-3.5" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
              </span>
              <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-ink">
                {notice.authorName}
              </span>
              <span className="shrink-0 text-[12px] text-ink-3">
                {notice.createdAt ? formatShortTime(notice.createdAt) : ''}
              </span>
            </div>
            <p className="mt-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-3">
              {official ? 'Official notice' : 'Notice'} · {audience}
            </p>
            <button
              type="button"
              onClick={() => {
                haptic('light');
                onOpenNotice(notice.id);
              }}
              className={`gx-press mt-1 block w-full text-left ${focusRing}`}
            >
              <p className="text-[16px] font-semibold leading-snug text-ink">{notice.title}</p>
              {notice.body && (
                <p className="mt-1 line-clamp-3 text-[14px] leading-relaxed text-ink-2">{notice.body}</p>
              )}
            </button>
          </article>
        );
      })}

      <button
        type="button"
        onClick={() => {
          haptic('light');
          onOpenNoticeBoard();
        }}
        className="gx-press flex min-h-[44px] w-full items-center justify-center gap-1 rounded-[18px] text-[14px] font-semibold text-brand"
      >
        All notices
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};

const focusRing = 'rounded-[16px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

export default HomeCampusStream;
