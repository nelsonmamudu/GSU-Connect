import React, { useState } from 'react';
import {
  AlertCircle, Atom, Award, BadgeCheck, Ban, BellOff, BookOpen, Bookmark, Briefcase as Wallet, Building2 as Landmark,
  Camera, Check, CheckCircle2, ChevronLeft, ChevronRight, Clock, Contact, Crown, Edit3, FileText as Receipt, Flag,
  Flame, GraduationCap, Heart as Smile, IdCard as CreditCard, Image, Info, Link2, Lock, MapPin, Maximize2,
  MessageCircle, MoreHorizontal, PenLine, Play, Plus, QrCode, RefreshCw, Search, Share,
  SlidersHorizontal, Sparkles, Trophy, UserPlus, Users, X,
} from './system/icons/final';
import { Avatar, Btn, Nav, type Api } from './Profile15Base';

const T = (api: Api, m: string) => api.act(m);

type Tone = 'a1' | 'a2' | 'a3' | 'a4' | 'a5' | 'a6';
function Pava({ name, size = '', tone = 'a1', ring = '', ini }: { name?: string; size?: string; tone?: Tone; ring?: string; ini?: string }) {
  const text = ini ?? name?.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase() ?? '?';
  return <span className={`p15-av ${size} ${tone} ${ring ? `ring-${ring}` : ''}`} aria-hidden="true">{text}</span>;
}

function GreenCheck({ gold }: { gold?: boolean }) {
  return <span className={`pf-vf${gold ? ' gold' : ''}`} aria-hidden="true"><BadgeCheck size={19} strokeWidth={2.4} /></span>;
}

function Tile({ k, play, count, onClick, tall }: { k: string; play?: boolean; count?: string; onClick: () => void; tall?: boolean }) {
  return (
    <button type="button" className={`p15-ph hit-44 ${k}${tall ? ' p15-ph-lg' : ''}`} aria-label={count ? `Clip with ${count} views` : 'Post'} onClick={onClick}>
      {play ? <span className="p15-ph-c"><Play size={12} aria-hidden="true" />{count}</span> : null}
    </button>
  );
}

function CollCard({ title, sub, tiles, onClick }: { title: string; sub: string; tiles: string[]; onClick: () => void }) {
  return (
    <button type="button" className="pf-coll hit-44" onClick={onClick}>
      <span className="pf-coll-img">
        {tiles.map((k, i) => <i key={i} className={`p15-ph ${k}`} />)}
      </span>
      <span className="pf-coll-b">
        <span className="pf-coll-t">{title}</span>
        <span className="pf-coll-s">{sub}</span>
      </span>
    </button>
  );
}

function Skel({ rows = 5 }: { rows?: number }) {
  return (
    <div className="pf-under" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="pf-under-i">
          <span className="pf-under-av" />
          <span className="pf-under-b"><i /><i /></span>
        </div>
      ))}
    </div>
  );
}

function BSheet({
  title,
  onClose,
  rows = 5,
  children,
  dark,
}: {
  title: string;
  onClose: () => void;
  rows?: number;
  children: React.ReactNode;
  dark?: boolean;
}) {
  return (
    <div className={`pf-sheet-scene${dark ? ' pf-darkstage' : ''}`}>
      <Skel rows={rows} />
      <div className="pf-dim" aria-hidden="true" />
      <div className="pf-bsheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="pf-bsheet-grab" aria-hidden="true" />
        <div className="pf-bsheet-h">
          {title}
          <button type="button" className="pf-bsheet-x hit-44" aria-label="Close" onClick={onClose}><X size={14} strokeWidth={2.6} aria-hidden="true" /></button>
        </div>
        <div className="pf-bsheet-body">{children}</div>
      </div>
    </div>
  );
}

function IconRow({
  icon, color, title, sub, right, onClick, chev, danger, round,
}: {
  icon?: React.ReactNode; color?: string; title: string; sub?: string; right?: React.ReactNode; onClick?: () => void; chev?: boolean; danger?: boolean; round?: boolean;
}) {
  return (
    <button type="button" className="p15-row hit-44" onClick={onClick}>
      {icon ? <span className={`p15-ico${round ? ' round' : ''}`} style={{ background: color ?? '#18a75a' }} aria-hidden="true">{icon}</span> : null}
      <span className="p15-row-b">
        <span className="p15-row-t" style={danger ? { color: '#e0382e' } : undefined}>{title}</span>
        {sub ? <span className="p15-row-s">{sub}</span> : null}
      </span>
      {right ? <span className="p15-row-r">{right}</span> : null}
      {chev ? <ChevronRight size={18} strokeWidth={2.5} aria-hidden="true" style={{ color: 'var(--pf-l3)', flex: '0 0 auto' }} /> : null}
    </button>
  );
}

function SimpleNav({ title, onBack, right, leftText, dark }: { title: string; onBack: () => void; right?: React.ReactNode; leftText?: string; dark?: boolean }) {
  return <Nav title={title} onBack={onBack} right={right} leftText={leftText} />;
}

function QrArt() {
  const n = 21;
  const cells: { x: number; y: number }[] = [];
  const finder = (x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  const inFinder = (x: number, y: number, ox: number, oy: number) => {
    const dx = x - ox; const dy = y - oy;
    if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return false;
    const ring = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
    return ring === 3 || ring <= 1;
  };
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      if (finder(x, y)) {
        if (inFinder(x, y, 0, 0) || inFinder(x, y, n - 7, 0) || inFinder(x, y, 0, n - 7)) cells.push({ x, y });
        continue;
      }
      const center = x >= 8 && x <= 12 && y >= 8 && y <= 12;
      if (center) continue;
      const v = (x * 73 + y * 151 + (x * y) * 19 + ((x + y) % 5) * 37) % 11;
      if (v % 2 === 0 || v === 3) cells.push({ x, y });
    }
  }
  return (
    <svg viewBox={`0 0 ${n} ${n}`} role="img" aria-label="Connect Card QR code">
      {cells.map((c) => <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width="1" height="1" fill="#0c0d0f" />)}
      <rect x="8.6" y="8.6" width="3.8" height="3.8" rx="0.9" fill="#18a75a" />
      <rect x="9.6" y="9.6" width="1.8" height="1.8" rx="0.4" fill="#fff" />
    </svg>
  );
}

function MemberCard({ style = '', onClick }: { style?: string; onClick?: () => void }) {
  return (
    <button type="button" className={`pf-member hit-44 ${style}`} onClick={onClick} aria-label="Connect Card, tap to flip">
      <span className="pf-mem-top">
        <span className="pf-mem-brand"><QrCode size={16} aria-hidden="true" /><span>GSU Connect<small>MEMBER CARD</small></span></span>
        <span className="pf-mem-chip" aria-hidden="true" />
      </span>
      <span className="pf-mem-photo" aria-hidden="true">IM</span>
      <span className="pf-mem-name">Ibrahim Musa <CheckCircle2 size={16} aria-hidden="true" /></span>
      <span className="pf-mem-handle">@ibro_m</span>
      <span className="pf-mem-dept">Computer Science · 200L</span>
      <span className="pf-mem-foot">
        <span>MEMBER SINCE<b>Oct 2023</b></span>
        <span className="pf-mem-id">ID<b>GSU/21/CSC/1042</b></span>
      </span>
      <span className="pf-mem-tap"><RefreshCw size={11} aria-hidden="true" />Tap the card to flip</span>
    </button>
  );
}

