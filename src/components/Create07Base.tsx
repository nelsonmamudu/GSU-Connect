import React from 'react';
import { X, Search } from 'lucide-react';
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

/* ------------------------------------------------------------------ */
/* Glyphs the app's icon set maps to the wrong shape. The design uses   */
/* real lucide-react; the app's `final.tsx` alias carries sparkle for  */
/* Zap, repeat for SwitchCamera / RotateCcw, gear for Settings, so    */
/* the chapter draws the design's own paths inline.                    */
/* ------------------------------------------------------------------ */

/** Lightning bolt — the design's `Zap` (the app's Zap is a sparkle). */
export const BoltGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="currentColor" stroke="none"
    aria-hidden="true" {...p}>
    <path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z" />
  </svg>
);

/** Sliders — the design's `Settings2` (the app's Settings is a gear). */
export const SlidersGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M14 17H5" />
    <path d="M19 7h-9" />
    <circle cx="17" cy="17" r="3" />
    <circle cx="7" cy="7" r="3" />
  </svg>
);

/** Camera with rotate arrows — the design's `SwitchCamera` (the app's is repeat). */
export const FlipCameraGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M11 19H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" />
    <path d="M13 5h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-5" />
    <circle cx="12" cy="12" r="3" />
    <path d="m18 22-3-3 3-3" />
    <path d="m6 2 3 3-3 3" />
  </svg>
);

/** A single counter-clockwise rotate arrow — the design's `RotateCcw`. */
export const RotateArrowGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

/** A camera with an X inside it — the Clips recorder's delete control. */
export const CameraXGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <path d="M9 11.5l6 6M15 11.5l-6 6" />
  </svg>
);

/** A list with a check — the sticker tray's Poll chip. */
export const ListCheckGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M16 5H3" />
    <path d="M16 12H3" />
    <path d="M11 19H3" />
    <path d="m15 18 2 2 4-4" />
  </svg>
);

/** Plain list glyph — a left vertical bar with three horizontal lines, no tick.
 *  Used for the Poll tile on the create-menu (design shows a plain list). */
export const ListGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M4 5h16" />
    <path d="M4 12h16" />
    <path d="M4 19h10" />
    <path d="M3 4v16" />
  </svg>
);

/* ------------------------------------------------------------------ */
/* Glyphs for Pass 2 (rows 170–185). The app's icon set does not carry */
/* these lucide shapes, so each is drawn inline from the design's own  */
/* lucide-react paths (v0.546.0). Markup, not CSS: the shared sheet    */
/* pays nothing for them.                                              */
/* ------------------------------------------------------------------ */

/** Comment-off — the 'Turn off comments' row on create-share. */
export const MessageCircleOffGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="m2 2 20 20" />
    <path d="M4.93 4.929a10 10 0 0 0-1.938 11.412 2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 0 0 11.302-1.989" />
    <path d="M8.35 2.69A10 10 0 0 1 21.3 15.65" />
  </svg>
);

/** Palette — the meme editor's Colour tool. */
export const PaletteGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z" />
    <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
    <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
    <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
    <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
  </svg>
);

/** Arrow-up-right — the meme editor's Size tool. */
export const AArrowUpGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="m14 11 4-4 4 4" />
    <path d="M18 16V7" />
    <path d="m2 16 4.039-9.69a.5.5 0 0 1 .923 0L11 16" />
    <path d="M3.304 13h6.392" />
  </svg>
);

/** Cloud-off — the 'Upload failed' card. */
export const CloudOffGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M10.94 5.274A7 7 0 0 1 15.71 10h1.79a4.5 4.5 0 0 1 4.222 6.057" />
    <path d="M18.796 18.81A4.5 4.5 0 0 1 17.5 19H9A7 7 0 0 1 5.79 5.78" />
    <path d="m2 2 20 20" />
  </svg>
);

/** File-warning — the 'File is too big' card. */
export const FileWarningGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </svg>
);

/** User-round-check — the 'Choose people…' row on moment-audience. */
export const UserRoundCheckGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M2 21a8 8 0 0 1 13.292-6" />
    <circle cx="10" cy="8" r="5" />
    <path d="m16 19 2 2 4-4" />
  </svg>
);

