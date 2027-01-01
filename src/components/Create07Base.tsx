import React from 'react';
import {
  X, Settings, Timer, Sparkles, SwitchCamera, ChevronLeft, ChevronRight, ChevronDown,
  Download, Pencil, Ghost, MapPin, BarChart3, Clock, Search, RefreshCw, Zap,
  RotateCcw, Volume2, Image as ImageIcon, Check, Play, Plus,
} from 'lucide-react';
import type { AppUser } from '../types';
import { useAndroidBack } from '../lib/backButton';
import { CREATE07_PARENT, type Create07ScreenId } from '../lib/create07Door';

export type Icon = React.ComponentType<{ size?: number; className?: string; strokeWidth?: number; style?: React.CSSProperties; 'aria-hidden'?: boolean | 'true' | 'false' }>;

export interface Api {
  go: (id: Create07ScreenId) => void;
  back: () => void;
  act: (msg: string) => void;
  external: (id: string, title: string) => void;
  user: AppUser;
  roles: string[];
}

export interface Create07ChapterViewProps {
  screen: Create07ScreenId;
  currentUser: AppUser;
  onNavigate: (screen: Create07ScreenId) => void;
  onClose: () => void;
  roles: string[];
  onOpenExternal?: (id: string) => boolean;
}

/* ------------------------------------------------------------------ */
/* Inline SVG glyphs the app's icon set does not carry.                  */
/* These are markup, not CSS: they cost the shared stylesheet nothing.  */
/* ------------------------------------------------------------------ */

const gridPath = 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z';
export const Grid3x3: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d={gridPath} />
  </svg>
);

/** "Aa" — the text-over-photo tool. */
export const TypeGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M4 7V5h16v2M9 19h6M12 5v14" />
  </svg>
);

/** A music note — the music picker tool. */
export const MusicGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M9 18V6l10-2v12" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="16" cy="16" r="3" />
  </svg>
);

/** Crop corners — the crop tool. */
export const CropGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14" />
  </svg>
);

/** @mention — the tag-people tool. */
export const AtGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" />
  </svg>
);

/** Sticker — the sticker tray tool. */
export const StickerGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h9l7-7V5a2 2 0 0 0-2-2z" />
    <path d="M14 21v-5a2 2 0 0 1 2-2h5" />
  </svg>
);

/** Gauge — the Clips speed tool. */
export const GaugeGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />
    <path d="M13.4 10.6 19 5M3.5 18a9 9 0 1 1 17 0" />
  </svg>
);

/** Undo — the draw tool's undo. */
export const UndoGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M3 7v6h6" />
    <path d="M3 13a9 9 0 1 0 3-7.7L3 7" />
  </svg>
);

/** Highlighter — the marker pen. */
export const HighlighterGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M9 11l-4 4v4h4l4-4M14 6l4 4M11 9l4 4" />
    <path d="M19 3l2 2-7 7-2-2z" />
  </svg>
);

/** Brush — the neon pen. */
export const BrushGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M9.5 14.5 18 6a2 2 0 0 0-3-3l-8.5 8.5" />
    <path d="M7 14c-2 0-3 1-3 3 2 0 3-1 3-3M14 4l6 6" />
  </svg>
);

/** Eraser. */
export const EraserGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M3 17l6-6 7 7-4 4H5a2 2 0 0 1-2-2z" />
    <path d="M11 11l7-7a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3l-7 7" />
  </svg>
);

/** Scissors — the Clips trim tool. */
export const ScissorsGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <circle cx="6" cy="6" r="3" />
    <circle cx="6" cy="18" r="3" />
    <path d="M20 4 8.5 15.5M14.5 14.5 20 20M8.5 8.5l5 5" />
  </svg>
);

/** A smiling face — the sticker/emoji tool. */
export const FaceGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8 14s1.5 2 4 2 4-2 4-2" />
    <path d="M9 9h.01M15 9h.01" />
  </svg>
);

