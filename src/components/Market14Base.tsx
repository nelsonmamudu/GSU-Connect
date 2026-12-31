import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Archive, ArrowLeft, Ban, BadgeCheck, BellRing, BookOpen, Briefcase, Building2, CalendarCheck, CalendarDays,
  Camera, Check, ChevronLeft, ChevronRight, Clock, Download, Eye, EyeOff, FileText, Filter, Flag, Folder, Globe,
  GraduationCap, Info, KeyRound, Link2 as LinkIcon, Lock, Mail, Megaphone, MessageCircle, MoreHorizontal, Paperclip,
  Phone, Pin, Plus, Scale, Search, Send, Settings, ShieldAlert, ShieldCheck, SlidersHorizontal,
  Sparkles, Tag, Trash2, UserCheck, UserX, Users, X,
} from 'lucide-react';
import type { AppUser } from '../types';
import { useToast } from './system/Toast';
import { useAndroidBack } from '../lib/backButton';
import { DUR, EASE, MK14_MOTION_CSS, MARKET14_PARENT, MARKET14_STATIC_SCREENS, MARKET14_TAB_SCREENS, mk14Route, type Market14ScreenId } from '../lib/marketMotion';

export { MARKET14_SCREEN_IDS, isMarket14ScreenId, readMarket14Door } from '../lib/marketMotion';
export type { Market14ScreenId } from '../lib/marketMotion';

const Siren = ShieldAlert;
const Smartphone = Phone;
const Store = Briefcase;
const UserMinus = UserX;

export type Icon = React.ComponentType<{ size?: number; className?: string; strokeWidth?: number; 'aria-hidden'?: boolean | 'true' | 'false' }>;

export interface Api {
  go: (id: Market14ScreenId) => void;
  back: () => void;
  act: (msg: string) => void;
  external: (id: string, title: string) => void;
  user: AppUser;
  roles: string[];
}

export interface MarketChapterViewProps {
  screen: Market14ScreenId;
  currentUser: AppUser;
  onNavigate: (screen: Market14ScreenId) => void;
  onClose: () => void;
  roles: string[];
  onOpenExternal?: (id: string) => boolean;
}

/* ------------------------------------------------------------------ */
/* Small shared pieces (all classes live in MK14_MOTION_CSS)            */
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

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span
      className="m14-av"
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36), background: avatarBg(name) }}
    >
      {initialsOf(name)}
    </span>
  );
}

