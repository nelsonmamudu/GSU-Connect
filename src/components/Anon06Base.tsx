import React from 'react';
import {
  BarChart3,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Flag,
  Flame,
  Ghost,
  HandHeart,
  Heart,
  HeartPulse,
  Hourglass,
  Image as ImageIcon,
  Info,
  Link2,
  Lock,
  LockKeyhole,
  MapPin,
  MessageCircle,
  Mic,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  Reply,
  Search,
  Send,
  Share,
  ShieldAlert,
  SmilePlus,
  Sparkles,
  ThumbsUp,
  Trash2,
  TrendingUp,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { toMillis, type AppUser, type CampusConfession } from '../types';

export type Anon06Api = {
  go: (id: import('../lib/anonDoor').Anon06ScreenId) => void;
  back: () => void;
  act: (msg: string) => void;
  notifs: () => void;
  user: AppUser | null;
  posts: AnonPost[];
  mine: CampusConfession[];
};

export type AnonPost = {
  id: string;
  text: string;
  label: string;
  time: string;
  fire: string;
  laugh: string;
  skull: string;
  comments: string;
  hot?: boolean;
};

/* ------------------------------------------------------------------ */
/* Glyphs this chapter draws where the repo set has no matching icon   */
/* ------------------------------------------------------------------ */

export function TrendingDownGlyph({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 7l6 6 4-4 8 8" />
      <path d="M21 11v6h-6" />
    </svg>
  );
}

export function MinusGlyph({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <path d="M5 12h14" />
    </svg>
  );
}

export function MessageCircleMoreGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 18.5A8.5 8.5 0 1 1 12 20c-1.6 0-3.1-.4-4.4-1.2L4 20l1.3-3.3A8.4 8.4 0 0 1 3.5 12" />
      <circle cx="8.5" cy="12" r=".6" fill="currentColor" />
      <circle cx="12" cy="12" r=".6" fill="currentColor" />
      <circle cx="15.5" cy="12" r=".6" fill="currentColor" />
    </svg>
  );
}

export function MessageCircleOffGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.5 12a8.5 8.5 0 0 1-12.3 7.6L4 20l1.2-3.9A8.5 8.5 0 0 1 12 3.5c4.7 0 8.5 3.8 8.5 8.5z" />
      <path d="M3 3l18 18" />
    </svg>
  );
}

export function InboxGlyph({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 13l3-8h12l3 8v6H3z" />
      <path d="M3 13h5l1.5 2.5h5L16 13h5" />
    </svg>
  );
}

export function PauseCircleGlyph({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 8.5v7M14.5 8.5v7" />
    </svg>
  );
}

export function HashGlyph({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M9 4L7 20M17 4l-2 16M4 9h16M3 15h16" />
    </svg>
  );
}

export function PollGlyph({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M5 20V11M12 20V4M19 20v-6" />
    </svg>
  );
}

export function SkullGlyph({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3a7.5 7.5 0 0 0-7.5 7.5c0 2.6 1.2 4.3 2.5 5.4V19a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-3.1c1.3-1.1 2.5-2.8 2.5-5.4A7.5 7.5 0 0 0 12 3z" />
      <circle cx="9" cy="11" r="1.2" fill="currentColor" />
      <circle cx="15" cy="11" r="1.2" fill="currentColor" />
      <path d="M10.5 19v-2M13.5 19v-2" />
    </svg>
  );
}

