import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Compass,
  FileText,
  Flame,
  GraduationCap,
  Megaphone,
  Users,
} from 'lucide-react';
import { AppUser, CalendarEvent } from '../types';
import { MomentsStrip } from './MomentsStrip';
import { UserAvatar } from './UserAvatar';

interface CampusViewProps {
  currentUser: AppUser;
  /** Already-loaded calendar events, used for "up next" and "due soon". */
  calendarEvents?: CalendarEvent[];
  /** Approved users, used for the study-buddies row. */
  approvedUsers?: AppUser[];
  /** Opens the notice board. */
  onOpenNotices: () => void;
  /** Opens academics (timetable, materials, GPA). */
  onOpenAcademics: () => void;
  /** Opens the people directory. */
  onBrowsePeople: () => void;
  /** Derived streak day count. */
  streakDays?: number;
}

const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function weekLine(): string {
  const now = new Date();
  const dayName = WEEKDAY[now.getDay()];
  // Anchor: first Monday of the autumn semester. Counts whole weeks from it.
  const anchor = new Date(2026, 8, 28);
  const diffMs = now.getTime() - anchor.getTime();
  const week = Math.max(1, Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000)) + 1);
  return `${dayName} · Week ${week}`;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => Number(n));
  if (Number.isNaN(h)) return 0;
  return h * 60 + (Number.isNaN(m) ? 0 : m);
}

