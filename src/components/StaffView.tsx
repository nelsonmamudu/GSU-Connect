import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Archive,
  BadgeCheck,
  BarChart3,
  BellRing,
  BookOpen,
  Briefcase,
  Building2,
  CalendarCheck,
  CalendarDays,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  EyeOff,
  FileText,
  Folder,
  GraduationCap,
  Info,
  Megaphone,
  MessageCircle,
  MoreHorizontal,
  Paperclip,
  Phone,
  Pin,
  Plus,
  ScanQrCode,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Tag,
  UserCheck,
  Users,
} from 'lucide-react';
import type { AppUser } from '../types';
import { useToast } from './system/Toast';
import { useAndroidBack } from '../lib/backButton';
import { DUR, EASE, ST_MOTION_CSS, STAFF_PARENT, STAFF_STILL_SCREENS, STAFF_TAB_SCREENS, stRoute, type StaffScreenId } from '../lib/staffMotion';

export { STAFF_SCREEN_IDS, isStaffScreenId, readStaffDoor } from '../lib/staffMotion';
export type { StaffScreenId } from '../lib/staffMotion';

type Icon = React.ComponentType<{ size?: number; className?: string; strokeWidth?: number; 'aria-hidden'?: boolean | 'true' | 'false' }>;

interface Api {
  go: (id: StaffScreenId) => void;
  back: () => void;
  act: (msg: string) => void;
  external: (id: string, title: string) => void;
  user: AppUser;
  isStaff: boolean;
  roles: string[];
}

export interface StaffViewProps {
  screen: StaffScreenId;
  currentUser: AppUser;
  onNavigate: (screen: StaffScreenId) => void;
  onClose: () => void;
  /** True when the signed-in account holds a staff role (role tools is hidden for students). */
  staffAccess: boolean;
  /** Roles and grants the signed-in account holds (for the Role tools cards). */
  staffRoles?: string[];
  onOpenAdminPanel?: () => void;
  /** Opens an existing app screen outside chapter 20; returns true when handled. */
  onOpenExternal?: (id: string) => boolean;
}

/* ------------------------------------------------------------------ */
/* Small shared pieces (all classes live in ST_MOTION_CSS)             */
/* ------------------------------------------------------------------ */

const AV = [
  'linear-gradient(135deg,#5b8def,#2f5bd3)',
  'linear-gradient(135deg,#f2994a,#eb5757)',
  'linear-gradient(135deg,#27ae60,#0e7a45)',
  'linear-gradient(135deg,#9b51e0,#5b2ea6)',
  'linear-gradient(135deg,#00b4db,#0083b0)',
  'linear-gradient(135deg,#f2c94c,#f2994a)',
  'linear-gradient(135deg,#eb5757,#b02a2a)',
];

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] ?? '' : '';
  return (first + last).toUpperCase();
}

function avatarBg(name: string): string {
  let n = 0;
  for (let i = 0; i < name.length; i += 1) n = (n * 31 + name.charCodeAt(i)) % 997;
  return AV[n % AV.length];
}

function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span
      className="st-av"
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36), background: avatarBg(name) }}
    >
      {initialsOf(name)}
    </span>
  );
}