/* ------------------------------------------------------------------ 450 */
export function ProfileMe({ api }: { api: Api }) {
  return (
    <div className="pf-page p15-tab">
      <div className="pf-cover">
        <button type="button" className="pf-gear hit-44" aria-label="Settings" onClick={() => T(api, 'Settings opens')}><SlidersHorizontal size={19} aria-hidden="true" /></button>
      </div>
      <div className="p15-avwrap"><Pava name="Ibrahim Musa" ring="green" /></div>
      <div className="pf-body">
        <div className="pf-name">Ibrahim Musa <GreenCheck /></div>
        <div className="pf-handle">@ibro_m · Computer Science · 200L</div>
        <div className="pf-bio">Building things | CSC 200L. Streak addict.</div>
      </div>
      <div className="p15-stats">
        <div><div className="p15-stat-v">48</div><div className="p15-stat-l">Posts</div></div>
        <div><div className="p15-stat-v">1,204</div><div className="p15-stat-l">Connections</div></div>
        <div><div className="p15-stat-v">312</div><div className="p15-stat-l">Followers</div></div>
        <div><div className="p15-stat-v">14</div><div className="p15-stat-l">Streak</div></div>
      </div>
      <div className="pf-acts">
        <button type="button" className="pf-pill hit-44" onClick={() => api.go('profile-qr')}><CreditCard size={16} aria-hidden="true" />Connect Card</button>
        <button type="button" className="pf-pill hit-44" onClick={() => api.go('profile-badges')}><Award size={16} aria-hidden="true" />Badges</button>
        <button type="button" className="pf-pill hit-44" onClick={() => T(api, 'Wrapped opens with its own chapter')}><Sparkles size={16} aria-hidden="true" />Wrapped</button>
      </div>
      <div className="pf-itabs" role="tablist">
        <button type="button" role="tab" aria-selected="true" className="pf-itab on hit-44" aria-label="Posts"><Atom size={20} aria-hidden="true" /></button>
        <button type="button" role="tab" aria-selected="false" className="pf-itab hit-44" aria-label="Moments" onClick={() => api.go('profile-moments-tab')}><Image size={20} aria-hidden="true" /></button>
        <button type="button" role="tab" aria-selected="false" className="pf-itab hit-44" aria-label="Clips" onClick={() => api.go('profile-clips')}><Play size={20} aria-hidden="true" /></button>
        <button type="button" role="tab" aria-selected="false" className="pf-itab hit-44" aria-label="About" onClick={() => api.go('profile-about')}><Info size={20} aria-hidden="true" /></button>
        <button type="button" role="tab" aria-selected="false" className="pf-itab hit-44" aria-label="Saved" onClick={() => api.go('profile-saved')}><Bookmark size={20} aria-hidden="true" /></button>
      </div>
      <div className="pf-grid">
        {['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'a'].map((k, i) => <Tile key={i} k={k} onClick={() => T(api, 'Post opens')} />)}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 451 */
export function ProfileClips({ api }: { api: Api }) {
  return (
    <div className="pf-page p15-tab">
      <SimpleNav title="@ibro_m" onBack={api.back} />
      <div className="pf-pv-mini">
        <Pava name="Ibrahim Musa" size="md" ring="green" />
        <div style={{ fontSize: 17, fontWeight: 700, marginTop: 6 }}>Ibrahim Musa</div>
      </div>
      <div style={{ padding: '14px 20px 0' }}>
        <div className="p15-tabs" style={{ marginTop: 0, borderBottom: 0 }}>
          <button type="button" className="p15-tab hit-44" onClick={() => api.go('profile-me')}>Posts</button>
          <button type="button" className="p15-tab hit-44" onClick={() => api.go('profile-moments-tab')}>Moments</button>
          <button type="button" className="p15-tab on hit-44">Clips</button>
        </div>
      </div>
      <div className="pf-grid" style={{ marginTop: 8 }}>
        <Tile k="a" play count="12k" onClick={() => T(api, 'Clips viewer opens')} />
        <Tile k="b" play count="3.4k" onClick={() => T(api, 'Clips viewer opens')} />
        <Tile k="c" play count="980" onClick={() => T(api, 'Clips viewer opens')} />
        <Tile k="d" play count="21k" onClick={() => T(api, 'Clips viewer opens')} />
        <Tile k="e" play count="640" onClick={() => T(api, 'Clips viewer opens')} />
        <Tile k="f" play count="1.2k" onClick={() => T(api, 'Clips viewer opens')} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 452 */
export function ProfileMomentsTab({ api }: { api: Api }) {
  return (
    <div className="pf-page p15-tab">
      <div className="pf-pv-head">Ibrahim Musa</div>
      <div style={{ padding: '12px 16px 0' }}>
        <div className="p15-seg">
          <button type="button" className="p15-seg-i hit-44" onClick={() => api.go('profile-me')}>Posts</button>
          <button type="button" className="p15-seg-i on hit-44">Moments</button>
          <button type="button" className="p15-seg-i hit-44" onClick={() => api.go('profile-clips')}>Clips</button>
          <button type="button" className="p15-seg-i hit-44" onClick={() => api.go('profile-saved')}>Saved</button>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 14, padding: '14px 20px 0' }}>
        {[
          { n: 'Faculty Week', t: 'a1' as Tone },
          { n: 'CSC 200L', t: 'a3' as Tone },
          { n: 'Gombe', t: 'a5' as Tone },
        ].map((h) => (
          <button key={h.n} type="button" style={{ background: 'none', border: 0, padding: 0, font: 'inherit', color: 'inherit', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }} onClick={() => T(api, 'Highlight opens')}>
            <Pava name={h.n} size="md" tone={h.t} ring="green" />
            <span style={{ fontSize: 11.5, color: 'var(--pf-l2)' }}>{h.n}</span>
          </button>
        ))}
      </div>
      <div className="pf-mid" style={{ paddingTop: 46 }}>
        <div className="pf-mid-ico"><Image size={24} aria-hidden="true" /></div>
        <div className="pf-mid-t">Nothing posted yet</div>
        <div className="pf-mid-s">Your first post will show here.</div>
        <div style={{ width: 190, marginTop: 14 }}>
          <Btn v="fill" size="md" onClick={() => T(api, 'Create opens with its own chapter')}>Share your first post</Btn>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 453 */
export function ProfilePhotoSheet({ api }: { api: Api }) {
  return (
    <BSheet title="Profile photo" onClose={api.back} rows={5}>
      <IconRow icon={<Camera size={17} aria-hidden="true" />} color="#18a75a" title="Take photo" chev onClick={() => T(api, 'Camera permission comes next')} />
      <IconRow icon={<Image size={17} aria-hidden="true" />} color="#1b74e4" title="Choose from library" chev onClick={() => T(api, 'Photo permission comes next')} />
      <IconRow icon={<Smile size={17} aria-hidden="true" />} color="#f59e0b" title="Ready-made pictures" chev onClick={() => T(api, 'Ready-made pictures opens')} />
      <IconRow icon={<Contact size={17} aria-hidden="true" />} color="#6d5ce7" title="Use my initials" chev onClick={() => T(api, 'Initials photo set')} />
      <IconRow icon={<Maximize2 size={17} aria-hidden="true" />} color="#18a75a" title="View full size" chev onClick={() => T(api, 'Photo opens full size')} />
    </BSheet>
  );
}

/* ------------------------------------------------------------------ 454 */
export function ProfileAbout({ api }: { api: Api }) {
  return (
    <div className="pf-page">
      <SimpleNav title="Ibrahim Musa" onBack={api.back} right={<button type="button" className="pf-text-btn hit-44" onClick={() => api.go('profile-edit')}>Edit</button>} />
      <div style={{ padding: '2px 16px 0' }}>
        <div className="p15-seg">
          <button type="button" className="p15-seg-i hit-44" onClick={() => api.go('profile-me')}>Posts</button>
          <button type="button" className="p15-seg-i hit-44" onClick={() => api.go('profile-moments-tab')}>Moments</button>
          <button type="button" className="p15-seg-i hit-44" onClick={() => api.go('profile-clips')}>Clips</button>
          <button type="button" className="p15-seg-i on hit-44">About</button>
        </div>
      </div>
      <div className="pf-sect" style={{ marginTop: 20 }}>THIS SEMESTER</div>
      <div className="p15-list">
        <IconRow icon={<BookOpen size={17} aria-hidden="true" />} color="#1b74e4" title="CSC 301 · Operating Systems" sub="Dr. Abdullahi · Thu 8:00 AM" chev onClick={() => T(api, 'Course page opens')} />
        <IconRow icon={<BookOpen size={17} aria-hidden="true" />} color="#1b74e4" title="CSC 205 · Data Structures" sub="Prof. Danjuma · Tue 10:00 AM" chev onClick={() => T(api, 'Course page opens')} />
        <IconRow icon={<BookOpen size={17} aria-hidden="true" />} color="#1b74e4" title="MTH 201 · Linear Algebra" sub="Dr. Yusuf · Wed 2:00 PM" chev onClick={() => T(api, 'Course page opens')} />
      </div>
      <div className="pf-sect">STUDY</div>
      <div className="p15-list">
        <IconRow icon={<MapPin size={17} aria-hidden="true" />} color="#18a75a" title="Study place" right="Library, level 2" />
        <IconRow icon={<Clock size={17} aria-hidden="true" />} color="#f59e0b" title="Usually studies" right="Evenings" />
        <IconRow icon={<HeartIcon />} color="#18a75a" title="Open to" right="Study, projects" />
      </div>
      <div className="pf-sect">INTERESTS</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: '10px 20px 0' }}>
        {['Coding', 'Football', 'Chess', 'Debate', 'Music'].map((it) => (
          <span key={it} className="pf-pill sm" style={{ cursor: 'default' }}>{it}</span>
        ))}
      </div>
    </div>
  );
}
function HeartIcon() {
  return <Smile size={17} aria-hidden="true" />;
}

/* ------------------------------------------------------------------ 455 */
export function EditProfileMore({ api }: { api: Api }) {
  return (
    <div className="pf-page">
      <SimpleNav title="Edit profile" onBack={api.back} leftText="Cancel" right={<button type="button" className="pf-text-btn hit-44" onClick={() => T(api, 'Profile saved')}>Done</button>} />
      <div className="pf-cover-edit" />
      <div className="pf-edit-av"><Pava name="Ibrahim Musa" /></div>
      <div style={{ height: 14 }} />
      <div className="p15-list">
        <IconRow icon={<BookOpen size={17} aria-hidden="true" />} color="#18a75a" title="Courses" right="CSC 301 +4" chev onClick={() => T(api, 'Course picker opens')} />
        <IconRow icon={<MapPin size={17} aria-hidden="true" />} color="#e0382e" title="Study place" right="Library 3F" chev onClick={() => T(api, 'Study place picker opens')} />
        <IconRow icon={<Link2 size={17} aria-hidden="true" />} color="#1b74e4" title="Links" right="2" chev onClick={() => T(api, 'Links editor opens')} />
        <IconRow icon={<Image size={17} aria-hidden="true" />} color="#f59e0b" title="Cover" right="Green" chev onClick={() => T(api, 'Cover picker opens')} />
        <IconRow icon={<PenLine size={17} aria-hidden="true" />} color="#6d5ce7" title="Wrong name, level or department?" sub="Request a correction" chev onClick={() => T(api, 'Correction opens in Account')} />
      </div>
      <div className="p15-field-l">Handle</div>
      <div className="p15-field focus">ibro_m</div>
      <div className="pf-err"><AlertCircle size={12} aria-hidden="true" />@ibro_m can change once every 30 days</div>
    </div>
  );
}

/* ------------------------------------------------------------------ 456 */
export function PersonMenu({ api }: { api: Api }) {
  return (
    <BSheet title="Amina Bello" onClose={api.back} rows={5}>
      <IconRow icon={<Share size={17} aria-hidden="true" />} color="#1b74e4" title="Share profile" onClick={() => T(api, 'Share sheet opens')} />
      <IconRow icon={<Link2 size={17} aria-hidden="true" />} color="#1b74e4" title="Copy link" onClick={() => T(api, 'Link copied')} />
      <IconRow icon={<BellOff size={17} aria-hidden="true" />} color="#f59e0b" title="Mute" onClick={() => T(api, 'Muted. Their posts are hidden.')} />
      <IconRow icon={<Flag size={17} aria-hidden="true" />} color="#f59e0b" title="Report" chev onClick={() => T(api, 'Report opens in Safety')} />
      <IconRow icon={<Ban size={17} aria-hidden="true" />} color="#e0382e" title="Block Amina" danger onClick={() => T(api, 'Block confirmation opens')} />
    </BSheet>
  );
}

/* ------------------------------------------------------------------ 457 */
export function ConnectStates({ api }: { api: Api }) {
  const states: { t: string; s: string; b: string; kind: 'fill' | 'gray' | 'green' }[] = [
    { t: 'Not connected', s: "They're not notified until you connect.", b: 'Connect', kind: 'fill' },
    { t: 'You connect to them', s: 'Their posts appear in Connections. Tap to stop.', b: 'Connected', kind: 'gray' },
    { t: 'They connected to you', s: 'One tap makes it mutual.', b: 'Connect back', kind: 'green' },
    { t: 'Mutual', s: 'You can chat without a request.', b: 'Connected · both', kind: 'gray' },
    { t: 'Private account', s: 'Waiting for approval. Tap to cancel.', b: 'Requested', kind: 'gray' },
  ];
  const [cur, setCur] = useState(states[0].b);
  return (
    <div className="pf-page p15-tab">
      <div style={{ padding: '26px 16px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {states.map((st) => (
          <div key={st.t} className="pf-privacy-card" style={{ margin: 0, padding: '14px 14px', flexDirection: 'row', alignItems: 'center', textAlign: 'left', gap: 12, background: 'var(--pf-card)', boxShadow: '0 0 0 1px var(--pf-sep)' }}>
            <div style={{ flex: '1 1 auto', minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 700 }}>{st.t}</div>
              <div style={{ fontSize: 11.5, lineHeight: 1.3, color: 'var(--pf-l2)', marginTop: 2 }}>{st.s}</div>
            </div>
            <button
              type="button"
              className={`pf-pill sm hit-44${cur === st.b ? ' on' : st.kind === 'green' ? '' : ''}`}
              style={st.kind === 'green' ? { background: 'rgba(24,167,90,.14)', color: '#18a75a' } : undefined}
              onClick={() => { setCur(st.b); T(api, st.b); }}
            >
              {st.b}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 458 */
export function ConnectionsRest({ api }: { api: Api }) {
  const [seg, setSeg] = useState('in');
  const rows = [
    { n: 'Hauwa Yusuf', s: 'Nursing Science · 400L', tone: 'a2' as Tone, b: 'Connect back' },
    { n: 'Sani Garba', s: 'Economics · 300L', tone: 'a5' as Tone, b: 'Connected' },
    { n: 'Zainab Aliyu', s: 'Law · 100L', tone: 'a3' as Tone, b: 'Connect back' },
  ];
  return (
    <div className="pf-page">
      <SimpleNav title="Connections" onBack={api.back} />
      <div style={{ padding: '4px 16px 0' }}>
        <div className="p15-seg">
          <button type="button" className={`p15-seg-i hit-44${seg === 'in' ? ' on' : ''}`} onClick={() => setSeg('in')}>Connected with you · 1,204</button>
          <button type="button" className={`p15-seg-i hit-44${seg === 'out' ? ' on' : ''}`} onClick={() => setSeg('out')}>You connect with · 312</button>
        </div>
      </div>
      <div className="pf-search">
        <Search size={17} aria-hidden="true" />
        <input aria-label="Search connections" placeholder="Search" />
      </div>
      <div className="p15-list">
        {rows.map((r) => (
          <IconRow
            key={r.n}
            title={r.n}
            sub={r.s}
            right={
              <button type="button" className={`pf-pill sm hit-44${r.b === 'Connect back' ? '' : ''}`} style={r.b === 'Connect back' ? { background: 'rgba(24,167,90,.14)', color: '#18a75a' } : undefined} onClick={(e) => { e.stopPropagation(); T(api, r.b === 'Connect back' ? 'Connected · both' : 'Connection stays'); }}>
                {r.b}
              </button>
            }
            onClick={() => api.go('profile-other')}
            icon={<Pava name={r.n} size="sm" tone={r.tone} />}
          />
        ))}
      </div>
      <div className="pf-emptycard">
        <div style={{ fontSize: 15, fontWeight: 700 }}>No connections yet?</div>
        <div style={{ fontSize: 11.5, lineHeight: 1.35, color: 'var(--pf-l2)', marginTop: 3 }}>Share your Connect Card and people can scan it.</div>
        <div style={{ width: 150, marginTop: 12 }}>
          <Btn v="fill" size="md" onClick={() => api.go('profile-qr')}>Open my card</Btn>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 459 */
export function ProfileRoles({ api }: { api: Api }) {
  const [tab, setTab] = useState<'office' | 'club' | 'rep'>('office');
  return (
    <div className="pf-page">
      <SimpleNav title="Profiles" onBack={api.back} />
      <div style={{ display: 'flex', gap: 8, padding: '4px 16px 12px', justifyContent: 'center' }}>
        {(['office', 'club', 'rep'] as const).map((t) => (
          <button key={t} type="button" className={`pf-pill sm hit-44${tab === t ? ' on' : ''}`} onClick={() => setTab(t)}>{t === 'office' ? 'Office' : t === 'club' ? 'Club' : 'Class rep'}</button>
        ))}
      </div>
      {(tab === 'office' ? ['office'] : tab === 'club' ? ['club'] : ['rep']).map((k) => null)}
      {tab === 'office' && (
        <button type="button" className="p15-rolecard hit-44" onClick={() => T(api, 'Office page opens')}>
          <span className="pf-roleico" style={{ background: '#f5a300' }} aria-hidden="true"><Landmark size={22} /></span>
          <span className="p15-row-b">
            <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 17, fontWeight: 700 }}>Bursary <GreenCheck gold /></span>
            <span style={{ display: 'block', fontSize: 11.5, color: 'var(--pf-l2)', marginTop: 2 }}>Official office · Verified</span>
            <span style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#18a75a', marginTop: 6 }}>Open 8–4 · Ask for help</span>
          </span>
          <ChevronRight size={18} aria-hidden="true" style={{ color: 'var(--pf-l3)', marginTop: 4 }} />
        </button>
      )}
      {tab === 'club' && (
        <button type="button" className="p15-rolecard hit-44" onClick={() => T(api, 'Club page opens')}>
          <span className="pf-roleico" style={{ background: '#6d5ce7' }} aria-hidden="true"><Users size={22} /></span>
          <span className="p15-row-b">
            <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 17, fontWeight: 700 }}>GDSC GSU <GreenCheck gold /></span>
            <span style={{ display: 'block', fontSize: 11.5, color: 'var(--pf-l2)', marginTop: 2 }}>Club · 412 members</span>
            <span style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#18a75a', marginTop: 6 }}>Events · Join</span>
          </span>
          <ChevronRight size={18} aria-hidden="true" style={{ color: 'var(--pf-l3)', marginTop: 4 }} />
        </button>
      )}
      {tab === 'rep' && (
        <button type="button" className="p15-rolecard hit-44" onClick={() => T(api, 'Class notice opens')}>
          <span className="pf-roleico" style={{ background: '#18a75a' }} aria-hidden="true"><GraduationCap size={22} /></span>
          <span className="p15-row-b">
            <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 17, fontWeight: 700 }}>Amina Bello <GreenCheck gold /></span>
            <span style={{ display: 'block', fontSize: 11.5, color: 'var(--pf-l2)', marginTop: 2 }}>Class rep · 300L Mass Comm</span>
            <span style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#18a75a', marginTop: 6 }}>Class notice · Message</span>
          </span>
          <ChevronRight size={18} aria-hidden="true" style={{ color: 'var(--pf-l3)', marginTop: 4 }} />
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ 460 */
export function ProfileMissing({ api }: { api: Api }) {
  const [unblocked, setUnblocked] = useState(false);
  return (
    <div className="pf-page">
      <SimpleNav title="@amina.b" onBack={api.back} />
      <div className="pf-mid" style={{ paddingTop: 60 }}>
        <div className="pf-mid-ico"><Ban size={24} aria-hidden="true" /></div>
        <div className="pf-mid-t">You blocked Amina</div>
        <div className="pf-mid-s">Unblock to see their posts again.</div>
        <button type="button" className="pf-pill sm hit-44" style={{ marginTop: 12, background: unblocked ? '#18a75a' : 'rgba(24,167,90,.14)', color: unblocked ? '#fff' : '#18a75a' }} onClick={() => { setUnblocked(true); T(api, 'Amina is unblocked'); }}>
          {unblocked ? 'Unblocked' : 'Unblock'}
        </button>
      </div>
      <div className="pf-mid" style={{ paddingTop: 44 }}>
        <div className="pf-mid-ico"><Users size={24} aria-hidden="true" /></div>
        <div className="pf-mid-t">This account doesn&apos;t exist</div>
        <div className="pf-mid-s">The link may be wrong, or the account was deleted.</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 461 */
export function SavedCollections({ api }: { api: Api }) {
  return (
    <div className="pf-page">
      <SimpleNav title="Saved" onBack={api.back} right={<button type="button" className="pf-text-btn hit-44" aria-label="New collection" onClick={() => T(api, 'New collection opens')}><Plus size={22} aria-hidden="true" /></button>} />
      <div className="pf-collect">
        <CollCard title="All posts" sub="24 saved" tiles={['a', 'b', 'c', 'd']} onClick={() => T(api, 'Collection opens')} />
        <CollCard title="Study" sub="12 saved" tiles={['e', 'f', 'g', 'h']} onClick={() => T(api, 'Collection opens')} />
        <CollCard title="Funny" sub="31 saved" tiles={['c', 'a', 'e', 'b']} onClick={() => T(api, 'Collection opens')} />
        <CollCard title="Events" sub="5 saved" tiles={['f', 'd', 'a', 'g']} onClick={() => T(api, 'Collection opens')} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 462 */
export function ProfileOther({ api }: { api: Api }) {
  return (
    <div className="pf-page p15-tab">
      <div className="pf-cover">
        <button type="button" className="pf-round-ov l hit-44" aria-label="Back" onClick={api.back}><ChevronLeft size={22} aria-hidden="true" /></button>
        <button type="button" className="pf-round-ov r hit-44" aria-label="More" onClick={() => api.go('person-menu')}><MoreHorizontal size={20} aria-hidden="true" /></button>
      </div>
      <div className="p15-avwrap"><Pava name="Amina Bello" tone="a2" ring="green" /></div>
      <div className="pf-body">
        <div className="pf-name">Amina Bello <GreenCheck /></div>
        <div className="pf-handle">@amina.b · Mass Communication · 300L</div>
        <div className="pf-bio">Class rep. Storyteller. Always in the library, never studying.</div>
      </div>
      <div className="p15-stats">
        <div><div className="p15-stat-v">48</div><div className="p15-stat-l">Posts</div></div>
        <div><div className="p15-stat-v">1,204</div><div className="p15-stat-l">Connections</div></div>
        <div><div className="p15-stat-v">312</div><div className="p15-stat-l">Followers</div></div>
        <div><div className="p15-stat-v">14</div><div className="p15-stat-l">Streak</div></div>
      </div>
      <div className="pf-acts" style={{ alignItems: 'center' }}>
        <button type="button" className="pf-pill on hit-44" style={{ width: 108 }} onClick={() => api.go('connect-states')}>Connect</button>
        <button type="button" className="pf-pill hit-44" style={{ width: 46, padding: 0 }} aria-label="Message" onClick={() => T(api, 'Chat opens with its own chapter')}><MessageCircle size={18} aria-hidden="true" /></button>
        <button type="button" className="pf-pill hit-44" style={{ width: 46, padding: 0, background: 'transparent', boxShadow: '0 0 0 1px var(--pf-sep)', color: 'var(--pf-l2)' }} aria-label="More options" onClick={() => api.go('person-menu')}><MoreHorizontal size={18} aria-hidden="true" /></button>
      </div>
      <div className="pf-mutual">
        <span className="pf-mutual-avs" aria-hidden="true"><Pava ini="SA" tone="a5" /><Pava ini="ZA" tone="a3" /><Pava ini="+" tone="a1" /></span>
        <span>Connected with Sani, Zainab and 12 others</span>
      </div>
      <div className="pf-grid" style={{ marginTop: 14 }}>
        <Tile k="a" onClick={() => T(api, 'Post opens')} />
        <Tile k="b" onClick={() => T(api, 'Post opens')} />
        <Tile k="c" onClick={() => T(api, 'Post opens')} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 463 */
export function ProfilePrivate({ api }: { api: Api }) {
  const [req, setReq] = useState(false);
  return (
    <div className="pf-page">
      <SimpleNav title="@maryam.isa" onBack={api.back} />
      <div className="pf-mid" style={{ paddingTop: 18 }}>
        <Pava name="Maryam Isa" size="lg" tone="a4" />
        <div className="pf-name centered">Maryam Isa</div>
        <div className="pf-handle">Microbiology · 400L</div>
      </div>
      <div className="pf-privacy-card">
        <div className="pf-priv-ico"><Lock size={20} aria-hidden="true" /></div>
        <div style={{ fontSize: 16, fontWeight: 700 }}>This account is private</div>
        <div style={{ fontSize: 12.5, color: 'var(--pf-l2)', marginTop: 4 }}>Connect to see their posts and moments.</div>
      </div>
      <div style={{ marginTop: 'auto', padding: '24px 20px 30px' }}>
        <Btn v="fill" onClick={() => { setReq(true); T(api, req ? 'Request sent' : 'Request to connect sent'); }}>{req ? 'Request sent' : 'Request to connect'}</Btn>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 464 */
export function ProfileEdit({ api }: { api: Api }) {
  const [showDept, setShowDept] = useState(true);
  return (
    <div className="pf-page">
      <SimpleNav title="Edit profile" onBack={api.back} leftText="Cancel" right={<button type="button" className="pf-text-btn hit-44" onClick={() => T(api, 'Profile saved')}>Done</button>} />
      <div className="pf-pv-mini" style={{ paddingTop: 6 }}>
        <Pava name="Ibrahim Musa" />
        <button type="button" className="pf-change hit-44" onClick={() => api.go('profile-photo-sheet')}>Change photo</button>
      </div>
      <div className="p15-field-l">Name</div>
      <div className="p15-field">Ibrahim Musa</div>
      <div className="p15-field-l">Handle</div>
      <div className="p15-field">ibro_m</div>
      <div className="p15-field-l">Bio</div>
      <div className="p15-field pf-bioarea">
        <span>Building things | CSC 200L<span className="p15-caret" aria-hidden="true" /></span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '16px 20px 0' }}>
        <span className="p15-ico" style={{ background: '#18a75a' }} aria-hidden="true"><GraduationCap size={17} /></span>
        <span style={{ flex: '1 1 auto', fontSize: 15, fontWeight: 600 }}>Show department</span>
        <button type="button" role="switch" aria-checked={showDept} aria-label="Show department" className={`pf-toggle hit-44${showDept ? ' on' : ''}`} onClick={() => setShowDept(!showDept)}><span className="pf-toggle-k" aria-hidden="true" /></button>
      </div>
      <button type="button" className="p15-row hit-44" style={{ marginTop: 10, borderTop: '1px solid var(--pf-sep)', paddingLeft: 20, paddingRight: 20 }} onClick={() => api.go('profile-themes')}>
        <span className="p15-ico" style={{ background: '#6d5ce7' }} aria-hidden="true"><PenLine size={17} /></span>
        <span className="p15-row-b"><span className="p15-row-t">Profile theme</span></span>
        <span className="p15-row-r">Emerald</span>
        <ChevronRight size={18} aria-hidden="true" style={{ color: 'var(--pf-l3)' }} />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ 465 */
export function ProfileBadges({ api }: { api: Api }) {
  const badges = [
    { k: '14-day streak', s: 'Earned', ico: <Flame size={22} aria-hidden="true" />, bg: '#f59e0b', locked: false },
    { k: 'First Year', s: 'Earned', ico: <GraduationCap size={22} aria-hidden="true" />, bg: '#1b74e4', locked: false },
    { k: 'Social Butterfly', s: 'Earned', ico: <Users size={22} aria-hidden="true" />, bg: '#18a75a', locked: false },
    { k: 'Clash MVP', s: 'Earned', ico: <Trophy size={22} aria-hidden="true" />, bg: '#f59e0b', locked: false },
    { k: 'Anonymous Regular', s: 'Locked', ico: <Lock size={20} aria-hidden="true" />, bg: '', locked: true },
    { k: 'Moment Maker', s: 'Locked', ico: <Lock size={20} aria-hidden="true" />, bg: '', locked: true },
  ];
  return (
    <div className="pf-page p15-tab">
      <SimpleNav title="Badges" onBack={api.back} />
      <div className="p15-badges">
        {badges.map((b) => (
          <button key={b.k} type="button" className="p15-badge hit-44" onClick={() => T(api, b.locked ? `${b.k}: locked until you earn it` : `${b.k} equipped`)}>
            <span className={`p15-badge-ico${b.locked ? ' locked' : ''}`} style={b.bg ? { background: b.bg } : undefined} aria-hidden="true">{b.ico}</span>
            <span className="p15-badge-k">{b.k}</span>
          </button>
        ))}
      </div>
      <div className="pf-sect" style={{ marginTop: 18 }}>Equip up to three badges on your profile</div>
    </div>
  );
}

/* ------------------------------------------------------------------ 466 */
export function ProfileThemes({ api }: { api: Api }) {
  const themes = [
    { k: 'Emerald', cls: 'pf-theme-green', lock: false, on: true },
    { k: 'Sunset', cls: 'pf-theme-sunset', lock: true, on: false },
    { k: 'Ocean', cls: 'pf-theme-ocean', lock: true, on: false },
    { k: 'Midnight', cls: 'pf-theme-midnight', lock: true, on: false },
  ];
  const [cur, setCur] = useState('Emerald');
  return (
    <div className="pf-page">
      <SimpleNav title="Themes" onBack={api.back} right={<span className="pf-seal">Plus</span>} />
      <div className="pf-theme-grid">
        {themes.map((th) => (
          <button
            key={th.k}
            type="button"
            className={`pf-theme hit-44${cur === th.k ? ' on' : ''}`}
            onClick={() => { if (th.lock) api.go('theme-preview'); else { setCur(th.k); T(api, `${th.k} applied`); } }}
          >
            <span className={`pf-theme-sw ${th.cls}`}>{th.lock ? <em aria-hidden="true"><Lock size={12} /></em> : null}</span>
            <span className="pf-theme-l">{th.k}{th.lock ? <Lock size={13} aria-hidden="true" /> : null}</span>
          </button>
        ))}
      </div>
      <button type="button" className="pf-theme-card hit-44" onClick={() => api.go('profile-frames')}>
        <Atom size={20} aria-hidden="true" style={{ color: 'var(--pf-l2)' }} />
        <b>Profile frames</b>
        <ChevronRight size={18} aria-hidden="true" />
      </button>
      <div style={{ marginTop: 'auto', padding: '24px 20px 30px' }}>
        <Btn v="fill" onClick={() => api.go('plus-sheet')}>Try GSU Connect Plus</Btn>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 467 */
export function ThemePreview({ api }: { api: Api }) {
  return (
    <div className="pf-preview">
      <div className="pf-pv-nav">
        <button type="button" className="pf-back hit-44" aria-label="Back" onClick={api.back}><ChevronLeft size={26} strokeWidth={2.6} aria-hidden="true" /></button>
        <span style={{ fontSize: 16, fontWeight: 700 }}>Sunset</span>
        <span style={{ width: 44 }} aria-hidden="true" />
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24 }}>
        <Pava name="Ibrahim Musa" size="lg" ring="white" />
      </div>
      <div className="pf-pv-stats">
        <div><div className="pf-pv-v">48</div><div className="pf-pv-l">Posts</div></div>
        <div><div className="pf-pv-v">1,204</div><div className="pf-pv-l">Connections</div></div>
        <div><div className="pf-pv-v">14</div><div className="pf-pv-l">Streak</div></div>
      </div>
      <div style={{ marginTop: 'auto', padding: '24px 20px 30px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button type="button" className="pf-fullbtn hit-44" onClick={() => { T(api, 'Sunset applied'); api.go('profile-me'); }}>Apply Sunset</button>
        <button type="button" className="pf-fullbtn soft hit-44" onClick={() => T(api, 'Sunset tried for 24 hours')}>Try for 24 hours</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 468 */
export function ProfileFrames({ api }: { api: Api }) {
  const frames = [
    { k: 'Plain', s: 'free', ring: 'pf-ring-plain' },
    { k: 'Department', s: 'free', ring: 'pf-ring-dept' },
    { k: 'Gold', s: 'Plus', ring: 'pf-ring-gold' },
    { k: 'Aurora', s: 'Plus', ring: 'pf-ring-aurora' },
    { k: 'Flame', s: '14-day streak', ring: 'pf-ring-flame' },
    { k: 'Connector', s: 'Earned', ring: 'pf-ring-conn' },
  ];
  const [cur, setCur] = useState('Gold');
  return (
    <div className="pf-page">
      <SimpleNav title="Profile frame" onBack={api.back} right={<button type="button" className="pf-text-btn hit-44" onClick={() => api.go('profile-edit')}>Done</button>} />
      <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 20 }}>
        <Pava name="Ibrahim Musa" size="lg" ring="gold" />
      </div>
      <div className="pf-frames-grid">
        {frames.map((f) => (
          <button key={f.k} type="button" className={`pf-frame hit-44${cur === f.k ? ' on' : ''}`} onClick={() => { setCur(f.k); T(api, `${f.k} frame previewed`); }}>
            <span className={`pf-frame-ring ${f.ring}`}><i /></span>
            <span className="pf-frame-k">{f.k}</span>
            <span className="pf-frame-s">{f.s}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 469 (gsu_plus off at launch) */
export function PlusSheet({ api }: { api: Api }) {
  return (
    <BSheet title="Themes" onClose={api.back} rows={5}>
      <div className="pf-plus-hero">
        <span className="pf-plus-ico green" aria-hidden="true"><Sparkles size={36} /></span>
        <div className="pf-plus-t">GSU Connect Plus</div>
        <div className="pf-plus-s">Make your profile yours. Core features stay free forever.</div>
      </div>
      <div style={{ marginTop: 18 }}>
        <div className="pf-plus-feature"><CheckCircle2 size={18} aria-hidden="true" />Profile themes &amp; frames</div>
        <div className="pf-plus-feature"><CheckCircle2 size={18} aria-hidden="true" />Custom sticker packs</div>
        <div className="pf-plus-feature"><CheckCircle2 size={18} aria-hidden="true" />2 streak shields a month</div>
        <div className="pf-plus-feature"><CheckCircle2 size={18} aria-hidden="true" />Exclusive badges</div>
      </div>
      <div className="pf-sheet-cta">
        <Btn v="fill" onClick={() => api.go('plus-pay')}>₦500 / month</Btn>
      </div>
      <div className="pf-fine">Cancel anytime in Settings</div>
    </BSheet>
  );
}

/* ------------------------------------------------------------------ 470 */
export function PlusPay({ api }: { api: Api }) {
  const [plan, setPlan] = useState<'month' | 'year'>('month');
  const [method, setMethod] = useState<'card' | 'bank'>('card');
  return (
    <BSheet title="GSU Connect Plus" onClose={api.back} rows={4}>
      <div style={{ padding: '0 20px' }}>
        <div className="p15-seg">
          <button type="button" className={`p15-seg-i hit-44${plan === 'month' ? ' on' : ''}`} onClick={() => setPlan('month')}>₦500 / month</button>
          <button type="button" className={`p15-seg-i hit-44${plan === 'year' ? ' on' : ''}`} onClick={() => setPlan('year')}>₦4,500 / year</button>
        </div>
      </div>
      <div className="pf-planbox">
        <div className="pf-planline"><span>Plus, {plan === 'month' ? '1 month' : '1 year'}</span><b>{plan === 'month' ? '₦500' : '₦4,500'}</b></div>
        <div className="pf-planline"><span>Renews</span><span>21 Jan</span></div>
      </div>
      <button type="button" className={`pf-payopt hit-44${method === 'card' ? ' on' : ''}`} onClick={() => setMethod('card')}>
        <CreditCard size={18} aria-hidden="true" /><b>Card ····4242</b>{method === 'card' ? <Check size={18} strokeWidth={2.6} aria-hidden="true" style={{ color: '#18a75a' }} /> : null}
      </button>
      <button type="button" className={`pf-payopt hit-44${method === 'bank' ? ' on' : ''}`} onClick={() => setMethod('bank')}>
        <Landmark size={18} aria-hidden="true" /><b>Bank transfer</b>{method === 'bank' ? <Check size={18} strokeWidth={2.6} aria-hidden="true" style={{ color: '#18a75a' }} /> : null}
      </button>
      <div className="pf-sheet-cta">
        <Btn v="fill" onClick={() => { if (method === 'card') api.go('plus-paid'); else T(api, 'Bank transfer details open'); }}>Pay {plan === 'month' ? '₦500' : '₦4,500'}</Btn>
      </div>
      <div className="pf-fine">Cancel any time in Settings. No refunds for the current month.</div>
    </BSheet>
  );
}

/* ------------------------------------------------------------------ 471 */
export function PlusPaid({ api }: { api: Api }) {
  return (
    <div className="pf-page">
      <div className="pf-plus-hero" style={{ paddingTop: 54 }}>
        <span className="pf-plus-ico gold" aria-hidden="true"><Crown size={36} /></span>
        <div className="pf-plus-t">Welcome to Plus</div>
        <div className="pf-plus-s">Thank you for supporting GSU Connect.</div>
      </div>
      <div className="pf-plus-list">
        <div className="pf-plus-li"><CheckCircle2 size={18} aria-hidden="true" />Profile themes and frames</div>
        <div className="pf-plus-li"><CheckCircle2 size={18} aria-hidden="true" />Custom sticker packs</div>
        <div className="pf-plus-li"><CheckCircle2 size={18} aria-hidden="true" />2 streak shields a month</div>
        <div className="pf-plus-li"><CheckCircle2 size={18} aria-hidden="true" />Exclusive badges</div>
      </div>
      <div style={{ marginTop: 'auto', padding: '24px 20px 30px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <Btn v="fill" onClick={() => api.go('profile-themes')}>Choose a theme</Btn>
        <button type="button" className="pf-plainbtn hit-44" onClick={() => api.go('profile-me')}>Done</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 472 */
export function PlusFailed({ api }: { api: Api }) {
  return (
    <div className="pf-page">
      <div className="pf-plus-hero" style={{ paddingTop: 54 }}>
        <span className="pf-plus-ico red" aria-hidden="true"><CreditCard size={34} /></span>
        <div className="pf-plus-t">We couldn&apos;t take ₦500</div>
        <div className="pf-plus-s">Your card ····4242 was declined. You still have Plus for 5 more days.</div>
      </div>
      <div className="pf-note gold" style={{ marginTop: 24 }}>Grace period: Plus stays on until 26 Jan while you update your card.</div>
      <div style={{ marginTop: 'auto', padding: '24px 20px 30px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <Btn v="fill" onClick={() => api.go('plus-pay')}>Update card</Btn>
        <button type="button" className="pf-plainbtn hit-44" onClick={() => api.go('profile-me')}>Maybe later</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 473 */
export function PlusManage({ api }: { api: Api }) {
  return (
    <div className="pf-page">
      <SimpleNav title="GSU Connect Plus" onBack={api.back} right={<span className="pf-seal">Active</span>} />
      <div className="pf-planbox" style={{ marginTop: 6 }}>
        <div className="pf-planline"><span>Plan</span><b>₦500 / month</b></div>
        <div className="pf-planline"><span>Next payment</span><span>21 Jan</span></div>
        <div className="pf-planline"><span>Paid with</span><span>Card ····4242</span></div>
      </div>
      <div style={{ marginTop: 14 }}>
        <button type="button" className="pf-manage-row hit-44" onClick={() => api.go('plus-pay')}>
          <span className="p15-ico" style={{ background: '#1b74e4' }} aria-hidden="true"><CreditCard size={17} /></span><b>Change card</b><ChevronRight size={18} aria-hidden="true" style={{ color: 'var(--pf-l3)' }} />
        </button>
        <button type="button" className="pf-manage-row hit-44" onClick={() => T(api, 'Receipts saved list opens')}>
          <span className="p15-ico" style={{ background: '#f59e0b' }} aria-hidden="true"><Receipt size={17} /></span><b>Receipts</b><ChevronRight size={18} aria-hidden="true" style={{ color: 'var(--pf-l3)' }} />
        </button>
        <button type="button" className="pf-manage-row hit-44" onClick={() => T(api, 'Purchase restored')}>
          <span className="p15-ico" style={{ background: '#18a75a' }} aria-hidden="true"><RefreshCw size={17} /></span><b>Restore purchase</b><ChevronRight size={18} aria-hidden="true" style={{ color: 'var(--pf-l3)' }} />
        </button>
        <button type="button" className="pf-manage-row danger hit-44" onClick={() => api.go('plus-cancel')}>
          <span className="p15-ico" style={{ background: '#e0382e' }} aria-hidden="true"><AlertCircle size={17} /></span><b>Cancel Plus</b><ChevronRight size={18} aria-hidden="true" style={{ color: 'var(--pf-l3)' }} />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 474 */
export function PlusCancel({ api }: { api: Api }) {
  return (
    <div className="pf-page">
      <SimpleNav title="Cancel Plus" onBack={api.back} />
      <div className="pf-cancel-h">Plus stays until 21 Jan</div>
      <div className="pf-cancel-s">After that, themes and Plus frames go back to the free ones. Your badges and streak stay.</div>
      <div className="pf-cancel-card">
        <div className="pf-cancel-cap">ON 21 JAN YOU&apos;LL LOSE</div>
        <div className="pf-cancel-li">Plus themes and frames</div>
        <div className="pf-cancel-li">Custom sticker packs</div>
        <div className="pf-cancel-li">Streak shields</div>
      </div>
      <div style={{ marginTop: 'auto', padding: '24px 20px 30px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Btn v="fill" onClick={() => api.go('plus-manage')}>Keep Plus</Btn>
        <Btn v="gray" onClick={() => T(api, 'Plus ends on 21 Jan')}>Cancel at end of month</Btn>
        <button type="button" className="pf-plainbtn hit-44" onClick={() => T(api, 'Paused for one month')}>Pause for a month instead</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 475 */
export function ProfileFollowers({ api }: { api: Api }) {
  const [seg, setSeg] = useState('conn');
  const rows = [
    { n: 'Amina Bello', h: '@amina.b', tone: 'a2' as Tone, on: false },
    { n: 'Hauwa Yusuf', h: '@hauwa.y', tone: 'a3' as Tone, on: true },
    { n: 'Sani Garba', h: '@sanigarba', tone: 'a5' as Tone, on: false },
    { n: 'Zainab Aliyu', h: '@zee.aliyu', tone: 'a4' as Tone, on: true },
    { n: 'Chidi Okafor', h: '@chidi.o', tone: 'a6' as Tone, on: false },
    { n: 'Blessing Eze', h: '@blessing.e', tone: 'a1' as Tone, on: true },
  ];
  const [state, setState] = useState(rows.map((r) => r.on));
  return (
    <div className="pf-page">
      <SimpleNav title="ibro_m" onBack={api.back} />
      <div style={{ padding: '4px 16px 0' }}>
        <div className="p15-seg">
          <button type="button" className={`p15-seg-i hit-44${seg === 'conn' ? ' on' : ''}`} onClick={() => setSeg('conn')}>1,204 Connections</button>
          <button type="button" className={`p15-seg-i hit-44${seg === 'back' ? ' on' : ''}`} onClick={() => setSeg('back')}>312 Connected</button>
        </div>
      </div>
      <div className="p15-list">
        {rows.map((r, i) => (
          <button key={r.n} type="button" className="p15-row hit-44" onClick={() => api.go('profile-other')}>
            <Pava name={r.n} size="sm" tone={r.tone} />
            <span className="p15-row-b">
              <span className="p15-row-t" style={{ fontSize: 14 }}>{r.n}</span>
              <span className="p15-row-s">{r.h}</span>
            </span>
            <button
              type="button"
              className="pf-pill sm hit-44"
              style={state[i] ? { background: 'rgba(24,167,90,.14)', color: '#18a75a' } : undefined}
              onClick={(e) => { e.stopPropagation(); setState((s) => s.map((v, j) => (j === i ? !v : v))); T(api, state[i] ? 'Connection stays' : 'Connected · both'); }}
            >
              {state[i] ? 'Connected' : 'Connect back'}
            </button>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 476 */
export function ProfileQr({ api }: { api: Api }) {
  return (
    <div className="pf-page">
      <SimpleNav title="Connect Card" onBack={api.back} />
      <MemberCard onClick={() => api.go('profile-qr-back')} />
      <div style={{ padding: '16px 20px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="pf-sheetbar-sm" style={{ padding: 0 }}>
          <button type="button" className="pf-pill hit-44" onClick={() => api.go('card-wallet')}><Wallet size={16} aria-hidden="true" />Wallet</button>
          <button type="button" className="pf-pill hit-44" onClick={() => T(api, 'Share sheet opens with the front of the card')}><Share size={16} aria-hidden="true" />Share</button>
        </div>
        <button type="button" className="pf-fullbtn hit-44" onClick={() => T(api, 'QR scanner opens')}><QrCode size={19} aria-hidden="true" />Scan someone&apos;s card</button>
      </div>
    </div>
  );
}

function QrBackCard() {
  return (
    <div className="pf-qrcard">
      <div className="pf-qr-top" aria-hidden="true" />
      <div className="pf-qr-t">Scan to connect</div>
      <div className="pf-qr-s">Point any GSU Connect camera at this code</div>
      <div className="pf-qr-tile"><QrArt /></div>
      <div className="pf-qr-mark">@ ibro_m</div>
      <div className="pf-qr-meta">
        <span><CheckCircle2 size={9} aria-hidden="true" />Verified GSU student</span>
        <span>Code can be reset</span>
      </div>
      <div className="pf-barcode" aria-hidden="true" />
    </div>
  );
}

/* ------------------------------------------------------------------ 477 */
export function ProfileQrBack({ api }: { api: Api }) {
  return (
    <div className="pf-qrpage">
      <SimpleNav title="Connect Card" onBack={api.back} />
      <QrBackCard />
      <div style={{ marginTop: 'auto', padding: '20px 22px 30px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button type="button" className="pf-fullbtn hit-44" onClick={() => T(api, 'QR scanner opens')}><QrCode size={19} aria-hidden="true" />Scan someone&apos;s card</button>
        <button type="button" className="pf-softline hit-44" style={{ background: 'transparent', minHeight: 40 }} onClick={() => api.go('profile-qr')}>Flip back</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 478 */
export function ConnectCardReset({ api }: { api: Api }) {
  return (
    <div className="pf-qrpage">
      <SimpleNav title="My Connect Card" onBack={api.back} />
      <QrBackCard />
      <div className="pf-qr-note">
        <Info size={14} aria-hidden="true" />
        <span>Shared it by mistake? Reset it. Old codes stop working at once.</span>
      </div>
      <div style={{ marginTop: 'auto', padding: '20px 22px 30px' }}>
        <button type="button" className="pf-fullbtn dark hit-44" onClick={() => api.go('connect-reset-confirm')}><RefreshCw size={18} aria-hidden="true" />Reset my QR code</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 479 */
export function ConnectResetConfirm({ api }: { api: Api }) {
  return (
    <div className="pf-darkstage">
      <Skel rows={6} />
      <div className="pf-dim" style={{ background: 'rgba(0,0,0,.55)' }} aria-hidden="true" />
      <div className="pf-alert" role="dialog" aria-modal="true" aria-label="Reset your QR code?">
        <div className="pf-alert-t">Reset your QR code?</div>
        <div className="pf-alert-m">Anyone who saved your old code won&apos;t be able to use it. Your handle stays the same.</div>
        <div className="pf-alert-a">
          <button type="button" className="pf-alert-b hit-44" onClick={api.back}>Cancel</button>
          <button type="button" className="pf-alert-b danger hit-44" onClick={() => { T(api, 'New code ready'); api.go('profile-qr-back'); }}>Reset</button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 480 */
export function CardScanned({ api }: { api: Api }) {
  const [done, setDone] = useState(false);
  return (
    <div className="pf-darkstage" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="pf-darkcard-outline" aria-hidden="true" />
      <button type="button" className="pf-bsheet-x hit-44" aria-label="Close" style={{ position: 'absolute', right: 16, top: 16, zIndex: 3, background: 'rgba(255,255,255,.14)', color: '#fff' }} onClick={api.back}><X size={14} strokeWidth={2.6} aria-hidden="true" /></button>
      <div style={{ marginTop: 'auto', position: 'relative', zIndex: 2, borderRadius: '26px 26px 0 0', background: 'var(--pf-card)', padding: '18px 20px 22px', textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}><Pava name="Amina Bello" size="md" tone="a2" /></div>
        <div className="pf-name centered">Amina Bello <GreenCheck /></div>
        <div className="pf-handle" style={{ textAlign: 'center' }}>@amina.b · Mass Communication · 300L</div>
        <div style={{ fontSize: 11.5, color: 'var(--pf-l2)', marginTop: 6 }}>3 mutual connections · Sani, Zainab +1</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
          <Btn v="fill" icon={UserPlus} onClick={() => { if (done) { T(api, 'Request sent'); return; } setDone(true); T(api, 'Connected'); api.go('profile-other'); }}>{done ? 'Requested' : 'Connect'}</Btn>
          <Btn v="gray" icon={MessageCircle} onClick={() => T(api, 'New chat opens with its own chapter')}>Message</Btn>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 481 */
export function CardStyles({ api }: { api: Api }) {
  const styles = [
    { k: 'Emerald', cls: '', lock: false },
    { k: 'Midnight', cls: 'midnight', lock: true },
    { k: 'Sunrise', cls: 'sunrise', lock: true },
    { k: 'Gold', cls: 'gold', lock: true },
  ];
  const [cur, setCur] = useState('Emerald');
  return (
    <div className="pf-page">
      <SimpleNav title="Card style" onBack={api.back} right={<button type="button" className="pf-text-btn hit-44" onClick={() => { T(api, `${cur} card style saved`); api.go('profile-qr'); }}>Save</button>} />
      <div className="pf-cardprev">
        <MemberCard style={styles.find((s) => s.k === cur)?.cls ?? ''} onClick={() => api.go('profile-qr-back')} />
      </div>
      <div className="pf-styles-row">
        {styles.map((s) => (
          <button key={s.k} type="button" className="pf-style hit-44" onClick={() => { if (s.lock) api.go('plus-sheet'); else { setCur(s.k); T(api, `${s.k} previewed`); } }}>
            <span className={`pf-style-sw ${s.cls ? `pf-member ${s.cls}` : 'pf-member'}${cur === s.k ? ' on' : ''}`} style={{ boxShadow: cur === s.k ? '0 0 0 2px var(--pf-acc)' : undefined }}>
              {s.lock ? <em aria-hidden="true"><Lock size={9} /></em> : null}
            </span>
            <span>{s.k}</span>
          </button>
        ))}
      </div>
      <div style={{ marginTop: 'auto', padding: '24px 20px 30px' }}>
        <Btn v="fill" onClick={() => api.go('plus-sheet')}>Unlock with Plus</Btn>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 482 */
export function CardWallet({ api }: { api: Api }) {
  return (
    <BSheet title="Add to Wallet" onClose={api.back} rows={4}>
      <div style={{ textAlign: 'center' }}>
        <div className="pf-wallet-card" aria-hidden="true" />
        <div className="pf-mid-s" style={{ padding: '14px 30px 0' }}>Keep your Connect Card in Wallet. Show it at events and scan to connect.</div>
      </div>
      <div className="pf-sheet-cta" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Btn v="fill" onClick={() => T(api, 'Pass added to Apple Wallet')}>Add to Apple Wallet</Btn>
        <Btn v="gray" onClick={() => T(api, 'Pass added to Google Wallet')}>Add to Google Wallet</Btn>
      </div>
    </BSheet>
  );
}

/* ------------------------------------------------------------------ 483 */
export function ProfileLecturer({ api }: { api: Api }) {
  return (
    <div className="pf-page p15-tab">
      <SimpleNav title="Dr. Abdullahi" onBack={api.back} />
      <div className="pf-mid" style={{ paddingTop: 10 }}>
        <Pava name="Dr Abdullahi" size="lg" ring="gold" tone="a5" />
        <div className="pf-name centered" style={{ marginTop: 10 }}>Dr. M. Abdullahi <GreenCheck gold /></div>
        <span className="pf-lec-tag">LECTURER · COMPUTER SCIENCE</span>
      </div>
      <div className="pf-sect">TEACHING</div>
      <div className="p15-list">
        <IconRow icon={<BookOpen size={17} aria-hidden="true" />} color="#18a75a" title="CSC 301 · Operating Systems" chev onClick={() => T(api, 'Course chat opens with its own chapter')} />
        <IconRow icon={<BookOpen size={17} aria-hidden="true" />} color="#18a75a" title="CSC 205 · Data Structures" chev onClick={() => T(api, 'My classes opens with its own chapter')} />
      </div>
      <div className="pf-sect">OFFICE HOURS</div>
      <div className="p15-list">
        <IconRow icon={<Clock size={17} aria-hidden="true" />} color="#f59e0b" title="Tue & Thu" sub="2:00–4:00 PM · Room 14" onClick={() => T(api, 'Office hours details open')} />
      </div>
      <div style={{ marginTop: 'auto', padding: '20px 20px calc(108px + env(safe-area-inset-bottom,0px))' }}>
        <Btn v="fill" icon={MessageCircle} onClick={() => T(api, 'Ask a question opens')}>Ask a question</Btn>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 484 */
export function ProfileSaved({ api }: { api: Api }) {
  return (
    <div className="pf-page p15-tab">
      <SimpleNav title="Saved" onBack={api.back} right={<button type="button" className="pf-text-btn hit-44" aria-label="New collection" onClick={() => T(api, 'New collection opens')}><Plus size={22} aria-hidden="true" /></button>} />
      <div className="pf-collect">
        <CollCard title="All posts" sub="24 saves" tiles={['a', 'b', 'c', 'd']} onClick={() => T(api, 'Collection opens')} />
        <CollCard title="Past questions" sub="12 saves" tiles={['d', 'e', 'f', 'g']} onClick={() => T(api, 'Collection opens')} />
        <CollCard title="Memes" sub="31 saves" tiles={['h', 'c', 'a', 'e']} onClick={() => T(api, 'Collection opens')} />
        <CollCard title="Events" sub="5 saves" tiles={['b', 'f', 'd', 'g']} onClick={() => T(api, 'Collection opens')} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 485 */
export function ProfileRequests({ api }: { api: Api }) {
  const rows = [
    { n: 'Sani Garba', s: 'Economics · 4 mutuals', tone: 'a5' as Tone },
    { n: 'Zainab Aliyu', s: 'Law · 4 mutuals', tone: 'a4' as Tone },
    { n: 'Blessing Eze', s: 'Accounting · 4 mutuals', tone: 'a1' as Tone },
  ];
  return (
    <div className="pf-page p15-tab">
      <SimpleNav title="Connection requests" onBack={api.back} />
      <div style={{ padding: '8px 16px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {rows.map((r) => (
          <div key={r.n} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Pava name={r.n} size="sm" tone={r.tone} />
            <div style={{ flex: '1 1 auto', minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 700 }}>{r.n}</div>
              <div style={{ fontSize: 11.5, color: 'var(--pf-l2)' }}>{r.s}</div>
            </div>
            <button type="button" className="pf-pill sm on hit-44" onClick={() => T(api, `${r.n} confirmed`)}>Confirm</button>
            <button type="button" className="pf-pill sm hit-44" onClick={() => T(api, `${r.n} deleted`)}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}