function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(dateStr + 'T00:00:00');
  return Math.round((d.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
}

export const CampusView: React.FC<CampusViewProps> = ({
  currentUser,
  calendarEvents = [],
  approvedUsers = [],
  onOpenNotices,
  onOpenAcademics,
  onBrowsePeople,
  streakDays = 0,
}) => {
  const [mode, setMode] = useState<'study' | 'life'>('study');

  const todayStr = new Date().toISOString().slice(0, 10);

  const upcoming = useMemo(() => {
    return calendarEvents
      .filter((e) => e.date >= todayStr)
      .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime));
  }, [calendarEvents, todayStr]);

  const upNext = upcoming[0];

  const minutesUntilUpNext = useMemo(() => {
    if (!upNext) return null;
    if (upNext.date !== todayStr) {
      const d = daysUntil(upNext.date);
      return d * 24 * 60;
    }
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    return toMinutes(upNext.startTime) - nowMin;
  }, [upNext, todayStr]);

  const dueSoon = useMemo(() => upcoming.slice(0, 4), [upcoming]);

  const studyBuddies = useMemo(() => {
    const partners = approvedUsers
      .filter((u) => u.uid !== currentUser.uid)
      .filter((u) => (u.studyCourses?.length ?? 0) > 0 || u.studySpot)
      .slice(0, 8);
    // Fall back to any approved peers so the row is never empty.
    if (partners.length === 0) {
      return approvedUsers.filter((u) => u.uid !== currentUser.uid).slice(0, 8);
    }
    return partners;
  }, [approvedUsers, currentUser.uid]);

  const toolkit = [
    { label: 'Notice Board', hint: 'Scoped to you', icon: Megaphone, color: 'bg-brand-subtle text-brand', onClick: onOpenNotices },
    { label: 'Academics', hint: 'Timetable, materials, GPA', icon: BookOpen, color: 'bg-accent-subtle text-accent-deep', onClick: onOpenAcademics },
    { label: 'Repository', hint: 'Past questions', icon: FileText, color: 'bg-info-bg text-info', onClick: onOpenAcademics },
    { label: 'People', hint: 'Directory & DMs', icon: Users, color: 'bg-warn-bg text-warn', onClick: onBrowsePeople },
    { label: 'Calendar', hint: 'Exams & events', icon: CalendarDays, color: 'bg-success-bg text-success', onClick: onOpenAcademics },
    { label: 'GPA', hint: 'Track your grades', icon: GraduationCap, color: 'bg-sunken text-ink-soft', onClick: onOpenAcademics },
  ];

  return (
    <div className="space-y-5 bg-transparent pb-4">
      {/* Header: day/week line, big Campus, streak pill */}
      <div className="min-w-0">
        <p className="text-[12px] font-semibold text-ink-muted">{weekLine()}</p>
        <div className="mt-1 flex items-center justify-between gap-3">
          <h1 className="font-display text-[34px] font-extrabold leading-none tracking-tight text-ink">
            Campus
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#131d17] px-3 py-1.5 text-sm font-bold text-white">
            <Flame className="h-4 w-4 text-[#ff7066]" aria-hidden="true" fill="currentColor" />
            {streakDays}
          </span>
        </div>
      </div>

      {/* Study / Campus life switcher */}
      <div className="inline-flex rounded-full bg-sunken p-1">
        {(['study', 'life'] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setMode(key)}
            aria-pressed={mode === key}
            className={`rounded-full px-4 py-1.5 text-[13px] font-bold transition-colors cursor-pointer ${
              mode === key ? 'bg-surface text-ink shadow-resting' : 'text-ink-muted'
            }`}
          >
            {key === 'study' ? 'Study' : 'Campus life'}
          </button>
        ))}
      </div>

      {mode === 'study' ? (
        <>
          {/* Up next card */}
          {upNext && (
            <div className="rounded-3xl bg-gradient-to-br from-[#06603a] to-[#087a48] p-4 text-white shadow-resting">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-white/70">
                  Up next
                </p>
                {minutesUntilUpNext !== null && (
                  <span className="rounded-full bg-accent px-2.5 py-1 text-[11.5px] font-extrabold text-on-accent">
                    {minutesUntilUpNext <= 0
                      ? 'Now'
                      : minutesUntilUpNext < 60
                        ? `in ${minutesUntilUpNext} min`
                        : minutesUntilUpNext < 24 * 60
                          ? `in ${Math.round(minutesUntilUpNext / 60)} h`
                          : `in ${Math.round(minutesUntilUpNext / (24 * 60))} d`}
                  </span>
                )}
              </div>
              <p className="mt-2 font-display text-[20px] font-extrabold leading-tight">
                {upNext.title}
              </p>
              <p className="mt-1 text-[13px] font-medium text-white/80">
                {upNext.courseCode ? `${upNext.courseCode} · ` : ''}
                {upNext.venue || 'Campus'}
                {upNext.startTime ? ` · ${upNext.startTime}` : ''}
              </p>
            </div>
          )}

          {/* Your toolkit */}
          <section>
            <h2 className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-ink-muted">
              Your toolkit
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {toolkit.map((tile) => {
                const Icon = tile.icon;
                return (
                  <button
                    key={tile.label}
                    type="button"
                    onClick={tile.onClick}
                    className="flex flex-col items-start gap-2 rounded-2xl border border-line bg-surface p-3 text-left cursor-pointer transition-transform active:scale-[0.98]"
                  >
                    <span className={`grid h-9 w-9 place-items-center rounded-xl ${tile.color}`}>
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-bold leading-tight text-ink">{tile.label}</span>
                      <span className="block text-[10.5px] leading-snug text-ink-muted">{tile.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Study buddies */}
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-ink-muted">
                Study buddies
              </h2>
              <button
                type="button"
                onClick={onBrowsePeople}
                className="text-[12px] font-bold text-brand cursor-pointer"
              >
                Find more
              </button>
            </div>
            {studyBuddies.length === 0 ? (
              <p className="rounded-2xl border border-line bg-surface p-4 text-center text-[12.5px] text-ink-muted">
                No study partners yet. Add your courses in Me to find matches.
              </p>
            ) : (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {studyBuddies.map((buddy) => (
                  <button
                    key={buddy.uid}
                    type="button"
                    onClick={onBrowsePeople}
                    className="flex shrink-0 flex-col items-center gap-1.5 cursor-pointer"
                  >
                    <UserAvatar
                      name={buddy.fullName}
                      photoURL={buddy.photoURL}
                      avatarId={buddy.avatarId}
                      size="md"
                      roundedClass="rounded-full"
                    />
                    <span className="max-w-[64px] truncate text-[11px] font-semibold text-ink">
                      {buddy.fullName.split(' ')[0]}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Due soon */}
          {dueSoon.length > 0 && (
            <section>
              <h2 className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-ink-muted">
                Due soon
              </h2>
              <div className="space-y-2">
                {dueSoon.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-subtle text-accent-deep">
                      <CalendarDays className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-bold text-ink">{ev.title}</p>
                      <p className="truncate text-[11.5px] text-ink-muted">
                        {ev.courseCode ? `${ev.courseCode} · ` : ''}
                        {ev.date}
                        {ev.startTime ? ` · ${ev.startTime}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] font-bold text-ink-muted">
                      {daysUntil(ev.date) === 0
                        ? 'Today'
                        : daysUntil(ev.date) === 1
                          ? 'Tomorrow'
                          : `${daysUntil(ev.date)}d`}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      ) : (
        <>
          <MomentsStrip currentUserId={currentUser.uid} />
          <button
            type="button"
            onClick={onBrowsePeople}
            className="flex w-full items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3 text-left cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Users className="h-4 w-4 text-brand" aria-hidden="true" />
              <span className="text-[13.5px] font-bold text-ink">People directory</span>
            </span>
            <Compass className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onOpenNotices}
            className="flex w-full items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3 text-left cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-brand" aria-hidden="true" />
              <span className="text-[13.5px] font-bold text-ink">Notice board</span>
            </span>
            <Compass className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
};