export function GavelGlyph({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13 4l7 7M10 7l7 7M12 2l8 8M8 12l-5 5 3 3 5-5M14 10l-6 6" />
      <path d="M3 21h10" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Shared pieces                                                      */
/* ------------------------------------------------------------------ */

export function Tap({ children, onClick, className = '', style, label }: { children: React.ReactNode; onClick?: () => void; className?: string; style?: React.CSSProperties; label?: string }) {
  return (
    <button type="button" className={`c06-tap hit-44 ${className}`} style={style} onClick={onClick} aria-label={label}>
      {children}
    </button>
  );
}

export function Page({ children, tab, dark, style, className }: { children: React.ReactNode; tab?: boolean; dark?: boolean; style?: React.CSSProperties; className?: string }) {
  return (
    <div className={`c06-page${tab ? ' c06-tab' : ''}${dark ? ' c06-dark' : ''}${className ? ` ${className}` : ''}`} style={style}>
      {children}
    </div>
  );
}

export function Nav({ title, backLabel, onBack, right, left }: { title?: string; backLabel?: string; onBack?: () => void; right?: React.ReactNode; left?: React.ReactNode }) {
  return (
    <div className="c06-nav">
      <div className="c06-nav-l">
        {left ?? (
          <button type="button" className="c06-back hit-44" aria-label="Back" onClick={onBack}>
            <ChevronLeft size={28} strokeWidth={2.6} aria-hidden="true" />
            {backLabel || null}
          </button>
        )}
      </div>
      <div className="c06-nav-c" aria-hidden="true">
        <div className="c06-nav-t">{title}</div>
      </div>
      <div className="c06-nav-r">{right}</div>
    </div>
  );
}

export function LargeTitle({ children, sub, right }: { children: React.ReactNode; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="c06-large">
      <div>
        <div className="c06-large-t">{children}</div>
        {sub ? <div className="c06-large-s">{sub}</div> : null}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 4 }}>{right}</div>
    </div>
  );
}

export function CircleBtn({ icon: IconComp, onClick, label }: { icon: React.ComponentType<{ size?: number; 'aria-hidden'?: boolean | 'true' }>; onClick?: () => void; label: string }) {
  return (
    <button type="button" className="c06-circle hit-44" aria-label={label} onClick={onClick}>
      <IconComp size={19} aria-hidden="true" />
    </button>
  );
}

export function Btn({
  children,
  variant = 'fill',
  size,
  onClick,
  icon: IconComp,
  className = '',
}: {
  children: React.ReactNode;
  variant?: 'fill' | 'tint' | 'gray' | 'plain' | 'white';
  size?: 'sm';
  onClick?: () => void;
  icon?: React.ComponentType<{ size?: number }>;
  className?: string;
}) {
  return (
    <button type="button" className={`c06-btn hit-44 ${variant}${size === 'sm' ? ' sm' : ''} ${className}`} onClick={onClick}>
      {IconComp ? <IconComp size={20} /> : null}
      {children}
    </button>
  );
}

export function Row({
  icon: IconComp,
  tone,
  title,
  sub,
  right,
  chev,
  onClick,
  danger,
}: {
  icon?: React.ComponentType<{ size?: number; 'aria-hidden'?: boolean | 'true' }>;
  tone?: string;
  title: string;
  sub?: string;
  right?: React.ReactNode;
  chev?: boolean;
  onClick?: () => void;
  danger?: boolean;
}) {
  return (
    <button type="button" className="c06-row hit-44" onClick={onClick}>
      {IconComp ? (
        <span className="c06-row-ico" style={{ background: tone || 'var(--a-fill)', color: tone ? '#fff' : 'var(--a-ink)' }}>
          <IconComp size={18} aria-hidden="true" />
        </span>
      ) : null}
      <span className="c06-row-b">
        <span className="c06-row-t" style={danger ? { color: 'var(--a-red)' } : undefined}>{title}</span>
        {sub ? <span className="c06-row-s">{sub}</span> : null}
      </span>
      {right}
      {chev ? <ChevronRight className="c06-chev" size={18} aria-hidden="true" /> : null}
    </button>
  );
}

export function Rows({ children, style, className }: { children: React.ReactNode; style?: React.CSSProperties; className?: string }) {
  return <div className={`c06-rows${className ? ` ${className}` : ''}`} style={style}>{children}</div>;
}

export function Note({ icon: IconComp = Info, tone = 'indigo', children, style }: { icon?: React.ComponentType<{ size?: number }>; tone?: 'red' | 'indigo' | 'blue'; children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div className={`c06-note ${tone}`} style={style}>
      <IconComp size={18} />
      <div>{children}</div>
    </div>
  );
}

export function AnonAvatar({ size = 44 }: { size?: number }) {
  return (
    <span className="c06-av" style={{ width: size, height: size }} aria-hidden="true">
      <Ghost size={Math.round(size * 0.5)} strokeWidth={2.2} />
    </span>
  );
}

