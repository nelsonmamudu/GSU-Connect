import React, { useState } from 'react';
import {
  Archive as Banknote, Bell as BellPlus, Briefcase as Store, Building2 as Landmark, CalendarDays, Camera, Check,
  CheckCheck, CheckCircle2, ChevronLeft, ChevronRight, ChevronUp as ArrowUpDown, Clock, Copy, Edit3 as KeyboardIcon,
  FileText as Ticket, Filter, Flag, Heart, IdCard as CreditCard, Image, Info, Lock, MapPin, MessageCircle,
  MessageSquare, MoreHorizontal, Pin, Plus, QrCode, Search, Send, Share, ShieldAlert, ShieldCheck, SlidersHorizontal,
  Sparkles as Rocket, Star, Tag, Trash2, Users, X, Zap,
} from './system/icons/final';
import { Avatar, Btn, type Api } from './Market14Base';

const T = (api: Api, m: string) => api.act(m);

function Top({ title, sub, back, left, right, dark }: { title: React.ReactNode; sub?: string; back?: () => void; left?: React.ReactNode; right?: React.ReactNode; dark?: boolean }) {
  return (
    <div className="mk-nav">
      <div style={{ minWidth: 52, display: 'flex', justifyContent: 'flex-start' }}>
        {left ?? (back ? <button type="button" className="m14-back hit-44" aria-label="Back" onClick={back}><ChevronLeft size={26} strokeWidth={2.6} aria-hidden="true" /></button> : null)}
      </div>
      <div className="mk-nav-t">{title}{sub ? <small>{sub}</small> : null}</div>
      <div className="mk-nav-r">{right}</div>
    </div>
  );
}

function Fld({ label, icon, focus, children }: { label: string; icon?: React.ReactNode; focus?: boolean; children: React.ReactNode }) {
  return (
    <>
      <div className="mk-field-l">{label}</div>
      <div className={`mk-field${focus ? ' focus' : ''}`}>{icon}{children}</div>
    </>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <span className="mk-price"><span className="n">₦</span>{children}</span>;
}

function Keyboard() {
  const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  return (
    <div className="mk-kb" aria-hidden="true">
      {rows.map((r, i) => (
        <div key={r} className="mk-kb-row">
          {i === 2 ? <span className="mk-key fn"><ArrowUpDown size={16} /></span> : null}
          {r.split('').map((c) => <span key={c} className="mk-key">{c}</span>)}
          {i === 2 ? <span className="mk-key fn"><X size={16} /></span> : null}
        </div>
      ))}
      <div className="mk-kb-row">
        <span className="mk-key fn">123</span>
        <span className="mk-key space">space</span>
        <span className="mk-key go">return</span>
      </div>
    </div>
  );
}

function Skel({ rows = 5 }: { rows?: number }) {
  return (
    <div className="mk-under" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="mk-under-i"><span className="mk-under-av" /><span className="mk-under-b"><i /><i /></span></div>
      ))}
    </div>
  );
}

function QrArt() {
  const n = 21;
  const cells: { x: number; y: number }[] = [];
  const finder = (x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  const ring = (x: number, y: number, ox: number, oy: number) => {
    const dx = x - ox; const dy = y - oy;
    if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return false;
    const r = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
    return r === 3 || r <= 1;
  };
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) {
    if (finder(x, y)) { if (ring(x, y, 0, 0) || ring(x, y, n - 7, 0) || ring(x, y, 0, n - 7)) cells.push({ x, y }); continue; }
    if (x >= 8 && x <= 12 && y >= 8 && y <= 12) continue;
    if ((x * 71 + y * 149 + x * y * 17 + ((x + y) % 5) * 31) % 9 < 4) cells.push({ x, y });
  }
  return (
    <svg viewBox={`0 0 ${n} ${n}`} role="img" aria-label="Ticket QR code">
      {cells.map((c) => <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width="1" height="1" fill="#111" />)}
    </svg>
  );
}

function RouteMap({ pinB = 'Gombe Town · 14 km' }: { pinB?: string }) {
  return (
    <div className="mk-map">
      <svg className="mk-route" viewBox="0 0 320 130" preserveAspectRatio="none" aria-hidden="true">
        <path d="M54 104 C 110 96, 128 48, 170 52 S 244 40, 268 30" fill="none" stroke="#2b8ae2" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" />
        <circle cx="54" cy="104" r="7" fill="#18a75a" />
        <circle cx="270" cy="30" r="7" fill="#e0382e" />
      </svg>
      <span className="mk-map-pin a">GSU Main Gate</span>
      <span className="mk-map-pin b">{pinB}</span>
    </div>
  );
}

/* ============================== MARKET ============================== */

