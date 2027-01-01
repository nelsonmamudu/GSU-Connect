import React, { useState } from 'react';
import {
  BarChart3,
  BellOff,
  Heart,
  ThumbsUp,
  BookOpen,
  Bookmark,
  Briefcase,
  Building2,
  Calculator,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronRight,
  Clock,
  Copy,
  Cpu,
  Download,
  FileSpreadsheet,
  FileText,
  Flag,
  Flame,
  Forward,
  HandHeart,
  Megaphone,
  MessageSquare,
  MoreHorizontal,
  Phone,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  ScanQrCode,
  Search,
  Share,
  ShieldCheck,
  Tag,
  Timer,
  WifiOff,
  XCircle,
} from 'lucide-react';
import {
  Avatar,
  OfficeAvatar,
  Verified,
  Tap,
  Nav,
  LargeTitle,
  CircleBtn,
  Rows,
  Group,
  Row,
  Badge,
  Btn,
  Foot,
  Chip,
  Chips,
  Seg,
  Progress,
  Toggle,
  Field,
  Sheet,
  Ghost,
  WarningTriangle,
  type Api,
} from './Campus12Base';

const L2 = 'var(--c12-l2)';
const INK = 'var(--c12-ink)';
const FILL = 'var(--c12-fill)';
const CARD = 'var(--c12-card)';
const SEP = 'var(--c12-sep)';
const ACC = 'var(--c12-acc)';
const RED = 'var(--c12-red)';
const BLUE = 'var(--c12-blue)';
const ORANGE = 'var(--c12-orange)';
const GREEN = 'var(--c12-green)';
const GOLD = 'var(--c12-gold)';
const INDIGO = 'var(--c12-indigo)';

function Page({
  children,
  tab,
  dark,
  style,
}: {
  children: React.ReactNode;
  tab?: boolean;
  dark?: boolean;
  style?: React.CSSProperties;
}) {
  const darkVars = dark
    ? ({
        background: '#000',
        color: '#fff',
        '--c12-card': '#1c1c1e',
        '--c12-fill': 'rgba(255,255,255,0.12)',
        '--c12-fill2': 'rgba(255,255,255,0.24)',
        '--c12-l2': 'rgba(255,255,255,0.62)',
        '--c12-l3': 'rgba(255,255,255,0.45)',
        '--c12-ink': '#ffffff',
        '--c12-sep': 'rgba(255,255,255,0.16)',
        '--c12-acc': '#30d158',
        '--c12-acc-fill': '#30d158',
        '--c12-on-acc': '#000000',
        '--c12-acc-soft': 'rgba(48,209,88,0.18)',
      } as React.CSSProperties)
    : undefined;
  return (
    <div className={`c12-page${tab ? ' c12-tab' : ''}`} style={{ ...darkVars, ...style }}>
      {children}
    </div>
  );
}

function TodayCard({
  api,
  compact,
}: {
  api: Api;
  compact?: boolean;
}) {
  return (
    <Tap
      onClick={() => api.go('campus-today')}
      className="c12-hero"
      style={{ margin: '4px 16px 0', width: 'calc(100% - 32px)' }}
      label="Today"
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'rgba(255,255,255,0.8)' }}>
          <Clock size={14} aria-hidden="true" /> Today · Thu 18 Dec
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, borderRadius: 999, background: 'rgba(255,255,255,0.2)', padding: '4px 10px', fontSize: 12, fontWeight: 700 }}>
          <Flame size={13} fill="currentColor" aria-hidden="true" /> 14
        </div>
      </div>
      <div style={{ marginTop: 8, fontSize: 22, fontWeight: 700, lineHeight: 1.2, letterSpacing: '-0.02em' }}>CSC 301 · Operating Systems</div>
      <div style={{ marginTop: 2, fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>Starts in 40 min · LT2 · Dr. Abdullahi</div>
      {!compact ? (
        <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              api.go('campus-map');
            }}
            style={{ flex: 1, borderRadius: 999, background: 'rgba(255,255,255,0.2)', padding: '8px 0', border: 0, color: '#fff', fontSize: 13, fontWeight: 600, minHeight: 36 }}
          >
            Directions
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              api.act('Opening Class check-in…');
            }}
            style={{ flex: 1, borderRadius: 999, background: '#fff', padding: '8px 0', border: 0, color: '#00613f', fontSize: 13, fontWeight: 700, minHeight: 36 }}
          >
            Check in
          </button>
        </div>
      ) : null}
    </Tap>
  );
}

/* ---------------- 333 · Campus Today ---------------- */

