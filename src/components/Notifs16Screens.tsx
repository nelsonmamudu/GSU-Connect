import React, { useState } from 'react';
import {
  BadgeCheck, BellOff, Building2 as Landmark, Building2 as LandmarkIcon, CalendarDays, Car, Check, ChevronRight,
  Cpu, FileText, Flame, MessageCircle, ScanQrCode, ShieldCheck, SlidersHorizontal, Timer, Trophy, UserCheck, X,
} from './system/icons/final';
import { Avatar, Btn, Nav, Row, Rows, Toggle, type Api } from './Notifs16Base';

const T = (api: Api, m: string) => api.act(m);

function TabLikeRow({
  icon,
  color,
  title,
  sub,
  right,
  action,
  onClick,
  tint,
}: {
  icon?: React.ReactNode;
  color?: string;
  title: string;
  sub?: string;
  right?: React.ReactNode;
  action?: React.ReactNode;
  onClick?: () => void;
  tint?: boolean;
}) {
  const body = (
    <>
      {icon ? <span className="nt-ico" style={{ background: color ?? '#34c759' }} aria-hidden="true">{icon}</span> : null}
      <span className="nt-row2-b">
        <span className="nt-row2-t" style={{ fontWeight: 600 }}>{title}</span>
        {sub ? <span className="nt-row2-s">{sub}</span> : null}
        {action ? <span className="nt-row-action">{action}</span> : null}
      </span>
      {right ? <span className="nt-row-r">{right}</span> : null}
    </>
  );
  if (onClick) return <button type="button" className={`nt-row2 hit-44${tint ? ' nt-tinted' : ''}`} onClick={onClick}>{body}</button>;
  return <div className={`nt-row2 nt-static-row${tint ? ' nt-tinted' : ''}`}>{body}</div>;
}

export function Notifs({ api }: { api: Api }) {
  const [filter, setFilter] = useState('All');
  const filters = ['All', 'Mentions', 'Official', 'Connects'];
  return (
    <div className="nt-page nt-tab nt-notif-page">
      <div className="nt-large-head">
        <div className="nt-large-t">Activity</div>
        <button type="button" className="nt-round-btn hit-44" aria-label="Notification settings" onClick={() => T(api, 'Notification settings opens in Settings')}>
          <SlidersHorizontal size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="nt-chips" role="tablist">
        {filters.map((f) => (
          <button key={f} type="button" role="tab" aria-selected={filter === f} className={`nt-chip hit-44${filter === f ? ' on' : ''}`} onClick={() => { setFilter(f); if (f === 'Official') api.go('notif-filters'); }}>{f}</button>
        ))}
      </div>
      <div className="nt-sec-h">Today</div>
      <div className="nt-list">
        <TabLikeRow
          tint
          icon={<Landmark size={18} aria-hidden="true" />}
          color="#1fa855"
          title="Registry posted: Exam timetable 2025/26"
          sub="2m"
          right={<span className="nt-thumb nt-thumb-a" aria-hidden="true" />}
          onClick={() => T(api, 'Official notice')}
        />
        <TabLikeRow
          icon={<Avatar name="Amina Bello" size={32} />}
          title="Amina and 4 others reacted to your post"
          sub="38m"
          right={<span className="nt-thumb nt-thumb-b" aria-hidden="true" />}
          onClick={() => T(api, 'Post opens')}
        />
        <TabLikeRow
          icon={<Avatar name="Sani Garba" size={32} />}
          title="Sani mentioned you in a comment"
          sub="1h"
          right={<span className="nt-thumb nt-thumb-c" aria-hidden="true" />}
          onClick={() => T(api, 'Comment opens')}
        />
        <TabLikeRow
          icon={<Avatar name="Chidi Okeke" size={32} />}
          title="Chidi connected with you"
          sub="2h"
          action={<button type="button" className="nt-inline-btn hit-44" onClick={(e) => { e.stopPropagation(); T(api, 'Connected'); }}>Connect</button>}
          onClick={() => T(api, 'Profile opens')}
        />
      </div>
      <div className="nt-sec-h">This week</div>
      <div className="nt-list">
        <TabLikeRow icon={<Flame size={18} aria-hidden="true" />} color="#ff9500" title="14-day streak" sub="You’re on fire" onClick={() => T(api, 'Streak')} />
      </div>
      <button type="button" className="nt-center-link hit-44" onClick={() => api.go('notif-types')}>See earlier activity</button>
    </div>
  );
}

