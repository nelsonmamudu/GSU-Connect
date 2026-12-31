import React, { useEffect, useState } from 'react';
import {
  AlertCircle, Atom, Award, BadgeCheck, Ban, BellOff, BookOpen, Bookmark, Briefcase as Wallet, Building2 as Landmark,
  Camera, Check, CheckCircle2, ChevronLeft, ChevronRight, Clock, Contact, Crown, Edit3, FileText as Receipt, Flag,
  Flame, GraduationCap, Heart as Smile, IdCard as CreditCard, Image, Info, Link2, Lock, MapPin, Maximize2,
  MessageCircle, MoreHorizontal, PenLine, Play, Plus, QrCode, RefreshCw, Search, Share,
  SlidersHorizontal, Sparkles, Trophy, UserPlus, Users, X,
} from './system/icons/final';
import { Avatar, Btn, Nav, type Api } from './Profile15Base';
import { useFeature } from '../lib/featureFlags';
import { usePlus } from '../hooks/usePlus';
import {
  PLUS_PLANS,
  formatNaira,
  formatPlusDate,
  formatPlusLongDate,
  periodEndFor,
  type PlusPlan,
} from '../lib/plusEntitlement';
import {
  CARD_STYLES,
  PLUS_BADGES,
  PROFILE_THEMES,
  catalogueFor,
  readCosmeticChoice,
  resolveActiveCosmetic,
  writeCosmeticChoice,
  type CosmeticKind,
  type CosmeticOption,
} from '../lib/plusCosmetics';
import {
  fetchMyPlusPayments,
  getChosenPlan,
  initializePlusCheckout,
  setChosenPlan,
  updatePlusPlan,
  verifyPlusPayment,
} from '../services/plusService';
import type { PlusPayment } from '../lib/plusEntitlement';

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
  const plus = usePlus(api.user?.uid);
  const theme = resolveActiveCosmetic('theme', readCosmeticChoice('theme'), plus.entitlement.isPlus);
  return (
    <div className="pf-page p15-tab">
      <div className={`pf-cover${theme?.className ? ` ${theme.className}` : ''}`}>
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
  const plus = usePlus(api.user?.uid);
  const theme = resolveActiveCosmetic('theme', readCosmeticChoice('theme'), plus.entitlement.isPlus);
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
        <span className="p15-row-r">{theme?.name ?? 'Emerald'}</span>
        <ChevronRight size={18} aria-hidden="true" style={{ color: 'var(--pf-l3)' }} />
      </button>
    </div>
  );
}

function PlusStateNote({
  loading,
  offline,
  error,
  onRetry,
}: {
  loading?: boolean;
  offline?: boolean;
  error?: string | null;
  onRetry?: () => void;
}) {
  if (loading) return <div className="pf-note fill" role="status">Checking your plan…</div>;
  if (offline) {
    return (
      <div className="pf-note fill" role="status">
        You&apos;re offline. Showing your last saved plan.{' '}
        {onRetry ? <button type="button" className="pf-text-btn hit-44" onClick={onRetry}>Try again</button> : null}
      </div>
    );
  }
  if (error) {
    return (
      <div className="pf-note fill" role="alert">
        Could not load your plan.{' '}
        {onRetry ? <button type="button" className="pf-text-btn hit-44" onClick={onRetry}>Try again</button> : null}
      </div>
    );
  }
  return null;
}

function LockMark() {
  return (
    <span className="pf-lockmark" aria-label="Plus only">
      <Lock size={12} aria-hidden="true" />Plus
    </span>
  );
}

function cosmeticList(kind: CosmeticKind, plusOn: boolean, isPlus: boolean): CosmeticOption[] {
  const items = catalogueFor(kind, isPlus);
  return plusOn ? items : items.filter((item) => !item.plusOnly);
}

function useCosmeticSelection(kind: CosmeticKind, isPlus: boolean): [string, (id: string) => void] {
  const [selected, setSelected] = useState(() => resolveActiveCosmetic(kind, readCosmeticChoice(kind), isPlus)?.id ?? '');
  useEffect(() => {
    setSelected(resolveActiveCosmetic(kind, readCosmeticChoice(kind), isPlus)?.id ?? '');
  }, [kind, isPlus]);
  return [selected, (id: string) => {
    writeCosmeticChoice(kind, id);
    setSelected(id);
  }];
}