function CampusToday({ api }: { api: Api }) {
  const tiles: [typeof CalendarDays, string, string, string, () => void][] = [
    [CalendarDays, 'Timetable', '3 today', '#007aff', () => api.go('timetable-day')],
    [Megaphone, 'Notices', '5 new', '#f5a300', () => api.go('notices-list')],
    [FileText, 'Past questions', '1.2k files', '#5856d6', () => api.go('pq-list')],
    [Calculator, 'GPA', 'CGPA 4.31', '#34c759', () => api.go('gpa-calc')],
    [BookOpen, 'Study Library', 'Notes · Past Qs', '#ff9500', () => api.go('library-home')],
    [ScanQrCode, 'Check-in', 'Live now', '#ff2d55', () => api.act('Opening Class check-in…')],
    [Timer, 'Focus', '25 min', '#19a7b8', () => api.go('focus-timer')],
    [Tag, 'Deals', '6 near you', '#af52de', () => api.go('deals-list')],
  ];
  return (
    <Page tab>
      <LargeTitle sub="Thursday, 18 December" right={<CircleBtn icon={CalendarDays} label="This week" onClick={() => api.go('timetable-week')} />}>
        Today
      </LargeTitle>
      <TodayCard api={api} />
      <Tap
        onClick={() => api.go('class-radar')}
        style={{ margin: '12px 16px 0', width: 'calc(100% - 32px)', alignItems: 'center', gap: 12, borderRadius: 18, background: FILL, padding: '11px 14px' }}
        label="Class radar"
      >
        <span style={{ height: 10, width: 10, borderRadius: 999, background: RED, flex: '0 0 10px' }} />
        <span style={{ minWidth: 0, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 14 }}>
          <b>Class radar</b> · 3 live messages in CSC 301
        </span>
        <ChevronRight size={17} strokeWidth={2.6} style={{ color: 'var(--c12-l3)', flex: '0 0 17px' }} aria-hidden="true" />
      </Tap>
      <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', columnGap: 8, rowGap: 14, padding: '0 16px' }}>
        {tiles.map(([Ic, t, s, c, fn]) => (
          <button
            key={t}
            type="button"
            onClick={fn}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', border: 0, background: 'none', padding: 0, cursor: 'pointer', minHeight: 44 }}
          >
            <span style={{ display: 'flex', height: 64, width: 64, alignItems: 'center', justifyContent: 'center', borderRadius: 20, background: c, color: '#fff' }}>
              <Ic size={30} aria-hidden="true" />
            </span>
            <span style={{ marginTop: 4, fontSize: 12, fontWeight: 600, color: INK }}>{t}</span>
            <span style={{ fontSize: 10, color: L2 }}>{s}</span>
          </button>
        ))}
      </div>
      <div style={{ padding: '16px 20px 8px', fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em', color: INK }}>Coming up</div>
      <Rows>
        <Row
          icon={FileText}
          color="#ff9500"
          title="Assignment 2 · CSC 301"
          sub="Due Fri 5:00 PM"
          right="2d"
          chev
          onClick={() => api.go('deadline-detail')}
        />
        <Row
          icon={Briefcase}
          color="#ff3b30"
          title="Bursary clearance"
          sub="Closes Fri"
          right="2d"
          chev
          onClick={() => api.go('notice-detail')}
        />
      </Rows>
      <div style={{ height: 24 }} />
    </Page>
  );
}

/* ---------------- 334 · Class radar ---------------- */

function ClassRadar({ api }: { api: Api }) {
  const items: [typeof Radio, string, string, string, string, string][] = [
    [Radio, '#00875a', 'Lecturer is here', 'CSC 301 · LT2 · Dr. Abdullahi', 'Official · 2m', '12 confirmed'],
    [Forward, '#ff9500', 'Moved to LT3', 'MTH 201 · from LT1', 'Hauwa · 14m', '5 confirmed'],
    [XCircle, '#ff3b30', 'Cancelled', 'GST 212 · no class today', 'Class rep · 1h', 'Official'],
    [Timer, '#5856d6', 'Exam in 2 days', 'CSC 301 · Fri 9:00 · LT2', 'Auto', ''],
  ];
  return (
    <Page tab>
      <div style={{ padding: '4px 20px 0', fontSize: 34, fontWeight: 700, letterSpacing: '-0.03em', color: INK }}>Today</div>
      <div style={{ margin: '12px 16px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {items.map(([Ic, c, t, s, w, k]) => (
          <Tap
            key={t}
            onClick={() => api.go('class-radar-post')}
            style={{ alignItems: 'center', gap: 12, borderRadius: 20, background: CARD, padding: 14, boxShadow: `0 0 0 1px ${SEP}`, minHeight: 72 }}
            label={t}
          >
            <span style={{ display: 'flex', height: 44, width: 44, flex: '0 0 44px', alignItems: 'center', justifyContent: 'center', borderRadius: 14, color: '#fff', background: c }}>
              <Ic size={22} aria-hidden="true" />
            </span>
            <span style={{ minWidth: 0, flex: 1 }}>
              <span style={{ display: 'block', fontSize: 16, fontWeight: 600, color: INK }}>{t}</span>
              <span style={{ display: 'block', fontSize: 13, color: L2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s}</span>
              <span style={{ display: 'block', fontSize: 12, color: L2 }}>{w}{k ? ` · ${k}` : ''}</span>
            </span>
          </Tap>
        ))}
      </div>
      <div style={{ height: 24 }} />
    </Page>
  );
}

/* ---------------- 335 · Class radar post sheet ---------------- */

function ClassRadarPost({ api }: { api: Api }) {
  const rows: [typeof Radio, string, string, string][] = [
    [Radio, GREEN, 'Lecturer is here', ''],
    [Forward, ORANGE, 'Class moved…', 'Choose the new room'],
    [XCircle, RED, 'Class cancelled', ''],
    [Clock, BLUE, 'Lecturer is late', ''],
  ];
  return (
    <Page tab>
      <Ghost />
      <Sheet title="What’s happening in CSC 301?" onClose={api.back}>
        <Rows style={{ margin: '8px 0 0' }}>
          {rows.map(([Ic, c, t, sub]) => (
            <Row
              key={t}
              icon={Ic}
              color={c}
              title={t}
              sub={sub || undefined}
              onClick={() => api.act('Posted to CSC 301')}
            />
          ))}
        </Rows>
        <Rows style={{ margin: '10px 0 0' }}>
          <Row icon={RotateCcw} color="var(--c12-l2)" title="Clear my message" onClick={() => api.act('Your message was cleared')} />
        </Rows>
        <div style={{ height: 14 }} />
      </Sheet>
    </Page>
  );
}

/* ---------------- 339 · Campus offline ---------------- */

function CampusOffline({ api }: { api: Api }) {
  return (
    <Page tab>
      <LargeTitle sub="Last updated 8:02 AM">Today</LargeTitle>
      <div style={{ paddingBottom: 12 }}>
        <div style={{ margin: '0 16px', display: 'flex', alignItems: 'center', gap: 8, borderRadius: 14, background: FILL, padding: '10px 12px', fontSize: 14, fontWeight: 600, color: INK }}>
          <WifiOff size={17} aria-hidden="true" />
          <span style={{ flex: 1 }}>No connection. Showing your saved timetable.</span>
        </div>
      </div>
      <TodayCard api={api} compact />
      <div style={{ padding: '12px 16px 0' }}>
        <Btn v="tint" icon={RefreshCw} size="md" onClick={() => api.act('Checking connection…')}>
          Try again
        </Btn>
      </div>
      <div style={{ padding: '14px 20px 0', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <button type="button" className="c12-text-btn hit-44" style={{ fontSize: 15 }} onClick={() => api.go('campus-today')}>
          Open Today
        </button>
        <button type="button" className="c12-text-btn hit-44" style={{ fontSize: 15 }} onClick={() => api.act('Opening Help…')}>
          Contact support
        </button>
      </div>
    </Page>
  );
}

/* ---------------- 340 · Timetable day ---------------- */

function TimetableDay({ api }: { api: Api }) {
  const classes: [string, string, string, string, string, string, boolean][] = [
    ['8:00', '9:40', 'CSC 301', 'Operating Systems', 'LT2', '#007aff', true],
    ['11:00', '12:40', 'MTH 201', 'Linear Algebra', 'LT5', '#34c759', false],
    ['2:00', '3:40', 'GST 212', 'Entrepreneurship', 'Hall A', '#ff9500', false],
  ];
  return (
    <Page tab>
      <Nav
        title="Timetable"
        backLabel="Today"
        onBack={api.back}
        right={
          <button type="button" className="c12-circle hit-44" style={{ background: 'none', width: 44, height: 44, color: ACC }} aria-label="Add a class" onClick={() => api.go('class-add')}>
            <Plus size={24} aria-hidden="true" />
          </button>
        }
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 16px 12px' }}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <div
            key={i}
            style={{
              display: 'flex', height: 62, width: 44, flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              borderRadius: 999, background: i === 3 ? 'var(--c12-acc-fill)' : 'transparent', color: i === 3 ? 'var(--c12-on-acc)' : INK,
            }}
          >
            <span style={{ fontSize: 12, opacity: 0.7 }}>{d}</span>
            <span style={{ fontSize: 19, fontWeight: 600 }}>{15 + i}</span>
          </div>
        ))}
      </div>
      <div style={{ padding: '0 16px' }}>
        {classes.map(([s, e, c, n, v, col, now]) => (
          <Tap key={c} onClick={() => api.go('class-detail')} style={{ gap: 12, marginBottom: 12 }} label={`${c} ${n}`}>
            <span style={{ width: 68, flex: '0 0 68px', paddingTop: 4, textAlign: 'right', fontSize: 11.5, color: L2, whiteSpace: 'nowrap' }}>
              {s}–{e}
            </span>
            <span style={{ flex: 1, borderRadius: 20, padding: 14, background: `color-mix(in srgb, ${col} 14%, transparent)`, borderLeft: `5px solid ${col}` }}>
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 17, fontWeight: 600, color: INK }}>{c}</span>
                {now ? <Badge tone="red">Next · 40m</Badge> : null}
              </span>
              <span style={{ display: 'block', fontSize: 14, color: L2 }}>{n}</span>
              <span style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, color: L2 }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                  <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" />
                  <circle cx="12" cy="10" r="2.4" />
                </svg>
                {v}
              </span>
            </span>
          </Tap>
        ))}
      </div>
    </Page>
  );
}