function Nav({
  title,
  sub,
  onBack,
  right,
  leftText,
}: {
  title: string;
  sub?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  leftText?: string;
}) {
  return (
    <div className="st-nav">
      <div className="st-nav-l">
        {leftText ? (
          <button type="button" className="st-text-btn st-press hit-44" onClick={onBack}>
            {leftText}
          </button>
        ) : onBack ? (
          <button type="button" className="st-back st-press hit-44" aria-label="Back" onClick={onBack}>
            <ChevronLeft size={28} strokeWidth={2.6} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <div className="st-nav-c" aria-hidden="true">
        <div className="st-nav-t">{title}</div>
        {sub ? <div className="st-nav-s">{sub}</div> : null}
      </div>
      <div className="st-nav-r">{right}</div>
    </div>
  );
}

function Rows({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`st-rows ${className}`}>{children}</div>;
}

interface RowProps {
  icon?: Icon;
  color?: string;
  title: React.ReactNode;
  sub?: React.ReactNode;
  right?: React.ReactNode;
  chev?: boolean;
  onClick?: () => void;
  staticRow?: boolean;
  danger?: boolean;
  avatar?: React.ReactNode;
  toggleOn?: boolean;
  onToggle?: (next: boolean) => void;
}

function Row({
  icon: IconComp,
  color,
  title,
  sub,
  right,
  chev,
  onClick,
  staticRow,
  danger,
  avatar,
  toggleOn,
  onToggle,
}: RowProps) {
  const body = (
    <>
      {IconComp ? (
        <span className="st-ico" style={{ background: color ?? 'var(--st-acc)' }} aria-hidden="true">
          <IconComp size={18} strokeWidth={2.2} aria-hidden="true" />
        </span>
      ) : null}
      {avatar}
      <span className="st-row-b">
        <span className={`st-row-t${danger ? ' danger' : ''}`} style={{ display: 'block' }}>
          {title}
        </span>
        {sub ? (
          <span className="st-row-s" style={{ display: 'block' }}>
            {sub}
          </span>
        ) : null}
      </span>
    </>
  );
  if (onToggle) {
    return (
      <div className="st-row st-static">
        {onClick ? (
          <button type="button" className="st-row-main hit-44" onClick={onClick}>
            {body}
            <span className="st-row-r">{right}</span>
            {chev ? <ChevronRight size={18} strokeWidth={2.6} className="st-chev" aria-hidden="true" /> : null}
          </button>
        ) : (
          <span className="st-row-main hit-44">
            {body}
            <span className="st-row-r">{right}</span>
          </span>
        )}
        <Toggle on={Boolean(toggleOn)} onChange={onToggle} label={typeof title === 'string' ? title : 'Toggle'} />
      </div>
    );
  }
  if (onClick) {
    return (
      <button type="button" className={`st-row hit-44${staticRow ? ' st-static' : ''}`} onClick={onClick}>
        {body}
        {right ? <span className="st-row-r">{right}</span> : null}
        {chev ? <ChevronRight size={18} strokeWidth={2.6} className="st-chev" aria-hidden="true" /> : null}
      </button>
    );
  }
  return (
    <div className={`st-row${staticRow ? ' st-static' : ''}`}>
      {body}
      {right ? <span className="st-row-r">{right}</span> : null}
      {chev ? <ChevronRight size={18} strokeWidth={2.6} className="st-chev" aria-hidden="true" /> : null}
    </div>
  );
}

function Badge({ children, tone = 'acc' }: { children: React.ReactNode; tone?: 'acc' | 'gold' | 'red' | 'indigo' | 'gray' | 'blue' | 'pink' }) {
  return <span className={`st-badge ${tone}`}>{children}</span>;
}

function Btn({
  children,
  v = 'fill',
  size,
  onClick,
  disabled,
  icon: IconComp,
}: {
  children: React.ReactNode;
  v?: 'fill' | 'tint' | 'gray' | 'plain' | 'danger' | 'dangerFill';
  size?: 'sm' | 'md';
  onClick?: () => void;
  disabled?: boolean;
  icon?: Icon;
}) {
  return (
    <button
      type="button"
      className={`st-btn ${v}${size ? ` ${size}` : ''} st-press hit-44`}
      onClick={onClick}
      disabled={disabled}
    >
      {IconComp ? <IconComp size={size === 'sm' ? 15 : 20} strokeWidth={2.4} aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (next: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`st-toggle hit-44${on ? ' on' : ''}`}
      onClick={() => onChange(!on)}
    >
      <span className="st-toggle-k" aria-hidden="true" />
    </button>
  );
}

function Field({
  label,
  value,
  icon: IconComp,
  focus,
  children,
}: {
  label?: string;
  value?: string;
  icon?: Icon;
  focus?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div>
      {label ? <div className="st-field-label">{label}</div> : null}
      <div className={`st-field${focus ? ' focus' : ''}`}>
        {IconComp ? <IconComp size={20} aria-hidden="true" /> : null}
        <div className="st-field-v">
          {children ?? value}
          {focus ? <span className="st-caret" aria-hidden="true" /> : null}
        </div>
      </div>
    </div>
  );
}

function Sheet({
  title,
  onClose,
  children,
  tall,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  tall?: boolean;
}) {
  return (
    <div className="st-sheet-wrap" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="st-scrim hit-44" aria-label="Close" onClick={onClose} />
      <div className={`st-sheet${tall ? ' st-sheet-tall' : ''}`}>
        <div className="st-sheet-grab" aria-hidden="true" />
        <div className="st-sheet-h">
          <span className="st-sheet-t">{title}</span>
          <button type="button" className="st-sheet-x st-press hit-44" aria-label="Close" onClick={onClose}>
            <span className="st-sheet-close" aria-hidden="true" />
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="st-sheet-body">{children}</div>
      </div>
    </div>
  );
}

function Modal({
  title,
  msg,
  actions,
}: {
  title: string;
  msg?: string;
  actions: { t: string; onClick: () => void; danger?: boolean }[];
}) {
  return (
    <div className="st-modal-wrap" role="dialog" aria-modal="true" aria-label={title}>
      <div className="st-modal">
        <div className="st-modal-t">{title}</div>
        {msg ? <div className="st-modal-m">{msg}</div> : null}
        <div className="st-modal-a">
          {actions.map((a, i) => (
            <Btn key={a.t} v={a.danger ? 'dangerFill' : i === 0 ? 'fill' : 'gray'} size="md" onClick={a.onClick}>
              {a.t}
            </Btn>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Count-up that runs once (Quiet: charts draw once, max 320 ms); reduced jumps to the end. */
function useTicker(target: number, ms: number): number {
  const [value, setValue] = useState(target);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduce =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.getAttribute('data-reduce-motion') === 'true';
    if (reduce || ms <= 0) {
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      setValue(Math.round(target * t));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    setValue(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return value;
}

/** Bars fill once on mount (Quiet tier, capped at 320 ms). */
function BarFill({ pct, color }: { pct: number; color?: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;
    const reduce =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.getAttribute('data-reduce-motion') === 'true';
    if (reduce) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR.quick, easing: EASE.standard, fill: 'none' });
      return;
    }
    el.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
      duration: DUR.smooth,
      easing: EASE.standard,
      fill: 'backwards',
    });
  }, [pct]);
  return <span ref={ref} className="st-bar-fill" style={{ width: `${pct}%`, background: color }} aria-hidden="true" />;
}

/* ------------------------------------------------------------------ */
/* The 26 screens                                                      */
/* ------------------------------------------------------------------ */

const CLASSES = [
  { code: 'CSC 301', name: 'Operating Systems', students: 128, slot: 'Thu 8:00', studentsLong: 142 },
  { code: 'CSC 205', name: 'Data Structures', students: 96, slot: 'Tue 10:00', studentsLong: 96 },
];

function LectHome({ api }: { api: Api }) {
  const lecturer = api.user.fullName || 'Dr. Emeka Okafor';
  const dept = api.user.department || 'Computer Science';
  return (
    <div className="st-page st-tab">
      <div className="st-large">
        <div>
          <div className="st-large-t">Teaching</div>
          <div className="st-large-s">{lecturer} · {dept}</div>
        </div>
      </div>
      <button type="button" className="st-hero st-press hit-44" onClick={() => api.external('checkin-lecturer-start', 'Start attendance')}>
        <span className="st-hero-ico" aria-hidden="true">
          <ScanQrCode size={26} aria-hidden="true" />
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span className="st-hero-t" style={{ display: 'block' }}>Start attendance</span>
          <span className="st-hero-s" style={{ display: 'block' }}>CSC 301 · LT2 · 8:00 AM</span>
        </span>
        <ChevronRight size={20} aria-hidden="true" />
      </button>
      <div className="st-group">
        <div className="st-group-h">My classes</div>
        <Rows>
          <Row
            icon={Users}
            color="#007aff"
            title="CSC 301"
            sub="128 students"
            chev
            onClick={() => api.external('chat-course', 'Campus')}
          />
          <Row icon={Users} color="#34c759" title="CSC 205" sub="96 students" chev onClick={() => api.go('my-classes')} />
        </Rows>
      </div>
      <div className="st-group">
        <div className="st-group-h">Tools</div>
        <Rows>
          <Row icon={Megaphone} color="#f5a300" title="Post announcement" chev onClick={() => api.go('office-post')} />
          <Row icon={Send} color="#8e8e93" title="Sent announcements" right="12" chev onClick={() => api.go('announce-sent')} />
          <Row icon={BarChart3} color="#5856d6" title="Question poll" chev onClick={() => api.go('class-poll')} />
          <Row icon={Clock} color="#ff9500" title="Office hours" chev onClick={() => api.go('office-hours')} />
        </Rows>
      </div>
      <div className="st-group">
        <Rows>
          <Row
            icon={MessageCircle}
            color="#007aff"
            title="Student questions"
            right={<Badge tone="red">2</Badge>}
            chev
            onClick={() => api.external('lect-questions', 'Student questions')}
          />
          <Row icon={BadgeCheck} color="#34c759" title="Mark answers and files" chev onClick={() => api.go('lect-mark-correct')} />
        </Rows>
      </div>
    </div>
  );
}

function RoleTools({ api }: { api: Api }) {
  const cards: { icon: Icon; color: string; title: string; sub: string; to: string; roles: string[] }[] = [
    { icon: GraduationCap, color: '#007aff', title: 'Class rep', sub: 'Approve classmates · post to class · attendance', to: 'classrep-home', roles: ['class_rep'] },
    { icon: BookOpen, color: '#f5a300', title: 'Lecturer', sub: 'My classes · check-in · announcements · questions', to: 'lect-home', roles: ['lecturer'] },
    { icon: Building2, color: '#00875a', title: 'Office', sub: 'Notices · requests · lost & found', to: 'office-home', roles: ['office_staff', 'org_lead'] },
    { icon: BarChart3, color: '#19a7b8', title: 'Management', sub: 'Campus insights · emergency broadcast', to: 'mgmt-insights', roles: ['faculty_admin', 'dept_admin', 'institution_admin', 'founder'] },
    { icon: ShieldAlert, color: '#ff3b30', title: 'Moderator', sub: 'Reports waiting for your vote', to: 'mod-home', roles: ['moderator'] },
    { icon: Settings, color: '#5856d6', title: 'Admin', sub: 'Full console', to: 'admin-dashboard', roles: ['admin', 'founder'] },
  ];
  const open = (to: string) => {
    if (to === 'classrep-home' || to === 'lect-home' || to === 'notice-create') {
      api.go(to);
      return;
    }
    if (to === 'admin-dashboard' && api.external(to, 'Admin console')) return;
    api.external(to, to);
  };
  return (
    <div className="st-page st-tab">
      <Nav title="Role tools" onBack={api.back} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '0 16px' }}>
        {cards.map((c) => {
          const Ico = c.icon;
          const held = c.roles.some((r) => api.roles.includes(r));
          if (!held) {
            return (
              <div key={c.title} className="st-rolecard st-rolecard-off" aria-disabled="true">
                <span className="st-role-ico" style={{ background: c.color }} aria-hidden="true">
                  <Ico size={24} aria-hidden="true" />
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span className="st-role-t" style={{ display: 'block' }}>{c.title}</span>
                  <span className="st-role-s" style={{ display: 'block' }}>{c.sub}</span>
                  <span className="st-role-off" style={{ display: 'block' }}>Request access</span>
                </span>
              </div>
            );
          }
          return (
            <button key={c.title} type="button" className="st-rolecard st-press hit-44" onClick={() => open(c.to)}>
              <span className="st-role-ico" style={{ background: c.color }} aria-hidden="true">
                <Ico size={24} aria-hidden="true" />
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span className="st-role-t" style={{ display: 'block' }}>{c.title}</span>
                <span className="st-role-s" style={{ display: 'block' }}>{c.sub}</span>
              </span>
              <ChevronRight size={18} className="st-chev" aria-hidden="true" />
            </button>
          );
        })}
        {!api.isStaff ? (
          <div className="st-note fill">
            Role tools appear here for accounts that hold a staff role. This account is a student account.
          </div>
        ) : null}
      </div>
    </div>
  );
}

function ClassrepHome({ api }: { api: Api }) {
  return (
    <div className="st-page st-tab">
      <Nav title="CSC 200L · Class rep" onBack={api.back} />
      <div className="st-stats">
        <div className="st-stat">
          <div className="st-stat-l">Waiting</div>
          <div className="st-stat-v" style={{ color: 'var(--st-orange)' }}>6</div>
        </div>
        <div className="st-stat">
          <div className="st-stat-l">Class size</div>
          <div className="st-stat-v">84</div>
        </div>
      </div>
      <div className="st-group">
        <Rows>
          <Row
            icon={UserCheck}
            color="#ff9500"
            title="Classmates waiting"
            right={<Badge tone="red">6</Badge>}
            chev
            onClick={() => api.go('classrep-approvals')}
          />
          <Row icon={Megaphone} color="#f5a300" title="Post to class" sub="See who read it" chev onClick={() => api.go('classrep-post')} />
          <Row icon={CalendarCheck} color="#ff2d55" title="Class attendance" chev onClick={() => api.external('checkin-summary', 'Class attendance')} />
          <Row icon={Tag} color="#34c759" title="Invite codes" chev onClick={() => api.external('admin-invites', 'Invite codes')} />
          <Row icon={ShieldAlert} color="#5856d6" title="Look after the class group" chev onClick={() => api.go('class-moderate')} />
        </Rows>
      </div>
    </div>
  );
}

function ClassModerate({ api }: { api: Api }) {
  return (
    <div className="st-page">
      <Nav title="Moderate" onBack={api.back} />
      <div className="st-card">
        <div className="st-card-title" style={{ marginTop: 0 }}>Sani Garba · CSC 301 class</div>
        <div className="st-card-sub">“who else is wasting time in this class”</div>
      </div>
      <div className="st-rows" style={{ marginTop: 12 }}>
        <Row staticRow title="Posted" right={<span style={{ fontSize: 15, color: 'var(--st-ink)' }}>Today 10:12</span>} />
        <Row staticRow title="Reports" right={<span style={{ fontSize: 15, color: 'var(--st-ink)' }}>2</span>} />
      </div>
      <div className="st-foot">
        <Btn v="dangerFill" onClick={() => api.act('Message removed')}>Remove message</Btn>
        <Btn v="gray" onClick={() => api.act('Sani can’t write until tomorrow')}>Pause Sani for 1 day</Btn>
        <Btn v="gray" onClick={() => api.act('Sent to moderators')}>Report to moderators</Btn>
      </div>
    </div>
  );
}

function ClassrepApprovals({ api }: { api: Api }) {
  const [done, setDone] = useState<Record<string, string>>({});
  return (
    <div className="st-page">
      <Nav title="CSC 300L · sign-ups" onBack={api.back} />
      <div className="st-card">
        <div className="st-card-title" style={{ marginTop: 0 }}>4 classmates waiting</div>
        <div className="st-card-sub">Only your class is shown. The admin sees everyone.</div>
      </div>
      <div className="st-rows" style={{ marginTop: 12 }}>
        <Row
          staticRow
          avatar={<Avatar name="Zainab Aliyu" />}
          title="Zainab Aliyu"
          sub="Vouched by Hauwa · ID uploaded"
          right={
            <Btn
              size="sm"
              v={done.zainab === 'ok' ? 'gray' : 'fill'}
              onClick={() => {
                setDone((d) => ({ ...d, zainab: 'ok' }));
                api.act('Approved');
              }}
            >
              {done.zainab === 'ok' ? 'Approved' : 'Approve'}
            </Btn>
          }
        />
        <Row
          staticRow
          avatar={<Avatar name="Blessing Eze" />}
          title="Blessing Eze"
          sub="No proof yet"
          right={
            <Btn
              size="sm"
              v="gray"
              onClick={() => {
                setDone((d) => ({ ...d, blessing: 'admin' }));
                api.act('Sent to admin');
              }}
            >
              {done.blessing === 'admin' ? 'Sent' : 'Ask admin'}
            </Btn>
          }
        />
      </div>
      <div className="st-foot">
        <Btn onClick={() => api.act('3 approved')}>Approve all with proof</Btn>
      </div>
    </div>
  );
}

function ClassrepPost({ api }: { api: Api }) {
  const [pin, setPin] = useState(true);
  return (
    <div className="st-page">
      <Nav title="Post to class" onBack={api.back} />
      <div className="st-card">
        <div className="st-card-title" style={{ marginTop: 0 }}>CSC 300L · Mass Communication</div>
        <div className="st-card-sub">142 students will see this</div>
      </div>
      <div className="st-quote">
        <div className="st-quote-w">Preview</div>
        Test moved to Monday 9 AM, LT2. Bring ID. — Amina (class rep)
      </div>
      <div className="st-toggle-row">
        <span>Pin to top for 48 hours</span>
        <Toggle on={pin} onChange={setPin} label="Pin to top for 48 hours" />
      </div>
      <div style={{ margin: '12px 20px 0', fontSize: 13, color: 'var(--st-l2)' }}>
        After posting: Seen by 96 · Not yet 46{' '}
        <button type="button" className="st-text-btn st-press hit-44" style={{ fontSize: 13, fontWeight: 600, minHeight: 0 }} onClick={() => api.go('office-readcounts')}>
          see names
        </button>
      </div>
      <div className="st-foot">
        <Btn onClick={() => api.go('office-readcounts')}>Post to class</Btn>
      </div>
    </div>
  );
}

function AmbassadorCodes({ api }: { api: Api }) {
  const [codes, setCodes] = useState([
    { code: 'GSU7K2', joined: 3, stopped: false },
    { code: 'GSU9X4', joined: 1, stopped: false },
  ]);
  const [confirm, setConfirm] = useState<string | null>(null);
  return (
    <div className="st-page">
      <Nav title="Ambassador" onBack={api.back} />
      <div className="st-card">
        <div className="st-card-title" style={{ marginTop: 0 }}>{14 + (codes.length - 2)} of 20 codes left</div>
        <div className="st-card-sub">Refreshes Monday 8:00 AM</div>
      </div>
      <div className="st-rows" style={{ marginTop: 12 }}>
        <Row staticRow title="Joined this week" right={<span style={{ fontSize: 15, color: 'var(--st-ink)' }}>6</span>} />
        <Row staticRow title="Waiting for approval" right={<span style={{ fontSize: 15, color: 'var(--st-ink)' }}>2</span>} />
        <Row staticRow title="Stopped" right={<span style={{ fontSize: 15, color: 'var(--st-ink)' }}>1</span>} />
      </div>
      <div className="st-rows" style={{ marginTop: 12 }}>
        {codes.map((c) => (
          <Row
            key={c.code}
            staticRow
            icon={Tag}
            title={c.code}
            sub={c.stopped ? 'stopped' : `${c.joined} joined`}
            right={
              c.stopped ? (
                <span style={{ fontSize: 14, color: 'var(--st-l2)' }}>Stopped</span>
              ) : (
                <button
                  type="button"
                  className="st-text-btn st-press hit-44"
                  style={{ color: 'var(--st-red)', fontSize: 16 }}
                  onClick={() => setConfirm(c.code)}
                >
                  Stop
                </button>
              )
            }
          />
        ))}
      </div>
      <div className="st-foot">
        <Btn
          onClick={() => {
            setCodes((list) => [...list, { code: 'GSU5M8', joined: 0, stopped: false }]);
            api.act('Code GSU5M8 created');
          }}
        >
          Make a new code
        </Btn>
      </div>
      {confirm ? (
        <Modal
          title={`Stop code ${confirm}?`}
          msg="Students who already joined keep their accounts. The code stops working now."
          actions={[
            {
              t: 'Stop code',
              danger: true,
              onClick: () => {
                setCodes((list) => list.map((c) => (c.code === confirm ? { ...c, stopped: true } : c)));
                setConfirm(null);
                api.act('Code stopped');
              },
            },
            { t: 'Cancel', onClick: () => setConfirm(null) },
          ]}
        />
      ) : null}
    </div>
  );
}

function OfficeHours({ api }: { api: Api }) {
  const [booked, setBooked] = useState<Record<string, boolean>>({ ibrahim: true, chidi: true });
  return (
    <div className="st-page">
      <Nav title="Office hours" onBack={api.back} />
      <div className="st-card">
        <div className="st-card-title" style={{ marginTop: 0 }}>Tue &amp; Thu · 2:00 – 4:00 PM</div>
        <div className="st-card-sub">Room 14, Computer Science block</div>
      </div>
      <div className="st-rows" style={{ marginTop: 12 }}>
        <Row
          staticRow
          avatar={<Avatar name="Ibrahim Musa" size={36} />}
          title="2:00 · Ibrahim M."
          sub="Question about project"
          right={
            booked.ibrahim ? (
              <button
                type="button"
                className="st-text-btn st-press hit-44"
                style={{ color: 'var(--st-red)', fontSize: 16 }}
                onClick={() => {
                  setBooked((b) => ({ ...b, ibrahim: false }));
                  api.act('Booking cancelled');
                }}
              >
                Cancel
              </button>
            ) : (
              <span style={{ fontSize: 14, color: 'var(--st-l2)' }}>Open</span>
            )
          }
        />
        <Row
          staticRow
          avatar={<Avatar name="Chidi Okafor" size={36} />}
          title="2:15 · Chidi O."
          sub="Past question help"
        />
        <Row staticRow icon={Plus} title="2:30 · open slot" />
      </div>
      <div className="st-foot">
        <Btn onClick={() => api.act('Opening editor…')}>Change office hours</Btn>
      </div>
    </div>
  );
}

function LectAnswer({ api }: { api: Api }) {
  const [publicAnswer, setPublicAnswer] = useState(true);
  const [answer, setAnswer] = useState('Yes. Chapters 3 to 5, and the scheduling lab.');
  const [ta, setTa] = useState('Not assigned');
  return (
    <div className="st-page">
      <Nav title="Student question" onBack={api.back} />
      <div className="st-card">
        <div className="st-card-title" style={{ marginTop: 0 }}>“Is chapter 5 in the test?”</div>
        <div className="st-card-sub">From Ibrahim Musa · CSC 301 · 2h ago</div>
      </div>
      <div className="st-quote">
        <div className="st-quote-w">Your answer</div>
        <textarea
          className="st-area"
          style={{ height: 44, minHeight: 0, boxShadow: 'none', background: 'transparent', padding: 0, overflow: 'hidden', resize: 'none' }}
          aria-label="Your answer"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
        />
      </div>
      <div className="st-toggle-row">
        <span>Make answer public to the class</span>
        <Toggle on={publicAnswer} onChange={setPublicAnswer} label="Make answer public to the class" />
      </div>
      <div className="st-group" style={{ marginTop: 12 }}>
        <Rows>
          <Row
            icon={Users}
            color="#8e8e93"
            title="Assign to a TA"
            sub={ta}
            onClick={() => {
              setTa('Assigned to Mr. Bala');
              api.act('Assigned to a TA');
            }}
          />
        </Rows>
      </div>
      <div className="st-foot">
        <Btn
          onClick={() => api.act('Answer sent')}
          disabled={answer.trim().length === 0}
        >
          Send answer
        </Btn>
        <Btn v="gray" onClick={() => api.act('Question closed')}>Mark closed</Btn>
      </div>
    </div>
  );
}

function PollNew({ api }: { api: Api }) {
  const options: [string, number][] = [
    ['Scheduling', 48],
    ['Memory management', 35],
    ['File systems', 17],
  ];
  return (
    <div className="st-page">
      <Nav title="New class poll" onBack={api.back} />
      <div className="st-card">
        <div className="st-card-title" style={{ marginTop: 0 }}>Which topic should we revise?</div>
        <div className="st-card-sub">Open for 5 minutes · CSC 301 · live</div>
      </div>
      <div className="st-rows" style={{ marginTop: 12 }}>
        {options.map(([label, pct]) => (
          <Row
            key={label}
            staticRow
            title={label}
            right={<span style={{ fontWeight: 700, color: 'var(--st-l2)' }}>{pct}%</span>}
          />
        ))}
      </div>
      <div className="st-foot">
        <Btn onClick={() => api.act('Poll is live')}>Start poll</Btn>
        <Btn v="danger" onClick={() => api.act('Poll ended')}>End poll now</Btn>
      </div>
    </div>
  );
}

interface AnswerItem {
  name: string;
  text: string;
  meta: string;
  mark: 'correct' | 'wrong' | null;
  note?: string;
}

function LectMarkCorrect({ api }: { api: Api }) {
  const [items, setItems] = useState<AnswerItem[]>([
    {
      name: 'Amina Bello',
      text: 'A semaphore is a counter that lets only one process enter the critical section at a time. wait() blocks while the count is 0; signal() releases it.',
      meta: 'Posted 3 days ago · 24 helpful',
      mark: 'correct',
    },
    {
      name: 'Blessing Eze',
      text: 'It stops processes from running at the same time so there is no race.',
      meta: 'Posted yesterday · 2 helpful',
      mark: null,
    },
    {
      name: 'Chidi Okafor',
      text: 'Use a mutex lock. Semaphore is the same thing.',
      meta: 'Posted 2 h ago · 0 helpful',
      mark: null,
    },
  ]);
  const [wrongFor, setWrongFor] = useState<number | null>(null);
  const [wrongNote, setWrongNote] = useState('');
  const setMark = (i: number, mark: AnswerItem['mark'], note?: string) =>
    setItems((list) => list.map((it, idx) => (idx === i ? { ...it, mark, note: note ?? it.note } : it)));
  const sorted = [...items.keys()].sort((a, b) => Number(items[b].mark === 'correct') - Number(items[a].mark === 'correct'));
  return (
    <div className="st-page">
      <Nav title="CSC 301 · 2023 Q3" sub="Lecturer view" onBack={api.back} />
      <div className="st-card" style={{ marginLeft: 16, marginRight: 16, marginBottom: 12 }}>
        <div style={{ fontSize: 15, lineHeight: 1.3 }}>
          <b>Q3.</b> Explain how a semaphore prevents a race condition.
        </div>
      </div>
      {sorted.map((i) => {
        const it = items[i];
        return (
          <div key={it.name} className="st-answer">
            <div className="st-answer-h">
              <Avatar name={it.name} size={28} />
              <span className="st-answer-n">{it.name}</span>
              {it.mark === 'correct' ? (
                <span style={{ marginLeft: 'auto' }}>
                  <Badge tone="acc">
                    <Check size={11} aria-hidden="true" /> Correct
                  </Badge>
                </span>
              ) : null}
              {it.mark === 'wrong' ? (
                <span style={{ marginLeft: 'auto' }}>
                  <Badge tone="red">Needs a note</Badge>
                </span>
              ) : null}
            </div>
            <div className="st-answer-b">{it.text}</div>
            <div className="st-answer-m">{it.meta}</div>
            {it.note ? <div className="st-answer-note">Lecturer’s note: {it.note}</div> : null}
            <div className="st-answer-a">
              {it.mark ? (
                <Btn
                  size="sm"
                  v="gray"
                  onClick={() => {
                    setMark(i, null);
                    api.act('Mark removed');
                  }}
                >
                  Remove mark
                </Btn>
              ) : (
                <>
                  <Btn
                    size="sm"
                    onClick={() => {
                      setMark(i, 'correct');
                      api.act('Marked as correct. Students are told.');
                    }}
                  >
                    Mark correct
                  </Btn>
                  <Btn size="sm" v="gray" onClick={() => { setWrongFor(i); setWrongNote(''); }}>
                    Mark wrong
                  </Btn>
                </>
              )}
            </div>
          </div>
        );
      })}
      <button
        type="button"
        className="st-row st-press hit-44"
        style={{ margin: '4px 16px 0', width: 'calc(100% - 32px)', borderRadius: 18, background: 'var(--st-fill)', borderTop: 0, fontWeight: 600, fontSize: 15 }}
        onClick={() => api.go('lect-file-verify')}
      >
        <FileText size={19} aria-hidden="true" style={{ color: 'var(--st-acc)' }} />
        <span style={{ flex: 1 }}>Files waiting for your approval · 3</span>
        <ChevronRight size={17} strokeWidth={2.6} className="st-chev" aria-hidden="true" />
      </button>
      {wrongFor !== null ? (
        <Sheet
          title="Mark wrong"
          onClose={() => setWrongFor(null)}
        >
          <div className="st-field-label">One-line note shown under the answer</div>
          <input
            className="st-sheet-field"
            aria-label="One-line note shown under the answer"
            value={wrongNote}
            onChange={(e) => setWrongNote(e.target.value)}
            placeholder="What to fix?"
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}>
            <Btn
              onClick={() => {
                const i = wrongFor;
                setMark(i, 'wrong', wrongNote.trim() || 'Not quite — check the definition.');
                setWrongFor(null);
                api.act('Marked as wrong, with a note');
              }}
            >
              Send note
            </Btn>
            <Btn v="plain" onClick={() => setWrongFor(null)}>Cancel</Btn>
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}

function LectFileVerify({ api }: { api: Api }) {
  const [stamped, setStamped] = useState(false);
  return (
    <div className="st-page">
      <Nav title="Review file" onBack={api.back} />
      <div className="st-card" style={{ position: 'relative' }}>
        {stamped ? (
          <span className="st-stamp" aria-label="Approved">
            <Check size={18} strokeWidth={3} aria-hidden="true" />
          </span>
        ) : null}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="st-ico" style={{ background: '#ff3b30', width: 40, height: 40, flexBasis: 40, borderRadius: 12 }} aria-hidden="true">
            <FileText size={20} aria-hidden="true" />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 600 }}>CSC 301 · Scheduling notes.pdf</div>
            <div style={{ fontSize: 13, color: 'var(--st-l2)' }}>Uploaded by Ibrahim Musa · 1.2 MB · 14 pages</div>
          </div>
        </div>
        <div className="st-file-preview" aria-hidden="true" />
      </div>
      <div className="st-cap">Your decision</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '0 16px' }}>
        <Btn
          icon={BadgeCheck}
          onClick={() => {
            setStamped(true);
            api.act('Approved. The uploader is told.');
          }}
        >
          Approve as correct
        </Btn>
        <Btn v="gray" onClick={() => api.act('Note sent to the uploader')}>Ask for changes</Btn>
        <Btn v="danger" onClick={() => api.act('File hidden until fixed')}>Reject</Btn>
      </div>
    </div>
  );
}

