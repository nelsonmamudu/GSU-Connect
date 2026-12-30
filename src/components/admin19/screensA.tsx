import React, { useState } from 'react';
import {
  Archive, BadgeCheck, Ban, BellRing, BookOpen, Briefcase, Building2, CalendarCheck, Check,
  ChevronRight, Clock, Download, Eye, EyeOff, FileText, Flag, Folder, Globe, GraduationCap, Info, KeyRound,
  Link2 as LinkIcon, Lock, Mail, Megaphone, MessageCircle, MoreHorizontal, Paperclip, Plus, Scale, Search, Send,
  Settings, ShieldAlert, ShieldCheck, SlidersHorizontal, Sparkles, Tag, Trash2, UserCheck, UserX,
  Users, X,
} from 'lucide-react';
import {
  Avatar, Badge, BarFill, Btn, CheckDot, Chips, Field, Modal, Nav, Progress, Radio, Row, Rows, SearchBox, Seg,
  Sheet, Toggle, type Api, type Icon,
} from './base';

const rowBtn = 'ad-row2 hit-44';
const Siren = ShieldAlert;
const Store = Briefcase;
const UserMinus = UserX;

export function AdminDashboard({ api }: { api: Api }) {
  type Tile = { icon: Icon; color: string; title: string; to: Parameters<Api['go']>[0]; badge?: string; ext?: string };
  const groups: [string, Tile[]][] = [
    ['People & Safety', [
      { icon: UserCheck, color: '#ff9500', title: 'Approvals', to: 'admin-approvals', badge: '12' },
      { icon: Users, color: '#007aff', title: 'Users', to: 'admin-users' },
      { icon: ShieldAlert, color: '#ff3b30', title: 'Moderation', to: 'admin-moderation', badge: '7' },
      { icon: Scale, color: '#8e8e93', title: 'Appeals', to: 'admin-appeals', badge: '3' },
      { icon: KeyRound, color: '#5856d6', title: 'Roles', to: 'admin-roles' },
      { icon: EyeOff, color: '#5856d6', title: 'Anon reveal', to: 'admin-anon-reveal' },
      { icon: FileText, color: '#007aff', title: 'Sign-ups', to: 'admin-signups', badge: '212' },
      { icon: MessageCircle, color: '#ff2d55', title: 'Comments', to: 'admin-comments', badge: '18' },
      { icon: Users, color: '#5856d6', title: 'Groups', to: 'admin-groups', badge: '3' },
    ]],
    ['Business & Content', [
      { icon: Store, color: '#ff9500', title: 'Partners & ads', to: 'admin-partners', badge: '4' },
      { icon: BookOpen, color: '#ff9500', title: 'Study Library', to: 'admin-library', badge: '9' },
      { icon: Sparkles, color: '#af52de', title: 'Content studio', to: 'admin-content' },
    ]],
    ['Platform', [
      { icon: SlidersHorizontal, color: '#5856d6', title: 'Feature flags', to: 'admin-flags' },
      { icon: Building2, color: '#00875a', title: 'Departments', to: 'admin-departments' },
      { icon: Tag, color: '#34c759', title: 'Invite codes', to: 'admin-invites' },
      { icon: Info, color: '#8e8e93', title: 'Support', to: 'admin-support', badge: '5' },
      { icon: Siren, color: '#ff3b30', title: 'Broadcast', to: 'mgmt-broadcast' },
      { icon: FileText, color: '#8e8e93', title: 'Audit log', to: 'admin-audit' },
      { icon: ShieldCheck, color: '#007aff', title: 'Security', to: 'admin-security' },
      { icon: Download, color: '#5856d6', title: 'Data requests', to: 'admin-data-requests', badge: '2' },
      { icon: EyeOff, color: '#ff9500', title: 'Blocked words', to: 'admin-keywords' },
      { icon: BellRing, color: '#ff3b30', title: 'Campaigns', to: 'admin-campaigns' },
      { icon: Building2, color: '#00875a', title: 'School settings', to: 'admin-schools' },
    ]],
  ];
  const stats: [string, string, string, Parameters<Api['go']>[0]][] = [
    ['Approvals', '12', 'var(--ad-orange)', 'admin-approvals'],
    ['Reports', '7', 'var(--ad-red)', 'admin-moderation'],
    ['Active', '3.4k', 'var(--ad-green)', 'mgmt-insights'],
    ['Uptime', '99.98%', 'var(--ad-blue)', 'admin-health'],
  ];
  return (
    <div className="ad-page ad-tab">
      <Nav title="Admin console" onBack={api.back} right={<Badge tone="red">Founder</Badge>} />
      <div className="ad-stats4" style={{ marginTop: 6 }}>
        {stats.map(([l, v, color, to]) => (
          <button key={l} type="button" className="ad-stat hit-44" style={{ border: 0, textAlign: 'left', font: 'inherit', color: 'inherit', cursor: 'pointer' }} onClick={() => api.go(to)}>
            <div className="ad-stat-l">{l}</div>
            <div className="ad-stat-v" style={{ color }}>{v}</div>
          </button>
        ))}
      </div>
      {groups.map(([title, tiles]) => (
        <React.Fragment key={title}>
          <div className="ad-sec-h">{title}</div>
          <div className="ad-tiles">
            {tiles.map((t) => {
              const Ico = t.icon;
              return (
                <button key={t.title} type="button" className="ad-tile ad-press hit-44" onClick={() => api.go(t.to)}>
                  <span className="ad-tile-ico" style={{ background: t.color }} aria-hidden="true"><Ico size={20} /></span>
                  {t.badge ? <span className="ad-tile-b"><Badge tone="red">{t.badge}</Badge></span> : null}
                  <span className="ad-tile-t">{t.title}</span>
                </button>
              );
            })}
          </div>
        </React.Fragment>
      ))}
    </div>
  );
}

const USERS: [string, string, string, string | null][] = [
  ['Amina Bello', 'GSU/21/MAS/1002 · 300L', 'Class rep', 'Class rep'],
  ['Ibrahim Musa', 'GSU/21/COM/1012 · 200L', '', null],
  ['Hauwa Yusuf', 'GSU/21/NUR/1022 · 400L', '', null],
  ['Sani Garba', 'GSU/21/ECO/1032 · 300L', 'Blocked', 'Blocked'],
  ['Zainab Aliyu', 'GSU/21/LAW/1042 · 100L', '', null],
  ['Chidi Okafor', 'GSU/21/BIO/1052 · 200L', '', null],
];

