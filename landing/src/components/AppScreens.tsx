import {
  Bell,
  BadgeCheck,
  BookOpen,
  Calculator,
  CalendarDays,
  Clock,
  Flame,
  Heart,
  Megaphone,
  MessageCircle,
  Plus,
  Search,
  Sparkles,
  Users,
  Compass,
  Activity,
  Library,
  Car,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { AppIcon, cx } from './ui';

/** Phone screen design size. Screens are authored at this size and scaled by <Phone/>. */
export const SCREEN_W = 270;
export const SCREEN_H = 584;

export type ScreenKey = 'pulse' | 'chats' | 'campus' | 'explore';

/**
 * Drop real screenshots into src/assets/screenshots/ named
 * pulse.png | chats.png | campus.png | explore.png (jpg/webp also work)
 * and they replace the mock screens automatically.
 */
const shots = import.meta.glob('../assets/screenshots/*.{png,jpg,jpeg,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

function findShot(key: ScreenKey): string | undefined {
  const hit = Object.keys(shots).find((p) => new RegExp(`/${key}\\.(png|jpe?g|webp)$`).test(p));
  return hit ? shots[hit] : undefined;
}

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
    { k: 'campus', label: 'Campus', icon: <Library size={17} /> },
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
              <div className="text-[8.5px] text-ink-3">Verified source · 12m</div>
            </div>
            <span className="ml-auto rounded-full bg-gold-soft px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide text-gold-ink">
              Notice
            </span>
          </div>
          <h4 className="mt-2 font-serif text-[16px] font-semibold leading-[1.2]">
            Second-semester examination timetable is now available
          </h4>
          <p className="mt-1 text-[10px] leading-snug text-ink-3">
            All 100–400 level students should check their faculty board and the app for venues…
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
    { l: 'Notices', i: <Megaphone size={16} />, c: '#0a7a4f' },
    { l: 'Timetable', i: <Clock size={16} />, c: '#0a84ff' },
    { l: 'Calendar', i: <CalendarDays size={16} />, c: '#ff9f0a' },
    { l: 'Library', i: <BookOpen size={16} />, c: '#af52de' },
    { l: 'GPA', i: <Calculator size={16} />, c: '#ff2d55' },
    { l: 'Partners', i: <Users size={16} />, c: '#30b0c7' },
  ];
  return (
    <>
      <Header title="Campus" />
      <div className="mx-3 rounded-[18px] bg-gradient-to-br from-brand-deep to-brand p-3 text-white">
        <div className="flex items-center gap-1.5 text-[8.5px] font-bold uppercase tracking-widest text-gold">
          <Flame size={11} /> Deadline · tomorrow
        </div>
        <div className="mt-1 text-[14px] font-semibold leading-tight">CSC 305 assignment due 11:59 PM</div>
      </div>
      <div className="mx-3 mt-2.5 grid grid-cols-3 gap-2">
        {tools.map((t) => (
          <div key={t.l} className="flex flex-col items-center gap-1.5 rounded-[16px] bg-white py-2.5 ring-1 ring-black/[0.07]">
            <div className="grid h-8 w-8 place-items-center rounded-[10px] text-white" style={{ background: t.c }}>
              {t.i}
            </div>
            <span className="text-[9.5px] font-semibold">{t.l}</span>
          </div>
        ))}
      </div>
      <div className="mx-3 mt-3">
        <div className="mb-1.5 px-1 text-[9px] font-bold uppercase tracking-[0.1em] text-ink-3">Today</div>
        <div className="space-y-1.5 border-l-2 border-black/10 pl-3">
          {[
            { t: '08:00', n: 'MTH 301 · LT2', d: true },
            { t: '10:00', n: 'CSC 305 · Computer Lab', now: true },
            { t: '14:00', n: 'GST 301 · Hall A' },
          ].map((e) => (
            <div
              key={e.t}
              className={cx(
                'relative rounded-[14px] bg-white px-3 py-2 ring-1 ring-black/[0.07]',
                e.d && 'opacity-50',
              )}
            >
              <span
                className={cx(
                  'absolute -left-[19px] top-3 h-2.5 w-2.5 rounded-full border-2 border-paper',
                  e.now ? 'bg-brand-2 ring-4 ring-brand/15' : 'bg-ink-3/50',
                )}
              />
              <div className="text-[9px] font-semibold text-ink-3">{e.t}</div>
              <div className="text-[11px] font-semibold">{e.n}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function ExploreScreen() {
  return (
    <>
      <Header title="Explore" />
      <div className="mx-4 flex items-center gap-2 rounded-full bg-black/[0.07] px-3 py-2 text-[10.5px] text-ink-3">
        <Search size={13} /> Search people, departments, groups
      </div>
      <div className="mt-3 px-4 text-[9px] font-bold uppercase tracking-[0.1em] text-ink-3">Active now</div>
      <div className="no-scrollbar mt-1.5 flex gap-2.5 overflow-hidden px-4">
        {['Aisha', 'Bala', 'Fatima', 'Yusuf', 'Hadiza'].map((n, i) => (
          <div key={n} className="relative">
            <Avatar name={n} size={40} i={i + 1} />
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-brand-2 ring-2 ring-paper" />
          </div>
        ))}
      </div>
      <div className="mx-3 mt-3 space-y-2">
        {[
          { n: 'Fatima Garba', d: 'Nursing Science · 200L', t: 'Study buddy' },
          { n: 'Yusuf Danjuma', d: 'Economics · 300L', t: 'Looking for a ride' },
          { n: 'Hadiza Musa', d: 'Mass Comm · 400L', t: 'Mentor' },
        ].map((p, i) => (
          <div key={p.n} className="flex items-center gap-2.5 rounded-[16px] bg-white p-2.5 ring-1 ring-black/[0.07]">
            <Avatar name={p.n} size={38} i={i + 2} />
            <div className="min-w-0 flex-1 leading-tight">
              <div className="flex items-center gap-1 truncate text-[11px] font-semibold">
                {p.n} <BadgeCheck size={11} className="text-sky" />
              </div>
              <div className="truncate text-[9px] text-ink-3">{p.d}</div>
              <span className="mt-1 inline-block rounded-full bg-brand-soft px-1.5 py-[1px] text-[8px] font-bold text-brand">
                {p.t}
              </span>
            </div>
            <span className="rounded-full bg-brand px-2.5 py-1 text-[9px] font-bold text-white">Say hi</span>
          </div>
        ))}
        <div className="flex items-center gap-2 rounded-[16px] bg-gold-soft p-2.5 text-[10px] font-semibold text-gold-ink">
          <Car size={14} /> Rides & market · opening soon <Sparkles size={12} className="ml-auto" />
        </div>
      </div>
    </>
  );
}

export function AppScreen({ screen }: { screen: ScreenKey }) {
  const shot = findShot(screen);
  if (shot) {
    return <img src={shot} alt={`GSU Connect ${screen} screen`} width={SCREEN_W} height={SCREEN_H} className="h-full w-full object-cover object-top" />;
  }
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