export function MarketHome({ api }: { api: Api }) {
  const items = [
    { g: 'g1', p: '185,000', t: 'iPhone XR 64GB', s: 'Hostel A · 1 h' },
    { g: 'g2', p: '6,500', t: 'Engineering Maths', s: 'Faculty · 2 h' },
    { g: 'g3', p: '12,000', t: 'Ankara set', s: 'Main gate · 3 h' },
    { g: 'g4', p: '4,000', t: 'Desk lamp', s: 'Hostel B · 4 h' },
  ];
  const cats = ['All', 'Phones', 'Books', 'Fashion'];
  const [cat, setCat] = useState('All');
  return (
    <div className="m14-page m14-tab">
      <div className="mk-top">
        <div className="mk-h1">Market</div>
        <div className="mk-top-r">
          <button type="button" className="mk-circle hit-44" aria-label="Saved items" onClick={() => api.go('market-saved')}><Heart size={17} aria-hidden="true" /></button>
          <button type="button" className="mk-circle hit-44" aria-label="My items" onClick={() => api.go('market-mine')}><Store size={17} aria-hidden="true" /></button>
          <button type="button" className="mk-circle acc hit-44" aria-label="Sell an item" onClick={() => api.go('market-sell')}><Plus size={19} aria-hidden="true" /></button>
        </div>
      </div>
      <button type="button" className="mk-searchbar hit-44" style={{ border: 0, width: 'calc(100% - 32px)', cursor: 'pointer' }} onClick={() => api.go('market-search')}>
        <Search aria-hidden="true" /><span>Search the market</span>
      </button>
      <div className="mk-chips">
        {cats.map((c) => (
          <button key={c} type="button" className={`mk-chip hit-44${cat === c ? ' on' : ''}`} onClick={() => { setCat(c); if (c !== 'All') api.go('market-category'); }}>
            {c === 'Phones' ? <Info size={13} aria-hidden="true" /> : null}{c}
          </button>
        ))}
      </div>
      <div className="mk-grid2">
        {items.map((it) => (
          <button key={it.t} type="button" className="mk-lcard hit-44" onClick={() => api.go('market-listing')}>
            <span className={`mk-img ${it.g}`} />
            <P>{it.p}</P><span className="mk-title">{it.t}</span><span className="mk-sub">{it.s}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function MarketSearch({ api }: { api: Api }) {
  const items = [
    { g: 'g1', p: '185,000', t: 'iPhone XR 64GB', s: 'Hostel A · 1 h' },
    { g: 'g2', p: '260,000', t: 'iPhone 11 128GB', s: 'Library · 2 h' },
    { g: 'g3', p: '12,000', t: 'Ankara set', s: 'Main gate · 3 h' },
    { g: 'g4', p: '4,000', t: 'Desk lamp', s: 'Hostel B · 4 h' },
  ];
  return (
    <div className="m14-page">
      <Top title="Search" back={api.back} right={<button type="button" className="mk-link hit-44" onClick={api.back}>Cancel</button>} />
      <div className="mk-searchbar focus" style={{ margin: '2px 16px 0' }}>
        <Search aria-hidden="true" />
        <input aria-label="Search the market" defaultValue="iphone" />
      </div>
      <div className="mk-chips" style={{ paddingTop: 8 }}>
        <span className="mk-chip"><SlidersHorizontal size={13} aria-hidden="true" />Filters</span>
        <span className="mk-chip on">Under ₦200k</span>
        <span className="mk-chip">Like new</span>
        <span className="mk-chip">Near</span>
      </div>
      <div style={{ fontSize: 11.5, color: 'var(--m14-l2)', padding: '8px 16px 0' }}>12 results for “iphone”</div>
      <div className="mk-grid2" style={{ paddingTop: 6 }}>
        {items.map((it) => (
          <button key={it.t} type="button" className="mk-lcard hit-44" onClick={() => api.go('market-listing')}>
            <span className={`mk-img ${it.g}`} style={{ height: 126 }} />
            <P>{it.p}</P><span className="mk-title">{it.t}</span><span className="mk-sub">{it.s}</span>
          </button>
        ))}
      </div>
      <Keyboard />
    </div>
  );
}

export function MarketCategory({ api }: { api: Api }) {
  const items = [
    { g: 'g1', p: '185,000', t: 'iPhone XR 64GB', s: 'Hostel A · 1 h' },
    { g: 'g2', p: '92,000', t: 'Tecno Camon 19', s: 'Hostel C · 2 h' },
    { g: 'g3', p: '120,000', t: 'Samsung A32', s: 'Main gate · 3 h' },
    { g: 'g4', p: '78,000', t: 'Infinix Hot 12', s: 'Faculty · 4 h' },
  ];
  const chips = ['All', 'iPhone', 'Samsung', 'Tecno'];
  const [c, setC] = useState('All');
  return (
    <div className="m14-page m14-tab">
      <Top title="Phones" back={api.back} right={<button type="button" className="mk-circle plain hit-44" aria-label="Sort" onClick={() => T(api, 'Sort: Newest · Price low · Price high · Near me')}><ArrowUpDown size={19} aria-hidden="true" /></button>} />
      <div className="mk-chips" style={{ paddingTop: 0 }}>
        <button type="button" className="mk-chip hit-44" onClick={() => T(api, 'Filters sheet opens')}><Filter size={13} aria-hidden="true" />Filters</button>
        {chips.map((x) => <button key={x} type="button" className={`mk-chip hit-44${c === x ? ' on' : ''}`} onClick={() => setC(x)}>{x}</button>)}
      </div>
      <div className="mk-grid2" style={{ paddingTop: 8 }}>
        {items.map((it) => (
          <button key={it.t} type="button" className="mk-lcard hit-44" onClick={() => api.go('market-listing')}>
            <span className={`mk-img ${it.g}`} style={{ height: 140 }} />
            <P>{it.p}</P><span className="mk-title">{it.t}</span><span className="mk-sub">{it.s}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function MarketNothing({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <Top title="Search" back={api.back} right={<button type="button" className="mk-link hit-44" onClick={api.back}>Cancel</button>} />
      <div className="mk-searchbar focus" style={{ margin: '2px 16px 0' }}>
        <Search aria-hidden="true" />
        <input aria-label="Search the market" defaultValue="ps5 console" />
      </div>
      <div className="mk-mid" style={{ paddingTop: 54 }}>
        <span className="mk-emptycircle" aria-hidden="true"><Search size={26} /></span>
        <div className="mk-mid-t">Nothing for “ps5 console”</div>
        <div className="mk-mid-s">Try a shorter word, or tell people you’re looking for one.</div>
        <div style={{ width: 220, marginTop: 16 }}>
          <Btn v="fill" size="md" onClick={() => { T(api, 'We’ll tell you when one is listed'); api.go('market-home'); }}>Notify me when one is listed</Btn>
        </div>
        <button type="button" className="mk-link hit-44" style={{ marginTop: 6 }} onClick={() => api.go('market-category')}>Clear filters</button>
      </div>
      <Keyboard />
    </div>
  );
}

export function MarketLoading({ api }: { api: Api }) {
  return (
    <div className="m14-page m14-tab">
      <Top title="Phones" back={api.back} />
      <div style={{ display: 'flex', gap: 8, padding: '4px 16px 0' }} aria-hidden="true">
        <span style={{ width: 86, height: 30, borderRadius: 999, background: 'var(--m14-fill)' }} />
        <span style={{ width: 110, height: 30, borderRadius: 999, background: 'var(--m14-fill)' }} />
      </div>
      <div className="mk-grid2" style={{ paddingTop: 12 }} aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <span className="mk-img" style={{ height: 144, background: 'var(--m14-fill)' }} />
            <span style={{ display: 'block', height: 10, width: '52%', borderRadius: 999, background: 'var(--m14-fill)', marginTop: 9 }} />
            <span style={{ display: 'block', height: 9, width: '72%', borderRadius: 999, background: 'var(--m14-fill)', marginTop: 6 }} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function MarketListing({ api }: { api: Api }) {
  return (
    <div className="m14-page" style={{ paddingTop: 0 }}>
      <div className="mk-hero g1" style={{ marginTop: 'calc(-1 * env(safe-area-inset-top, 0px))' }}>
        <button type="button" className="mk-circle ov ovl hit-44" aria-label="Back" onClick={api.back}><ChevronLeft size={20} aria-hidden="true" /></button>
        <button type="button" className="mk-circle ov hit-44" style={{ position: 'absolute', top: 12, right: 54, zIndex: 2 }} aria-label="Save" onClick={() => T(api, 'Saved')}><Heart size={17} aria-hidden="true" /></button>
        <button type="button" className="mk-circle ov hit-44" style={{ position: 'absolute', top: 12, right: 12, zIndex: 2 }} aria-label="More" onClick={() => api.go('market-report-item')}><MoreHorizontal size={17} aria-hidden="true" /></button>
      </div>
      <div className="mk-hero-sheet">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 27, fontWeight: 800, letterSpacing: '-.02em' }}><span style={{ fontSize: 18 }}>₦</span>185,000</div>
          <span className="mk-badge green">Like new</span>
        </div>
        <div style={{ fontSize: 20, fontWeight: 700, marginTop: 2 }}>iPhone XR 64GB</div>
        <button type="button" className="mk-seller hit-44" onClick={() => api.go('seller-page')}>
          <Avatar name="Sani Garba" size={38} />
          <span className="mk-seller-b">
            <span className="mk-seller-t">Sani Garba <CheckCircle2 aria-hidden="true" /></span>
            <span className="mk-seller-s">Economics · 24 sales</span>
          </span>
          <ChevronRight size={17} aria-hidden="true" style={{ color: 'var(--m14-l3)' }} />
        </button>
        <div className="mk-tip"><ShieldCheck aria-hidden="true" />Meet at the library entrance during the day.</div>
        <div style={{ marginTop: 'auto', padding: '18px 16px 26px' }}>
          <Btn v="fill" icon={MessageCircle} onClick={() => T(api, 'Chat opens with its own chapter')}>Message seller</Btn>
        </div>
      </div>
    </div>
  );
}

export function SellerPage({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <Top title="" back={api.back} right={<button type="button" className="mk-circle plain hit-44" aria-label="More" onClick={() => api.go('market-report-item')}><MoreHorizontal size={20} aria-hidden="true" /></button>} />
      <div className="mk-profile-mid">
        <Avatar name="Sani Garba" size={74} />
        <div className="mk-name">Sani Garba <CheckCircle2 aria-hidden="true" /></div>
        <div className="mk-hint">Economics · 300L · joined Oct 2023</div>
      </div>
      <div className="mk-stat3">
        <div><b>24</b><span>sales</span></div>
        <div><b>4.8 rating</b><span>rating</span></div>
        <div><b>1 h</b><span>replies</span></div>
      </div>
      <div className="mk-pill-row">
        <button type="button" className="mk-fullbtn hit-44" onClick={() => T(api, 'Chat opens with its own chapter')}><MessageCircle size={17} aria-hidden="true" />Message</button>
        <button type="button" className="mk-fullbtn gray hit-44" onClick={() => T(api, 'Profile opens with its own chapter')}>Profile</button>
      </div>
      <div className="mk-sect">FOR SALE · 3</div>
      <div className="mk-grid2">
        <button type="button" className="mk-lcard hit-44" onClick={() => api.go('market-listing')}>
          <span className="mk-img g1" style={{ height: 122 }} /><P>185,000</P><span className="mk-title">iPhone XR 64GB</span><span className="mk-sub">Hostel A · 1 h</span>
        </button>
        <button type="button" className="mk-lcard hit-44" onClick={() => api.go('market-listing')}>
          <span className="mk-img g4" style={{ height: 122 }} /><P>4,000</P><span className="mk-title">Desk lamp</span><span className="mk-sub">Hostel B · 2 h</span>
        </button>
      </div>
    </div>
  );
}

export function MarketReportItem({ api }: { api: Api }) {
  const reasons = [
    { t: 'Scam or fake item', c: '#e0382e', i: <ShieldAlert size={17} aria-hidden="true" /> },
    { t: 'Not allowed (weapons, drugs, exam papers)', c: '#f59e0b', i: <Flag size={17} aria-hidden="true" /> },
    { t: 'Wrong price or misleading', c: '#f59e0b', i: <Tag size={17} aria-hidden="true" /> },
    { t: 'Duplicate listing', c: '#1b74e4', i: <Copy size={17} aria-hidden="true" /> },
    { t: 'Something else', c: '#8e8e93', i: <Info size={17} aria-hidden="true" /> },
  ];
  return (
    <div className="mk-scene">
      <Skel rows={4} />
      <div className="mk-dim" aria-hidden="true" />
      <div className="mk-sheet" role="dialog" aria-modal="true" aria-label="Report this item">
        <div className="mk-grab" aria-hidden="true" />
        <div className="mk-sheet-h">
          Report this item
          <button type="button" className="mk-sheet-x hit-44" aria-label="Close" onClick={api.back}><X size={14} strokeWidth={2.6} aria-hidden="true" /></button>
        </div>
        {reasons.map((r) => (
          <button key={r.t} type="button" className="mk-row hit-44" style={{ paddingLeft: 20, paddingRight: 20 }} onClick={() => T(api, 'Report details opens with its own chapter')}>
            <span className="mk-mico" style={{ background: r.c }} aria-hidden="true">{r.i}</span>
            <span className="mk-row-b"><span className="mk-row-t" style={{ fontSize: 13.5 }}>{r.t}</span></span>
            <ChevronRight size={17} aria-hidden="true" style={{ color: 'var(--m14-l3)', flex: '0 0 auto' }} />
          </button>
        ))}
      </div>
    </div>
  );
}

export function MarketSaved({ api }: { api: Api }) {
  return (
    <div className="m14-page m14-tab">
      <Top title="Saved items" back={api.back} />
      <div className="mk-grid2" style={{ paddingTop: 4 }}>
        <button type="button" className="mk-lcard hit-44" onClick={() => api.go('market-listing')}>
          <span className="mk-img g1" style={{ height: 122 }}>
            <span className="mk-heart" aria-hidden="true"><Heart size={14} /></span>
            <span className="mk-tag mk-badge green">↓ ₦5,000</span>
          </span>
          <P>185,000</P><span className="mk-title">iPhone XR 64GB</span><span className="mk-sub">Hostel A</span>
        </button>
        <button type="button" className="mk-lcard hit-44" onClick={() => api.go('market-listing')}>
          <span className="mk-img g3" style={{ height: 122 }}>
            <span className="mk-heart" aria-hidden="true"><Heart size={14} /></span>
            <span className="mk-tag mk-badge pale">Sold</span>
          </span>
          <P>12,000</P><span className="mk-title">Ankara set</span><span className="mk-sub">Main gate</span>
        </button>
        <button type="button" className="mk-lcard hit-44" onClick={() => api.go('market-listing')}>
          <span className="mk-img g2" style={{ height: 122 }}><span className="mk-heart" aria-hidden="true"><Heart size={14} /></span></span>
          <P>6,500</P><span className="mk-title">Engineering Maths</span><span className="mk-sub">Faculty</span>
        </button>
      </div>
    </div>
  );
}

export function MarketSell({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <Top title="Sell an item" left={<button type="button" className="mk-link plain hit-44" onClick={api.back}>Cancel</button>} right={<button type="button" className="mk-link-btn hit-44" onClick={() => api.go('market-waiting')}>Publish</button>} />
      <div className="mk-photorow">
        <button type="button" className="mk-addphoto hit-44" onClick={() => T(api, 'Camera opens')}><Camera size={18} aria-hidden="true" />Add</button>
        <span className="mk-photo mk-thumb g1" aria-hidden="true" />
        <span className="mk-photo mk-thumb g2" aria-hidden="true" />
      </div>
      <div className="mk-field-l">Title</div>
      <div className="mk-field">iPhone XR 64GB</div>
      <div className="mk-field-l">Price</div>
      <div className="mk-field"><span style={{ color: 'var(--m14-l2)' }}>₦</span><span className="mk-field-v">185,000</span></div>
      <div className="mk-field-l">Category</div>
      <div className="mk-field"><span className="mk-field-v">Phones</span><ChevronUpDown /></div>
      <div className="mk-field-l">Meetup spot</div>
      <div className="mk-field"><MapPin aria-hidden="true" /><span className="mk-field-v">Library entrance</span></div>
    </div>
  );
}
function ChevronUpDown() {
  return <span style={{ display: 'inline-flex', flexDirection: 'column', lineHeight: 0, color: 'var(--m14-l3)' }} aria-hidden="true"><ChevronRight size={11} style={{ transform: 'rotate(-90deg)' }} /><ChevronRight size={11} style={{ transform: 'rotate(90deg)', marginTop: -4 }} /></span>;
}

export function MarketWaiting({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <div className="mk-done">
        <span className="mk-done-ico" style={{ background: '#f59e0b' }} aria-hidden="true"><Clock size={38} /></span>
        <div className="mk-done-t">We’re checking your listing</div>
        <div className="mk-done-s">This takes about 15 minutes. We’ll notify you.</div>
      </div>
      <div className="mk-timeline mk-steps">
        <div className="mk-tl done"><span className="mk-tl-i"><Check size={11} strokeWidth={3} aria-hidden="true" /></span><div><div className="mk-tl-t">Sent</div><div className="mk-tl-s">Just now</div></div></div>
        <div className="mk-tl now"><span className="mk-tl-i" /><div><div className="mk-tl-t">Under review</div><div className="mk-tl-s">Checks for prohibited items and photos</div></div></div>
        <div className="mk-tl"><span className="mk-tl-i" /><div><div className="mk-tl-t" style={{ color: 'var(--m14-l2)' }}>Live on the Market</div></div></div>
      </div>
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <Btn v="fill" onClick={() => api.go('market-mine')}>See my items</Btn>
        <Btn v="plain" onClick={() => api.go('market-live')}>Skip ahead (preview of approval)</Btn>
      </div>
    </div>
  );
}

export function MarketLive({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <div className="mk-done" style={{ paddingTop: 54 }}>
        <span className="mk-done-ico" style={{ background: '#18a75a' }} aria-hidden="true"><Rocket size={38} /></span>
        <div className="mk-done-t">It’s live!</div>
        <div className="mk-done-s">Students can find “iPhone XR 64GB” now.</div>
      </div>
      <button type="button" className="mk-itemrow hit-44" style={{ marginTop: 22 }} onClick={() => api.go('market-listing')}>
        <span className="mk-thumb g1" aria-hidden="true" />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>iPhone XR 64GB</span>
          <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginTop: 1 }}>₦185,000</span>
          <span className="mk-tinybadge green">Live</span>
        </span>
        <ChevronRight size={17} aria-hidden="true" style={{ color: 'var(--m14-l3)' }} />
      </button>
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <button type="button" className="mk-fullbtn gray hit-44" onClick={() => T(api, 'Share sheet opens')}><Share size={17} aria-hidden="true" />Share listing</button>
        <button type="button" className="mk-fullbtn gray hit-44" onClick={() => api.go('market-boost')}><Rocket size={17} aria-hidden="true" />Boost it</button>
        <button type="button" className="mk-fullbtn plain hit-44" onClick={() => api.go('market-mine')}>Done</button>
      </div>
    </div>
  );
}

export function MarketRefused({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <Top title="Listing not approved" back={api.back} />
      <button type="button" className="mk-itemrow hit-44" onClick={() => api.go('market-edit')}>
        <span className="mk-thumb g1" aria-hidden="true" />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 13.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Photo of a stranger’s phone</span>
          <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginTop: 1 }}>₦185,000</span>
          <span className="mk-tinybadge red">Refused</span>
        </span>
        <ChevronRight size={17} aria-hidden="true" style={{ color: 'var(--m14-l3)' }} />
      </button>
      <div className="mk-listcard" style={{ padding: '12px 14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: '#e0382e' }}><ShieldAlert size={16} aria-hidden="true" />Why it was refused</div>
        <div style={{ fontSize: 12.5, lineHeight: 1.5, color: 'var(--m14-ink)', marginTop: 8 }}>• The photos show someone else’s watermark.</div>
        <div style={{ fontSize: 12.5, lineHeight: 1.5, color: 'var(--m14-ink)' }}>• The price looks like a typo (₦1,850,000 in text).</div>
      </div>
      <div style={{ fontSize: 11.5, lineHeight: 1.4, color: 'var(--m14-l2)', padding: '12px 20px 0' }}>Take your own photos, check the price, then send it again.</div>
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <Btn v="fill" onClick={() => api.go('market-edit')}>Fix and send again</Btn>
        <Btn v="plain" onClick={() => T(api, 'Appeal opens in Settings › Safety')}>I disagree</Btn>
      </div>
    </div>
  );
}

export function MarketMine({ api }: { api: Api }) {
  const [tab, setTab] = useState('Live');
  const tabs = ['Live · 2', 'Waiting · 1', 'Sold · 4', 'Drafts'];
  return (
    <div className="m14-page m14-tab">
      <Top title="My items" back={api.back} right={<button type="button" className="mk-circle plain hit-44" aria-label="Create listing" onClick={() => api.go('market-sell')}><Plus size={22} aria-hidden="true" /></button>} />
      <div className="mk-pad16" style={{ paddingTop: 2 }}>
        <div className="mk-seg">
          {tabs.map((t) => <button key={t} type="button" className={`mk-seg-i hit-44${tab === t ? ' on' : ''}`} onClick={() => setTab(t)}>{t}</button>)}
        </div>
      </div>
      <div style={{ marginTop: 8 }}>
        <button type="button" className="mk-itemrow hit-44" onClick={() => api.go('market-edit')}>
          <span className="mk-thumb g1" aria-hidden="true" />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>iPhone XR 64GB</span>
            <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginTop: 1 }}>₦185,000</span>
            <span className="mk-chipsline"><span className="mk-tinybadge green">Live · 48 views · 6 saves</span></span>
          </span>
          <ChevronRight size={17} aria-hidden="true" style={{ color: 'var(--m14-l3)' }} />
        </button>
        <button type="button" className="mk-itemrow hit-44" onClick={() => api.go('market-edit')}>
          <span className="mk-thumb g3" aria-hidden="true" />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>Ankara set</span>
            <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginTop: 1 }}>₦12,000</span>
            <span className="mk-chipsline"><span className="mk-tinybadge green">Live · 21 views</span></span>
          </span>
          <ChevronRight size={17} aria-hidden="true" style={{ color: 'var(--m14-l3)' }} />
        </button>
        <button type="button" className="mk-itemrow hit-44" onClick={() => api.go('market-edit')}>
          <span className="mk-thumb g4" aria-hidden="true" />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>Desk lamp</span>
            <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginTop: 1 }}>₦4,000</span>
            <span className="mk-chipsline"><span className="mk-tinybadge amber">Under review</span></span>
          </span>
          <ChevronRight size={17} aria-hidden="true" style={{ color: 'var(--m14-l3)' }} />
        </button>
      </div>
      <div style={{ fontSize: 10.5, lineHeight: 1.4, color: 'var(--m14-l2)', padding: '14px 18px 0' }}>Listings expire after 30 days. We remind you 3 days before.</div>
    </div>
  );
}

export function MarketEdit({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <Top title="Edit item" back={api.back} right={<button type="button" className="mk-link hit-44" onClick={() => { T(api, 'Changes saved'); api.go('market-mine'); }}>Save</button>} />
      <div className="mk-photorow">
        <span className="mk-photo mk-thumb g1" aria-hidden="true" />
        <span className="mk-photo mk-thumb g2" aria-hidden="true" />
        <button type="button" className="mk-addphoto hit-44" onClick={() => T(api, 'Camera opens')}><Camera size={18} aria-hidden="true" /></button>
      </div>
      <div className="mk-field-l">Title</div>
      <div className="mk-field">iPhone XR 64GB</div>
      <div className="mk-field-l">Price</div>
      <div className="mk-field"><span style={{ color: 'var(--m14-l2)' }}>₦</span><span className="mk-field-v">185,000</span></div>
      <div className="mk-listcard">
        <button type="button" className="mk-row hit-44" onClick={() => api.go('market-sold-sheet')}>
          <span className="mk-mico" style={{ background: '#18a75a' }} aria-hidden="true"><CheckCircle2 size={16} /></span>
          <span className="mk-row-b"><span className="mk-row-t">Mark as sold</span></span>
          <ChevronRight size={17} aria-hidden="true" style={{ color: 'var(--m14-l3)' }} />
        </button>
        <button type="button" className="mk-row hit-44" onClick={() => api.go('market-boost')}>
          <span className="mk-mico" style={{ background: '#f59e0b' }} aria-hidden="true"><Rocket size={16} /></span>
          <span className="mk-row-b"><span className="mk-row-t">Boost</span></span>
          <ChevronRight size={17} aria-hidden="true" style={{ color: 'var(--m14-l3)' }} />
        </button>
        <button type="button" className="mk-row hit-44" onClick={() => api.go('market-remove-confirm')}>
          <span className="mk-mico" style={{ background: '#e0382e' }} aria-hidden="true"><Trash2 size={16} /></span>
          <span className="mk-row-b"><span className="mk-row-t" style={{ color: '#e0382e' }}>Remove listing</span></span>
        </button>
      </div>
    </div>
  );
}

export function MarketSoldSheet({ api }: { api: Api }) {
  const [pick, setPick] = useState('sani');
  return (
    <div className="mk-scene">
      <Skel rows={4} />
      <div className="mk-dim" aria-hidden="true" />
      <div className="mk-sheet" role="dialog" aria-modal="true" aria-label="Mark as sold">
        <div className="mk-grab" aria-hidden="true" />
        <div className="mk-sheet-h">
          Mark as sold
          <button type="button" className="mk-sheet-x hit-44" aria-label="Close" onClick={api.back}><X size={14} strokeWidth={2.6} aria-hidden="true" /></button>
        </div>
        <div className="mk-sheet-sub">Who bought it? We’ll ask them to rate you.</div>
        {[
          { k: 'sani', n: 'Sani Garba', s: 'Messaged you today' },
          { k: 'zainab', n: 'Zainab Aliyu', s: 'Messaged you today' },
        ].map((o) => (
          <button key={o.k} type="button" className={`mk-opt hit-44${pick === o.k ? ' on' : ''}`} onClick={() => setPick(o.k)}>
            <Avatar name={o.n} size={34} />
            <span className="mk-opt-b"><span className="mk-opt-t">{o.n}</span><span className="mk-opt-s">{o.s}</span></span>
            <span className={`mk-check${pick === o.k ? ' on' : ''}`} aria-hidden="true">{pick === o.k ? <Check size={12} strokeWidth={3} /> : null}</span>
          </button>
        ))}
        <button type="button" className={`mk-opt hit-44${pick === 'outside' ? ' on' : ''}`} onClick={() => setPick('outside')}>
          <span className="mk-opt-b"><span className="mk-opt-t">Sold outside the app</span></span>
          <span className={`mk-check${pick === 'outside' ? ' on' : ''}`} aria-hidden="true">{pick === 'outside' ? <Check size={12} strokeWidth={3} /> : null}</span>
        </button>
        <div style={{ padding: '16px 20px 0' }}>
          <Btn v="fill" onClick={() => { T(api, 'Marked as sold'); api.go('market-mine'); }}>Confirm sale</Btn>
        </div>
      </div>
    </div>
  );
}

export function MarketRemoveConfirm({ api }: { api: Api }) {
  return (
    <div className="mk-scene">
      <Skel rows={5} />
      <div className="mk-dim" aria-hidden="true" />
      <div className="mk-alert" role="dialog" aria-modal="true" aria-label="Remove this listing?">
        <div className="mk-alert-t">Remove this listing?</div>
        <div className="mk-alert-m">People who saved it will be told it’s gone. This can’t be undone.</div>
        <div className="mk-alert-a">
          <button type="button" className="mk-alert-b hit-44" onClick={() => api.go('market-edit')}>Keep</button>
          <button type="button" className="mk-alert-b danger hit-44" onClick={() => { T(api, 'Listing removed'); api.go('market-mine'); }}>Remove</button>
        </div>
      </div>
    </div>
  );
}

export function MarketBoost({ api }: { api: Api }) {
  const opts = [
    { d: '1 day', s: 'About 2× more views', p: '300' },
    { d: '3 days', s: 'About 4× more views', p: '700' },
    { d: '7 days', s: 'About 6× more views', p: '1,200' },
  ];
  const [pick, setPick] = useState('3 days');
  return (
    <div className="m14-page">
      <Top title="Boost" back={api.back} />
      <button type="button" className="mk-itemrow hit-44" style={{ marginTop: 4 }} onClick={() => api.go('market-listing')}>
        <span className="mk-thumb g1" aria-hidden="true" />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>iPhone XR 64GB</span>
          <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginTop: 1 }}>₦185,000</span>
          <span className="mk-tinybadge green">Live</span>
        </span>
        <ChevronRight size={17} aria-hidden="true" style={{ color: 'var(--m14-l3)' }} />
      </button>
      {opts.map((o) => (
        <button key={o.d} type="button" className={`mk-opt hit-44${pick === o.d ? ' on' : ''}`} onClick={() => setPick(o.d)}>
          <span className="mk-mico" style={{ background: '#f59e0b' }} aria-hidden="true"><Rocket size={16} /></span>
          <span className="mk-opt-b"><span className="mk-opt-t">{o.d}</span><span className="mk-opt-s">{o.s}</span></span>
          <span className="mk-opt-r">₦{o.p}</span>
        </button>
      ))}
      <div className="mk-note fill"><Info aria-hidden="true" />Boost pins your listing to the top of its category. It never hides other sellers’ items.</div>
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <Btn v="fill" onClick={() => { T(api, `Boost for ${pick} started (drawn, not charged)`); }}>Pay ₦{opts.find((o) => o.d === pick)?.p}</Btn>
        <div className="mk-foot-note" style={{ padding: 0 }}>Money movement is drawn only. No card is charged.</div>
      </div>
    </div>
  );
}

