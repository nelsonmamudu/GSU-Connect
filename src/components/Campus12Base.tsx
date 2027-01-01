import React from 'react';
import {
  BadgeCheck,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-react';
import type { AppUser } from '../types';
import type { Campus12ScreenId } from '../lib/campusDoor';

export type Icon = React.ComponentType<{
  size?: number;
  className?: string;
  strokeWidth?: number;
  fill?: string;
  stroke?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
  style?: React.CSSProperties;
}>;

export interface Api {
  go: (id: Campus12ScreenId) => void;
  back: () => void;
  act: (msg: string) => void;
  user: AppUser;
  roles: string[];
}

export interface Campus12ChapterViewProps {
  screen: Campus12ScreenId;
  currentUser: AppUser;
  onNavigate: (screen: Campus12ScreenId) => void;
  onClose: () => void;
  roles: string[];
}

/* ------------------------------------------------------------------ */
/* Initials avatars (this repo never draws faces in avatars)           */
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

export function Avatar({ name, size = 40, ring }: { name: string; size?: number; ring?: boolean }) {
  const inner = (
    <span
      className="c12-av"
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36), background: avatarBg(name) }}
    >
      {initialsOf(name)}
    </span>
  );
  return ring ? <span className="c12-goldring">{inner}</span> : inner;
}

export function OfficeAvatar({ size = 44, ring }: { size?: number; ring?: boolean }) {
  const inner = (
    <span className="c12-avatar-office" style={{ width: size, height: size }} aria-hidden="true">
      <Building2 size={Math.round(size * 0.46)} strokeWidth={2} />
    </span>
  );
  return ring ? <span className="c12-goldring">{inner}</span> : inner;
}

export function Verified({ size = 15, gold }: { size?: number; gold?: boolean }) {
  return (
    <BadgeCheck
      size={size}
      className={gold ? 'text-gold' : 'text-acc'}
      fill="currentColor"
      stroke="var(--bg)"
      strokeWidth={2}
      aria-hidden="true"
    />
  );
}

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

export function Tap({
  children,
  onClick,
  className = '',
  style,
  label,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
  label?: string;
}) {
  return (
    <button type="button" className={`c12-tap hit-44 ${className}`} style={style} onClick={onClick} aria-label={label}>
      {children}
    </button>
  );
}

export function Nav({
  title,
  backLabel,
  onBack,
  right,
}: {
  title?: string;
  backLabel?: string;
  onBack: () => void;
  right?: React.ReactNode;
}) {
  return (
    <div className="c12-nav">
      <div className="c12-nav-l">
        <button type="button" className="c12-back hit-44" aria-label="Back" onClick={onBack}>
          <ChevronLeft size={28} strokeWidth={2.6} aria-hidden="true" />
          {backLabel || null}
        </button>
      </div>
      <div className="c12-nav-c" aria-hidden="true">
        <div className="c12-nav-t">{title}</div>
      </div>
      <div className="c12-nav-r">{right}</div>
    </div>
  );
}

export function LargeTitle({
  children,
  sub,
  right,
}: {
  children: React.ReactNode;
  sub?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="c12-large">
      <div>
        <div className="c12-large-t">{children}</div>
        {sub ? <div className="c12-large-s">{sub}</div> : null}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 4 }}>{right}</div>
    </div>
  );
}

export function CircleBtn({
  icon: IconComp,
  onClick,
  label,
  size = 38,
}: {
  icon: Icon;
  onClick?: () => void;
  label: string;
  size?: number;
}) {
  return (
    <button
      type="button"
      className="c12-circle hit-44"
      style={{ width: size, height: size }}
      onClick={onClick}
      aria-label={label}
    >
      <IconComp size={Math.round(size * 0.5)} aria-hidden="true" />
    </button>
  );
}

export function Rows({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div className="c12-rows" style={style}>
      {children}
    </div>
  );
}

export function Group({
  header,
  children,
}: {
  header: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{ marginTop: 18 }}>
      <div style={{ padding: '0 20px 6px', fontSize: 13, color: 'var(--c12-l2)' }}>{header}</div>
      <Rows>{children}</Rows>
    </div>
  );
}

export function Row({
  icon: IconComp,
  color = 'var(--c12-acc)',
  title,
  sub,
  right,
  chev,
  onClick,
  avatar,
  label,
}: {
  icon?: Icon;
  color?: string;
  title: React.ReactNode;
  sub?: React.ReactNode;
  right?: React.ReactNode;
  chev?: boolean;
  onClick?: () => void;
  avatar?: React.ReactNode;
  label?: string;
}) {
  const body = (
    <>
      {IconComp ? (
        <span className="c12-ico-wrap" style={{ background: color }}>
          <IconComp size={18} strokeWidth={2.2} aria-hidden="true" />
        </span>
      ) : null}
      {avatar}
      <span className="c12-row-b">
        <span className="c12-row-t">{title}</span>
        {sub ? <span className="c12-row-s">{sub}</span> : null}
      </span>
      {right ? <span className="c12-row-r">{right}</span> : null}
      {chev ? <ChevronRight size={18} strokeWidth={2.6} className="c12-chev" aria-hidden="true" /> : null}
    </>
  );
  return onClick ? (
    <button type="button" className="c12-row hit-44" onClick={onClick} aria-label={label}>
      {body}
    </button>
  ) : (
    <div className="c12-row hit-44" style={{ cursor: 'default' }}>
      {body}
    </div>
  );
}

export function Badge({
  children,
  tone = 'acc',
  style,
}: {
  children: React.ReactNode;
  tone?: 'acc' | 'gold' | 'red' | 'indigo' | 'gray' | 'blue';
  style?: React.CSSProperties;
}) {
  return <span className={`c12-badge ${tone}`} style={style}>{children}</span>;
}

