/*
 * Chapter 08 · Moments, Notices & Clips — shared pieces.
 *
 * Photos and face crops are the same local stills the design plates use,
 * served from /ch08 (copied from the atlas renderer's own image set). Repo
 * lucide icons are used where the design draws one; anything the set lacks
 * is drawn here on the same 24 grid.
 */
import React from 'react';
import { BadgeCheck, ChevronLeft, Mic } from 'lucide-react';
import type { AppUser } from '../types';
import type { Moments08ScreenId } from '../lib/moments08Door';

export type M08Icon = React.ComponentType<{ size?: number | string; strokeWidth?: number; className?: string; style?: React.CSSProperties; fill?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;

/** Chapter glyphs the shared icon set does not carry, drawn on the same 24 grid. */
function glyph(inner: string, name: string, solid?: boolean) {
  const G = ({ size = 24, strokeWidth = 1.9, style, className }: { size?: number | string; strokeWidth?: number; style?: React.CSSProperties; className?: string }) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={solid ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-m08-glyph={name}
      className={className}
      style={style}
      dangerouslySetInnerHTML={{ __html: inner }}
    />
  );
  return G;
}

export const G_ArrowUp = glyph('<path d="M12 19V5M5 12l7-7 7 7"/>', 'ArrowUp');
export const G_ArrowBigUp = glyph('<path d="M12 19V6M6 12l6-6 6 6"/>', 'ArrowBigUp');
export const G_Delete = glyph('<path d="M20 6H9l-5 6 5 6h11a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1ZM12 10l4 4M16 10l-4 4"/>', 'Delete');
export const G_Landmark = glyph('<path d="M3 21h18M4 18h16M5 10h14M12 3 4 6v2h16V6zM7 10v8M12 10v8M17 10v8"/>', 'Landmark');
export const G_Smile = glyph('<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1 2.2 1.4 3.5 1.4s2.5-.4 3.5-1.4M9 9.5h.01M15 9.5h.01"/>', 'Smile');
export const G_Music = glyph('<path d="M9 18V6l10-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/>', 'Music');
export const G_CloudOff = glyph('<path d="M2 2l20 20M5.8 5.8A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.3-.2M21.5 16.5A4.5 4.5 0 0 0 17.5 10h-1.8A7 7 0 0 0 10 5.1M8 10.2A4.5 4.5 0 0 0 6.3 18"/>', 'CloudOff');
export const G_Spinner = glyph('<path d="M21 12a9 9 0 1 1-6.2-8.6"/>', 'Spinner');
export const G_CircleAlert = glyph('<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.2h.01"/>', 'CircleAlert');
export const G_Scissors = glyph('<circle cx="6" cy="6" r="2.6"/><circle cx="6" cy="18" r="2.6"/><path d="M8.2 7.6 20 18M8.2 16.4 20 6"/>', 'Scissors');
export const G_PlayCircle = glyph('<circle cx="12" cy="12" r="9"/><path d="M10 8.2 16 12l-6 3.8z"/>', 'PlayCircle');
export const G_Gauge = glyph('<path d="M4.5 18a9 9 0 1 1 15 0M12 14l4-4M12 14h.01"/>', 'Gauge');
export const G_Clapper = glyph('<path d="M4 8h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM3 8l1.2-3 15.6 3M8 5.2l1.5 2.8M13 6.2l1.5 2.8M4 12h16"/>', 'Clapperboard');
export const G_HandCoins = glyph('<path d="M2 15v5h4l4 2h6a2 2 0 0 0 0-4H9M2 15h4l4-4h5a2 2 0 0 1 2 2M14 4a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8 6v4M6 8h4M19 3v4M17 5h4"/>', 'HandCoins');
export const G_Hash = glyph('<path d="M5 9h14M5 15h14M10 3 8 21M16 3l-2 18"/>', 'Hash');
export const G_Card = glyph('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3"/>', 'CreditCard');
export const G_Chevrons = glyph('<path d="M8 9l4-4 4 4M8 15l4 4 4-4"/>', 'ChevronsUpDown');
export const G_ThumbsDown = glyph('<path d="M7 13V4H4a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h3Zm0 0 4 7a2 2 0 0 0 3-1.7V16h4.2a2 2 0 0 0 2-2.4l-1.2-6a2 2 0 0 0-2-1.6H7"/>', 'ThumbsDown');

export type M08Api = {
  go: (id: Moments08ScreenId) => void;
  back: () => void;
  act: (msg: string) => void;
  close: () => void;
  user: AppUser | null;
  variant: string;
};

/* ---------- photos & faces (same mapping as the atlas renderer) ---------- */

const PHOTOS = [5, 7, 8, 6, 11, 12, 3, 1, 6, 4, 9, 2];
export function photoUrl(n = 0): string {
  return `/ch08/p${PHOTOS[((n % PHOTOS.length) + PHOTOS.length) % PHOTOS.length]}.jpg`;
}

type Face = { img: number; fx: number; fy: number; s: number };
const FACES: Face[] = [
  { img: 9, fx: 0.61, fy: 0.19, s: 3.2 },
  { img: 2, fx: 0.35, fy: 0.31, s: 3 },
  { img: 1, fx: 0.385, fy: 0.52, s: 3 },
  { img: 4, fx: 0.68, fy: 0.34, s: 3 },
  { img: 6, fx: 0.46, fy: 0.47, s: 3 },
  { img: 2, fx: 0.7, fy: 0.34, s: 3 },
  { img: 3, fx: 0.59, fy: 0.36, s: 4 },
  { img: 3, fx: 0.44, fy: 0.4, s: 4 },
];

function faceStyle(n: number): React.CSSProperties {
  const f = FACES[((n % FACES.length) + FACES.length) % FACES.length];
  const h = 1.3333 * f.s;
  const px = ((f.fx * f.s - 0.5) / (f.s - 1)) * 100;
  const py = ((f.fy * h - 0.5) / (h - 1)) * 100;
  return {
    backgroundImage: `url(/ch08/p${f.img}.jpg)`,
    backgroundSize: `${f.s * 100}% auto`,
    backgroundPosition: `${px}% ${py}%`,
    backgroundRepeat: 'no-repeat',
  };
}

export const PEOPLE = [
  { n: 0, name: 'Amina Bello', handle: 'amina.b', dept: 'Mass Communication' },
  { n: 1, name: 'Ibrahim Musa', handle: 'ibro_m', dept: 'Computer Science' },
  { n: 2, name: 'Hauwa Yusuf', handle: 'hauwa.y', dept: 'Nursing' },
  { n: 3, name: 'Sani Garba', handle: 'sanigarba', dept: 'Economics' },
  { n: 4, name: 'Zainab Aliyu', handle: 'zee.aliyu', dept: 'Law' },
  { n: 5, name: 'Chidi Okafor', handle: 'chidi.o', dept: 'Biochem' },
  { n: 6, name: 'Blessing Eze', handle: 'blessing.e', dept: 'Accounting' },
  { n: 7, name: 'Maryam Isa', handle: 'maryam.isa', dept: 'Microbiology' },
] as const;

export function Avatar({
  n = 0,
  size = 40,
  ring,
  office,
  className,
  style,
}: {
  n?: number;
  size?: number;
  ring?: 'gold' | 'none';
  office?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const inner = office ? (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        borderRadius: 999,
        background: 'linear-gradient(135deg,#0b6b4a,#02402c)',
        color: '#fff',
        ...style,
      }}
    >
      <G_Landmark size={size * 0.46} strokeWidth={2} />
    </div>
  ) : (
    <div
      className={className}
      style={{ width: size, height: size, flex: `0 0 ${size}px`, borderRadius: 999, background: 'var(--m-fill)', ...faceStyle(n), ...style }}
    />
  );
  if (ring !== 'gold') return inner;
  const pad = Math.max(2.5, size * 0.045);
  const gap = Math.max(2, size * 0.04);
  return (
    <div style={{ display: 'inline-flex', padding: pad, borderRadius: 999, background: 'conic-gradient(var(--gold), #f7d774, var(--gold))', flex: 'none' }}>
      <div style={{ display: 'inline-flex', padding: gap, borderRadius: 999, background: '#000' }}>{inner}</div>
    </div>
  );
}