export function NotifTypes({ api }: { api: Api }) {
  return (
    <div className="nt-page nt-tab">
      <Nav title="Activity" leftText="Back" right={<button type="button" className="nt-nav-link hit-44" onClick={() => T(api, 'All caught up')}>Mark all read</button>} onBack={api.back} />
      <div className="nt-list nt-list-top">
        <TabLikeRow
          icon={<UserCheck size={18} aria-hidden="true" />} color="#1fa855"
          title="Zainab wants to connect with you" sub="Accept · Decline" right="2m"
          onClick={() => T(api, 'Connection request from Zainab')}
        />
        <TabLikeRow
          icon={<CalendarDays size={18} aria-hidden="true" />} color="#ff9500"
          title="CSC 301 moved to LT5 · 10:00" sub="Class moved" right="20m"
          onClick={() => T(api, 'Class detail')}
        />
        <TabLikeRow
          icon={<UserCheck size={18} aria-hidden="true" />} color="#007aff"
          title="Amina invited you to ‘Hostel A Crew’" sub="Join · Ignore" right="1h"
          onClick={() => T(api, 'Group invitation')}
        />
        <TabLikeRow
          icon={<Cpu size={18} aria-hidden="true" />} color="#5856d6"
          title="Daily Drop is live" sub="Play now" right="2h"
          onClick={() => T(api, 'Daily Drop is off at launch')}
        />
        <TabLikeRow
          icon={<ShieldCheck size={18} aria-hidden="true" />} color="#ff3b30"
          title="Your post was removed" sub="Why? · Appeal" right="3h"
          onClick={() => T(api, 'Post removed · explanation')}
        />
        <TabLikeRow
          icon={<BadgeCheck size={18} aria-hidden="true" />} color="#1fa855"
          title="Your account is approved" sub="Welcome to GSU Connect" right="1d"
          onClick={() => T(api, 'Welcome')}
        />
      </div>
    </div>
  );
}

export function NotifRowsMore({ api }: { api: Api }) {
  return (
    <div className="nt-page nt-tab">
      <Nav title="Notifications" right={<button type="button" className="nt-nav-link hit-44" onClick={() => T(api, 'All caught up')}>Mark all read</button>} onBack={api.back} />
      <div className="nt-list nt-list-top">
        <TabLikeRow icon={<MessageCircle size={18} aria-hidden="true" />} color="#007aff" title="Hauwa replied to your comment" sub="“Same here!” · 4m" onClick={() => T(api, 'Comment opens')} />
        <TabLikeRow icon={<UserCheck size={18} aria-hidden="true" />} color="#34c759" title="Chidi asked you to vouch for him" sub="Tap to answer · 20m" onClick={() => api.go('vouch-request')} />
        <TabLikeRow icon={<CalendarDays size={18} aria-hidden="true" />} color="#ff3b30" title="Faculty Week Night starts in 1 hour" sub="Main Auditorium · 1h" onClick={() => T(api, 'Event detail')} />
        <TabLikeRow icon={<FileText size={18} aria-hidden="true" />} color="#ff9500" title="Assignment 2 is due tomorrow" sub="CSC 301 · 3h" onClick={() => T(api, 'Deadline detail')} />
        <TabLikeRow icon={<ShieldCheck size={18} aria-hidden="true" />} color="#5856d6" title="Your report was reviewed" sub="We removed the post · 1d" onClick={() => T(api, 'Report result')} />
        <TabLikeRow icon={<BadgeCheck size={18} aria-hidden="true" />} color="#ffb340" title="You’re Verified" sub="Two classmates vouched · 2d" onClick={() => T(api, 'Profile')} />
        <TabLikeRow icon={<Car size={18} aria-hidden="true" />} color="#19a7b8" title="Sani wants to join your trip" sub="Gombe Town · Sat 9 AM · 3d" onClick={() => T(api, 'Trip requests · Rides is off at launch')} />
      </div>
    </div>
  );
}

