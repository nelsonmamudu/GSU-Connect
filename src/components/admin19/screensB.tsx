import React, { useState } from 'react';
import {
  Archive, Ban, BellRing, BookOpen, Briefcase, Building2, CalendarCheck, Check, ChevronRight, Clock, Download, EyeOff,
  FileText, Flag, Info, Lock, Megaphone, MessageCircle, Paperclip, Phone, Plus, Search, Send, ShieldAlert, ShieldCheck,
  UserX, Users,
} from 'lucide-react';
import {
  Avatar, Badge, BarFill, Btn, CheckDot, Chips, Field, Nav, Progress, Radio, SearchBox, Seg, Sheet, Toggle, useTicker,
  type Api,
} from './base';

const rowBtn = 'ad-row2 hit-44';
const Siren = ShieldAlert;
const Smartphone = Phone;
const Store = Briefcase;
const UserMinus = UserX;

export function SupportOpen({ api }: { api: Api }) {
  return (
    <div className="ad-page">
      <Nav title="Support #4821" onBack={api.back} />
      <div className="ad-card">
        <Badge tone="gray">Mine</Badge>
        <div className="ad-card-title">I can’t see my courses</div>
        <div className="ad-card-sub">Ibrahim Musa · 200L CSC · iPhone 14</div>
      </div>
      <div className="ad-quote"><div className="ad-quote-w">Message</div>I changed my level and now my courses are gone.</div>
      <div className="ad-chips" style={{ padding: '12px 16px 0' }}>
        {['Reset level', 'Ask for ID', 'Thanks'].map((c) => (
          <button key={c} type="button" className="ad-chip hit-44" onClick={() => api.act(`${c} inserted`)}>{c}</button>
        ))}
      </div>
      <div className="ad-foot">
        <Btn onClick={() => api.act('Reply sent')}>Reply</Btn>
        <Btn v="gray" onClick={() => api.act('Assigned to you')}>Assign</Btn>
        <Btn v="gray" onClick={() => api.act('Closed · ticket tagged')}>Close</Btn>
      </div>
    </div>
  );
}

export function AdminAnonReveal({ api }: { api: Api }) {
  const [reason, setReason] = useState('Threat to someone’s safety');
  return (
    <div className="ad-page">
      <Nav title="Reveal request" onBack={api.back} />
      <div className="ad-note indigo" style={{ marginTop: 4 }}>
        <EyeOff size={15} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: 4 }} />
        “I’ll make Prof. X regret…” · Anonymous post · Law · 2h ago
      </div>
      <div className="ad-sec-h" style={{ paddingBottom: 2 }}>Reason (required)</div>
      <div className="ad-kvbox" style={{ marginTop: 0 }}>
        {['Threat to someone’s safety', 'Self-harm risk', 'Legal order'].map((r) => (
          <button key={r} type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, borderTop: '1px solid var(--ad-sep)', background: 'transparent', font: 'inherit', color: 'inherit', padding: '0 16px' }} onClick={() => setReason(r)}>
            <span style={{ fontWeight: 500 }}>{r}</span><Radio on={reason === r} />
          </button>
        ))}
      </div>
      <div className="ad-sec-h" style={{ paddingBottom: 2 }}>Approval</div>
      <div className="ad-kvbox" style={{ marginTop: 0 }}>
        <div className="ad-kv" style={{ minHeight: 52 }}><Avatar name="Amina Bello" size={32} /><span style={{ flex: 1, fontWeight: 500 }}>You · Founder</span><span className="ad-tag green">Requested</span></div>
        <div className="ad-kv" style={{ minHeight: 52 }}><Avatar name="Second approver" size={32} /><span style={{ flex: 1, fontWeight: 500 }}>Second approver</span><span className="ad-tag orange">Waiting</span></div>
      </div>
      <div className="ad-foot">
        <Btn onClick={() => api.go('admin-anon-second')}>Send for second approval</Btn>
      </div>
    </div>
  );
}