export function PulseCard({
  post,
  compact,
  hot,
  onClick,
  onMenu,
  blur,
  showComments = true,
}: {
  post: AnonPost;
  compact?: boolean;
  hot?: boolean;
  onClick?: () => void;
  onMenu?: () => void;
  blur?: boolean;
  showComments?: boolean;
}) {
  return (
    <div style={{ padding: '8px 12px' }}>
      <div
        className="c06-pulse"
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onClick={onClick}
        onKeyDown={(e) => {
          if (onClick && (e.key === 'Enter' || e.key === ' ')) onClick();
        }}
        style={onClick ? { cursor: 'pointer' } : undefined}
      >
        <span className="c06-pulse-dots" aria-hidden="true" />
        <Ghost className="c06-pulse-wm" size={190} strokeWidth={1} aria-hidden="true" />
        <div className="c06-pulse-in">
          <div className="c06-pulse-top">
            <span className="c06-abadge">
              <Ghost size={14} strokeWidth={2.2} aria-hidden="true" /> Anonymous
            </span>
            {hot ? (
              <span className="c06-hot">
                <Flame size={11} fill="currentColor" aria-hidden="true" /> Hot
              </span>
            ) : null}
            <span className="c06-pulse-meta">
              {post.label}  ·  {post.time}
            </span>
            {onMenu ? (
              <button
                type="button"
                className="hit-44"
                aria-label="Post menu"
                onClick={(e) => {
                  e.stopPropagation();
                  onMenu();
                }}
                style={{ border: 0, background: 'none', padding: 0, color: 'rgba(255,255,255,0.6)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: 32, minHeight: 44, marginRight: -8 }}
              >
                <MoreHorizontal size={20} aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <div style={{ position: 'relative', marginTop: 16 }}>
            <span className="c06-quote" aria-hidden="true">“</span>
            {blur ? (
              <>
                <div className="c06-hide c06-pulse-text sm" style={{ marginTop: 0 }}>{post.text}</div>
                <button type="button" className="c06-reveal hit-44" onClick={onClick} style={{ top: '50%' }}>
                  <EyeOff size={20} aria-hidden="true" />
                  <span style={{ marginTop: 4, fontSize: 14, fontWeight: 600 }}>Hidden: may be sensitive</span>
                  <span style={{ fontSize: 12.5, color: '#a9a2ff' }}>Show anyway</span>
                </button>
              </>
            ) : (
              <div className={`c06-pulse-text${compact ? ' sm' : ''}`} style={{ marginTop: 0 }}>{post.text}</div>
            )}
          </div>
          <div className="c06-pulse-react">
            <span className="c06-react">
              <Flame size={16} aria-hidden="true" />
              {post.fire}
            </span>
            <span className="c06-react">
              <SmilePlus size={16} aria-hidden="true" />
              {post.laugh}
            </span>
            <span className="c06-react">
              <SkullGlyph size={16} />
              {post.skull}
            </span>
            {showComments ? (
              <span className="c06-pulse-c">
                <MessageCircle size={18} aria-hidden="true" />
                {post.comments}
              </span>
            ) : null}
          </div>
          <div className="c06-pulse-foot">
            <LockKeyhole size={12} aria-hidden="true" /> Hidden from students  ·  disappears in 7 days
          </div>
        </div>
      </div>
    </div>
  );
}

export function GhostRows() {
  return (
    <div className="c06-ghost" aria-hidden="true">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="c06-ghost-r">
          <div className="c06-sk" style={{ width: 46, height: 46, borderRadius: 999 }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="c06-sk" style={{ height: 12, width: '66%' }} />
            <div className="c06-sk" style={{ height: 12, width: '45%' }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Sheet({ children, title, dark, onClose, close }: { children: React.ReactNode; title?: string; dark?: boolean; onClose?: () => void; close?: boolean }) {
  return (
    <div className={`c06-sheet-wrap${dark ? ' c06-dark' : ''}`}>
      <button type="button" className="c06-dim hit-44" aria-label="Close" onClick={onClose} />
      <div className="c06-sheet">
        <div className="c06-grab" aria-hidden="true" />
        {title || close ? (
          <div className="c06-sheet-head">
            {title}
            {close ? (
              <button type="button" className="c06-sheet-x hit-44" aria-label="Close" onClick={onClose}>
                <X size={16} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}
        <div className="c06-sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function AlertBox({ title, msg, actions, dark, onClose }: { title: string; msg?: string; actions: Array<{ t: string; danger?: boolean; bold?: boolean; onPick?: () => void }>; dark?: boolean; onClose?: () => void }) {
  return (
    <div className={`c06-alert-wrap${dark ? ' c06-dark' : ''}`}>
      <button type="button" className="c06-dim hit-44" aria-label="Close" onClick={onClose} />
      <div className="c06-alert" role="alertdialog" aria-label={title} style={{ position: 'relative' }}>
        <div className="c06-alert-b">
          <div className="c06-alert-t">{title}</div>
          {msg ? <div className="c06-alert-m">{msg}</div> : null}
        </div>
        <div className="c06-alert-acts">
          {actions.map((a) => (
            <button key={a.t} type="button" className={`hit-44${a.danger ? ' danger' : ''}${a.bold ? ' bold' : ''}`} onClick={a.onPick}>
              {a.t}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Frame fixtures (logged in the chapter README)                      */
/* ------------------------------------------------------------------ */

export const FRAME_POSTS: AnonPost[] = [
  { id: 'frame-jollof', text: 'Lowkey the cafeteria jollof on Thursdays is the reason I come to school.', label: 'Law', time: '3m', fire: '402', laugh: '211', skull: '41', comments: '36', hot: true },
  { id: 'frame-lecturer', text: 'Lecturer said ‘this will not come out’ and then it came out. Why do they do this to us', label: 'Computer Science', time: '12m', fire: '88', laugh: '301', skull: '120', comments: '36' },
  { id: 'frame-8am', text: 'Unpopular opinion: 8am classes should be illegal.', label: 'Nursing', time: '25m', fire: '214', laugh: '98', skull: '41', comments: '36' },
  { id: 'frame-burna', text: 'Whoever keeps playing Burna Boy at the library 3rd floor, we love you.', label: 'Law', time: '2d', fire: '214', laugh: '98', skull: '41', comments: '36' },
  { id: 'frame-timetable', text: 'Why is the CSC 301 timetable always 8 AM?', label: 'Computer Science', time: '5h', fire: '31', laugh: '12', skull: '4', comments: '9' },
  { id: 'frame-hostel', text: 'Please can the generator be fixed in Hostel B before exams.', label: 'Hostels', time: '1h', fire: '214', laugh: '98', skull: '41', comments: '36' },
];

export const FIXTURE_REACTIONS = { fire: '403', laugh: '98', skull: '41' };

const HUE: Record<string, string> = {
  Law: '#5856d6',
  'Computer Science': '#0a84ff',
  Science: '#5856d6',
  Nursing: '#ff2d55',
  Hostels: '#f5a300',
  Confession: '#5856d6',
  'Lecture Hall': '#5856d6',
  'Campus Gist': '#5856d6',
  Shoutout: '#5856d6',
};

export function pulsePostFromRow(row: CampusConfession, index: number): AnonPost {
  const label = row.category || 'Campus';
  const parsed = row.createdAt ? toMillis(row.createdAt, 0) : 0;
  const created = parsed || Date.now() - 12 * 60000;
  const mins = Math.max(1, Math.round((Date.now() - created) / 60000));
  const time = mins < 60 ? `${mins}m` : mins < 1440 ? `${Math.round(mins / 60)}h` : `${Math.round(mins / 1440)}d`;
  return {
    id: row.id,
    text: row.text || 'Anonymous post',
    label,
    time,
    fire: String(row.upvoteCount || 0),
    laugh: '0',
    skull: '0',
    comments: '0',
    hot: index === 0,
  };
}

export function avatarTone(label: string): string {
  return HUE[label] || '#5856d6';
}

export { BarChart3, Bookmark, Hourglass, Check, Clock, Copy, Eye, EyeOff, Flag, Flame, Ghost, HandHeart, Heart, HeartPulse, ImageIcon, Info, Link2, Lock, LockKeyhole, MapPin, MessageCircle, Mic, MoreHorizontal, Pause, Play, Plus, Reply, Search, Send, Share, ShieldAlert, SmilePlus, Sparkles, ThumbsUp, Trash2, TrendingUp, Upload, X, XCircle };