export function Btn({
  children,
  v = 'fill',
  size,
  onClick,
  icon: IconComp,
  nofull,
  style,
}: {
  children?: React.ReactNode;
  v?: 'fill' | 'tint' | 'gray' | 'plain' | 'danger' | 'white';
  size?: 'md' | 'sm';
  onClick?: () => void;
  icon?: Icon;
  nofull?: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <button
      type="button"
      className={`c12-btn hit-44 ${v}${size ? ` ${size}` : ''}${nofull ? ' nofull' : ''}`}
      onClick={onClick}
      style={style}
    >
      {IconComp ? <IconComp size={size === 'sm' ? 15 : 20} strokeWidth={2.4} aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export function Foot({ children }: { children: React.ReactNode }) {
  return <div className="c12-foot">{children}</div>;
}

export function Chip({
  children,
  on,
  onClick,
  icon: IconComp,
}: {
  children: React.ReactNode;
  on?: boolean;
  onClick?: () => void;
  icon?: Icon;
}) {
  return (
    <button type="button" className={`c12-chip hit-44${on ? ' on' : ''}`} onClick={onClick} aria-pressed={Boolean(on)}>
      {IconComp ? <IconComp size={15} strokeWidth={2.4} aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export function Chips({ children }: { children: React.ReactNode }) {
  return <div className="c12-chips">{children}</div>;
}

export function Seg({
  items,
  active,
  onChange,
}: {
  items: string[];
  active?: number;
  onChange?: (index: number) => void;
}) {
  const [local, setLocal] = React.useState(active ?? 0);
  const current = onChange ? active ?? local : local;
  return (
    <div className="c12-seg" role="tablist">
      {items.map((t, i) => (
        <button
          key={t}
          type="button"
          role="tab"
          aria-selected={i === current}
          className={`c12-seg-i hit-44${i === current ? ' on' : ''}`}
          onClick={() => {
            setLocal(i);
            onChange?.(i);
          }}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

export function Progress({ v, color, height = 6 }: { v: number; color?: 'red'; height?: number }) {
  return (
    <span className="c12-progress" style={{ height }} aria-hidden="true">
      <i className={color ?? ''} style={{ width: `${Math.round(v * 100)}%` }} />
    </span>
  );
}

export function Toggle({
  on,
  onChange,
  label,
}: {
  on?: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  const [local, setLocal] = React.useState(Boolean(on));
  const value = on ?? local;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      aria-label={label}
      className={`c12-toggle hit-44${value ? ' on' : ''}`}
      onClick={() => {
        setLocal((x) => !x);
        onChange(!value);
      }}
    >
      <span className="c12-toggle-k" aria-hidden="true" />
    </button>
  );
}

export function Field({
  label,
  value,
  icon: IconComp,
  focus,
  right,
}: {
  label: string;
  value: string;
  icon?: Icon;
  focus?: boolean;
  right?: React.ReactNode;
}) {
  return (
    <div>
      <div className="c12-field-label">{label}</div>
      <div className={`c12-field${focus ? ' focus' : ''}`}>
        {IconComp ? <IconComp size={20} aria-hidden="true" /> : null}
        <span className="c12-field-v">
          {value}
          {focus ? <span className="c12-caret" aria-hidden="true" /> : null}
        </span>
        {right}
      </div>
    </div>
  );
}

export function SearchBox({
  placeholder,
  value,
  onChange,
  rounded,
  autoFocus,
}: {
  placeholder: string;
  value?: string;
  onChange?: (v: string) => void;
  rounded?: boolean;
  autoFocus?: boolean;
}) {
  const [local, setLocal] = React.useState(value ?? '');
  const v = value ?? local;
  return (
    <div className={`c12-search${rounded ? ' rounded' : ''}`}>
      <Search aria-hidden="true" />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={v}
        autoFocus={autoFocus}
        onChange={(e) => {
          setLocal(e.target.value);
          onChange?.(e.target.value);
        }}
      />
    </div>
  );
}

export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="c12-sheet-wrap" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="c12-scrim hit-44" aria-label="Close" onClick={onClose} />
      <div className="c12-sheet">
        <div className="c12-sheet-grab" aria-hidden="true" />
        <div className="c12-sheet-h">
          <span className="c12-sheet-t">{title}</span>
          <button type="button" className="c12-sheet-x hit-44" aria-label="Close" onClick={onClose}>
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="c12-sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function Ghost() {
  return (
    <div className="c12-ghost" aria-hidden="true">
      {[78, 62, 85, 52, 70].map((w, i) => (
        <div key={i} className="c12-ghost-row">
          <div className="c12-ghost-av" />
          <div className="c12-ghost-lines">
            <div className="c12-ghost-line" style={{ width: `${w}%` }} />
            <div className="c12-ghost-line" style={{ width: `${Math.round(w * 0.7)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CheckGlyph() {
  return <Check size={16} strokeWidth={3} aria-hidden="true" />;
}

/** Rounded warning triangle with an exclamation mark (this repo has no triangle glyph). */
export function WarningTriangle({
  size = 22,
  style,
  className,
}: {
  size?: number;
  style?: React.CSSProperties;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
      className={className}
      aria-hidden="true"
    >
      <path d="M10.3 4.2a2 2 0 0 1 3.4 0l7.1 12.3a2 2 0 0 1-1.7 3H4.9a2 2 0 0 1-1.7-3z" />
      <path d="M12 9.2v4.4" />
      <circle cx="12" cy="16.7" r="0.7" fill="currentColor" stroke="none" />
    </svg>
  );
}