/** Venetian mask — the 'Post anonymously' banner on details-anon-on. */
export const VenetianMaskGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M18 11c-1.5 0-2.5.5-3 2" />
    <path d="M4 6a2 2 0 0 0-2 2v4a5 5 0 0 0 5 5 8 8 0 0 1 5 2 8 8 0 0 1 5-2 5 5 0 0 0 5-5V8a2 2 0 0 0-2-2h-3a8 8 0 0 0-5 2 8 8 0 0 0-5-2z" />
    <path d="M6 11c1.5 0 2.5.5 3 2" />
  </svg>
);

/** Audio lines — the 'Mask my voice' row on voice-review. */
export const AudioLinesGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M2 10v3" />
    <path d="M6 6v11" />
    <path d="M10 3v18" />
    <path d="M14 8v7" />
    <path d="M18 5v13" />
    <path d="M22 10v3" />
  </svg>
);

/** Arrow-left-right — the quick-poll 'Swap' button. */
export const ArrowLeftRightGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M8 3 4 7l4 4" />
    <path d="M4 7h16" />
    <path d="m16 21 4-4-4-4" />
    <path d="M20 17H4" />
  </svg>
);

/* ------------------------------------------------------------------ */
/* Pass 3 · inline glyphs the design names but the app's icon set      */
/* does not carry. Drawn as markup (like the Pass 1/2 glyphs), so they */
/* cost the shared stylesheet nothing.                                 */
/* ------------------------------------------------------------------ */

/** Clapperboard — the Clip composer (P#194, P#193). */
export const ClapperboardGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M3 9.5h18a1 1 0 0 1 1 1v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7a1 1 0 0 1 1-1Z" />
    <path d="m3.5 7 2.5-3.5M9.5 7l2.5-3.5M15.5 7l2.5-3.5M3 9.5 5.5 6M9 9.5 11.5 6M15 9.5 17.5 6" />
  </svg>
);

/** A laughing face — the Meme composer (P#194). */
export const LaughGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 14c1.5 2.5 4.5 3.5 6.5 1.5" />
    <path d="M8.5 9.5h.01M15.5 9.5h.01" />
  </svg>
);

/** A calendar with a plus — "Create an event" (P#194). */
export const CalendarPlusGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <rect x="3" y="4.5" width="18" height="16" rx="2.5" />
    <path d="M3 9h18M8 2.5v4M16 2.5v4" />
    <path d="M12 13v4M10 15h4" />
  </svg>
);

/** A file with an up arrow — "Share a file" (P#194). */
export const FileUpGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3.5V8h4.5" />
    <path d="m12 12.5-2-2.5h4" />
    <path d="M12 12.5v4" />
  </svg>
);

/** A dashed circle — the Moment composer (P#193). */
export const CircleDashedGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" aria-hidden="true" {...p}>
    <circle cx="12" cy="12" r="8.5" strokeDasharray="2 3.2" />
  </svg>
);

/** A circle with a plus — "Add option" (P#187). */
export const CirclePlusGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" aria-hidden="true" {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 8.5v7M8.5 12h7" />
  </svg>
);

/** A circle with a minus — "Remove option" (P#187). */
export const CircleMinusGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" aria-hidden="true" {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M8.5 12h7" />
  </svg>
);

/** A vertical grip — the poll option drag handle (P#187). */
export const GripVerticalGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" aria-hidden="true" {...p}>
    <path d="M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01" />
  </svg>
);

/** A wand — the voice-mask toggle (P#188). */
export const WandGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="m4 20 12-12" />
    <path d="M16 4l4 4-3 1-4-4z" />
    <path d="m14 6 1.5-1.5M11 9.5 9.5 11M6 14l-1.5 1.5M18 14l1.5 1.5" />
  </svg>
);

/** The GSU Connect app mark: a graduation-cap-style glyph for the header logo. */
export const LogoGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M22 10L12 5 2 10l10 5 10-5z" />
    <path d="M6 12v5c0 1.1 2.7 3 6 3s6-1.9 6-3v-5" />
    <path d="M22 10v6" />
  </svg>
);

/** The Registry crest: a white museum-with-columns glyph on the orange ring. */
export const CrestGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M2 10L12 3l10 7z" />
    <path d="M5 10v11M9 10v11M15 10v11M19 10v11" />
    <path d="M3 21h18" />
  </svg>
);

/** Bar chart: three bars on a baseline, for the Poll tile. */
export const BarChartGlyph: Icon = (p) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 24} height={p.size ?? 24} fill="none" stroke="currentColor"
    strokeWidth={p.strokeWidth ?? 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M3 21h18" />
    <rect x="5" y="11" width="3.5" height="7" rx="1" fill="currentColor" stroke="none" />
    <rect x="10.25" y="7" width="3.5" height="11" rx="1" fill="currentColor" stroke="none" />
    <rect x="15.5" y="4" width="3.5" height="14" rx="1" fill="currentColor" stroke="none" />
  </svg>
);