function MyClasses({ api }: { api: Api }) {
  return (
    <div className="st-page">
      <Nav title="My classes" onBack={api.back} />
      <div className="st-card">
        <div className="st-card-title" style={{ marginTop: 0 }}>2 classes this semester</div>
      </div>
      <div className="st-rows" style={{ marginTop: 12 }}>
        <Row
          icon={BookOpen}
          title="CSC 301 · Operating Systems"
          sub="142 students · Thu 8:00"
          chev
          onClick={() => api.external('class-detail', 'Class page')}
        />
        <Row
          icon={BookOpen}
          color="var(--st-orange)"
          title="CSC 205 · Data Structures"
          sub="96 students · Tue 10:00"
          chev
          onClick={() => api.external('class-detail', 'Class page')}
        />
      </div>
      <div className="st-foot">
        <Btn onClick={() => api.act('Choose a file…')}>Upload a file to a class</Btn>
      </div>
    </div>
  );
}

function AnnounceSent({ api }: { api: Api }) {
  const sent = [
    { title: 'Test moved to Monday', sub: 'Read by 96 of 142 · 2h' },
    { title: 'Lab 3 is posted', sub: 'Read by 130 of 142 · 3d' },
  ];
  return (
    <div className="st-page">
      <Nav title="Sent announcements" onBack={api.back} />
      <div className="st-card">
        <div className="st-card-title" style={{ marginTop: 0 }}>3 sent this month</div>
      </div>
      <div className="st-rows" style={{ marginTop: 12 }}>
        {sent.map((s) => (
          <Row
            key={s.title}
            icon={Megaphone}
            color="var(--st-gold)"
            title={s.title}
            sub={s.sub}
            chev
            onClick={() => api.go('office-readcounts')}
          />
        ))}
      </div>
      <div className="st-foot">
        <Btn onClick={() => api.go('office-post')}>New announcement</Btn>
      </div>
    </div>
  );
}