/* ------------------------------------------------------------------ 465 */
export function ProfileBadges({ api }: { api: Api }) {
  const plusOn = useFeature('gsu_plus');
  const plus = usePlus(api.user?.uid);
  const isPlus = plus.entitlement.isPlus;
  const badges = [
    { k: '14-day streak', s: 'Earned', ico: <Flame size={22} aria-hidden="true" />, bg: '#f59e0b', locked: false, plusOnly: false },
    { k: 'First Year', s: 'Earned', ico: <GraduationCap size={22} aria-hidden="true" />, bg: '#1b74e4', locked: false, plusOnly: false },
    { k: 'Social Butterfly', s: 'Earned', ico: <Users size={22} aria-hidden="true" />, bg: '#18a75a', locked: false, plusOnly: false },
    { k: 'Clash MVP', s: 'Earned', ico: <Trophy size={22} aria-hidden="true" />, bg: '#f59e0b', locked: false, plusOnly: false },
    { k: 'Anonymous Regular', s: 'Locked', ico: <Lock size={20} aria-hidden="true" />, bg: '', locked: true, plusOnly: false },
    { k: 'Moment Maker', s: 'Locked', ico: <Lock size={20} aria-hidden="true" />, bg: '', locked: true, plusOnly: false },
    ...(plusOn
      ? PLUS_BADGES.map((badge) => ({
          k: badge.name,
          s: isPlus ? 'Plus' : 'Plus only',
          ico: isPlus ? <Crown size={22} aria-hidden="true" /> : <Lock size={20} aria-hidden="true" />,
          bg: isPlus ? '#f59e0b' : '',
          locked: !isPlus,
          plusOnly: true,
        }))
      : []),
  ];
  return (
    <div className="pf-page p15-tab">
      <SimpleNav title="Badges" onBack={api.back} />
      <PlusStateNote loading={plus.loading} offline={plus.offline} error={plus.error} onRetry={plus.refresh} />
      <div className="p15-badges">
        {badges.map((b) => (
          <button
            key={b.k}
            type="button"
            className="p15-badge hit-44"
            onClick={() => {
              if (b.plusOnly && !isPlus) { api.go('plus-sheet'); return; }
              T(api, b.locked ? `${b.k}: locked until you earn it` : `${b.k} equipped`);
            }}
          >
            <span className={`p15-badge-ico${b.locked ? ' locked' : ''}`} style={b.bg ? { background: b.bg } : undefined} aria-hidden="true">{b.ico}</span>
            <span className="p15-badge-k">{b.k}</span>
            {b.plusOnly && !isPlus ? <LockMark /> : null}
          </button>
        ))}
      </div>
      <div className="pf-sect" style={{ marginTop: 18 }}>Equip up to three badges on your profile</div>
    </div>
  );
}