/* ---------------- 341 · Class add sheet ---------------- */

function ClassAdd({ api }: { api: Api }) {
  return (
    <Page tab>
      <Ghost />
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)' }} aria-hidden="true" />
      <Sheet title="New class" onClose={api.back}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Field label="Course" value="CSC 301 · Operating Systems" icon={BookOpen} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Day" value="Thursday" />
            <Field label="Time" value="8:00 – 10:00" />
          </div>
          <Field label="Room" value="LT2" icon={Building2} />
          <Rows style={{ margin: '0' }}>
            <Row icon={RefreshCw} title="Repeats" right="Every week" chev onClick={() => api.act('Every week')} />
            <Row icon={Clock} color="var(--c12-orange)" title="Remind me" right="15 min before" chev onClick={() => api.act('15 min before')} />
          </Rows>
          <Btn onClick={() => api.go('timetable-day')}>Save class</Btn>
          <Btn v="gray" icon={Download} onClick={() => api.act('Importing class timetable…')}>
            <span style={{ minWidth: 0, textAlign: 'center' }}>Import from my class rep</span>
          </Btn>
        </div>
        <div style={{ height: 14 }} />
      </Sheet>
    </Page>
  );
}

/* ---------------- 342 · Timetable free / empty / changed ---------------- */

function TimetableFree({ api }: { api: Api }) {
  return (
    <Page tab>
      <Nav title="Thursday 12 Mar" onBack={api.back} />
      <div style={{ margin: '0 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, borderRadius: 20, background: CARD, padding: 14 }}>
          <div style={{ width: 62, flex: '0 0 62px', fontSize: 13, fontWeight: 600, color: L2, whiteSpace: 'nowrap' }}>8:00</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: INK }}>CSC 301</div>
            <div style={{ fontSize: 13, color: ORANGE }}>Moved: LT2 to LT3</div>
          </div>
          <Badge tone="gold">Moved</Badge>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, borderRadius: 20, background: CARD, padding: 14, opacity: 0.6 }}>
          <div style={{ width: 62, flex: '0 0 62px', fontSize: 13, fontWeight: 600, color: L2, whiteSpace: 'nowrap' }}>12:00</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: INK, textDecoration: 'line-through' }}>MTH 201</div>
            <div style={{ fontSize: 13, color: RED }}>Cancelled by lecturer</div>
          </div>
          <Badge tone="red">Cancelled</Badge>
        </div>
      </div>
      <div style={{ margin: '20px 16px 0', borderRadius: 22, background: FILL, padding: 24, textAlign: 'center' }}>
        <CalendarCheckIcon />
        <div style={{ marginTop: 8, fontSize: 17, fontWeight: 700, color: INK }}>Free after 12:00</div>
        <div style={{ fontSize: 14, color: L2 }}>Focus session, or catch up on notices?</div>
      </div>
      <div style={{ margin: '12px 16px 0', borderRadius: 22, background: FILL, padding: 20, textAlign: 'center' }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: INK }}>No timetable yet</div>
        <Btn nofull size="sm" style={{ margin: '8px auto 0' }} onClick={() => api.go('class-add')}>
          Add or import classes
        </Btn>
      </div>
    </Page>
  );
}

function CalendarCheckIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="var(--c12-acc)" strokeWidth="2" style={{ margin: '0 auto' }} aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M8 3v4M16 3v4M9 14l2.2 2.2L15.5 12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ---------------- 343 · Calendar month ---------------- */

function CalendarMonth({ api }: { api: Api }) {
  const [day, setDay] = useState(12);
  return (
    <Page tab>
      <Nav
        title="March 2027"
        onBack={api.back}
        right={<CircleBtn icon={Plus} label="Add reminder" onClick={() => api.act('New reminder')} />}
      />
      <div style={{ margin: '0 16px', display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', rowGap: 4, textAlign: 'center', fontSize: 12, fontWeight: 600, color: L2 }}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <div key={i}>{d}</div>
        ))}
      </div>
      <div style={{ margin: '4px 16px 0', width: 'calc(100% - 32px)', display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', rowGap: 4, textAlign: 'center', fontSize: 16 }}>
        {Array.from({ length: 31 }).map((_, i) => {
          const d = i + 1;
          return (
            <button
              key={d}
              type="button"
              onClick={() => setDay(d)}
              aria-label={`March ${d}`}
              aria-pressed={day === d}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '4px 0', border: 0, background: 'none', cursor: 'pointer', minHeight: 44, color: INK }}
            >
              <span style={{ display: 'flex', height: 34, width: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 999, background: day === d ? 'var(--c12-acc-fill)' : 'transparent', color: day === d ? 'var(--c12-on-acc)' : INK, fontWeight: day === d ? 700 : 400 }}>
                {d}
              </span>
              <span style={{ marginTop: 2, display: 'flex', height: 5, gap: 2 }}>
                {[5, 12, 14, 19].includes(d) && <i style={{ height: 5, width: 5, borderRadius: 999, background: RED }} />}
                {[5, 12, 26].includes(d) && <i style={{ height: 5, width: 5, borderRadius: 999, background: BLUE }} />}
                {[14, 26].includes(d) && <i style={{ height: 5, width: 5, borderRadius: 999, background: ORANGE }} />}
              </span>
            </button>
          );
        })}
      </div>
      <div style={{ padding: '14px 20px 6px', fontSize: 14, fontWeight: 700, color: INK }}>Thursday 12 March</div>
      <Rows style={{ marginTop: 0 }}>
        <Row icon={BookOpen} color={BLUE} title="CSC 301 · 8:00" sub="LT3 · moved" />
        <Row icon={FileText} color={RED} title="Assignment 2 due" sub="5:00 PM · CSC 301" chev onClick={() => api.go('deadline-detail')} />
        <Row icon={CalendarDays} title="Add to phone calendar" onClick={() => api.act('Added to your phone calendar')} />
      </Rows>
    </Page>
  );
}