export function AdminUsers({ api }: { api: Api }) {
  const [tab, setTab] = useState('All');
  const list = tab === 'All' ? USERS : tab === 'Blocked' ? USERS.filter((u) => u[3] === 'Blocked') : tab === 'Students' ? USERS.slice(0, 3) : USERS.slice(3);
  return (
    <div className="ad-page ad-tab">
      <Nav title="Users" onBack={api.back} />
      <div className="ad-pad" style={{ marginTop: 4 }}><Seg items={['All', 'Students', 'Staff', 'Blocked']} value={tab} onChange={setTab} /></div>
      <div className="ad-pad" style={{ marginTop: 8 }}><SearchBox placeholder="Name, matric or phone" /></div>
      <div className="ad-listcard">
        {list.map(([name, sub, tag]) => (
          <button key={name} type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-user-detail')}>
            <Avatar name={name} size={36} />
            <span className="ad-row2-b"><span className="ad-row2-t">{name}</span><span className="ad-row2-s">{sub}</span></span>
            {tag ? <span className={`ad-tag ${tag === 'Blocked' ? 'red' : 'green'}`}>{tag}</span> : null}
            <ChevronRight size={17} className="ad-chev" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function AdminUserDetail({ api }: { api: Api }) {
  return (
    <div className="ad-page ad-tab">
      <Nav title="User" onBack={api.back} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '4px 16px 0' }}>
        <Avatar name="Sani Garba" size={86} />
        <div style={{ fontSize: 22, fontWeight: 700, marginTop: 6 }}>Sani Garba</div>
        <div className="ad-muted">Economics · 300L · GSU/21/ECO/1032</div>
      </div>
      <div className="ad-stats" style={{ marginTop: 12 }}>
        <div className="ad-stat"><div className="ad-stat-l">Strikes</div><div className="ad-stat-v" style={{ color: 'var(--ad-orange)' }}>1</div></div>
        <div className="ad-stat"><div className="ad-stat-l">Reports</div><div className="ad-stat-v">3</div></div>
        <div className="ad-stat"><div className="ad-stat-l">Devices</div><div className="ad-stat-v">2</div></div>
      </div>
      <div className="ad-kvbox">
        <button type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, borderTop: '1px solid var(--ad-sep)', background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.go('admin-roles')}>
          <span className="ad-kv-l">Role</span><span className="ad-kv-v">Student</span><ChevronRight size={16} className="ad-chev" />
        </button>
        <div className="ad-kv"><span className="ad-kv-l">Status</span><span className="ad-tag green">Active</span></div>
        <button type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, borderTop: '1px solid var(--ad-sep)', background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.go('admin-user-actions')}>
          <span className="ad-kv-l">Joined</span><span className="ad-kv-v">Oct 2023</span>
        </button>
      </div>
      <div className="ad-listcard">
        <button type="button" className="ad-row2 hit-44" onClick={() => api.act('Reset sent')}>
          <span className="ad-ico" style={{ background: '#34c759' }} aria-hidden="true"><KeyRound size={18} /></span>
          <span className="ad-row2-b"><span className="ad-row2-t">Send password reset</span></span>
          <ChevronRight size={17} className="ad-chev" aria-hidden="true" />
        </button>
        <button type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-user-actions')}>
          <span className="ad-ico" style={{ background: '#ff9500' }} aria-hidden="true"><Ban size={18} /></span>
          <span className="ad-row2-b"><span className="ad-row2-t">Suspend account</span></span>
          <ChevronRight size={17} className="ad-chev" aria-hidden="true" />
        </button>
        <button type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-user-actions')}>
          <span className="ad-ico" style={{ background: '#ff3b30' }} aria-hidden="true"><Trash2 size={18} /></span>
          <span className="ad-row2-b"><span className="ad-row2-t" style={{ color: 'var(--ad-red)' }}>End account</span></span>
          <ChevronRight size={17} className="ad-chev" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function AdminUserActions({ api }: { api: Api }) {
  return (
    <div className="ad-page">
      <Nav title="Ibrahim Musa" onBack={api.back} />
      <div className="ad-card">
        <Badge tone="acc">Student · Active</Badge>
        <div className="ad-card-title">Suspend this account?</div>
        <div className="ad-card-sub">They’ll be signed out and can’t use the app until it lifts.</div>
      </div>
      <div className="ad-kvbox">
        <div className="ad-kv"><span className="ad-kv-l">Reason</span><span className="ad-kv-v">Harassment · strike 3</span></div>
        <div className="ad-kv"><span className="ad-kv-l">Length</span><span className="ad-kv-v">7 days</span></div>
      </div>
      <div className="ad-note fill">This is saved in the audit log with your name.</div>
      <div className="ad-foot">
        <Btn v="dangerFill" onClick={() => api.act('Suspended for 7 days')}>Suspend for 7 days</Btn>
        <Btn v="gray" onClick={() => api.act('Reset sent')}>Send password reset</Btn>
      </div>
    </div>
  );
}

export function AdminGrantAccess({ api }: { api: Api }) {
  const [people, setPeople] = useState([
    ['Chidi Okafor', 'Moderator · ends in 6 days'],
    ['Hauwa Yusuf', 'Approvals · ends in 22 days'],
  ]);
  return (
    <div className="ad-page">
      <Nav title="Extra access" onBack={api.back} />
      <div className="ad-card">
        <div className="ad-card-title" style={{ marginTop: 0 }}>People with extra access</div>
      </div>
      <div className="ad-listcard">
        {people.map(([name, sub]) => (
          <div key={name} className="ad-row2">
            <Avatar name={name} size={36} />
            <span className="ad-row2-b"><span className="ad-row2-t">{name}</span><span className="ad-row2-s">{sub}</span></span>
            <button type="button" className="ad-text-btn hit-44" onClick={() => { setPeople((p) => p.filter((x) => x[0] !== name)); api.act('Access taken back'); }}>Take back</button>
          </div>
        ))}
      </div>
      <div className="ad-foot"><Btn onClick={() => api.act('Access given')}>Give access</Btn></div>
    </div>
  );
}

export function AdminScoped({ api }: { api: Api }) {
  return (
    <div className="ad-page">
      <Nav title="Admin · Faculty of Science" onBack={api.back} />
      <div className="ad-card">
        <Badge tone="indigo">Faculty admin</Badge>
        <div className="ad-card-title">Science only</div>
        <div className="ad-card-sub">You can see users, approvals and reports in your faculty.</div>
      </div>
      <div className="ad-listcard">
        <button type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-users')}><span className="ad-ico" style={{ background: '#34c759' }} aria-hidden="true"><Users size={18} /></span><span className="ad-row2-b"><span className="ad-row2-t">Users</span><span className="ad-row2-s">2,480 in Science</span></span><ChevronRight size={17} className="ad-chev" /></button>
        <button type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-approvals')}><span className="ad-ico" style={{ background: '#ff9500' }} aria-hidden="true"><UserCheck size={18} /></span><span className="ad-row2-b"><span className="ad-row2-t">Approvals</span><span className="ad-row2-s">12 waiting</span></span><ChevronRight size={17} className="ad-chev" /></button>
        <button type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-moderation')}><span className="ad-ico" style={{ background: '#ff3b30' }} aria-hidden="true"><Flag size={18} /></span><span className="ad-row2-b"><span className="ad-row2-t">Reports</span><span className="ad-row2-s">5 open</span></span><ChevronRight size={17} className="ad-chev" /></button>
        <div className="ad-row2 hit-44" style={{ opacity: 0.55 }}>
          <span className="ad-ico" style={{ background: '#8e8e93' }} aria-hidden="true"><Lock size={18} /></span>
          <span className="ad-row2-b"><span className="ad-row2-t">Flags, Security, Billing</span><span className="ad-row2-s">Not available for your role</span></span>
        </div>
      </div>
      <div className="ad-foot"><Btn onClick={() => api.go('admin-dashboard')}>Open dashboard</Btn></div>
    </div>
  );
}

export function AdminDeptOpen({ api }: { api: Api }) {
  return (
    <div className="ad-page">
      <Nav title="Computer Science" onBack={api.back} />
      <div className="ad-card">
        <div className="ad-card-title" style={{ marginTop: 0 }}>38 courses · 1,284 students</div>
      </div>
      <div className="ad-listcard">
        <button type="button" className="ad-row2 hit-44" onClick={() => api.act('Course saved')}><span className="ad-ico" style={{ background: '#34c759' }} aria-hidden="true"><BookOpen size={18} /></span><span className="ad-row2-b"><span className="ad-row2-t">CSC 301 · Operating Systems</span><span className="ad-row2-s">Dr. Abdullahi</span></span><ChevronRight size={17} className="ad-chev" /></button>
        <button type="button" className="ad-row2 hit-44" onClick={() => api.act('Course saved')}><span className="ad-ico" style={{ background: '#34c759' }} aria-hidden="true"><BookOpen size={18} /></span><span className="ad-row2-b"><span className="ad-row2-t">CSC 205 · Data Structures</span><span className="ad-row2-s">Dr. Musa</span></span><ChevronRight size={17} className="ad-chev" /></button>
      </div>
      <div className="ad-foot">
        <Btn onClick={() => api.act('Course added')}>Add a course</Btn>
        <Btn v="danger" onClick={() => api.act('Department closed')}>Close department</Btn>
      </div>
    </div>
  );
}

const ROLE_ROWS: [string, string, string, string, string][] = [
  ['Founder', 'y', 'y', 'y', 'shield'],
  ['Admin', 'y', 'y', 'y', '—'],
  ['Faculty admin', 'y', 'y', '—', '—'],
  ['Moderator', '—', '—', 'y', '—'],
  ['Class rep', 'y', '—', '—', '—'],
  ['Lecturer', 'y', '—', '—', '—'],
  ['Office', 'y', '—', '—', '—'],
];

export function AdminRoles({ api }: { api: Api }) {
  return (
    <div className="ad-page ad-tab">
      <Nav title="Roles & access" onBack={api.back} />
      <div className="ad-table" style={{ gridTemplateColumns: undefined }}>
        <div className="ad-th" style={{ gridTemplateColumns: '1.3fr 0.7fr 0.7fr 0.8fr 0.6fr' }}><span>Role</span><span>Posts</span><span>Users</span><span>Reports</span><span>Anon</span></div>
        {ROLE_ROWS.map(([role, a, b, c, d]) => (
          <div key={role} className="ad-tr" style={{ gridTemplateColumns: '1.3fr 0.7fr 0.7fr 0.8fr 0.6fr' }}>
            <span style={{ fontWeight: 600 }}>{role}</span>
            <span>{a === 'y' ? <span className="ad-tick"><Check size={15} aria-hidden="true" /></span> : <span className="ad-dash">—</span>}</span>
            <span>{b === 'y' ? <span className="ad-tick"><Check size={15} aria-hidden="true" /></span> : <span className="ad-dash">—</span>}</span>
            <span>{c === 'y' ? <span className="ad-tick"><Check size={15} aria-hidden="true" /></span> : <span className="ad-dash">—</span>}</span>
            <span>{d === 'shield' ? <ShieldCheck size={18} color="#ff9500" aria-hidden="true" /> : <span className="ad-dash">{d}</span>}</span>
          </div>
        ))}
      </div>
      <div className="ad-note" style={{ background: 'transparent', color: 'var(--ad-l2)', paddingTop: 4 }}>
        <ShieldCheck size={15} color="#ff9500" aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: 4 }} />
        Anon = may request an anonymous-author reveal (needs 2 approvers).
      </div>
      <div className="ad-listcard">
        <button type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-grant-access')}><span className="ad-ico" style={{ background: '#5856d6' }} aria-hidden="true"><Clock size={18} /></span><span className="ad-row2-b"><span className="ad-row2-t">Give access for a time</span></span><ChevronRight size={17} className="ad-chev" /></button>
        <button type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-grant-access')}><span className="ad-ico" style={{ background: '#007aff' }} aria-hidden="true"><Users size={18} /></span><span className="ad-row2-b"><span className="ad-row2-t">People with extra access</span></span><span className="ad-row2-s" style={{ flex: '0 0 auto' }}>4</span><ChevronRight size={17} className="ad-chev" /></button>
      </div>
    </div>
  );
}

const APPROVALS: [string, string, string, boolean][] = [
  ['Hauwa Yusuf', 'GSU/22/NUR/0412 · 1h ago', 'Invite', true],
  ['Sani Garba', 'GSU/22/ECO/0411 · 2h ago', 'Invite', true],
  ['Zainab Aliyu', 'GSU/22/LAW/0421 · 3h ago', '', false],
  ['Chidi Okafor', 'GSU/22/BIO/0431 · 4h ago', '', false],
];

export function AdminApprovals({ api }: { api: Api }) {
  const [tab, setTab] = useState('Students');
  return (
    <div className="ad-page ad-tab">
      <Nav title="Approvals · 12" onBack={api.back} />
      <div className="ad-pad" style={{ marginTop: 4 }}><Seg items={['Students', 'Staff', 'Applicants']} value={tab} onChange={setTab} /></div>
      <div className="ad-listcard">
        {APPROVALS.map(([name, sub, tag]) => (
          <button key={name} type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-approval-detail')}>
            <Avatar name={name} size={38} />
            <span className="ad-row2-b"><span className="ad-row2-t">{name}</span><span className="ad-row2-s">{sub}</span></span>
            {tag ? <span className="ad-tag green">{tag}</span> : null}
            <ChevronRight size={17} className="ad-chev" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function AdminSignups({ api }: { api: Api }) {
  const rows: [string, string][] = [
    ['Hauwa Yusuf', 'Nursing Science · waiting 2 d'],
    ['Sani Garba', 'Economics · waiting 3 d'],
    ['Zainab Aliyu', 'Law · waiting 4 d'],
    ['Chidi Okafor', 'Biochemistry · waiting 5 d'],
  ];
  return (
    <div className="ad-page ad-tab">
      <Nav
        title="Sign-ups"
        onBack={api.back}
        right={
          <>
            <button type="button" className="ad-back ad-press hit-44" aria-label="Remind waiting people" onClick={() => api.go('admin-signup-remind')}><Mail size={22} aria-hidden="true" /></button>
            <button type="button" className="ad-back ad-press hit-44" aria-label="Filter sign-ups" onClick={() => api.go('admin-signup-filter')}><SlidersHorizontal size={22} aria-hidden="true" /></button>
          </>
        }
      />
      <div className="ad-pad" style={{ marginTop: 4 }}><SearchBox placeholder="Name, matric or email" /></div>
      <div className="ad-pad" style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
        <Badge tone="gray">Waiting · 212</Badge>
        <Badge tone="red">Stuck on code · 34</Badge>
        <Badge tone="gold">Need info</Badge>
      </div>
      <div className="ad-pad" style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
        <span className="ad-muted">Sorted by waiting longest</span>
        <button type="button" className="ad-text-btn hit-44" style={{ fontSize: 14 }} onClick={() => api.act('Sorted by newest')}>Change</button>
      </div>
      <div className="ad-listcard">
        {rows.map(([name, sub]) => (
          <button key={name} type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-approval-detail')}>
            <Avatar name={name} size={36} />
            <span className="ad-row2-b"><span className="ad-row2-t">{name}</span><span className="ad-row2-s">{sub}</span></span>
            <ChevronRight size={17} className="ad-chev" aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="ad-foot">
        <Btn v="gray" icon={LinkIcon} onClick={() => api.act('Link copied')}>Copy a class invite link</Btn>
      </div>
    </div>
  );
}

function FilterSheet({ api }: { api: Api }) {
  const [role, setRole] = useState('Students');
  const [level, setLevel] = useState('100L');
  const [when, setWhen] = useState('7 days');
  return (
    <>
      <div className="ad-scrim-static" aria-hidden="true" />
      <div className="ad-sheet-wrap" role="dialog" aria-modal="true" aria-label="Filter sign-ups">
        <div className="ad-sheet">
          <div className="ad-sheet-grab" aria-hidden="true" />
          <div className="ad-sheet-h"><span className="ad-sheet-t">Filter sign-ups</span></div>
          <div className="ad-sheet-body" style={{ paddingBottom: 20 }}>
            <div className="ad-field-label">Role</div>
            <Chips items={['Students', 'Staff', 'Applicants']} value={role} onChange={setRole} />
            <div className="ad-field-label" style={{ marginTop: 12 }}>Level</div>
            <Chips items={['100L', '200L', '300L', '400L']} value={level} onChange={setLevel} />
            <div className="ad-field-label" style={{ marginTop: 12 }}>Signed up</div>
            <Chips items={['Today', '7 days', '30 days', 'Any']} value={when} onChange={setWhen} />
            <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
              <Btn v="gray" onClick={() => { setRole('Students'); setLevel('100L'); setWhen('7 days'); api.act('Filters reset'); }}>Reset</Btn>
              <Btn onClick={() => api.go('admin-signups')}>Show 58</Btn>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function RemindSheet({ api }: { api: Api }) {
  const [stuck, setStuck] = useState('Stuck on email code · 34');
  return (
    <>
      <div className="ad-scrim-static" aria-hidden="true" />
      <div className="ad-sheet-wrap" role="dialog" aria-modal="true" aria-label="Send a reminder">
        <div className="ad-sheet">
          <div className="ad-sheet-grab" aria-hidden="true" />
          <div className="ad-sheet-h"><span className="ad-sheet-t">Send a reminder</span></div>
          <div className="ad-sheet-body" style={{ paddingBottom: 20 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className={`ad-chip hit-44${stuck.startsWith('Stuck on email') ? ' on' : ''}`} onClick={() => setStuck('Stuck on email code · 34')}>Stuck on email code · 34</button>
              <button type="button" className={`ad-chip hit-44${stuck.startsWith('Stuck on ID') ? ' on' : ''}`} onClick={() => setStuck('Stuck on ID · 12')}>Stuck on ID · 12</button>
            </div>
            <div className="ad-note fill" style={{ margin: '12px 0 0' }}>
              <div style={{ fontWeight: 700, color: 'var(--ad-ink)', marginBottom: 4 }}>Finishing join GSU Connect</div>
              Hi Hauwa, you’re one step away. Enter the 6-digit code we sent to finish your sign-up. If you didn’t ask for this, ignore this email.
            </div>
            <div style={{ marginTop: 14 }}><Btn onClick={() => api.act('Reminder queued for 34 people')}>Send to 34 people</Btn></div>
          </div>
        </div>
      </div>
    </>
  );
}

export function AdminSignupFilter({ api }: { api: Api }) {
  return <div className="ad-page"><FilterSheet api={api} /></div>;
}

export function AdminSignupRemind({ api }: { api: Api }) {
  return <div className="ad-page"><RemindSheet api={api} /></div>;
}

export function AdminApprovalDetail({ api }: { api: Api }) {
  return (
    <div className="ad-page">
      <Nav title="Review" onBack={api.back} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, padding: '4px 16px 0' }}>
        <Avatar name="Hauwa Yusuf" size={84} />
        <div style={{ fontSize: 21, fontWeight: 700, marginTop: 6 }}>Hauwa Yusuf</div>
        <div className="ad-muted">Nursing Science · 400L</div>
      </div>
      <div className="ad-kvbox" style={{ marginTop: 12 }}>
        <button type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.go('admin-proof-open')}><span className="ad-kv-l">Matric</span><span className="ad-kv-v">GSU/21/NUR/0412</span></button>
        <button type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.go('admin-proof-open')}><span className="ad-kv-l">Invite</span><span className="ad-kv-v">Amina B. (class rep)</span></button>
        <button type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.go('admin-proof-open')}><span className="ad-kv-l">Duplicate check</span><span className="ad-kv-v" style={{ color: 'var(--ad-green)' }}>None</span></button>
        <button type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.go('admin-proof-open')}><span className="ad-kv-l">Age band</span><span className="ad-kv-v">18+</span></button>
      </div>
      <div className="ad-foot">
        <div style={{ display: 'flex', gap: 10 }}>
          <Btn v="danger" onClick={() => api.go('admin-reject-reasons')}>Reject</Btn>
          <Btn onClick={() => api.act('Approved')}>Approve</Btn>
        </div>
        <Btn v="gray" onClick={() => api.go('admin-reject-reasons')}>Request more info</Btn>
      </div>
    </div>
  );
}

export function AdminRejectReasons({ api }: { api: Api }) {
  const [reason, setReason] = useState('ID is blurry');
  const [text, setText] = useState('The number on the card ends in 1024, you typed 1042. Please upload a new photo.');
  const reasons = ['ID is blurry', 'Number doesn’t match', 'Not a GSU student', 'Duplicate account'];
  return (
    <div className="ad-page">
      <div className="ad-scrim-static" aria-hidden="true" />
      <div className="ad-sheet-wrap" role="dialog" aria-modal="true" aria-label="Why are you refusing this?">
        <div className="ad-sheet">
          <div className="ad-sheet-grab" aria-hidden="true" />
          <div className="ad-sheet-h"><span className="ad-sheet-t">Why are you refusing this?</span></div>
          <div className="ad-sheet-body">
            <div style={{ fontWeight: 600, marginBottom: 2 }}>Ibrahim Musa</div>
            <div className="ad-muted" style={{ marginBottom: 10 }}>200L Computer Science · waiting 3 h</div>
            <div className="ad-chips" style={{ padding: 0, margin: 0 }}>
              {reasons.map((r) => (
                <button key={r} type="button" className={`ad-chip hit-44${reason === r ? ' on' : ''}`} onClick={() => setReason(r)}>{r}</button>
              ))}
            </div>
            <textarea className="ad-area" style={{ minHeight: 84, marginTop: 10, background: 'var(--ad-fill)' }} aria-label="Message to applicant" value={text} onChange={(e) => setText(e.target.value)} />
            <div style={{ display: 'flex', gap: 10, marginTop: 12, paddingBottom: 16 }}>
              <Btn v="gray" onClick={() => api.external('su-moreinfo', 'More info asked')}>Ask for more info</Btn>
              <Btn v="dangerFill" onClick={() => api.external('su-rejected', 'Not approved')}>Refuse</Btn>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminProofOpen({ api }: { api: Api }) {
  return (
    <div className="ad-page">
      <Nav title="Proof · Ibrahim M." onBack={api.back} />
      <div className="ad-card">
        <div className="ad-card-title" style={{ marginTop: 0 }}>Student ID card photo</div>
        <div className="ad-card-sub">Uploaded 3 h ago · visible only to Approvals role</div>
      </div>
      <div className="ad-file-preview" style={{ height: 170, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '12px 16px 0', borderRadius: 20, background: '#1c1c1e', color: '#fff' }}>
        <FileText size={42} aria-hidden="true" />
      </div>
      <div className="ad-kvbox">
        {['Name matches', 'Number matches', 'Face is visible'].map((x) => (
          <div key={x} className="ad-kv"><CheckDot on /><span className="ad-kv-v" style={{ flex: 1, textAlign: 'left' }}>{x}</span></div>
        ))}
      </div>
      <div className="ad-foot">
        <Btn onClick={() => api.external('su-approved', 'Approved')}>Approve</Btn>
        <Btn v="gray" onClick={() => api.go('admin-reject-reasons')}>Refuse or ask…</Btn>
      </div>
    </div>
  );
}

export function AdminReportOpen({ api }: { api: Api }) {
  const [revealed, setRevealed] = useState(false);
  return (
    <div className="ad-page">
      <Nav title="Report #8841" onBack={api.back} />
      <div className="ad-card">
        <Badge tone="acc">Open</Badge>
        <div className="ad-card-title">Harassment · Chat message</div>
        <div className="ad-card-sub">Reported 3 times · @sani_g</div>
      </div>
      <button type="button" className="ad-quote ad-press hit-44" style={{ border: 0, textAlign: 'left', font: 'inherit', color: 'inherit', width: 'calc(100% - 32px)' }} onClick={() => { setRevealed(true); api.act('Reveal logged'); }}>
        <div className="ad-quote-w">Hidden content · tap to reveal</div>
        {revealed ? 'Bullying message text revealed to moderators only.' : '••••••••••••••••••••••••••••••••••••••••'}
      </button>
      <div className="ad-kvbox">
        <button type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.act('History opened')}><span className="ad-kv-l">Account history</span><span className="ad-kv-v">1 strike</span><ChevronRight size={16} className="ad-chev" /></button>
        <button type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.act('History opened')}><span className="ad-kv-l">Earlier reports</span><span className="ad-kv-v">2 dismissed</span><ChevronRight size={16} className="ad-chev" /></button>
      </div>
      <div className="ad-foot">
        <Btn v="dangerFill" onClick={() => api.act('Removed + strike added')}>Remove + strike</Btn>
        <Btn v="gray" onClick={() => api.act('Removed')}>Remove</Btn>
        <Btn v="gray" onClick={() => api.act('Dismissed')}>Dismiss</Btn>
      </div>
    </div>
  );
}

export function AdminAnonSecond({ api }: { api: Api }) {
  return (
    <div className="ad-page">
      <Nav title="Second approval" onBack={api.back} />
      <div className="ad-card">
        <Badge tone="red">Needs you</Badge>
        <div className="ad-card-title">Reveal author of report #8841?</div>
        <div className="ad-card-sub">Requested by Joy · reason: threat to a named student</div>
      </div>
      <div className="ad-steps">
        <div className="ad-step"><CheckDot on /><span><span className="ad-step-t" style={{ display: 'block' }}>Report opened</span><span className="ad-step-s" style={{ display: 'block' }}>Joy · 10:02</span></span></div>
        <div className="ad-step"><CheckDot on /><span><span className="ad-step-t" style={{ display: 'block' }}>Reason written</span><span className="ad-step-s" style={{ display: 'block' }}>Threat to a named student</span></span></div>
        <div className="ad-step"><CheckDot on={false} /><span><span className="ad-step-t" style={{ display: 'block' }}>Second approval</span><span className="ad-step-s" style={{ display: 'block' }}>You, now</span></span></div>
      </div>
      <div className="ad-note indigo">Per our Terms: only for safety or a legal order, always by two people, always recorded.</div>
      <div className="ad-foot">
        <Btn v="dangerFill" onClick={() => api.act('Approved · logged')}>Approve the check</Btn>
        <Btn v="gray" onClick={() => api.act('Refused · logged')}>Refuse</Btn>
      </div>
    </div>
  );
}

export function AdminAppealOpen({ api }: { api: Api }) {
  return (
    <div className="ad-page">
      <Nav title="Appeal #311" onBack={api.back} />
      <div className="ad-card">
        <Badge tone="gold">Waiting</Badge>
        <div className="ad-card-title">Strike for bullying</div>
        <div className="ad-card-sub">From Sani Garba · 2 days ago</div>
      </div>
      <div className="ad-quote"><div className="ad-quote-w">Their message</div>I was quoting a joke from the group chat…</div>
      <div className="ad-kvbox">
        <div className="ad-kv"><span className="ad-kv-l">Original reviewer</span><span className="ad-kv-v">Chidi O.</span></div>
        <div className="ad-kv"><span className="ad-kv-l">Decision</span><span className="ad-kv-v">Remove + strike</span></div>
      </div>
      <div className="ad-foot">
        <Btn onClick={() => api.act('Appeal overturned')}>Overturn</Btn>
        <Btn v="gray" onClick={() => api.act('Decision upheld')}>Uphold the decision</Btn>
      </div>
    </div>
  );
}

export function AdminFileReview({ api }: { api: Api }) {
  return (
    <div className="ad-page">
      <Nav title="Review upload" onBack={api.back} />
      <div className="ad-card">
        <div className="ad-card-title" style={{ marginTop: 0 }}>CSC 301 · Week 5 slides.pdf</div>
        <div className="ad-card-sub">Uploaded by @chidi.o · 2.4 MB</div>
      </div>
      <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '12px 16px 0', borderRadius: 20, background: 'var(--ad-fill)', color: 'var(--ad-l2)' }}>
        <FileText size={42} aria-hidden="true" />
      </div>
      <div className="ad-foot">
        <Btn onClick={() => api.act('Approved')}>Approve</Btn>
        <Btn v="gray" onClick={() => api.act('Refusal sent')}>Refuse with reason</Btn>
      </div>
    </div>
  );
}

export function AdminFlags({ api }: { api: Api }) {
  const live: [string, string][] = [['Anonymous', '#34c759'], ['Moments', '#ff9500'], ['Class check-in', '#34c759']];
  const hidden: [string, string, string][] = [
    ['Marketplace', 'Server guard pending', '#5856d6'],
    ['Ride share', 'Guard in progress', '#ff9500'],
    ['Anonymous comments', '', '#8e8e93'],
    ['Voice calls', '', '#8e8e93'],
  ];
  return (
    <div className="ad-page ad-tab">
      <Nav title="Feature flags" onBack={api.back} />
      <div className="ad-sec-h" style={{ paddingTop: 8 }}>Live</div>
      <div className="ad-listcard" style={{ marginTop: 0 }}>
        {live.map(([name, color]) => (
          <div key={name} className="ad-row2 hit-44">
            <span className="ad-ico" style={{ background: color }} aria-hidden="true"><SlidersHorizontal size={17} /></span>
            <span className="ad-row2-b"><span className="ad-row2-t">{name}</span></span>
            <Toggle on onChange={() => api.go('admin-flag-confirm')} label={`${name} flag`} />
          </div>
        ))}
      </div>
      <div className="ad-sec-h">Hidden</div>
      <div className="ad-listcard" style={{ marginTop: 0 }}>
        {hidden.map(([name, sub, color]) => (
          <div key={name} className="ad-row2 hit-44">
            <span className="ad-ico" style={{ background: color }} aria-hidden="true"><SlidersHorizontal size={17} /></span>
            <span className="ad-row2-b"><span className="ad-row2-t">{name}</span>{sub ? <span className="ad-row2-s">{sub}</span> : null}</span>
            <Toggle on={false} onChange={() => api.go('admin-flag-confirm')} label={`${name} flag`} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminFlagConfirm({ api }: { api: Api }) {
  const [reason, setReason] = useState('driver safety review…');
  return (
    <div className="ad-page">
      <Nav title="Feature flags" onBack={api.back} />
      <div className="ad-scrim-static" aria-hidden="true" />
      <div className="ad-modal-wrap" role="dialog" aria-modal="true" aria-label="Switch Ride share off?">
        <div className="ad-modal">
          <div className="ad-modal-t">Switch Ride share off?</div>
          <div className="ad-modal-m">About 340 people are using it right now. They’ll see “Rides is paused”.</div>
          <div className="ad-field" style={{ height: 44, marginBottom: 12, background: 'var(--ad-fill)' }}>
            <input aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} style={{ flex: 1, minWidth: 0, border: 0, background: 'transparent', color: 'inherit', font: 'inherit', fontSize: 14, outline: 0 }} />
          </div>
          <div className="ad-modal-a">
            <Btn v="gray" onClick={() => api.back()}>Cancel</Btn>
            <Btn v="dangerFill" onClick={() => api.act('Ride share switched off')}>Switch off</Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminPartners({ api }: { api: Api }) {
  const [tab, setTab] = useState('Deals');
  const deals: [string, string, string, string][] = [
    ['Jollof Thursday · 15% off', 'Mama Put Kitchen · ₦6,000 · 40 min ago', 'Review', 'orange'],
    ['Weekend Combo ₦1,500', 'Mama Put Kitchen · scheduled Sat', 'Approved', 'green'],
    ['Free binding on projects', 'Print & Copy Hub · ₦3,000', 'Review', 'orange'],
    ['Glow Salon · New partner', 'Business verification · CAC attached', 'Review', 'orange'],
  ];
  return (
    <div className="ad-page ad-tab">
      <Nav title="Partners & ads" onBack={api.back} />
      <div className="ad-pad" style={{ marginTop: 4 }}><Seg items={['Deals', 'Partners', 'Billing']} value={tab} onChange={setTab} /></div>
      {tab === 'Deals' ? (
        <div className="ad-listcard">
          {deals.map(([title, sub, tag, tone]) => (
            <button key={title} type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-ad-review')}>
              <span className="ad-row2-b"><span className="ad-row2-t">{title}</span><span className="ad-row2-s">{sub}</span></span>
              <span className={`ad-tag ${tone}`}>{tag}</span>
              <ChevronRight size={17} className="ad-chev" aria-hidden="true" />
            </button>
          ))}
        </div>
      ) : tab === 'Partners' ? (
        <div className="ad-listcard">
          <button type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-partner-tabs')}><span className="ad-ico" style={{ background: '#00875a' }} aria-hidden="true"><Store size={18} /></span><span className="ad-row2-b"><span className="ad-row2-t">Glow Salon</span><span className="ad-row2-s">Business verification · CAC attached</span></span><span className="ad-tag orange">Review</span><ChevronRight size={17} className="ad-chev" /></button>
          <button type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-partner-tabs')}><span className="ad-ico" style={{ background: '#ff9500' }} aria-hidden="true"><Store size={18} /></span><span className="ad-row2-b"><span className="ad-row2-t">Mama Put Kitchen</span><span className="ad-row2-s">Active partner · 2 deals live</span></span><ChevronRight size={17} className="ad-chev" /></button>
        </div>
      ) : (
        <div className="ad-listcard">
          <button type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-partner-tabs')}><span className="ad-ico" style={{ background: '#34c759' }} aria-hidden="true"><FileText size={18} /></span><span className="ad-row2-b"><span className="ad-row2-t">INV-0042 · ₦40,000</span><span className="ad-row2-s">Paid · 2 Mar</span></span><ChevronRight size={17} className="ad-chev" /></button>
          <button type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-partner-tabs')}><span className="ad-ico" style={{ background: '#ff9500' }} aria-hidden="true"><FileText size={18} /></span><span className="ad-row2-b"><span className="ad-row2-t">INV-0045 · ₦40,000</span><span className="ad-row2-s">Waiting for payment</span></span><ChevronRight size={17} className="ad-chev" /></button>
        </div>
      )}
    </div>
  );
}

export function AdminAdReview({ api }: { api: Api }) {
  return (
    <div className="ad-page">
      <Nav title="Review deal" onBack={api.back} right={<MoreHorizontal size={22} aria-hidden="true" />} />
      <div className="ad-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="ad-ico" style={{ background: '#ff9500', width: 40, height: 40 }} aria-hidden="true"><Store size={20} /></span>
          <span><span className="ad-card-title" style={{ display: 'block', marginTop: 0, fontSize: 18 }}>Mama Put Kitchen</span><span className="ad-card-sub" style={{ display: 'block', marginTop: 0 }}>Active partner · 2 live deals</span></span>
        </div>
      </div>
      <div style={{ height: 120, margin: '12px 16px 0', borderRadius: 20, background: 'linear-gradient(135deg,#f6d365,#fda085)' }} aria-hidden="true" />
      <div className="ad-card" style={{ marginTop: 10 }}>
        <Badge tone="gray">15% off · students</Badge>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
          <span style={{ flex: 1 }}>
            <div className="ad-card-title" style={{ marginTop: 0, fontSize: 18 }}>Jollof Thursday is back</div>
            <div className="ad-card-sub">300 m from Main Gate · till Fri</div>
          </span>
          <button type="button" className="ad-btn sm fill hit-44" onClick={() => api.go('admin-ad-review')}>Get deal</button>
        </div>
      </div>
      <div className="ad-sec-h" style={{ paddingBottom: 4 }}>Checklist</div>
      <div className="ad-kvbox" style={{ marginTop: 0 }}>
        {['Business is verified', 'Price and dates are clear', 'No misleading claims', 'Not about alcohol, betting or loans'].map((x, i) => (
          <div key={x} className="ad-kv"><span>{x}</span><CheckDot on={i !== 2} /></div>
        ))}
      </div>
      <div className="ad-foot">
        <div style={{ display: 'flex', gap: 10 }}>
          <Btn v="danger" onClick={() => api.go('admin-partner-tabs')}>Reject</Btn>
          <Btn onClick={() => api.go('admin-partners')}>Approve</Btn>
        </div>
        <Btn v="gray" onClick={() => api.go('admin-partner-tabs')}>Ask for changes</Btn>
      </div>
    </div>
  );
}

export function AdminLibrary({ api }: { api: Api }) {
  const [tab, setTab] = useState('Waiting');
  const rows: [string, string, string, string][] = [
    ['MTH 201 cheat-sheet', 'Ibrahim M. · 1 MB · auto-scan clean', 'Review', 'orange'],
    ['BIO 101 textbook.pdf', 'Chidi O. · 48 MB · possible copyright', 'Flagged', 'red'],
    ['PHY 102 past questions', 'Hauwa Y. · 6 MB', 'Review', 'orange'],
  ];
  return (
    <div className="ad-page ad-tab">
      <Nav title="Study Library review" onBack={api.back} />
      <div className="ad-pad" style={{ marginTop: 4 }}><Seg items={['Waiting', 'Reported', 'Removed']} value={tab} onChange={setTab} /></div>
      <div className="ad-listcard">
        {rows.map(([title, sub, tag, tone]) => (
          <button key={title} type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-file-review')}>
            <span className="ad-row2-b"><span className="ad-row2-t">{title}</span><span className="ad-row2-s">{sub}</span></span>
            <span className={`ad-tag ${tone}`}>{tag}</span>
            <ChevronRight size={17} className="ad-chev" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function AdminContent({ api }: { api: Api }) {
  const [tab, setTab] = useState('Clash');
  const rows: [string, string, string][] = [
    ['Gombe Trivia #40', 'Mon', 'green'],
    ['Gombe Trivia #41', 'Tue', 'green'],
    ['Gombe Trivia #42', 'Wed', 'green'],
    ['Draft: Campus slang quiz', 'Thu', 'red'],
    ['Nothing scheduled', 'Fri', 'red'],
  ];
  return (
    <div className="ad-page ad-tab">
      <Nav
        title="Content studio"
        onBack={api.back}
        right={<button type="button" className="ad-back ad-press hit-44" aria-label="New content" onClick={() => api.go('studio-compose')}><Plus size={24} aria-hidden="true" /></button>}
      />
      <div className="ad-pad" style={{ marginTop: 4 }}><Seg items={['Clash', 'Daily Drop', 'Spotlight']} value={tab} onChange={setTab} /></div>
      <div className="ad-sec-h" style={{ paddingTop: 14 }}>This week</div>
      <div className="ad-kvbox" style={{ marginTop: 0 }}>
        {rows.map(([title, day, tone]) => (
          <button key={title} type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.go('studio-compose')}>
            <span style={{ fontWeight: 500 }}>{title}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span className={`ad-tag ${tone}`} style={{ background: 'transparent', padding: 0 }}>{day}</span><ChevronRight size={16} className="ad-chev" /></span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function StudioCompose({ api }: { api: Api }) {
  const [type, setType] = useState('Clash');
  return (
    <div className="ad-page">
      <Nav title="New Clash question" onBack={api.back} />
      <div className="ad-pad" style={{ marginTop: 4 }}><Seg items={['Clash', 'Drop', 'Spotlight']} value={type} onChange={setType} /></div>
      <div style={{ padding: '14px 16px 0' }}>
        <div style={{ fontSize: 21, fontWeight: 700, lineHeight: 1.2 }}>Which faculty has the best vibes?</div>
        <div className="ad-muted" style={{ marginTop: 4 }}>Schedule: Monday 8:00 AM · Week 12</div>
      </div>
      <div className="ad-kvbox">
        <div className="ad-kv"><span style={{ fontWeight: 600 }}>Option 1</span><span className="ad-kv-l">Science</span></div>
        <div className="ad-kv"><span style={{ fontWeight: 600 }}>Option 2</span><span className="ad-kv-l">Arts</span></div>
        <div className="ad-kv"><span style={{ fontWeight: 600 }}>Option 3</span><span className="ad-kv-l">Law</span></div>
      </div>
      <div className="ad-pad" style={{ marginTop: 12 }}>
        <button type="button" className="ad-text-btn ad-press hit-44" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15 }} onClick={() => api.act('Option added')}>
          <span className="ad-ico" style={{ background: '#34c759', width: 26, height: 26, borderRadius: 8 }} aria-hidden="true"><Plus size={16} /></span>
          Add option
        </button>
      </div>
      <div className="ad-foot">
        <Btn onClick={() => api.act('Scheduled')}>Schedule</Btn>
        <Btn v="gray" onClick={() => api.external('clash-hub', 'Clash')}>Preview</Btn>
      </div>
    </div>
  );
}

export function AdminPartnerTabs({ api }: { api: Api }) {
  const [tab, setTab] = useState('Partners');
  return (
    <div className="ad-page">
      <Nav title="Partners" onBack={api.back} />
      <div className="ad-pad" style={{ marginTop: 4 }}><Seg items={['Deals', 'Partners', 'Billing']} value={tab} onChange={setTab} /></div>
      {tab === 'Billing' ? (
        <div className="ad-listcard">
          <div className="ad-row2"><span className="ad-ico" style={{ background: '#34c759' }} aria-hidden="true"><FileText size={18} /></span><span className="ad-row2-b"><span className="ad-row2-t">INV-0042 · ₦40,000</span><span className="ad-row2-s">Paid · 2 Mar</span></span></div>
          <div className="ad-row2"><span className="ad-ico" style={{ background: '#ff9500' }} aria-hidden="true"><FileText size={18} /></span><span className="ad-row2-b"><span className="ad-row2-t">INV-0045 · ₦40,000</span><span className="ad-row2-s">Waiting for payment</span></span></div>
        </div>
      ) : (
        <>
          <div className="ad-card">
            <div className="ad-card-title" style={{ marginTop: 0, fontSize: 19 }}>Mama Put Kitchen</div>
            <div className="ad-card-sub">Active partner · 2 live deals · ₦120,000 billed</div>
          </div>
          <div style={{ padding: '14px 20px 0' }}>
            <div className="ad-field-label">Ask for changes</div>
            <textarea className="ad-area" style={{ minHeight: 70, background: 'var(--ad-fill)' }} aria-label="Note to partner" defaultValue="Please add the end date to the deal photo." />
            <div style={{ marginTop: 10 }}><Btn v="gray" onClick={() => api.act('Message sent to partner')}>Ask for changes</Btn></div>
          </div>
        </>
      )}
      <div className="ad-foot">
        <Btn v="danger" onClick={() => api.act('Deal rejected · partner refunded')}>Reject deal</Btn>
      </div>
    </div>
  );
}

export function AdminWeb({ api }: { api: Api }) {
  return (
    <div className="ad-page">
      <Nav title="Admin on a computer" onBack={api.back} />
      <div className="ad-card">
        <div style={{ display: 'flex', gap: 0, height: 150, borderRadius: 14, overflow: 'hidden', border: '1px solid var(--ad-sep)' }}>
          <div style={{ width: 74, background: 'var(--ad-fill)', padding: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {['Home', 'Users', 'Approvals', 'Reports', 'Flags', 'Audit'].map((x, i) => (
              <span key={x} style={{ display: 'block', height: 10, borderRadius: 5, background: i === 1 ? 'var(--ad-green)' : 'var(--ad-sep)' }} />
            ))}
          </div>
          <div style={{ flex: 1, padding: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--ad-card)' }}>
            <span className="ad-muted">Approvals · 12</span>
          </div>
          <div style={{ width: 70, background: 'var(--ad-fill)' }} />
        </div>
        <div className="ad-muted" style={{ marginTop: 10 }}>Sidebar · table · detail panel (≥ 1024 px)</div>
      </div>
      <div className="ad-kvbox">
        <div className="ad-kv"><span className="ad-kv-l">/</span><span className="ad-kv-v">search</span></div>
        <div className="ad-kv"><span className="ad-kv-l">J K</span><span className="ad-kv-v">move</span></div>
        <div className="ad-kv"><span className="ad-kv-l">A</span><span className="ad-kv-v">approve</span></div>
        <div className="ad-kv"><span className="ad-kv-l">R</span><span className="ad-kv-v">refuse</span></div>
      </div>
      <div className="ad-note fill">Phone version stays for approvals and emergencies.</div>
    </div>
  );
}