export function MarketCant18({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <div className="mk-role-mid" style={{ paddingTop: 130 }}>
        <span className="mk-role-ico" style={{ background: '#1b74e4' }} aria-hidden="true"><ShieldCheck size={28} /></span>
        <div className="mk-role-t">Selling opens at 18</div>
        <div className="mk-role-s">To keep younger students safe, only accounts aged 18 and over can sell. You can still browse and save.</div>
      </div>
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <Btn v="fill" onClick={() => api.go('market-home')}>Okay</Btn>
        <Btn v="plain" onClick={() => T(api, 'Why this rule? opens the guidelines')}>Why this rule?</Btn>
      </div>
    </div>
  );
}

export function MarketCantUnverified({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <div className="mk-role-mid" style={{ paddingTop: 130 }}>
        <span className="mk-role-ico" style={{ background: '#f59e0b' }} aria-hidden="true"><CheckCircle2 size={28} /></span>
        <div className="mk-role-t">Get Verified to sell</div>
        <div className="mk-role-s">Buyers trust sellers with a Verified badge. It takes about a day and needs your student ID.</div>
      </div>
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <Btn v="fill" onClick={() => T(api, 'Verification request opens with its own chapter')}>Get Verified</Btn>
        <Btn v="plain" onClick={() => api.go('market-home')}>Not now</Btn>
      </div>
    </div>
  );
}