const FACULTIES = ['Faculty of Science', 'Faculty of Law', 'Faculty of Management'];
const LEVELS = ['100L', '200L', '300L', '400L'];
const EXPIRY = ['1 day', '1 week', '20 Mar', 'Until I remove it'];

function NoticeAudience({ api }: { api: Api }) {
  const [faculty, setFaculty] = useState(FACULTIES[0]);
  const [level, setLevel] = useState('300L');
  const [expires, setExpires] = useState('20 Mar');
  const [picker, setPicker] = useState<'faculty' | 'level' | 'expires' | null>(null);
  const count = level === '300L' ? '1,240' : level === '200L' ? '1,380' : level === '100L' ? '1,510' : '1,104';
  return (
    <div className="st-page">
      <Nav title="Who gets it" onBack={api.back} />
      <div className="st-card">
        <div className="st-card-title" style={{ marginTop: 0 }}>{faculty} · {level}</div>
        <div className="st-card-sub">Reaches about {count} students</div>
      </div>
      <div className="st-rows" style={{ marginTop: 12 }}>
        <Row title="Faculty" right={<span style={{ fontSize: 15 }}>{faculty.replace('Faculty of ', '')}</span>} chev onClick={() => setPicker('faculty')} />
        <Row title="Level" right={<span style={{ fontSize: 15 }}>{level}</span>} chev onClick={() => setPicker('level')} />
        <Row title="Expires" right={<span style={{ fontSize: 15 }}>{expires}</span>} chev onClick={() => setPicker('expires')} />
      </div>
      <div className="st-quote">
        <div className="st-quote-w">Preview</div>
        Hostel allocation closes Friday 5 PM. Clear fees first.
      </div>
      <div className="st-foot">
        <Btn onClick={() => api.external('my-submissions', 'My submissions')}>Send</Btn>
      </div>
      {picker ? (
        <Sheet title={picker === 'faculty' ? 'Faculty' : picker === 'level' ? 'Level' : 'Expires'} onClose={() => setPicker(null)}>
          <div className="st-chips">
            {(picker === 'faculty' ? FACULTIES : picker === 'level' ? LEVELS : EXPIRY).map((opt) => {
              const active = picker === 'faculty' ? faculty === opt : picker === 'level' ? level === opt : expires === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  className={`st-chip st-press hit-44${active ? ' on' : ''}`}
                  onClick={() => {
                    if (picker === 'faculty') setFaculty(opt);
                    else if (picker === 'level') setLevel(opt);
                    else setExpires(opt);
                    setPicker(null);
                  }}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}

function OfficeRequestOpen({ api }: { api: Api }) {
  return (
    <div className="st-page">
      <Nav title="Request #2041" onBack={api.back} />
      <div className="st-card">
        <Badge tone="gold">Open</Badge>
        <div className="st-card-title">Hostel key replacement</div>
        <div className="st-card-sub">From Ibrahim Musa · 2 days ago</div>
      </div>
      <div className="st-quote">I lost my room key in Hostel B, Block 3. Please how do I get a new one?</div>
      <div className="st-note gold">
        <b>Internal note:</b> Check with the hostel manager first.
      </div>
      <details className="st-history">
        <summary className="st-history-sum">History</summary>
        <div className="st-history-b">
          Opened · 2 days ago · Ibrahim Musa
          <br />
          Assigned to Registry desk · 2 days ago
        </div>
      </details>
      <div className="st-foot">
        <Btn onClick={() => api.act('Reply sent')}>Reply</Btn>
        <Btn v="gray" onClick={() => api.act('Assigned to Mr. Bala')}>Assign</Btn>
        <Btn v="gray" onClick={() => api.act('Marked resolved')}>Close</Btn>
      </div>
    </div>
  );
}

function LostFoundAdmin({ api }: { api: Api }) {
  const [items, setItems] = useState([
    { id: 'backpack', title: 'Black backpack · Library 2F', sub: 'Found Mon', returned: false },
    { id: 'phone', title: 'Infinix phone', sub: 'Found Tue', returned: false },
  ]);
  const [giveBack, setGiveBack] = useState<string | null>(null);
  const [claimantId, setClaimantId] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [hoursOpen, setHoursOpen] = useState(false);
  const [newItem, setNewItem] = useState('');
  const [hours, setHours] = useState('8 AM – 10 PM');
  return (
    <div className="st-page">
      <Nav title="Lost and found" onBack={api.back} />
      <div className="st-card">
        <div className="st-card-title" style={{ marginTop: 0 }}>4 items waiting</div>
      </div>
      <div className="st-rows" style={{ marginTop: 12 }}>
        {items.map((it) => (
          <Row
            key={it.id}
            staticRow
            icon={it.id === 'backpack' ? Briefcase : Phone}
            color={it.id === 'backpack' ? 'var(--st-orange)' : 'var(--st-blue)'}
            title={it.title}
            sub={it.returned ? 'Returned' : it.sub}
            right={
              it.returned ? (
                <span style={{ fontSize: 14, color: 'var(--st-l2)' }}>Returned</span>
              ) : (
                <Btn size="sm" onClick={() => { setGiveBack(it.id); setClaimantId(''); }}>Give back</Btn>
              )
            }
          />
        ))}
        <Row
          staticRow
          icon={Clock}
          color="var(--st-green)"
          title="Library hours"
          right={<span style={{ fontSize: 15 }}>{hours}</span>}
          chev
          onClick={() => setHoursOpen(true)}
        />
      </div>
      <div className="st-foot">
        <Btn onClick={() => { setAddOpen(true); api.act('Opening camera…'); }}>Add a found item</Btn>
      </div>
      {giveBack ? (
        <Sheet title="Give it back" onClose={() => setGiveBack(null)}>
          <div className="st-field-label">Claimant’s student ID</div>
          <input
            className="st-sheet-field"
            aria-label="Claimant’s student ID"
            value={claimantId}
            onChange={(e) => setClaimantId(e.target.value)}
            placeholder="UG25/SCI/…"
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}>
            <Btn
              disabled={claimantId.trim().length === 0}
              onClick={() => {
                setItems((list) => list.map((i) => (i.id === giveBack ? { ...i, returned: true } : i)));
                setGiveBack(null);
                api.act('Marked returned');
              }}
            >
              Mark returned
            </Btn>
            <Btn v="plain" onClick={() => setGiveBack(null)}>Cancel</Btn>
          </div>
        </Sheet>
      ) : null}
      {addOpen ? (
        <Sheet title="Add a found item" onClose={() => setAddOpen(false)}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, borderRadius: 16, background: 'var(--st-fill)', padding: 14 }}>
            <Camera size={22} aria-hidden="true" style={{ color: 'var(--st-acc)' }} />
            <span style={{ fontSize: 14, color: 'var(--st-l2)' }}>Photo of the item (camera opens on the phone)</span>
          </div>
          <div className="st-field-label" style={{ marginTop: 12 }}>Description</div>
          <input
            className="st-sheet-field"
            aria-label="Description"
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            placeholder="What did you find, and where?"
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}>
            <Btn
              disabled={newItem.trim().length === 0}
              onClick={() => {
                setItems((list) => [...list, { id: `item-${list.length}`, title: newItem.trim(), sub: 'Found today', returned: false }]);
                setAddOpen(false);
                setNewItem('');
                api.act('Item listed');
              }}
            >
              Save item
            </Btn>
            <Btn v="plain" onClick={() => setAddOpen(false)}>Cancel</Btn>
          </div>
        </Sheet>
      ) : null}
      {hoursOpen ? (
        <Sheet title="Library hours" onClose={() => setHoursOpen(false)}>
          <div className="st-chips">
            {['8 AM – 6 PM', '8 AM – 10 PM', '9 AM – 8 PM'].map((h) => (
              <button
                key={h}
                type="button"
                className={`st-chip st-press hit-44${hours === h ? ' on' : ''}`}
                onClick={() => {
                  setHours(h);
                  setHoursOpen(false);
                  api.act('Hours saved');
                }}
              >
                {h}
              </button>
            ))}
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}

function MgmtSurvey({ api }: { api: Api }) {
  const options: [string, number][] = [
    ['Poor', 52],
    ['Okay', 31],
    ['Good', 17],
  ];
  return (
    <div className="st-page">
      <Nav title="Survey results" onBack={api.back} />
      <div className="st-card">
        <Badge tone="acc">Closed · 2,104 responses</Badge>
        <div className="st-card-title">How do you find hostel water supply?</div>
        <div className="st-card-sub">Sent to 6,000 hostel students</div>
      </div>
      <div style={{ margin: '12px 16px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {options.map(([label, pct]) => (
          <div key={label} className="st-bar">
            <BarFill pct={pct} />
            <span className="st-bar-t">{label}</span>
            <span className="st-bar-v">{pct}%</span>
          </div>
        ))}
      </div>
      <div className="st-foot">
        <Btn onClick={() => api.act('Opening builder…')}>New survey</Btn>
      </div>
    </div>
  );
}

function MgmtConcern({ api }: { api: Api }) {
  return (
    <div className="st-page">
      <Nav title="Concern" onBack={api.back} />
      <div className="st-card">
        <Badge tone="red">Rising</Badge>
        <div className="st-card-title">Hostel water supply</div>
        <div className="st-card-sub">312 mentions this week · +48% vs last week</div>
      </div>
      <div className="st-rows" style={{ marginTop: 12 }}>
        <Row staticRow title="Mostly from" right={<span style={{ fontSize: 15, color: 'var(--st-l2)' }}>Hostel B, C</span>} />
        <Row staticRow title="Assigned to" right={<span style={{ fontSize: 15, color: 'var(--st-l2)' }}>Works Dept</span>} />
      </div>
      <div className="st-note indigo">
        <EyeOff size={14} aria-hidden="true" style={{ marginRight: 4, verticalAlign: 'middle' }} />
        Management only sees totals and themes, never anonymous authors.
      </div>
      <div className="st-foot">
        <Btn onClick={() => api.act('Assigned')}>Assign to an office</Btn>
        <Btn v="gray" onClick={() => api.act('Marked addressed')}>Mark addressed</Btn>
      </div>
    </div>
  );
}

function EmergencyCompose({ api }: { api: Api }) {
  const [message, setMessage] = useState('Stay indoors. Avoid the Main Gate.');
  const msgRef = useRef<HTMLTextAreaElement | null>(null);
  useLayoutEffect(() => {
    const el = msgRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [message]);
  const steps: [string, string, boolean][] = [
    ['Written by you', 'Security · 10:02', true],
    ['Confirmed by Registrar', 'Waiting…', false],
    ['Sent to 24,310 people', 'Immediately after confirmation', false],
  ];
  return (
    <div className="st-page">
      <Nav title="Emergency message" onBack={api.back} />
      <div className="st-card">
        <Badge tone="red">Needs a second person</Badge>
        <textarea
          ref={msgRef}
          className="st-emg-msg"
          aria-label="Emergency message"
          rows={1}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <div className="st-card-sub">To: All students · Severity: Emergency</div>
      </div>
      <div className="st-steps">
        {steps.map(([t, s, on]) => (
          <div key={t} className="st-step">
            <span className={`st-step-d${on ? ' on' : ''}`} aria-hidden="true">
              {on ? <Check size={14} strokeWidth={3.4} aria-hidden="true" /> : null}
            </span>
            <span>
              <span className="st-step-t" style={{ display: 'block' }}>{t}</span>
              <span className="st-step-s" style={{ display: 'block' }}>{s}</span>
            </span>
          </div>
        ))}
      </div>
      <div className="st-foot">
        <Btn onClick={() => api.act('Confirmation requested')}>Ask Registrar to confirm</Btn>
        <Btn v="gray" onClick={() => api.act('All clear sent')}>Send ‘All clear’</Btn>
      </div>
    </div>
  );
}

function ModReportOpen({ api }: { api: Api }) {
  const [vote, setVote] = useState<string | null>(null);
  const cast = (label: string, msg: string) => {
    if (vote) return;
    setVote(label);
    api.act(msg);
  };
  return (
    <div className="st-page">
      <Nav title="Report #8841" onBack={api.back} />
      <div className="st-card">
        <Badge tone="gold">Needs a vote</Badge>
        <div className="st-card-title">Bullying or harassment</div>
        <div className="st-card-sub">Anonymous post · Science · 1h</div>
      </div>
      <div className="st-quote">
        <div className="st-quote-w">Reported content</div>
        He thinks he’s so smart but everyone knows he copies…
      </div>
      <div className="st-rows" style={{ marginTop: 12 }}>
        <Row staticRow title="Author" right={<span style={{ fontSize: 15, color: 'var(--st-l2)' }}>Hidden (anonymous)</span>} />
        <Row staticRow title="Reports" right={<span style={{ fontSize: 15, color: 'var(--st-l2)' }}>3</span>} />
        <Row staticRow title="Votes so far" right={<span style={{ fontSize: 15, color: 'var(--st-l2)' }}>1 remove · 0 dismiss</span>} />
      </div>
      {vote ? <div className="st-note fill">You voted: {vote}. Waiting for the second moderator.</div> : null}
      <div className="st-foot">
        <Btn v="dangerFill" disabled={Boolean(vote)} onClick={() => cast('remove + strike', 'Vote recorded: remove + strike')}>
          Remove + strike
        </Btn>
        <Btn v="gray" disabled={Boolean(vote)} onClick={() => cast('remove', 'Vote recorded: remove')}>Remove</Btn>
        <Btn v="gray" disabled={Boolean(vote)} onClick={() => cast('dismiss', 'Vote recorded: dismiss')}>Dismiss</Btn>
      </div>
    </div>
  );
}

function LectAsk({ api }: { api: Api }) {
  const [question, setQuestion] = useState('Will Assignment 2 cover pointers?');
  return (
    <div className="st-page">
      <Nav title="Dr. Abdullahi" onBack={api.back} />
      <Sheet title="Ask Dr. Abdullahi" onClose={api.back} tall>
        <textarea
          className="st-area"
          style={{ background: 'var(--st-fill)', boxShadow: 'none' }}
          aria-label="Your question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, fontSize: 13, color: 'var(--st-l2)' }}>
          <Info size={14} aria-hidden="true" /> Dr. Abdullahi usually replies within a day.
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}>
          <Btn
            disabled={question.trim().length === 0}
            onClick={() => {
              api.act('Sent');
              api.external('profile-lecturer', 'Lecturer profile');
            }}
          >
            Send question
          </Btn>
          <Btn v="gray" icon={CalendarDays} onClick={() => api.go('office-hours')}>Book office hours instead</Btn>
        </div>
      </Sheet>
    </div>
  );
}

function OfficePost({ api }: { api: Api }) {
  const [pin, setPin] = useState(true);
  const [push, setPush] = useState(true);
  return (
    <div className="st-page">
      <Nav
        title="Announcement"
        leftText="Cancel"
        onBack={api.back}
        right={<Btn size="sm" onClick={() => api.go('office-readcounts')}>Publish</Btn>}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '8px 16px 0' }}>
        <Field label="To" value="CSC 301 · 128 students" icon={Users} />
        <Field label="Title" value="Lecture moved to LT3" />
        <Field label="Message" focus>
          Tomorrow’s class moves to LT3. Bring laptops.
        </Field>
      </div>
      <div className="st-group">
        <Rows>
          <Row icon={Pin} color="#ff9500" title="Pin to top" onClick={() => api.go('notice-audience')} toggleOn={pin} onToggle={setPin} />
          <Row icon={Paperclip} color="#007aff" title="Attach file" chev onClick={() => api.go('notice-audience')} />
          <Row icon={BellRing} color="#ff3b30" title="Send push" onClick={() => api.go('notice-audience')} toggleOn={push} onToggle={setPush} />
        </Rows>
      </div>
    </div>
  );
}

function NoticeCreate({ api }: { api: Api }) {
  const [push, setPush] = useState(true);
  const [pin, setPin] = useState(false);
  return (
    <div className="st-page">
      <Nav title="New notice" onBack={api.back} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '8px 16px 0' }}>
        <Field label="Title" value="Bursary clearance closes Friday" />
        <div onClick={() => api.go('notice-audience')} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') api.go('notice-audience'); }}>
          <Field label="Send to" value="Faculty of Science · 400L (1,284 students)" icon={Users} />
        </div>
        <div onClick={() => api.go('notice-audience')} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') api.go('notice-audience'); }}>
          <Field label="Expires" value="In 3 days" icon={Clock} />
        </div>
      </div>
      <div className="st-group">
        <Rows>
          <Row staticRow title="Send a push notification" right={<Toggle on={push} onChange={setPush} label="Send a push notification" />} />
          <Row staticRow title="Pin to top of Campus" right={<Toggle on={pin} onChange={setPin} label="Pin to top of Campus" />} />
        </Rows>
      </div>
      <div className="st-foot">
        <Btn onClick={() => api.external('notice-detail', 'Notice detail')}>Send notice</Btn>
      </div>
    </div>
  );
}