export function Nav({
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
    <div className="m14-nav">
      <div className="m14-nav-l">
        {leftText ? (
          <button type="button" className="m14-text-btn m14-press hit-44" onClick={onBack}>
            {leftText}
          </button>
        ) : onBack ? (
          <button type="button" className="m14-back m14-press hit-44" aria-label="Back" onClick={onBack}>
            <ChevronLeft size={28} strokeWidth={2.6} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <div className="m14-nav-c" aria-hidden="true">
        <div className="m14-nav-t">{title}</div>
        {sub ? <div className="m14-nav-s">{sub}</div> : null}
      </div>
      <div className="m14-nav-r">{right}</div>
    </div>
  );
}

export function Rows({ children, className = '', style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return <div className={`m14-rows ${className}`} style={style}>{children}</div>;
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

export function Row({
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
        <span className="m14-ico" style={{ background: color ?? 'var(--m14-acc)' }} aria-hidden="true">
          <IconComp size={18} strokeWidth={2.2} aria-hidden="true" />
        </span>
      ) : null}
      {avatar}
      <span className="m14-row-b">
        <span className={`m14-row-t${danger ? ' danger' : ''}`} style={{ display: 'block' }}>
          {title}
        </span>
        {sub ? (
          <span className="m14-row-s" style={{ display: 'block' }}>
            {sub}
          </span>
        ) : null}
      </span>
    </>
  );
  if (onToggle) {
    return (
      <div className="m14-row m14-static">
        {onClick ? (
          <button type="button" className="m14-row-main hit-44" onClick={onClick}>
            {body}
            <span className="m14-row-r">{right}</span>
            {chev ? <ChevronRight size={18} strokeWidth={2.6} className="m14-chev" aria-hidden="true" /> : null}
          </button>
        ) : (
          <span className="m14-row-main hit-44">
            {body}
            <span className="m14-row-r">{right}</span>
          </span>
        )}
        <Toggle on={Boolean(toggleOn)} onChange={onToggle} label={typeof title === 'string' ? title : 'Toggle'} />
      </div>
    );
  }
  if (onClick) {
    return (
      <button type="button" className={`m14-row hit-44${staticRow ? ' m14-static' : ''}`} onClick={onClick}>
        {body}
        {right ? <span className="m14-row-r">{right}</span> : null}
        {chev ? <ChevronRight size={18} strokeWidth={2.6} className="m14-chev" aria-hidden="true" /> : null}
      </button>
    );
  }
  return (
    <div className={`m14-row${staticRow ? ' m14-static' : ''}`}>
      {body}
      {right ? <span className="m14-row-r">{right}</span> : null}
      {chev ? <ChevronRight size={18} strokeWidth={2.6} className="m14-chev" aria-hidden="true" /> : null}
    </div>
  );
}

export function Badge({ children, tone = 'acc' }: { children: React.ReactNode; tone?: 'acc' | 'gold' | 'red' | 'indigo' | 'gray' | 'blue' | 'pink' }) {
  return <span className={`m14-badge ${tone}`}>{children}</span>;
}

export function Btn({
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
      className={`m14-btn ${v}${size ? ` ${size}` : ''} m14-press hit-44`}
      onClick={onClick}
      disabled={disabled}
    >
      {IconComp ? <IconComp size={size === 'sm' ? 15 : 20} strokeWidth={2.4} aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (next: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`m14-toggle hit-44${on ? ' on' : ''}`}
      onClick={() => onChange(!on)}
    >
      <span className="m14-toggle-k" aria-hidden="true" />
    </button>
  );
}

export function Field({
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
      {label ? <div className="m14-field-label">{label}</div> : null}
      <div className={`m14-field${focus ? ' focus' : ''}`}>
        {IconComp ? <IconComp size={20} aria-hidden="true" /> : null}
        <div className="m14-field-v">
          {children ?? value}
          {focus ? <span className="m14-caret" aria-hidden="true" /> : null}
        </div>
      </div>
    </div>
  );
}

export function Sheet({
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
    <div className="m14-sheet-wrap" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="m14-scrim hit-44" aria-label="Close" onClick={onClose} />
      <div className={`m14-sheet${tall ? ' m14-sheet-tall' : ''}`}>
        <div className="m14-sheet-grab" aria-hidden="true" />
        <div className="m14-sheet-h">
          <span className="m14-sheet-t">{title}</span>
          <button type="button" className="m14-sheet-x m14-press hit-44" aria-label="Close" onClick={onClose}>
            <span className="m14-sheet-close" aria-hidden="true" />
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="m14-sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function Modal({
  title,
  msg,
  actions,
}: {
  title: string;
  msg?: string;
  actions: { t: string; onClick: () => void; danger?: boolean }[];
}) {
  return (
    <div className="m14-modal-wrap" role="dialog" aria-modal="true" aria-label={title}>
      <div className="m14-modal">
        <div className="m14-modal-t">{title}</div>
        {msg ? <div className="m14-modal-m">{msg}</div> : null}
        <div className="m14-modal-a">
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

/** Coum14-up that runs once (Quiet: charts draw once, max 320 ms); reduced jumps to the end. */
export function useTicker(target: number, ms: number): number {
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
export function BarFill({ pct, color }: { pct: number; color?: string }) {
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
  return <span ref={ref} className="m14-bar-fill" style={{ width: `${pct}%`, background: color }} aria-hidden="true" />;
}

/* ------------------------------------------------------------------ */
/* The 26 screens                                                      */
/* ------------------------------------------------------------------ */

/* Extra admin primitives ---------------------------------------------------- */

export function Seg({ items, value, onChange }: { items: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="m14-seg" role="tablist">
      {items.map((it) => (
        <button key={it} type="button" role="tab" aria-selected={value === it} className={`m14-seg-i hit-44${value === it ? ' on' : ''}`} onClick={() => onChange(it)}>
          {it}
        </button>
      ))}
    </div>
  );
}

export function Chips({ items, value, onChange }: { items: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="m14-chips">
      {items.map((it) => (
        <button key={it} type="button" className={`m14-chip hit-44${value === it ? ' on' : ''}`} onClick={() => onChange(it)}>
          {it}
        </button>
      ))}
    </div>
  );
}

export function SearchBox({ placeholder }: { placeholder: string }) {
  const [q, setQ] = useState('');
  return (
    <div className="m14-search">
      <Search size={18} aria-hidden="true" />
      <input aria-label={placeholder} placeholder={placeholder} value={q} onChange={(e) => setQ(e.target.value)} />
    </div>
  );
}

export function CheckDot({ on }: { on: boolean }) {
  return (
    <span className={`m14-checkdot${on ? ' on' : ''}`} aria-hidden="true">
      {on ? <Check size={14} strokeWidth={3.2} /> : null}
    </span>
  );
}

export function Radio({ on }: { on: boolean }) {
  return (
    <span className={`m14-radio${on ? ' on' : ''}`} aria-hidden="true">
      {on ? <Check size={13} strokeWidth={3.2} /> : null}
    </span>
  );
}

export function Progress({ pct, tone = 'green', height = 8 }: { pct: number; tone?: 'green' | 'red' | 'blue' | 'orange'; height?: number }) {
  return (
    <span className="m14-progress" style={{ height }} aria-hidden="true">
      <span className={`m14-progress-i ${tone}`} style={{ width: `${pct}%` }} />
    </span>
  );
}