/* ---------------- 344 · Deadline detail ---------------- */

function DeadlineDetail({ api }: { api: Api }) {
  return (
    <Page>
      <Nav title="Assignment 2" onBack={api.back} />
      <div style={{ margin: '8px 16px 0', borderRadius: 22, background: CARD, padding: 16, boxShadow: `0 0 0 1px ${SEP}` }}>
        <Badge tone="red">Due Friday 5:00 PM</Badge>
        <div style={{ marginTop: 8, fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em', color: INK }}>Process scheduling simulation</div>
        <div style={{ fontSize: 14, color: L2 }}>CSC 301 · Dr. Abdullahi</div>
        <div style={{ marginTop: 12, fontSize: 15, lineHeight: 1.35, color: INK }}>
          Write a Round Robin and SJF scheduler in Python. Submit the .py file and a 1-page report to the course portal.
        </div>
        <div style={{ marginTop: 12 }}>
          <Progress v={0.7} color="red" />
        </div>
        <div style={{ marginTop: 4, fontSize: 12, color: L2 }}>1 day 4 h left</div>
      </div>
      <Rows>
        <Row icon={Clock} color="var(--c12-orange)" title="Remind me" right={<Toggle label="Remind me" onChange={() => undefined} />} />
        <Row icon={MessageSquare} color={BLUE} title="Discuss in class chat" chev onClick={() => api.act('Opening class chat…')} />
        <Row icon={CalendarDays} color={GREEN} title="Add to phone calendar" onClick={() => api.act('Added to your phone calendar')} />
      </Rows>
      <Foot>
        <Btn onClick={() => api.act('Marked as done')}>Mark as done</Btn>
      </Foot>
    </Page>
  );
}

/* ---------------- 345 · Exam clash ---------------- */

function ExamClash({ api }: { api: Api }) {
  return (
    <Page>
      <Nav title="Exam clash" onBack={api.back} />
      <div style={{ margin: '8px 16px 0', display: 'flex', gap: 10, borderRadius: 20, background: 'rgba(255,59,48,0.1)', padding: 16 }}>
        <WarningTriangle size={22} style={{ flex: '0 0 22px', color: RED }} />
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: RED }}>2 papers at the same time</div>
          <div style={{ fontSize: 14, color: INK }}>Friday 9:00 AM</div>
        </div>
      </div>
      <Rows>
        <Row icon={BookOpen} color={RED} title="CSC 301 · Operating Systems" sub="9:00 – 11:00 · LT2 · Seat 114" />
        <Row icon={BookOpen} color={RED} title="STA 211 · Statistics II" sub="9:00 – 11:00 · Hall A · Seat 52" />
      </Rows>
      <div style={{ margin: '16px 20px 0', fontSize: 15, lineHeight: 1.35, color: INK }}>
        Tell the exams office now so they can arrange a sitting. Most clashes are fixed within 2 days.
      </div>
      <Foot>
        <Btn icon={MessageSquare} onClick={() => api.act('Opening chat with the exams office…')}>
          Message exams office
        </Btn>
        <Btn v="gray" onClick={() => api.act('Marked resolved')}>
          I’ve sorted it
        </Btn>
      </Foot>
    </Page>
  );
}

/* ---------------- 346 · Timetable week ---------------- */