function OfficeReadcounts({ api }: { api: Api }) {
  const read = useTicker(92, 320);
  const [nudged, setNudged] = useState(false);
  const [menu, setMenu] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [attached, setAttached] = useState<string | null>(null);
  return (
    <div className="st-page">
      <Nav
        title="Lecture moved to LT3"
        onBack={api.back}
        right={
          <button
            type="button"
            className="st-back st-press hit-44"
            aria-label="Announcement actions"
            onClick={() => setMenu(true)}
          >
            <MoreHorizontal size={26} aria-hidden="true" />
          </button>
        }
      />
      <div className="st-readcard">
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <div>
            <div className="st-read-num">
              {read}
              <span className="st-read-den"> / 128</span>
            </div>
            <div className="st-read-l">students have read this</div>
          </div>
          <div className="st-read-pct">72%</div>
        </div>
        <div className="st-progress" style={{ marginTop: 12, height: 8 }}>
          {nudged ? (
            <i style={{ width: '73%' }} />
          ) : (
            <BarFill pct={72} color="var(--st-acc)" />
          )}
        </div>
      </div>
      <div style={{ margin: '12px 16px 0' }}>
        <Btn
          v="tint"
          icon={BellRing}
          onClick={() => {
            setNudged(true);
            api.act('Nudge sent');
          }}
        >
          Nudge 36 unread
        </Btn>
      </div>
      {attached ? (
        <div className="st-note fill" style={{ margin: '12px 16px 0' }}>
          {attached} attached to this announcement.
        </div>
      ) : null}
      <div className="st-group">
        <div className="st-group-h">Unread</div>
        <Rows>
          <Row avatar={<Avatar name="Sani Garba" size={36} />} title="Sani Garba" sub="Last seen 2d ago" onClick={() => api.act('Nudge sent')} />
          <Row avatar={<Avatar name="Blessing Eze" size={36} />} title="Blessing Eze" sub="Last seen 5h ago" onClick={() => api.act('Nudge sent')} />
        </Rows>
      </div>
      {menu ? (
        <Sheet title="Announcement" onClose={() => setMenu(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingBottom: 16 }}>
            <Btn
              onClick={() => {
                setMenu(false);
                api.go('office-post');
              }}
            >
              Edit
            </Btn>
            <Btn
              v="gray"
              icon={Paperclip}
              onClick={() => {
                setMenu(false);
                setAttached('lecture-notes.pdf');
                api.act('File attached');
              }}
            >
              Attach file
            </Btn>
            <Btn
              v="gray"
              onClick={() => {
                setMenu(false);
                setConfirmDelete(true);
              }}
            >
              Delete
            </Btn>
          </div>
        </Sheet>
      ) : null}
      {confirmDelete ? (
        <Modal
          title="Delete announcement?"
          msg="Students will no longer see it in Campus."
          actions={[
            {
              t: 'Delete',
              danger: true,
              onClick: () => {
                setConfirmDelete(false);
                api.act('Announcement deleted');
                api.back();
              },
            },
            { t: 'Cancel', onClick: () => setConfirmDelete(false) },
          ]}
        />
      ) : null}
    </div>
  );
}