/* ============================== RIDES ============================== */

export function RidesHome({ api }: { api: Api }) {
  const [seg, setSeg] = useState('Find');
  const trips = [
    { n: 'Chidi O.', g: 'g1', s: 'Taxi · 2 of 4 seats', p: '800', from: 'GSU Main Gate', to: 'Gombe Town · Jeddah Plaza', t: 'Sat · 9:00 AM', a: 'a1' },
    { n: 'Sani G.', g: 'g2', s: 'Keke · 1 of 3 seats', p: '600', from: 'GSU Main Gate', to: 'Bus Park (Gombe Motor Park)', t: 'Today · 4:30 PM', a: 'a2' },
    { n: 'Hauwa Y.', g: 'g3', s: 'Car · 3 of 4 seats', p: '2,500', from: 'GSU Main Gate', to: 'Gombe Airport', t: 'Fri · 6:00 AM', a: 'a3' },
  ];
  const dest = ['Anywhere', 'Gombe Town', 'Motor park', 'Airport'];
  const [d, setD] = useState('Anywhere');
  return (
    <div className="m14-page m14-tab">
      <div className="mk-top">
        <div className="mk-h1">Ride share</div>
        <button type="button" className="mk-circle acc hit-44" aria-label="Offer a trip" onClick={() => api.go('rides-offer')}><Plus size={19} aria-hidden="true" /></button>
      </div>
      <div className="mk-pad16" style={{ paddingTop: 2 }}>
        <div className="mk-seg">
          {['Find', 'My trips', 'Requests'].map((s) => <button key={s} type="button" className={`mk-seg-i hit-44${seg === s ? ' on' : ''}`} onClick={() => { setSeg(s); if (s === 'Requests') api.go('rides-inbox'); }}>{s}</button>)}
        </div>
      </div>
      <button type="button" className="mk-searchbar hit-44" style={{ marginTop: 10, border: 0, width: 'calc(100% - 32px)', cursor: 'pointer' }} onClick={() => api.go('rides-where')}>
        <Search aria-hidden="true" /><span>Where to?</span>
      </button>
      <div className="mk-note green" style={{ marginTop: 10 }}><Users aria-hidden="true" />Going out of GSU? Travel with other students and split the cost. Trips start at a campus gate.</div>
      <div className="mk-chips" style={{ paddingTop: 8 }}>
        {dest.map((x) => <button key={x} type="button" className={`mk-chip hit-44${d === x ? ' on' : ''}`} onClick={() => setD(x)}>{x}</button>)}
      </div>
      {trips.map((t) => (
        <button key={t.n} type="button" className="mk-trip hit-44" onClick={() => api.go('rides-request')}>
          <Avatar name={t.n} size={36} />
          <span className="mk-trip-b">
            <span className="mk-trip-h">{t.n} <CheckCircle2 aria-hidden="true" /></span>
            <span className="mk-trip-s">{t.s}</span>
            <span className="mk-trip-route"><span className="mk-dot green" />{t.from} → <span className="mk-dot orange" />{t.to}</span>
          </span>
          <span className="mk-trip-r">
            <span className="mk-trip-price"><span className="n">₦</span>{t.p}</span>
            <span className="mk-trip-per">per person</span>
            <span className="mk-trip-time">{t.t}</span>
          </span>
        </button>
      ))}
      <button type="button" className="mk-link hit-44" style={{ margin: '12px 16px 0', alignSelf: 'flex-start', fontSize: 11.5 }} onClick={() => api.go('rides-empty')}>
        <BellPlus size={14} aria-hidden="true" style={{ marginRight: 4 }} />Notify me when someone goes to Kano
      </button>
    </div>
  );
}

export function RidesWhere({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <Top title="Where are you going?" back={api.back} right={<button type="button" className="mk-link hit-44" onClick={api.back}>Cancel</button>} />
      <div className="mk-field" style={{ margin: '4px 16px 0', flexDirection: 'column', alignItems: 'stretch', padding: '8px 12px', gap: 0 }}>
        <small style={{ fontSize: 10, color: 'var(--m14-l2)' }}>From</small>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
          <span style={{ width: 6, height: 6, borderRadius: 999, background: '#18a75a' }} />
          <b style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>GSU Main Gate</b>
          <Lock size={14} aria-hidden="true" style={{ color: 'var(--m14-l3)' }} />
        </div>
      </div>
      <div className="mk-field focus" style={{ margin: '10px 16px 0', flexDirection: 'column', alignItems: 'stretch', padding: '8px 12px', gap: 0 }}>
        <small style={{ fontSize: 10, color: 'var(--m14-l2)' }}>To</small>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
          <span style={{ width: 6, height: 6, borderRadius: 999, background: '#e0382e' }} />
          <b style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>Gombe T<span className="mk-caret" aria-hidden="true" /></b>
        </div>
      </div>
      {[
        { n: 'Gombe Town', s: '12 km · 5 trips this week' },
        { n: 'Gombe Motor Park', s: '10 km · 3 trips' },
        { n: 'Gombe Airport', s: '18 km · 1 trip' },
      ].map((p) => (
        <button key={p.n} type="button" className="mk-row hit-44" style={{ marginTop: 6, paddingLeft: 16, paddingRight: 16, borderTop: 0 }} onClick={() => api.go('rides-request')}>
          <span className="mk-mico round" style={{ background: 'var(--m14-fill)', color: 'var(--m14-l2)' }} aria-hidden="true"><MapPin size={16} /></span>
          <span className="mk-row-b"><span className="mk-row-t">{p.n}</span><span className="mk-row-s">{p.s}</span></span>
        </button>
      ))}
      <button type="button" className="mk-link hit-44" style={{ margin: '12px 16px 0', alignSelf: 'flex-start', fontSize: 12.5 }} onClick={() => api.go('rides-nobody')}>Try “Kano” (no trips yet)</button>
      <Keyboard />
    </div>
  );
}

export function RidesNobody({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <Top title="Kano" back={api.back} />
      <div className="mk-role-mid" style={{ paddingTop: 56 }}>
        <span className="mk-role-ico" style={{ background: '#18a75a' }} aria-hidden="true"><SlidersHorizontal size={28} /></span>
        <div className="mk-role-t">Nobody’s going to Kano yet</div>
        <div className="mk-role-s">Be the first. Post your trip and others heading the same way can join and split the ride.</div>
        <div style={{ width: 190, marginTop: 18 }}><Btn v="fill" size="md" onClick={() => api.go('rides-offer')}>Post my trip</Btn></div>
        <button type="button" className="mk-link hit-44" style={{ marginTop: 4 }} onClick={() => T(api, 'We’ll tell you when a trip to Kano is posted')}>Notify me instead</button>
      </div>
    </div>
  );
}

export function RidesAccepted({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <div className="mk-done" style={{ paddingTop: 70 }}>
        <span className="mk-done-ico" style={{ background: '#18a75a' }} aria-hidden="true"><Check size={40} strokeWidth={2.6} /></span>
        <div className="mk-done-t">You’re in</div>
        <div className="mk-done-s">Chidi accepted your request to Gombe Town.</div>
      </div>
      <div className="mk-listcard" style={{ marginTop: 22 }}>
        <div className="mk-row plain">
          <span className="mk-mico round" style={{ background: '#1b74e4' }} aria-hidden="true"><Clock size={16} /></span>
          <span className="mk-row-b"><span className="mk-row-t">Sat 9:00 AM</span><span className="mk-row-s">GSU Main Gate · <span style={{ color: '#18a75a', fontWeight: 600 }}>see on map</span></span></span>
        </div>
        <div className="mk-row plain">
          <span className="mk-mico round" style={{ background: '#18a75a' }} aria-hidden="true"><SlidersHorizontal size={16} /></span>
          <span className="mk-row-b"><span className="mk-row-t">₦800 each</span><span className="mk-row-s">Taxi · 4 people · pay your share on arrival</span></span>
        </div>
      </div>
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <Btn v="fill" icon={MessageSquare} onClick={() => api.go('rides-chat')}>Open trip chat</Btn>
        <Btn v="plain" onClick={() => api.go('rides-leave')}>Leave trip</Btn>
      </div>
    </div>
  );
}

export function RidesArrived({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <div className="mk-done" style={{ paddingTop: 84 }}>
        <span className="mk-done-ico" style={{ background: '#1b74e4' }} aria-hidden="true"><MapPin size={36} /></span>
        <div className="mk-done-t">You’ve arrived</div>
        <div className="mk-done-s">Gombe Town · 9:42 AM. Live location sharing has stopped.</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
          <Avatar name="Chidi Okafor" size={36} /><Avatar name="Amina Bello" size={36} /><Avatar name="Zainab Aliyu" size={36} />
        </div>
      </div>
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <Btn v="fill" onClick={() => api.go('rides-pay')}>Pay my share · ₦800</Btn>
        <Btn v="plain" onClick={() => T(api, 'Report a problem opens with its own chapter')}>Report a problem</Btn>
      </div>
    </div>
  );
}

