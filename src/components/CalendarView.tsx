import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  GraduationCap,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  createCalendarEvent,
  deleteCalendarEvent,
  updateCalendarEvent,
} from '../services/supabaseService';
import {
  addPersonalScheduleEntry,
  deletePersonalScheduleEntry,
} from '../services/campusPhase4';
import { downloadCalendarEventIcs } from '../utils/fileHelpers';
import {
  CALENDAR_LEVELS,
  type AppUser,
  type CalendarEvent,
  type CalendarEventType,
  type CalendarLevel,
  type ChatThread,
  type DepartmentItem,
  formatCompactLevelLabel,
  isAdminUser,
} from '../types';
import { usePermissions } from '../config/permissions';
import { GlassSegmented, GlassSheet } from './ui/Glass';
import './timetable.css';
import { SheetPicker } from './ui/SheetPicker';
import { StateBlock } from './ui/StateBlock';
import { Button } from './ui/Button';
import { haptic } from '../lib/haptics';
import { formatTime12, localDateKey, sortEventsChronologically, toMinutes } from '../lib/campusSchedule';

export interface CalendarViewProps {
  mode?: 'timetable' | 'calendar';
  currentUser: AppUser;
  events: CalendarEvent[];
  error?: string | null;
  onRetry?: () => void;
  departments: DepartmentItem[];
  chats?: ChatThread[];
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  /** Incremented by the header `+` / Create → Timetable to open Add to schedule. */
  composeNonce?: number;
  onOpenChat?: (chatId: string) => void;
  onOpenFocusRoom?: () => void;
  onToggleRsvp?: (eventId: string) => Promise<boolean>;
}

type PersonalKind = 'class' | 'event' | 'due' | 'exam';

const KIND_BAR: Record<CalendarEventType, string> = {
  campus_event: 'var(--tint-2)',
  seminar: 'var(--brand-deep)',
  deadline: 'var(--gold)',
  exam: 'var(--red)',
};

const LEGEND: Array<{ key: PersonalKind; label: string; color: string }> = [
  // Sentence case, and 'Deadline' not the raw key: the row read
  // 'class · event · Deadline · exam', mixing two registers in one line.
  { key: 'class', label: 'Class', color: 'var(--tint-2)' },
  { key: 'event', label: 'Event', color: 'var(--brand-deep)' },
  { key: 'due', label: 'Deadline', color: 'var(--gold)' },
  { key: 'exam', label: 'Exam', color: 'var(--red)' },
];

const WEEKDAYS = [
  { key: '1', day: 1, label: 'Mon', fullName: 'Monday', letter: 'M' },
  { key: '2', day: 2, label: 'Tue', fullName: 'Tuesday', letter: 'T' },
  { key: '3', day: 3, label: 'Wed', fullName: 'Wednesday', letter: 'W' },
  { key: '4', day: 4, label: 'Thu', fullName: 'Thursday', letter: 'T' },
  { key: '5', day: 5, label: 'Fri', fullName: 'Friday', letter: 'F' },
  { key: '6', day: 6, label: 'Sat', fullName: 'Saturday', letter: 'S' },
  { key: '7', day: 7, label: 'Sun', fullName: 'Sunday', letter: 'S' },
];

/** Next occurrence of a weekday (1=Mon … 7=Sun) from today. */
function dateForWeekday(targetDay: number): string {
  const d = new Date();
  const delta = (targetDay - weekdayOf(localDateKey(d)) + 7) % 7;
  d.setDate(d.getDate() + delta);
  return localDateKey(d);
}

function dateForCurrentWeek(targetDay: number, todayKey: string): string {
  const [year, month, date] = todayKey.split('-').map(Number);
  const result = new Date(year, month - 1, date);
  result.setDate(result.getDate() + targetDay - weekdayOf(todayKey));
  return localDateKey(result);
}

function toEventType(kind: PersonalKind): CalendarEventType {
  switch (kind) {
    case 'event':
      return 'seminar';
    case 'due':
      return 'deadline';
    case 'exam':
      return 'exam';
    default:
      return 'campus_event';
  }
}

function weekdayOf(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  const js = new Date(y, m - 1, d).getDay();
  return js === 0 ? 7 : js; // Mon = 1 .. Sun = 7
}

function diffDays(a: string, b: string): number {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
}