function ClassPoll({ api }: { api: Api }) {
  const responded = useTicker(86, 320);
  const options: [string, number, string][] = [
    ['Yes, clear', 61, '#34c759'],
    ['Somewhat', 28, '#ff9500'],
    ['Please re-explain', 11, '#ff3b30'],
  ];
  return (
    <div className="st-page">
      <Nav title="Live poll" onBack={api.back} right={<Badge tone="red">Live</Badge>} />
      <div className="st-poll-q">Is the scheduling concept clear?</div>
      <div className="st-poll-body">
        {options.map(([label, pct, color]) => (
          <div key={label} className="st-pollbar">
            <span className="st-pollbar-fill" style={{ width: `${pct}%`, background: color }} aria-hidden="true">
              <BarFill pct={100} />
            </span>
            <div className="st-pollbar-t">
              <span>{label}</span>
              <span>{pct}%</span>
            </div>
          </div>
        ))}
      </div>
      <div className="st-poll-foot">{responded} of 128 responded · anonymous</div>
      <div className="st-foot">
        <Btn v="gray" onClick={() => api.go('poll-new')}>End poll</Btn>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The view: stack, back, one motion entry point, injected CSS          */
/* ------------------------------------------------------------------ */

export const StaffView: React.FC<StaffViewProps> = ({
  screen,
  currentUser,
  onNavigate,
  onClose,
  staffAccess,
  staffRoles = [],
  onOpenAdminPanel,
  onOpenExternal,
}) => {
  const toast = useToast();
  const paneRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<StaffScreenId[]>([]);
  const dirRef = useRef<'push' | 'pop' | 'still'>('still');
  const [localScreen, setLocalScreen] = useState<StaffScreenId>(screen);

  useEffect(() => {
    if (screen !== localScreen) setLocalScreen(screen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  useLayoutEffect(() => {
    const el = paneRef.current;
    if (!el) return;
    stRoute(el, dirRef.current);
  }, [localScreen]);

  const go = (next: StaffScreenId) => {
    if (next === localScreen) return;
    historyRef.current.push(localScreen);
    dirRef.current = STAFF_STILL_SCREENS.has(next) || STAFF_STILL_SCREENS.has(localScreen) ? 'still' : 'push';
    setLocalScreen(next);
    onNavigate(next);
  };

  const back = () => {
    const prev = historyRef.current.pop();
    const target = prev ?? STAFF_PARENT[localScreen];
    if (!target) {
      onClose();
      return;
    }
    dirRef.current = STAFF_STILL_SCREENS.has(target) || STAFF_STILL_SCREENS.has(localScreen) ? 'still' : 'pop';
    setLocalScreen(target);
    onNavigate(target);
  };

  useAndroidBack(true, () => {
    back();
    return true;
  });

  const api: Api = {
    go,
    back,
    act: (msg: string) => toast.show(msg, 'success'),
    external: (id: string, title: string) => {
      if (id === 'admin-dashboard' || id === 'mgmt-insights' || id === 'mod-home' || id === 'office-home') {
        if (onOpenAdminPanel) {
          onOpenAdminPanel();
          return;
        }
      }
      if (onOpenExternal?.(id)) return;
      toast.show(`${title} opens with its own chapter`, 'info');
    },
    user: currentUser,
    isStaff: staffAccess,
    roles: Array.from(new Set([String(currentUser.role ?? ''), ...(currentUser.grants ?? []), ...staffRoles])),
  };

  const render = () => {
    switch (localScreen) {
      case 'lect-home':
        return <LectHome api={api} />;
      case 'role-tools':
        return <RoleTools api={api} />;
      case 'classrep-home':
        return <ClassrepHome api={api} />;
      case 'class-moderate':
        return <ClassModerate api={api} />;
      case 'classrep-approvals':
        return <ClassrepApprovals api={api} />;
      case 'classrep-post':
        return <ClassrepPost api={api} />;
      case 'ambassador-codes':
        return <AmbassadorCodes api={api} />;
      case 'office-hours':
        return <OfficeHours api={api} />;
      case 'lect-answer':
        return <LectAnswer api={api} />;
      case 'poll-new':
        return <PollNew api={api} />;
      case 'lect-mark-correct':
        return <LectMarkCorrect api={api} />;
      case 'lect-file-verify':
        return <LectFileVerify api={api} />;
      case 'my-classes':
        return <MyClasses api={api} />;
      case 'announce-sent':
        return <AnnounceSent api={api} />;
      case 'notice-audience':
        return <NoticeAudience api={api} />;
      case 'office-request-open':
        return <OfficeRequestOpen api={api} />;
      case 'lostfound-admin':
        return <LostFoundAdmin api={api} />;
      case 'mgmt-survey':
        return <MgmtSurvey api={api} />;
      case 'mgmt-concern':
        return <MgmtConcern api={api} />;
      case 'emergency-compose':
        return <EmergencyCompose api={api} />;
      case 'mod-report-open':
        return <ModReportOpen api={api} />;
      case 'lect-ask':
        return <LectAsk api={api} />;
      case 'office-post':
        return <OfficePost api={api} />;
      case 'notice-create':
        return <NoticeCreate api={api} />;
      case 'office-readcounts':
        return <OfficeReadcounts api={api} />;
      case 'class-poll':
        return <ClassPoll api={api} />;
      default:
        return null;
    }
  };

  const tabScreen = STAFF_TAB_SCREENS.has(localScreen);
  return (
    <div className="st-root" data-staff-screen={localScreen} data-staff-tab={tabScreen ? 'true' : 'false'}>
      <style dangerouslySetInnerHTML={{ __html: ST_MOTION_CSS }} />
      <div
        ref={paneRef}
        className={`st-pane${STAFF_STILL_SCREENS.has(localScreen) ? ' st-still-enter' : ''}`}
        data-staff-pane={localScreen}
      >
        {render()}
      </div>
    </div>
  );
};

export default StaffView;