export function Verified({ size = 14, gold }: { size?: number; gold?: boolean }) {
  return (
    <BadgeCheck
      size={size}
      strokeWidth={2}
      fill="currentColor"
      style={{ color: gold ? 'var(--gold)' : 'var(--m-acc)', stroke: 'var(--m-bg)', flex: 'none' }}
      aria-hidden="true"
    />
  );
}

/* ---------- page & chrome ---------- */

export function Page({
  children,
  dark,
  full,
  tab,
  className,
  style,
}: {
  children?: React.ReactNode;
  dark?: boolean;
  full?: boolean;
  tab?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div className={`m08-page${dark ? ' m08-dark' : ''}${full ? ' m08-full' : ''}${tab ? ' m08-tab' : ''}${className ? ` ${className}` : ''}`} style={style}>
      {children}
    </div>
  );
}

export function Photo({
  n = 0,
  className,
  style,
  children,
}: {
  n?: number;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) {
  return (
    <div className={`m08-photo${className ? ` ${className}` : ''}`} style={{ backgroundImage: `url(${photoUrl(n)})`, ...style }}>
      {children}
    </div>
  );
}

export function Back({ label = '', onClick }: { label?: string; onClick?: () => void }) {
  return (
    <button type="button" className="m08-back hit-44" aria-label="Back" onClick={onClick}>
      <ChevronLeft size={28} strokeWidth={2.6} aria-hidden="true" />
      {label ? <span style={{ marginLeft: -2 }}>{label}</span> : null}
    </button>
  );
}

export function Nav({
  title,
  sub,
  left,
  right,
  onBack,
  border,
}: {
  title?: string;
  sub?: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  onBack?: () => void;
  border?: boolean;
}) {
  return (
    <div className={`m08-nav${border ? ' bordered' : ''}`}>
      <div className="m08-nav-l">{left ?? <Back onClick={onBack} />}</div>
      <div className="m08-nav-c">
        <div className="m08-nav-t">{title}</div>
        {sub ? <div className="m08-nav-s">{sub}</div> : null}
      </div>
      <div className="m08-nav-r">{right}</div>
    </div>
  );
}

export function Btn({
  children,
  v = 'fill',
  size = 'lg',
  icon: Icon,
  full = true,
  onClick,
  className,
  style,
  ariaLabel,
}: {
  children?: React.ReactNode;
  v?: 'fill' | 'tint' | 'gray' | 'plain' | 'white';
  size?: 'lg' | 'md' | 'sm';
  icon?: M08Icon;
  full?: boolean;
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      className={`hit-44 m08-btn ${v} ${size}${full ? '' : ' notfull'}${className ? ` ${className}` : ''}`}
      onClick={onClick}
      aria-label={ariaLabel}
      style={style}
    >
      {Icon ? <Icon size={size === 'sm' ? 15 : 20} strokeWidth={2.4} aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export function CircleBtn({
  icon: Icon,
  onClick,
  size = 38,
  tone,
  label,
  style,
  children,
}: {
  icon?: M08Icon;
  onClick?: () => void;
  size?: number;
  tone?: 'glass';
  label?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className="hit-44"
      aria-label={label}
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: size,
        width: size,
        flex: `0 0 ${size}px`,
        borderRadius: 999,
        background: tone === 'glass' ? 'rgba(0,0,0,.42)' : 'var(--m-fill)',
        color: tone === 'glass' ? '#fff' : 'var(--m-ink)',
        ...style,
      }}
    >
      {Icon ? <Icon size={Math.round(size * 0.46)} aria-hidden="true" /> : children}
    </button>
  );
}

export function Toggle({ on, onChange, color }: { on: boolean; onChange?: (next: boolean) => void; color?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      className={`hit-44 m08-toggle${on ? ' on' : ''}`}
      onClick={() => onChange?.(!on)}
      style={on && color ? { background: color } : undefined}
    >
      <i />
    </button>
  );
}

export function Chip({ children, on, onClick, style }: { children: React.ReactNode; on?: boolean; onClick?: () => void; style?: React.CSSProperties }) {
  return (
    <button type="button" className={`hit-44 m08-chip${on ? ' on' : ''}`} onClick={onClick} style={style}>
      {children}
    </button>
  );
}

export function Row({
  icon: Icon,
  color,
  title,
  sub,
  right,
  chevron,
  onClick,
  bold,
}: {
  icon?: M08Icon;
  color?: string;
  title: string;
  sub?: string;
  right?: React.ReactNode;
  chevron?: boolean;
  onClick?: () => void;
  bold?: boolean;
}) {
  return (
    <button type="button" className="m08-row hit-44" onClick={onClick}>
      {Icon ? (
        <span className="m08-row-ic" style={{ background: color || 'var(--m-blue)' }}>
          <Icon size={17} aria-hidden="true" />
        </span>
      ) : null}
      <span className={`m08-row-t${bold ? ' bold' : ''}`}>
        {title}
        {sub ? <span className="m08-row-sub" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sub}</span> : null}
      </span>
      {right}
      {chevron ? <ChevronLeft size={18} aria-hidden="true" style={{ transform: 'rotate(180deg)', color: 'var(--m-l3)', flex: 'none' }} /> : null}
    </button>
  );
}

export function Sheet({
  children,
  title,
  height,
  dark,
  onClose,
  close,
  headerLeft,
  style,
}: {
  children: React.ReactNode;
  title?: string;
  height?: number | string;
  dark?: boolean;
  onClose?: () => void;
  close?: boolean;
  headerLeft?: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <div className={`m08-sheet-wrap${dark ? ' m08-dark' : ''}`}>
      <button type="button" className="m08-dim hit-44" aria-label="Close" onClick={onClose} />
      <div className="m08-sheet" style={{ height, ...style }}>
        <div className="m08-grab" aria-hidden="true" />
        {title || close || headerLeft ? (
          <div className="m08-sheet-head">
            {headerLeft ? <div style={{ position: 'absolute', left: 14, top: 6 }}>{headerLeft}</div> : null}
            {title || null}
            {close ? (
              <button type="button" className="m08-sheet-x hit-44" aria-label="Close" onClick={onClose}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            ) : null}
          </div>
        ) : null}
        <div className="m08-sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function ActionSheet({
  actions,
  onClose,
  cancel = 'Cancel',
}: {
  actions: Array<{ t: string; icon?: M08Icon; danger?: boolean; onClick?: () => void }>;
  onClose?: () => void;
  cancel?: string;
}) {
  return (
    <div className="m08-action-wrap m08-dark">
      <button type="button" className="m08-dim hit-44" aria-label="Close" onClick={onClose} />
      <div className="m08-action">
        <div className="m08-action-group">
          {actions.map((a) => {
            const Icon = a.icon;
            return (
              <button key={a.t} type="button" className="m08-action-row hit-44" style={{ color: a.danger ? '#ff453a' : '#2bd68c' }} onClick={a.onClick}>
                <span>{a.t}</span>
                {Icon ? <Icon size={22} strokeWidth={2} aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
        <button type="button" className="m08-action-cancel hit-44" onClick={onClose}>
          {cancel}
        </button>
      </div>
    </div>
  );
}

/** Drawn iOS-style keyboard (the web capture has no system keyboard). */
export function Keyboard({ suggestions }: { suggestions?: React.ReactNode[] }) {
  return (
    <div className="m08-kb" aria-hidden="true">
      {suggestions ? (
        <div className="m08-kb-sug">
          {suggestions.map((s, i) => (
            <span key={i}>{s}</span>
          ))}
        </div>
      ) : null}
      {['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((row, i) => (
        <div key={row} className={`m08-kb-row${i === 1 ? ' mid' : ''}`}>
          {i === 2 ? <div className="m08-kb-key fn"><G_ArrowBigUp size={19} /></div> : null}
          {row.split('').map((c) => (
            <div key={c} className="m08-kb-key">{c}</div>
          ))}
          {i === 2 ? <div className="m08-kb-key fn"><G_Delete size={19} /></div> : null}
        </div>
      ))}
      <div className="m08-kb-row bot">
        <div className="m08-kb-key num">123</div>
        <div className="m08-kb-key space">space</div>
        <div className="m08-kb-key ret">return</div>
      </div>
      <div className="m08-kb-foot">
        <G_Smile size={22} />
        <Mic size={22} aria-hidden="true" />
      </div>
    </div>
  );
}

/** Drawn reaction mark for the quick-reaction row (no emoji in src). */
export function ReactGlyph({ kind, size = 26 }: { kind: 'laugh' | 'flame' | 'cry' | 'clap' | 'heart' | 'wow' | 'pray' | 'thumb' | 'check' | 'question'; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
  switch (kind) {
    case 'flame':
      return (
        <svg {...common}>
          <path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 1.5.8 2.5 1.8 2.5C11.6 8 11 5.5 12 3Z" />
        </svg>
      );
    case 'heart':
      return (
        <svg {...common} fill="currentColor">
          <path d="M12 20s-7-4.4-7-9.5A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.5C19 15.6 12 20 12 20Z" />
        </svg>
      );
    case 'pray':
      return (
        <svg {...common}>
          <path d="M9 21V7l4-4M9 12l4-4M15 21V8M12 15h6" />
        </svg>
      );
    case 'thumb':
      return (
        <svg {...common}>
          <path d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3Zm0 0 4-7a2 2 0 0 1 3 1.7V9h4.2a2 2 0 0 1 2 2.4l-1.2 6a2 2 0 0 1-2 1.6H7" />
        </svg>
      );
    case 'check':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12.5 2.7 2.7L16 9.5" />
        </svg>
      );
    case 'question':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.6 9.3a2.5 2.5 0 1 1 3.7 2.2c-.8.5-1.3 1-1.3 1.9M12 16.8h.01" />
        </svg>
      );
    case 'clap':
      return (
        <svg {...common}>
          <path d="M7 13 4 6l3 1 1-3 3 5M11 14l6-6 1 3 2-1-3 7M9 15l4 4M14 9l4 4" />
        </svg>
      );
    case 'cry':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M8.5 14.5c1 1 2.2 1.4 3.5 1.4s2.5-.4 3.5-1.4M9 9h.01M15 9h.01M8 5.5 7 8M16 5.5 17 8" />
        </svg>
      );
    case 'wow':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="15" r="2" />
          <path d="M9 8.5h.01M15 8.5h.01" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M8 14c1 1.3 2.4 2 4 2s3-.7 4-2M8.5 8.5c.8-.7 1.8-.7 2.5 0M13 8.5c.7-.7 1.7-.7 2.5 0" />
        </svg>
      );
  }
}