export function RidesPay({ api }: { api: Api }) {
  const [m, setM] = useState('bank');
  return (
    <div className="m14-page">
      <Top title="Pay your share" back={api.back} />
      <div style={{ margin: '4px 16px 0', borderRadius: 18, background: 'var(--m14-fill)', padding: '14px 12px 12px', textAlign: 'center' }}>
        <div style={{ fontSize: 11.5, color: 'var(--m14-l2)' }}>You owe Chidi</div>
        <div style={{ fontSize: 38, fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.15, marginTop: 2 }}><span style={{ fontSize: 24 }}>₦</span>800</div>
      </div>
      <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.05em', color: 'var(--m14-l2)', padding: '16px 18px 0' }}>HOW WILL YOU PAY?</div>
      <button type="button" className={`mk-opt2 hit-44${m === 'bank' ? ' on' : ''}`} onClick={() => setM('bank')}>
        <span className="mk-mico round" style={{ background: 'rgba(24,167,90,.15)', color: '#18a75a' }} aria-hidden="true"><Landmark size={16} /></span>
        <span className="mk-opt2-b"><span className="mk-opt2-t">Bank transfer</span><span className="mk-opt2-s">Chidi O. · Opay 810 555 0142</span></span>
        <span className={`mk-check${m === 'bank' ? ' on' : ''}`} aria-hidden="true">{m === 'bank' ? <Check size={12} strokeWidth={3} /> : null}</span>
      </button>
      <button type="button" className={`mk-opt2 hit-44${m === 'cash' ? ' on' : ''}`} onClick={() => setM('cash')}>
        <span className="mk-mico round" style={{ background: '#8e8e93' }} aria-hidden="true"><Banknote size={16} /></span>
        <span className="mk-opt2-b"><span className="mk-opt2-t">Cash</span><span className="mk-opt2-s">Hand it over on arrival</span></span>
        <span className={`mk-check${m === 'cash' ? ' on' : ''}`} aria-hidden="true">{m === 'cash' ? <Check size={12} strokeWidth={3} /> : null}</span>
      </button>
      <div className="mk-note fill" style={{ marginTop: 14 }}><Info aria-hidden="true" />GSU Connect doesn’t hold or take any of the fare. Only pay people you travelled with.</div>
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <Btn v="fill" onClick={() => { T(api, m === 'cash' ? 'Marked as paying cash on arrival' : 'Marked as paid. Chidi will confirm.'); api.go('rides-rate'); }}>I’ve paid</Btn>
        <button type="button" className="mk-link hit-44" style={{ alignSelf: 'center' }} onClick={() => T(api, 'Account number copied')}>Copy account number</button>
      </div>
    </div>
  );
}

export function RidesOffer({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <Top title="Offer a trip" back={api.back} />
      <div className="mk-field-l">From</div>
      <div className="mk-field"><MapPin aria-hidden="true" /><span className="mk-field-v">GSU Main Gate</span><ChevronUpDown /></div>
      <div className="mk-field-l">To</div>
      <div className="mk-field"><span style={{ color: 'var(--m14-l2)' }}>→</span><span className="mk-field-v">Gombe Town · Jeddah Plaza</span></div>
      <div className="mk-field-l">When</div>
      <div className="mk-field"><CalendarDays aria-hidden="true" /><span className="mk-field-v">Sat 20 Dec · 9:00 AM</span></div>
      <div className="mk-field-l">Seats for others</div>
      <div className="mk-field"><Users aria-hidden="true" /><span className="mk-field-v">3</span></div>
      <div className="mk-field-l">Total cost to split</div>
      <div className="mk-field"><span style={{ color: 'var(--m14-l2)' }}>₦</span><span className="mk-field-v">3,200</span></div>
      <div style={{ fontSize: 10.5, color: 'var(--m14-l2)', padding: '6px 18px 0' }}>Each person pays ₦800 if 4 travel.</div>
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <Btn v="fill" onClick={() => api.go('rides-published')}>Publish trip</Btn>
      </div>
    </div>
  );
}

export function RidesPublished({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <div className="mk-done" style={{ paddingTop: 84 }}>
        <span className="mk-done-ico" style={{ background: '#18a75a' }} aria-hidden="true"><Check size={40} strokeWidth={2.6} /></span>
        <div className="mk-done-t">Your trip is live</div>
        <div className="mk-done-s">We’ll notify you when someone asks to join.</div>
      </div>
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <Btn v="fill" onClick={() => api.go('rides-inbox')}>View join requests</Btn>
        <button type="button" className="mk-fullbtn plain hit-44" onClick={() => T(api, 'Share sheet opens')}>Share to my class group</button>
      </div>
    </div>
  );
}