export function AdminAppeals({ api }: { api: Api }) {
  const rows: [string, string, string, string][] = [
    ['Post removed · harassment', 'Sani G. · “It was a joke between friends”', 'New', 'orange'],
    ['Strike 1', 'Blessing E. · “Wrong account”', 'New', 'orange'],
    ['Sign-up rejected', 'Applicant · “My ID was blurry”', 'Info sent', 'blue'],
  ];
  return (
    <div className="ad-page ad-tab">
      <Nav title="Appeals" onBack={api.back} />
      <div className="ad-listcard" style={{ marginTop: 8 }}>
        {rows.map(([title, sub, tag, tone]) => (
          <button key={title} type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-appeal-open')}>
            <span className="ad-row2-b"><span className="ad-row2-t">{title}</span><span className="ad-row2-s">{sub}</span></span>
            <span className={`ad-tag ${tone}`}>{tag}</span>
            <ChevronRight size={17} className="ad-chev" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function AdminDepartments({ api }: { api: Api }) {
  const rows: [string, string][] = [
    ['Faculty of Science', '9 departments · 142 courses'],
    ['Faculty of Law', '1 department · 38 courses'],
    ['Faculty of Management', '5 departments · 96 courses'],
  ];
  return (
    <div className="ad-page ad-tab">
      <Nav title="Departments & courses" onBack={api.back} />
      <div className="ad-listcard" style={{ marginTop: 8 }}>
        {rows.map(([title, sub]) => (
          <button key={title} type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-dept-open')}>
            <span className="ad-row2-b"><span className="ad-row2-t">{title}</span><span className="ad-row2-s">{sub}</span></span>
            <ChevronRight size={17} className="ad-chev" aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="ad-foot"><Btn onClick={() => api.go('admin-dept-open')}>Add department</Btn></div>
    </div>
  );
}

export function AdminGroups({ api }: { api: Api }) {
  const [filter, setFilter] = useState('All');
  const rows: [string, string, string, string][] = [
    ['CSC 301 · Class group', 'Class · active now', '128', '#007aff'],
    ['Hostel B · Girls', 'Hostel · 2 open reports', '212', '#ff3b30'],
    ['GDSC GSU', 'Club · active today', '412', '#34c759'],
    ['Gist Squad', 'Student-made · 1 report', '19', '#5856d6'],
  ];
  const shown = filter === 'All' ? rows : filter === 'Flagged' ? rows.filter((r) => r[1].includes('report')) : rows.filter((r) => r[1].startsWith(filter));
  return (
    <div className="ad-page ad-tab">
      <Nav title="Groups" onBack={api.back} />
      <div className="ad-pad" style={{ marginTop: 4 }}><SearchBox placeholder="Search 1,206 groups" /></div>
      <div className="ad-pad" style={{ marginTop: 8 }}><Chips items={['All', 'Class', 'Club', 'Hostel', 'Flagged · 3']} value={filter} onChange={(v) => setFilter(v.replace(' · 3', ''))} /></div>
      <div className="ad-listcard">
        {shown.map(([title, sub, count, color]) => (
          <button key={title} type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-group-open')}>
            <span className="ad-ico" style={{ background: color }} aria-hidden="true"><Users size={18} /></span>
            <span className="ad-row2-b"><span className="ad-row2-t">{title}</span><span className="ad-row2-s">{sub}</span></span>
            <span className="ad-muted">{count}</span>
            <ChevronRight size={17} className="ad-chev" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function AdminGroupOpen({ api }: { api: Api }) {
  return (
    <div className="ad-page ad-tab">
      <Nav title="Hostel B · Girls" onBack={api.back} />
      <div className="ad-stats">
        <div className="ad-stat"><div className="ad-stat-v">212</div><div className="ad-stat-l">members</div></div>
        <div className="ad-stat"><div className="ad-stat-v">4</div><div className="ad-stat-l">admins</div></div>
        <div className="ad-stat"><div className="ad-stat-v" style={{ color: 'var(--ad-red)' }}>2</div><div className="ad-stat-l">open reports</div></div>
      </div>
      <div className="ad-sec-h" style={{ paddingBottom: 2 }}>Admins</div>
      <div className="ad-kvbox" style={{ marginTop: 0 }}>
        <div className="ad-kv" style={{ minHeight: 52 }}><Avatar name="Hauwa Yusuf" size={34} /><span style={{ flex: 1 }}><span style={{ display: 'block', fontWeight: 500 }}>Hauwa Yusuf</span><span className="ad-muted" style={{ fontSize: 12 }}>Owner · created Oct 2024</span></span></div>
        <div className="ad-kv" style={{ minHeight: 52 }}><Avatar name="Zainab Aliyu" size={34} /><span style={{ flex: 1 }}><span style={{ display: 'block', fontWeight: 500 }}>Zainab Aliyu</span><span className="ad-muted" style={{ fontSize: 12 }}>Admin</span></span></div>
      </div>
      <div className="ad-sec-h" style={{ paddingBottom: 2 }}>Actions</div>
      <div className="ad-kvbox" style={{ marginTop: 0 }}>
        <button type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.act('Group locked')}><span className="ad-kv-l" style={{ color: 'var(--ad-ink)', display: 'flex', gap: 10, alignItems: 'center' }}><span className="ad-ico" style={{ background: '#ff9500', width: 28, height: 28, borderRadius: 8 }} aria-hidden="true"><Lock size={15} /></span>Lock group</span><ChevronRight size={16} className="ad-chev" /></button>
        <button type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.act('Group archived')}><span className="ad-kv-l" style={{ color: 'var(--ad-ink)', display: 'flex', gap: 10, alignItems: 'center' }}><span className="ad-ico" style={{ background: '#007aff', width: 28, height: 28, borderRadius: 8 }} aria-hidden="true"><Archive size={15} /></span>Archive group</span><ChevronRight size={16} className="ad-chev" /></button>
        <button type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.go('admin-user-actions')}><span className="ad-kv-l" style={{ color: 'var(--ad-ink)', display: 'flex', gap: 10, alignItems: 'center' }}><span className="ad-ico" style={{ background: '#ff3b30', width: 28, height: 28, borderRadius: 8 }} aria-hidden="true"><UserMinus size={15} /></span>Remove a member</span><ChevronRight size={16} className="ad-chev" /></button>
        <button type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.go('admin-report-open')}><span className="ad-kv-l" style={{ color: 'var(--ad-ink)', display: 'flex', gap: 10, alignItems: 'center' }}><span className="ad-ico" style={{ background: '#ff3b30', width: 28, height: 28, borderRadius: 8 }} aria-hidden="true"><Flag size={15} /></span>Open reports</span><span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className="ad-muted">2</span><ChevronRight size={16} className="ad-chev" /></span></button>
      </div>
    </div>
  );
}

export function AdminInvites({ api }: { api: Api }) {
  const rows: [string, string, string, string][] = [
    ['CSC200-8H3KQ2PA', 'Amina B. · 41 of 60 used', 'Active', 'green'],
    ['LAW100-X7M4TD9Z', 'Zainab A. · 60 of 60 used', 'Used up', 'gray'],
    ['NUR400-2PQW8LJC', 'Hauwa Y. · stopped', 'Stopped', 'red'],
  ];
  return (
    <div className="ad-page ad-tab">
      <Nav title="Invite codes" onBack={api.back} />
      <div className="ad-listcard" style={{ marginTop: 8 }}>
        {rows.map(([code, sub, tag, tone]) => (
          <button key={code} type="button" className="ad-row2 hit-44" onClick={() => api.external('ambassador-codes', 'Ambassador codes')}>
            <span className="ad-row2-b"><span className="ad-row2-t" style={{ fontSize: 14, letterSpacing: '0.01em' }}>{code}</span><span className="ad-row2-s">{sub}</span></span>
            <span className={`ad-tag ${tone}`}>{tag}</span>
            <ChevronRight size={17} className="ad-chev" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function AdminSupport({ api }: { api: Api }) {
  const [tab, setTab] = useState('Open');
  const rows: [string, string, string][] = [
    ['I can’t check in to class', 'Blessing E. · iOS 18 · 12m', 'Urgent'],
    ['Wrong department on my profile', 'Chidi O. · 1h', ''],
    ['Bug: voice note stuck at 0:00', 'Amina B. · Android 14 · 3h', ''],
  ];
  return (
    <div className="ad-page ad-tab">
      <Nav title="Support inbox" onBack={api.back} />
      <div className="ad-pad" style={{ marginTop: 4 }}><Seg items={['Open', 'Mine', 'Closed']} value={tab} onChange={setTab} /></div>
      <div className="ad-listcard">
        {rows.map(([title, sub, tag]) => (
          <button key={title} type="button" className="ad-row2 hit-44" onClick={() => api.go('support-open')}>
            <span className="ad-row2-b"><span className="ad-row2-t">{title}</span><span className="ad-row2-s">{sub}</span></span>
            {tag ? <span className="ad-tag red">{tag}</span> : null}
            <ChevronRight size={17} className="ad-chev" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function AdminHealth({ api }: { api: Api }) {
  const [maint, setMaint] = useState(false);
  const [force, setForce] = useState(true);
  const versions: [string, string, number][] = [['2.4.0 · iOS', '61%', 61], ['2.4.0 · Android', '34%', 34], ['2.3.x', '5%', 5]];
  return (
    <div className="ad-page ad-tab">
      <Nav title="App health" onBack={api.back} />
      <div className="ad-stats" style={{ marginTop: 8 }}>
        <div className="ad-stat"><div className="ad-stat-l">Crash-free</div><div className="ad-stat-v" style={{ color: 'var(--ad-green)' }}>99.7%</div></div>
        <div className="ad-stat"><div className="ad-stat-l">p95 load</div><div className="ad-stat-v">1.4 s</div></div>
      </div>
      <div className="ad-sec-h" style={{ paddingBottom: 2 }}>Versions in use</div>
      <div className="ad-kvbox" style={{ marginTop: 0 }}>
        {versions.map(([v, pct, n]) => (
          <div key={v} className="ad-kv" style={{ display: 'block', padding: '10px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><span style={{ fontWeight: 500 }}>{v}</span><span className="ad-muted">{pct}</span></div>
            <Progress pct={n} tone="green" height={6} />
          </div>
        ))}
      </div>
      <div className="ad-sec-h" style={{ paddingBottom: 2 }}>Switches</div>
      <div className="ad-kvbox" style={{ marginTop: 0 }}>
        <div className="ad-kv"><span style={{ fontWeight: 500 }}>Maintenance mode</span><Toggle on={maint} onChange={setMaint} label="Maintenance mode" /></div>
        <div className="ad-kv"><span style={{ fontWeight: 500 }}>Force update below 2.3.0</span><Toggle on={force} onChange={setForce} label="Force update" /></div>
      </div>
      <div className="ad-sec-h" style={{ paddingBottom: 2 }}>Top crash</div>
      <div className="ad-kvbox" style={{ marginTop: 0 }}>
        <button type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.act('Stack summary opened')}>
          <span style={{ textAlign: 'left' }}><span style={{ display: 'block', fontWeight: 500 }}>Voice note recorder</span><span className="ad-muted" style={{ fontSize: 12 }}>Android 14 · 41 users</span></span>
          <ChevronRight size={16} className="ad-chev" />
        </button>
      </div>
    </div>
  );
}

export function AdminSecurity({ api }: { api: Api }) {
  const [two, setTwo] = useState(true);
  return (
    <div className="ad-page ad-tab">
      <Nav title="Two-step sign-in" onBack={api.back} />
      <div className="ad-listcard" style={{ marginTop: 8 }}>
        <div className="ad-row2 hit-44">
          <span className="ad-ico" style={{ background: '#34c759' }} aria-hidden="true"><ShieldCheck size={18} /></span>
          <span className="ad-row2-b"><span className="ad-row2-t">Two-step sign-in</span></span>
          <Toggle on={two} onChange={setTwo} label="Two-step sign-in" />
        </div>
        <button type="button" className="ad-row2 hit-44" onClick={() => api.external('twostep-setup', 'Two-step setup')}>
          <span className="ad-ico" style={{ background: '#007aff' }} aria-hidden="true"><Smartphone size={18} /></span>
          <span className="ad-row2-b"><span className="ad-row2-t">Authenticator app</span><span className="ad-row2-s">Set up</span></span>
          <ChevronRight size={17} className="ad-chev" aria-hidden="true" />
        </button>
      </div>
      <div className="ad-sec-h" style={{ paddingBottom: 2 }}>Active sessions</div>
      <div className="ad-kvbox" style={{ marginTop: 0 }}>
        <button type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.go('admin-twostep-signin')}>
          <span style={{ textAlign: 'left' }}><span style={{ display: 'block', fontWeight: 500 }}>iPhone 15 · Gombe</span><span className="ad-muted" style={{ fontSize: 12 }}>This device</span></span>
          <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className="ad-tag green">Now</span><ChevronRight size={16} className="ad-chev" /></span>
        </button>
        <button type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.go('admin-twostep-signin')}>
          <span style={{ textAlign: 'left' }}><span style={{ display: 'block', fontWeight: 500 }}>Chrome · Windows</span><span className="ad-muted" style={{ fontSize: 12 }}>2h ago</span></span>
          <ChevronRight size={16} className="ad-chev" />
        </button>
      </div>
      <div className="ad-foot">
        <Btn v="gray" onClick={() => api.act('Signed out everywhere')}>Sign out everywhere</Btn>
      </div>
    </div>
  );
}

export function AdminTwostepSignin({ api }: { api: Api }) {
  const [code, setCode] = useState(['4', '8', '', '', '', '']);
  return (
    <div className="ad-page">
      <Nav title="Enter your code" onBack={api.back} />
      <div className="ad-pad" style={{ marginTop: 6 }}>
        <div className="ad-muted">Open your authenticator app and type the 6-digit code for GSU Connect.</div>
      </div>
      <div style={{ display: 'flex', gap: 8, padding: '18px 16px 0' }}>
        {code.map((d, i) => (
          <input
            key={i}
            aria-label={`Digit ${i + 1}`}
            inputMode="numeric"
            maxLength={1}
            value={d}
            onChange={(e) => setCode((c) => c.map((x, j) => (j === i ? e.target.value.slice(-1) : x)))}
            className={`ad-code hit-44${i === 2 ? ' on' : ''}`}
          />
        ))}
      </div>
      <div className="ad-pad" style={{ marginTop: 12 }}>
        <button type="button" className="ad-text-btn ad-press hit-44" onClick={() => api.act('Spare code accepted')}>Use a spare code instead</button>
      </div>
      <div className="ad-foot">
        <Btn onClick={() => api.go('admin-dashboard')}>Verify</Btn>
      </div>
    </div>
  );
}

export function AdminModeration({ api }: { api: Api }) {
  return (
    <div className="ad-page ad-tab">
      <Nav title="Reports · 7" onBack={api.back} />
      <div className="ad-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Badge tone="red">Harassment</Badge><span className="ad-muted">3 reports · score 0.91</span></div>
        <button type="button" className="ad-quote ad-press hit-44" style={{ border: 0, margin: '10px 0 4px', width: '100%', textAlign: 'left', font: 'inherit', color: 'inherit' }} onClick={() => api.go('admin-report-open')}>
          “Hidden text, tap to reveal for review!”
        </button>
        <div className="ad-card-sub">Anonymous post · author sealed</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          <Btn v="gray" size="sm" onClick={() => api.act('Dismissed')}>Dismiss</Btn>
          <Btn v="gray" size="sm" onClick={() => api.act('Removed')}>Remove</Btn>
          <Btn v="dangerFill" size="sm" onClick={() => api.act('Removed + strike added')}>Remove + strike</Btn>
        </div>
      </div>
      <div className="ad-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Badge tone="gold">Spam</Badge><span className="ad-muted">1 report</span></div>
        <button type="button" className="ad-quote ad-press hit-44" style={{ border: 0, margin: '10px 0 4px', width: '100%', textAlign: 'left', font: 'inherit', color: 'inherit' }} onClick={() => api.go('admin-report-open')}>
          “Win ₦50,000 now click link…”
        </button>
        <div className="ad-card-sub">Anonymous post · author sealed</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          <Btn v="gray" size="sm" onClick={() => api.act('Dismissed')}>Dismiss</Btn>
          <Btn v="gray" size="sm" onClick={() => api.act('Removed')}>Remove</Btn>
        </div>
      </div>
    </div>
  );
}

export function AdminComments({ api }: { api: Api }) {
  const [tab, setTab] = useState('Reported');
  const rows: [string, string, string, string][] = [
    ['Blessing Eze', 'You people are useless, nobody asked for your opinion.', 'Harassment', 'red'],
    ['Sani Garba', 'Message me for the answers to MTH 201, ₦500 only.', 'Spam', 'orange'],
    ['Chidi Okafor', 'Lol this is hilarious', 'Mistaken', 'gray'],
  ];
  return (
    <div className="ad-page ad-tab">
      <Nav title="Comments · 18" onBack={api.back} />
      <div className="ad-pad ad-scroll" style={{ marginTop: 2 }}><Chips items={['Reported', 'Filter-flagged', 'Anonymous', 'Under appeal']} value={tab} onChange={setTab} /></div>
      <div className="ad-listcard" style={{ marginTop: 4 }}>
        {rows.map(([name, text, tag, tone]) => (
          <button key={name} type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-comment-open')}>
            <Avatar name={name} size={36} />
            <span className="ad-row2-b">
              <span className="ad-row2-t" style={{ fontSize: 14 }}>{name}</span>
              <span className="ad-row2-s" style={{ fontSize: 14, color: 'var(--ad-ink)' }}>{text}</span>
              <span className="ad-row2-s">{tag === 'Harassment' ? 'On ‘Faculty Week recap’ · 2 reports' : tag === 'Spam' ? 'On ‘Exam tips’ · 1 report' : 'On ‘Hostel B light again’ · 1 report'}</span>
            </span>
            <span className={`ad-tag ${tone}`}>{tag}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function AdminCommentOpen({ api }: { api: Api }) {
  return (
    <div className="ad-page ad-tab">
      <Nav title="Comment" onBack={api.back} />
      <div className="ad-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Avatar name="Blessing Eze" size={38} />
          <span><span style={{ display: 'block', fontWeight: 600 }}>Blessing Eze</span><span className="ad-muted" style={{ fontSize: 12 }}>300L Accounting · 2 earlier reports</span></span>
        </div>
        <div className="ad-quote" style={{ margin: '12px 0 0' }}>You people are useless, nobody asked for your opinion.</div>
      </div>
      <div className="ad-quote"><div className="ad-quote-w">Under this post</div>Faculty Week recap · what did you think?</div>
      <div className="ad-note" style={{ background: 'rgba(255,59,48,.1)', color: 'var(--ad-red)', fontWeight: 600 }}>
        <Flag size={14} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: 6 }} />2 reports: Harassment
      </div>
      <div className="ad-foot">
        <div style={{ display: 'flex', gap: 10 }}>
          <Btn v="gray" onClick={() => api.act('Kept · reports closed')}>Keep</Btn>
          <Btn v="gray" onClick={() => api.act('Hidden by moderators')}>Hide</Btn>
        </div>
        <Btn v="dangerFill" onClick={() => api.act('Removed · author told the rule')}>Remove</Btn>
        <Btn v="gray" onClick={() => api.external('my-strikes', 'Strikes')}>Remove and add a strike</Btn>
      </div>
    </div>
  );
}

export function AdminAudit({ api }: { api: Api }) {
  const rows: [string, string, string][] = [
    ['Flag changed', 'Marketplace', '2m'],
    ['Account approved', 'GSU/21/NUR/0412 · Admin', '14m'],
    ['Post removed', 'Anonymous · harassment · Mod · Amina', '1h'],
    ['Password reset', 'GSU/20/LAW/1120 · Admin', '3h'],
  ];
  return (
    <div className="ad-page ad-tab">
      <Nav title="Audit log" onBack={api.back} />
      <div className="ad-listcard" style={{ marginTop: 8 }}>
        {rows.map(([title, sub, time]) => (
          <button key={title} type="button" className="ad-row2 hit-44" onClick={() => api.go('admin-audit-detail')}>
            <span className="ad-dot" aria-hidden="true" />
            <span className="ad-row2-b"><span className="ad-row2-t">{title}</span><span className="ad-row2-s">{sub}</span></span>
            <span className="ad-muted">{time}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function AdminAuditDetail({ api }: { api: Api }) {
  return (
    <div className="ad-page">
      <Nav title="Audit record" onBack={api.back} />
      <div className="ad-card">
        <div className="ad-card-title" style={{ marginTop: 0 }}>Joy suspended @sani_g</div>
        <div className="ad-card-sub">Today 10:41 · Admin web · Abuja</div>
      </div>
      <div className="ad-kvbox">
        <div className="ad-kv"><span className="ad-kv-l">Action</span><span className="ad-kv-v">Suspend 7 days</span></div>
        <div className="ad-kv"><span className="ad-kv-l">Reason</span><span className="ad-kv-v">Strike 3</span></div>
        <div className="ad-kv"><span className="ad-kv-l">Before → after</span><span className="ad-kv-v">Active → Suspended</span></div>
        <div className="ad-kv"><span className="ad-kv-l">Device</span><span className="ad-kv-v">Chrome · Windows</span></div>
      </div>
      <div className="ad-foot"><Btn onClick={() => api.act('Filtered')}>Filter the log</Btn></div>
    </div>
  );
}

export function AdminDataRequests({ api }: { api: Api }) {
  const rows: [string, string, string, string][] = [
    ['Download · Amina B.', 'Due today', 'Today', 'red'],
    ['Delete · Sani G.', 'Removal on 11 Apr · 28 days left', '', ''],
    ['Correct name · Hauwa Y.', 'Needs ID check', 'Due 2 d', 'orange'],
  ];
  return (
    <div className="ad-page">
      <Nav title="Data requests" onBack={api.back} />
      <div className="ad-card">
        <div className="ad-card-title" style={{ marginTop: 0 }}>6 open · 1 due today</div>
      </div>
      <div className="ad-listcard">
        {rows.map(([title, sub, tag, tone], i) => (
          <div key={title} className="ad-row2">
            <span className="ad-ico" style={{ background: i === 0 ? '#007aff' : i === 1 ? '#ff3b30' : '#ff9500' }} aria-hidden="true">{i === 0 ? <Download size={17} /> : <FileText size={17} />}</span>
            <span className="ad-row2-b"><span className="ad-row2-t">{title}</span><span className="ad-row2-s">{sub}</span></span>
            {tag ? <span className={`ad-tag ${tone}`}>{tag}</span> : null}
          </div>
        ))}
      </div>
      <div className="ad-foot"><Btn onClick={() => api.act('File generated')}>Fulfil next request</Btn></div>
    </div>
  );
}

export function AdminKeywords({ api }: { api: Api }) {
  const [text, setText] = useState('I’ll find Sani Garba and hurt him');
  const rows: [string, string, number, string][] = [
    ['Blocked words', '74', 74, '#ff9500'],
    ['Protected names', '31', 31, '#ff3b30'],
    ['Blocked links', '23', 23, '#007aff'],
  ];
  return (
    <div className="ad-page">
      <Nav title="Safety filters" onBack={api.back} />
      <div className="ad-card">
        <div className="ad-card-title" style={{ marginTop: 0 }}>128 rules · last changed yesterday</div>
      </div>
      <div className="ad-listcard">
        {rows.map(([title, n, , color]) => (
          <button key={title} type="button" className="ad-row2 hit-44" onClick={() => api.act('Rules opened')}>
            <span className="ad-ico" style={{ background: color }} aria-hidden="true"><ShieldCheck size={18} /></span>
            <span className="ad-row2-b"><span className="ad-row2-t">{title}</span></span>
            <span className="ad-muted">{n}</span>
            <ChevronRight size={17} className="ad-chev" aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="ad-pad" style={{ marginTop: 14 }}>
        <div className="ad-field-label">Test a sentence</div>
        <textarea className="ad-area" style={{ minHeight: 64, background: 'var(--ad-fill)', padding: 12, fontSize: 15 }} aria-label="Test a sentence" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="ad-note" style={{ margin: '10px 0 0', background: 'rgba(255,59,48,.1)', color: 'var(--ad-red)' }}>
          Would be stopped: names a person + threat
        </div>
      </div>
      <div className="ad-foot"><Btn onClick={() => api.act('Rule added')}>Add a rule</Btn></div>
    </div>
  );
}

export function AdminCampaigns({ api }: { api: Api }) {
  const [title, setTitle] = useState('Exam timetable is out');
  return (
    <div className="ad-page">
      <Nav title="Campaigns" onBack={api.back} />
      <div className="ad-pad" style={{ marginTop: 6 }}>
        <div className="ad-field-label">Title</div>
        <div className="ad-field" style={{ background: 'var(--ad-fill)' }}>
          <input aria-label="Campaign title" value={title} onChange={(e) => setTitle(e.target.value)} style={{ flex: 1, minWidth: 0, border: 0, background: 'transparent', color: 'inherit', font: 'inherit', fontSize: 15, outline: 0 }} />
        </div>
        <div className="ad-muted" style={{ marginTop: 8 }}>Audience: 300L · 1,240 students · Scheduled Mon 7 AM</div>
      </div>
      <div className="ad-kvbox" style={{ marginTop: 14 }}>
        <div className="ad-kv"><span className="ad-kv-l">Channel</span><span className="ad-kv-v">Push + banner</span></div>
        <div className="ad-kv"><span className="ad-kv-l">Estimated reach</span><span className="ad-kv-v">1,180</span></div>
        <div className="ad-kv"><span className="ad-kv-l">Approval</span><span className="ad-kv-v">Not needed (&lt; 5k)</span></div>
      </div>
      <div className="ad-foot">
        <Btn onClick={() => api.act('Campaign scheduled')}>Schedule</Btn>
        <Btn v="gray" onClick={() => api.act('Test sent')}>Send test to me</Btn>
      </div>
    </div>
  );
}

export function AdminSchools({ api }: { api: Api }) {
  const colors: [string, string][] = [['Primary', '#00875a'], ['Accent', '#0b7a52'], ['Gold', '#d99a00'], ['FUK primary', '#5b2ea6'], ['FUK accent', '#f2994a']];
  return (
    <div className="ad-page">
      <Nav title="School settings" onBack={api.back} />
      <div className="ad-card">
        <div className="ad-card-title" style={{ marginTop: 0 }}>GSU Connect</div>
        <div className="ad-card-sub">Gombe State University · gsu.edu.ng</div>
      </div>
      <div className="ad-pad" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
        {colors.map(([name, hex]) => (
          <button key={name} type="button" className="ad-chip ad-press hit-44" style={{ background: hex, color: '#fff', border: 0 }} onClick={() => api.act(`${name} colour selected`)}>{name}</button>
        ))}
      </div>
      <div className="ad-kvbox" style={{ marginTop: 14 }}>
        <div className="ad-kv"><span className="ad-kv-l">Staff email domain</span><span className="ad-kv-v">gsu.edu.ng</span></div>
        <div className="ad-kv"><span className="ad-kv-l">Departments</span><span className="ad-kv-v">15</span></div>
      </div>
      <div className="ad-foot"><Btn onClick={() => api.act('New school draft created')}>Add another school</Btn></div>
    </div>
  );
}

export function MgmtInsights({ api }: { api: Api }) {
  return (
    <div className="ad-page ad-tab">
      <Nav title="Campus insights" onBack={api.back} right={<Badge tone="gold">Management</Badge>} />
      <div className="ad-card">
        <div className="ad-card-sub" style={{ marginTop: 0 }}>Sentiment · last 7 days</div>
        <div className="ad-big" style={{ color: 'var(--ad-green)', marginTop: 2 }}>62% <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--ad-green)' }}>positive</span></div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 46, marginTop: 12 }}>
          {[42, 55, 40, 58, 50, 64, 60].map((h, i) => (
            <span key={i} style={{ flex: 1, height: `${h}%`, borderRadius: 6, background: 'var(--ad-green)' }} aria-hidden="true" />
          ))}
        </div>
      </div>
      <div className="ad-sec-h" style={{ paddingBottom: 2 }}>Top concerns</div>
      <div className="ad-kvbox" style={{ marginTop: 0 }}>
        <button type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.external('mgmt-concern', 'Concern')}><span style={{ fontWeight: 500 }}>Hostel water supply</span><span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><span className="ad-muted">↑ 38%</span><ChevronRight size={16} className="ad-chev" /></span></button>
        <button type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.external('mgmt-concern', 'Concern')}><span style={{ fontWeight: 500 }}>Exam timetable clash</span><span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><span className="ad-muted">↑ 21%</span><ChevronRight size={16} className="ad-chev" /></span></button>
        <button type="button" className="ad-kv hit-44" style={{ width: '100%', border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }} onClick={() => api.external('mgmt-concern', 'Concern')}><span style={{ fontWeight: 500 }}>Transport fares</span><span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><span className="ad-muted">↓ 9%</span><ChevronRight size={16} className="ad-chev" /></span></button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '14px 16px 0' }}>
        {([
          ['Attendance trends', CalendarCheck, 'mgmt-attendance'],
          ['Official channel', Megaphone, 'mgmt-channel'],
          ['Surveys', FileText, 'mgmt-survey'],
          ['Emergency broadcast', Siren, 'mgmt-broadcast'],
        ] as [string, typeof CalendarCheck, string][]).map(([label, Ico, to]) => (
          <button key={label} type="button" className="ad-tile ad-press hit-44" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} onClick={() => (to === 'mgmt-survey' ? api.external('mgmt-survey', 'Surveys') : api.go(to as Parameters<Api['go']>[0]))}>
            <Ico size={20} aria-hidden="true" style={{ color: 'var(--ad-green)', flex: '0 0 auto' }} />
            <span className="ad-tile-t">{label}</span>
          </button>
        ))}
      </div>
      <div className="ad-note fill"><EyeOff size={14} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: 4 }} />Aggregate only. Management never sees who posted anonymously.</div>
    </div>
  );
}

export function MgmtAttendance({ api }: { api: Api }) {
  const [fac, setFac] = useState('All faculties');
  const low: [string, number][] = [['GST 111 · Use of English', 61], ['MTH 101 · Calculus', 64], ['PHY 102 · Mechanics', 69]];
  return (
    <div className="ad-page ad-tab">
      <Nav title="Attendance trends" onBack={api.back} right={<Badge tone="gold">Management</Badge>} />
      <div className="ad-pad" style={{ marginTop: 4 }}><Chips items={['All faculties', 'Science', 'Law', 'Management']} value={fac} onChange={setFac} /></div>
      <div className="ad-card">
        <div className="ad-card-sub" style={{ marginTop: 0 }}>Average attendance · last 8 weeks</div>
        <div className="ad-big" style={{ marginTop: 2 }}>78% <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ad-red)' }}>↓ 4 pts</span></div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 54, marginTop: 12 }}>
          {[72, 78, 74, 82, 76, 80, 70, 66].map((h, i) => (
            <span key={i} style={{ flex: 1, height: `${h}%`, borderRadius: 6, background: 'var(--ad-green)' }} aria-hidden="true" />
          ))}
        </div>
      </div>
      <div className="ad-sec-h" style={{ paddingBottom: 2 }}>Lowest attendance this week</div>
      <div className="ad-kvbox" style={{ marginTop: 0 }}>
        {low.map(([label, pct]) => (
          <div key={label} className="ad-kv" style={{ display: 'block', padding: '10px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><span style={{ fontWeight: 500 }}>{label}</span><span className="ad-muted">{pct}%</span></div>
            <Progress pct={pct} tone="green" height={6} />
          </div>
        ))}
      </div>
      <div className="ad-foot"><Btn icon={Download} onClick={() => api.act('CSV exported for the registry')}>Export for the registry</Btn></div>
    </div>
  );
}

export function MgmtChannel({ api }: { api: Api }) {
  const [aud, setAud] = useState('Everyone');
  const [push, setPush] = useState(false);
  return (
    <div className="ad-page">
      <Nav title="Official channel" leftText="Cancel" onBack={api.back} right={<button type="button" className="ad-text-btn ad-press hit-44" onClick={() => api.go('mgmt-channel-sent')}>Send</button>} />
      <div className="ad-pad" style={{ marginTop: 4 }}>
        <div className="ad-field-label">Title</div>
        <div className="ad-field" style={{ background: 'var(--ad-fill)' }}><span className="ad-field-v">Exam timetable released</span></div>
        <div className="ad-field-label" style={{ marginTop: 12 }}>Message</div>
        <textarea className="ad-area" style={{ minHeight: 96, background: 'var(--ad-card)', boxShadow: '0 0 0 2px var(--ad-green)' }} aria-label="Message" defaultValue="The first-semester exam timetable is now on the Registry notice board and in Notices." />
      </div>
      <div className="ad-pad" style={{ marginTop: 12 }}>
        <div className="ad-field-label">Audience</div>
        <div style={{ display: 'flex', gap: 8 }}>
          {['Everyone', 'Faculty', 'Level'].map((a) => (
            <button key={a} type="button" className={`ad-chip hit-44${aud === a ? ' on' : ''}`} onClick={() => setAud(a)}>{a}</button>
          ))}
        </div>
      </div>
      <div className="ad-kvbox" style={{ marginTop: 12 }}>
        <div className="ad-kv"><span style={{ fontWeight: 500 }}>Send a push notification</span><Toggle on={push} onChange={setPush} label="Send a push notification" /></div>
      </div>
    </div>
  );
}

export function MgmtChannelSent({ api }: { api: Api }) {
  return (
    <div className="ad-page">
      <Nav title="Official channel" onBack={api.back} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '24px 20px 0', textAlign: 'center' }}>
        <span style={{ display: 'flex', height: 72, width: 72, alignItems: 'center', justifyContent: 'center', borderRadius: 20, background: 'var(--ad-gold)', color: '#fff' }} aria-hidden="true"><Megaphone size={34} /></span>
        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 16 }}>Waiting for approval</div>
        <div className="ad-muted" style={{ marginTop: 6 }}>Registrar Mrs. Aliyu must approve before this reaches 14,200 students.</div>
      </div>
      <div className="ad-steps">
        <div className="ad-step"><CheckDot on /><span><span className="ad-step-t" style={{ display: 'block' }}>Written by you</span><span className="ad-step-s" style={{ display: 'block' }}>2:14 PM</span></span></div>
        <div className="ad-step"><CheckDot on={false} /><span><span className="ad-step-t" style={{ display: 'block' }}>Second approver</span><span className="ad-step-s" style={{ display: 'block' }}>Registrar’s Office</span></span></div>
        <div className="ad-step"><CheckDot on={false} /><span><span className="ad-step-t" style={{ display: 'block', color: 'var(--ad-l2)' }}>Live in Official channel</span></span></div>
      </div>
      <div className="ad-foot">
        <Btn onClick={() => api.external('official-channel', 'Official channel')}>View as students see it</Btn>
        <Btn v="gray" onClick={() => api.act('Withdrawn')}>Withdraw</Btn>
      </div>
    </div>
  );
}

export function MgmtBroadcast({ api }: { api: Api }) {
  return (
    <div className="ad-page ad-tab">
      <Nav title="Emergency broadcast" onBack={api.back} />
      <div className="ad-note" style={{ background: 'rgba(255,59,48,.12)', color: 'var(--ad-red)', fontWeight: 600 }}>
        <Siren size={15} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: 6 }} />
        This reaches all 8,412 students immediately, even at night.
      </div>
      <div className="ad-pad" style={{ marginTop: 12 }}>
        <div className="ad-field-label">Title</div>
        <div className="ad-field" style={{ background: 'var(--ad-fill)' }}><span className="ad-field-v">Campus closed tomorrow</span></div>
        <div className="ad-field-label" style={{ marginTop: 12 }}>Message</div>
        <textarea className="ad-area" style={{ minHeight: 86, background: 'var(--ad-fill)' }} aria-label="Emergency message" defaultValue="Due to flooding, all lectures are suspended…" />
      </div>
      <div className="ad-foot">
        <Btn v="dangerFill" icon={Siren} onClick={() => api.external('emergency-compose', 'Emergency compose')}>Send to all students</Btn>
      </div>
    </div>
  );
}

export function ModHome({ api }: { api: Api }) {
  const rows: [string, string, string, string][] = [
    ['Harassment · Comment', '3 reports · 12m', 'Vote', 'red'],
    ['Nudity · Photo post', '2 reports · 40m', 'Vote', 'red'],
    ['Spam · Marketplace-style post', '6 reports · 1h', '1 of 2', 'orange'],
  ];
  return (
    <div className="ad-page ad-tab">
      <Nav title="Moderator home" onBack={api.back} />
      <div className="ad-listcard" style={{ marginTop: 8 }}>
        {rows.map(([title, sub, tag, tone]) => (
          <button key={title} type="button" className="ad-row2 hit-44" onClick={() => api.external('mod-report-open', 'Report')}>
            <span className="ad-row2-b"><span className="ad-row2-t">{title}</span><span className="ad-row2-s">{sub}</span></span>
            <span className={`ad-tag ${tone}`}>{tag}</span>
            <ChevronRight size={17} className="ad-chev" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function LectQuestions({ api }: { api: Api }) {
  const rows: [string, string, string, string][] = [
    ['Will Assignment 2 cover pointers?', 'Ibrahim M. · CSC 201 · 20m', 'New', 'orange'],
    ['Can I book office hours Thursday?', 'Zainab A. · 1h', 'Booking', 'blue'],
  ];
  return (
    <div className="ad-page ad-tab">
      <Nav title="Lecturer · Student questions" onBack={api.back} />
      <div className="ad-listcard" style={{ marginTop: 8 }}>
        {rows.map(([title, sub, tag, tone]) => (
          <button key={title} type="button" className="ad-row2 hit-44" onClick={() => api.external('lect-answer', 'Answer')}>
            <span className="ad-row2-b"><span className="ad-row2-t">{title}</span><span className="ad-row2-s">{sub}</span></span>
            <span className={`ad-tag ${tone}`}>{tag}</span>
            <ChevronRight size={17} className="ad-chev" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function OfficeHome({ api }: { api: Api }) {
  const [tab, setTab] = useState('Requests');
  const rows: [string, string, string, string][] = [
    ['Transcript request', 'Hauwa Y. · 2h', 'Open', 'orange'],
    ['Wrong result displayed', 'Chidi O. · 5h', 'Open', 'orange'],
    ['Found: black wallet', 'Faculty of Science · 1d', 'Listed', 'green'],
  ];
  const shown = tab === 'Requests' ? rows : tab === 'Lost & found' ? rows.slice(2) : [];
  return (
    <div className="ad-page ad-tab">
      <Nav title="Office home" onBack={api.back} />
      <div className="ad-pad" style={{ marginTop: 4 }}><Seg items={['Requests', 'Lost & found', 'Notices']} value={tab} onChange={setTab} /></div>
      <div className="ad-listcard">
        {shown.map(([title, sub, tag, tone]) => (
          <button key={title} type="button" className="ad-row2 hit-44" onClick={() => api.external('office-request-open', 'Office request')}>
            <span className="ad-row2-b"><span className="ad-row2-t">{title}</span><span className="ad-row2-s">{sub}</span></span>
            <span className={`ad-tag ${tone}`}>{tag}</span>
            <ChevronRight size={17} className="ad-chev" aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="ad-foot"><Btn onClick={() => api.external('notice-create', 'New notice')}>New notice</Btn></div>
    </div>
  );
}
