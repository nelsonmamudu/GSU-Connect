import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import './checkin.css';
import { OverlayPortal } from '../ui/OverlayPortal';


/**
 * The check-in chapter's controls, drawn to the final design.
 *
 * Every size here is the design's own number: a 48px nav bar, 52px rows, a
 * 22px card radius, a 52px button. The app's general primitives are rounder and
 * larger, so these screens carry their own kit rather than being bent into it.
 */

export const Screen: React.FC<{
  /** Design pages with a tab bar leave the app's own bar visible below them. */
  tab?: boolean;
  children: React.ReactNode;
  className?: string;
}> = ({ tab = false, children, className = '' }) => {
  /* The app's tab dock is 96px tall and belongs to the shell, so a page that
     keeps it stops 96px short and the shell's own bar shows through. */
  const box = tab ? 'inset-0 z-[39]' : 'inset-0 z-[60]';
  return (
    <OverlayPortal layer={tab ? 'app' : 'body'}>
      <div className={`ck fixed ${box} flex flex-col bg-[var(--ck-bg)] ${className}`}>
        <div className="ck-scroll relative min-h-0 flex-1">{children}</div>
      </div>
    </OverlayPortal>
  );
};

export const NavBar: React.FC<{
  title?: React.ReactNode;
  left?: React.ReactNode;
  right?: React.ReactNode;
}> = ({ title, left, right }) => (
  <div className="relative flex h-[48px] shrink-0 items-center justify-between px-4">
    <div className="z-10 flex min-w-[70px] items-center justify-start">{left}</div>
    <div className="pointer-events-none absolute inset-x-0 flex flex-col items-center text-center">
      <div className="pointer-events-auto text-[17px] font-semibold leading-tight">{title}</div>
    </div>
    <div className="z-10 flex min-w-[70px] items-center justify-end gap-3">{right}</div>
  </div>
);

export const Back: React.FC<{ label?: string; onClick: () => void; light?: boolean }> = ({
  label = '',
  onClick,
  light = false,
}) => (
  <button type="button" onClick={onClick} className={`hit-44 flex items-center text-[17px] ${light ? 'text-white' : 'ck-acc'}`}>
    <ChevronLeft size={28} strokeWidth={2.6} className="-ml-2" aria-hidden="true" />
    <span className="-ml-0.5">{label}</span>
  </button>
);

export const Tap: React.FC<{
  onClick?: () => void;
  className?: string;
  children: React.ReactNode;
  label?: string;
  disabled?: boolean;
  style?: React.CSSProperties;
}> = ({ onClick, className = '', children, label, disabled, style }) => {
  if (!onClick) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      style={style}
      className={`hit-44 ${className} text-left disabled:opacity-50`}
    >
      {children}
    </button>
  );
};

export const Btn: React.FC<{
  children?: React.ReactNode;
  variant?: 'fill' | 'tint' | 'gray' | 'plain' | 'danger';
  size?: 'lg' | 'md' | 'sm' | 'xs';
  icon?: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
  full?: boolean;
  onClick?: () => void;
  className?: string;
  loading?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit';
}> = ({ children, variant = 'fill', size = 'lg', icon: Icon, full = true, onClick, className = '', loading = false, disabled = false, type = 'button' }) => {
  // xs is 381's state-card pill: one line beside a 15px title at 375.
  const sizes = {
    lg: 'h-[52px] text-[17px] px-6',
    md: 'h-[44px] text-[16px] px-5',
    sm: 'h-[32px] text-[12px] px-2.5 min-[360px]:px-3.5 min-[360px]:text-[14px]',
    xs: 'h-[28px] text-[12px] px-2.5',
  };
  const variants = {
    fill: 'ck-acc-fill',
    tint: 'ck-accsoft ck-acc',
    gray: 'ck-fill ck-label',
    plain: 'ck-acc',
    danger: 'ck-fill ck-red',
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={loading || disabled}
      className={`flex items-center justify-center gap-2 rounded-full font-semibold ${sizes[size]} ${variants[variant]} ${
        full ? 'w-full' : 'w-fit shrink-0'
      } disabled:opacity-60 ${className}`}
    >
      {Icon && <Icon size={size === 'xs' ? 13 : size === 'sm' ? 15 : 20} strokeWidth={2.4} />}
      {children}
    </button>
  );
};

/** Fixed footer: 20px from each side, 34px up (110px when the tab bar shows). */
export const Foot: React.FC<{ tab?: boolean; children: React.ReactNode }> = ({ tab = false, children }) => (
  <div
    className={`pointer-events-none absolute inset-x-5 z-10 space-y-2.5 ${tab ? 'bottom-[110px]' : 'bottom-[34px]'}`}
  >
    <div className="pointer-events-auto space-y-2.5">{children}</div>
  </div>
);

export const Lbl: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`ck-l2 px-6 pb-1.5 pt-5 text-[13px] font-semibold uppercase tracking-wider ${className}`}>
    {children}
  </div>
);

export const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`ck-card overflow-hidden rounded-[22px] ${className}`}>{children}</div>
);