export function RidesInbox({ api }: { api: Api }) {
  const reqs = [
    { n: 'Amina Bello', s: 'Verified · 3 trips · 5.0 rating', m: '“Can I bring a small bag?”' },
    { n: 'Zainab Aliyu', s: 'Verified · first trip', m: '“Going to the same hospital.”' },
  ];
  return (
    <div className="m14-page m14-tab">
      <Top title="Requests · 2" back={api.back} />
      {reqs.map((r) => (
        <div key={r.n} className="mk-request-card">
          <div className="mk-req-top">
            <Avatar name={r.n} size={36} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="mk-trip-h">{r.n} <CheckCircle2 aria-hidden="true" /></div>
              <div className="mk-trip-s">{r.s}</div>
            </div>
          </div>
          <div className="mk-bubble">{r.m}</div>
          <div className="mk-req-acts">
            <button type="button" className="mk-req-btn hit-44" onClick={() => T(api, `${r.n} declined`)}>Decline</button>
            <button type="button" className="mk-req-btn acc hit-44" onClick={() => { T(api, `${r.n} accepted`); api.go('rides-chat'); }}>Accept</button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function RidesRequest({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <Top title="Trip to Gombe Town" back={api.back} right={<button type="button" className="mk-circle plain hit-44" aria-label="Report" onClick={() => T(api, 'Report a problem opens with its own chapter')}><Flag size={17} aria-hidden="true" /></button>} />
      <RouteMap />
      <button type="button" className="mk-row hit-44" style={{ margin: '8px 16px 0', padding: '6px 0', borderTop: 0 }} onClick={() => T(api, 'Profile opens with its own chapter')}>
        <Avatar name="Chidi Okafor" size={36} />
        <span className="mk-row-b"><span className="mk-row-t">Chidi Okafor <CheckCircle2 size={14} aria-hidden="true" style={{ color: '#25c26e', verticalAlign: '-2px' }} /></span><span className="mk-row-s">Organiser · 12 trips · 4.9 rating</span></span>
        <ChevronRight size={17} aria-hidden="true" style={{ color: 'var(--m14-l3)' }} />
      </button>
      <div className="mk-listcard">
        <div className="mk-row plain">
          <span className="mk-mico round" style={{ background: '#1b74e4' }} aria-hidden="true"><Clock size={16} /></span>
          <span className="mk-row-b"><span className="mk-row-t">Saturday, 9:00 AM</span><span className="mk-row-s">Leaves on time. Wait max 10 min.</span></span>
        </div>
        <button type="button" className="mk-row hit-44" onClick={() => T(api, 'Campus map opens')}>
          <span className="mk-mico round" style={{ background: '#18a75a' }} aria-hidden="true"><MapPin size={16} /></span>
          <span className="mk-row-b"><span className="mk-row-t">Meet at GSU Main Gate</span><span className="mk-row-s">Beside the security post</span></span>
          <ChevronRight size={17} aria-hidden="true" style={{ color: 'var(--m14-l3)' }} />
        </button>
        <div className="mk-row plain">
          <span className="mk-mico round" style={{ background: '#f59e0b' }} aria-hidden="true"><Users size={16} /></span>
          <span className="mk-row-b"><span className="mk-row-t">Taxi · 4 seats</span><span className="mk-row-s">2 booked · 2 left</span></span>
        </div>
        <button type="button" className="mk-row hit-44" onClick={() => api.go('rides-split')}>
          <span className="mk-mico round" style={{ background: '#7c5cff' }} aria-hidden="true"><SlidersHorizontal size={16} /></span>
          <span className="mk-row-b"><span className="mk-row-t">Fare ≈ ₦800 each</span><span className="mk-row-s">₦3,200 ÷ 4 people · pay the driver directly</span></span>
          <ChevronRight size={17} aria-hidden="true" style={{ color: 'var(--m14-l3)' }} />
        </button>
      </div>
      <div style={{ fontSize: 10.5, lineHeight: 1.4, color: 'var(--m14-l2)', padding: '10px 18px 0' }}>GSU Connect doesn’t handle payments. Agree the price in the trip chat and pay the driver directly.</div>
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <Btn v="fill" onClick={() => api.go('rides-requested')}>Request to join</Btn>
      </div>
    </div>
  );
}

export function RidesRequested({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <div className="mk-done" style={{ paddingTop: 84 }}>
        <span className="mk-done-ico" style={{ background: '#1b74e4' }} aria-hidden="true"><Send size={36} /></span>
        <div className="mk-done-t">Request sent to Chidi</div>
        <div className="mk-done-s">You’ll get a notification as soon as he answers. You can cancel any time.</div>
      </div>
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <Btn v="fill" onClick={() => api.go('rides-home')}>Back to trips</Btn>
        <button type="button" className="mk-fullbtn redplain hit-44" onClick={() => api.go('rides-leave')}>Cancel request</button>
      </div>
    </div>
  );
}

export function RidesTracking({ api }: { api: Api }) {
  const rows = [
    { c: '#18a75a', i: <MessageSquare size={16} aria-hidden="true" />, t: 'Trip chat', s: 'Chidi: Please be at the gate by 8:50', b: 2, go: 'rides-chat' },
    { c: '#18a75a', i: <ShieldCheck size={16} aria-hidden="true" />, t: 'Share trip with a trusted contact', s: '', go: 'rides-safety' },
    { c: '#7c5cff', i: <SlidersHorizontal size={16} aria-hidden="true" />, t: 'Split the fare', s: '', go: 'rides-split' },
    { c: '#f59e0b', i: <Star size={16} aria-hidden="true" />, t: 'Rate this trip', s: 'After you arrive', go: 'rides-rate' },
  ];
  return (
    <div className="m14-page m14-tab">
      <Top title="Saturday · 9:00 AM" back={api.back} right={<span className="mk-badge green">Confirmed</span>} />
      <RouteMap />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px 0' }}>
        <span style={{ display: 'flex' }}>
          <Avatar name="Chidi Okafor" size={24} /><Avatar name="Amina Bello" size={24} /><Avatar name="Zainab Aliyu" size={24} />
        </span>
        <span><b style={{ fontSize: 13.5 }}>4 travelling</b><span style={{ display: 'block', fontSize: 10.5, color: 'var(--m14-l2)' }}>Leaves in 1 day 3 h</span></span>
      </div>
      <div className="mk-listcard">
        {rows.map((r) => (
          <button key={r.t} type="button" className="mk-row hit-44" onClick={() => api.go(r.go as never)}>
            <span className="mk-mico" style={{ background: r.c }} aria-hidden="true">{r.i}</span>
            <span className="mk-row-b"><span className="mk-row-t" style={{ fontSize: 13.5 }}>{r.t}</span>{r.s ? <span className="mk-row-s">{r.s}</span> : null}</span>
            {r.b ? <span style={{ display: 'flex', height: 16, minWidth: 16, alignItems: 'center', justifyContent: 'center', borderRadius: 999, background: '#e0382e', color: '#fff', fontSize: 9, fontWeight: 700, padding: '0 4px' }}>2</span> : null}
            <ChevronRight size={17} aria-hidden="true" style={{ color: 'var(--m14-l3)' }} />
          </button>
        ))}
      </div>
      <div className="mk-pad16" style={{ paddingTop: 10 }}>
        <Btn v="fill" icon={MapPin} onClick={() => T(api, 'The group knows you’re at the gate')}>I’m at the gate</Btn>
        <button type="button" className="mk-fullbtn redplain hit-44" style={{ height: 38, fontSize: 14 }} onClick={() => api.go('rides-leave')}>Leave trip</button>
      </div>
    </div>
  );
}

export function RidesChat({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <Top title="Gombe Town · Sat" sub="4 travelling" back={api.back} right={<button type="button" className="mk-circle plain hit-44" aria-label="Trip details" onClick={() => api.go('rides-tracking')}><Info size={19} aria-hidden="true" /></button>} />
      <div className="mk-note green" style={{ margin: '0 12px', alignItems: 'center' }}><Pin size={14} aria-hidden="true" />Sat 9:00 AM · Main Gate · ₦800 each</div>
      <div style={{ textAlign: 'center', fontSize: 10, color: 'var(--m14-l2)', padding: '10px 0 2px' }}>Trip group created</div>
      <div className="mk-chat">
        <div className="mk-chat-row">
          <Avatar name="Chidi Okafor" size={24} />
          <div className="mk-chat-b"><span className="mk-chat-bubble">Hi all, I’ll book the taxi at 8:45.</span><span className="mk-chat-time">8:12</span></div>
        </div>
        <div className="mk-chat-row me">
          <div className="mk-chat-b"><span className="mk-chat-bubble">Perfect. I’ll be at the gate by 8:50.</span><span className="mk-chat-time">8:14 <CheckCheck aria-hidden="true" /></span></div>
        </div>
        <div className="mk-chat-row">
          <Avatar name="Amina Bello" size={24} />
          <div className="mk-chat-b"><span className="mk-chat-bubble">Please carry exact change for the split 8:20</span><span className="mk-chat-time">8:20</span></div>
        </div>
      </div>
      <div className="mk-composer" style={{ marginTop: 'auto' }}>
        <button type="button" className="mk-circle plain hit-44" aria-label="Share live location" onClick={() => api.go('rides-safety')}><MapPin size={19} aria-hidden="true" /></button>
        <button type="button" className="mk-composer-in hit-44" onClick={() => T(api, 'Message field opens')}>Message</button>
        <button type="button" className="mk-send hit-44" aria-label="Send" onClick={() => T(api, 'Message sent')}><Send size={16} aria-hidden="true" /></button>
      </div>
    </div>
  );
}

export function RidesSplit({ api }: { api: Api }) {
  const people = [
    { n: 'Chidi (organiser)', paid: true, av: true },
    { n: 'Amina', paid: true, av: true },
    { n: 'Zainab', paid: false, av: true },
    { n: 'You', paid: false, av: false },
  ];
  return (
    <div className="mk-scene">
      <Skel rows={4} />
      <div className="mk-dim" aria-hidden="true" />
      <div className="mk-sheet" role="dialog" aria-modal="true" aria-label="Split the fare">
        <div className="mk-grab" aria-hidden="true" />
        <div className="mk-sheet-h">
          Split the fare
          <button type="button" className="mk-sheet-x hit-44" aria-label="Close" onClick={api.back}><X size={14} strokeWidth={2.6} aria-hidden="true" /></button>
        </div>
        <div style={{ margin: '2px 18px 0', borderRadius: 16, background: 'var(--m14-fill)', padding: '10px 12px 12px', textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: 'var(--m14-l2)' }}>Total ₦3,200 ÷ 4</div>
          <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.15 }}><span style={{ fontSize: 21 }}>₦</span>800</div>
          <div style={{ fontSize: 10.5, color: 'var(--m14-l2)' }}>each</div>
        </div>
        <div style={{ margin: '10px 18px 0', borderRadius: 16, background: 'var(--m14-fill)', padding: '2px 12px' }}>
          {people.map((p) => (
            <div key={p.n} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderTop: '1px solid var(--m14-sep)' }}>
              {p.av ? <Avatar name={p.n} size={26} /> : <span style={{ width: 26, height: 26, borderRadius: 999, background: '#18a75a', color: '#fff', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Y</span>}
              <span style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>{p.n}</span>
              <span className="mk-tinybadge" style={p.paid ? { background: 'rgba(24,167,90,.14)', color: '#0e8a47' } : { background: 'var(--m14-card)', color: 'var(--m14-l2)' }}>{p.paid ? 'Paid' : 'Pending'}</span>
            </div>
          ))}
        </div>
        <div className="mk-note fill" style={{ marginTop: 8 }}><Info aria-hidden="true" />GSU Connect doesn’t hold money. Pay the driver directly.</div>
        <div style={{ padding: '12px 20px 0' }}>
          <Btn v="fill" onClick={() => T(api, 'Marked yourself as paid')}>Mark myself as paid</Btn>
        </div>
      </div>
    </div>
  );
}

export function RidesSafety({ api }: { api: Api }) {
  return (
    <div className="mk-scene">
      <Skel rows={4} />
      <div className="mk-dim" aria-hidden="true" />
      <div className="mk-sheet" role="dialog" aria-modal="true" aria-label="Stay safe">
        <div className="mk-grab" aria-hidden="true" />
        <div className="mk-sheet-h">
          Stay safe
          <button type="button" className="mk-sheet-x hit-44" aria-label="Close" onClick={api.back}><X size={14} strokeWidth={2.6} aria-hidden="true" /></button>
        </div>
        <div className="mk-note green" style={{ marginTop: 2 }}><ShieldCheck aria-hidden="true" />Everyone on this trip is a verified GSU student. Driver details are shared in the trip chat.</div>
        <div style={{ padding: '14px 20px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button type="button" className="mk-fullbtn hit-44" onClick={() => T(api, 'Share sheet opens with a trip link')}><Share size={17} aria-hidden="true" />Share trip with a trusted contact</button>
          <button type="button" className="mk-fullbtn gray hit-44" onClick={() => T(api, 'Live location shared for 30 minutes')}><MapPin size={17} aria-hidden="true" />Share live location (30 min)</button>
          <button type="button" className="mk-fullbtn redsoft hit-44" onClick={() => T(api, 'Calling campus security')}><MessageSquare size={17} aria-hidden="true" style={{ color: '#e0382e' }} />Call campus security</button>
          <button type="button" className="mk-link hit-44" style={{ alignSelf: 'center' }} onClick={() => T(api, 'Report a problem opens with its own chapter')}>Report a problem</button>
        </div>
      </div>
    </div>
  );
}

export function RidesLeave({ api }: { api: Api }) {
  return (
    <div className="mk-scene">
      <Skel rows={4} />
      <div className="mk-dim" aria-hidden="true" />
      <div className="mk-alert" role="dialog" aria-modal="true" aria-label="Leave this trip?">
        <div className="mk-alert-t">Leave this trip?</div>
        <div className="mk-alert-m">Chidi will be told you’re no longer coming. Leaving within 3 hours of departure is shown to organisers as a late cancel.</div>
        <div className="mk-alert-a">
          <button type="button" className="mk-alert-b hit-44" onClick={() => api.go('rides-tracking')}>Stay</button>
          <button type="button" className="mk-alert-b danger hit-44" onClick={() => { T(api, 'You left the trip'); api.go('rides-home'); }}>Leave trip</button>
        </div>
      </div>
    </div>
  );
}

export function RidesRate({ api }: { api: Api }) {
  const [votes, setVotes] = useState<Record<string, 'up' | 'down' | ''>>({ Chidi: 'up', Amina: 'up', Zainab: 'up' });
  return (
    <div className="m14-page">
      <Top title="Rate your trip" back={api.back} />
      <div style={{ fontSize: 11.5, color: 'var(--m14-l2)', padding: '0 18px 4px' }}>Gombe Town · Sat 9:00 AM</div>
      {['Chidi', 'Amina', 'Zainab'].map((n) => (
        <div key={n} className="mk-rate-row">
          <Avatar name={`${n} Student`} size={36} />
          <span className="mk-rate-b">{n}</span>
          <button type="button" className={`mk-thumb-btn hit-44${votes[n] === 'up' ? ' on' : ''}`} aria-label={`Thumbs up for ${n}`} onClick={() => setVotes((v) => ({ ...v, [n]: 'up' }))}><Star size={16} aria-hidden="true" /></button>
          <button type="button" className={`mk-thumb-btn hit-44${votes[n] === 'down' ? ' on' : ''}`} aria-label={`Thumbs down for ${n}`} onClick={() => setVotes((v) => ({ ...v, [n]: 'down' }))}><X size={16} aria-hidden="true" /></button>
        </div>
      ))}
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <Btn v="fill" onClick={() => { T(api, 'Thanks for the feedback'); api.go('rides-home'); }}>Done</Btn>
        <Btn v="plain" onClick={() => T(api, 'Report a problem opens with its own chapter')}>Report a problem</Btn>
      </div>
    </div>
  );
}

export function RidesEmpty({ api }: { api: Api }) {
  return (
    <div className="m14-page m14-tab">
      <div className="mk-top"><div className="mk-h1">Ride share</div></div>
      <div className="mk-role-mid" style={{ paddingTop: 40 }}>
        <span className="mk-emptycircle" aria-hidden="true"><SlidersHorizontal size={26} /></span>
        <div className="mk-role-t">No trips to Kano yet</div>
        <div className="mk-role-s">Be the first, or get a notification when someone posts one.</div>
        <div style={{ width: '100%', marginTop: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Btn v="fill" onClick={() => api.go('rides-offer')}>Offer a trip</Btn>
          <Btn v="gray" icon={BellPlus} onClick={() => T(api, 'Alert saved · Kano')}>Notify me</Btn>
        </div>
      </div>
      <div className="mk-toast" style={{ marginTop: 'auto', marginBottom: 14 }}><CheckCircle2 aria-hidden="true" />Alert saved · Kano</div>
    </div>
  );
}

/* ============================== EVENTS ============================== */

export function EventsHome({ api }: { api: Api }) {
  const [c, setC] = useState('This week');
  return (
    <div className="m14-page m14-tab">
      <div className="mk-top">
        <div className="mk-h1">Events</div>
        <button type="button" className="mk-circle hit-44" aria-label="My tickets" onClick={() => api.go('tickets-mine')}><Ticket size={18} aria-hidden="true" /></button>
      </div>
      <div className="mk-chips">
        {['This week', 'Parties', 'Academic', 'Sports'].map((x) => <button key={x} type="button" className={`mk-chip hit-44${c === x ? ' on' : ''}`} onClick={() => setC(x)}>{x}</button>)}
      </div>
      <button type="button" className="mk-ev-card hit-44" onClick={() => api.go('event-detail')}>
        <span className="mk-ev-img g2"><span className="mk-badge pale" style={{ position: 'absolute', right: 8, top: 8 }}>₦1,500</span></span>
        <span className="mk-ev-body"><span className="mk-ev-t">Faculty Week Night</span><span className="mk-ev-s">Sat · 7 PM · Faculty hall</span></span>
      </button>
      <button type="button" className="mk-ev-card hit-44" onClick={() => api.go('event-detail')}>
        <span className="mk-ev-img g4"><span className="mk-badge green" style={{ position: 'absolute', right: 8, top: 8 }}>Free</span></span>
        <span className="mk-ev-body"><span className="mk-ev-t">Tech Talk: AI in Nigeria</span><span className="mk-ev-s">Mon · 2 PM · LT4</span></span>
      </button>
    </div>
  );
}

export function EventDetail({ api }: { api: Api }) {
  return (
    <div className="m14-page" style={{ paddingTop: 0 }}>
      <div className="mk-hero g2" style={{ marginTop: 'calc(-1 * env(safe-area-inset-top, 0px))' }}>
        <button type="button" className="mk-circle ov hit-44" style={{ position: 'absolute', top: 12, right: 12, zIndex: 2 }} aria-label="Share" onClick={() => T(api, 'Share sheet opens')}><Share size={17} aria-hidden="true" /></button>
        <button type="button" className="mk-circle ov hit-44" style={{ position: 'absolute', top: 12, left: 12, zIndex: 2 }} aria-label="Back" onClick={api.back}><ChevronLeft size={20} aria-hidden="true" /></button>
      </div>
      <div className="mk-hero-sheet">
        <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-.02em' }}>Faculty Week Night</div>
        <span className="mk-pill-green"><Check size={13} strokeWidth={3} aria-hidden="true" />I’m going</span>
        <div className="mk-listcard" style={{ margin: '14px 0 0' }}>
          <div className="mk-row plain" style={{ paddingLeft: 12, paddingRight: 12 }}>
            <span className="mk-mico round" style={{ background: 'var(--m14-fill)', color: 'var(--m14-l2)' }} aria-hidden="true"><CalendarDays size={16} /></span>
            <span className="mk-row-b"><span className="mk-row-t" style={{ fontSize: 13.5 }}>Sat 20 Dec · 7:00 PM</span></span>
          </div>
          <div className="mk-row plain" style={{ paddingLeft: 12, paddingRight: 12 }}>
            <span className="mk-mico round" style={{ background: 'var(--m14-fill)', color: 'var(--m14-l2)' }} aria-hidden="true"><MapPin size={16} /></span>
            <span className="mk-row-b"><span className="mk-row-t" style={{ fontSize: 13.5 }}>Faculty hall</span></span>
          </div>
        </div>
        <div className="mk-attend" style={{ padding: '0 2px' }}>
          <Avatar name="Amina Bello" size={24} /><Avatar name="Sani Garba" size={24} /><Avatar name="Zainab Aliyu" size={24} />
          <span>Amina and 312 others going</span>
        </div>
        <div style={{ marginTop: 'auto', padding: '18px 0 26px' }}>
          <Btn v="fill" onClick={() => api.go('event-ticket')}>Get ticket · ₦1,500</Btn>
        </div>
      </div>
    </div>
  );
}

export function EventGoing({ api }: { api: Api }) {
  const [go, setGo] = useState('Going');
  return (
    <div className="m14-page" style={{ paddingTop: 0 }}>
      <div className="mk-hero g1" style={{ height: 208, flex: '0 0 208px', marginTop: 'calc(-1 * env(safe-area-inset-top, 0px))' }} />
      <div className="mk-hero-sheet" style={{ paddingTop: 16 }}>
        <div style={{ fontSize: 23, fontWeight: 800, letterSpacing: '-.02em' }}>CS Week Hackathon</div>
        <div style={{ fontSize: 11.5, color: 'var(--m14-l2)', marginTop: 3 }}>Sat 10 Jan · 10:00 AM · LT2</div>
        <div className="mk-attend">
          <Avatar name="Amina Bello" size={24} /><Avatar name="Sani Garba" size={24} /><Avatar name="Zainab Aliyu" size={24} />
          <span>Amina, Sani and 41 going</span>
        </div>
        <div className="mk-pad16" style={{ paddingTop: 12 }}>
          <div className="mk-seg">
            {['Going', 'Interested', 'Can’t go'].map((x) => <button key={x} type="button" className={`mk-seg-i hit-44${go === x ? ' on' : ''}`} onClick={() => setGo(x)}>{x}</button>)}
          </div>
        </div>
        <div className="mk-listcard">
          <button type="button" className="mk-row hit-44" onClick={() => T(api, 'Event chat opens with its own chapter')}>
            <span className="mk-mico round" style={{ background: 'rgba(24,167,90,.15)', color: '#18a75a' }} aria-hidden="true"><MessageSquare size={16} /></span>
            <span className="mk-row-b"><span className="mk-row-t">Open event chat</span></span>
            <ChevronRight size={17} aria-hidden="true" style={{ color: 'var(--m14-l3)' }} />
          </button>
          <button type="button" className="mk-row hit-44" onClick={() => T(api, 'Calendar app opens')}>
            <span className="mk-mico round" style={{ background: 'rgba(27,116,228,.15)', color: '#1b74e4' }} aria-hidden="true"><CalendarDays size={16} /></span>
            <span className="mk-row-b"><span className="mk-row-t">Add to calendar</span></span>
            <ChevronRight size={17} aria-hidden="true" style={{ color: 'var(--m14-l3)' }} />
          </button>
        </div>
        <div style={{ marginTop: 'auto', padding: '16px 0 26px' }}>
          <Btn v="fill" onClick={() => api.go('event-detail')}>Done</Btn>
        </div>
      </div>
    </div>
  );
}

export function EventTicket({ api }: { api: Api }) {
  return (
    <div className="m14-page" style={{ background: 'var(--m14-fill)' }}>
      <Top title="My ticket" back={api.back} />
      <div className="mk-ticket">
        <div className="mk-ticket-img" />
        <div className="mk-ticket-body">
          <div className="mk-ticket-t">Faculty Week Night</div>
          <div className="mk-ticket-s">Sat 20 Dec · 7 PM · Faculty hall</div>
          <div className="mk-qr"><QrArt /></div>
          <div className="mk-code">GSU-7K2M-4410</div>
        </div>
      </div>
    </div>
  );
}

export function TicketPay({ api }: { api: Api }) {
  const [qty, setQty] = useState(1);
  const [m, setM] = useState('card');
  const total = 1500 * qty + 75 * qty;
  return (
    <div className="mk-scene">
      <Skel rows={4} />
      <div className="mk-dim" aria-hidden="true" />
      <div className="mk-sheet" role="dialog" aria-modal="true" aria-label="Checkout">
        <div className="mk-grab" aria-hidden="true" />
        <div className="mk-sheet-h">
          Checkout
          <button type="button" className="mk-sheet-x hit-44" aria-label="Close" onClick={api.back}><X size={14} strokeWidth={2.6} aria-hidden="true" /></button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '2px 20px 0' }}>
          <span className="mk-thumb g2" style={{ width: 38, height: 38, flex: '0 0 38px' }} aria-hidden="true" />
          <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontSize: 13.5, fontWeight: 700 }}>Faculty Week Night</span><span style={{ display: 'block', fontSize: 10.5, color: 'var(--m14-l2)' }}>Sat 20 Dec · 7 PM</span></span>
          <span className="mk-qty">
            <button type="button" className="hit-44" aria-label="One fewer ticket" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
            <span>{qty}</span>
            <button type="button" className="hit-44" aria-label="One more ticket" onClick={() => setQty((q) => Math.min(4, q + 1))}>+</button>
          </span>
        </div>
        <div className="mk-lines">
          <div className="mk-line"><span>Ticket</span><span>₦{qty.toLocaleString('en-US')}</span></div>
          <div className="mk-line"><span>Service fee</span><span>₦{75 * qty}</span></div>
          <div className="mk-line total"><span>Total</span><span>₦{total.toLocaleString('en-US')}</span></div>
        </div>
        <button type="button" className={`mk-opt2 hit-44${m === 'card' ? ' on' : ''}`} onClick={() => setM('card')}>
          <span className="mk-mico round" style={{ background: 'rgba(24,167,90,.15)', color: '#18a75a' }} aria-hidden="true"><CreditCard size={16} /></span>
          <span className="mk-opt2-b"><span className="mk-opt2-t">Card ····4242</span><span className="mk-opt2-s">Visa</span></span>
          <span className={`mk-check${m === 'card' ? ' on' : ''}`} aria-hidden="true">{m === 'card' ? <Check size={12} strokeWidth={3} /> : null}</span>
        </button>
        <button type="button" className={`mk-opt2 hit-44${m === 'bank' ? ' on' : ''}`} onClick={() => setM('bank')}>
          <span className="mk-mico round" style={{ background: 'var(--m14-fill)', color: 'var(--m14-l2)' }} aria-hidden="true"><Landmark size={16} /></span>
          <span className="mk-opt2-b"><span className="mk-opt2-t">Bank transfer</span><span className="mk-opt2-s">Pay from your bank app</span></span>
        </button>
        <div style={{ padding: '12px 20px 0' }}>
          <Btn v="fill" onClick={() => { T(api, 'Ticket paid (drawn, not charged)'); api.go('event-ticket'); }}>Pay ₦{total.toLocaleString('en-US')}</Btn>
        </div>
        <div style={{ fontSize: 10.5, color: 'var(--m14-l2)', textAlign: 'center', padding: '8px 24px 0' }}>Refunds follow the organiser’s rule. <button type="button" className="hit-44" style={{ border: 0, background: 'none', padding: 0, font: 'inherit', color: 'var(--m14-acc)', cursor: 'pointer' }} onClick={() => api.go('ticket-refund')}>See refund rules</button></div>
      </div>
    </div>
  );
}

export function TicketPayFailed({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <div className="mk-done" style={{ paddingTop: 78 }}>
        <span className="mk-done-ico" style={{ background: '#e0382e' }} aria-hidden="true"><CreditCard size={36} /></span>
        <div className="mk-done-t">Payment didn’t go through</div>
        <div className="mk-done-s">Your bank declined the card. Nothing was charged. We’re holding your ticket for 10 minutes.</div>
      </div>
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <Btn v="fill" onClick={() => api.go('ticket-pay')}>Try again</Btn>
        <Btn v="gray" onClick={() => api.go('ticket-pay')}>Use bank transfer</Btn>
        <button type="button" className="mk-fullbtn plain hit-44" onClick={() => api.go('event-detail')}>Cancel</button>
      </div>
    </div>
  );
}

export function TicketRefund({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <Top title="Refund" back={api.back} />
      <div className="mk-ticket-mini">
        <div className="mk-ticket-img" />
        <div className="mk-ticket-mini-b">
          <div className="mk-ticket-t" style={{ fontSize: 16 }}>Faculty Week Night</div>
          <div className="mk-ticket-s">Sat 20 Dec · 7 PM · Faculty hall · 1 guest</div>
        </div>
      </div>
      <div className="mk-listcard" style={{ padding: '8px 14px' }}>
        <div className="mk-line"><span>Ticket</span><span>₦1,500</span></div>
        <div className="mk-line"><span>Service fee</span><span>₦75</span></div>
        <div className="mk-line total"><span>Refund</span><span>₦1,575</span></div>
      </div>
      <div className="mk-timeline">
        <div className="mk-tl done"><span className="mk-tl-i"><Check size={11} strokeWidth={3} aria-hidden="true" /></span><div><div className="mk-tl-t">Requested</div><div className="mk-tl-s">Today, 2:14 PM</div></div></div>
        <div className="mk-tl now"><span className="mk-tl-i" /><div><div className="mk-tl-t">Approved by organiser</div><div className="mk-tl-s">Usually within a day</div></div></div>
        <div className="mk-tl"><span className="mk-tl-i" /><div><div className="mk-tl-t" style={{ color: 'var(--m14-l2)' }}>Paid back to ····4242</div><div className="mk-tl-s">3 to 5 working days</div></div></div>
      </div>
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <Btn v="gray" onClick={() => api.go('tickets-mine')}>Back to my tickets</Btn>
      </div>
    </div>
  );
}

export function TicketsMine({ api }: { api: Api }) {
  const [tab, setTab] = useState('Going');
  return (
    <div className="m14-page m14-tab">
      <Top title="My tickets" back={api.back} right={<button type="button" className="mk-circle plain hit-44" aria-label="Create event" onClick={() => api.go('event-create')}><Plus size={22} aria-hidden="true" /></button>} />
      <div className="mk-pad16" style={{ paddingTop: 2 }}>
        <div className="mk-seg">
          {['Going', 'Past', 'Hosting'].map((x) => <button key={x} type="button" className={`mk-seg-i hit-44${tab === x ? ' on' : ''}`} onClick={() => setTab(x)}>{x}</button>)}
        </div>
      </div>
      <button type="button" className="mk-ticket-mini hit-44" style={{ border: 0, padding: 0, textAlign: 'left', font: 'inherit', color: 'inherit', cursor: 'pointer', width: 'calc(100% - 32px)', display: 'block' }} onClick={() => api.go('event-ticket')}>
        <span className="mk-ticket-img" style={{ display: 'block' }} />
        <span className="mk-ticket-mini-b" style={{ display: 'block' }}>
          <span className="mk-ticket-t" style={{ display: 'block', fontSize: 16 }}>Faculty Week Night</span>
          <span className="mk-ticket-s" style={{ display: 'block' }}>Sat 20 Dec · 7 PM · Faculty hall · 1 guest</span>
        </span>
      </button>
      <div className="mk-sect">HOSTING</div>
      <button type="button" className="mk-itemrow hit-44" onClick={() => api.go('event-owner')}>
        <span className="mk-thumb g2" aria-hidden="true" />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>Tech Talk: AI in Nigeria</span>
          <span style={{ display: 'block', fontSize: 11, color: 'var(--m14-l2)', marginTop: 1 }}>Mon · 2 PM · 86 going</span>
        </span>
        <ChevronRight size={17} aria-hidden="true" style={{ color: 'var(--m14-l3)' }} />
      </button>
    </div>
  );
}

export function TicketUsed({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <Top title="Ticket" back={api.back} />
      <div className="mk-ticket-mini">
        <div className="mk-ticket-img"><span className="mk-used">USED</span></div>
        <div className="mk-ticket-mini-b">
          <div className="mk-ticket-t" style={{ fontSize: 16 }}>Faculty Week Night</div>
          <div className="mk-ticket-s">Sat 20 Dec · 7 PM · Faculty hall · 1 guest</div>
        </div>
      </div>
      <div className="mk-checkbig">
        <span className="mk-checkbig-ico" aria-hidden="true"><CheckCircle2 size={20} /></span>
        <b>Checked in at 7:12 PM</b>
        <span>Gate B · scanned by Sani G.</span>
      </div>
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <Btn v="gray" onClick={() => T(api, 'Thanks for rating')}>Rate this event</Btn>
      </div>
    </div>
  );
}

export function EventCancelled({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <Top title="Ticket" back={api.back} />
      <div className="mk-ticket-mini">
        <div className="mk-ticket-img"><span className="mk-used">CANCELLED</span></div>
        <div className="mk-ticket-mini-b">
          <div className="mk-ticket-t" style={{ fontSize: 16 }}>Faculty Week Night</div>
          <div className="mk-ticket-s">Sat 20 Dec · 7 PM · Faculty hall · 1 guest</div>
        </div>
      </div>
      <div className="mk-appear">
        <div className="mk-appear-t"><ShieldAlert aria-hidden="true" />This event was cancelled</div>
        <div className="mk-appear-s">“The hall is no longer available.” You’ll get a full refund of ₦1,575 automatically.</div>
      </div>
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <Btn v="fill" onClick={() => api.go('ticket-refund')}>See my refund</Btn>
        <button type="button" className="mk-fullbtn plain hit-44" onClick={() => T(api, 'Removed from your list')}>Remove from list</button>
      </div>
    </div>
  );
}

export function EventOwner({ api }: { api: Api }) {
  const rows = [
    { c: '#18a75a', i: <QrCode size={16} aria-hidden="true" />, t: 'Scan tickets at the door', go: 'event-scan' },
    { c: '#1b74e4', i: <Users size={16} aria-hidden="true" />, t: 'Guest list', r: '86', go: 'event-guests' },
    { c: '#f59e0b', i: <KeyboardIcon size={16} aria-hidden="true" />, t: 'Edit event', go: 'event-edit' },
  ];
  return (
    <div className="m14-page">
      <Top title="Tech Talk: AI in Nigeria" back={api.back} right={<button type="button" className="mk-circle plain hit-44" aria-label="Share" onClick={() => T(api, 'Share sheet opens')}><Share size={19} aria-hidden="true" /></button>} />
      <div className="mk-statbox">
        <div><b>86</b><span>going</span></div>
        <div><b>24</b><span>checked in</span></div>
        <div><b>₦0</b><span>free event</span></div>
      </div>
      <div className="mk-progress" aria-hidden="true"><i /></div>
      <div className="mk-progress-s">86 of 300 places taken</div>
      <div className="mk-listcard">
        {rows.map((r) => (
          <button key={r.t} type="button" className="mk-row hit-44" onClick={() => api.go(r.go as never)}>
            <span className="mk-mico" style={{ background: r.c }} aria-hidden="true">{r.i}</span>
            <span className="mk-row-b"><span className="mk-row-t">{r.t}</span></span>
            {r.r ? <span className="mk-row-r">{r.r}</span> : null}
            <ChevronRight size={17} aria-hidden="true" style={{ color: 'var(--m14-l3)' }} />
          </button>
        ))}
        <button type="button" className="mk-row hit-44" onClick={() => api.go('event-cancel-confirm')}>
          <span className="mk-mico" style={{ background: '#e0382e' }} aria-hidden="true"><Trash2 size={16} /></span>
          <span className="mk-row-b"><span className="mk-row-t" style={{ color: '#e0382e' }}>Cancel event</span></span>
        </button>
      </div>
    </div>
  );
}

export function EventGuests({ api }: { api: Api }) {
  const [f, setF] = useState('All');
  const guests = [
    { n: 'Amina Bello', s: 'Checked in 2:03 PM', in: true },
    { n: 'Sani Garba', s: 'Going', in: false },
    { n: 'Chidi Okafor', s: 'Checked in 2:06 PM', in: true },
    { n: 'Blessing Eze', s: 'Going', in: false },
    { n: 'Maryam Isa', s: 'Going', in: false },
  ];
  return (
    <div className="m14-page">
      <Top title="Guest list" back={api.back} right={<button type="button" className="mk-circle plain hit-44" aria-label="Message all guests" onClick={() => T(api, 'Notice sent to every guest')}><Send size={19} aria-hidden="true" /></button>} />
      <div className="mk-searchbar"><Search aria-hidden="true" /><input aria-label="Search guests" placeholder="Search guests" /></div>
      <div className="mk-chips">
        {['All · 86', 'Checked in · 24', 'Not yet · 62'].map((x) => <button key={x} type="button" className={`mk-chip hit-44${f === x ? ' on' : ''}`} onClick={() => setF(x)}>{x}</button>)}
      </div>
      <div style={{ paddingTop: 4 }}>
        {guests.map((g) => (
          <button key={g.n} type="button" className="mk-guest hit-44" onClick={() => T(api, 'Profile opens with its own chapter')}>
            <Avatar name={g.n} size={34} />
            <span className="mk-guest-b"><span className="mk-guest-t">{g.n}</span><span className="mk-guest-s">{g.s}</span></span>
            <span className="mk-tinybadge" style={g.in ? { background: 'rgba(24,167,90,.14)', color: '#0e8a47' } : { background: 'var(--m14-fill)', color: 'var(--m14-l2)' }}>{g.in ? 'Checked in' : 'Going'}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function EventScan({ api }: { api: Api }) {
  return (
    <div className="mk-scanpage">
      <Top title="Scan tickets" sub="Tech Talk · 24 of 86 in" dark right={<span style={{ width: 40 }} />} />
      <div className="mk-scanframe" aria-hidden="true" />
      <div style={{ marginTop: 26 }}>
        <div className="mk-rescard ok">
          <CheckCircle2 aria-hidden="true" />
          <span><b>Valid · Amina Bello</b><span>1 guest · Gate B</span></span>
        </div>
        <div className="mk-rescard bad">
          <X size={22} strokeWidth={2.6} aria-hidden="true" />
          <span><b>Already used</b><span>Scanned 2:09 PM</span></span>
        </div>
      </div>
      <div className="mk-scanfoot">
        <button type="button" className="mk-fullbtn hit-44" onClick={() => T(api, 'Enter code field opens')}><KeyboardIcon size={17} aria-hidden="true" />Enter code</button>
        <button type="button" className="mk-torch hit-44" aria-label="Torch" onClick={() => T(api, 'Torch on')}><Zap size={18} aria-hidden="true" /></button>
      </div>
    </div>
  );
}

export function EventEdit({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <Top title="Edit event" back={api.back} right={<button type="button" className="mk-link hit-44" onClick={() => { T(api, 'Saved. All 86 guests will be told.'); api.go('event-owner'); }}>Save</button>} />
      <Fld label="Title">Tech Talk: AI in Nigeria</Fld>
      <Fld label="Date and time" icon={<CalendarDays aria-hidden="true" />}>Mon 22 Dec · 2:00 PM</Fld>
      <Fld label="Place" icon={<MapPin aria-hidden="true" />} focus><span className="mk-field-v">LT4<span className="mk-caret" aria-hidden="true" /></span></Fld>
      <Fld label="Capacity">300</Fld>
      <div className="mk-note amber"><BellPlus aria-hidden="true" />Changing the place will notify all 86 guests.</div>
      <Keyboard />
    </div>
  );
}

export function EventCancelConfirm({ api }: { api: Api }) {
  return (
    <div className="mk-scene">
      <Skel rows={5} />
      <div className="mk-dim" aria-hidden="true" />
      <div className="mk-alert" role="dialog" aria-modal="true" aria-label="Cancel this event?">
        <div className="mk-alert-t">Cancel this event?</div>
        <div className="mk-alert-m">86 guests will be told and refunded. You can’t undo this.</div>
        <div className="mk-alert-a">
          <button type="button" className="mk-alert-b hit-44" onClick={() => api.go('event-owner')}>Keep event</button>
          <button type="button" className="mk-alert-b danger hit-44" onClick={() => { T(api, 'Event cancelled. Guests told and refunds drawn.'); api.go('tickets-mine'); }}>Cancel event</button>
        </div>
      </div>
    </div>
  );
}

export function EventCreate({ api }: { api: Api }) {
  return (
    <div className="m14-page">
      <Top title="New event" back={api.back} />
      <Fld label="Event name">CS Week Hackathon</Fld>
      <Fld label="When" icon={<CalendarDays aria-hidden="true" />}>Sat 10 Jan · 10:00 AM</Fld>
      <Fld label="Where" icon={<MapPin aria-hidden="true" />}>LT2, Science Block</Fld>
      <Fld label="Who can see it">Whole campus<ChevronUpDown /></Fld>
      <div className="mk-foot" style={{ marginTop: 'auto' }}>
        <Btn v="fill" onClick={() => api.go('event-detail')}>Publish event</Btn>
      </div>
    </div>
  );
}