function monthGridCells(year: number, month: number): Array<string | null> {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // Mon-first blanks
  const cells: Array<string | null> = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(
      `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
    );
  }
  return cells;
}

function shortTime(hhmm?: string | null): string {
  return formatTime12(hhmm).replace(':00', '').replace(' ', '');
}

function entryTitle(ev: Pick<CalendarEvent, 'courseCode' | 'title'>): string {
  const code = ev.courseCode?.trim() ?? '';
  const title = ev.title?.trim() ?? '';
  if (!code) return title;
  if (!title) return code;
  return title.toUpperCase().startsWith(code.toUpperCase()) ? title : `${code} · ${title}`;
}

function readReminders(uid: string): Set<string> {
  try {
    const raw = JSON.parse(window.localStorage.getItem(`gsu_class_reminders:${uid}`) || '[]');
    return new Set(Array.isArray(raw) ? raw.map(String) : []);
  } catch {
    return new Set();
  }
}

/**
 * Timetable (Mon–Sun timeline) and month Calendar share one
 * Add-to-schedule sheet: personal blocks go to `personal_schedule_entries`
 * (20261245); timetable editors can also publish scoped department events.
 */
const CalendarViewBody: React.FC<CalendarViewProps> = ({
  mode = 'calendar',
  currentUser,
  events: incomingEvents,
  error = null,
  onRetry,
  departments,
  chats = [],
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  composeNonce = 0,
  onOpenChat,
  onOpenFocusRoom,
  onToggleRsvp,
}) => {
  const live = useRef(true);
  const saveLock = useRef(false);
  const deleteLock = useRef(false);
  const rsvpLock = useRef(false);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const [removedIds, setRemovedIds] = useState<Set<string>>(() => new Set());
  const events = useMemo(() => incomingEvents.filter(event => !removedIds.has(event.id)), [incomingEvents, removedIds]);
  const canManage = usePermissions(currentUser).canEditTimetable;
  const isAdmin = isAdminUser(currentUser);
  const todayKey = localDateKey();
  const todayWeekday = weekdayOf(todayKey);

  const [viewYear, setViewYear] = useState(() => Number(todayKey.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(todayKey.slice(5, 7)) - 1);
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [day, setDay] = useState<number>(todayWeekday);
  const [rsvpBusyId, setRsvpBusyId] = useState<string | null>(null);
  const [reminders, setReminders] = useState<Set<string>>(() => readReminders(currentUser.uid));
  const [note, setNote] = useState<string | null>(null);

  // Entry actions
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  // Add-to-schedule sheet
  const [modalOpen, setModalOpen] = useState(false);
  const [scope, setScope] = useState<'personal' | 'department'>('personal');
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [kind, setKind] = useState<PersonalKind>('class');
  const [title, setTitle] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [date, setDate] = useState(todayKey);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [venue, setVenue] = useState('');
  const [department, setDepartment] = useState(currentUser.department || 'All GSU');
  const [level, setLevel] = useState<CalendarLevel>(
    currentUser.level === 'Staff' ? 'All' : (currentUser.level as CalendarLevel),
  );
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), 2600);
    return () => window.clearTimeout(t);
  }, [note]);

  const openCreateModal = (presetDate = selectedDate, defaultScope?: 'personal' | 'department') => {
    if (saveLock.current) return;
    setEditingEvent(null);
    setScope(defaultScope ?? 'personal');
    setKind(mode === 'timetable' ? 'class' : 'event');
    setTitle('');
    setCourseCode('');
    setDate(presetDate || todayKey);
    setStartTime('09:00');
    setEndTime('10:00');
    setVenue('');
    setDepartment(currentUser.department || 'All GSU');
    setLevel(currentUser.level === 'Staff' ? 'All' : (currentUser.level as CalendarLevel));
    setDescription('');
    setFormError(null);
    setModalOpen(true);
  };

  const lastComposeNonceRef = useRef(0);
  useEffect(() => {
    if (!composeNonce || composeNonce === lastComposeNonceRef.current) return;
    lastComposeNonceRef.current = composeNonce;
    openCreateModal(
      mode === 'timetable' ? dateForWeekday(day) : selectedDate,
      canManage ? 'department' : 'personal',
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [composeNonce]);

  const openEditModal = (ev: CalendarEvent) => {
    if (saving || !canManage || (!isAdmin && ev.authorId !== currentUser.uid) || ev.personal || ev.id.startsWith('personal:')) return;
    setEditingEvent(ev);
    setScope('department');
    setKind(
      ev.eventType === 'exam'
        ? 'exam'
        : ev.eventType === 'deadline'
          ? 'due'
          : ev.eventType === 'seminar'
            ? 'event'
            : 'class',
    );
    setTitle(ev.title);
    setCourseCode(ev.courseCode);
    setDate(ev.date);
    setStartTime(ev.startTime);
    setEndTime(ev.endTime);
    setVenue(ev.venue);
    setDepartment(ev.department);
    setLevel(ev.level);
    setDescription(ev.description);
    setFormError(null);
    setModalOpen(true);
  };

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of sortEventsChronologically(events)) {
      const list = map.get(ev.date);
      if (list) list.push(ev);
      else map.set(ev.date, [ev]);
    }
    return map;
  }, [events]);

  const cells = useMemo(() => monthGridCells(viewYear, viewMonth), [viewYear, viewMonth]);
  const selectedEvents = eventsByDate.get(selectedDate) ?? [];
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  // Weekly Timetable: classes on the selected weekday within ±5 weeks, deduped
  // so a recurring lecture appears on its weekday across the semester.
  const dayClasses = useMemo(() => {
    const seen = new Set<string>();
    const out: CalendarEvent[] = [];
    const sorted = [...events].sort((a, b) => {
      const da = Math.abs(diffDays(todayKey, a.date));
      const db = Math.abs(diffDays(todayKey, b.date));
      return da - db || a.startTime.localeCompare(b.startTime);
    });
    for (const ev of sorted) {
      if (weekdayOf(ev.date) !== day) continue;
      if (ev.eventType !== 'campus_event' && !ev.personal) continue;
      if (Math.abs(diffDays(todayKey, ev.date)) > 35) continue;
      const sig = `${ev.courseCode}|${ev.title}|${ev.startTime}`;
      if (seen.has(sig)) continue;
      seen.add(sig);
      out.push(ev);
    }
    return out.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [events, day, todayKey]);

  const weekdaysWithClasses = useMemo(() => {
    const result = new Set<number>();
    for (const ev of events) {
      if (ev.eventType !== 'campus_event' && !ev.personal) continue;
      if (Math.abs(diffDays(todayKey, ev.date)) > 35) continue;
      result.add(weekdayOf(ev.date));
    }
    return result;
  }, [events, todayKey]);

  const upcomingAssessments = useMemo(
    () =>
      sortEventsChronologically(
        events.filter(
          (e) => e.date >= todayKey && (e.eventType === 'exam' || e.eventType === 'deadline'),
        ),
      ).slice(0, 3),
    [events, todayKey],
  );

  const classChat = useMemo(
    () =>
      chats.find((c) => c.type === 'department' && c.department === currentUser.department && (!c.level || c.level === currentUser.level)) ??
      null,
    [chats, currentUser.department, currentUser.level],
  );

  const shiftMonth = (delta: number) => {
    haptic('selection');
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handleRsvp = async (ev: CalendarEvent) => {
    if (!onToggleRsvp || rsvpLock.current || ev.personal) return;
    rsvpLock.current = true;
    haptic('light');
    setBannerError(null);
    setRsvpBusyId(ev.id);
    try {
      const going = await onToggleRsvp(ev.id);
      if (!live.current) return;
      setNote(going ? 'RSVP confirmed · added to Calendar' : 'RSVP cancelled');
    } catch {
      if (live.current) setBannerError('Could not update RSVP. Try again.');
    } finally {
      rsvpLock.current = false;
      if (live.current) setRsvpBusyId(null);
    }
  };

  const toggleReminder = (ev: CalendarEvent) => {
    haptic('light');
    const key = `${ev.courseCode || ev.title}|${ev.startTime}`;
    const next = new Set(reminders);
    const on = !next.has(key);
    if (on) next.add(key); else next.delete(key);
    try {
      window.localStorage.setItem(`gsu_class_reminders:${currentUser.uid}`, JSON.stringify([...next]));
      setReminders(next);
      setNote(on ? 'Marked on this device. No notification is scheduled; export to your device calendar to add a reminder.' : 'Class mark removed');
    } catch {
      setBannerError('Could not save this class mark on this device. Check browser storage and try again.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saveLock.current) return;
    setFormError(null);
    if (scope === 'department' && !canManage) {
      setFormError('Your role cannot publish department entries. Choose a personal entry or reopen the form.');
      return;
    }
    if (editingEvent && !isAdmin && editingEvent.authorId !== currentUser.uid) {
      setFormError('You can only edit department entries you published.');
      return;
    }
    if (title.trim().length < 2) {
      setFormError('Give this entry a title (at least 2 characters).');
      return;
    }
    if (endTime && endTime <= startTime) {
      setFormError('End time must be after start time.');
      return;
    }
    if (scope === 'department' && venue.trim().length < 1) {
      setFormError('Please provide a venue or hall for department posts.');
      return;
    }
    saveLock.current = true;
    setSaving(true);
    try {
      if (scope === 'personal' && !editingEvent) {
        await addPersonalScheduleEntry({
          title: title.trim(),
          courseCode: courseCode.trim().toUpperCase(),
          kind,
          date,
          startTime,
          endTime,
          venue: venue.trim(),
        });
        if (live.current) setNote('Added to your personal schedule');
      } else if (editingEvent) {
        await updateCalendarEvent(currentUser, editingEvent.id, {
          title: title.trim(),
          description: description.trim(),
          eventType: toEventType(kind),
          date,
          startTime,
          endTime,
          venue: venue.trim(),
          courseCode: courseCode.trim().toUpperCase(),
          department,
          level,
        });
      } else {
        await createCalendarEvent(currentUser, {
          title: title.trim(),
          description: description.trim(),
          eventType: toEventType(kind),
          date,
          startTime,
          endTime,
          venue: venue.trim(),
          courseCode: courseCode.trim().toUpperCase(),
          department: canManage ? department : currentUser.department,
          level,
        });
      }
      if (!live.current) return;
      if (scope === 'department') {
        window.dispatchEvent(new CustomEvent('gsu:calendar-events-changed'));
        setNote(editingEvent ? 'Department entry updated' : 'Published to department');
      }
      setSelectedDate(date);
      const savedWeekday = weekdayOf(date);
      if (mode === 'timetable' && savedWeekday <= 7) setDay(savedWeekday);
      setModalOpen(false);
    } catch (err) {
      if (live.current) setFormError(err instanceof Error ? err.message : 'Could not save this entry.');
    } finally {
      saveLock.current = false;
      if (live.current) setSaving(false);
    }
  };

  const handleDelete = async (ev: CalendarEvent) => {
    const personal = ev.personal || ev.id.startsWith('personal:');
    if (deleteLock.current || (!personal && !isAdmin && !(canManage && ev.authorId === currentUser.uid))) return;
    deleteLock.current = true;
    setBannerError(null);
    setBusyId(ev.id);
    try {
      if (ev.personal || ev.id.startsWith('personal:')) {
        await deletePersonalScheduleEntry(ev.id);
      } else {
        await deleteCalendarEvent(ev.id);
        window.dispatchEvent(new CustomEvent('gsu:calendar-events-changed'));
      }
      if (!live.current) return;
      setRemovedIds(prev => new Set(prev).add(ev.id));
      if (confirmDeleteId === ev.id) setConfirmDeleteId(null);
    } catch (err) {
      if (live.current) setBannerError(err instanceof Error ? err.message : 'Could not remove that entry.');
    } finally {
      deleteLock.current = false;
      if (live.current) setBusyId(null);
    }
  };

  const renderEntryActions = (ev: CalendarEvent) => {
    const personal = Boolean(ev.personal || ev.id.startsWith('personal:'));
    const canModify = personal || isAdmin || (canManage && ev.authorId === currentUser.uid);
    return (
      <div className="-mr-2 inline-flex shrink-0 items-center justify-end gap-0.5">
        <button
          type="button"
          onClick={() => {
            void downloadCalendarEventIcs(ev).catch(() => setBannerError('Could not export this entry. Please try again.'));
          }}
          aria-label={`Add ${ev.title} to device calendar (.ics)`}
          title="Save to device calendar (.ics)"
          className="gx-press grid h-11 w-11 place-items-center rounded-full text-ink-2 hover:bg-fill"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
        </button>
        {canModify && !personal && (
          <button
            type="button"
            onClick={() => openEditModal(ev)}
            aria-label={`Edit ${ev.title}`}
            className="gx-press grid h-11 w-11 place-items-center rounded-full text-ink-2 hover:bg-fill"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        {canModify &&
          (confirmDeleteId === ev.id ? (
            <>
              <button
                type="button"
                disabled={busyId === ev.id}
                onClick={() => void handleDelete(ev)}
                className="min-h-[44px] rounded-full bg-[#FF3B30] px-3 text-[13px] font-bold text-white"
              >
                Confirm
              </button>
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => { if (!deleteLock.current) setConfirmDeleteId(null); }}
                aria-label="Cancel delete"
                className="grid h-11 w-11 place-items-center rounded-full text-ink-2"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDeleteId(ev.id)}
              aria-label={`Delete ${ev.title}`}
              className="gx-press grid h-11 w-11 place-items-center rounded-full text-ink-2 hover:text-danger"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          ))}
      </div>
    );
  };

  const fieldClass =
    'min-h-[44px] w-full rounded-[14px] bg-fill px-3.5 text-[16px] text-ink outline-none placeholder:text-ink-2 focus:ring-2 focus:ring-brand/40';

  return (
    <div className={mode === 'timetable' ? 'tt-screen' : 'space-y-4 pb-6'}>
      {error && events.length === 0 && (
        <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
          <StateBlock
            kind="error"
            title="Could not load schedule"
            body={error}
            actionLabel={onRetry ? 'Try again' : undefined}
            onAction={onRetry}
          />
        </div>
      )}

      {(note || bannerError) && (
        <div
          role={bannerError ? 'alert' : 'status'}
          className={`rounded-[16px] px-3.5 py-2.5 text-[13px] font-medium ${
            bannerError
              ? 'bg-coral-soft text-coral-ink'
              : 'bg-brand-soft text-brand-ink'
          }`}
        >
          {bannerError || note}
        </div>
      )}

      {mode === 'calendar' ? (
        <>
          {/* Final §7.7 month grid inside a 22px hairline card */}
          <section
            aria-label="Month calendar"
            className="rounded-[22px] bg-surface px-2 pb-2.5 pt-1.5 ring-[0.5px] ring-line max-[359px]:-mx-4 max-[359px]:px-0"
          >
            <div className="mb-1 flex items-center justify-between px-1">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
                className="gx-press grid h-11 w-11 place-items-center rounded-full text-ink-2 hover:bg-fill"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <p className="text-[16px] font-bold text-ink">{monthLabel}</p>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className="gx-press grid h-11 w-11 place-items-center rounded-full text-ink-2 hover:bg-fill"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-7 text-center text-[12px] font-semibold text-ink-2">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                <span key={i} className="py-1.5">
                  {d}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-y-0.5">
              {cells.map((key, i) => {
                if (!key) return <span key={`blank-${i}`} className="h-11" />;
                const dayNum = Number(key.slice(8, 10));
                const isToday = key === todayKey;
                const isSel = key === selectedDate;
                const hasEv = eventsByDate.has(key);
                return (
                  <div key={key} className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        haptic('selection');
                        setSelectedDate(key);
                      }}
                      aria-label={`${new Date(`${key}T00:00:00`).toLocaleDateString('en-GB', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                      })}${hasEv ? ', has entries' : ''}`}
                      aria-pressed={isSel}
                      aria-current={isToday ? 'date' : undefined}
                      className={`gx-cal-day gx-press relative flex h-11 w-11 flex-col items-center justify-center rounded-full text-[16px] tabular-nums ${
                        isSel
                          ? 'bg-brand-fill font-bold text-white'
                          : isToday
                            ? 'bg-tint-bg font-bold text-brand'
                            : 'font-medium text-ink hover:bg-fill'
                      }`}
                    >
                      {dayNum}
                      {hasEv && !isSel && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-[4px] h-[5px] w-[5px] rounded-full bg-gold"
                        />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Prototype calendar: the colour key gets its own line between the
              month grid and the day's list. Inline in the header it wrapped and
              read as part of the date, which is not where a legend belongs. */}
          <div className="mt-1.5 inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-2">
            {LEGEND.map((l) => (
              <span key={l.key} className="inline-flex items-center gap-1">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: l.color }}
                  aria-hidden="true"
                />
                {l.label}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1">
            <h2 className="text-[17px] font-semibold text-ink">
              {selectedDate === todayKey
                ? 'Today'
                : new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                  })}
            </h2>
            <span className="text-[15px] text-ink-2">
              {selectedEvents.length} {selectedEvents.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>

          {error && events.length === 0 ? null : selectedEvents.length === 0 ? (
            <div className="rounded-[22px] bg-surface px-5 py-8 text-center ring-[0.5px] ring-line">
              <p className="text-[15px] text-ink-2">Nothing on this day.</p>
              <button
                type="button"
                onClick={() => openCreateModal(selectedDate, 'personal')}
                className="gx-press mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-fill px-4 text-[14px] font-semibold text-ink"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add to schedule
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {selectedEvents.map((ev) => {
                const canRsvp =
                  !ev.personal &&
                  Boolean(onToggleRsvp) &&
                  (ev.eventType === 'seminar' || ev.eventType === 'campus_event');
                return (
                  <div
                    key={ev.id}
                    className="grid grid-cols-[6px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-[22px] bg-surface px-3.5 py-3 ring-[0.5px] ring-line sm:flex sm:gap-3"
                  >
                    <span
                      aria-hidden="true"
                      className="col-start-1 row-span-2 row-start-1 w-1.5 shrink-0 self-stretch rounded-full"
                      style={{ background: KIND_BAR[ev.eventType] || 'var(--tint-2)' }}
                    />
                    <div className="col-span-2 col-start-2 min-w-0 flex-1">
                      <p className="break-words text-[16px] font-semibold leading-snug text-ink">
                        {entryTitle(ev)}
                      </p>
                      <p className="break-words text-[13px] text-ink-2">
                        {Array.from(
                          new Set(
                            [
                              `${shortTime(ev.startTime)}${ev.endTime ? `–${shortTime(ev.endTime)}` : ''}`,
                              ev.venue || 'Venue TBA',
                              ev.personal ? 'Personal' : ev.department,
                              ev.personal ? '' : ev.authorName,
                            ].filter(
                              (part) => part && !(part === ev.department && (ev.venue || '').includes(part)),
                            ),
                          ),
                        ).join(' · ')}
                      </p>
                    </div>
                    {canRsvp && (
                      <button
                        type="button"
                        disabled={rsvpBusyId !== null}
                        aria-pressed={Boolean(ev.rsvpGoing)}
                        onClick={() => void handleRsvp(ev)}
                        className={`gx-press col-start-2 row-start-2 inline-flex min-h-[44px] shrink-0 items-center justify-self-start gap-1 rounded-full px-3.5 text-[13px] font-bold ${
                          ev.rsvpGoing ? 'bg-fill text-ink' : 'bg-brand-fill text-on-brand'
                        }`}
                      >
                        {ev.rsvpGoing ? (
                          <>
                            Going <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          </>
                        ) : (
                          'RSVP'
                        )}
                      </button>
                    )}
                    {renderEntryActions(ev)}
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="week" role="tablist" aria-label="Choose a day this week">
            {WEEKDAYS.map((weekday) => {
              const selected = day === weekday.day;
              const dateKey = dateForCurrentWeek(weekday.day, todayKey);
              const dateNumber = Number(dateKey.slice(-2));
              const hasClasses = weekdaysWithClasses.has(weekday.day);
              return (
                <button
                  key={weekday.key}
                  type="button"
                  className={`week-day hit-44${selected ? ' is-selected' : ''}`}
                  role="tab"
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  aria-label={`${weekday.fullName}, ${dateNumber}${hasClasses ? ', has classes' : ''}`}
                  onFocus={(event) => event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })}
                  onKeyDown={(event) => {
                    const currentIndex = WEEKDAYS.findIndex((item) => item.day === day);
                    const nextIndex = event.key === 'Home' ? 0
                      : event.key === 'End' ? WEEKDAYS.length - 1
                        : event.key === 'ArrowRight' ? (currentIndex + 1) % WEEKDAYS.length
                          : event.key === 'ArrowLeft' ? (currentIndex + WEEKDAYS.length - 1) % WEEKDAYS.length
                            : -1;
                    if (nextIndex < 0) return;
                    event.preventDefault();
                    setDay(WEEKDAYS[nextIndex].day);
                    (event.currentTarget.parentElement?.children[nextIndex] as HTMLElement | undefined)?.focus();
                  }}
                  onClick={() => {
                    haptic('selection');
                    setDay(weekday.day);
                  }}
                >
                  <span className="week-letter">{weekday.letter}</span>
                  <span className="week-number">{dateNumber}</span>
                  {hasClasses ? <span className="dt2" aria-hidden="true" /> : <span className="dt2-space" aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          {error && events.length === 0 ? null : dayClasses.length === 0 ? (
            <div className="tt-empty">
              <h2>No classes on {WEEKDAYS.find((weekday) => weekday.day === day)?.fullName}</h2>
              <p>Enjoy the free time. Study in the library or join a Focus room.</p>
              <div className="tt-empty-actions">
                {onOpenFocusRoom && (
                  <button type="button" className="btn sm btn-tinted hit-44" onClick={() => { haptic('light'); onOpenFocusRoom(); }}>
                    <span>Start a focus sprint</span>
                  </button>
                )}
                <button type="button" className="btn sm btn-glass hit-44" onClick={() => openCreateModal(dateForWeekday(day), 'personal')}>
                  <Plus aria-hidden="true" />
                  <span>Add a study block</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="tl" aria-label={`${WEEKDAYS.find((weekday) => weekday.day === day)?.fullName} classes`}>
              {dayClasses.map((ev) => {
                const reminderOn = reminders.has(`${ev.courseCode || ev.title}|${ev.startTime}`);
                const startTime = formatTime12(ev.startTime).replace(/\s?(?:AM|PM)$/i, '');
                const endTime = ev.endTime
                  ? formatTime12(ev.endTime).replace(/\s?(?:AM|PM)$/i, '')
                  : '';
                const levelLabel = formatCompactLevelLabel(ev.level || currentUser.level, currentUser.is_alumni);
                return (
                  <article key={ev.id} data-schedule-entry={ev.id} className="ev">
                    <p className="t-cap">{startTime}{endTime ? ` - ${endTime}` : ''}</p>
                    <h2 className="t-t3">{entryTitle(ev)}</h2>
                    <p className="t-sub">{[ev.venue || 'Venue TBA', levelLabel].filter(Boolean).join(' · ')}</p>
                    <div className="tt-actions">
                      {classChat && onOpenChat && (
                        <button
                          type="button"
                          className="btn sm btn-tinted hit-44"
                          onClick={() => { haptic('light'); onOpenChat(classChat.id); }}
                        >
                          <MessageCircle aria-hidden="true" />
                          <span>Class chat</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className={`btn sm hit-44 ${reminderOn ? 'btn-reminder-on' : 'btn-glass'}`}
                        aria-pressed={reminderOn}
                        onClick={() => toggleReminder(ev)}
                      >
                        <Bell aria-hidden="true" />
                        <span>{reminderOn ? 'Reminder on' : 'Remind me'}</span>
                      </button>
                      <div className="tt-entry-actions">{renderEntryActions(ev)}</div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {upcomingAssessments.length > 0 && (
            <section className="tt-upcoming" aria-label="Upcoming exams and deadlines">
              <div className="sect"><h2>Upcoming</h2></div>
              <div className="grp">
                {upcomingAssessments.map((ev) => {
                  const deadline = ev.eventType === 'deadline';
                  const dateLabel = new Date(`${ev.date}T00:00:00`).toLocaleDateString('en-GB', {
                    weekday: 'short', day: 'numeric', month: 'short',
                  });
                  return (
                    <div key={ev.id} className="grp-row">
                      <span className={`grp-icon${deadline ? ' is-deadline' : ' is-exam'}`} aria-hidden="true">
                        {deadline ? <CalendarDays /> : <GraduationCap />}
                      </span>
                      <span className="grp-copy">
                        <span className="t-sub">{entryTitle(ev)}</span>
                        <span className="grp-meta">{dateLabel} · {formatTime12(ev.startTime)}</span>
                      </span>
                      <span className="grp-actions">{renderEntryActions(ev)}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      {hasMore && onLoadMore && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            disabled={loadingMore}
            onClick={onLoadMore}
            className="gx-chip gx-press min-h-[44px] rounded-full px-5 text-[13px] font-semibold text-ink-2 disabled:opacity-60"
          >
            {loadingMore ? 'Loading more…' : 'Load older entries'}
          </button>
        </div>
      )}

      {/* Add to schedule / Edit entry sheet */}
      <GlassSheet
        open={modalOpen}
        onClose={() => { if (!saveLock.current) setModalOpen(false); }}
        size="tall"
        action={<Button type="submit" form="schedule-entry-form" size="sm" loading={saving}>Save</Button>}
        footer={<Button variant="secondary" size="md" disabled={saving} className="w-full" onClick={() => setModalOpen(false)}>Cancel</Button>}
        title={editingEvent ? 'Edit entry' : 'Add to schedule'}
      >
        <form id="schedule-entry-form" aria-busy={saving} onSubmit={(e) => void handleSave(e)}>
          <fieldset disabled={saving} className="min-w-0 space-y-4 border-0 p-0">
            <legend className="sr-only">Schedule entry details</legend>
            <p className="text-[15px] leading-snug text-ink-2">
              {scope === 'personal' && !editingEvent
                ? 'Only you can see personal classes and study blocks.'
                : 'Published to everyone in the selected department and level.'}
            </p>
            {saving && <p role="status" className="text-sm text-ink-2">Saving your entry… Keep this sheet open until it finishes.</p>}
            {canManage && !editingEvent && (
              <GlassSegmented
                label="Schedule scope"
                items={[
                  { key: 'personal', label: 'Personal' },
                  { key: 'department', label: 'Department' },
                ]}
                value={scope}
                onChange={(next) => {
                  haptic('selection');
                  setScope(next);
                }}
              />
            )}

            {formError && (
              <div role="alert" className="rounded-[14px] bg-coral-soft px-3.5 py-2.5 text-[13px] font-medium text-coral-ink">
                {formError}
              </div>
            )}

            <div>
              <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">Type</span>
              <div className="grid grid-cols-2 min-[380px]:grid-cols-4 gap-2" role="group" aria-label="Entry type">
                {LEGEND.map((l) => {
                  const active = kind === l.key;
                  return (
                    <button
                      key={l.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        haptic('light');
                        setKind(l.key);
                      }}
                      className={`gx-press inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full text-[14px] font-semibold capitalize ${
                        active ? 'chip-selected' : 'bg-surface text-ink-2 ring-1 ring-line'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ background: active ? '#fff' : l.color }}
                        aria-hidden="true"
                      />
                      {l.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-[22px] border border-line bg-surface p-3 sm:grid-cols-3">
              <label className="sm:col-span-2 block">
                <span className="mb-1 block text-[13px] font-semibold text-ink-2">Title</span>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. ENV 203 Practical"
                  className={fieldClass}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[13px] font-semibold text-ink-2">Course code</span>
                <input
                  type="text"
                  maxLength={20}
                  value={courseCode}
                  onChange={(e) => setCourseCode(e.target.value)}
                  placeholder="ENV 203"
                  className={`${fieldClass} uppercase`}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-[22px] border border-line bg-surface p-3 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-[13px] font-semibold text-ink-2">Date</span>
                <input
                  type="date"
                  lang="en-GB"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={fieldClass}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[13px] font-semibold text-ink-2">Starts</span>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className={fieldClass}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[13px] font-semibold text-ink-2">Ends</span>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className={fieldClass}
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-[13px] font-semibold text-ink-2">Venue</span>
              <input
                type="text"
                maxLength={100}
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="e.g. Block C Lab"
                className={fieldClass}
              />
            </label>

            {(scope === 'department' || editingEvent) && (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <span className="mb-1 block text-[13px] font-semibold text-ink-2">Department</span>
                    <SheetPicker
                      label="Department"
                      value={department}
                      options={[
                        ...(isAdmin || department === 'All GSU'
                          ? [{ value: 'All GSU', label: 'All GSU' }]
                          : []),
                        ...(!isAdmin && !departments.some((d) => d.name === currentUser.department)
                          ? [{ value: currentUser.department, label: currentUser.department }]
                          : []),
                        ...departments
                          .filter((d) => isAdmin || d.name === currentUser.department)
                          .map((d) => ({ value: d.name, label: d.name })),
                      ]}
                      onChange={(next) => setDepartment(next)}
                    />
                  </div>
                  <div>
                    <span className="mb-1 block text-[13px] font-semibold text-ink-2">Level</span>
                    <SheetPicker
                      label="Level"
                      value={level}
                      options={CALENDAR_LEVELS.map((lvl) => ({
                        value: lvl,
                        label: lvl === 'All' ? 'All levels' : `${lvl} Level`,
                      }))}
                      onChange={(next) => setLevel(next as CalendarLevel)}
                    />
                  </div>
                </div>
                <label className="block">
                  <span className="mb-1 block text-[13px] font-semibold text-ink-2">
                    Notes (optional)
                  </span>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Bring lab coat, calculator or clearance slip…"
                    className={`${fieldClass} py-2.5`}
                  />
                </label>
              </>
            )}

          </fieldset>
        </form>
      </GlassSheet>
    </div>
  );
};

/** An account change drops drafts and all local/pending presentation immediately. */
export const CalendarView: React.FC<CalendarViewProps> = props => {
  const intent = useRef<{uid:string; suppressedNonce:number | undefined}>({uid:props.currentUser.uid, suppressedNonce:undefined});
  if (intent.current.uid !== props.currentUser.uid) {
    intent.current = {uid:props.currentUser.uid, suppressedNonce:props.composeNonce};
  }
  const composeNonce = props.composeNonce === intent.current.suppressedNonce ? 0 : props.composeNonce;
  return <CalendarViewBody key={props.currentUser.uid} {...props} composeNonce={composeNonce} />;
};