export const Group: React.FC<{ header?: string; children: React.ReactNode }> = ({ header, children }) => (
  <div className="mt-6 px-4">
    {header && <div className="ck-l2 px-4 pb-1.5 text-[13px] uppercase tracking-wide">{header}</div>}
    <Card>{children}</Card>
  </div>
);

export const Row: React.FC<{
  icon?: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
  color?: string;
  title: React.ReactNode;
  sub?: React.ReactNode;
  right?: React.ReactNode;
  chev?: boolean;
  onClick?: () => void;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
}> = ({ icon: Icon, color = 'var(--ck-acc)', title, sub, right, chev, onClick, leading, trailing }) => (
  <Tap
    onClick={onClick}
    className="ck-sep flex min-h-[52px] w-full items-center gap-3 border-t px-4 py-2 first:border-t-0"
  >
    {Icon && (
      <span
        className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] text-white"
        style={{ background: color }}
      >
        <Icon size={18} strokeWidth={2.2} />
      </span>
    )}
    {leading}
    <span className="min-w-0 flex-1">
      <span className="ck-label block truncate text-[17px]">{title}</span>
      {sub && <span className="ck-l2 block truncate text-[13px]">{sub}</span>}
    </span>
    {right && <span className="ck-l2 flex items-center text-[17px]">{right}</span>}
    {trailing}
    {chev && <ChevronRight size={18} className="ck-l3 -mr-1" strokeWidth={2.6} aria-hidden="true" />}
  </Tap>
);

export const Rows: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`ck-card mx-4 overflow-hidden rounded-[22px] ${className}`}>{children}</div>
);

export const Seg: React.FC<{ items: string[]; active?: number; onChange?: (index: number) => void }> = ({
  items,
  active = 0,
  onChange,
}) => (
  <div className="ck-fill flex h-[34px] rounded-full p-[3px]">
    {items.map((label, index) => (
      <button
        key={label}
        type="button"
        onClick={() => onChange?.(index)}
        aria-pressed={index === active}
        className={`flex flex-1 items-center justify-center rounded-full text-[13px] font-semibold transition ${
          index === active ? 'ck-card ck-label shadow-sm' : 'ck-l2'
        }`}
      >
        {label}
      </button>
    ))}
  </div>
);

export const Toggle: React.FC<{ on: boolean; onChange?: (next: boolean) => void; label: string }> = ({
  on,
  onChange,
  label,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    onClick={() => onChange?.(!on)}
    className={`hit-44 relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors ${on ? 'ck-acc-bg' : 'ck-fill2'}`}
  >
    <span
      className={`absolute top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow transition-all ${
        on ? 'left-[22px]' : 'left-[2px]'
      }`}
    />
  </button>
);

export const Progress: React.FC<{ value: number; color?: string; className?: string }> = ({
  value,
  color = 'ck-acc-bg',
  className = '',
}) => (
  <div className={`ck-fill h-[6px] overflow-hidden rounded-full ${className}`}>
    <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
  </div>
);

/** The design's hero: a 104px gradient squircle, then a 26px line and 16px sub. */
export const Hero: React.FC<{
  icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
  title: string;
  sub?: string;
  tone?: 'acc' | 'orange';
}> = ({ icon: Icon, title, sub, tone = 'acc' }) => {
  const tones = {
    acc: 'from-[#2bd68c] to-[#00875a]',
    orange: 'from-[#ffb340] to-[#ff7a00]',
  };
  return (
    <div className="flex flex-col items-center px-8 text-center">
      <div
        className={`flex h-[104px] w-[104px] items-center justify-center rounded-[32px] bg-gradient-to-br ${tones[tone]} text-white shadow-[0_18px_30px_-12px_rgba(0,0,0,0.35)]`}
      >
        <Icon size={52} strokeWidth={1.8} />
      </div>
      <div className="mt-6 text-[26px] font-bold leading-tight tracking-[-0.02em]">{title}</div>
      {sub && <div className="ck-l2 mt-2 text-[16px] leading-snug">{sub}</div>}
    </div>
  );
};

/** The design's alert dims the whole screen: no tab bar shows behind it. */
const AlertScrim: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  useEffect(() => {
    document.body.classList.add('ck-alert-open');
    return () => document.body.classList.remove('ck-alert-open');
  }, []);
  return <OverlayPortal>{children}</OverlayPortal>;
};

export const AlertBox: React.FC<{
  title: string;
  message?: string;
  actions: { label: string; onClick: () => void; danger?: boolean; bold?: boolean }[];
}> = ({ title, message, actions }) => (
  <AlertScrim>
    <div className="ck fixed inset-0 z-[70] flex items-center justify-center bg-black/40">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className="glass-strong w-[290px] overflow-hidden rounded-[30px] text-center"
      >
        <div className="px-5 pb-5 pt-6">
          <div className="text-[17px] font-semibold">{title}</div>
          {message && <div className="ck-label mt-1 text-[14px] leading-snug">{message}</div>}
        </div>
        <div className="flex">
          {actions.map((action, index) => (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className={`ck-sep flex h-[48px] flex-1 items-center justify-center border-t text-[17px] ${
                index > 0 ? 'border-l' : ''
              } ${action.bold ? 'font-semibold' : ''} ${action.danger ? 'ck-red' : 'ck-acc'}`}
            >
              {action.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  </AlertScrim>
);