function TimetableWeek({ api }: { api: Api }) {
  return (
    <Page tab>
      <Nav title="This week" onBack={api.back} />
      <div style={{ padding: '0 16px' }}>
        <Seg
          items={['Day', 'Week', 'Exams']}
          active={1}
          onChange={(i) => {
            if (i === 0) api.go('timetable-day');
            if (i === 2) api.go('timetable-exams');
          }}
        />
      </div>
      <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6, padding: '0 12px', textAlign: 'center', fontSize: 11, fontWeight: 600, color: L2 }}>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>
      <div style={{ marginTop: 4, display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6, padding: '0 12px' }}>
        {Array.from({ length: 6 }).map((_, c) => (
          <div key={c} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {Array.from({ length: 7 }).map((__, r) => {
              const on = (c * 3 + r * 5) % 4 === 0;
              const col = ['#007aff', '#34c759', '#ff9500', '#af52de'][(c + r) % 4];
              return (
                <div
                  key={r}
                  style={{
                    height: 68, borderRadius: 10, padding: 6, fontSize: 10, fontWeight: 600,
                    background: on ? `color-mix(in srgb, ${col} 22%, transparent)` : FILL,
                    color: on ? col : L2,
                  }}
                >
                  {on ? ['CSC301', 'MTH201', 'GST212', 'PHY102'][(c + r) % 4] : ''}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div style={{ height: 24 }} />
    </Page>
  );
}

/* ---------------- 347 · Class detail ---------------- */

function ClassDetail({ api }: { api: Api }) {
  return (
    <Page tab>
      <Nav title="CSC 301" onBack={api.back} right={<CircleBtn icon={MoreHorizontal} label="Class menu" onClick={() => api.go('class-page-menu')} />} />
      <div style={{ margin: '0 16px', borderRadius: 26, background: 'linear-gradient(135deg,#007aff,#5856d6)', padding: 20, color: '#fff' }}>
        <div style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'rgba(255,255,255,0.75)' }}>Thursday · 8:00–9:40</div>
        <div style={{ marginTop: 4, fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em' }}>Operating Systems</div>
        <div style={{ marginTop: 4, fontSize: 15, color: 'rgba(255,255,255,0.85)' }}>
          LT2 ·{' '}
          <button type="button" onClick={() => api.act('Opening lecturer profile…')} style={{ border: 0, background: 'none', padding: 0, color: '#fff', textDecoration: 'underline', fontSize: 15, cursor: 'pointer' }}>
            Dr. Abdullahi
          </button>{' '}
          · 3 units
        </div>
        <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
          <button type="button" onClick={() => api.act('Opening Class check-in…')} style={{ flex: 1, borderRadius: 999, background: '#fff', padding: '10px 0', border: 0, textAlign: 'center', fontSize: 15, fontWeight: 700, color: '#0a3fa8', cursor: 'pointer', minHeight: 44 }}>
            Check in
          </button>
          <button type="button" onClick={() => api.act('Opening class chat…')} style={{ flex: 1, borderRadius: 999, background: 'rgba(255,255,255,0.25)', padding: '10px 0', border: 0, textAlign: 'center', fontSize: 15, fontWeight: 600, color: '#fff', cursor: 'pointer', minHeight: 44 }}>
            Class chat
          </button>
        </div>
      </div>
      <Group header="Attendance">
        <div style={{ padding: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, color: INK }}>
            <span>9 of 10 classes</span>
            <b style={{ color: ACC }}>90%</b>
          </div>
          <div style={{ marginTop: 8 }}>
            <Progress v={0.9} height={8} />
          </div>
        </div>
      </Group>
      <Group header="Materials">
        <Row icon={FileText} color="#ff3b30" title="Week 5 · Process scheduling.pdf" sub="Dr. Abdullahi · 2.4 MB" chev onClick={() => api.go('notice-attachment')} />
        <Row icon={FileText} color="#5856d6" title="Past questions (2019–2024)" sub="12 papers" chev onClick={() => api.go('pq-list')} />
        <Row icon={MessageSquare} color="#007aff" title="Ask Dr. Abdullahi a question" chev onClick={() => api.act('Opening Ask a question…')} />
      </Group>
    </Page>
  );
}

/* ---------------- 348 · Class page menu ---------------- */

function ClassPageMenu({ api }: { api: Api }) {
  const [menu, setMenu] = useState(false);
  const [muted, setMuted] = useState(false);
  return (
    <Page>
      <Nav title="CSC 301" onBack={api.back} right={<CircleBtn icon={MoreHorizontal} label="More options" onClick={() => setMenu(true)} />} />
      <div style={{ padding: '0 20px 8px', fontSize: 13.5, lineHeight: 1.3, color: L2 }}>Operating Systems · Dr. Abdullahi · Thu 8:00, LT3</div>
      <div style={{ padding: '0 16px' }}>
        <Seg items={['Files', 'Notices', 'People']} active={0} />
      </div>
      <Rows>
        <Row icon={FileText} color={RED} title="Week 5 · Process scheduling.pdf" sub="2.4 MB · Mon" onClick={() => api.go('notice-attachment')} />
        <Row icon={BarChart3} color="var(--c12-orange)" title="Week 4 · Slides.pptx" sub="5.1 MB · last week" onClick={() => api.go('notice-attachment')} />
        <Row icon={FileSpreadsheet} color={GREEN} title="Lab results.xlsx" sub="180 KB" onClick={() => api.go('notice-attachment')} />
      </Rows>
      <Rows>
        <Row
          icon={BellOff}
          color="var(--c12-orange)"
          title="Mute this class"
          right={<Toggle on={muted} label="Mute this class" onChange={(next) => { setMuted(next); api.act(next ? 'Class muted' : 'Class unmuted'); }} />}
        />
        <Row icon={Flag} color={RED} title="Report a problem with this page" onClick={() => api.act('Thanks, the class rep will check')} />
      </Rows>
      {menu ? (
        <Sheet title="CSC 301" onClose={() => setMenu(false)}>
          <Rows style={{ margin: '8px 0 0' }}>
            <Row icon={CalendarDays} color={BLUE} title="Add to calendar" onClick={() => { setMenu(false); api.act('Added to your calendar'); }} />
            <Row icon={BellOff} color="var(--c12-orange)" title="Mute this class" onClick={() => { setMenu(false); setMuted(true); api.act('Class muted'); }} />
            <Row icon={Share} color={GREEN} title="Share" onClick={() => { setMenu(false); api.act('Opening share sheet…'); }} />
            <Row icon={Flag} color={RED} title="Report a problem with this page" onClick={() => { setMenu(false); api.act('Thanks, the class rep will check'); }} />
          </Rows>
          <div style={{ height: 14 }} />
        </Sheet>
      ) : null}
    </Page>
  );
}

/* ---------------- 349 · Notices list ---------------- */

function NoticesList({ api }: { api: Api }) {
  const [filter, setFilter] = useState('All');
  const offices = ['Registry', 'Bursary', 'Faculty of Science', 'Library'];
  const rows: [string, string, string, boolean, string][] = [
    ['Registry', 'Exam timetable 2025/26 released', '2m', true, 'Registry'],
    ['Bursary', 'Clearance deadline extended to Friday', '1h', true, 'Bursary'],
    ['Faculty of Science', 'Practical makeup for PHY 102', '3h', false, 'Faculty'],
    ['Library', 'Extended hours during exams', '1d', false, 'Library'],
  ];
  const shown = filter === 'All' ? rows : rows.filter((r) => r[4] === filter || (filter === 'Faculty' && r[4] === 'Faculty'));
  return (
    <Page tab>
      <Nav
        title="Notices"
        onBack={api.back}
        right={<CircleBtn icon={FunnelIcon} label="Search and filter notices" onClick={() => api.go('notices-search')} />}
      />
      <Chips>
        {['All', ...offices.slice(0, 3), 'Study Library'].map((c) => (
          <Chip
            key={c}
            on={filter === c}
            onClick={() => {
              if (c === 'Study Library') {
                api.go('library-home');
                return;
              }
              setFilter(c);
            }}
          >
            {c}
          </Chip>
        ))}
        <Chip icon={Megaphone} onClick={() => api.act('Opening official channel…')}>
          Official channel
        </Chip>
        <Chip icon={Building2} onClick={() => api.go('office-student')}>
          Offices
        </Chip>
      </Chips>
      <div style={{ marginTop: 8 }}>
        {shown.map(([s, t, tm, un, n]) => (
          <Tap
            key={t}
            onClick={() => api.go('notice-detail')}
            style={{ alignItems: 'flex-start', gap: 12, borderBottom: `1px solid ${SEP}`, padding: '14px 16px' }}
            label={t}
          >
            <span style={{ marginTop: 8, width: 10, flex: '0 0 10px' }}>{un ? <span style={{ display: 'block', height: 8, width: 8, borderRadius: 999, background: ACC }} /> : null}</span>
            <OfficeAvatar size={44} ring />
            <span style={{ flex: 1 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, color: L2 }}>
                <b style={{ color: INK }}>{s}</b>
                <Verified gold size={13} /> · {tm}
              </span>
              <span style={{ display: 'block', fontSize: 16, fontWeight: 600, lineHeight: 1.3, color: INK }}>{t}</span>
            </span>
          </Tap>
        ))}
      </div>
    </Page>
  );
}

function FunnelIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 6h16M7 12h10M10 18h4" />
    </svg>
  );
}

/* ---------------- 350 · Notices search ---------------- */

function NoticesSearch({ api }: { api: Api }) {
  const [q, setQ] = useState('');
  const [chip, setChip] = useState('All');
  const all: [string, string, string, string][] = [
    ['Hostel allocation closes Friday', 'Registry · 2h', 'Registry', 'gold'],
    ['2026/27 clearance extended', 'Bursary · 3d', 'Bursary', 'blue'],
  ];
  const list = q.trim()
    ? all.filter((r) => r[0].toLowerCase().includes(q.trim().toLowerCase()))
    : chip === 'All' ? all : all.filter((r) => r[2] === chip);
  return (
    <Page tab>
      <Nav title="Notices" onBack={api.back} right={<CircleBtn icon={Bookmark} label="Saved notices" onClick={() => api.act('Showing saved notices')} />} />
      <div style={{ paddingBottom: 8 }}>
        <div className="c12-search">
          <Search aria-hidden="true" />
          <input aria-label="Search notices" placeholder="Search notices" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      <Chips>
        {['All', 'Registry', 'Bursary', 'Faculty', 'ICT'].map((c) => (
          <Chip key={c} on={chip === c} onClick={() => setChip(c)}>
            {c}
          </Chip>
        ))}
      </Chips>
      <Rows>
        <Row
          icon={Building2}
          color={GOLD}
          title="Registry"
          sub="Followed · 14 notices"
          right={<Btn size="sm" v="tint" nofull onClick={() => api.act('Following Registry')}>Following</Btn>}
        />
        <Row
          icon={Building2}
          color={BLUE}
          title="Bursary"
          sub="Muted · 9 notices"
          right={<Btn size="sm" v="gray" nofull onClick={() => api.act('Bursary unmuted')}>Muted</Btn>}
        />
      </Rows>
      <div style={{ padding: '16px 20px 6px', fontSize: 14, fontWeight: 700, color: INK }}>Older</div>
      <Rows style={{ marginTop: 0 }}>
        {list.map(([t, s, , tone]) => (
          <Row
            key={t}
            icon={Megaphone}
            color={tone === 'gold' ? GOLD : BLUE}
            title={t}
            sub={s}
            chev
            onClick={() => api.go('notice-detail')}
          />
        ))}
      </Rows>
    </Page>
  );
}

/* ---------------- 351 · Notice actions sheet ---------------- */

function NoticeActions({ api }: { api: Api }) {
  return (
    <Page>
      <Ghost />
      <Sheet title="Notice" onClose={api.back}>
        <div style={{ display: 'flex', justifyContent: 'space-between', borderRadius: 999, background: FILL, padding: '8px 16px' }}>
          {[ThumbsUp, Check, Search, Heart, HandHeart].map((Ic, i) => (
            <button
              key={i}
              type="button"
              aria-label="React"
              onClick={() => api.act('Reaction sent')}
              style={{ border: 0, background: 'none', padding: '0 8px', color: L2, cursor: 'pointer', minHeight: 44, minWidth: 44, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <Ic size={22} aria-hidden="true" />
            </button>
          ))}
        </div>
        <Rows style={{ margin: '12px 0 0' }}>
          <Row icon={CheckCheck} color={GREEN} title="I have read this" onClick={() => api.act('Marked as read')} />
          <Row icon={CalendarDays} color={RED} title="Put the deadline in my calendar" onClick={() => api.go('calendar-month')} />
          <Row icon={MessageSquare} color={BLUE} title="Talk about it in class chat" onClick={() => api.act('Opening class chat…')} />
          <Row icon={Bookmark} color={INDIGO} title="Save" onClick={() => api.act('Notice saved')} />
          <Row icon={Copy} color="var(--c12-l2)" title="Copy text" onClick={() => api.act('Copied')} />
        </Rows>
        <div style={{ height: 14 }} />
      </Sheet>
    </Page>
  );
}

/* ---------------- 352 · Notice attachment ---------------- */

function NoticeAttachment({ api }: { api: Api }) {
  return (
    <Page>
      <Nav title="Week 5 · Process scheduling.pdf" onBack={api.back} right={<CircleBtn icon={Share} label="Share" onClick={() => api.act('Opening share sheet…')} />} />
      <div style={{ margin: '4px 20px 0', height: 560, borderRadius: 18, background: CARD, padding: 24, boxShadow: `0 0 0 1px ${SEP}` }}>
        <div style={{ fontSize: 22, fontWeight: 700, color: INK }}>Process scheduling</div>
        <div style={{ marginTop: 8, fontSize: 14, color: L2 }}>CSC 301 · Week 5</div>
        {[90, 100, 70, 95, 60, 100, 85, 40].map((w, i) => (
          <div key={i} style={{ marginTop: 12, height: 8, borderRadius: 4, background: FILL, width: `${w}%` }} />
        ))}
        <div style={{ marginTop: 24, display: 'flex', height: 150, alignItems: 'center', justifyContent: 'center', borderRadius: 14, background: FILL, color: L2 }}>
          <BarChart3 size={40} aria-hidden="true" />
        </div>
      </div>
      <div style={{ position: 'absolute', inset: 'auto 0 34px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bar)', padding: '12px 24px' }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: INK }}>3 / 18</span>
        <span style={{ display: 'flex', gap: 24, color: ACC }}>
          <button type="button" onClick={() => api.act('Saved for offline')} aria-label="Download" style={{ border: 0, background: 'none', color: ACC, cursor: 'pointer', minHeight: 44, minWidth: 44 }}>
            <Download size={22} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => api.act('Opening print…')} aria-label="Print" style={{ border: 0, background: 'none', color: ACC, cursor: 'pointer', minHeight: 44, minWidth: 44 }}>
            <FileText size={22} aria-hidden="true" />
          </button>
        </span>
      </div>
    </Page>
  );
}

/* ---------------- 353 · Emergency message ---------------- */

function EmergencyStudent({ api }: { api: Api }) {
  return (
    <Page dark style={{ background: 'linear-gradient(180deg,#5b0a0a,#2a0404)', minHeight: '100dvh' }}>
      <div style={{ position: 'absolute', inset: '130px 24px auto', textAlign: 'center', color: '#fff' }}>
        <div style={{ margin: '0 auto', display: 'flex', height: 92, width: 92, alignItems: 'center', justifyContent: 'center', borderRadius: 999, background: 'rgba(255,255,255,0.15)' }}>
          <WarningTriangle size={50} />
        </div>
        <div style={{ marginTop: 20, fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.2em', color: 'rgba(255,255,255,0.7)' }}>Emergency · GSU Security</div>
        <div style={{ marginTop: 8, fontSize: 34, fontWeight: 900, lineHeight: 1.15, letterSpacing: '-0.03em' }}>Stay indoors. Avoid the Main Gate.</div>
        <div style={{ marginTop: 12, fontSize: 17, lineHeight: 1.35, color: 'rgba(255,255,255,0.85)' }}>
          There is a security situation at the gate. Do not go outside until you get the all-clear.
        </div>
      </div>
      <div style={{ position: 'absolute', inset: 'auto 24px 60px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Btn v="white" onClick={() => api.act('Security has been told you’re safe')}>
          I’m safe
        </Btn>
        <Btn v="gray" icon={Phone} style={{ background: 'rgba(255,255,255,0.15)', color: '#fff' }} onClick={() => api.act('Calling campus security…')}>
          Call security
        </Btn>
      </div>
    </Page>
  );
}

/* ---------------- 354 · My submissions ---------------- */

function MySubmissions({ api }: { api: Api }) {
  const [tab, setTab] = useState(2);
  return (
    <Page>
      <Nav title="My submissions" onBack={api.back} />
      <div style={{ padding: '0 16px' }}>
        <Seg items={['Waiting', 'Approved', 'Returned']} active={tab} onChange={setTab} />
      </div>
      {tab === 2 ? (
        <div style={{ margin: '12px 16px 0', borderRadius: 22, background: CARD, padding: 16, boxShadow: `0 0 0 1px ${SEP}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Badge tone="red">Returned</Badge>
            <span style={{ fontSize: 12, color: L2 }}>Today 10:20</span>
          </div>
          <div style={{ marginTop: 6, fontSize: 17, fontWeight: 600, color: INK }}>Test moved to Monday, CSC 301</div>
          <div style={{ marginTop: 8, borderRadius: 14, background: FILL, padding: 12, fontSize: 14, lineHeight: 1.35, color: INK }}>
            <b>Office note:</b> Please add the room and ask Dr. Abdullahi to confirm before we send this to 142 students.
          </div>
          <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
            <Btn size="sm" nofull onClick={() => api.act('Opening notice editor…')}>
              Edit and send again
            </Btn>
            <Btn size="sm" v="gray" nofull onClick={() => api.act('Submission deleted')}>
              Delete
            </Btn>
          </div>
        </div>
      ) : tab === 1 ? (
        <Rows>
          <Row icon={Megaphone} color={GREEN} title="Study week starts Monday" sub="Approved · 142 students · 96 read" right={<Badge tone="acc">Sent</Badge>} />
          <Row icon={Megaphone} color={GREEN} title="CSC 301 lab moved to LT3" sub="Approved · 86 students · 54 read" right={<Badge tone="acc">Sent</Badge>} />
        </Rows>
      ) : (
        <Rows>
          <Row
            icon={Megaphone}
            color={GOLD}
            title="GST 212 test this Friday"
            sub="Waiting for the office to approve"
            right={
              <Btn size="sm" v="gray" nofull onClick={() => api.act('Submission cancelled')}>
                Cancel
              </Btn>
            }
          />
        </Rows>
      )}
      <div style={{ height: 20 }} />
    </Page>
  );
}

/* ---------------- 355 · Notice detail ---------------- */

function NoticeDetail({ api }: { api: Api }) {
  return (
    <Page>
      <Nav
        title=""
        backLabel="Notices"
        onBack={api.back}
        right={<CircleBtn icon={Share} label="Notice actions" onClick={() => api.go('notice-actions')} />}
      />
      <div style={{ padding: '8px 20px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Tap onClick={() => api.act('Opening office profile…')} style={{ alignItems: 'center', gap: 12 }} label="Office of the Registrar">
            <OfficeAvatar size={44} ring />
            <span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 16, fontWeight: 600, color: INK }}>
                Office of the Registrar <Verified gold />
              </span>
              <span style={{ display: 'block', fontSize: 13, color: L2 }}>Official · 18 Dec · 3,412 read</span>
            </span>
          </Tap>
        </div>
        <div style={{ marginTop: 16, fontSize: 28, fontWeight: 700, lineHeight: 1.1, letterSpacing: '-0.03em', color: INK }}>
          First semester examination timetable 2025/2026
        </div>
        <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 17, lineHeight: 1.45, color: INK }}>
          <p style={{ margin: 0 }}>
            The Registry announces that the first semester examinations will begin on <b>Monday, 12 January 2026</b>.
          </p>
          <p style={{ margin: 0 }}>Students should confirm their courses on the portal and collect exam cards from their departments.</p>
        </div>
        <Tap
          onClick={() => api.go('notice-attachment')}
          style={{ marginTop: 16, alignItems: 'center', gap: 12, borderRadius: 18, background: FILL, padding: 12 }}
          label="Open Exam_Timetable_2025.pdf"
        >
          <span style={{ display: 'flex', height: 44, width: 44, flex: '0 0 44px', alignItems: 'center', justifyContent: 'center', borderRadius: 12, background: RED, color: '#fff' }}>
            <FileText size={22} aria-hidden="true" />
          </span>
          <span style={{ flex: 1 }}>
            <span style={{ display: 'block', fontSize: 15, fontWeight: 600, color: INK }}>Exam_Timetable_2025.pdf</span>
            <span style={{ display: 'block', fontSize: 12, color: L2 }}>1.8 MB</span>
          </span>
          <Download size={20} style={{ color: ACC }} aria-hidden="true" />
        </Tap>
      </div>
    </Page>
  );
}

/* ---------------- 376 · Offices list (kept in A for nav) ---------------- */
/* ---------------- 377 · Office page ---------------- */

function OfficeStudent({ api }: { api: Api }) {
  const [tab, setTab] = useState(0);
  return (
    <Page tab>
      <Nav title="Offices" onBack={api.back} />
      <div style={{ padding: '0 16px' }}>
        <Seg items={['Offices', 'Partners']} active={tab} onChange={setTab} />
      </div>
      <Rows>
        {tab === 0 ? (
          <>
            <Row icon={Building2} color={GOLD} title="Registry" sub="Open now · Mon–Fri 8–4" chev onClick={() => api.go('office-student-page')} />
            <Row icon={Briefcase} color={GREEN} title="Bursary" sub="Open now · Mon–Fri 8–4" chev onClick={() => api.go('office-student-page')} />
            <Row icon={ShieldCheck} color={RED} title="Security" sub="24 hours" chev onClick={() => api.go('office-student-page')} />
            <Row icon={Cpu} color={BLUE} title="ICT" sub="Closed · opens 8:00" chev onClick={() => api.go('office-student-page')} />
          </>
        ) : (
          <>
            <Row icon={StoreIcon} color={PURPLE} title="Mama Put Kitchen" sub="15% off · 300m" chev onClick={() => api.go('deals-list')} />
            <Row icon={StoreIcon} color={BLUE} title="Print & Copy Hub" sub="Free binding · 150m" chev onClick={() => api.go('deals-list')} />
            <Row icon={StoreIcon} color={ORANGE} title="Glow Salon" sub="10% off · 1.1 km" chev onClick={() => api.go('deals-list')} />
          </>
        )}
      </Rows>
    </Page>
  );
}

function StoreIcon({ size = 18, strokeWidth = 2.2, ...rest }: { size?: number; strokeWidth?: number; 'aria-hidden'?: boolean | 'true' | 'false' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden={rest['aria-hidden'] ?? true}>
      <path d="M4 9l1.5-5h13L20 9M4 9h16v11H4zM9 13h6" />
    </svg>
  );
}

const PURPLE = 'var(--c12-purple)';

function OfficeStudentPage({ api }: { api: Api }) {
  const [sheet, setSheet] = useState<'none' | 'request' | 'complaint' | 'lost'>('none');
  const [anon, setAnon] = useState(true);
  const [lostItems, setLostItems] = useState<string[]>([]);
  const tiles: [typeof HandHeart, string, string, () => void][] = [
    [HandHeart, 'Ask for help', BLUE, () => setSheet('request')],
    [MessageSquare, 'Complaint', ORANGE, () => setSheet('complaint')],
    [Search, 'Lost & found', GREEN, () => setSheet('lost')],
  ];
  return (
    <Page>
      <Nav title="Student Affairs" onBack={api.back} />
      <div style={{ margin: '4px 16px 0', display: 'flex', alignItems: 'center', gap: 12, borderRadius: 22, background: CARD, padding: 16 }}>
        <div style={{ display: 'flex', height: 52, width: 52, flex: '0 0 52px', alignItems: 'center', justifyContent: 'center', borderRadius: 16, background: GOLD, color: '#fff' }}>
          <Building2 size={26} aria-hidden="true" />
        </div>
        <div>
          <div style={{ fontSize: 19, fontWeight: 700, color: INK }}>Student Affairs</div>
          <div style={{ fontSize: 13, color: L2 }}>Open now · Admin Block, Room 4</div>
        </div>
      </div>
      <div style={{ margin: '12px 16px 0', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        {tiles.map(([Ic, t, c, fn]) => (
          <button
            key={t}
            type="button"
            onClick={fn}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, borderRadius: 20, background: CARD, padding: '16px 0', border: 0, fontSize: 13, fontWeight: 600, color: INK, cursor: 'pointer', minHeight: 44 }}
          >
            <span style={{ display: 'flex', height: 40, width: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, background: c, color: '#fff' }}>
              <Ic size={21} aria-hidden="true" />
            </span>
            {t}
          </button>
        ))}
      </div>
      <Rows>
        <Row icon={Clock} color="var(--c12-l2)" title="Your open requests" sub="Hostel key replacement · In progress" chev onClick={() => api.act('Opening your request…')} />
      </Rows>
      {sheet === 'request' ? (
        <Sheet title="Ask for help" onClose={() => setSheet('none')}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Field label="Request" value="Hostel key replacement" />
            <Field label="Room" value="Hostel B · Block 2" />
            <div style={{ borderRadius: 14, background: FILL, padding: 12, fontSize: 14, lineHeight: 1.35, color: L2 }}>Describe what you need.</div>
            <Btn onClick={() => { setSheet('none'); api.act('Request sent. Tracking #R-1042'); }}>Send request</Btn>
          </div>
          <div style={{ height: 14 }} />
        </Sheet>
      ) : null}
      {sheet === 'complaint' ? (
        <Sheet title="Complaint or feedback" onClose={() => setSheet('none')}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ minHeight: 110, borderRadius: 16, background: CARD, padding: 14, fontSize: 15, color: L2, boxShadow: `0 0 0 2px ${ACC}` }}>Describe what happened…</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 600, color: INK }}>
                <Toggle on={anon} label="Send anonymously" onChange={setAnon} /> Send anonymously
              </span>
              <Btn size="sm" nofull onClick={() => { setSheet('none'); api.act('Complaint sent. Tracking #C-2041'); }}>
                Send
              </Btn>
            </div>
          </div>
          <div style={{ height: 14 }} />
        </Sheet>
      ) : null}
      {sheet === 'lost' ? (
        <Sheet title="Lost & found" onClose={() => setSheet('none')}>
          <Rows style={{ margin: '8px 0 0' }}>
            <Row icon={Search} color={GREEN} title="Black umbrella" sub="Found at LT2 · today" right={<Btn size="sm" v="tint" nofull onClick={() => api.act('Claim requested')}>Claim</Btn>} />
            <Row icon={Search} color={BLUE} title="Student ID card" sub="Found at the Library desk · Mon" right={<Btn size="sm" v="tint" nofull onClick={() => api.act('Claim requested')}>Claim</Btn>} />
          </Rows>
          <div style={{ marginTop: 12 }}>
            <Btn
              v="gray"
              icon={Plus}
              onClick={() => {
                setLostItems((x) => [...x, 'Brown wallet']);
                api.act('Post added to Lost & found');
              }}
            >
              Post an item
            </Btn>
          </div>
          {lostItems.length ? (
            <div style={{ marginTop: 8, fontSize: 13, color: L2 }}>Posted: {lostItems.join(', ')}</div>
          ) : null}
          <div style={{ height: 14 }} />
        </Sheet>
      ) : null}
    </Page>
  );
}

export const CAMPUS12_SCREENS_A: Record<string, React.FC<{ api: Api }>> = {
  'campus-today': CampusToday,
  'class-radar': ClassRadar,
  'class-radar-post': ClassRadarPost,
  'campus-offline': CampusOffline,
  'timetable-day': TimetableDay,
  'class-add': ClassAdd,
  'timetable-free': TimetableFree,
  'calendar-month': CalendarMonth,
  'deadline-detail': DeadlineDetail,
  'exam-clash': ExamClash,
  'timetable-week': TimetableWeek,
  'class-detail': ClassDetail,
  'class-page-menu': ClassPageMenu,
  'notices-list': NoticesList,
  'notices-search': NoticesSearch,
  'notice-actions': NoticeActions,
  'notice-attachment': NoticeAttachment,
  'emergency-student': EmergencyStudent,
  'my-submissions': MySubmissions,
  'notice-detail': NoticeDetail,
  'office-student': OfficeStudent,
  'office-student-page': OfficeStudentPage,
};

export { Page, L2, INK, FILL, CARD, SEP, ACC, RED, BLUE, ORANGE, GREEN, GOLD, INDIGO, PURPLE };