export function NotifFilters({ api }: { api: Api }) {
  const [filter, setFilter] = useState('Official');
  const filters = ['All', 'Mentions', 'Official', 'Connects'];
  const cards: [string, string, string, string][] = [
    ['Registry', 'Hostel allocation closes Friday 5 PM', '2h', '#c98a00'],
    ['Bursary', 'Clearance deadline extended to 20 March', '1d', '#c98a00'],
    ['ICT', 'Portal maintenance Saturday 2–4 AM', '2d', '#c98a00'],
  ];
  return (
    <div className="nt-page nt-tab">
      <Nav title="Notifications" onBack={api.back} />
      <div className="nt-chips" role="tablist">
        {filters.map((f) => (
          <button key={f} type="button" role="tab" aria-selected={filter === f} className={`nt-chip hit-44${filter === f ? ' on' : ''}`} onClick={() => setFilter(f)}>{f}</button>
        ))}
      </div>
      <div className="nt-list nt-list-top">
        {cards.map(([office, text, time]) => (
          <button key={office} type="button" className="nt-official-card hit-44" onClick={() => T(api, `${office} notice`)}>
            <span className="nt-official-ico" aria-hidden="true"><LandmarkIcon size={18} /></span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className="nt-official-k">{office} · Official</span>
              <span className="nt-official-t">{text}</span>
            </span>
            <span className="nt-muted">{time}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function VouchRequest({ api }: { api: Api }) {
  return (
    <div className="nt-sheet-page">
      <div className="nt-sheet-scrim" aria-hidden="true" />
      <div className="nt-sheet nt-vouch-sheet" role="dialog" aria-modal="true" aria-label="Vouch request">
        <div className="nt-sheet-grab" aria-hidden="true" />
        <button type="button" className="nt-vouch-x hit-44" aria-label="Close" onClick={api.back}><X size={16} aria-hidden="true" /></button>
        <div className="nt-vouch-body">
          <Avatar name="Hauwa Yusuf" size={72} />
          <div className="nt-vouch-name">Hauwa Yusuf</div>
          <div className="nt-vouch-sub">Nursing Science · 400L · applying to join</div>
          <div className="nt-vouch-note">Do you know Hauwa as a GSU student? Vouching helps us approve her faster.</div>
          <div className="nt-vouch-actions">
            <Btn onClick={() => { T(api, 'Vouch sent'); api.go('notifs'); }}>Yes, vouch for her</Btn>
            <Btn v="gray" onClick={() => { T(api, 'Declined'); api.go('notifs'); }}>I don’t know her</Btn>
            <button type="button" className="nt-link-btn hit-44" onClick={() => T(api, 'Reported')}>Report this request</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function NotifsEmpty() {
  return (
    <div className="nt-page nt-tab nt-notif-page">
      <div className="nt-large-head">
        <div className="nt-large-t">Activity</div>
      </div>
      <div className="nt-empty-body">
        <span className="nt-empty-ico" aria-hidden="true"><BellOff size={30} /></span>
        <div className="nt-empty-t">All caught up</div>
        <div className="nt-empty-s">When people react, reply or the school posts something, you’ll see it here.</div>
      </div>
    </div>
  );
}

function LockBase({ time, children }: { time: string; children: React.ReactNode }) {
  return (
    <div className="nt-lock">
      <div className="nt-lock-bg" aria-hidden="true" />
      <div className="nt-lock-clock">
        <div className="nt-lock-date">Thursday 18 December</div>
        <div className="nt-lock-time">{time}</div>
      </div>
      <div className="nt-lock-stack">{children}</div>
    </div>
  );
}

export function LockScreen({ api }: { api: Api }) {
  return (
    <LockBase time="7:30">
      <button type="button" className="nt-lock-card hit-44" onClick={() => api.go('lockscreen-actions')}>
        <span className="nt-lock-ico" aria-hidden="true"><CalendarDays size={16} /></span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span className="nt-lock-h"><span>Class in 40 min</span><span className="nt-lock-when">now</span></span>
          <span className="nt-lock-b">CSC 301 · LT2 · Dr. Abdullahi. Tap to check in when you arrive.</span>
        </span>
      </button>
      <button type="button" className="nt-lock-card hit-44" onClick={() => T(api, 'Official notice')}>
        <span className="nt-lock-ico" aria-hidden="true"><CalendarDays size={16} /></span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span className="nt-lock-h"><span className="nt-lock-app">Registry</span><span className="nt-lock-when">2m</span></span>
          <span className="nt-lock-b">First semester exam timetable is out.</span>
        </span>
      </button>
      <button type="button" className="nt-lock-card hit-44" onClick={() => T(api, 'Streak')}>
        <span className="nt-lock-ico" aria-hidden="true"><CalendarDays size={16} /></span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span className="nt-lock-h"><span>Don’t lose your 14-day flame</span><span className="nt-lock-when">8:00 PM</span></span>
          <span className="nt-lock-b">Post a Moment today to keep your streak.</span>
        </span>
      </button>
    </LockBase>
  );
}

export function LockScreenActions({ api }: { api: Api }) {
  return (
    <LockBase time="7:30">
      <div className="nt-lock-card nt-lock-open">
        <span className="nt-lock-ico" aria-hidden="true"><CalendarDays size={16} /></span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span className="nt-lock-h"><span>Class in 40 min</span><span className="nt-lock-when">now</span></span>
          <span className="nt-lock-b">CSC 301 · LT2 · Dr. Abdullahi. Tap to check in when you arrive.</span>
        </span>
      </div>
      <div className="nt-lock-actions-row">
        <button type="button" className="nt-lock-act on hit-44" onClick={() => T(api, 'Checked in · needs class window and place')}><ScanQrCode size={16} aria-hidden="true" /> Check in</button>
        <button type="button" className="nt-lock-act hit-44" onClick={() => api.go('lock-snoozed')}><Timer size={16} aria-hidden="true" /> Snooze</button>
      </div>
    </LockBase>
  );
}

export function LockSnoozed({ api }: { api: Api }) {
  return (
    <LockBase time="7:31">
      <div className="nt-lock-card nt-lock-compact">
        <span className="nt-lock-ico" aria-hidden="true"><Timer size={16} /></span>
        <span style={{ flex: 1, minWidth: 0 }}><span className="nt-lock-h"><span>We’ll remind you at 7:41</span></span></span>
        <button type="button" className="nt-lock-undo hit-44" onClick={() => api.go('lockscreen-actions')}>Undo</button>
      </div>
    </LockBase>
  );
}

export function Widgets({ api }: { api: Api }) {
  return (
    <div className="nt-widget-home">
      <div className="nt-widget-status"><span>9:41</span><span className="nt-widget-sig" aria-hidden="true"><i /><i /><i /></span></div>
      <div className="nt-widgets-grid">
        <button type="button" className="nt-wgt nt-wgt-class hit-44" onClick={() => T(api, 'Next class opens')}>
          <span className="nt-wgt-k">Next class</span>
          <span className="nt-wgt-big">CSC 301</span>
          <span className="nt-wgt-s">LT2 · 8:00 AM</span>
          <span className="nt-wgt-foot">in 40 min</span>
        </button>
        <button type="button" className="nt-wgt nt-wgt-streak hit-44" onClick={() => T(api, 'Streak')}>
          <Flame size={26} style={{ color: '#ff9500' }} aria-hidden="true" />
          <span className="nt-wgt-big" style={{ color: '#111' }}>14</span>
          <span className="nt-wgt-s" style={{ color: '#6b6b6b' }}>day streak</span>
        </button>
        <button type="button" className="nt-wgt nt-wgt-drop hit-44" onClick={() => T(api, 'Daily Drop is off at launch')}>
          <span className="nt-wgt-row"><span className="nt-wgt-k">Daily Drop</span><Cpu size={22} aria-hidden="true" /></span>
          <span className="nt-wgt-big" style={{ fontSize: 26 }}>01:42:09</span>
          <span className="nt-wgt-s">until Gombe Trivia #42</span>
        </button>
      </div>
    </div>
  );
}

export function WidgetMore({ api }: { api: Api }) {
  return (
    <div className="nt-widget-home">
      <div className="nt-widget-status"><span>9:41</span><span className="nt-widget-sig" aria-hidden="true"><i /><i /><i /></span></div>
      <div className="nt-widgets-grid">
        <button type="button" className="nt-wgt nt-wgt-chats hit-44" onClick={() => T(api, 'Chats open')}>
          <span className="nt-wgt-row" style={{ color: '#6b6b6b' }}><span className="nt-wgt-k" style={{ color: '#6b6b6b' }}>Chats</span><span className="nt-wgt-badge">7</span></span>
          <span className="nt-wgt-chat"><Avatar name="Amina Bello" size={22} /><span><b>Amina</b><i>See you at 4!</i></span></span>
          <span className="nt-wgt-chat"><Avatar name="CSC 301" size={22} /><span><b>CSC 301</b><i>Assignment 2...</i></span></span>
          <span className="nt-wgt-chat"><Avatar name="Zainab Aliyu" size={22} /><span><b>Zainab</b><i>Voice note</i></span></span>
        </button>
        <button type="button" className="nt-wgt nt-wgt-checkin hit-44" onClick={() => T(api, 'Check-in opens when window is live')}>
          <ScanQrCode size={24} aria-hidden="true" />
          <span className="nt-wgt-big" style={{ fontSize: 18 }}>Check in now</span>
          <span className="nt-wgt-s">CSC 301 · LT2</span>
          <span className="nt-wgt-s">closes in 8 min</span>
        </button>
        <button type="button" className="nt-wgt nt-wgt-clash hit-44" onClick={() => T(api, 'Campus Clash is off at launch')}>
          <span className="nt-wgt-row"><span className="nt-wgt-k">Campus Clash</span><span className="nt-wgt-s" style={{ fontSize: 10 }}>Ends in 2d</span></span>
          {[['1', 'Computer Scie...', 78], ['2', 'Law', 52], ['3', 'Medicine', 36]].map(([n, label, w]) => (
            <span key={n} className="nt-clash-row">
              <span className="nt-clash-n">{n}</span>
              <span className="nt-clash-l">{label}</span>
              <span className="nt-clash-bar"><i style={{ width: `${w}%` }} /></span>
            </span>
          ))}
        </button>
      </div>
    </div>
  );
}

export function WidgetGallery({ api }: { api: Api }) {
  const [previews, setPreviews] = useState(false);
  const items: [React.ReactNode, string, string, string][] = [
    [<CalendarDays key="c" size={18} />, '#007aff', 'Next class', 'Small · Medium'],
    [<Flame key="f" size={18} />, '#ff9500', 'Streak', 'Small'],
    [<Cpu key="d" size={18} />, '#5856d6', 'Daily Drop', 'Medium'],
    [<MessageCircle key="m" size={18} />, '#34c759', 'Chats', 'Small · Medium · New'],
    [<Trophy key="t" size={18} />, '#ff9500', 'Campus Clash', 'Medium · New'],
  ];
  return (
    <div className="nt-page">
      <Nav title="Widgets" onBack={api.back} />
      <div className="nt-sec-h">Available widgets</div>
      <Rows>
        {items.map(([ico, color, title, sub]) => (
          <Row
            key={title}
            icon={() => <>{ico}</>}
            color={color}
            title={<span style={{ fontSize: 15, fontWeight: 500 }}>{title}</span>}
            sub={sub}
            chev
            onClick={() => { T(api, `${title} · long-press home screen, then +`); api.go(title === 'Next class' || title === 'Streak' ? 'widget' : 'widget-more'); }}
          />
        ))}
      </Rows>
      <div className="nt-sec-h">Privacy</div>
      <Rows>
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Show message previews on widgets</span>} right={<Toggle on={previews} onChange={setPreviews} label="Show message previews on widgets" />} staticRow />
      </Rows>
    </div>
  );
}
