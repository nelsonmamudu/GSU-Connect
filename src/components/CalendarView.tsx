import React, { useMemo, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Clock, MapPin, BookOpen, Users, GraduationCap } from 'lucide-react';
import { UserAvatar } from './UserAvatar';
import { Button } from './ui/Button';
import { GlassSheet } from './ui/Glass';
import { SectionTitle } from './ui/SectionTitle';
import { ListGroup, ListRow } from './ui/ListGroup';
import { IconTile, type IconTileTone } from './ui/IconTile';
import { StateBlock } from './ui/StateBlock';
import { SkeletonRows } from './ui/DataState';
import { haptic } from '../lib/haptics';
import { formatShortTime } from '../types';
import type { AppUser } from '../types';

interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime?: string;
  endTime?: string;
  location?: string;
  type?: 'class' | 'exam' | 'deadline' | 'event' | 'personal';
  course?: string;
  instructor?: string;
  color?: string;
}

interface CalendarViewProps {
  currentUser: AppUser;
  events?: CalendarEvent[];
  eventsLoading?: boolean;
  eventsError?: string | null;
  onRetryEvents?: () => void;
  onAddEvent?: () => void;
  onOpenEvent?: (eventId: string) => void;
  onOpenCourse?: (courseId: string) => void;
  timetable?: { day: string; course: string; time: string; room?: string; instructor?: string }[];
  onOpenTimetable?: () => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function toKey(d: Date) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }

const TYPE_TONE: Record<string, IconTileTone> = {
  class: 'blue',
  exam: 'coral',
  deadline: 'orange',
  event: 'green',
  personal: 'purple',
};