/* ------------------------------------------------------------------ */
/* The text cursor: the design draws a small vertical "NOTES" tag      */
/* right after the typed line. The capture has no emoji font, so the   */
/* emoji glyph that stood there rendered as a tofu box; the tag is     */
/* drawn as markup instead.                                            */
/* ------------------------------------------------------------------ */

export function NotesTag({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <span
      className={`c07-notes-tag ${className}`}
      style={style}
      aria-hidden="true"
    >NOTES</span>
  );
}

/* ------------------------------------------------------------------ */
/* Sticker drawings. The design's sticker tiles are emoji glyphs; the  */
/* capture has no emoji font, so they rendered as tofu. Each tile is   */
/* drawn as its own markup, matching the design's sticker content.    */
/* ------------------------------------------------------------------ */

export const StickerFire: Icon = (p) => (
  <svg viewBox="0 0 48 48" width={p.size ?? 34} height={p.size ?? 34} aria-hidden="true" {...p}>
    <path d="M24 4c4 6 12 9 12 18 0 4-2 7-4 9 1-3 0-6-2-8-1 4-4 6-6 8 1-5-2-10-5-15-2 5-6 8-5 14 0 7 5 12 5 12s4-3 6-9c2-4 1-8-1-12-2 3-5 5-8 5 0-5 3-10 5-15z" fill="#ff6b35" />
    <path d="M24 14c2 3 6 5 6 10 0 2-1 3-2 4 0-2 0-3-1-4-1 2-3 3-4 4 0-3-2-6-3-9 0 0 2 1 3 2z" fill="#ffb347" />
  </svg>
);

export const StickerLaugh: Icon = (p) => (
  <svg viewBox="0 0 48 48" width={p.size ?? 34} height={p.size ?? 34} aria-hidden="true" {...p}>
    <circle cx="24" cy="24" r="20" fill="#ffd60a" />
    <path d="M15 19c1-2 3-3 5-3" stroke="#000" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <path d="M28 19c1-2 3-3 5-3" stroke="#000" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <path d="M14 26c3 6 7 9 10 9s7-3 10-9" stroke="#000" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    <circle cx="17" cy="22" r="2" fill="#000" />
    <circle cx="31" cy="22" r="2" fill="#000" />
  </svg>
);

export const StickerGrad: Icon = (p) => (
  <svg viewBox="0 0 48 48" width={p.size ?? 34} height={p.size ?? 34} aria-hidden="true" {...p}>
    <path d="M4 18 24 10l20 8-20 8z" fill="#0a84ff" />
    <path d="M12 22v9c0 2 5 4 12 4s12-2 12-4v-9" fill="#5856d6" />
    <path d="M40 18v9" stroke="#0a84ff" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="40" cy="29" r="2.4" fill="#ffd60a" />
  </svg>
);

export const StickerBooks: Icon = (p) => (
  <svg viewBox="0 0 48 48" width={p.size ?? 34} height={p.size ?? 34} aria-hidden="true" {...p}>
    <path d="M6 12c4-1 8-1 12 1v22c-4-2-8-2-12-1z" fill="#30d158" />
    <path d="M42 12c-4-1-8-1-12 1v22c4-2 8-2 12-1z" fill="#ff9500" />
    <path d="M18 13c4-1 8-1 12 1v22c-4-2-8-2-12-1z" fill="#bf5af2" />
    <path d="M10 16h6M10 20h6M32 16h6M32 20h6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const StickerHeart: Icon = (p) => (
  <svg viewBox="0 0 48 48" width={p.size ?? 34} height={p.size ?? 34} aria-hidden="true" {...p}>
    <path d="M24 42s-14-8-14-19a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 11-14 19-14 19z" fill="#ff375f" />
  </svg>
);

export const StickerHands: Icon = (p) => (
  <svg viewBox="0 0 48 48" width={p.size ?? 34} height={p.size ?? 34} aria-hidden="true" {...p}>
    <circle cx="24" cy="24" r="20" fill="#2bd68c" />
    <path d="M14 22c2-4 5-5 8-4M34 22c-2-4-5-5-8-4" stroke="#000" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <path d="M16 30c4 3 12 3 16 0" stroke="#000" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    <circle cx="19" cy="20" r="2" fill="#000" />
    <circle cx="29" cy="20" r="2" fill="#000" />
  </svg>
);

