import {
  Bell,
  BadgeCheck,
  BookOpen,
  Calculator,
  CalendarDays,
  Clock,
  GraduationCap,
  Heart,
  Megaphone,
  MessageCircle,
  Plus,
  Search,
  Users,
  Compass,
  Activity,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { AppIcon, cx } from './ui';

/** Phone screen design size. Screens are authored at this size and scaled by <Phone/>. */
export const SCREEN_W = 270;
export const SCREEN_H = 584;

export type ScreenKey = 'pulse' | 'chats' | 'campus' | 'explore';


const PALETTE = ['#0a7a4f', '#b4235a', '#1d4ed8', '#9a5300', '#6d28d9', '#0e7490'];

function Avatar({ name, size = 34, i = 0 }: { name: string; size?: number; i?: number }) {
  return (
    <div
      className="grid shrink-0 place-items-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: PALETTE[i % PALETTE.length], fontSize: size * 0.4 }}
    >
      {name[0]}
    </div>
  );
}

function Dock({ active }: { active: ScreenKey }) {
  const tabs: Array<{ k: ScreenKey; label: string; icon: ReactNode }> = [
    { k: 'pulse', label: 'Pulse', icon: <Activity size={17} /> },
    { k: 'chats', label: 'Chats', icon: <MessageCircle size={17} /> },
    { k: 'campus', label: 'Campus', icon: <GraduationCap size={17} /> },
    { k: 'explore', label: 'Explore', icon: <Compass size={17} /> },
  ];
  return (
    <div className="absolute inset-x-3 bottom-3 z-10 flex items-center gap-2">
      <div className="glass flex flex-1 items-center justify-between rounded-full px-1.5 py-1.5">
        {tabs.map((t) => (
          <div
            key={t.k}
            className={cx(
              'flex flex-col items-center gap-0.5 rounded-full px-2.5 py-1 text-[8.5px] font-semibold',
              active === t.k ? 'bg-brand/12 text-brand' : 'text-ink-3',
            )}
          >
            {t.icon}
            {t.label}
          </div>
        ))}
      </div>
      <div className="grid h-[46px] w-[46px] place-items-center rounded-full bg-brand text-white shadow-lg shadow-brand/40">
        <Plus size={22} />
      </div>
    </div>
  );
}

function Header({ title }: { title?: string }) {
  return (
    <div className="flex items-center justify-between px-4 pb-2 pt-11">
      <div className="flex items-center gap-2">
        <AppIcon size={26} />
        <span className="text-[15px] font-bold tracking-tight">{title ?? 'GSUconnect'}</span>
      </div>
      <div className="flex gap-1.5">
        <div className="grid h-8 w-8 place-items-center rounded-full bg-white ring-1 ring-black/10">
          <Search size={14} />
        </div>
        <div className="relative grid h-8 w-8 place-items-center rounded-full bg-white ring-1 ring-black/10">
          <Bell size={14} />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-coral ring-2 ring-white" />
        </div>
      </div>
    </div>
  );
}

function PulseScreen() {
  return (
    <>
      <Header />
      <div className="no-scrollbar flex items-start justify-between gap-1.5 overflow-hidden px-4 pb-2 pt-1">
        {['You', 'Amina', 'Musa'].map((n, i) => (
          <div key={n} className="flex flex-col items-center gap-1">
            <div
              className="rounded-full p-[2.5px]"
              style={{
                background:
                  i === 0 ? '#d3d8d4' : 'conic-gradient(#f6b91a, #12a56c, #f6b91a)',
              }}
            >
              <div className="rounded-full bg-paper p-[2px]">
                {i === 0 ? (
                  <div className="grid h-9 w-9 place-items-center rounded-full bg-brand-soft text-brand">
                    <Plus size={16} />
                  </div>
                ) : (
                  <Avatar name={n} size={36} i={i} />
                )}
              </div>
            </div>
            <span className="text-[8.5px] font-medium text-ink-3">{n}</span>
          </div>
        ))}
        <div className="flex shrink-0 flex-col items-center gap-1 pt-[2.5px]">
          <div className="grid h-[43px] w-[43px] place-items-center rounded-full bg-brand/10 text-[11px] font-bold text-brand ring-1 ring-brand/15">+3</div>
          <span className="text-[8.5px] font-medium text-ink-3">more</span>
        </div>
      </div>

      <div className="space-y-2.5 px-3 pt-1">
        <div className="rounded-[18px] bg-white p-3 ring-1 ring-black/[0.07]">
          <div className="flex items-center gap-2">
            <div className="grid h-7 w-7 place-items-center rounded-full bg-brand text-white">
              <Megaphone size={13} />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1 text-[10.5px] font-semibold">
                Registry <BadgeCheck size={11} className="text-sky" />
              </div>
                <div className="text-[8.5px] text-ink-3">Official · School · 12m</div>
            </div>
            <span className="ml-auto rounded-full bg-brand/10 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide text-brand">
              Pinned
            </span>
          </div>
          <h4 className="mt-2 font-serif text-[16px] font-semibold leading-[1.2]">
            Second-semester examination timetable is now available
          </h4>
          <p className="mt-1 text-[10px] leading-snug text-ink-3">
            Check your faculty board and the app for your exam venue.
          </p>
        </div>

        <div className="rounded-[18px] bg-white p-3 ring-1 ring-black/[0.07]">
          <div className="flex items-center gap-2">
            <Avatar name="Ibrahim" i={2} size={28} />
            <div className="leading-tight">
              <div className="text-[10.5px] font-semibold">Ibrahim · Biochemistry</div>
              <div className="text-[8.5px] text-ink-3">300 level · 28m</div>
            </div>
          </div>
          <p className="mt-2 break-words text-[11px] leading-snug">
            Anyone with the BCH 301 past questions? Will trade you my organic chem notes.
          </p>
          <div className="mt-2 flex gap-4 border-t border-black/[0.06] pt-2 text-[9.5px] font-semibold text-ink-3">
            <span className="flex items-center gap-1 text-brand">
              <Heart size={12} fill="currentColor" /> 24
            </span>
            <span className="flex items-center gap-1">
              <MessageCircle size={12} /> 9
            </span>
          </div>
        </div>
      </div>
    </>
  );
}

function ChatsScreen() {
  const rows = [
    { n: 'CSC 300 · Class', m: 'Hauwa: Lab moved to Thursday', t: '2m', u: 12, c: 0 },
    { n: 'Dept. of Computer Science', m: 'Notice: Project defence schedule', t: '14m', u: 3, c: 1 },
    { n: 'Musa Abubakar', m: 'Sent the slides, check them', t: '1h', u: 0, c: 2 },
    { n: 'MTH 301 study group', m: 'Zainab: who is solving Q4?', t: '3h', u: 5, c: 3 },
    { n: 'Hostel B · Block 2', m: 'Water is back on', t: 'Tue', u: 0, c: 4 },
    { n: 'Amina Yusuf', m: 'Typing…', t: 'Mon', u: 0, c: 5 },
  ];
  return (
    <>
      <Header title="Chats" />
      <div className="px-4 pb-2">
        <div className="flex rounded-[10px] bg-black/[0.07] p-0.5 text-[10px] font-semibold">
          {['All', 'Class', 'Direct'].map((s, i) => (
            <div
              key={s}
              className={cx('flex-1 rounded-[8px] py-1 text-center', i === 0 ? 'bg-white shadow-sm' : 'text-ink-3')}
            >
              {s}
            </div>
          ))}
        </div>
      </div>
      <div className="mx-3 overflow-hidden rounded-[18px] bg-white ring-1 ring-black/[0.07]">
        {rows.map((r, i) => (
          <div key={r.n} className={cx('flex items-center gap-2.5 px-3 py-2.5', i > 0 && 'border-t border-black/[0.06]')}>
            <Avatar name={r.n} i={r.c} size={36} />
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-[11.5px] font-semibold">{r.n}</div>
              <div className={cx('truncate text-[10px]', r.m === 'Typing…' ? 'font-medium text-brand' : 'text-ink-3')}>
                {r.m}
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="text-[8.5px] text-ink-3">{r.t}</span>
              {r.u > 0 && (
                <span className="grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[8.5px] font-bold text-white">
                  {r.u}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function CampusScreen() {
  const tools = [
    { l: 'Notice Board', i: <Megaphone size={16} />, c: '#0a7a4f' },
    { l: 'Timetable', i: <Clock size={16} />, c: '#0a84ff' },
    { l: 'Library', i: <BookOpen size={16} />, c: '#af52de' },
    { l: 'GPA calculator', i: <Calculator size={16} />, c: '#ff9f0a' },
    { l: 'Calendar', i: <CalendarDays size={16} />, c: '#ff2d55' },
    { l: 'Study partners', i: <Users size={16} />, c: '#30b0c7' },
  ];
  return (
    <>
      <Header title="Campus" />
      <div className="mx-3 rounded-[18px] bg-white p-3 ring-1 ring-black/[0.07]">
        <div className="flex items-center justify-between text-[9px] font-semibold text-ink-3"><span>Up next</span><span>NO UPCOMING CLASS</span></div>
        <p className="mt-2 text-[10px] leading-snug text-ink-2">Your next class will appear here when it’s on your timetable.</p>
        <div className="mt-2 flex gap-2 text-[9px] font-semibold"><span className="rounded-full bg-brand px-2.5 py-1 text-white">Check in</span><span className="rounded-full bg-brand/10 px-2.5 py-1 text-brand">Class chat</span></div>
      </div>
      <div className="mx-3 mt-3 flex items-center justify-between">
        <span className="text-[11px] font-bold">This week</span><span className="text-[8px] font-semibold text-brand">See timetable</span>
      </div>
      <div className="mx-3 mt-1 rounded-[14px] bg-white px-3 py-2.5 ring-1 ring-black/[0.07]">
        <div className="text-[9px] font-semibold text-ink-3">Today</div>
        <div className="mt-1 text-[10px] font-semibold">No classes on this day</div>
        <div className="text-[9px] text-ink-3">A good day for the library.</div>
      </div>
      <div className="mx-3 mt-3 text-[11px] font-bold">Do more</div>
      <div className="mx-3 mt-1.5 grid grid-cols-3 gap-1.5">
        {tools.map((t) => (
          <div key={t.l} className="flex flex-col items-center gap-1 rounded-[13px] bg-white py-2 ring-1 ring-black/[0.07]">
            <div className="grid h-7 w-7 place-items-center rounded-[9px] text-white" style={{ background: t.c }}>{t.i}</div>
            <span className="text-center text-[7.5px] font-semibold leading-tight">{t.l}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function ExploreScreen() {
  return (
    <>
      <Header title="Explore" />
      <div className="mx-4 flex items-center gap-2 rounded-[14px] bg-black/[0.07] px-3 py-2.5 text-[9.5px] text-ink-3">
        <Search size={13} /> Search people, notices, files
      </div>
      <div className="mx-4 mt-2 flex rounded-[13px] bg-black/[0.07] p-0.5 text-[8.5px] font-semibold">
        {['People', 'Market', 'Rides'].map((tab, i) => (
          <span key={tab} className={cx('flex-1 rounded-[10px] py-1.5 text-center', i === 0 ? 'bg-white shadow-sm' : 'text-ink-3')}>{tab}</span>
        ))}
      </div>
      <div className="mx-4 mt-2 flex items-center justify-between text-[9px]">
        <span className="font-semibold">All people</span><span className="text-ink-3">Filters</span>
      </div>
      <div className="mx-3 mt-1.5 space-y-1.5">
        {[
          { n: 'Amina Yusuf', d: 'Computer Science · 300 level' },
          { n: 'Musa Abubakar', d: 'Computer Science · 300 level' },
          { n: 'Hauwa Ibrahim', d: 'Biochemistry · 200 level' },
        ].map((p, i) => (
          <div key={p.n} className="flex items-center gap-2 rounded-[14px] bg-white p-2 ring-1 ring-black/[0.07]">
            <Avatar name={p.n} size={34} i={i + 1} />
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-[9.5px] font-semibold">{p.n}</div>
              <div className="truncate text-[7.5px] text-ink-3">{p.d}</div>
            </div>
            <span className="rounded-full bg-brand/10 px-2 py-1 text-[8px] font-bold text-brand">Connect</span>
          </div>
        ))}
      </div>
    </>
  );
}

export function AppScreen({ screen }: { screen: ScreenKey }) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-paper text-ink">
      <div className="wash pointer-events-none absolute inset-0 opacity-90" />
      <div className="relative h-full">
        {screen === 'pulse' && <PulseScreen />}
        {screen === 'chats' && <ChatsScreen />}
        {screen === 'campus' && <CampusScreen />}
        {screen === 'explore' && <ExploreScreen />}
      </div>
      <Dock active={screen} />
    </div>
  );
}