/** A question-mark circle — the question sticker. */
export const QuestionGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4M12 17h.01" />
  </svg>
);

/** A simple image-grid — the gallery / photos tool. */
export const ImagesGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="m21 16-5-5-9 9" />
  </svg>
);


const PHOTOS = [5, 7, 8, 6, 11, 12, 3, 1, 6, 4, 9, 2];

export function photoUrl(n: number): string {
  return `/photos/p${PHOTOS[n % PHOTOS.length]}.jpg`;
}

/* ------------------------------------------------------------------ */
/* Shared primitives                                                    */
/* ------------------------------------------------------------------ */

/** The viewfinder photo. The design's own asset — never `getUserMedia`. */
export function CamBg({ n = 6, className = '', style }: { n?: number; className?: string; style?: React.CSSProperties }) {
  return <div className={`c07-cam ${className}`} style={{ backgroundImage: `url(${photoUrl(n)})`, ...style }} aria-hidden="true" />;
}

/** A glass circle button — the camera's chrome. */
export function CircleBtn({
  icon: Ic, size = 42, tone = 'glass', onClick, label, className = '',
}: {
  icon: Icon; size?: number; tone?: 'glass'; onClick?: () => void; label?: string; className?: string;
}) {
  return (
    <button
      type="button"
      className={`c07-glass hit-44 ${className}`}
      aria-label={label}
      onClick={onClick}
      style={{ width: size, height: size }}
    >
      <Ic size={Math.round(size * 0.5)} />
    </button>
  );
}

/** A small avatar chip for the destination pills. */
export function Avatar({ n = 1, size = 26 }: { n?: number; size?: number }) {
  const grads = [
    'linear-gradient(135deg,#5b8def,#2f5bd3)',
    'linear-gradient(135deg,#f2994a,#eb5757)',
    'linear-gradient(135deg,#27ae60,#0e7a45)',
    'linear-gradient(135deg,#9b51e0,#5b2ea6)',
  ];
  return (
    <span
      className="c07-avatar"
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42), background: grads[n % grads.length] }}
    >
      {String.fromCharCode(65 + (n % 26))}
    </span>
  );
}

/** A bottom sheet over the camera (stickers, music, crop toolbar). */
export function Sheet({
  title, children, onClose, h = 620,
}: {
  title?: string; children: React.ReactNode; onClose?: () => void; h?: number;
}) {
  return (
    <div className="c07-sheet">
      <div className="c07-sheet-scrim" onClick={onClose} />
      <div className="c07-sheet-card" style={{ height: h }} role="dialog" aria-label={title}>
        <div className="c07-sheet-grab" />
        {title && (
          <div className="c07-sheet-head">
            {title}
            {onClose && (
              <button type="button" className="c07-glass c07-sheet-close hit-44" style={{ width: 32, height: 32 }} aria-label="Close" onClick={onClose}>
                <X size={18} />
              </button>
            )}
          </div>
        )}
        <div className="c07-sheet-body">{children}</div>
      </div>
    </div>
  );
}

/** A search field. */
export function SearchField({ placeholder, icon: Ic = Search }: { placeholder: string; icon?: Icon }) {
  return (
    <div className="c07-search">
      <Ic size={17} />
      {placeholder}
    </div>
  );
}

/** A round button (Next / Publish / Share). */
export function Btn({
  children, variant = 'white', size = 'sm', onClick, className = '',
}: {
  children: React.ReactNode; variant?: 'white' | 'glass'; size?: 'sm' | 'md'; onClick?: () => void; className?: string;
}) {
  return (
    <button
      type="button"
      className={`c07-btn hit-44 ${variant} ${size} ${className}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/** The chapter's Android-back wiring: step the chapter's own stack. */
export function useCreate07Back(onBack: () => void) {
  useAndroidBack(true, () => {
    onBack();
    return true;
  });
}

/** Read the parent of a screen from the door map. */
export function parentOf(id: Create07ScreenId): Create07ScreenId | null {
  return CREATE07_PARENT[id] ?? null;
}