export const CalendarView: React.FC<CalendarViewProps> = ({
  currentUser,
  events = [],
  eventsLoading,
  eventsError,
  onRetryEvents,
  onAddEvent,
  onOpenEvent,
  onOpenCourse,
  timetable = [],
  onOpenTimetable,
}) => {
  const today = new Date();
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedKey, setSelectedKey] = useState<string>(toKey(today));
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  const monthLabel = `${MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}`;

  const grid = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const startWeekday = first.getDay();
    const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < startWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(cursor.getFullYear(), cursor.getMonth(), d));
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [cursor]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    events.forEach((e) => {
      const arr = map.get(e.date) || [];
      arr.push(e);
      map.set(e.date, arr);
    });
    return map;
  }, [events]);

  const selectedEvents = eventsByDay.get(selectedKey) || [];

  const prevMonth = () => { haptic('light'); setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1)); };
  const nextMonth = () => { haptic('light'); setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)); };

  const openEvent = (ev: CalendarEvent) => { haptic('light'); setSelectedEvent(ev); setDetailOpen(true); };

  return (
    <div data-shell-screen="calendar" className="mx-auto w-full max-w-[720px] space-y-5 pb-6">
      {/* Header */}
      <section className="flex items-center justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-ink-2">Calendar</p>
          <h1 className="font-display text-[26px] font-bold leading-tight text-ink">{monthLabel}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={prevMonth} aria-label="Previous month" className="grid h-11 w-11 place-items-center rounded-full bg-surface ring-[0.5px] ring-line text-ink hover:bg-sunken/40">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" onClick={nextMonth} aria-label="Next month" className="grid h-11 w-11 place-items-center rounded-full bg-surface ring-[0.5px] ring-line text-ink hover:bg-sunken/40">
            <ChevronRight className="h-5 w-5" />
          </button>
          {onAddEvent && (
            <button type="button" onClick={() => { haptic('light'); onAddEvent(); }} aria-label="Add event" className="grid h-11 w-11 place-items-center rounded-full bg-brand text-on-brand shadow-[0_2px_6px_rgba(18,105,76,0.35)]">
              <Plus className="h-5 w-5" />
            </button>
          )}
        </div>
      </section>

      {/* Calendar grid */}
      <section aria-label="Month grid" className="rounded-[22px] bg-surface p-3 ring-[0.5px] ring-line">
        <div className="grid grid-cols-7 gap-1 text-center text-[12px] font-semibold text-ink-2">
          {WEEKDAYS.map((w) => <div key={w} className="py-1">{w}</div>)}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {grid.map((date, idx) => {
            if (!date) return <div key={idx} className="h-11" />;
            const key = toKey(date);
            const isToday = key === toKey(today);
            const isSelected = key === selectedKey;
            const hasEvents = (eventsByDay.get(key)?.length || 0) > 0;
            return (
              <button
                key={key}
                type="button"
                onClick={() => { haptic('selection'); setSelectedKey(key); }}
                className={`relative grid h-11 place-items-center rounded-xl text-[14px] font-medium transition-colors ${
                  isSelected ? 'bg-brand text-on-brand' : isToday ? 'bg-brand-soft text-brand' : 'text-ink hover:bg-sunken/60'
                }`}
              >
                {date.getDate()}
                {hasEvents && !isSelected && <span className="absolute bottom-1.5 h-1 w-1 rounded-full bg-brand" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected day events */}
      <section aria-label="Events on selected day" className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2">
            {selectedEvents.length ? `${selectedEvents.length} event${selectedEvents.length === 1 ? '' : 's'}` : 'No events'} · {new Date(selectedKey).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
          </h2>
        </div>
        {eventsLoading && selectedEvents.length === 0 ? (
          <SkeletonRows label="Loading events…" rows={3} className="-mx-4" />
        ) : eventsError && selectedEvents.length === 0 ? (
          <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
            <StateBlock kind="error" title="Could not load events" body={eventsError} actionLabel="Try again" onAction={onRetryEvents} />
          </div>
        ) : selectedEvents.length === 0 ? (
          <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
            <StateBlock kind="empty" icon={CalendarDays} title="Nothing scheduled" body="Add an event or class to this day." actionLabel={onAddEvent ? 'Add event' : undefined} onAction={onAddEvent} />
          </div>
        ) : (
          <div className="space-y-2.5">
            {selectedEvents.map((ev) => {
              const tone = TYPE_TONE[ev.type || 'event'] || 'green';
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => openEvent(ev)}
                  className="block w-full rounded-[22px] bg-surface p-4 text-left ring-[0.5px] ring-line hover:bg-sunken/40"
                >
                  <div className="flex items-start gap-3">
                    <IconTile icon={CalendarDays} tone={tone} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-bold text-ink">{ev.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-ink-2">
                        {ev.startTime && (
                          <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{ev.startTime}{ev.endTime ? ` – ${ev.endTime}` : ''}</span>
                        )}
                        {ev.location && (
                          <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{ev.location}</span>
                        )}
                        {ev.course && (
                          <span className="inline-flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" />{ev.course}</span>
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

      {/* Timetable strip */}
      {timetable.length > 0 && (
        <section aria-label="Timetable" className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2">This week's classes</h2>
            {onOpenTimetable && <button type="button" onClick={onOpenTimetable} className="text-[13px] font-semibold text-brand">Full timetable</button>}
          </div>
          <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1">
            {timetable.slice(0, 6).map((t, i) => (
              <div key={i} className="w-[168px] shrink-0 rounded-[22px] bg-surface p-3.5 ring-[0.5px] ring-line">
                <p className="text-[14px] font-bold text-ink">{t.course}</p>
                <p className="mt-0.5 text-[12px] text-ink-2">{t.day} · {t.time}</p>
                {t.room && <p className="mt-0.5 text-[12px] text-ink-3">{t.room}</p>}
                {t.instructor && <p className="mt-0.5 text-[12px] text-ink-3">{t.instructor}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Event detail sheet */}
      <GlassSheet open={detailOpen} onClose={() => setDetailOpen(false)} title={selectedEvent?.title || 'Event'} subtitle={selectedEvent?.startTime ? `${selectedEvent.startTime}${selectedEvent.endTime ? ` – ${selectedEvent.endTime}` : ''}` : undefined}>
        {selectedEvent && (
          <div className="space-y-3">
            {selectedEvent.location && (
              <ListRow icon={MapPin} title="Location" subtitle={selectedEvent.location} />
            )}
            {selectedEvent.course && (
              <ListRow icon={BookOpen} title="Course" subtitle={selectedEvent.course} />
            )}
            {selectedEvent.instructor && (
              <ListRow icon={Users} title="Instructor" subtitle={selectedEvent.instructor} />
            )}
            {selectedEvent.type && (
              <ListRow icon={GraduationCap} title="Type" subtitle={selectedEvent.type} />
            )}
          </div>
        )}
      </GlassSheet>
    </div>
  );
};