/* ------------------------------------------------------------------ 466 */
export function ProfileThemes({ api }: { api: Api }) {
  const plusOn = useFeature('gsu_plus');
  const plus = usePlus(api.user?.uid);
  const isPlus = plus.entitlement.isPlus;
  const themes = cosmeticList('theme', plusOn, isPlus);
  const [cur, setCur] = useCosmeticSelection('theme', isPlus);
  const [packsOpen, setPacksOpen] = useState(false);
  const packs = cosmeticList('sticker_pack', plusOn, isPlus);
  const [packIds, setPackIds] = useState<string[]>(['campus-slang', 'exam-season']);
  return (
    <div className="pf-page">
      <SimpleNav title="Themes" onBack={api.back} right={plusOn ? <span className="pf-seal">Plus</span> : undefined} />
      <PlusStateNote loading={plus.loading} offline={plus.offline} error={plus.error} onRetry={plus.refresh} />
      <div className="pf-theme-grid">
        {themes.map((th) => {
          const locked = Boolean(th.locked);
          return (
            <button
              key={th.id}
              type="button"
              className={`pf-theme hit-44${cur === th.id ? ' on' : ''}`}
              aria-label={locked ? `${th.name}, Plus only` : th.name}
              onClick={() => {
                if (locked) { api.go('plus-sheet'); return; }
                setCur(th.id);
                T(api, `${th.name} applied`);
              }}
            >
              <span className={`pf-theme-sw ${th.className ?? ''}`}>{locked ? <em aria-hidden="true"><Lock size={12} /></em> : null}</span>
              <span className="pf-theme-l">{th.name}{locked ? <LockMark /> : null}</span>
            </button>
          );
        })}
      </div>
      <button type="button" className="pf-theme-card hit-44" onClick={() => api.go('profile-frames')}>
        <Atom size={20} aria-hidden="true" style={{ color: 'var(--pf-l2)' }} />
        <b>Profile frames</b>
        <ChevronRight size={18} aria-hidden="true" />
      </button>
      <button type="button" className="pf-theme-card hit-44" aria-expanded={packsOpen} onClick={() => setPacksOpen((open) => !open)}>
        <Sparkles size={20} aria-hidden="true" style={{ color: 'var(--pf-l2)' }} />
        <b>Sticker packs</b>
        <ChevronRight size={18} aria-hidden="true" />
      </button>
      {packsOpen ? (
        <div className="pf-frames-grid">
          {packs.map((pack) => {
            const locked = Boolean(pack.locked);
            const added = packIds.includes(pack.id);
            return (
              <button
                key={pack.id}
                type="button"
                className={`pf-frame hit-44${added ? ' on' : ''}`}
                aria-label={locked ? `${pack.name}, Plus only` : `${added ? 'Remove' : 'Add'} ${pack.name}`}
                onClick={() => {
                  if (locked) { api.go('plus-sheet'); return; }
                  setPackIds((ids) => (ids.includes(pack.id) ? ids.filter((id) => id !== pack.id) : [...ids, pack.id]));
                  T(api, added ? 'Pack removed' : 'Pack added');
                }}
              >
                <span className="p15-badge-ico" style={{ background: locked ? '' : '#18a75a' }} aria-hidden="true">
                  {locked ? <Lock size={18} /> : <Sparkles size={18} />}
                </span>
                <span className="pf-frame-k">{pack.name}</span>
                <span className="pf-frame-s">{locked ? 'Plus' : added ? 'Added' : pack.subtitle}</span>
                {locked ? <LockMark /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
      {plusOn ? (
        <div style={{ marginTop: 'auto', padding: '24px 20px 30px' }}>
          <Btn v="fill" onClick={() => api.go('plus-sheet')}>Try GSU Connect Plus</Btn>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ 467 */
export function ThemePreview({ api }: { api: Api }) {
  const plusOn = useFeature('gsu_plus');
  const plus = usePlus(api.user?.uid);
  const isPlus = plus.entitlement.isPlus;
  const theme = PROFILE_THEMES.find((item) => item.id === 'sunset') ?? PROFILE_THEMES[1];
  const apply = () => {
    if (plusOn && !isPlus) { api.go('plus-sheet'); return; }
    writeCosmeticChoice('theme', theme.id);
    T(api, 'Sunset applied');
    api.go('profile-me');
  };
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
        <button type="button" className="pf-fullbtn hit-44" onClick={apply}>{plusOn && !isPlus ? 'Unlock with GSU Connect Plus' : 'Apply Sunset'}</button>
        <button type="button" className="pf-fullbtn soft hit-44" onClick={() => { if (plusOn && !isPlus) { api.go('plus-sheet'); return; } writeCosmeticChoice('theme', theme.id); T(api, 'Sunset tried for 24 hours'); }}>Try for 24 hours</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 468 */
export function ProfileFrames({ api }: { api: Api }) {
  const plusOn = useFeature('gsu_plus');
  const plus = usePlus(api.user?.uid);
  const isPlus = plus.entitlement.isPlus;
  const frames = cosmeticList('frame', plusOn, isPlus);
  const [cur, setCur] = useCosmeticSelection('frame', isPlus);
  const previewRing = cur === 'gold' ? 'gold' : cur === 'aurora' ? 'aurora' : cur === 'flame' ? 'flame' : 'green';
  return (
    <div className="pf-page">
      <SimpleNav title="Profile frame" onBack={api.back} right={<button type="button" className="pf-text-btn hit-44" onClick={() => api.go('profile-edit')}>Done</button>} />
      <PlusStateNote loading={plus.loading} offline={plus.offline} error={plus.error} onRetry={plus.refresh} />
      <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 20 }}>
        <Pava name="Ibrahim Musa" size="lg" ring={previewRing} />
      </div>
      <div className="pf-frames-grid">
        {frames.map((f) => {
          const locked = Boolean(f.locked);
          return (
            <button
              key={f.id}
              type="button"
              className={`pf-frame hit-44${cur === f.id ? ' on' : ''}`}
              aria-label={locked ? `${f.name}, Plus only` : `${f.name} frame`}
              onClick={() => {
                if (locked) { api.go('plus-sheet'); return; }
                setCur(f.id);
                T(api, `${f.name} frame previewed`);
              }}
            >
              <span className={`pf-frame-ring ${f.className ?? ''}`}><i /></span>
              <span className="pf-frame-k">{f.name}</span>
              <span className="pf-frame-s">{f.subtitle}</span>
              {locked ? <LockMark /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 469 */
export function PlusSheet({ api }: { api: Api }) {
  const plus = usePlus(api.user?.uid);
  const active = plus.entitlement.isPlus;
  const end = plus.entitlement.endsAt;
  const status = plus.entitlement.status;
  const summary = status === 'grace'
    ? `Plus is active. Payment failed. Grace ends ${formatPlusDate(plus.subscription?.grace_until)}.`
    : status === 'cancelled'
      ? `Plus stays until ${formatPlusDate(end)}. It will not renew.`
      : status === 'paused'
        ? `Paused for a month. Plus stays until ${formatPlusDate(end)}.`
        : `Plus is active. Renews on ${formatPlusDate(end)}.`;
  return (
    <BSheet title="GSU Connect Plus" onClose={api.back} rows={5}>
      <div className="pf-plus-hero">
        <span className={`pf-plus-ico ${active ? 'gold' : 'green'}`} aria-hidden="true">{active ? <Crown size={36} /> : <Sparkles size={36} />}</span>
        <div className="pf-plus-t">GSU Connect Plus</div>
        <div className="pf-plus-s">
          {active ? summary : 'Make your profile yours. Core features stay free forever.'}
        </div>
      </div>
      <PlusStateNote loading={plus.loading} offline={plus.offline} error={plus.error} onRetry={plus.refresh} />
      <div style={{ marginTop: 18 }}>
        <div className="pf-plus-feature"><CheckCircle2 size={18} aria-hidden="true" />Profile themes &amp; frames</div>
        <div className="pf-plus-feature"><CheckCircle2 size={18} aria-hidden="true" />Custom sticker packs</div>
        <div className="pf-plus-feature"><CheckCircle2 size={18} aria-hidden="true" />2 streak shields a month</div>
        <div className="pf-plus-feature"><CheckCircle2 size={18} aria-hidden="true" />Exclusive badges</div>
      </div>
      {active ? (
        <>
          <div className="pf-planbox">
            <div className="pf-planline"><span>Plan</span><b>{PLUS_PLANS[plus.subscription?.plan ?? 'monthly'].label}</b></div>
            <div className="pf-planline"><span>{status === 'cancelled' ? 'Ends' : status === 'paused' ? 'Paused until' : 'Renews'}</span><span>{formatPlusDate(end)}</span></div>
            <div className="pf-planline"><span>Streak shields</span><span>{plus.entitlement.shieldsAvailable} this month</span></div>
          </div>
          <div className="pf-sheet-cta">
            <Btn v="fill" onClick={() => api.go('plus-manage')}>Manage plan</Btn>
          </div>
          <div className="pf-fine">Cancel any time in Settings</div>
        </>
      ) : (
        <>
          <div className="pf-sheet-cta" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Btn v="fill" onClick={() => { setChosenPlan('monthly'); api.go('plus-pay'); }}>₦500 / month</Btn>
            <Btn v="gray" onClick={() => { setChosenPlan('yearly'); api.go('plus-pay'); }}>₦4,500 / year</Btn>
          </div>
          <div className="pf-fine">Renews on the same date each month. We email you 3 days before renewal. Cancel anytime in Settings</div>
        </>
      )}
    </BSheet>
  );
}

/* ------------------------------------------------------------------ 470 */
export function PlusPay({ api }: { api: Api }) {
  const plus = usePlus(api.user?.uid);
  const [plan, setPlan] = useState<PlusPlan>(() => getChosenPlan());
  const [method, setMethod] = useState<'card' | 'bank'>('card');
  const [busy, setBusy] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const chosen = PLUS_PLANS[plan];
  const last4 = plus.subscription?.card_last4 ?? null;

  useEffect(() => {
    let alive = true;
    const params = new URLSearchParams(window.location.search);
    const reference = params.get('reference') || params.get('trxref');
    if (!reference) return;
    setVerifying(true);
    setError(null);
    verifyPlusPayment(reference)
      .then((result) => {
        if (!alive) return;
        try {
          const url = new URL(window.location.href);
          url.searchParams.delete('reference');
          url.searchParams.delete('trxref');
          window.history.replaceState({}, '', url.pathname + url.search + url.hash);
        } catch { /* keep the URL if history is unavailable */ }
        plus.refresh();
        if (result.status === 'success') api.go('plus-paid');
        else api.go('plus-failed');
      })
      .catch((err: unknown) => {
        if (!alive) return;
        const known = err as { message?: string; offline?: boolean };
        setOffline(Boolean(known?.offline));
        setError(known?.message || 'Could not check your payment. Try again.');
      })
      .finally(() => {
        if (alive) setVerifying(false);
      });
    return () => { alive = false; };
  }, []);

  const pay = () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setOffline(false);
    setChosenPlan(plan);
    initializePlusCheckout(plan)
      .then((result) => {
        if (!result.authorization_url) throw new Error('Paystack did not return a payment link. Try again.');
        window.location.href = result.authorization_url;
      })
      .catch((err: unknown) => {
        const known = err as { message?: string; offline?: boolean };
        setBusy(false);
        setOffline(Boolean(known?.offline));
        setError(known?.message || 'Could not start the payment. Try again.');
      });
  };

  return (
    <BSheet title="GSU Connect Plus" onClose={api.back} rows={4}>
      <PlusStateNote loading={plus.loading} offline={plus.offline} error={plus.error} onRetry={plus.refresh} />
      <div style={{ padding: '0 20px' }}>
        <div className="p15-seg">
          <button type="button" className={`p15-seg-i hit-44${plan === 'monthly' ? ' on' : ''}`} onClick={() => setPlan('monthly')}>₦500 / month</button>
          <button type="button" className={`p15-seg-i hit-44${plan === 'yearly' ? ' on' : ''}`} onClick={() => setPlan('yearly')}>₦4,500 / year</button>
        </div>
      </div>
      <div className="pf-planbox">
        <div className="pf-planline"><span>Plus, {plan === 'monthly' ? '1 month' : '1 year'}</span><b>{chosen.shortLabel}</b></div>
        <div className="pf-planline"><span>Renews</span><span>{formatPlusDate(periodEndFor(plan))}</span></div>
        <div className="pf-planline"><span>Total</span><b>{chosen.shortLabel}</b></div>
      </div>
      <button type="button" className={`pf-payopt hit-44${method === 'card' ? ' on' : ''}`} onClick={() => setMethod('card')}>
        <CreditCard size={18} aria-hidden="true" /><b>{last4 ? `Card ····${last4}` : 'Card'}</b>{method === 'card' ? <Check size={18} strokeWidth={2.6} aria-hidden="true" style={{ color: '#18a75a' }} /> : null}
      </button>
      <button type="button" className={`pf-payopt hit-44${method === 'bank' ? ' on' : ''}`} onClick={() => setMethod('bank')}>
        <Landmark size={18} aria-hidden="true" /><b>Bank transfer</b>{method === 'bank' ? <Check size={18} strokeWidth={2.6} aria-hidden="true" style={{ color: '#18a75a' }} /> : null}
      </button>
      {verifying ? <div className="pf-note fill" role="status">Checking your payment…</div> : null}
      {offline && error ? <div className="pf-note fill" role="status">You&apos;re offline. Check your connection and try again.</div> : null}
      {error && !offline ? <div className="pf-note fill" role="alert">{error}</div> : null}
      <div className="pf-sheet-cta">
        <Btn v="fill" onClick={pay} disabled={busy || verifying}>{busy ? 'Opening Paystack…' : `Pay ${chosen.shortLabel}`}</Btn>
      </div>
      <div className="pf-fine">Choose card or bank transfer in Paystack. Renews on the same date each month. We email you 3 days before renewal. Cancel any time in Settings. No refunds for the current month.</div>
    </BSheet>
  );
}

/* ------------------------------------------------------------------ 471 */
export function PlusPaid({ api }: { api: Api }) {
  const plus = usePlus(api.user?.uid);
  const end = plus.entitlement.endsAt;
  return (
    <div className="pf-page">
      <div className="pf-plus-hero" style={{ paddingTop: 54 }}>
        <span className="pf-plus-ico gold" aria-hidden="true"><Crown size={36} /></span>
        <div className="pf-plus-t">Welcome to Plus</div>
        <div className="pf-plus-s">Thank you for supporting GSU Connect.</div>
      </div>
      <PlusStateNote loading={plus.loading} offline={plus.offline} error={plus.error} onRetry={plus.refresh} />
      <div className="pf-note gold" style={{ marginTop: 16 }}>
        Receipt sent to your email and saved in Settings.{end ? ` Plus renews on ${formatPlusLongDate(end)}.` : ' Plus renews on the same date next month.'}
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
  const plus = usePlus(api.user?.uid);
  const plan = plus.subscription?.plan ?? getChosenPlan();
  const amount = PLUS_PLANS[plan].shortLabel;
  const graceDate = plus.subscription?.grace_until
    ? formatPlusDate(plus.subscription.grace_until)
    : formatPlusDate(new Date(Date.now() + 5 * 86_400_000));
  const hadPlan = Boolean(plus.subscription);
  return (
    <div className="pf-page">
      <div className="pf-plus-hero" style={{ paddingTop: 54 }}>
        <span className="pf-plus-ico red" aria-hidden="true"><CreditCard size={34} /></span>
        <div className="pf-plus-t">We couldn&apos;t take {amount}</div>
        <div className="pf-plus-s">
          {hadPlan ? 'Your payment did not go through. You still have Plus for 5 more days.' : 'Your payment did not go through. You have not been charged.'}
        </div>
      </div>
      <PlusStateNote loading={plus.loading} offline={plus.offline} error={plus.error} onRetry={plus.refresh} />
      {hadPlan ? <div className="pf-note gold" style={{ marginTop: 24 }}>Grace period: Plus stays on until {graceDate} while you update your card.</div> : <div className="pf-note fill" style={{ marginTop: 24 }}>If a payment fails, Plus stays on for 5 days before it stops.</div>}
      <div style={{ marginTop: 'auto', padding: '24px 20px 30px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <Btn v="fill" onClick={() => api.go('plus-pay')}>Update card</Btn>
        <button type="button" className="pf-plainbtn hit-44" onClick={() => api.go('profile-me')}>Maybe later</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 473 */
export function PlusManage({ api }: { api: Api }) {
  const plus = usePlus(api.user?.uid);
  const [showReceipts, setShowReceipts] = useState(false);
  const [payments, setPayments] = useState<PlusPayment[]>([]);
  const [payLoading, setPayLoading] = useState(false);
  const [payError, setPayError] = useState<{ offline: boolean; message: string } | null>(null);

  useEffect(() => {
    const uid = api.user?.uid;
    if (!uid) { setPayments([]); return; }
    let alive = true;
    setPayLoading(true);
    setPayError(null);
    fetchMyPlusPayments(uid)
      .then((result) => {
        if (!alive) return;
        setPayments(result.payments);
        setPayError(result.error ? { offline: result.offline, message: result.error } : null);
      })
      .catch(() => {
        if (!alive) return;
        setPayError({ offline: typeof navigator !== 'undefined' && navigator.onLine === false, message: 'Could not load receipts.' });
      })
      .finally(() => { if (alive) setPayLoading(false); });
    return () => { alive = false; };
  }, [api.user?.uid]);

  const sub = plus.subscription;
  const status = plus.entitlement.status;
  const statusLabel = status === 'grace' ? 'Grace' : status === 'paused' ? 'Paused' : status === 'cancelled' ? 'Cancels' : 'Active';
  const paidWith = sub?.card_last4
    ? `Card ····${sub.card_last4}`
    : sub?.payment_method === 'bank_transfer' || sub?.payment_method === 'bank'
      ? 'Bank transfer'
      : 'Paystack';
  const endLabel = formatPlusDate(plus.entitlement.endsAt);
  const renewLabel = status === 'cancelled' ? 'Plus ends' : 'Next payment';

  return (
    <div className="pf-page">
      <SimpleNav title="GSU Connect Plus" onBack={api.back} right={sub ? <span className="pf-seal">{statusLabel}</span> : undefined} />
      <PlusStateNote loading={plus.loading} offline={plus.offline} error={plus.error} onRetry={plus.refresh} />
      {!plus.loading && !sub ? (
        <>
          <div className="pf-plus-hero" style={{ paddingTop: 24 }}>
            <span className="pf-plus-ico green" aria-hidden="true"><Sparkles size={34} /></span>
            <div className="pf-plus-t">You&apos;re not on Plus</div>
            <div className="pf-plus-s">Themes, frames, card styles, stickers and 2 streak shields a month.</div>
          </div>
          <div className="pf-note fill">No subscription or receipts yet.</div>
          <div style={{ marginTop: 'auto', padding: '24px 20px 30px' }}>
            <Btn v="fill" onClick={() => api.go('plus-sheet')}>See GSU Connect Plus</Btn>
          </div>
        </>
      ) : null}
      {sub ? (
        <>
          <div className="pf-planbox" style={{ marginTop: 6 }}>
            <div className="pf-planline"><span>Plan</span><b>{PLUS_PLANS[sub.plan].label}</b></div>
            <div className="pf-planline"><span>{renewLabel}</span><span>{endLabel}</span></div>
            <div className="pf-planline"><span>Paid with</span><span>{paidWith}</span></div>
            <div className="pf-planline"><span>Streak shields</span><span>{plus.entitlement.shieldsAvailable} this month</span></div>
          </div>
          {status === 'cancelled' ? <div className="pf-note gold">Plus stays on until {endLabel}. It will not renew.</div> : null}
          {status === 'paused' ? <div className="pf-note gold">Paused for a month. No payment next month. Plus stays on until {endLabel}.</div> : null}
          {status === 'grace' ? <div className="pf-note gold">Payment failed. Plus stays on until {formatPlusDate(sub.grace_until)} while you update your card.</div> : null}
          <div style={{ marginTop: 14 }}>
            <button type="button" className="pf-manage-row hit-44" onClick={() => api.go('plus-pay')}>
              <span className="p15-ico" style={{ background: '#1b74e4' }} aria-hidden="true"><CreditCard size={17} /></span><b>Change card</b><ChevronRight size={18} aria-hidden="true" style={{ color: 'var(--pf-l3)' }} />
            </button>
            <button type="button" className="pf-manage-row hit-44" aria-expanded={showReceipts} onClick={() => setShowReceipts((open) => !open)}>
              <span className="p15-ico" style={{ background: '#f59e0b' }} aria-hidden="true"><Receipt size={17} /></span><b>Receipts</b><ChevronRight size={18} aria-hidden="true" style={{ color: 'var(--pf-l3)' }} />
            </button>
            {showReceipts ? (
              <div className="pf-receipts">
                {payLoading ? <div className="pf-note fill" role="status">Loading receipts…</div> : null}
                {payError ? (
                  <div className="pf-note fill" role={payError.offline ? 'status' : 'alert'}>
                    {payError.offline ? 'You are offline. Receipts will show when you reconnect.' : payError.message}
                  </div>
                ) : null}
                {!payLoading && !payError && payments.length === 0 ? <div className="pf-note fill">No receipts yet.</div> : null}
                {payments.map((payment) => (
                  <div key={payment.id} className="pf-receipt-row">
                    <span className="pf-receipt-t">{formatPlusLongDate(payment.paid_at || payment.created_at)}</span>
                    <span className="pf-receipt-s">{payment.status === 'success' ? 'Paid' : payment.status === 'failed' ? 'Failed' : 'Pending'} · {formatNaira(payment.amount_kobo)}</span>
                    <span className="pf-receipt-ref">{payment.paystack_reference}</span>
                  </div>
                ))}
              </div>
            ) : null}
            <button type="button" className="pf-manage-row hit-44" onClick={() => { plus.refresh(); T(api, plus.subscription ? 'Purchase restored' : 'Nothing to restore'); }}>
              <span className="p15-ico" style={{ background: '#18a75a' }} aria-hidden="true"><RefreshCw size={17} /></span><b>Restore purchase</b><ChevronRight size={18} aria-hidden="true" style={{ color: 'var(--pf-l3)' }} />
            </button>
            {status === 'paused' ? (
              <button type="button" className="pf-manage-row hit-44" onClick={() => { updatePlusPlan('resume').then(() => { plus.refresh(); T(api, 'Plus resumed'); }).catch(() => T(api, 'Could not resume Plus')); }}>
                <span className="p15-ico" style={{ background: '#18a75a' }} aria-hidden="true"><RefreshCw size={17} /></span><b>Resume Plus</b><ChevronRight size={18} aria-hidden="true" style={{ color: 'var(--pf-l3)' }} />
              </button>
            ) : null}
            {status === 'cancelled' ? (
              <button type="button" className="pf-manage-row hit-44" onClick={() => { setChosenPlan(sub.plan); api.go('plus-pay'); }}>
                <span className="p15-ico" style={{ background: '#18a75a' }} aria-hidden="true"><RefreshCw size={17} /></span><b>Restart Plus</b><ChevronRight size={18} aria-hidden="true" style={{ color: 'var(--pf-l3)' }} />
              </button>
            ) : (
              <button type="button" className="pf-manage-row danger hit-44" onClick={() => api.go('plus-cancel')}>
                <span className="p15-ico" style={{ background: '#e0382e' }} aria-hidden="true"><AlertCircle size={17} /></span><b>Cancel Plus</b><ChevronRight size={18} aria-hidden="true" style={{ color: 'var(--pf-l3)' }} />
              </button>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ 474 */
export function PlusCancel({ api }: { api: Api }) {
  const plus = usePlus(api.user?.uid);
  const [busy, setBusy] = useState<'cancel' | 'pause' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const sub = plus.subscription;
  const endLabel = formatPlusDate(plus.entitlement.endsAt || sub?.current_period_end);
  const run = (action: 'cancel' | 'pause') => {
    if (busy) return;
    setBusy(action);
    setError(null);
    setOffline(false);
    updatePlusPlan(action)
      .then((result) => {
        plus.refresh();
        T(api, action === 'cancel' ? `Plus will end on ${formatPlusDate(result.subscription.current_period_end)}` : 'Paused for one month');
        api.go('plus-manage');
      })
      .catch((err: unknown) => {
        const known = err as { message?: string; offline?: boolean };
        setOffline(Boolean(known?.offline));
        setError(known?.message || 'Could not update your plan. Try again.');
      })
      .finally(() => setBusy(null));
  };
  return (
    <div className="pf-page">
      <SimpleNav title="Cancel Plus" onBack={api.back} />
      <PlusStateNote loading={plus.loading} offline={plus.offline} error={plus.error} onRetry={plus.refresh} />
      {!plus.loading && !sub ? (
        <>
          <div className="pf-cancel-h">You&apos;re not on Plus</div>
          <div className="pf-cancel-s">There is nothing to cancel. You can join Plus any time from Settings.</div>
          <div style={{ marginTop: 'auto', padding: '24px 20px 30px' }}>
            <Btn v="fill" onClick={() => api.go('plus-sheet')}>See GSU Connect Plus</Btn>
          </div>
        </>
      ) : null}
      {sub ? (
        <>
          <div className="pf-cancel-h">Plus stays until {endLabel}</div>
          <div className="pf-cancel-s">After that, themes and Plus frames go back to the free ones. Your badges and streak stay.</div>
          <div className="pf-cancel-card">
            <div className="pf-cancel-cap">ON {endLabel.toUpperCase()} YOU&apos;LL LOSE</div>
            <div className="pf-cancel-li">Plus themes and frames</div>
            <div className="pf-cancel-li">Custom sticker packs</div>
            <div className="pf-cancel-li">Streak shields</div>
          </div>
          {offline && error ? <div className="pf-note fill" role="status">You&apos;re offline. Check your connection and try again.</div> : null}
          {error && !offline ? <div className="pf-note fill" role="alert">{error}</div> : null}
          <div style={{ marginTop: 'auto', padding: '24px 20px 30px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Btn v="fill" onClick={() => api.go('plus-manage')}>Keep Plus</Btn>
            <Btn v="gray" onClick={() => run('cancel')} disabled={busy !== null}>{busy === 'cancel' ? 'Cancelling…' : 'Cancel at end of month'}</Btn>
            <button type="button" className="pf-plainbtn hit-44" disabled={busy !== null} onClick={() => run('pause')}>{busy === 'pause' ? 'Pausing…' : 'Pause for a month instead'}</button>
          </div>
        </>
      ) : null}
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
  const plusOn = useFeature('gsu_plus');
  const plus = usePlus(api.user?.uid);
  const isPlus = plus.entitlement.isPlus;
  const styles = cosmeticList('card_style', plusOn, isPlus);
  const [cur, setCur] = useCosmeticSelection('card_style', isPlus);
  const selected = styles.find((s) => s.id === cur) ?? CARD_STYLES[0];
  const active = styles.find((s) => s.id === cur);
  return (
    <div className="pf-page">
      <SimpleNav title="Card style" onBack={api.back} right={<button type="button" className="pf-text-btn hit-44" onClick={() => { T(api, `${(active ?? selected).name} card style saved`); api.go('profile-qr'); }}>Save</button>} />
      <PlusStateNote loading={plus.loading} offline={plus.offline} error={plus.error} onRetry={plus.refresh} />
      <div className="pf-cardprev">
        <MemberCard style={selected.className ?? ''} onClick={() => api.go('profile-qr-back')} />
      </div>
      <div className="pf-styles-row">
        {styles.map((s) => {
          const locked = Boolean(s.locked);
          return (
            <button
              key={s.id}
              type="button"
              className="pf-style hit-44"
              aria-label={locked ? `${s.name}, Plus only` : `${s.name} card style`}
              onClick={() => {
                if (locked) { api.go('plus-sheet'); return; }
                setCur(s.id);
                T(api, `${s.name} previewed`);
              }}
            >
              <span className={`pf-style-sw pf-member${s.className ? ` ${s.className}` : ''}${cur === s.id ? ' on' : ''}`} style={{ boxShadow: cur === s.id ? '0 0 0 2px var(--pf-acc)' : undefined }}>
                {locked ? <em aria-hidden="true"><Lock size={9} /></em> : null}
              </span>
              <span>{s.name}</span>
              {locked ? <LockMark /> : null}
            </button>
          );
        })}
      </div>
      {plusOn && !isPlus ? (
        <div style={{ marginTop: 'auto', padding: '24px 20px 30px' }}>
          <Btn v="fill" onClick={() => api.go('plus-sheet')}>Unlock with Plus</Btn>
        </div>
      ) : null}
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