export const StickerCry: Icon = (p) => (
  <svg viewBox="0 0 48 48" width={p.size ?? 34} height={p.size ?? 34} aria-hidden="true" {...p}>
    <circle cx="24" cy="24" r="20" fill="#5ac8fa" />
    <path d="M16 19c2-2 4-2 6 0M26 19c2-2 4-2 6 0" stroke="#000" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <path d="M17 30c2-3 4-3 7 0M24 30c3 3 5 3 7 0" stroke="#000" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <path d="M17 34v4M31 34v4" stroke="#0a84ff" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

export const StickerSparkle: Icon = (p) => (
  <svg viewBox="0 0 48 48" width={p.size ?? 34} height={p.size ?? 34} aria-hidden="true" {...p}>
    <path d="M24 6c2 7 5 10 12 12-7 2-10 5-12 12-2-7-5-10-12-12 7-2 10-5 12-12z" fill="#ffd60a" />
    <path d="M36 28c1 2 2 3 4 4-2 1-3 2-4 4-1-2-2-3-4-4 2-1 3-2 4-4z" fill="#fff" />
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

/** A small photo avatar with a green ring — the design's `ring="moment"` avatar. */
export function Avatar({ n = 1, size = 26 }: { n?: number; size?: number }) {
  const pad = Math.max(1.5, Math.round(size * 0.14));
  const total = size + pad * 2;
  return (
    <span
      className="c07-avatar"
      aria-hidden="true"
      style={{ width: total, height: total, display: 'inline-flex' }}
    >
      <span style={{ width: total, height: total, borderRadius: 9999, padding: pad, background: '#2bd68c', display: 'inline-flex' }}>
        <span
          style={{
            width: size, height: size, borderRadius: 9999, overflow: 'hidden', flexShrink: 0,
            backgroundImage: `url(${photoUrl(n)})`, backgroundSize: 'cover', backgroundPosition: 'center',
          }}
        />
      </span>
    </span>
  );
}

/** A bottom sheet over the camera (stickers, music, crop toolbar). */
export function Sheet({
  title, children, onClose, h = 620, close = true, tone = 'dark',
}: {
  title?: string; children: React.ReactNode; onClose?: () => void; h?: number; close?: boolean; tone?: 'dark' | 'light';
}) {
  return (
    <div className={`c07-sheet ${tone === 'light' ? 'c07-sheet-light' : ''}`}>
      <div className="c07-sheet-scrim" onClick={onClose} />
      <div className="c07-sheet-card" style={{ height: `min(${h}px, 72vh)` }} role="dialog" aria-label={title}>
        <div className="c07-sheet-grab" />
        {title && (
          <div className="c07-sheet-head">
            {title}
            {onClose && close && (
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

/** A search field. `tone: 'theme'` paints the light grey page-level field. */
export function SearchField({ placeholder, icon: Ic = Search, tone }: { placeholder: string; icon?: Icon; tone?: 'theme' }) {
  return (
    <div className={`c07-search${tone === 'theme' ? ' theme' : ''}`}>
      <Ic size={17} />
      {placeholder}
    </div>
  );
}

/** The dimmed feed skeleton the design draws behind the audience/search
 *  sheets: grey avatar circles and post bars, dimmed by the sheet's scrim. */
export function FeedBg({ className = '' }: { className?: string }) {
  return (
    <div className={`c07-feed-bg ${className}`} aria-hidden="true">
      <div className="c07-fb-row"><span className="c07-fb-av" /><span className="c07-fb-bar" /></div>
      <div className="c07-fb-row"><span className="c07-fb-av" /><span className="c07-fb-bar w70" /><span className="c07-fb-bar tall w40" /></div>
      <div className="c07-fb-row"><span className="c07-fb-av" /><span className="c07-fb-bar w50" /></div>
      <div className="c07-fb-row"><span className="c07-fb-av" /><span className="c07-fb-bar" /></div>
      <div className="c07-fb-row"><span className="c07-fb-av" /><span className="c07-fb-bar w70" /></div>
    </div>
  );
}

/** A round button (Next / Publish / Share). */
export function Btn({
  children, variant = 'white', size = 'sm', onClick, className = '',
}: {
  children: React.ReactNode; variant?: 'white' | 'glass' | 'green' | 'gray' | 'plain'; size?: 'sm' | 'md'; onClick?: () => void; className?: string;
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

