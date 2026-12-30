import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Check,
  Eye,
  Info,
  EyeOff,
  AlertCircle as DsCircleAlert,
  CheckCircle2,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { DsChevronLeft, DsChevronRight, DsCheck, DsCamera, DsImage, DsSearch, DsPlus, DsArrowUp, DsSmilePlus, DsMic } from '../system/icons';
import { SuFailedScreen } from './SuFailedScreen';
import { TermsNewScreen } from './TermsNewScreen';
import { RecoveryLaterScreen } from './RecoveryLaterScreen';
import { haptic } from '../../lib/haptics';
import { SU_MOTION_CSS, SU_ROUTES, routeMotion, suDirection } from '../../lib/signupMotion';

/**
 * Chapter 02 · design 15–56 — the sign-up and account-gate screens.
 *
 * One screen per design page, each addressable (`?signup=<state>`), which is how
 * the design comparison is captured. The controls are real: the matric, invite
 * and code checks are the functions below, the password rules are the same three
 * the auth screen enforces, and the age branch decides between the under-18
 * defaults and the under-16 guardian block.
 *
 * The numbers in this file are the design's own, read off the 780 × 1688 (2×)
 * pages and divided by two: a 34px screen title, an 18px subtitle on a 22px
 * line, a 16px label, an 18px field value, a 54px field (58 with a ring), a
 * 52px button with 20px text, a 4px progress bar and a 24px card glyph. Type and
 * surfaces live in the `S`/`T` style objects below rather than in utility
 * classes: this module is its own lazy chunk, and inline styles keep Chapter 02
 * out of the shared stylesheet budget.
 */

/* ------------------------------------------------------------------ */
/* Design numbers, one place                                          */
/* ------------------------------------------------------------------ */

const FONT = 'var(--font-display)';
const INK = 'var(--ink)';
const INK2 = 'var(--ink-2)';
const SUNKEN = 'var(--sunken)';
const BRAND = 'var(--brand-fill)';
const BRAND_TEXT = 'var(--brand-ink)';
const ON_BRAND = 'var(--on-brand)';
const RED = 'var(--red)';

type S = React.CSSProperties;

/** Screen title: 34px on the pages that print one that size (15 and 19 are 28, 16 is 32). */
const title = (size: number, lh?: number): S => ({
  fontFamily: FONT,
  fontSize: size,
  fontWeight: 700,
  lineHeight: lh ? `${lh}px` : 1.08,
  letterSpacing: '-0.022em',
  color: INK,
  margin: 0,
  textWrap: 'wrap',
});

const SUB: S = { fontFamily: FONT, fontSize: 18, lineHeight: '22px', letterSpacing: '-0.011em', color: INK2, margin: 0, textWrap: 'wrap' };
const LABEL: S = { fontFamily: FONT, fontSize: 14, fontWeight: 600, lineHeight: '18px', color: INK2 };
const VALUE: S = { fontFamily: FONT, fontSize: 18, lineHeight: '22px', color: INK };
const HELP: S = { fontFamily: FONT, fontSize: 15, lineHeight: '20px', color: INK2, margin: 0, textWrap: 'wrap' };
const BTN_TEXT: S = { fontFamily: FONT, fontSize: 20, fontWeight: 600, letterSpacing: '-0.01em' };
const LINK_TEXT: S = { fontFamily: FONT, fontSize: 18, fontWeight: 600 };
const CARD_TITLE: S = { fontFamily: FONT, fontSize: 17, fontWeight: 700, lineHeight: '20px', color: INK, margin: 0, textWrap: 'wrap' };
const CARD_BODY: S = { fontFamily: FONT, fontSize: 15, lineHeight: '19px', letterSpacing: '-0.2px', color: INK2, margin: 0, textWrap: 'wrap' };

/** 320 is a real capture width: below 360 the chapter reflows so nothing hides under the pinned foot. */
const useNarrow = (max = 359) => {
  const [narrow, setNarrow] = useState(() => (typeof window === 'undefined' ? false : window.matchMedia(`(max-width:${max}px)`).matches));
  useEffect(() => {
    const mq = window.matchMedia(`(max-width:${max}px)`);
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [max]);
  return narrow;
};

/* The chapter's surfaces, both themes, one string. The design's card grey is
   #EFEFF0 (neutral, where --sunken is bluish) and its dark page paints the same
   wells, tints and sheets as #1D1D1F / #072217 / #1A0706 / #111112. */
const NEUTRAL_CSS =
  /* The page's neutral well, its soft green and red tints, the sheet scrim, the
     dark department-group card and the handle chip — one rule per surface, both
     themes in one place, so an inline style needs no theme branch. */
  '.su-n{background:#efeff0}html.dark .su-n{background:#1d1d1f}' +
  '.su-tint{background:rgba(0,135,90,0.1)}html.dark .su-tint{background:#072217}' +
  '.su-err{background:rgba(220,38,38,0.07)}html.dark .su-err{background:#1a0706}' +
  '.su-scrim{background:rgba(0,0,0,0.4)}' +
  /* 30, 32 · the frame's list card: `overflow-hidden rounded-[22px] bg-card`, hairlines from the
     rows' own border-top. --surface is the frame's --card in both themes. */
  '.su-photo-card{background:var(--surface);border-radius:22px;overflow:hidden}' +
  'html.dark .su-g{background:#1c1c1e;border-radius:20px;overflow:hidden;margin-top:10px}' +
  /* 40 and 44: the design prints hairlines over the page in light and one
     filled group in dark; the class carries both, so no style branches. */
  '.su-list{margin-inline:-20px}' +
  '.su-list>*+*{box-shadow:inset 0 1px 0 var(--line)}' +
  'html.dark .su-list{margin-inline:-2px;background:#1c1c1e;border-radius:20px;overflow:hidden}' +
  /* 50: the timeline and the two rows sit on a filled card in dark only. */
  'html.dark .su-card{background:#1c1c1e;border-radius:18px;padding:10px 14px;margin-inline:-10px}' +
  /* 45: the keyboard the design draws, in both themes. */
  '.su-kb{background:#d1d4db}' +
  'html.dark .su-kb{background:#1c1c1e}' +
  '.su-kb .su-key{background:#fff;color:#000;box-shadow:0 1px 0 rgba(0,0,0,0.30)}' +
  '.su-kb .su-key-mod{background:#adb3bd;color:#000}' +
  'html.dark .su-kb .su-key{background:#6b6b70;color:#fff;box-shadow:none}' +
  'html.dark .su-kb .su-key-mod{background:#4b4b50;color:#fff}' +
  '.su-chip{background:#0b0f0d;color:#fff}' +
  'html.dark .su-chip{background:#fff;color:#000}' +
  /* 26, 34 · the frame's focused well is `bg-card ring-2 ring-acc`, and 27/33's error well is
     `bg-red/10 ring-2 ring-red`. Tailwind's ring sits inside the box, so the border is inset. */
  '.su-focus{background:var(--surface);box-shadow:inset 0 0 0 2px var(--brand-fill)}' +
  '.su-bad{background:rgba(255,59,48,0.1);box-shadow:inset 0 0 0 2px var(--red)}' +
  /* 26, 28 · the frame's `--accsoft` is rgba(0,135,90,.12) in the light; the chapter's .su-tint
     wash is .10, which was already printed in rows 15–20, so the exact tint gets its own class
     and stays inside this pass (logged as a token gap, like --indigo). */
  '.su-soft{background:rgba(0,135,90,0.12)}html.dark .su-soft{background:#072217}' +
  /* 26 · the numeric pad's own panel. The frame's container is a translucent mix and its
     modifier keys are `bg-fill2` over it, so both are flattened on the page colour: the panel
     is (221,221,225) / (32,32,33) and the modifiers (201,201,206) / (64,64,67). */
  '.su-kbn{background:#ddddE1}html.dark .su-kbn{background:#202021}' +
  '.su-kbn .su-key{background:var(--surface);color:var(--ink);box-shadow:0 1px 0 rgba(0,0,0,0.30)}' +
  '.su-kbn .su-key-mod{background:var(--fill-2);color:var(--ink);box-shadow:0 1px 0 rgba(0,0,0,0.30)}' +
  'html.dark .su-kbn .su-key-mod{box-shadow:none}' +
  /* 30, 32 · the ghost list the frame paints behind a sheet is not flat: Skel carries a
     200 px white sheen at x 40 on top of its fill. Composes with .su-n's colour. */
  '.su-skel{background-image:linear-gradient(90deg,transparent,rgba(255,255,255,0.35),transparent);background-size:200px 100%;background-repeat:no-repeat;background-position:40px 0}' +
  /* 30, 32 · the sheet grabber and the chevrons are set in --l3, which the chapter has no
     opaque token for: rgba(60,60,67,.3) on the light page, rgba(235,235,245,.3) on black. */
  '.su-l3{background:rgba(60,60,67,0.3)}html.dark .su-l3{background:rgba(235,235,245,0.3)}' +
  '.su-l3i{color:rgba(60,60,67,0.3)}html.dark .su-l3i{color:rgba(235,235,245,0.3)}' +
  /* 30, 31, 32 · the frame's tile fills are tokens, and the tokens.css pair has no dark
     override for red/blue/orange/indigo (the indigo gap is logged above). Chapter-local for
     now, so rows 15–20 and 35+ keep whatever they printed. */
  '.su-fill-indigo{background:#5856d6}html.dark .su-fill-indigo{background:#7d7aff}' +
  '.su-fill-blue{background:#007aff}html.dark .su-fill-blue{background:#0a84ff}' +
  '.su-fill-red{background:#ff3b30}html.dark .su-fill-red{background:#ff453a}' +
  '.su-fill-orange{background:#ff9500}html.dark .su-fill-orange{background:#ff9f0a}' +
  /* 36 · the pad's own panel: the frame's `bg-fill/60` flattened over the page. */
  '.su-numpad{background:#f5f5f6}html.dark .su-numpad{background:#111112}' +
  /* 39 · the wheel's selected row: the frame's `bg-fill2` over its own `bg-fill` card. */
  '.su-fill2n{background:#d7d7da}html.dark .su-fill2n{background:#454549}' +
  /* 24, 25 · the chapter's indigo callout and badge. The Book lifts --indigo from
     #5856d6 to #7d7aff in dark; tokens.css has no dark override for it yet (logged as
     open), so the chapter carries its own pair until the rows that use the token in
     ch. 07+ are reviewed. #5856d6 on black is 3.7:1 — an AA failure; #7d7aff is 6.1:1. */
  '.su-indigo{color:#5856d6}html.dark .su-indigo{color:#7d7aff}' +
  '.su-indigo-12{background:rgba(88,86,214,0.12)}html.dark .su-indigo-12{background:rgba(125,122,255,0.12)}' +
  '.su-indigo-15{background:rgba(88,86,214,0.15)}html.dark .su-indigo-15{background:rgba(125,122,255,0.15)}';

const COL: S = { display: 'flex', flexDirection: 'column' };
const ROW: S = { display: 'flex', alignItems: 'center' };

/* ------------------------------------------------------------------ */
/* The two marks this chapter owns                                    */
/* ------------------------------------------------------------------ */

const FaceMark: React.FC<{ size?: number; stroke?: number; colour?: string; dots?: boolean; square?: boolean }> = ({
  size = 40, stroke = 3, colour = 'currentColor', dots = false, square = false,
}) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke={colour} strokeWidth={stroke} strokeLinecap="round" aria-hidden="true">
    {square ? (
      <>
        <path d="M5 15v-3a2 2 0 0 1 2-2h3" />
        <path d="M38 5h3a2 2 0 0 1 2 2v3" />
        <path d="M43 33v3a2 2 0 0 1-2 2h-3" />
        <path d="M15 43h-3a2 2 0 0 1-2-2v-3" />
      </>
    ) : (
      <>
        <path d="M5 16v-4a7 7 0 0 1 7-7h4" />
        <path d="M32 5h4a7 7 0 0 1 7 7v4" />
        <path d="M43 32v4a7 7 0 0 1-7 7h-4" />
        <path d="M16 43h-4a7 7 0 0 1-7-7v-4" />
      </>
    )}
    {dots ? (
      <>
        <circle cx="17" cy="21" r="2.2" fill={colour} stroke="none" />
        <circle cx="31" cy="21" r="2.2" fill={colour} stroke="none" />
      </>
    ) : (
      <>
        <path d="M17 19v5" />
        <path d="M31 19v5" />
      </>
    )}
    <path d="M18 32.5c3.4 2.6 8.6 2.6 12 0" />
  </svg>
);

/** The green squircle the design uses for the Face ID and mail tiles. */
const TILE_GRADIENT = 'linear-gradient(180deg,#23c581 0%,#0e9e69 100%)';
/* 17 · the design's midnight tile: 2 px rim, then a top-down green (measured
   from design p.17 at 780x1688: rim #4EAF8E, interior #30A27B to #2E9271). */
const LOCK_RIM = '#4EAF8E';
const LOCK_TILE = 'linear-gradient(180deg,#30A27B 0%,#2E9271 100%)';

/* ------------------------------------------------------------------ */
/* Shapes the shared set does not carry                               */
/* ------------------------------------------------------------------ */

/** 24px design box, 1.75 stroke: the design draws these at 24 with a 17px glyph. */
const shape = (d: string, extra?: React.ReactNode) => {
  const Shape = ({ size = 24, className, style, colour }: { size?: number; className?: string; style?: React.CSSProperties; colour?: string }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={colour ?? 'currentColor'} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className={className} style={style} aria-hidden="true">
      <path d={d} />
      {extra}
    </svg>
  );
  return Shape;
};

/* 15 · the three Face ID assurances: lock, key, shield-tick */
const DsLock = shape('M4.5 12.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2zM8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5',
  <circle cx="12" cy="16" r="1.15" fill="currentColor" stroke="none" />);
const DsKey = shape('M4.9 16.4a3.3 3.3 0 1 0 6.6 0 3.3 3.3 0 0 0-6.6 0M10.5 13.9 19 5.5M16.3 8.3l2.2 2.2M13.9 10.7l2.2 2.2');
const DsShieldTick = shape('M12 3.2 18.6 5.9v6c0 3.9-2.7 6.8-6.6 7.9-3.9-1.1-6.6-4-6.6-7.9v-6zM9.3 11.9l2 2 3.6-3.9');
/* 16 · sign in, app lock, clock — the arrow goes INTO a door on the right */
const DsSignIn = shape('M13.5 4.5h2.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-2.5M4 12h9M9.5 8.5 13 12l-3.5 3.5');
const DsClock = shape('M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM12 7.6V12l3.5-2');
/* 17 · the lock on the midnight tile */
const DsLockBig = shape('M6.5 10.5h13a1.5 1.5 0 0 1 1.5 1.5v7.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 5 19.5V12a1.5 1.5 0 0 1 1.5-1.5ZM8 10.5V8a4 4 0 0 1 8 0v2.5');
/* 18, 22, 23 · staff ID, department, courses, office, mail */
const DsIdCard = shape('M4 5.5h16a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 17V7A1.5 1.5 0 0 1 4 5.5Z',
  <>
    <rect x="5.4" y="8.4" width="5.6" height="6.2" rx="1" />
    <circle cx="8.2" cy="10.7" r="1.1" />
    <path d="M6.5 14c.45-.85 1-1.2 1.7-1.2s1.25.35 1.7 1.2" />
    <path d="M13.6 9.4h4.9M13.6 12h4.9M13.6 14.6h3" />
  </>);
const DsBuilding = shape('M4 20.5V6.5l8-3 8 3v14M4 20.5h16M8.5 20v-3.5M12 20v-3.5M15.5 20v-3.5M8.5 11h.01M12 11h.01M15.5 11h.01');
const DsBook = shape('M12 6.7C10.4 5.4 8.2 5 4.6 5.1v12c3.6-.1 5.8.3 7.4 1.6 1.6-1.3 3.8-1.7 7.4-1.6v-12C15.8 5 13.6 5.4 12 6.7ZM12 6.7v12');
const DsEnvelope = shape('M4.5 7.5a3 3 0 0 1 3-3h9a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3zM5.4 8 12 12.8 18.6 8');
const DsEnvelopeTick = shape('M29 38H10a5 5 0 0 1-5-5V15a5 5 0 0 1 5-5h28a5 5 0 0 1 5 5v5M8 14l16 11 16-11M27 33l5 5 9-9');
/* 21 · presentation board, office building, four-point sparkle, cap */
const DsBoard = shape('M3.5 4h17a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM12 17v2.5M8.5 21.5 12 19l3.5 2.5M9 9.5h6');
const DsOffice = shape('M3.6 8.4 12 4.4l8.4 4M5.4 9.6h13.2M6.8 10.6v6.4M10.2 10.6v6.4M13.8 10.6v6.4M17.2 10.6v6.4M4.8 17.4h14.4M3.6 20h16.8');
/* 21, 22 · the windowed office block with a door (the design's staff/department mark) */
const DsOfficeBlock = shape('M4.5 20.5V7a1.5 1.5 0 0 1 1.5-1.5h12A1.5 1.5 0 0 1 19.5 7v13.5M3 20.5h18M10.2 20.5v-3.4a1.8 1.8 0 0 1 3.6 0v3.4M7.6 9.4h1.9M14.5 9.4h1.9M7.6 13h1.9M14.5 13h1.9');
const DsSparkle = shape('M10.8 4 12.7 9.6 18.3 11.5 12.7 13.4 10.8 19 8.9 13.4 3.3 11.5 8.9 9.6zM18.6 4.4v4M16.6 6.4h4M6.2 19.2h.01');
const DsCap = shape('M2.5 9 12 4.5 21.5 9 12 13.5zM6.5 11v4.7c0 1.8 2.5 3.1 5.5 3.1s5.5-1.3 5.5-3.1V11');
/* 24 · person and document */
const DsPerson = shape('M12 4.5a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5ZM4.5 20.5c1-3.6 3.8-5.4 7.5-5.4s6.5 1.8 7.5 5.4');
/* 39 · the frame's `I.HeartHandshake` at 20 px: a heart resting in an open hand. */
const DsHeartHand = shape('M11.5 8.4c-.9-1.6-3.4-1.3-3.4.7 0 1.6 2.1 2.9 3.4 3.9 1.3-1 3.4-2.3 3.4-3.9 0-2-2.5-2.3-3.4-.7zM2.8 14.6c.9-.9 2.2-.9 3.2 0l2 1.8h3.4c.6 0 1.1.5 1.1 1.1 0 .3-.1.5-.3.7l-1.6 1.5c-.5.5-1.2.8-1.9.8H7.6c-.8 0-1.6-.3-2.2-.9l-2.6-2.6c-.4-.4-.4-1 0-1.4z',
  <path d="M19.2 12.6c.7.5 1.2 1.2 1.4 2.1" />);
const DsDoc = shape('M6.5 3.5h7l4.5 4.5v12.5h-11.5zM13.5 3.5V8H18M9.2 12.2h5.4M9.2 15.2h5.4M9.2 18.2h3.4');

/* ------------------------------------------------------------------ */
/* Primitives                                                         */
/* ------------------------------------------------------------------ */

const Screen: React.FC<{
  children: React.ReactNode;
  onBack?: () => void;
  header?: string;
  count?: React.ReactNode;
  top?: number;
  foot?: React.ReactNode;
  back?: boolean;
  footStyle?: S;
  backLabel?: string;
  /** The chapter's own chrome numbers (64 / 20 / 16) are a device-safe guess. A screen
   *  that must sit on the Book's frame passes the frame's own: page inset 54, nav inset 16. */
  navTop?: S['paddingTop'];
  navPad?: number;
  countSize?: number;
  /** The frame's NavBar prints its centred title at 17/600 on a 1.25 line; the chapter's
   *  earlier screens set theirs at 18 before this pass and their panels are shipped. */
  headerSize?: number;
  backSize?: number;
  backFlush?: boolean;
  /** Row 31's nav carries the frame's `<Text>` control instead of the chapter's bolder
   *  back label; the flag keeps that chrome difference out of every other row. */
  navFrame?: boolean;
  /** Row 39 and the under-18 notice are Still (safety): the tier allows opacity and nothing
   *  else, so the root opts the whole screen out of the press scales. */
  still?: boolean;
}> = ({
  children, onBack, header, count, top, foot, back = true, footStyle, backLabel,
  navTop, navPad = 20, countSize = 16, headerSize, backSize, backFlush, navFrame, still,
}) => (
  <div className={still ? 'su-m-still' : undefined} style={{ position: 'fixed', inset: 0, zIndex: 70, display: 'flex', flexDirection: 'column', background: 'var(--bg)', color: INK, fontFamily: FONT }}>
    <style>{NEUTRAL_CSS + SU_MOTION_CSS}</style>
    <div style={{ margin: '0 auto', display: 'flex', minHeight: 0, flex: 1, width: '100%', maxWidth: 576, flexDirection: 'column' }}>
      <div style={{ display: 'flex', flex: 1, minHeight: 0, flexDirection: 'column', overflowY: 'auto' }}>
      {back ? (
        <div style={{ paddingTop: navTop ?? 'max(64px, calc(env(safe-area-inset-top, 0px) + 9px))' }}>
          <div style={{ ...ROW, position: 'relative', justifyContent: 'space-between', height: 48, paddingInline: navPad }}>
            {backLabel && onBack ? (
              /* The frame's left-side control is `<Text back>Cancel</Text>`: 17 px at the
                 regular weight, flush to the nav's own padding, no negative margin — the
                 44 pt target comes from `.hit-44`'s pseudo-element, not from box growth. */
              <button
                type="button"
                onClick={() => { haptic('light'); onBack?.(); }}
                className="su-m-surf su-m-surf-sm hit-44"
                style={{ ...ROW, justifyContent: 'flex-start', height: 44, marginLeft: navFrame ? 0 : -4, paddingInline: navFrame ? 0 : 4, border: 'none', background: 'transparent', color: BRAND_TEXT, fontFamily: FONT, fontSize: navFrame ? 17 : 18, fontWeight: navFrame ? 400 : 600, lineHeight: navFrame ? '25.5px' : undefined, cursor: 'pointer' }}
              >
                {backLabel}
              </button>
            ) : onBack ? (
              <BareBack onClick={onBack} size={backSize} flush={backFlush} offset={backFlush ? -8 : -12} />
            ) : (
              <span />
            )}
            {header ? (
              <span style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', fontSize: headerSize ?? 18, fontWeight: 600, lineHeight: headerSize ? `${Math.round(headerSize * 1.25 * 10) / 10}px` : undefined, letterSpacing: '-0.01em' }}>{header}</span>
            ) : null}
            {/* The 1.5 leading is what seats a printed count like "1 of 6" on the frame's ink
                rows; a count that is a control (rows 45 and 50 carry a button of their own) must keep
                its own box, or the button shifts — so the leading is only for text. */}
            {count ? <span style={{ fontFamily: FONT, fontSize: countSize, lineHeight: typeof count === 'string' ? `${countSize * 1.5}px` : undefined, color: INK2 }}>{count}</span> : <span />}
          </div>
        </div>
      ) : null}
      <div style={{ flex: 1, paddingInline: 20, paddingTop: back ? 0 : top }}>{children}</div>
      </div>
      {foot ? (
        <div style={{ paddingInline: 20, paddingBottom: 'max(24px, env(safe-area-inset-bottom, 0px))', ...footStyle }}>{foot}</div>
      ) : null}
    </div>
  </div>
);

const Btn: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  tone?: 'fill' | 'link' | 'white' | 'tint' | 'gray' | 'plain' | 'danger';
  icon?: React.ReactNode;
  disabled?: boolean;
  /** The Book's Btn is 17 px on a 52 px pill; the chapter's other screens grew theirs
   *  before this pass and their panels are already shipped, so the size is per call. */
  text?: number;
  /** The `tint`, `gray` and `plain` variants are the frame's `v=` values on row 28; they keep
   *  the 52 px box of a real button, which the chapter's `link` (48 px, rows already shipped) does not. */
}> = ({ children, onClick, tone = 'fill', icon, disabled, text }) => (
  <button
    type="button"
    onClick={onClick}
    onPointerDown={() => haptic('light')}
    disabled={disabled}
    /* `hit-44` for the guardrail: its ::after is the button's own 100 %×100 % box with a
       44 px floor, and a 52 px CTA never grows, so nothing stacks closer than before. */
    className={`su-m-surf hit-44${tone === 'tint' ? ' su-soft' : tone === 'gray' || tone === 'danger' ? ' su-n' : ''}`}
    style={{
      ...ROW,
      justifyContent: 'center',
      gap: 8,
      width: '100%',
      height: tone === 'link' ? 48 : 52,
      borderRadius: 26,
      border: 'none',
      /* `tint` and `gray` are painted by their classes and an inline background would win over
         them — which is how row 28's two pills printed white on the plate — so those two tones
         leave the property unset. Every other tone keeps the shipped value. */
      background: tone === 'tint' || tone === 'gray' || tone === 'danger' ? undefined : tone === 'fill' ? BRAND : tone === 'white' ? '#fff' : 'transparent',
      color: tone === 'fill' ? ON_BRAND : tone === 'white' ? '#000' : tone === 'gray' ? INK : tone === 'danger' ? RED : BRAND_TEXT,
      ...(tone === 'link' ? LINK_TEXT : BTN_TEXT),
      ...(text ? { fontSize: text, lineHeight: `${Math.round(text * 1.5 * 10) / 10}px` } : null),
      cursor: 'pointer',
    }}
  >
    {icon}
    {children}
  </button>
);

/** Row 37's "New code sent": the pack's `toast` — y +40 → 0 and scale .96 → 1 on SP.snappy, a
 *  3 s hold, then 180 ms out. It is never stacked and an error toast never dismisses itself. */
const Toast: React.FC<{ text: string; out?: boolean }> = ({ text, out }) => (
  <div
    className={out ? 'su-m-toast-out' : 'su-m-toast'}
    role="status"
    style={{ position: 'fixed', left: 20, right: 20, bottom: 'max(34px, env(safe-area-inset-bottom, 0px))', zIndex: 92, display: 'flex', alignItems: 'center', gap: 10, borderRadius: 16, padding: '12px 14px', background: '#1c1c1e', color: '#fff', fontFamily: FONT, fontSize: 15, lineHeight: '20px' }}
  >
    <CheckCircle2 size={18} style={{ flexShrink: 0, color: '#2bd68c' }} />
    <span style={{ minWidth: 0 }}>{text}</span>
  </div>
);

/** Row 42's Remove, which the chapter says asks first: the pack's `modal` — the scrim to 0.40
 *  over DUR.base, the dialog up from scale .94 on SP.snappy, out at .97 and 160 ms. */
const Confirm: React.FC<{ onCancel: () => void; onConfirm: () => void; children: React.ReactNode; title: string }> = ({ onCancel, onConfirm, children, title }) => (
  <div style={{ position: 'fixed', inset: 0, zIndex: 92, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingInline: 32 }}>
    <div className="su-m-scrim" role="dialog" aria-modal="true" aria-label={title} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)' }} onClick={onCancel} />
    <div className="su-m-modal" style={{ position: 'relative', width: '100%', maxWidth: 320, borderRadius: 22, padding: '20px 20px 16px', background: 'var(--surface)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
      <p style={{ margin: 0, fontFamily: FONT, fontSize: 17, fontWeight: 600, lineHeight: '25.5px', color: INK, textAlign: 'center' }}>{title}</p>
      <p style={{ margin: '6px 0 16px', fontFamily: FONT, fontSize: 15, lineHeight: '22px', color: INK2, textAlign: 'center' }}>{children}</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Btn text={17} tone="danger" onClick={onConfirm}>Remove photo</Btn>
        <Btn text={17} tone="plain" onClick={onCancel}>Keep it</Btn>
      </div>
    </div>
  </div>
);

/** The bare green chevron the design draws — no circle, no glass.
 *  `flush` puts the glyph's ink on the button's own left edge (the design's chevron starts
 *  at x 8, where centring a 44 px hit box would put it at x 17); the box stays 44 pt wide. */
export const BareBack: React.FC<{ onClick?: () => void; size?: number; flush?: boolean; offset?: number }> = ({
  onClick, size = 26, flush, offset = -12,
}) => (
  <button
    type="button"
    onClick={() => { haptic('light'); onClick?.(); }}
    aria-label="Back"
    className="su-m-surf su-m-surf-sm hit-44"
    style={{ ...ROW, justifyContent: flush ? 'flex-start' : 'center', height: 48, width: 44, marginLeft: offset, border: 'none', background: 'transparent', color: BRAND_TEXT, cursor: 'pointer' }}
  >
    <DsChevronLeft size={size} />
  </button>
);

/** `frame` gives the Book's own step bar: a 4 px capsule, fully round (`rounded-full`),
 *  where the chapter's earlier bars drew a 2 px radius. Only rows rebuilt on the frame's
 *  coordinates pass it, so the bars already printed in rows 38 and 39 keep theirs. */
const Bar: React.FC<{ segments: number; done: number; mt?: number; mb?: number; frame?: boolean }> = ({ segments, done, mt = 0, mb = 0, frame }) => (
  <div style={{ display: 'flex', gap: 6, marginTop: mt, marginBottom: mb }}>
    {Array.from({ length: segments }, (_, i) => (
      <span key={i} className={frame ? 'su-m-seg' : undefined} style={{ height: 4, flex: 1, borderRadius: frame ? 999 : 2, background: i < done ? BRAND : 'var(--fill-2)' }} />
    ))}
  </div>
);

/** 54px filled field: the shape rows 22–24 print.
 *  `frame` switches to the Book's own field metrics — label 13/600 on 19.5 with the 4 px
 *  inset of its `px-1`, a 6 px gap, the well at px-4 (icon ink x 36) with a 20 px icon and
 *  17/20 value, and a 13 px hint 6 px under. Left off, rows outside this pass keep the
 *  numbers their shipped panels were shot with. */
const Field: React.FC<{
  icon?: React.ReactNode;
  label: string;
  value: string;
  onChange?: (v: string) => void;
  hint?: string;
  type?: string;
  labelMt?: number;
  height?: number;
  hintMt?: number;
  frame?: boolean;
  /** The frame's focused well: `bg-card ring-2 ring-acc`, plus the 2 × 22 caret bar it
   *  prints one pixel after the value's ink. The app's own caret is switched off, because a
   *  blinking caret in a real input is not reproducible between two captures of the same code. */
  focus?: boolean;
  /** The frame's error well: `bg-red/10 ring-2 ring-red`, with its 13 px red line under it. */
  bad?: boolean;
  errorText?: string;
  /** Anything the frame puts at the right edge of the well (row 26's tick, row 31's check). */
  right?: React.ReactNode;
  autoFocus?: boolean;
}> = ({ icon, label, value, onChange, hint, type = 'text', labelMt = 17, height = 54, hintMt = 8, frame, focus, bad, errorText, right, autoFocus }) => {
  const mirror = useRef<HTMLSpanElement | null>(null);
  const [ink, setInk] = useState(0);
  useEffect(() => {
    if (focus && mirror.current) setInk(mirror.current.offsetWidth);
  }, [focus, value]);
    /* Rows outside this pass, and every 320 plate, were captured against the shipped markup: it stays byte-identical. */
  if (!frame) {
    return (
      <label style={{ display: 'block', marginTop: labelMt }}>
        <span
          style={{
            ...LABEL,
            display: 'block',
            ...(frame ? { fontSize: 13, lineHeight: '19.5px', marginBottom: 6, paddingInline: 4 } : null),
          }}
        >
          {label}
        </span>
        <span
          className="su-n"
          style={{
            ...ROW,
            marginTop: frame ? 0 : 8,
            height,
            borderRadius: 16,
            paddingInline: frame ? 16 : 17,
            gap: 12,
            fontSize: frame ? 17 : undefined,
          }}
        >
          {icon ? <span style={{ display: 'flex', color: INK2 }}>{icon}</span> : null}
          <input
            type={type}
            value={value}
            onChange={(event) => onChange?.(event.currentTarget.value)}
            style={{ ...VALUE, flex: 1, minWidth: 0, border: 'none', background: 'transparent', outline: 'none', color: INK, ...(frame ? { fontSize: 17, lineHeight: '20px' } : null) }}
          />
        </span>
        {hint ? (
          <span
            style={{
              ...HELP,
              display: 'block',
              marginTop: hintMt,
              ...(frame ? { fontSize: 13, lineHeight: '19.5px', paddingInline: 4 } : null),
            }}
          >
            {hint}
          </span>
        ) : null}
      </label>
    );
  }
  return (
    <label style={{ display: 'block', marginTop: labelMt }}>
      {label ? (
        <span
          style={{
            ...LABEL,
            display: 'block',
            ...(frame ? { fontSize: 13, lineHeight: '19.5px', marginBottom: 6, paddingInline: 4 } : null),
          }}
        >
          {label}
        </span>
      ) : null}
      <span
        className={focus ? 'su-focus' : bad ? 'su-bad' : 'su-n'}
        style={{
          ...ROW,
          position: 'relative',
          marginTop: frame ? 0 : 8,
          height,
          borderRadius: 16,
          paddingInline: frame ? 16 : 17,
          gap: 12,
          fontSize: frame ? 17 : undefined,
        }}
      >
        {icon ? <span style={{ display: 'flex', color: INK2 }}>{icon}</span> : null}
        <input
          type={type}
          value={value}
          autoFocus={autoFocus}
          onChange={(event) => onChange?.(event.currentTarget.value)}
          style={{ ...VALUE, flex: 1, minWidth: 0, border: 'none', background: 'transparent', outline: 'none', color: INK, ...(frame ? { fontSize: 17, lineHeight: '20px' } : null), ...(focus ? { caretColor: 'transparent' } : null) }}
        />
        {/* The caret bar's x is the value's own ink width, measured in the field's font:
            px-4, then the 20 px icon and the 12 px gap the frame's `gap-3` sets. */}
        {focus ? (
          <>
            <span ref={mirror} aria-hidden="true" style={{ position: 'absolute', visibility: 'hidden', whiteSpace: 'pre', fontFamily: FONT, fontSize: 17, lineHeight: '20px' }}>{value}</span>
            <span style={{ position: 'absolute', left: 16 + (icon ? 32 : 0) + ink + 1, top: (height - 22) / 2 + (frame ? 1.4 : 0), height: 22, width: 2, background: BRAND }} />
          </>
        ) : null}
        {right ? <span style={{ display: 'flex', alignItems: 'center' }}>{right}</span> : null}
      </span>
      {errorText ? (
        <span style={{ display: 'flex', alignItems: 'flex-start', gap: 4, marginTop: 6, paddingInline: 4, fontFamily: FONT, fontSize: 13, lineHeight: '19.5px', color: RED }}>
          <DsCircleAlert size={14} style={{ marginTop: (19.5 - 14) / 2, flexShrink: 0 }} />
          <span>{errorText}</span>
        </span>
      ) : null}
      {hint && !errorText ? (
        <span
          style={{
            ...HELP,
            display: 'block',
            marginTop: hintMt,
            ...(frame ? { fontSize: 13, lineHeight: '19.5px', paddingInline: 4 } : null),
          }}
        >
          {hint}
        </span>
      ) : null}
    </label>
  
  );
};
/** The up/down pair the design draws inside a picker well. */
const DsUpDown = shape('M8.5 9.5 12 6l3.5 3.5M8.5 14.5 12 18l3.5-3.5');
const DsBackspace = shape('M9.2 5h8.3a1.7 1.7 0 0 1 1.7 1.7v10.6a1.7 1.7 0 0 1-1.7 1.7H9.2L3.2 12z', <path d="M12.6 9.6 16.4 14.4M16.4 9.6l-3.8 4.8" />);
const DsTrash = shape('M4.5 7h15M9.5 7V4.6h5V7M6.5 7l.9 12.4h9.2L17.5 7M10.2 10.6v5.6M13.8 10.6v5.6');
/* 30 · the page's initials mark is lucide's `case-upper`, not the letters themselves:
   an R and an A drawn as strokes. 33 · the handle well's mark is lucide's `at-sign`.
   Both paths are copied out of node_modules/lucide-react/dist/esm/icons, the version the
   frame's own renderer imports. */
const DsCaseUpper = shape('M15 11h4.5a1 1 0 0 1 0 5h-4a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5h3a1 1 0 0 1 0 5',
  <><path d="m2 16 4.039-9.69a.5.5 0 0 1 .923 0L11 16" /><path d="M3.304 13h6.392" /></>);
const DsAtSign = shape('M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8');

/** 54px picker on the frame's own field metrics: the label is the frame's 13/600 with its 4 px
 *  inset, the well is `bg-fill px-4 gap-3 text-[17px]` and the up/down pair is the frame's 18 px.
 *  Only row 29 uses it, so nothing outside this pass moves. */
const PickWell: React.FC<{ label: string; value: string; onClick?: () => void; labelMt?: number; height?: number; narrow?: boolean; frame?: boolean; fontSize?: number; }> = ({ label, value, onClick, labelMt = 17, height = 54, narrow, frame, fontSize = 18 }) => {
  /* Rows outside this pass, and every 320 plate, were captured against the shipped markup: it stays byte-identical. */
  if (!frame) {
    return (
      <div style={{ marginTop: labelMt }}>
        <span style={{ ...LABEL, display: 'block' }}>{label}</span>
        <button
          type="button"
          onClick={onClick}
          className="su-n hit-44"
          style={{ ...ROW, justifyContent: 'space-between', width: '100%', marginTop: 8, height, borderRadius: 16, paddingInline: 17, border: 'none', cursor: 'pointer', textAlign: 'left' }}
        >
          <DsUpDown size={20} colour={INK2} />
        </button>
      </div>
    );
  }
  return (
  <div style={{ marginTop: labelMt }}>
    <span style={{ ...LABEL, display: 'block', ...(frame ? { fontSize: 13, lineHeight: '19.5px', marginBottom: 6, paddingInline: 4 } : null) }}>{label}</span>
    <button
      type="button"
      onClick={() => { haptic('light'); onClick?.(); }}
      className="su-n su-m-surf hit-44"
      style={{ ...ROW, justifyContent: 'space-between', width: '100%', marginTop: frame ? 0 : 8, height, borderRadius: 16, paddingInline: frame ? 16 : 17, gap: 12, border: 'none', cursor: 'pointer', textAlign: 'left' }}
    >
      <span style={{ fontFamily: FONT, fontSize: frame ? 17 : 18, lineHeight: '20px', color: INK, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value}</span>
      <DsUpDown size={frame ? 18 : 20} colour={INK2} style={{ flexShrink: 0 }} />
    </button>
  </div>
  );
};

/** The selected tick the design puts inside the matric and level wells. */
const Tick: React.FC<{ size?: number }> = ({ size = 26 }) => (
  /* The pack's `stamp` for a confirm — the disc arrives on SP.snappy from scale 1.35 at −8° and
     throws one ripple that ends at zero opacity. Rows 23 and 31 print this tick. */
  <span className="su-m-stamp" style={{ position: 'relative', display: 'grid', placeItems: 'center', height: size, width: size, flexShrink: 0, borderRadius: '50%', background: BRAND, color: ON_BRAND }}>
    <span className="su-m-ripple" aria-hidden="true" style={{ position: 'absolute', inset: 0, borderRadius: '50%', boxShadow: `0 0 0 2px ${BRAND}` }} />
    <Check size={size * 0.55} strokeWidth={3} aria-hidden="true" />
  </span>
);

/** The red ring-and-mark error line rows 27 and 33 print. */
const ErrLine: React.FC<{ children: React.ReactNode; mt?: number; shake?: boolean }> = ({ children, mt = 8, shake }) => (
  <p className={shake ? 'su-m-shake' : undefined} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginTop: mt, fontFamily: FONT, fontSize: 15.5, lineHeight: '20px', color: RED }}>
    <span style={{ display: 'grid', placeItems: 'center', height: 18, width: 18, flexShrink: 0, marginTop: 1, borderRadius: '50%', border: `1.6px solid ${RED}`, fontWeight: 700, fontSize: 12, lineHeight: '12px' }}>!</span>
    <span>{children}</span>
  </p>
);

/** A wide choice button: the design's green-tinted and grey pair on row 28. */
const ChoiceRow: React.FC<{ children: React.ReactNode; tone: 'green' | 'grey'; onClick?: () => void; mt?: number }> = ({ children, tone, onClick, mt = 10 }) => (
  <button
    type="button"
    onClick={onClick}
    className={`${tone === 'grey' ? 'su-n' : 'su-tint'} hit-44`}
    style={{ ...ROW, justifyContent: 'center', width: '100%', marginTop: mt, height: 52, borderRadius: 16, border: 'none', cursor: 'pointer', fontFamily: FONT, fontSize: 19, fontWeight: 600, color: tone === 'green' ? BRAND_TEXT : INK }}
  >
    {children}
  </button>
);

/** The dimmed list the design shows behind a chooser sheet — the frame's `Ghost`:
 *  `px-5 pt-16` over rows of `mb-4 flex gap-3`, each a 46 px disc and two 12 px bars at
 *  66⅔ % and 50 %, every bar `bg-fill` with the `Skel` sheen. No opacity: the sheet's own
 *  40 % scrim is what dims it, exactly as the frame composites it. */
const SkeletonList: React.FC<{ rows?: number; narrow?: boolean; frame?: boolean }> = ({ rows = 6, narrow, frame }) => {
  /* Rows outside this pass, and every 320 plate, were captured against the shipped markup: it stays byte-identical. */
  if (!frame) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 20, opacity: 0.5 }}>
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ height: 54, width: 54, flexShrink: 0, borderRadius: '50%', background: 'var(--fill-2)' }} />
            <span style={{ display: 'flex', flex: 1, flexDirection: 'column', gap: 8 }}>
              <span style={{ height: 12, width: '78%', borderRadius: 6, background: 'var(--fill-2)' }} />
              <span style={{ height: 12, width: '58%', borderRadius: 6, background: 'var(--fill-2)' }} />
            </span>
          </div>
        ))}
      </div>
    );
  }
  return (
  <div style={{ paddingTop: narrow ? 20 : 64 }}>
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <span className="su-n su-skel su-m-skel" style={{ height: 46, width: 46, flexShrink: 0, borderRadius: '50%' }} />
        <span style={{ display: 'flex', flex: 1, flexDirection: 'column', gap: 8 }}>
          <span className="su-n su-skel su-m-skel" style={{ height: 12, width: '66.667%', borderRadius: 8 }} />
          <span className="su-n su-skel su-m-skel" style={{ height: 12, width: '50%', borderRadius: 8 }} />
        </span>
      </div>
    ))}
  </div>
  );
};

/** A sheet over the dimmed screen, on the frame's own box: `inset-x-[8px] bottom-[8px]`,
 *  `rounded-[40px]`, `bg-bg`, the height the frame passes (360 on row 30, 600 on row 32),
 *  a 38 × 5 grabber 8 px in, and a 50 px title row setting 17/600 on the centred line. */
const Sheet: React.FC<{ children: React.ReactNode; title: string; h?: number; narrow?: boolean; pad?: number; frame?: boolean; }> = ({ children, title, h = 360, narrow, pad = 40, frame }) => {
  /* Rows outside this pass, and every 320 plate, were captured against the shipped markup: it stays byte-identical. */
  if (!frame) {
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 80 }}>
        <div className="su-scrim" role="dialog" aria-modal="true" aria-label={title} style={{ position: 'absolute', inset: 0 }} />
        <div style={{ position: 'absolute', left: 20, right: 20, bottom: 20, display: 'flex', flexDirection: 'column', maxHeight: '80%', overflowY: 'auto', borderRadius: 28, background: 'var(--surface)', paddingBottom: pad, boxShadow: '0 18px 48px -12px rgba(0,0,0,0.28)' }}>
          <span style={{ margin: '8px auto 0', height: 5, width: 40, flexShrink: 0, borderRadius: 3, background: 'var(--line-strong)' }} />
          <p style={{ margin: '10px 0 4px', textAlign: 'center', fontFamily: FONT, fontSize: 20, fontWeight: 600, lineHeight: '26px', color: INK }}>{title}</p>
          {children}
        </div>
      </div>
    );
  }
  return (
  <div style={{ position: 'fixed', inset: 0, zIndex: 80 }}>
    <div className="su-scrim su-m-scrim" role="dialog" aria-modal="true" aria-label="Loading" style={{ position: 'absolute', inset: 0 }} />
    <div
      className="su-m-sheet"
      /* the pack fires a rigid impact where the sheet meets its detent; @capacitor/haptics only
         exposes Light / Medium / Heavy, so the chapter fires medium (logged gap). */
      onAnimationEnd={() => haptic('medium')}
      style={{ position: 'absolute', left: narrow ? 20 : 8, right: narrow ? 20 : 8, bottom: narrow ? 20 : 8, display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: narrow ? 28 : 40, background: 'var(--bg)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', height: narrow ? undefined : h, maxHeight: narrow ? '80%' : undefined, overflowY: narrow ? 'auto' : 'hidden' }}>
      <span className="su-l3" style={{ margin: '8px auto 0', height: 5, width: narrow ? 40 : 38, flexShrink: 0, borderRadius: 999 }} />
      <p style={{ height: 50, margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontFamily: FONT, fontSize: narrow ? 20 : 17, fontWeight: 600, lineHeight: narrow ? '26px' : '25.5px', color: INK }}>{title}</p>
      {children}
    </div>
  </div>
  );
};

/** One row inside a chooser. `frame` switches to the Book's `Row`: a 52 px min-height, 16 px
 *  sides, 8 px top and bottom, a 12 px gap, the 30 px rounded-8 tile with its 18 px mark, the
 *  title at 17 on 25.5, the note at 13 on 19.5, and the 18 px chevron pulled 4 px past the
 *  padding — with the card's own hairline (`border-t border-sep`, none on the first row). */
const Choice: React.FC<{ tile?: React.ReactNode; tileBg?: string; tileClass?: string; children: React.ReactNode; sub?: string; red?: boolean; chevron?: boolean; onClick?: () => void; selected?: boolean; compact?: boolean; frame?: boolean; first?: boolean; narrow?: boolean }> = ({ tile, tileBg, tileClass, children, sub, red, chevron = true, onClick, selected, compact = false, frame, first, narrow }) => {
  /* Rows outside this pass, and every 320 plate, were captured against the shipped markup: it stays byte-identical. */
  if (!frame) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="hit-44"
        style={{ ...ROW, gap: compact ? 12 : 14, width: '100%', minHeight: compact ? 44 : 52, paddingInline: 20, paddingBlock: compact ? 4 : 6, border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
      >
        {tile ? (
          <span style={{ display: 'grid', placeItems: 'center', height: compact ? 38 : 44, width: compact ? 38 : 44, flexShrink: 0, borderRadius: 12, background: tileBg, color: '#fff' }}>{tile}</span>
        ) : null}
        <span style={{ minWidth: 0, flex: 1 }}>
          <span style={{ display: 'block', fontFamily: FONT, fontSize: compact ? 18 : 19, lineHeight: '24px', color: red ? RED : INK }}>{children}</span>
          {sub ? <span style={{ display: 'block', marginTop: 1, fontFamily: FONT, fontSize: 16, lineHeight: '21px', color: INK2 }}>{sub}</span> : null}
        </span>
        {selected ? <DsCheck size={22} color={BRAND_TEXT} /> : chevron ? <DsChevronRight size={20} color="var(--line-strong)" /> : null}
      </button>
    );
  }
  return (
  <button
    type="button"
    onClick={() => { haptic('selection'); onClick?.(); }}
    className="su-m-row hit-44"
    style={{ ...ROW, gap: frame && !narrow ? 12 : compact ? 12 : 14, width: '100%', minHeight: frame && !narrow ? 52 : compact ? 44 : 52, paddingInline: frame && !narrow ? 16 : 20, paddingBlock: frame && !narrow ? 8 : compact ? 4 : 6, border: 'none', borderTop: frame && !narrow && !first ? '1px solid var(--line)' : 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
  >
    {tile ? (
      <span className={tileClass} style={{ display: 'grid', placeItems: 'center', height: frame && !narrow ? 30 : compact ? 38 : 44, width: frame && !narrow ? 30 : compact ? 38 : 44, flexShrink: 0, borderRadius: frame && !narrow ? 8 : 12, background: tileBg, color: '#fff' }}>{tile}</span>
    ) : null}
    <span style={{ minWidth: 0, flex: 1 }}>
      <span style={{ display: 'block', fontFamily: FONT, fontSize: frame && !narrow ? 17 : compact ? 18 : 19, lineHeight: frame && !narrow ? '25.5px' : '24px', color: red ? RED : INK }}>{children}</span>
      {sub ? <span style={{ display: 'block', marginTop: 1, fontFamily: FONT, fontSize: frame && !narrow ? 13 : 16, lineHeight: frame && !narrow ? '19.5px' : '21px', color: INK2 }}>{sub}</span> : null}
    </span>
    {selected ? <DsCheck size={frame && !narrow ? 20 : 22} color={BRAND_TEXT} strokeWidth={3} /> : chevron ? <DsChevronRight size={frame && !narrow ? 18 : 20} className="su-l3i" style={{ marginRight: frame && !narrow ? -4 : 0 }} /> : null}
  </button>
  );
};

/** 58px ringed field: rows 18 and 20 print this one, white with a 2px ring. */
const RingField: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  onChange?: (v: string) => void;
  type?: string;
  error?: boolean;
  trailing?: React.ReactNode;
  labelMt?: number;
  autoFocus?: boolean;
  height?: number;
}> = ({ icon, label, value, onChange, type = 'text', error, trailing, labelMt = 24, autoFocus, height = 54 }) => (
  <label style={{ display: 'block', marginTop: labelMt }}>
    {label ? <span style={LABEL}>{label}</span> : null}
    <span
      className={error ? 'su-err' : undefined}
      style={{
        ...ROW,
        marginTop: 3,
        height,
        borderRadius: 16,
        paddingInline: 16,
        gap: 12,
        background: error ? undefined : 'var(--surface)',
        boxShadow: `0 0 0 2px ${error ? RED : BRAND}`,
      }}
    >
      <span style={{ display: 'flex', color: error ? RED : INK2 }}>{icon}</span>
      <input
        type={type}
        value={value}
        autoFocus={autoFocus}
        onChange={(event) => onChange?.(event.currentTarget.value)}
        style={{ ...VALUE, flex: 1, minWidth: 0, border: 'none', background: 'transparent', outline: 'none', color: INK }}
      />
      {trailing}
    </span>
  </label>
);


/** 16 · the three cards, in the design's order and colours. */
const whyCards: {
  head: string;
  body: string;
  tile: string;
  icon?: IconShape;
  face?: boolean;
}[] = [
  {
    head: '1 You sign in once',
    body: 'With your matric number and password. The app then stays signed in on this phone.',
    tile: '#007aff',
    icon: DsSignIn as IconShape,
  },
  {
    head: '2 Face ID locks the app',
    body: 'It is App Lock. If someone borrows your phone, your chats and anonymous posts stay private.',
    tile: 'var(--brand-fill)',
    face: true,
  },
  {
    head: '3 You choose when',
    body: 'Right away, after 1 minute, or after 15. Notifications can hide message text while locked.',
    tile: '#ff9500',
    icon: DsClock as IconShape,
  },
];

const EyeToggle: React.FC<{ on: boolean; onToggle: () => void }> = ({ on, onToggle }) => (
  <button
    type="button"
    onClick={onToggle}
    aria-label={on ? 'Hide password' : 'Show password'}
    className="hit-44"
    style={{ ...ROW, justifyContent: 'center', height: 44, width: 34, border: 'none', background: 'transparent', color: INK2, cursor: 'pointer' }}
  >
    {on ? <EyeOff size={22} aria-hidden="true" /> : <Eye size={22} aria-hidden="true" />}
  </button>
);

/* ------------------------------------------------------------------ */
/* Screen bodies                                                      */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Second half of the chapter: design 35–56                           */
/* ------------------------------------------------------------------ */

/* 35–56 · the glyphs these pages own (24 box, 1.75 stroke, like the rest) */
const DsShield = shape('M12 3.2 18.6 5.9v6c0 3.9-2.7 6.8-6.6 7.9-3.9-1.1-6.6-4-6.6-7.9v-6z');
const DsChat = shape('M4.5 6.8A2.3 2.3 0 0 1 6.8 4.5h10.4a2.3 2.3 0 0 1 2.3 2.3v7.4a2.3 2.3 0 0 1-2.3 2.3H9.9l-4.2 3.4a.8.8 0 0 1-1.2-.6z');
const DsPinOff = shape('M12 21s6.4-6.2 6.4-11A6.4 6.4 0 0 0 5.6 10c0 4.8 6.4 11 6.4 11ZM4 4l16 16');
const DsTicket = shape('M4.6 8.4A1.9 1.9 0 0 1 6.5 6.5h11a1.9 1.9 0 0 1 1.9 1.9v1.7a2.4 2.4 0 0 0 0 4.8v1.7a1.9 1.9 0 0 1-1.9 1.9h-11a1.9 1.9 0 0 1-1.9-1.9v-1.7a2.4 2.4 0 0 0 0-4.8zM13 9.4v1.4M13 13.2v1.4');
const DsLink = shape('M10.2 13.8a3.6 3.6 0 0 0 5.1 0l2.6-2.6a3.6 3.6 0 0 0-5.1-5.1l-1.3 1.3M13.8 10.2a3.6 3.6 0 0 0-5.1 0l-2.6 2.6a3.6 3.6 0 0 0 5.1 5.1l1.3-1.3');
const DsBell = shape('M9.4 19.2a2.6 2.6 0 0 0 5.2 0M12 4.2a5.6 5.6 0 0 1 5.6 5.6v3.3l1.5 2.9H4.9l1.5-2.9V9.8A5.6 5.6 0 0 1 12 4.2Z');
const DsHourglass = shape('M7.4 3.8h9.2M7.4 20.2h9.2M8.2 3.8v2.6c0 1.7 3.8 3.6 3.8 5.6s-3.8 3.9-3.8 5.6v2.6M15.8 3.8v2.6c0 1.7-3.8 3.6-3.8 5.6s3.8 3.9 3.8 5.6v2.6');
const DsQuote = shape('M10 7.2c-2.6 1-4 3.2-4 6.4v3.2h4.4v-4.4H8.2c0-1.8.7-2.9 2.2-3.4zM18 7.2c-2.6 1-4 3.2-4 6.4v3.2h4.4v-4.4h-2.2c0-1.8.7-2.9 2.2-3.4z');
const DsClip = shape('M18.6 11.4 11 19a4.3 4.3 0 0 1-6.1-6.1l7.5-7.5a2.9 2.9 0 1 1 4.1 4.1l-7.4 7.4a1.5 1.5 0 0 1-2.1-2.1l6.8-6.8');
const DsXCircle = shape('M12 3.6a8.4 8.4 0 1 0 0 16.8 8.4 8.4 0 0 0 0-16.8ZM9.4 9.4l5.2 5.2M14.6 9.4l-5.2 5.2');
const DsCalX = shape('M4.6 8.4A1.9 1.9 0 0 1 6.5 6.5h11a1.9 1.9 0 0 1 1.9 1.9v9.1a1.9 1.9 0 0 1-1.9 1.9h-11a1.9 1.9 0 0 1-1.9-1.9zM4.6 10.6h14.8M8.6 4.2v3.4M15.4 4.2v3.4M10.3 13.4l3.4 3.4M13.7 13.4l-3.4 3.4');
const DsPersonCheck = shape('M9.6 4.6a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2ZM3.4 20.2c.9-3.4 3.3-5.1 6.2-5.1 1.3 0 2.5.3 3.5 1M14.7 17.5l2.2 2.2 4-4.1');
const DsPersonX = shape('M9.6 4.6a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2ZM3.4 20.2c.9-3.4 3.3-5.1 6.2-5.1 1.3 0 2.5.3 3.5 1M15.5 14.7l4.6 4.6M20.1 14.7l-4.6 4.6');
const DsFlash = shape('M13.6 3.4 6.4 13.4h4.5l-1.3 7.2 7.6-9.9h-4.6z');
const DsRotate = shape('M19.6 12a7.6 7.6 0 1 1-2.3-5.4M20 4.6v4.2h-4.2');
const DsHeart = shape('M12 19.6s-7.4-4.3-7.4-9.4A4.1 4.1 0 0 1 12 7.2a4.1 4.1 0 0 1 7.4 3c0 5.1-7.4 9.4-7.4 9.4Z');
const DsSend = shape('M20.4 3.6 3.6 10.2l6.6 2.4 2.4 6.6zM20.4 3.6 10.2 12.6');
const DsPersonTick = shape('M12 4.4a3.7 3.7 0 1 0 0 7.4 3.7 3.7 0 0 0 0-7.4ZM5.4 20.4c.9-3.5 3.4-5.3 6.6-5.3s5.7 1.8 6.6 5.3');
const DsSparkleSmall = shape('M12 3.4 13.9 9 19.5 10.9 13.9 12.8 12 18.4 10.1 12.8 4.5 10.9 10.1 9zM19 16v3.4M17.3 17.7h3.4');

const BLUE = '#007aff';
const ORANGE = '#ff9500';
const GREEN_TILE = 'var(--brand-fill)';
const BRAND_DEEP = '#0b6b47';
const AMBER_TEXT = '#b45309';
const AMBER_BG = 'rgba(255,149,0,0.14)';
const GREEN_CARD = 'rgba(0,135,90,0.09)';

/** 55–56 · the envelope with its tick or cross, drawn as the design draws it. */
const MailMark = ({ size = 38, tick = true, ink }: { size?: number; tick?: boolean; ink: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3.2" y="5.8" width="17.6" height="12.6" rx="2.6" />
    <path d="M4.2 6.8 12 12.4l7.8-5.6" />
    <circle cx="17.9" cy="16.4" r="3.5" fill="#fff" stroke="none" />
    {tick ? (
      <path d="M16.2 16.4l1.3 1.3 2.1-2.4" stroke={ink} strokeWidth={1.7} />
    ) : (
      <path d="M16.6 15.1l2.6 2.6M19.2 15.1l-2.6 2.6" stroke={ink} strokeWidth={1.7} />
    )}
  </svg>
);

/** A photo avatar: 43 and 53 are people, and the design prints photographs. */
const Avatar = ({ src, size = 52, ring }: { src: string; size?: number; ring?: string }) => (
  <img
    src={src}
    alt=""
    style={{ height: size, width: size, flexShrink: 0, borderRadius: '50%', objectFit: 'cover', background: 'var(--fill-2)', boxShadow: ring ? `0 0 0 3px ${ring}` : undefined }}
  />
);

/** The 84px solid tile every status page opens with (44, 47, 48, 52–56). */
const Tile = ({ bg, size = 98, radius = 24, children }: { bg: string; size?: number; radius?: number; children: React.ReactNode }) => (
  <span style={{ display: 'grid', placeItems: 'center', height: size, width: size, flexShrink: 0, borderRadius: radius, background: bg, color: '#fff' }}>{children}</span>
);

/** The grey note under a status (46's three chips, 52's privacy note). */
const Note = ({ children, icon, mt = 22, tone = 'grey' }: { children: React.ReactNode; icon?: React.ReactNode; mt?: number; tone?: 'grey' | 'green' }) => (
  <div
    className={tone === 'grey' ? 'su-n' : undefined}
    style={{ display: 'flex', gap: 10, marginTop: mt, borderRadius: 12, padding: '11px 13px', background: tone === 'green' ? GREEN_CARD : undefined }}
  >
    {icon ? <span style={{ display: 'flex', marginTop: 1, flexShrink: 0, color: tone === 'green' ? BRAND_DEEP : INK2 }}>{icon}</span> : null}
    <p style={{ ...HELP, flex: 1, fontSize: 13.5, lineHeight: '18px', color: tone === 'green' ? BRAND_DEEP : INK2 }}>{children}</p>
  </div>
);

/** The 6-well code input on 35–37 and 45: grey wells, and one white ringed active well. */
const KeyRow = ({ value, caret, error, muted, mt = 22, size = 50, focusIndex, frame, dim, sepRing, shake }: {
  value: string; caret?: boolean; error?: boolean; muted?: boolean; mt?: number; size?: number; focusIndex?: number;
  /** 35–37 · the frame's cells are fixed 46 × 58 at 14 px radius with 26 px digits, centred on
   *  the design's own pitch (10 px for `formScreen`'s extra, 8 px inside `Cells`). The ring is
   *  inset, because Tailwind's `ring-*` is. `dim` is row 37's `opacity-40` wrapper and `sepRing`
   *  the `ring-1 ring-sep` the same helper leaves on an empty box. */
  /** Row 36's boxes shake as the screen arrives: the flow has no persistent cell, so the shake
   *  is asked for by the route rather than derived from a change. */
  frame?: boolean; dim?: boolean; sepRing?: boolean; shake?: boolean;
}) => {
  /* The chapter's code rules, from row 35's own line in `04-screen-motion`: a digit drops in on
     the tap spring, the focus ring slides to the next box in 120 ms, and a wrong code shakes
     ±6 px once. Each one answers a *change*, so a plate whose value never moves — every plate in
     the Book — paints none of them and is captured exactly as before. */
  const was = useRef<string | null>(null);
  const errWas = useRef<boolean | null>(null);
  const [fresh, setFresh] = useState(-1);
  const [bad, setBad] = useState(false);
  useLayoutEffect(() => {
    const last = was.current;
    was.current = value;
    if (last === null || value.length <= last.length) return undefined;
    haptic('selection');
    setFresh(value.length - 1);
    const t = window.setTimeout(() => setFresh(-1), 420);
    return () => window.clearTimeout(t);
  }, [value]);
  useLayoutEffect(() => {
    const last = errWas.current;
    errWas.current = !!error;
    if (last === null || last || !error) return undefined;
    haptic('warning');
    setBad(true);
    const t = window.setTimeout(() => setBad(false), 320);
    return () => window.clearTimeout(t);
  }, [error]);
  if (frame) {
    const pitch = error || sepRing ? 8 : 10;
    return (
      <div
        className={bad || shake ? 'su-m-shake' : undefined}
        style={{
          position: 'relative',
          display: 'flex',
          justifyContent: 'center',
          gap: pitch,
          marginTop: mt,
          paddingInline: error || sepRing ? 24 : 20,
          ...(dim ? { opacity: 0.4 } : null),
        }}
      >
        {Array.from({ length: 6 }, (_, i) => (
          <span
            key={i}
            className={error ? 'su-bad' : focusIndex === i ? 'su-focus' : 'su-n'}
            style={{
              display: 'grid',
              placeItems: 'center',
              width: 46,
              height: 58,
              flexShrink: 0,
              borderRadius: 14,
              fontFamily: FONT,
              fontSize: 26,
              fontWeight: error || sepRing ? 700 : 600,
              color: error ? RED : INK,
              ...(sepRing && !error && i >= value.length ? { boxShadow: 'inset 0 0 0 1px var(--line)' } : null),
            }}
          >
            {i === fresh && value[i] ? <span className="su-m-digit">{value[i]}</span> : (value[i] ?? '')}
          </span>
        ))}
        {focusIndex != null && !error ? (
          /* the ring the design paints on the active box, drawn once and slid along the row */
          <span
            className="su-m-ring"
            aria-hidden="true"
            style={{ left: `calc(50% - ${((6 * 46 + 5 * pitch) / 2).toFixed(1)}px)`, transform: `translateX(${focusIndex * (46 + pitch)}px)` }}
          />
        ) : null}
      </div>
    );
  }
  return (
  <div style={{ display: 'flex', gap: 9, marginTop: mt }}>
    {Array.from({ length: 6 }, (_, i) => {
      const filled = i < value.length;
      const active = !!caret && i === value.length;
      /* 45 fills all six boxes and still draws the keyboard, so the last box
         keeps the focus ring while its digit stays on screen. */
      const focused = focusIndex === i || active;
      return (
        <span
          key={i}
          className={active ? undefined : 'su-n'}
          style={{
            display: 'grid',
            placeItems: 'center',
            height: size,
            flex: 1,
            borderRadius: 12,
            border: focused ? `1.7px solid ${BRAND}` : error ? `1.7px solid ${RED}` : '1.7px solid transparent',
            background: focused ? 'var(--surface)' : error ? 'rgba(220,38,38,0.06)' : undefined,
            fontFamily: FONT,
            fontSize: 21,
            fontWeight: 500,
            color: error ? RED : INK,
          }}
        >
          {filled ? (
            <span style={{ opacity: muted ? 0.38 : 1 }}>{value[i]}</span>
          ) : active ? (
            <span style={{ height: 22, width: 2, borderRadius: 1, background: BRAND }} />
          ) : null}
        </span>
      );
    })}
  </div>
  );
};

/** 36 · the pad the frame draws under a wrong code: not row 26's iOS keyboard but the design's
 *  own 3 × 4 grid — `bg-fill/60 px-3 pt-2 pb-8`, keys 48 px tall at 10 px radius on `bg-card`
 *  with `shadow-sm` and a 22 px mark, on an 8 px pitch. The panel is the frame's translucent
 *  fill flattened over the page: (245,245,246) light, (17,17,18) dark. */
const NumPad: React.FC<{ onKey?: (key: string) => void }> = ({ onKey }) => (
  <div className="su-numpad" style={{ paddingInline: 12, paddingTop: 8, paddingBottom: 32, userSelect: 'none' }}>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '↵'].map((key) => (
        <button
          type="button"
          key={key}
          onClick={() => onKey?.(key)}
          aria-label={key === '⌫' ? 'Delete' : key === '↵' ? 'Verify' : `Digit ${key}`}
          className="su-m-surf su-m-surf-sm hit-44"
          style={{
            height: 48,
            borderRadius: 10,
            display: 'grid',
            placeItems: 'center',
            padding: 0,
            border: 'none',
            background: 'var(--surface)',
            boxShadow: '0 1px 2px 0 rgba(0,0,0,0.05)',
            color: INK,
            fontFamily: FONT,
            fontSize: 22,
            cursor: 'pointer',
          }}
        >
          {key}
        </button>
      ))}
    </div>
  </div>
);

/** The numeric pad 36 prints in place of a button: grey keycaps, 3 × 4. */
const Keypad = ({ onKey }: { onKey: (key: string) => void }) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 7 }}>
    {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '⏎'].map((key) => (
      <button
        key={key}
        type="button"
        onClick={() => onKey(key)}
        className="su-n hit-44"
        style={{ height: 42, borderRadius: 9, border: 'none', color: INK, fontFamily: FONT, fontSize: 20, cursor: 'pointer' }}
      >
        {key}
      </button>
    ))}
  </div>
);

/** 51 · the confetti the design throws: 48 pieces, 7–12 px, deterministic. */
const CONFETTI: Array<[number, number, string, number]> = Array.from({ length: 48 }, (_, i) => {
  const colours = ['#ffd52e', '#ff8a3d', '#4fc3f7', '#ffffff', '#ff6b8a'];
  const top = (i * 137 + 13) % 800;
  const left = (i * 97 + 21) % 350;
  const size = 7 + ((i * 5) % 6);
  return [top, left, colours[i % colours.length], size] as [number, number, string, number];
});

/** 45 · the system keyboard the design draws, laid out as iOS lays it out. */
const KB_ROWS: string[][] = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['⇧', 'z', 'x', 'c', 'v', 'b', 'n', 'm', '⌫'],
];
const Keyboard = () => (
  <div className="su-kb" aria-hidden="true" style={{ paddingTop: 7, paddingBottom: 'max(26px, env(safe-area-inset-bottom, 0px))', userSelect: 'none' }}>
    {KB_ROWS.map((row, r) => (
      <div key={r} style={{ display: 'flex', gap: 6, paddingInline: 3, marginTop: r === 0 ? 0 : 8 }}>
        {row.map((key) => (
          <span
            key={key}
            className={`su-key${key.length > 1 ? ' su-key-mod' : ''}`}
            style={{ flex: 1, height: 44, borderRadius: 5, display: 'grid', placeItems: 'center', fontFamily: FONT, fontSize: key.length > 1 ? 17 : 22 }}
          >
            {key}
          </span>
        ))}
      </div>
    ))}
    <div style={{ display: 'flex', gap: 6, paddingInline: 3, marginTop: 8 }}>
      <span className="su-key su-key-mod" style={{ flex: 1.3, height: 44, borderRadius: 5, display: 'grid', placeItems: 'center', fontFamily: FONT, fontSize: 15 }}>123</span>
      <span className="su-key" style={{ flex: 5, height: 44, borderRadius: 5, display: 'grid', placeItems: 'center', fontFamily: FONT, fontSize: 15 }}>space</span>
      <span className="su-key su-key-mod" style={{ flex: 1.9, height: 44, borderRadius: 5, display: 'grid', placeItems: 'center', fontFamily: FONT, fontSize: 15 }}>return</span>
    </div>
  </div>
);

/** 26 · the numeric pad the frame draws under the matric field (`Keyboard mode="num"`).
 *  Laid out to the frame's own boxes: a 277 px panel, 6 px above, 30 px below, rows 44 px tall
 *  on an 11 px pitch, 34 px keys at x 3 that flex down to 33 and 29.8, 42 px modifiers, a
 *  92 px return and the 24 px mark pair 28 px in from the edges. The container colour is the
 *  frame's translucent mix flattened over the page: (221,221,225) light, (32,32,33) dark. */
const NUM_ROWS = [['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], ['-', '/', ':', ';', '(', ')', '₦', '&', '@', '"'], ['.', ',', '?', '!', "'"]];
const NumKeyboard = () => (
  <div className="su-kbn" aria-hidden="true" style={{ paddingTop: 6, paddingBottom: 30, userSelect: 'none' }}>
    <div style={{ paddingInline: 3 }}>
      {NUM_ROWS.map((row, r) => (
        <div
          key={r}
          style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: r === 0 ? 0 : 11, paddingInline: r === 1 ? 16 : 0 }}
        >
          {r === 2 ? <span className="su-key su-key-mod" style={{ width: 42, height: 44, borderRadius: 8, display: 'grid', placeItems: 'center' }}><DsArrowUp size={20} /></span> : null}
          {row.map((key) => (
            <span key={key} className="su-key" style={{ width: 34, height: 44, borderRadius: 8, display: 'grid', placeItems: 'center', fontFamily: FONT, fontSize: 22, flexShrink: 1 }}>{key}</span>
          ))}
          {r === 2 ? <span className="su-key su-key-mod" style={{ width: 42, height: 44, borderRadius: 8, display: 'grid', placeItems: 'center' }}><DsBackspace size={20} /></span> : null}
        </div>
      ))}
      <div style={{ display: 'flex', gap: 6, marginTop: 11 }}>
        <span className="su-key su-key-mod" style={{ width: 44, height: 44, borderRadius: 8, display: 'grid', placeItems: 'center', fontFamily: FONT, fontSize: 15 }}>ABC</span>
        <span className="su-key" style={{ flex: 1, height: 44, borderRadius: 8, display: 'grid', placeItems: 'center', fontFamily: FONT, fontSize: 16 }}>space</span>
        <span style={{ width: 92, height: 44, borderRadius: 8, display: 'grid', placeItems: 'center', fontFamily: FONT, fontSize: 16, background: BRAND, color: ON_BRAND }}>return</span>
      </div>
    </div>
    <div style={{ display: 'flex', justifyContent: 'space-between', paddingInline: 28, marginTop: 8, color: INK2 }}>
      <DsSmilePlus size={24} />
      <DsMic size={24} />
    </div>
  </div>
);

/** A green tick line: 38's rules and 39's promises. */
const TickLine = ({ icon, children, mt = 14, colour }: { icon?: React.ReactNode; children: React.ReactNode; mt?: number; colour?: string }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: mt }}>
    {icon ? (
      <span style={{ display: 'flex', flexShrink: 0, color: colour ?? BRAND_TEXT }}>{icon}</span>
    ) : (
      <span style={{ display: 'grid', placeItems: 'center', height: 20, width: 20, flexShrink: 0, borderRadius: '50%', background: BRAND, color: ON_BRAND }}>
        <Check size={12} strokeWidth={3.6} aria-hidden="true" />
      </span>
    )}
    <span style={{ ...VALUE, flex: 1, fontSize: 16, lineHeight: '20px', color: INK }}>{children}</span>
  </div>
);

/** A label-and-value row: 47's queue lines, hairlines only, no card. */
const StatRow = ({ label, value, last }: { label: string; value: React.ReactNode; last?: boolean }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingBlock: 15, borderBottom: last ? 'none' : '1px solid var(--line)' }}>
    <span style={{ fontFamily: FONT, fontSize: 15, lineHeight: '19px', color: INK2 }}>{label}</span>
    <span style={{ fontFamily: FONT, fontSize: 15, fontWeight: 700, lineHeight: '19px' }}>{value}</span>
  </div>
);

/** The pill badge: 45's VALID, 53's WAITING, 50's NOW. */
const Badge = ({ children, tone = 'green' }: { children: React.ReactNode; tone?: 'green' | 'amber' }) => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      height: 21,
      borderRadius: 11,
      paddingInline: 8,
      background: tone === 'green' ? GREEN_CARD : AMBER_BG,
      fontFamily: FONT,
      fontSize: 10.5,
      fontWeight: 700,
      letterSpacing: '0.06em',
      textTransform: 'uppercase',
      color: tone === 'green' ? BRAND_DEEP : AMBER_TEXT,
    }}
  >
    {children}
  </span>
);

/** The green text button the design uses for every secondary action. */
const TextLink: React.FC<{ children: React.ReactNode; onClick?: () => void; icon?: React.ReactNode }> = ({ children, onClick, icon }) => (
  <button
    type="button"
    onClick={onClick}
    className="hit-44"
    style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', height: 44, border: 'none', background: 'transparent', fontFamily: FONT, fontSize: 16, fontWeight: 600, color: BRAND_TEXT, cursor: 'pointer' }}
  >
    {icon}
    {children}
  </button>
);

/** A centred status page: tile, title, body, then the design's foot. */
const StatusPage = ({ children, foot, top = 130 }: { children: React.ReactNode; foot: React.ReactNode; top?: number }) => (
  <Screen back={false} foot={foot}>
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', paddingTop: `max(${top}px, calc(env(safe-area-inset-top, 0px) + ${top - 54}px))` }}>{children}</div>
  </Screen>
);

interface Props {
  departments: string[];
  /** The faculty each department sits in, same order — the picker groups by it. */
  faculties?: string[];
  state: SignupState;
  onState: (next: SignupState) => void;
  onSubmit?: (record: SignupRecord) => void;
  /**
   * Capture door (`?signup=invite&kb=1`): 45 is the one frame the design draws
   * with the system keyboard up, and a web page cannot raise one on its own, so
   * the frame asks for it the way row 14 asks for Face ID.
   */
  keyboard?: boolean;
  /**
   * Live mount (Chapter 01's Create account): the role picker hands its choice back to the
   * app instead of walking the chapter's own states, so the real form — validation, Turnstile,
   * submit — stays the only path that writes anything. The capture doors never pass it.
   */
  onRole?: (role: LiveSignupRole) => void;
}

export const SignupFlow: React.FC<Props> = ({ departments, faculties, state, onState, onSubmit, keyboard = false, onRole }) => {
  const [record, setRecord] = useState<SignupRecord>({
    role: 'student',
    matric: 'GSU/ST/0457',
    fullName: 'Fatima Danjuma',
    department: 'Computer Science',
    level: '100',
    handle: 'CSC 301 · CSC 205',
    recoveryEmail: 'bursary@gsu.edu.ng',
    password: 'campus123',
    birthday: '',
    invite: '',
    proof: 'none',
    confirm: 'wrongpass9',
    office: 'Bursary',
    officeId: 'GSU/ST/0912',
    resetId: 'GSU/21/CSC/1042',
  });
  const [showPassword, setShowPassword] = useState(false);
  /* Rows 25–34 print the pages' own filled values; each field is a real input, and
     what a person types wins over the page's value from then on. */
  const [edit, setEdit] = useState<Record<string, string>>({});
  const val = (key: string, seed: string) => edit[key] ?? seed;
  const set = (key: string) => (next: string) => setEdit((prev) => ({ ...prev, [key]: next }));
  const [code, setCode] = useState('');
  const narrow = useNarrow();
  const patch = (next: Partial<SignupRecord>) => setRecord((prev) => ({ ...prev, ...next }));
  /* Rows 35–37: the door has no service to check a code against, so a completed entry runs the
     wrong-code branch the rows print — the boxes shake once, clear after 400 ms (the chapter's
     own rule), and a fifth try takes the person to Too many attempts (row 237). `note` is the
     pack's toast, `confirm` row 42's remove dialog. All three are empty at rest, so every plate
     in the Book paints what it painted before motion was wired. */
  const tries = useRef(0);
  const [codeBad, setCodeBad] = useState(false);
  const [note, setNote] = useState<{ text: string; out: boolean } | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  /* `leave` holds the state being moved away from for as long as its transition runs. The
     chapter has no router of its own — `onState` is the door's — so the screen that is leaving
     is not kept mounted, and the pack's page transitions need it. It is re-rendered from the
     same `tree` for the length of the animation and then dropped. */
  const [leave, setLeave] = useState<SignupState | null>(null);
  const enterRef = useRef<HTMLDivElement | null>(null);
  const leaveRef = useRef<HTMLDivElement | null>(null);
  const go = (next: SignupState) => {
    if (next !== state && SU_ROUTES[next]) setLeave(state);
    onState(next);
  };
  /* a code the door cannot accept: shake, then the chapter's 400 ms clear, five strikes to 237 */
  const rejectCode = () => {
    setCodeBad(true);
    window.setTimeout(() => {
      setCodeBad(false);
      setEdit((prev) => ({ ...prev, code: '' }));
    }, 400);
    tries.current += 1;
    /* Two strikes stay on row 35 — shake, clear, retype. The third one moves to row 36, which is
       the frame's own wrong-code page ("2 tries left"), so that row has a real arrival instead of
       only the capture deep link; a fifth strike is row 237. */
    if (tries.current >= 5) window.setTimeout(() => go('locked'), 420);
    else if (tries.current === 3) window.setTimeout(() => go('code-wrong'), 420);
  };
  const pushCode = (key: string) => {
    setEdit((prev) => {
      const cur = prev.code ?? '48210';
      if (key === '⌫') return { ...prev, code: cur.slice(0, -1) };
      if (key === '↵' || cur.length >= 6) { rejectCode(); return prev; }
      const next = cur + key;
      if (next.length === 6) window.setTimeout(rejectCode, 140);
      return { ...prev, code: next };
    });
  };
  /* the pattern's own hold (3 s) and exit (180 ms), from `toast` in the library */
  const toast = (text: string) => {
    haptic('light');
    setNote({ text, out: false });
    window.setTimeout(() => setNote((n) => (n ? { ...n, out: true } : n)), 3000);
    window.setTimeout(() => setNote(null), 3180);
  };
  const password = passwordProblems(record.password);
  /* 38 and 39 keep their own small state: the eye, and the terms tick. */
  const [consent, setConsent] = useState(true);
  const patchPassword = (next: string) => {
    setEdit((prev) => ({ ...prev, pw: next }));
    patch({ password: next });
  };
  const deptList = departments.length ? departments : ['Computer Science'];

  /* One tree per state. Taking the state as a parameter — and shadowing the prop with it — is
     what lets a transition draw the screen being left underneath the one arriving. */
  const tree = (state: SignupState): React.ReactNode => {
  switch (state) {
    /* ---- 15 · Lock GSU Connect with Face ID ------------------------- */
    case 'faceid-offer':
      return (
        <Screen
          back={false}
          top={narrow ? 34 : 144}
          footStyle={{ paddingTop: 0, paddingBottom: narrow ? 18 : 27 }}
          foot={
            <>
              <Btn onClick={() => go('faceid-why')} icon={<FaceMark size={22} colour="#fff" dots />}>
                Use Face ID
              </Btn>
              <div style={{ marginTop: 11 }}>
                <Btn tone="link" onClick={() => go('role')}>
                  Not now
                </Btn>
              </div>
            </>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
            <span
              style={{
                display: 'grid',
                placeItems: 'center',
                height: narrow ? 84 : 104,
                width: narrow ? 84 : 104,
                borderRadius: narrow ? 24 : 30,
                background: TILE_GRADIENT,
                boxShadow: '0 10px 22px rgba(0,0,0,0.16)',
              }}
            >
              <FaceMark size={narrow ? 42 : 52} colour="#fff" dots />
            </span>
            <h1 style={{ ...title(28, narrow ? 31 : 34), marginTop: narrow ? 14 : 22 }}>Lock GSU Connect with Face ID</h1>
            <p style={{ ...SUB, fontSize: narrow ? 16 : 18, lineHeight: narrow ? '20px' : '22px', marginTop: narrow ? 7 : 9, maxWidth: 340 }}>
              You’ll stay signed in. Face ID simply keeps your chats and anonymous posts private if someone borrows your phone.
            </p>
          </div>
          <>
          <div className="su-n" style={{ marginTop: narrow ? 16 : 33, borderRadius: 20, paddingBlock: narrow ? 15 : 18, paddingInline: narrow ? 15 : 14 }}>
            {[
              [DsLock as IconShape, 'Asks only after you leave the app for a while'],
              [DsKey as IconShape, 'Also guards password changes and account deletion'],
              [DsShieldTick as IconShape, 'Your face never leaves your phone'],
            ].map(([Icon, text]) => (
              <div key={text as string} style={{ display: 'flex', alignItems: 'flex-start', gap: narrow ? 10 : 8, paddingBlock: 2.5 }}>
                <Icon size={narrow ? 24 : 22} style={{ flexShrink: 0, color: BRAND }} />
                <p style={{ ...CARD_BODY, fontSize: narrow ? 16 : 17.5, lineHeight: narrow ? '21px' : '23.5px', color: INK, maxWidth: narrow ? 210 : 277 }}>{text as string}</p>
              </div>
            ))}
          </div>
          </>
        </Screen>
      );

    /* ---- 16 · Why Face ID? ----------------------------------------- */
    case 'faceid-why':
      return (
        <Screen
          onBack={() => go('faceid-offer')}
          footStyle={{ paddingTop: 0, paddingBottom: narrow ? 12 : 27 }}
          foot={
            <>
              <Btn onClick={() => go('locked')} icon={<FaceMark size={22} colour="#fff" dots />}>
                Turn on Face ID
              </Btn>
              <div style={{ marginTop: narrow ? 4 : 11 }}>
                <Btn tone="link" onClick={() => go('role')}>
                  Not now
                </Btn>
              </div>
            </>
          }
        >
          <h1 style={{ ...title(narrow ? 26 : 34), marginTop: narrow ? 2 : 6 }}>Why Face ID?</h1>
          <p style={{ ...SUB, fontSize: narrow ? 15 : 18, lineHeight: narrow ? '19px' : '22px', marginTop: narrow ? 5 : 10 }}>
            You only sign in once. After that the app stays open, so Face ID is not for logging in.
          </p>
          <div style={{ ...COL, gap: narrow ? 5 : 8, marginTop: narrow ? 10 : 24 }}>
            {whyCards.map((card) => (
              <div key={card.head} style={{ display: 'flex', alignItems: 'flex-start', gap: narrow ? 8 : 10, borderRadius: 18, paddingBlock: narrow ? 5 : 14, paddingLeft: narrow ? 9 : 12, paddingRight: 4, background: 'var(--surface)', boxShadow: '0 0 0 0.5px var(--line)' }}>
                <span style={{ display: 'grid', placeItems: 'center', height: narrow ? 34 : 44, width: narrow ? 34 : 44, flexShrink: 0, borderRadius: narrow ? 11 : 14, background: card.tile, color: '#fff' }}>
                  {card.face ? <FaceMark size={narrow ? 19 : 24} colour="#fff" dots /> : card.icon ? <card.icon size={narrow ? 19 : 24} /> : null}
                </span>
                <div style={{ minWidth: 0 }}>
                  <p style={{ ...CARD_TITLE, fontSize: narrow ? 15 : 17, lineHeight: narrow ? '19px' : '20px' }}>
                    <span style={{ fontWeight: 400, color: INK }}>{card.head.slice(0, 1)}</span> {card.head.slice(2)}
                  </p>
                  <p style={{ ...CARD_BODY, fontSize: narrow ? 13.5 : 15, lineHeight: narrow ? '17px' : '19px', marginTop: narrow ? 3 : 6 }}>{card.body}</p>
                </div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: narrow ? 6 : 8, marginTop: narrow ? 8 : 16, borderRadius: 16, paddingBlock: narrow ? 5 : 13, paddingLeft: narrow ? 9 : 12, paddingRight: narrow ? 9 : 12, background: SUNKEN }}>
            <Info size={narrow ? 15 : 18} style={{ flexShrink: 0, color: INK2, marginTop: 2 }} aria-hidden="true" />
            <p style={{ ...CARD_BODY, fontSize: narrow ? 13.5 : 15, lineHeight: narrow ? '17px' : '19px', color: INK }}>
              Face ID only appears on the sign-in screen if App Lock is on and your session has ended. Without it, you never see it.
            </p>
          </div>
        </Screen>
      );

    /* ---- 17 · GSU Connect is locked -------------------------------- */
    case 'locked':
      return (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 70,
            overflowY: 'auto',
            background: 'linear-gradient(180deg,#079b68 0%,#048a5c 20%,#02402c 78%)',
            fontFamily: FONT,
          }}
        >
          <div style={{ margin: '0 auto', display: 'flex', minHeight: '100%', width: '100%', maxWidth: 576, flexDirection: 'column', paddingInline: 20, color: '#fff' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: narrow ? 176 : 284 }}>
              <span style={{ display: 'grid', placeItems: 'center', height: narrow ? 84 : 98, width: narrow ? 84 : 98, borderRadius: narrow ? 24 : 29, background: LOCK_TILE, boxShadow: `inset 0 0 0 1px ${LOCK_RIM}` }}>
                <DsLockBig size={narrow ? 44 : 52} />
              </span>
              <h1 style={{ ...title(narrow ? 24 : 28), letterSpacing: '-0.036em', color: '#fff', marginTop: narrow ? 18 : 24 }}>GSU Connect is locked</h1>
              <p style={{ ...SUB, fontSize: narrow ? 15 : 18, lineHeight: narrow ? '19px' : '22px', color: 'rgba(255,255,255,0.86)', marginTop: narrow ? 8 : 12 }}>Look at your phone to unlock</p>
              <div style={{ marginTop: narrow ? 24 : 40 }}>
                <FaceMark size={narrow ? 56 : 67} stroke={2.6} colour="#fff" dots square />
              </div>
            </div>
            <div style={{ marginTop: 'auto', paddingBottom: narrow ? 20 : 52 }}>
              <div>
                <Btn tone="white" onClick={() => go('role')}>
                  <span style={{ ...BTN_TEXT, fontSize: narrow ? 19 : 21 }}>Try Face ID again</span>
                </Btn>
                <button
                  type="button"
                  onClick={() => go('forgot')}
                  style={{ ...ROW, justifyContent: 'center', width: '100%', height: narrow ? 44 : 48, marginTop: narrow ? 8 : 12, border: 'none', background: 'transparent', color: 'rgba(255,255,255,0.82)', fontFamily: FONT, fontSize: narrow ? 16 : 18, fontWeight: 500, cursor: 'pointer' }}
                >
                  Use passcode
                </button>
              </div>
            </div>
          </div>
        </div>
      );

    /* ---- 18 · Reset your password ---------------------------------- */
    case 'forgot':
      return (
        <Screen onBack={() => go('locked')} foot={<Btn onClick={() => go('reset-sent')} disabled={!record.resetId.trim()}>Send reset link</Btn>}>
          <h1 style={{ ...title(35), marginTop: 4 }}>Reset your password</h1>
          <p style={{ ...SUB, marginTop: 10 }}>Enter your matric or staff ID. We’ll email the recovery address you added at sign-up.</p>
          <RingField
            icon={<DsIdCard size={22} />}
            label="Matric / Staff ID"
            value={record.resetId}
            onChange={(v) => patch({ resetId: v })}
            labelMt={21}
            autoFocus
          />
        </Screen>
      );

    /* ---- 19 · Check your email ------------------------------------- */
    case 'reset-sent':
      return (
        <Screen
          onBack={() => go('forgot')}
          footStyle={{ paddingTop: 0, paddingBottom: 21 }}
          foot={
            <>
              <Btn onClick={() => go('new-password')} icon={<DsEnvelope size={22} colour="#fff" />}>
                Open Mail
              </Btn>
              <div style={{ marginTop: 12 }}>
                <Btn tone="link" onClick={() => go('forgot')}>
                  Back to sign in
                </Btn>
              </div>
              <p style={{ ...HELP, fontSize: 14.5, lineHeight: '19px', textAlign: 'center', marginTop: 12 }}>Resend available in 0:24</p>
            </>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', paddingTop: 80 }}>
            <span style={{ display: 'grid', placeItems: 'center', height: 104, width: 104, borderRadius: 30, background: TILE_GRADIENT, boxShadow: '0 10px 22px rgba(0,0,0,0.16)' }}>
              <svg width="62" height="62" viewBox="0 0 48 48" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M29 38H10a5 5 0 0 1-5-5V15a5 5 0 0 1 5-5h28a5 5 0 0 1 5 5v5" />
                <path d="m8 14 16 11 16-11" />
                <path d="m27 33 5 5 9-9" />
              </svg>
            </span>
            <h1 style={{ ...title(28.3), marginTop: 22 }}>Check your email</h1>
            <p style={{ ...SUB, marginTop: 13, maxWidth: 335 }}>
              We sent a reset link to i••••••@gmail.com.<br />
              It expires in 30 minutes.
            </p>
          </div>
        </Screen>
      );

    /* ---- 20 · Choose a new password -------------------------------- */
    case 'new-password':
      return (
        <Screen
          onBack={() => go('reset-sent')}
          foot={narrow ? <Btn onClick={() => go('role')} disabled={password.length > 0 || record.password !== record.confirm}>Save password</Btn> : undefined}
        >
          <h1 style={{ ...title(narrow ? 29 : 35), marginTop: 4 }}>Choose a new password</h1>
          <p style={{ ...SUB, fontSize: narrow ? 15 : 18, lineHeight: narrow ? '19px' : '22px', marginTop: narrow ? 6 : 10 }}>Make it one you haven’t used before.</p>
          <RingField
            icon={<DsLock size={22} />}
            label="New password"
            value={record.password}
            onChange={(v) => patch({ password: v })}
            type={showPassword ? 'text' : 'password'}
            labelMt={narrow ? 12 : 20}
            height={narrow ? 48 : 54}
            autoFocus
            trailing={<EyeToggle on={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
          />
          <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
            <span style={{ height: 6, width: '31.2%', borderRadius: 3, background: RED }} />
            <span style={{ height: 6, flex: 1, borderRadius: 3, background: 'var(--fill-2)' }} />
          </div>
          <p style={{ fontFamily: FONT, fontSize: 16, lineHeight: '21px', fontWeight: 400, color: RED, marginTop: 8 }}>
            Too weak, add more characters
          </p>
          <ul style={{ listStyle: 'none', margin: narrow ? '10px 0 0' : '14px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: narrow ? 4 : 6 }}>
            {[
              ['At least 8 characters', false],
              ['A number', true],
              ['A letter', true],
            ].map(([rule, done]) => (
              <li key={rule as string} style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: FONT, fontSize: 16, color: done ? BRAND : '#8e8e93' }}>
                {done ? (
                  <span style={{ display: 'grid', placeItems: 'center', height: 15, width: 15, borderRadius: '50%', border: `1.5px solid ${BRAND}`, color: BRAND }}>
                    <Check size={9} strokeWidth={3} aria-hidden="true" />
                  </span>
                ) : (
                  <span style={{ height: 15, width: 15, borderRadius: '50%', border: '1.5px solid var(--line-strong)' }} />
                )}
                {rule as string}
              </li>
            ))}
          </ul>
          <RingField
            icon={<DsLock size={22} />}
            label="Confirm new password"
            value={record.confirm}
            onChange={(v) => patch({ confirm: v })}
            type="password"
            error
            labelMt={narrow ? 16 : 26}
            height={narrow ? 48 : 54}
            trailing={<EyeToggle on={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
          />
          <p style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: narrow ? 8 : 10, fontFamily: FONT, fontSize: 16, fontWeight: 500, color: RED }}>
            <Info size={18} aria-hidden="true" /> Passwords don’t match yet
          </p>
          {narrow ? null : (
            <div style={{ marginTop: 20 }}>
              <Btn onClick={() => go('role')} disabled={password.length > 0 || record.password !== record.confirm}>
                Save password
              </Btn>
            </div>
          )}
        </Screen>
      );

    /* ---- 21 · Who are you at GSU? ---------------------------------- */
    /* Re-measured against the Book's frame on pass 3. The frame is the reference of record:
       `comparison/design-vs-app/signup/design/21-su-role.png` is byte-identical to a fresh
       render of `renderer/src/screens/s1.tsx`, so its DOM numbers can be read straight off
       the plate. Everything below is the frame's own metric at 390/375; only `narrow` (320,
       where the Book prints no frame) keeps this chapter's earlier reflow. */
    case 'role': {
      /* `subW` reproduces the frame's line break in our own face. Both columns are narrower
         than the frame's only where the break must be held: measured in the DOM probe (the
         element's own computed font, width:max-content) 'Matric number · reviewed in' is
         168.2 and '…in under' is 207.4, so the 214 px frame column would carry 'under' up —
         196 holds the Book's break and is inside the column, so nothing moves visibly. */
      const roles = [
        { key: 'student', title: 'Student', sub: 'Matric number · reviewed in under 24h', icon: DsCap, subW: narrow ? 176 : 196 },
        { key: 'lecturer', title: 'Lecturer', sub: 'Staff ID · approved by admin', icon: DsBoard },
        { key: 'staff', title: 'Staff or office', sub: 'Registry, Bursary, ICT, Security', icon: DsOfficeBlock },
        /* No soft hyphen: the Book prints a plain 'read-only', and the hyphen is already a break
           opportunity, which is where its own line 1 ends. Adding U+00AD after it made the app
           render 'read--only' — the soft hyphen's own glyph on top of the real one. */
        { key: 'applicant', title: 'Applicant', sub: 'Not admitted yet? Wait in a read-only space', icon: DsSparkle },
      ] as const;
      const chosen = roles[0];
      return (
        <>
          <Screen
            onBack={() => go('new-password')}
            count="1 of 6"
            /* the frame: Page pt-54, NavBar h-48 px-4, the chevron's ink at x 8, "1 of 6" at 13 px */
            navTop={narrow ? undefined : 54}
            navPad={narrow ? 20 : 16}
            countSize={narrow ? 16 : 13}
            backSize={narrow ? undefined : 28}
            backFlush={!narrow}
            foot={<Btn text={narrow ? undefined : 17} onClick={() => (onRole ? onRole('student') : go('matric'))}>Continue</Btn>}
            /* the frame's Foot is bottom-[34px]; 34 is also the real iOS bottom inset */
            footStyle={narrow ? undefined : { paddingBottom: 'max(34px, env(safe-area-inset-bottom, 0px))' }}
          >
            <Bar segments={6} done={1} mt={0} />
            {/* the frame's Head is px-6 pt-2 under mt-4: 4 px deeper than the card column */}
            <div style={{ paddingInline: narrow ? 0 : 4, marginTop: narrow ? 14 : 16, paddingTop: narrow ? 0 : 8 }}>
              <h1 style={{ ...title(narrow ? 28 : 32, narrow ? undefined : 35.2), ...(narrow ? null : { letterSpacing: '-0.03em' }) }}>
                Who are you at GSU?
              </h1>
              {/* The frame's line break, measured: 'This sets up your verified badge and' 258.7,
                  '…and what' 297.8, '…and what you' 326.1. The frame's box is 342 and Inter fits
                  'and what' (310.5) but not 'you' (≈340), so the Book prints '…badge and what /
                  you can do.' We are narrower, so an uncapped 342 line takes 'you' up: the column
                  is capped at 310 — inside the frame's own box, holding its exact two lines. */}
              <p style={{ ...SUB, fontSize: narrow ? 15 : 16, lineHeight: narrow ? '19px' : '22px', marginTop: narrow ? 5 : 8, maxWidth: narrow ? 316 : 310 }}>
                This sets up your verified badge and what you can do.
              </p>
            </div>
            <div style={{ ...COL, gap: narrow ? 6 : 12, marginTop: narrow ? 10 : 20 }}>
              {roles.map((role) => {
                const Icon = role.icon;
                const on = role.key === chosen.key;
                return (
                  <button
                    key={role.key}
                    type="button"
                    aria-pressed={on}
                    className={on ? 'hit-44' : 'hit-44 su-n'}
                    onClick={() => {
                      /* the frame's note: 'Tap a card to select (haptic).' */
                      haptic('light');
                      if (onRole) onRole(role.key);
                      else if (role.key === 'student') go('matric');
                      else go(`role-${role.key}` as SignupState);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: narrow ? 11 : 16,
                      width: '100%',
                      borderRadius: narrow ? 20 : 24,
                      paddingBlock: narrow ? 6 : 16,
                      paddingInline: narrow ? 10 : 16,
                      textAlign: 'left',
                      cursor: 'pointer',
                      border: 'none',
                      background: on ? 'var(--brand-soft)' : undefined,
                      boxShadow: on ? `0 0 0 2px ${BRAND}` : 'none',
                    }}
                  >
                    <span style={{ display: 'grid', placeItems: 'center', height: narrow ? 42 : 48, width: narrow ? 42 : 48, flexShrink: 0, borderRadius: narrow ? 13 : 16, background: on ? BRAND : 'var(--surface)', color: on ? ON_BRAND : INK2 }}>
                      <Icon size={narrow ? 23 : 26} />
                    </span>
                    <span style={{ minWidth: 0, flex: 1, maxWidth: narrow ? 190 : undefined }}>
                      <span style={{ display: 'block', fontFamily: FONT, fontSize: narrow ? 17 : 18, fontWeight: 600, lineHeight: narrow ? '21px' : '27px', color: INK }}>{role.title}</span>
                      <span style={{ display: 'block', marginTop: narrow ? 2 : 0, maxWidth: 'subW' in role ? role.subW : undefined, fontFamily: FONT, fontSize: 14, letterSpacing: '-0.01em', lineHeight: narrow ? '18px' : '21px', color: INK2 }}>{role.sub}</span>
                    </span>
                    <span
                      style={{
                        display: 'grid',
                        placeItems: 'center',
                        height: 24,
                        width: 24,
                        flexShrink: 0,
                        borderRadius: '50%',
                        background: on ? BRAND : 'transparent',
                        boxShadow: on ? 'inset 0 0 0 3px var(--brand-soft)' : 'inset 0 0 0 2px var(--line-strong)',
                        color: ON_BRAND,
                      }}
                    >
                      {on ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </Screen>
        </>
      );
    }

    /* ---- 22 · Tell us about your teaching -------------------------- */
    case 'role-lecturer':
      return (
        <Screen
          onBack={() => go('role')}
          header="Lecturer"
          navTop={narrow ? undefined : 54}
          navPad={narrow ? 20 : 16}
          headerSize={narrow ? undefined : 17}
          backSize={narrow ? undefined : 28}
          backFlush={!narrow}
          foot={<Btn text={narrow ? undefined : 17} onClick={() => go('matric')}>Continue</Btn>}
          footStyle={narrow ? undefined : { paddingBottom: 'max(34px, env(safe-area-inset-bottom, 0px))' }}
        >
          {/* Head px-6 pt-2 · title 32/700 on 35.2, tracking -0.03em · Steps mt-1 · fields mt-5, pitch 16 */}
          <div style={{ paddingInline: narrow ? 0 : 4, marginTop: narrow ? 4 : 0, paddingTop: narrow ? 0 : 8 }}>
            <h1 style={{ ...title(narrow ? 35 : 32, narrow ? undefined : 35.2), ...(narrow ? null : { letterSpacing: '-0.03em' }) }}>
              Tell us about your teaching
            </h1>
          </div>
          <Bar segments={4} done={2} mt={narrow ? 2 : 4} />
          <Field frame={!narrow} icon={<DsIdCard size={narrow ? 22 : 20} />} label="Staff ID" value={record.matric} onChange={(v) => patch({ matric: v.toUpperCase() })} labelMt={narrow ? 17 : 20} />
          <Field frame={!narrow} icon={<DsOfficeBlock size={narrow ? 22 : 20} />} label="Department" value={record.department} onChange={(v) => patch({ department: v })} labelMt={narrow ? 17 : 16} />
          <Field frame={!narrow} icon={<DsBook size={narrow ? 22 : 20} />} label="Courses you teach" value={record.handle} onChange={(v) => patch({ handle: v })} labelMt={narrow ? 17 : 16} hint="Students in these courses will see you as their lecturer" hintMt={narrow ? 10 : 6} />
        </Screen>
      );

    /* ---- 23 · Which office are you with? --------------------------- */
    case 'role-staff':
      return (
        <Screen
          onBack={() => go('role')}
          header="Staff or office"
          navTop={narrow ? undefined : 54}
          navPad={narrow ? 20 : 16}
          headerSize={narrow ? undefined : 17}
          backSize={narrow ? undefined : 28}
          backFlush={!narrow}
          foot={<Btn text={narrow ? undefined : 17} onClick={() => go('staff-email')}>Send confirmation link</Btn>}
          footStyle={narrow ? undefined : { paddingBottom: 'max(34px, env(safe-area-inset-bottom, 0px))' }}
        >
          <div style={{ paddingInline: narrow ? 0 : 4, marginTop: narrow ? 4 : 0, paddingTop: narrow ? 0 : 8 }}>
            <h1 style={{ ...title(narrow ? 35 : 32, narrow ? undefined : 35.2), ...(narrow ? null : { letterSpacing: '-0.03em' }) }}>
              Which office are you with?
            </h1>
          </div>
          <Bar segments={4} done={2} mt={narrow ? 2 : 4} />
          <Field frame={!narrow} icon={<DsOffice size={narrow ? 22 : 20} />} label="Office" value={record.office} onChange={(v) => patch({ office: v })} labelMt={narrow ? 17 : 20} />
          <Field frame={!narrow} icon={<DsIdCard size={narrow ? 22 : 20} />} label="Staff ID" value={record.officeId} onChange={(v) => patch({ officeId: v.toUpperCase() })} labelMt={narrow ? 17 : 16} />
          <Field frame={!narrow} icon={<DsEnvelope size={narrow ? 22 : 20} />} label="Work email" value={record.recoveryEmail} onChange={(v) => patch({ recoveryEmail: v })} labelMt={narrow ? 17 : 16} />
        </Screen>
      );

    /* ---- 24 · Welcome, future Gombe student ------------------------ */
    case 'role-applicant':
      return (
        <Screen
          onBack={() => go('role')}
          header="Applicant"
          navTop={narrow ? undefined : 54}
          navPad={narrow ? 20 : 16}
          headerSize={narrow ? undefined : 17}
          backSize={narrow ? undefined : 28}
          backFlush={!narrow}
          foot={<Btn text={narrow ? undefined : 17} onClick={() => go('matric')}>Continue</Btn>}
          footStyle={narrow ? undefined : { paddingBottom: 'max(34px, env(safe-area-inset-bottom, 0px))' }}
        >
          {/* the frame's Head prints title and sub in the same px-6 column: title 32/700,
              sub 16/22. The chapter's SUB is 18 px, which is what pushed this sub to the
              Book's 2 lines only by luck of a wider glyph run — at 18 it breaks after 'a'. */}
          <div style={{ paddingInline: narrow ? 0 : 4, marginTop: narrow ? 4 : 0, paddingTop: narrow ? 0 : 8 }}>
            <h1 style={{ ...title(narrow ? 29 : 32, narrow ? undefined : 35.2), ...(narrow ? null : { letterSpacing: '-0.03em' }) }}>
              Welcome, future Gombe student
            </h1>
            <p style={{ ...SUB, fontSize: 16, lineHeight: narrow ? '20px' : '22px', marginTop: narrow ? 6 : 8 }}>No matric number needed. You’ll get a limited account until you’re admitted.</p>
          </div>
          <Bar segments={4} done={2} mt={narrow ? 10 : 4} />
          <Field frame={!narrow} icon={<DsPerson size={narrow ? 22 : 20} />} label="Full name" value={record.fullName} onChange={(v) => patch({ fullName: v })} labelMt={narrow ? 10 : 20} />
          <Field frame={!narrow} icon={<DsDoc size={narrow ? 22 : 20} />} label="JAMB / application number" value={record.invite || '2025 4421 7788 AB'} onChange={(v) => patch({ invite: v })} labelMt={narrow ? 10 : 16} hint="Optional, helps us confirm you" hintMt={narrow ? 8 : 6} />
          {/* Note: mx-5 mt-4 p-3.5 gap-2.5 r16 · 13.5 on leading-snug · 18 px icon, mt-px */}
          <div className="su-indigo-12" style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginTop: narrow ? 8 : 16, borderRadius: 16, padding: narrow ? 10 : 14 }}>
            <DsLock size={narrow ? 22 : 18} className="su-indigo" style={{ flexShrink: 0, marginTop: narrow ? 1 : 0.5 }} />
            <p className="su-indigo" style={{ ...CARD_BODY, color: undefined, ...(narrow ? null : { fontSize: 13.5, lineHeight: '18.5px', letterSpacing: 0 }) }}>
              Applicants can read public posts and messages from the admissions office. No chatting with students, no anonymous feed.
            </p>
          </div>
        </Screen>
      );

    /* ---- 25 · You made it. Stay connected. ------------------------- */
    case 'role-graduate':
      return (
        <Screen
          onBack={() => go('role')}
          header="Graduate"
          navTop={narrow ? undefined : 54}
          navPad={narrow ? 20 : 16}
          headerSize={narrow ? undefined : 17}
          backSize={narrow ? undefined : 28}
          backFlush={!narrow}
          foot={<Btn text={narrow ? undefined : 17} onClick={() => go('matric')}>Continue</Btn>}
          footStyle={narrow ? undefined : { paddingBottom: 'max(34px, env(safe-area-inset-bottom, 0px))' }}
        >
          <div style={{ paddingInline: narrow ? 0 : 4, marginTop: narrow ? 4 : 0, paddingTop: narrow ? 0 : 8 }}>
            <h1 style={{ ...title(narrow ? 35 : 32, narrow ? undefined : 35.2), ...(narrow ? null : { letterSpacing: '-0.03em' }) }}>
              You made it. Stay connected.
            </h1>
          </div>
          <Bar segments={4} done={2} mt={narrow ? 2 : 4} />
          <Field frame={!narrow} icon={<DsIdCard size={narrow ? 22 : 20} />} label="Matric number" value={val('grad-id', 'GSU/17/ECO/0388')} onChange={set('grad-id')} labelMt={narrow ? 17 : 20} />
          <Field frame={!narrow} icon={<DsCap size={narrow ? 22 : 20} />} label="Year graduated" value={val('grad-year', '2021')} onChange={set('grad-year')} labelMt={narrow ? 17 : 16} />
          <Field frame={!narrow} icon={<DsBook size={narrow ? 22 : 20} />} label="What did you study?" value={val('grad-study', 'Economics')} onChange={set('grad-study')} labelMt={narrow ? 17 : 16} />
          {/* Badge: mt-4 (20 in the Book's own ink rows) mx-5 rounded-full px-2 py-[2px],
              11/700 uppercase tracking-wide, bg indigo/15 · ink runs 8 + 209.3 + 8 = 225.3 */}
          <p className="su-indigo-15 su-indigo" style={{ display: 'inline-block', margin: '20px 0 0', borderRadius: 999, paddingBlock: narrow ? 3 : 2, paddingInline: narrow ? 11 : 8, fontFamily: FONT, fontSize: narrow ? 12 : 11, fontWeight: 700, letterSpacing: narrow ? '0.02em' : '0.025em', lineHeight: narrow ? '14px' : '16.5px' }}>
            GRADUATE BADGE ON YOUR PROFILE
          </p>
        </Screen>
      );

    /* ---- 26 · Your matric number ----------------------------------- */
    /* ---- 26 · Matric number (s1 `su-id`: keyboard up, no foot) ------ */
    case 'matric':
      if (narrow) {
        /* Under 360 the shipped tree is the one every 320 plate was captured with, and it is
           approved: this pass cannot move a 320 plate. */
                return (
          <Screen onBack={() => go('role')} count="2 of 6" footStyle={{ paddingBottom: 0 }} back>
            <Bar segments={6} done={2} mt={0} />
            <h1 style={{ ...title(35), marginTop: 22 }}>Your matric number</h1>
            <p style={{ ...SUB, marginTop: 8 }}>Exactly as on your student ID card.</p>
            <RingField
              icon={<DsIdCard size={22} />}
              label=""
              value={val('id', 'GSU/21/CSC/1042')}
              onChange={set('id')}
              labelMt={22}
              height={58}
              autoFocus
              trailing={<Tick />}
            />
            <p className="su-tint" style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, borderRadius: 16, paddingBlock: 11, paddingInline: 11, fontFamily: FONT, fontSize: 15, lineHeight: '20px', fontWeight: 600, color: BRAND_TEXT }}>
              <DsSparkle size={18} />
              Looks like Computer Science · 2021 intake
            </p>
            <div style={{ marginTop: 24 }}>
              <Btn onClick={() => go('details')}>Continue</Btn>
            </div>
          </Screen>
        );

            /* ---- 27 · Matric looks wrong ----------------------------------- */
      }

      return (
        <Screen
          onBack={() => go('role')}
          count="2 of 6"
          /* the frame: Page pt-54, NavBar h-48 px-4, chevron ink at x 8, the count at 13 px */
          navTop={narrow ? undefined : 54}
          navPad={narrow ? 20 : 16}
          countSize={narrow ? 16 : 13}
          backSize={narrow ? undefined : 28}
          backFlush={!narrow}
          /* the frame draws the pad as a Page overlay, not as a foot */
          foot={keyboard && !narrow ? <NumKeyboard /> : undefined}
          footStyle={keyboard && !narrow ? { paddingInline: 0, paddingBottom: 0 } : undefined}
        >
          <Bar segments={6} done={2} mt={0} frame={!narrow} />
          <div style={{ paddingInline: narrow ? 0 : 4, marginTop: narrow ? 22 : 16, paddingTop: narrow ? 0 : 8 }}>
            <h1 style={{ ...title(narrow ? 35 : 32, narrow ? undefined : 35.2), ...(narrow ? null : { letterSpacing: '-0.03em' }) }}>Your matric number</h1>
            <p style={{ ...SUB, ...(narrow ? null : { fontSize: 16, marginTop: 8 }) }}>Exactly as on your student ID card.</p>
          </div>
          {/* the frame's `mt-5 px-5` block: field, then the tint, then the button — no foot */}
          <div style={{ marginTop: narrow ? 22 : 20 }}>
            {narrow ? (
              <RingField
                icon={<DsIdCard size={22} />}
                label=""
                value={val('id', 'GSU/21/CSC/1042')}
                onChange={set('id')}
                labelMt={0}
                height={58}
                autoFocus
                trailing={<Tick />}
              />
            ) : (
              <Field
                frame
                focus
                icon={<DsIdCard size={20} />}
                label=""
                value={val('id', 'GSU/21/CSC/1042')}
                onChange={set('id')}
                labelMt={0}
                right={<Tick size={22} />}
              />
            )}
            <p className="su-soft" style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, borderRadius: narrow ? 16 : 14, paddingBlock: narrow ? 11 : 10, paddingInline: narrow ? 11 : 12, fontFamily: FONT, fontSize: narrow ? 15 : 14, lineHeight: narrow ? '20px' : '21px', fontWeight: 600, color: BRAND_TEXT }}>
              <DsSparkle size={narrow ? 18 : 16} />
              Looks like Computer Science · 2021 intake
            </p>
            <div style={{ marginTop: narrow ? 24 : 20 }}>
              <Btn text={narrow ? undefined : 17} onClick={() => go('details')}>Continue</Btn>
            </div>
          </div>
        </Screen>
      );

    /* ---- 27 · Matric looks wrong (h2 formScreen, error state) ------- */
    case 'matric-wrong':
      if (narrow) {
        /* Under 360 the shipped tree is the one every 320 plate was captured with, and it is
           approved: this pass cannot move a 320 plate. */
                return (
          <Screen onBack={() => go('matric')} header="Your matric number" foot={<Btn onClick={() => go('details')}>Continue</Btn>}>
            <h1 style={{ ...title(35), marginTop: 4 }}>What’s your matric number?</h1>
            <p style={{ ...SUB, marginTop: 10 }}>It’s printed on your student ID card.</p>
            <RingField
              icon={<DsIdCard size={22} />}
              label="Matric number"
              value={val('bad-id', 'GSU/21/CSC/104')}
              onChange={set('bad-id')}
              labelMt={21}
              height={58}
              error
            />
            <ErrLine>Check the format: GSU/21/CSC/1042 (school / year / dept / number)</ErrLine>
            <button type="button" onClick={() => go('matric-taken')} className="hit-44" style={{ display: 'block', marginTop: 20, border: 'none', background: 'transparent', padding: 0, textAlign: 'left', cursor: 'pointer', fontFamily: FONT, fontSize: 18, fontWeight: 600, color: BRAND_TEXT }}>
              I don’t have a matric number
            </button>
            <p style={{ marginTop: 4, fontFamily: FONT, fontSize: 18, lineHeight: '24px', color: INK2 }}>Where do I find it?</p>
          </Screen>
        );

            /* ---- 28 · This ID already has an account ----------------------- */
      }

      return (
        <Screen
          onBack={() => go('matric')}
          header="Your matric number"
          headerSize={narrow ? undefined : 17}
          backSize={narrow ? undefined : 28}
          backFlush={!narrow}
          navTop={narrow ? undefined : 54}
          navPad={narrow ? 20 : 16}
          foot={<Btn text={narrow ? undefined : 17} onClick={() => go('details')}>Continue</Btn>}
          footStyle={narrow ? undefined : { paddingBottom: 'max(34px, env(safe-area-inset-bottom, 0px))' }}
        >
          <div style={{ paddingInline: narrow ? 0 : 4, paddingTop: narrow ? 4 : 8 }}>
            <h1 style={{ ...title(narrow ? 35 : 32, narrow ? undefined : 35.2), ...(narrow ? null : { letterSpacing: '-0.03em' }) }}>What’s your matric number?</h1>
            <p style={{ ...SUB, ...(narrow ? { marginTop: 10 } : { fontSize: 16, marginTop: 8 }) }}>It’s printed on your student ID card.</p>
          </div>
          <div style={{ marginTop: narrow ? 21 : 20 }}>
            <Field
              frame={!narrow}
              bad={!narrow}
              icon={narrow ? <DsIdCard size={22} /> : <DsIdCard size={20} />}
              label="Matric number"
              value={val('bad-id', 'GSU/21/CSC/104')}
              onChange={set('bad-id')}
              labelMt={0}
              height={narrow ? 58 : 54}
              errorText={narrow ? undefined : 'Check the format: GSU/21/CSC/1042 (school / year / dept / number)'}
            />
            {narrow ? <ErrLine>Check the format: GSU/21/CSC/1042 (school / year / dept / number)</ErrLine> : null}
          </div>
          {/* the frame's `extra`: mt-4, space-y-1, px-5 — a 15/600 link over a 14 px line */}
          <button type="button" onClick={() => go('matric-taken')} className="hit-44" style={{ display: 'block', marginTop: narrow ? 20 : 16, border: 'none', background: 'transparent', padding: 0, textAlign: 'left', cursor: 'pointer', fontFamily: FONT, fontSize: narrow ? 18 : 15, fontWeight: 600, lineHeight: narrow ? '27px' : '22.5px', color: BRAND_TEXT }}>
            I don’t have a matric number
          </button>
          <p style={{ marginTop: 4, fontFamily: FONT, fontSize: narrow ? 18 : 14, lineHeight: narrow ? '24px' : '21px', color: INK2 }}>Where do I find it?</p>
        </Screen>
      );

    /* ---- 28 · This ID already has an account ----------------------- */
    case 'matric-taken':
      if (narrow) {
        /* Under 360 the shipped tree is the one every 320 plate was captured with, and it is
           approved: this pass cannot move a 320 plate. */
                return (
          <Screen onBack={() => go('matric')} header="Your matric number">
            <h1 style={{ ...title(35), marginTop: 4 }}>You may already have an account</h1>
            <p style={{ ...SUB, marginTop: 10 }}>GSU/21/CSC/1042 is already registered.</p>
            <Field icon={<DsIdCard size={22} />} label="Matric number" value={val('taken-id', 'GSU/21/CSC/1042')} labelMt={21} />
            <ChoiceRow tone="green" mt={22}>Sign in instead</ChoiceRow>
            <ChoiceRow tone="grey" mt={10}>Reset my password</ChoiceRow>
            <p style={{ marginTop: 22, textAlign: 'center', fontFamily: FONT, fontSize: 18, fontWeight: 600, color: BRAND_TEXT }}>This isn’t me</p>
          </Screen>
        );

            /* ---- 29 · Your details ----------------------------------------- */
      }

      return (
        <Screen
          onBack={() => go('matric')}
          header="Your matric number"
          headerSize={narrow ? undefined : 17}
          backSize={narrow ? undefined : 28}
          backFlush={!narrow}
          navTop={narrow ? undefined : 54}
          navPad={narrow ? 20 : 16}
        >
          <div style={{ paddingInline: narrow ? 0 : 4, paddingTop: narrow ? 4 : 8 }}>
            <h1 style={{ ...title(narrow ? 35 : 32, narrow ? undefined : 35.2), ...(narrow ? null : { letterSpacing: '-0.03em' }) }}>You may already have an account</h1>
            <p style={{ ...SUB, ...(narrow ? { marginTop: 10 } : { fontSize: 16, marginTop: 8 }) }}>GSU/21/CSC/1042 is already registered.</p>
          </div>
          <div style={{ marginTop: narrow ? 21 : 20 }}>
            <Field frame={!narrow} icon={<DsIdCard size={narrow ? 22 : 20} />} label="Matric number" value={val('taken-id', 'GSU/21/CSC/1042')} labelMt={0} height={narrow ? 58 : 54} />
          </div>
          {/* the frame's `extra`: mx-5 mt-5 space-y-2 with three 52 px pills — the third is
              `v="plain"`, which keeps the box of a real button and paints only ink */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: narrow ? 22 : 20 }}>
            {narrow ? (
              <>
                <ChoiceRow tone="green">Sign in instead</ChoiceRow>
                <ChoiceRow tone="grey">Reset my password</ChoiceRow>
                <p style={{ marginTop: 12, textAlign: 'center', fontFamily: FONT, fontSize: 18, fontWeight: 600, color: BRAND_TEXT }}>This isn’t me</p>
              </>
            ) : (
              <>
                <Btn tone="tint" text={17}>Sign in instead</Btn>
                <Btn tone="gray" text={17}>Reset my password</Btn>
                <Btn tone="plain" text={17}>This isn’t me</Btn>
              </>
            )}
          </div>
        </Screen>
      );

    /* ---- 29 · Your details (s1: photo tile, four fields, no Head) --- */
    case 'details':
      if (narrow) {
        /* Under 360 the shipped tree is the one every 320 plate was captured with, and it is
           approved: this pass cannot move a 320 plate. */
                return (
          <Screen onBack={() => go('matric')} count="3 of 6" foot={<Btn onClick={() => go('photo')}>Continue</Btn>}>
            <Bar segments={6} done={3} mt={0} />
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: narrow ? 6 : 10 }}>
              <div style={{ position: 'relative', height: narrow ? 62 : 95, width: narrow ? 62 : 95 }}>
                <span style={{ display: 'grid', placeItems: 'center', height: narrow ? 62 : 95, width: narrow ? 62 : 95, borderRadius: '50%', background: 'var(--fill-2)', color: INK2 }}>
                  <DsCamera size={narrow ? 20 : 25} />
                </span>
                <span style={{ position: 'absolute', right: narrow ? -2 : -4, bottom: narrow ? -2 : -4, display: 'grid', placeItems: 'center', height: narrow ? 34 : 40, width: narrow ? 34 : 40, borderRadius: '50%', background: BRAND, color: ON_BRAND, boxShadow: '0 0 0 4px var(--surface)' }}>
                  <DsPlus size={narrow ? 18 : 22} />
                </span>
              </div>
            </div>
            <Field label="Full name" value={val('full-name', 'Ibrahim Musa')} onChange={set('full-name')} labelMt={narrow ? 10 : 14} height={narrow ? 46 : 54} />
            <Field label="Display handle" value={val('handle', 'ibro_m')} onChange={set('handle')} labelMt={narrow ? 9 : 17} height={narrow ? 46 : 54} />
            <p style={{ marginTop: narrow ? 5 : 7, fontFamily: FONT, fontSize: narrow ? 13.5 : 15, lineHeight: narrow ? '18px' : '20px', color: INK2 }}>gsuconnect.com/{val('handle', 'ibro_m')}</p>
            <PickWell label="Department" value={val('dept', 'Computer Science')} onClick={() => go('departments')} labelMt={narrow ? 8 : 19} height={narrow ? 46 : 54} fontSize={narrow ? 16 : 18} />
            <PickWell label="Level" value={val('level', '200 Level')} onClick={() => go('levels')} labelMt={narrow ? 8 : 17} height={narrow ? 46 : 54} fontSize={narrow ? 16 : 18} />
          </Screen>
        );

            /* ---- 30 · Profile photo chooser -------------------------------- */
      }

      return (
        <Screen
          onBack={() => go('matric')}
          count="3 of 6"
          navTop={narrow ? undefined : 54}
          navPad={narrow ? 20 : 16}
          countSize={narrow ? 16 : 13}
          backSize={narrow ? undefined : 28}
          backFlush={!narrow}
          foot={<Btn text={narrow ? undefined : 17} onClick={() => go('photo')}>Continue</Btn>}
          footStyle={narrow ? undefined : { paddingBottom: 'max(34px, env(safe-area-inset-bottom, 0px))' }}
        >
          <Bar segments={6} done={3} mt={0} frame={!narrow} />
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: narrow ? 6 : 20 }}>
            <div style={{ position: 'relative', height: narrow ? 62 : 96, width: narrow ? 62 : 96 }}>
              <span className="su-n" style={{ display: 'grid', placeItems: 'center', height: narrow ? 62 : 96, width: narrow ? 62 : 96, borderRadius: '50%', color: INK2 }}>
                <DsCamera size={narrow ? 20 : 32} />
              </span>
              {/* the frame pins the 32 px plus-disc to the tile's own bottom-right corner */}
              <span style={{ position: 'absolute', right: narrow ? -2 : 0, bottom: narrow ? -2 : 0, display: 'grid', placeItems: 'center', height: narrow ? 34 : 32, width: narrow ? 34 : 32, borderRadius: '50%', background: BRAND, color: ON_BRAND, boxShadow: narrow ? '0 0 0 4px var(--surface)' : 'none' }}>
                <DsPlus size={narrow ? 18 : 18} strokeWidth={3} />
              </span>
            </div>
          </div>
          {/* the frame's `mt-5 space-y-3.5 px-5` — one 14 px pitch, no per-field margins */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: narrow ? 0 : 14, marginTop: narrow ? 0 : 20 }}>
            {narrow ? (
              <>
                <Field label="Full name" value={val('full-name', 'Ibrahim Musa')} onChange={set('full-name')} labelMt={10} height={46} />
                <Field label="Display handle" value={val('handle', 'ibro_m')} onChange={set('handle')} labelMt={9} height={46} />
                <p style={{ marginTop: 5, fontFamily: FONT, fontSize: 13.5, lineHeight: '18px', color: INK2 }}>gsuconnect.com/{val('handle', 'ibro_m')}</p>
                <PickWell label="Department" value={val('dept', 'Computer Science')} onClick={() => go('departments')} labelMt={8} height={46} narrow />
                <PickWell label="Level" value={val('level', '200 Level')} onClick={() => go('levels')} labelMt={8} height={46} narrow />
              </>
            ) : (
              <>
                <Field frame label="Full name" value={val('full-name', 'Ibrahim Musa')} onChange={set('full-name')} labelMt={0} />
                <Field frame label="Display handle" value={val('handle', 'ibro_m')} onChange={set('handle')} labelMt={0} hint={`gsuconnect.com/${val('handle', 'ibro_m')}`} hintMt={6} />
                <PickWell frame label="Department" value={val('dept', 'Computer Science')} onClick={() => go('departments')} labelMt={0} />
                <PickWell frame label="Level" value={val('level', '200 Level')} onClick={() => go('levels')} labelMt={0} />
              </>
            )}
          </div>
        </Screen>
      );

    /* ---- 30 · Profile photo chooser (sheet h-360 over the ghost) ---- */
    case 'photo':
      if (narrow) {
        /* Under 360 the shipped tree is the one every 320 plate was captured with, and it is
           approved: this pass cannot move a 320 plate. */
                return (
          <Screen back={false} top={0}>
            <SkeletonList rows={6} />
            <Sheet title="Profile photo" pad={44}>
              <Choice tile={<DsCamera size={24} />} tileBg="#0E9F6E" onClick={() => go('departments')}>Take photo</Choice>
              <div style={{ height: 1, marginLeft: 78, background: 'var(--line)' }} />
              <Choice tile={<DsImage size={24} />} tileBg="#2F80ED" onClick={() => go('departments')}>Choose from library</Choice>
              <div style={{ height: 1, marginLeft: 78, background: 'var(--line)' }} />
              <Choice tile={<span style={{ fontFamily: FONT, fontSize: 15, fontWeight: 700, letterSpacing: '0.02em' }}>AB</span>} tileBg="var(--indigo)" sub="Green circle with IM" onClick={() => go('departments')}>Use my initials</Choice>
              <div style={{ height: 8 }} />
              <Choice tile={<DsTrash size={24} />} tileBg="#FF3B30" red chevron={false} onClick={() => go('photo')}>Remove photo</Choice>
            </Sheet>
          </Screen>
        );

            /* ---- 31 · Department list -------------------------------------- */
      }

      return (
        <Screen back={false} top={narrow ? 0 : 54}>
          <SkeletonList frame rows={6} />
          <Sheet frame title="Profile photo" h={360}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingInline: narrow ? 20 : 16, paddingTop: narrow ? 0 : 4 }}>
              <div className="su-photo-card">
                <Choice frame narrow={narrow} first tile={<DsCamera size={narrow ? 24 : 18} strokeWidth={narrow ? undefined : 2.2} />} tileBg={narrow ? '#0E9F6E' : BRAND} onClick={() => go('departments')}>Take photo</Choice>
                <Choice frame narrow={narrow} tile={<DsImage size={narrow ? 24 : 18} strokeWidth={narrow ? undefined : 2.2} />} tileBg={narrow ? '#2F80ED' : undefined} tileClass={narrow ? undefined : 'su-fill-blue'} onClick={() => go('departments')}>Choose from library</Choice>
                <Choice frame narrow={narrow} tile={narrow ? <span style={{ fontFamily: FONT, fontSize: 15, fontWeight: 700, letterSpacing: '0.02em' }}>IM</span> : <DsCaseUpper size={18} colour="#fff" />} tileBg={narrow ? 'var(--indigo)' : undefined} tileClass={narrow ? undefined : 'su-fill-indigo'} sub="Green circle with IM" onClick={() => go('departments')}>Use my initials</Choice>
              </div>
              <div className="su-photo-card">
                <Choice frame narrow={narrow} first tile={<DsTrash size={narrow ? 24 : 18} />} tileBg={narrow ? '#FF3B30' : undefined} tileClass={narrow ? undefined : 'su-fill-red'} red chevron={false} onClick={() => go('photo')}>Remove photo</Choice>
              </div>
            </div>
          </Sheet>
        </Screen>
      );

    /* ---- 31 · Department list (frame `S`: search + Lbl + Rows) ------ */
    case 'departments': {
      if (narrow) {
        /* Under 360 the shipped tree is the one every 320 plate was captured with, and it is
           approved: this pass cannot move a 320 plate. */
                const facOf = (name: string, i: number) => {
          const f = faculties && faculties[i] ? faculties[i] : '';
          if (!f) return 'Departments';
          return /faculty/i.test(f) ? f : `Faculty of ${f}`;
        };
        const groups: { faculty: string; names: string[] }[] = [];
        deptList.forEach((name, i) => {
          const f = facOf(name, i);
          const last = groups[groups.length - 1];
          if (last && last.faculty === f) last.names.push(name);
          else groups.push({ faculty: f, names: [name] });
        });
        const chosenDept = val('dept', 'Computer Science');
        return (
          <Screen onBack={() => go('details')} header="Department" backLabel="Cancel">
            <div className="su-n" style={{ ...ROW, gap: 10, height: 46, marginTop: 2, borderRadius: 16, paddingInline: 16, color: INK2 }}>
              <DsSearch size={20} />
              <span style={{ fontFamily: FONT, fontSize: 18, color: INK2 }}>Search {deptList.length} departments</span>
            </div>
            {groups.map((group) => (
              <div key={group.faculty}>
                <p style={{ margin: '18px 0 0', fontFamily: FONT, fontSize: 13.5, fontWeight: 600, letterSpacing: '0.055em', color: INK2, textTransform: 'uppercase' }}>{group.faculty}</p>
                <div className="su-g">
                {group.names.map((name, i) => (
                  <div key={name}>
                    {i > 0 ? <div style={{ height: 1, background: 'var(--line)' }} /> : null}
                    <button
                      type="button"
                      onClick={() => { set('dept')(name); go('details'); }}
                      className="hit-44"
                      style={{ ...ROW, justifyContent: 'space-between', width: '100%', minHeight: 52, border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left', fontFamily: FONT, fontSize: 19, color: INK }}
                    >
                      <span>{name}</span>
                      {name === chosenDept ? <DsCheck size={22} color={BRAND_TEXT} /> : null}
                    </button>
                  </div>
                ))}
                </div>
              </div>
            ))}
            <div className="su-g" style={{ marginTop: 26, paddingBottom: 26 }}>
              <Choice tile={<DsPlus size={24} />} tileBg="#F59E0B">My department isn’t listed</Choice>
            </div>
          </Screen>
        );
      }

      const facOf = (name: string, i: number) => {
        const f = faculties && faculties[i] ? faculties[i] : '';
        if (!f) return 'Departments';
        return /faculty/i.test(f) ? f : `Faculty of ${f}`;
      };
      const groups: { faculty: string; names: string[] }[] = [];
      deptList.forEach((name, i) => {
        const f = facOf(name, i);
        const last = groups[groups.length - 1];
        if (last && last.faculty === f) last.names.push(name);
        else groups.push({ faculty: f, names: [name] });
      });
      const chosenDept = val('dept', 'Computer Science');
      return (
        <Screen
          onBack={() => go('details')}
          header="Department"
          backLabel="Cancel"
          navFrame={!narrow}
          headerSize={narrow ? undefined : 17}
          navTop={narrow ? undefined : 54}
          navPad={narrow ? 20 : 16}
        >
          {/* `mx-4` on a page whose own column is 20 wide: the card is 4 px wider on each side */}
          <div className="su-n" style={{ ...ROW, gap: 8, height: narrow ? 46 : 38, marginTop: narrow ? 2 : 0, borderRadius: narrow ? 16 : 12, marginInline: narrow ? 0 : -4, paddingInline: narrow ? 16 : 12, color: INK2 }}>
            <DsSearch size={narrow ? 20 : 17} />
            <span style={{ fontFamily: FONT, fontSize: narrow ? 18 : 16, lineHeight: '24px', color: INK2 }}>Search {deptList.length} departments</span>
          </div>
          {groups.map((group) => (
            <div key={group.faculty}>
              {/* the frame's `Lbl`: full-bleed, pt-5 pb-1.5, 13/600 uppercase at 0.05em */}
              <p style={{ margin: 0, marginInline: narrow ? 0 : -20, paddingInline: narrow ? 0 : 24, paddingTop: narrow ? 18 : 20, paddingBottom: narrow ? 0 : 6, fontFamily: FONT, fontSize: 13, fontWeight: 600, letterSpacing: narrow ? '0.055em' : '0.05em', lineHeight: narrow ? '20.25px' : '19.5px', textTransform: 'uppercase', color: INK2 }}>{group.faculty}</p>
              <div className={narrow ? 'su-g' : 'su-photo-card'} style={narrow ? undefined : { marginInline: -4 }}>
                {group.names.map((name, i) => (
                  narrow ? (
                    <div key={name}>
                      {i > 0 ? <div style={{ height: 1, background: 'var(--line)' }} /> : null}
                      <button
                        type="button"
                        onClick={() => { set('dept')(name); go('details'); }}
                        className="hit-44"
                        style={{ ...ROW, justifyContent: 'space-between', width: '100%', minHeight: 52, border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left', fontFamily: FONT, fontSize: 19, color: INK }}
                      >
                        <span>{name}</span>
                        {name === chosenDept ? <DsCheck size={22} color={BRAND_TEXT} /> : null}
                      </button>
                    </div>
                  ) : (
                    <button
                      key={name}
                      type="button"
                      onClick={() => { set('dept')(name); go('details'); }}
                      className="hit-44"
                      style={{ ...ROW, justifyContent: 'space-between', width: '100%', minHeight: 52, paddingInline: 16, paddingBlock: 8, borderTop: i > 0 ? '1px solid var(--line)' : 'none', borderRight: 'none', borderLeft: 'none', borderBottom: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left', fontFamily: FONT, fontSize: 17, lineHeight: '25.5px', color: INK }}
                    >
                      <span style={{ minWidth: 0, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
                      {name === chosenDept ? <DsCheck size={20} color={BRAND_TEXT} strokeWidth={3} style={{ flexShrink: 0 }} /> : null}
                    </button>
                  )
                ))}
              </div>
            </div>
          ))}
          <div className={narrow ? 'su-g' : 'su-photo-card'} style={narrow ? { marginTop: 26, paddingBottom: 26 } : { marginInline: -4, marginTop: 16 }}>
            <Choice frame={!narrow} narrow={narrow} first tile={narrow ? <DsPlus size={24} /> : <DsPlus size={18} strokeWidth={2.2} />} tileBg={narrow ? '#F59E0B' : undefined} tileClass={narrow ? undefined : 'su-fill-orange'} onClick={() => go('details')}>My department isn’t listed</Choice>
          </div>
        </Screen>
      );
    }

    /* ---- 32 · Level list (sheet h-600, one 9-row card) -------------- */
    case 'levels':
      if (narrow) {
        /* Under 360 the shipped tree is the one every 320 plate was captured with, and it is
           approved: this pass cannot move a 320 plate. */
                return (
          <Screen back={false} top={0}>
            <SkeletonList rows={2} />
            <Sheet title="Your level" pad={88}>
              {['100 level', '200 level', '300 level', '400 level', '500 level', '600 level (Medicine, Pharmacy)', 'Postgraduate', 'Graduate · finished at GSU', 'Staff'].map((level, i) => (
                <div key={level}>
                  {i > 0 ? <div style={{ height: 1, marginLeft: 20, background: 'var(--line)' }} /> : null}
                  <Choice chevron={false} selected={level.toLowerCase() === val('level', '200 Level').toLowerCase()} onClick={() => { set('level')(level); go('details'); }}>{level}</Choice>
                </div>
              ))}
            </Sheet>
          </Screen>
        );

            /* ---- 33 · Pick your @handle ------------------------------------ */
      }

      return (
        <Screen back={false} top={narrow ? 0 : 54}>
          <SkeletonList frame rows={9} />
          <Sheet frame title="Your level" h={600}>
            <div className="su-photo-card" style={{ marginInline: narrow ? 20 : 16 }}>
              {['100 level', '200 level', '300 level', '400 level', '500 level', '600 level (Medicine, Pharmacy)', 'Postgraduate', 'Graduate · finished at GSU', 'Staff'].map((level, i) => (
                narrow ? (
                  <div key={level}>
                    {i > 0 ? <div style={{ height: 1, marginLeft: 20, background: 'var(--line)' }} /> : null}
                    <Choice chevron={false} selected={level.toLowerCase() === val('level', '200 Level').toLowerCase()} onClick={() => { set('level')(level); go('details'); }}>{level}</Choice>
                  </div>
                ) : (
                  <Choice key={level} frame first={i === 0} chevron={false} selected={level.toLowerCase() === val('level', '200 Level').toLowerCase()} onClick={() => { set('level')(level); go('details'); }}>{level}</Choice>
                )
              ))}
            </div>
          </Sheet>
        </Screen>
      );

    /* ---- 33 · Pick your @handle (formScreen, two fields + chips) ---- */
    case 'handle':
      if (narrow) {
        /* Under 360 the shipped tree is the one every 320 plate was captured with, and it is
           approved: this pass cannot move a 320 plate. */
                return (
          <Screen onBack={() => go('details')} header="Your details" foot={<Btn onClick={() => go('recovery')}>Continue</Btn>}>
            <h1 style={{ ...title(35), marginTop: 4 }}>Pick your @handle</h1>
            <p style={{ ...SUB, marginTop: 10 }}>This is how people find you.</p>
            <RingField
              icon={<span style={{ fontFamily: FONT, fontSize: 21, fontWeight: 500 }}>@</span>}
              label="Handle"
              value={val('bad-handle', 'ibro_m')}
              onChange={set('bad-handle')}
              labelMt={21}
              height={58}
              error
            />
            <ErrLine mt={7}>@ibro_m is taken</ErrLine>
            <Field icon={<DsSparkle size={22} />} label="Or try this" value={val('suggest', 'ibro.m_csc')} onChange={set('suggest')} labelMt={19} />
            <p style={{ ...HELP, marginTop: 8 }}>Letters, numbers, dot and underscore only</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginTop: 14 }}>
              {['ibro.m_csc', 'ibrahim.musa', 'ibro_gsu'].map((chip, i) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => set('suggest')(chip)}
                  className={i === 0 ? 'su-chip hit-44' : 'su-n hit-44'}
                  style={{ height: 25, borderRadius: 999, paddingInline: 13, border: 'none', cursor: 'pointer', fontFamily: FONT, fontSize: 16, fontWeight: i === 0 ? 600 : 400, color: i === 0 ? undefined : INK }}
                >
                  {chip}
                </button>
              ))}
            </div>
          </Screen>
        );

            /* ---- 34 · Add a recovery email --------------------------------- */
      }

      return (
        <Screen
          onBack={() => go('details')}
          header="Your details"
          headerSize={narrow ? undefined : 17}
          backSize={narrow ? undefined : 28}
          backFlush={!narrow}
          navTop={narrow ? undefined : 54}
          navPad={narrow ? 20 : 16}
          foot={<Btn text={narrow ? undefined : 17} onClick={() => go('recovery')}>Continue</Btn>}
          footStyle={narrow ? undefined : { paddingBottom: 'max(34px, env(safe-area-inset-bottom, 0px))' }}
        >
          <div style={{ paddingInline: narrow ? 0 : 4, paddingTop: narrow ? 4 : 8 }}>
            <h1 style={{ ...title(narrow ? 35 : 32, narrow ? undefined : 35.2), ...(narrow ? null : { letterSpacing: '-0.03em' }) }}>Pick your @handle</h1>
            <p style={{ ...SUB, ...(narrow ? { marginTop: 10 } : { fontSize: 16, marginTop: 8 }) }}>This is how people find you.</p>
          </div>
          {/* `space-y-4 px-5 mt-5` — a 16 px pitch between the two wells */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: narrow ? 0 : 16, marginTop: narrow ? 0 : 20 }}>
            {narrow ? (
              <>
                <RingField
                  icon={<span style={{ fontFamily: FONT, fontSize: 21, fontWeight: 500 }}>@</span>}
                  label="Handle"
                  value={val('bad-handle', 'ibro_m')}
                  onChange={set('bad-handle')}
                  labelMt={21}
                  height={58}
                  error
                />
                <ErrLine mt={7}>@ibro_m is taken</ErrLine>
                <Field icon={<DsSparkle size={22} />} label="Or try this" value={val('suggest', 'ibro.m_csc')} onChange={set('suggest')} labelMt={19} />
                <p style={{ ...HELP, marginTop: 8 }}>Letters, numbers, dot and underscore only</p>
              </>
            ) : (
              <>
                <Field
                  frame
                  bad
                  icon={<DsAtSign size={20} />}
                  label="Handle"
                  value={val('bad-handle', 'ibro_m')}
                  onChange={set('bad-handle')}
                  labelMt={0}
                  errorText="@ibro_m is taken"
                />
                <Field frame icon={<DsSparkle size={20} />} label="Or try this" value={val('suggest', 'ibro.m_csc')} onChange={set('suggest')} labelMt={0} hint="Letters, numbers, dot and underscore only" hintMt={6} />
              </>
            )}
          </div>
          {/* the frame's `mt-3 flex gap-2 px-5`: 34 px chips, 14/600, the first inverted */}
          <div style={{ display: 'flex', gap: narrow ? 9 : 8, marginTop: narrow ? 14 : 12 }}>
            {['ibro.m_csc', 'ibrahim.musa', 'ibro_gsu'].map((chip, i) => (
              <button
                key={chip}
                type="button"
                onClick={() => set('suggest')(chip)}
                className={`${narrow ? (i === 0 ? 'su-chip hit-44' : 'su-n hit-44') : i === 0 ? 'su-chip' : 'su-n'} ${narrow ? 'hit-44' : ''}`}
                style={{ ...ROW, height: narrow ? 25 : 34, borderRadius: 999, paddingInline: narrow ? 13 : 14, border: 'none', cursor: 'pointer', fontFamily: FONT, fontSize: narrow ? 16 : 14, fontWeight: narrow && i !== 0 ? 400 : 600, color: narrow ? (i === 0 ? undefined : INK) : i === 0 ? 'var(--bg)' : INK, lineHeight: narrow ? undefined : '21px' }}
              >
                {chip}
              </button>
            ))}
          </div>
        </Screen>
      );

    /* ---- 34 · Add a recovery email (s1: field + shield note) -------- */
    case 'recovery':
      if (narrow) {
        /* Under 360 the shipped tree is the one every 320 plate was captured with, and it is
           approved: this pass cannot move a 320 plate. */
                return (
          <Screen onBack={() => go('handle')} count="4 of 6" foot={<Btn onClick={() => go('password')}>Continue</Btn>}>
            <Bar segments={6} done={4} mt={0} />
            <h1 style={{ ...title(35), marginTop: 18 }}>Add a recovery email</h1>
            <p style={{ ...SUB, marginTop: 8 }}>Only used if you forget your password. We never share it and never send promotions.</p>
            <RingField
              icon={<DsEnvelope size={22} />}
              label="Email"
              value={val('email', 'ibrahim.musa@gmail.com')}
              onChange={set('email')}
              labelMt={21}
              height={58}
              autoFocus
            />
            <div className="su-n" style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginTop: 18, borderRadius: 16, paddingBlock: 14, paddingInline: 14 }}>
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }}>
                <path d="M12 3 18.4 5.6v5.9c0 3.8-2.6 6.6-6.4 7.7-3.8-1.1-6.4-3.9-6.4-7.7V5.6z" fill="none" stroke={BRAND_TEXT} strokeWidth="1.7" strokeLinejoin="round" />
                <path d="M9.2 11.7l2 2 3.5-3.8" fill="none" stroke={BRAND_TEXT} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p style={{ ...CARD_BODY, fontSize: 15.5, lineHeight: '20px', maxWidth: 236, color: INK2 }}>Your matric number stays hidden from other students. Only your name and department show.</p>
            </div>
          </Screen>
        );

            /* ---- 35 · the 6-digit email code -------------------------------- */
      }

      return (
        <Screen
          onBack={() => go('handle')}
          count="4 of 6"
          navTop={narrow ? undefined : 54}
          navPad={narrow ? 20 : 16}
          countSize={narrow ? 16 : 13}
          backSize={narrow ? undefined : 28}
          backFlush={!narrow}
          foot={<Btn text={narrow ? undefined : 17} onClick={() => go('password')}>Continue</Btn>}
          footStyle={narrow ? undefined : { paddingBottom: 'max(34px, env(safe-area-inset-bottom, 0px))' }}
        >
          <Bar segments={6} done={4} mt={0} frame={!narrow} />
          <div style={{ paddingInline: narrow ? 0 : 4, marginTop: narrow ? 18 : 16, paddingTop: narrow ? 0 : 8 }}>
            <h1 style={{ ...title(narrow ? 35 : 32, narrow ? undefined : 35.2), ...(narrow ? null : { letterSpacing: '-0.03em' }) }}>Add a recovery email</h1>
            <p style={{ ...SUB, ...(narrow ? null : { fontSize: 16, marginTop: 8 }) }}>Only used if you forget your password. We never share it and never send promotions.</p>
          </div>
          <div style={{ marginTop: narrow ? 21 : 20 }}>
            {narrow ? (
              <RingField
                icon={<DsEnvelope size={22} />}
                label="Email"
                value={val('email', 'ibrahim.musa@gmail.com')}
                onChange={set('email')}
                labelMt={0}
                height={58}
                autoFocus
              />
            ) : (
              <Field
                frame
                focus
                icon={<DsEnvelope size={20} />}
                label="Email"
                value={val('email', 'ibrahim.musa@gmail.com')}
                onChange={set('email')}
                labelMt={0}
              />
            )}
          </div>
          {/* the frame's note: `mx-5 mt-4 gap-3 rounded-[18px] bg-fill p-4 text-[14px] leading-snug`
              — no width cap, so the Book's three lines are the column's own break */}
          <div className="su-n" style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginTop: narrow ? 18 : 16, borderRadius: narrow ? 16 : 18, paddingBlock: narrow ? 14 : 16, paddingInline: narrow ? 14 : 16 }}>
            <DsShieldTick size={22} style={{ flexShrink: 0, marginTop: narrow ? 1 : 0, color: BRAND_TEXT }} />
            <p style={{ fontFamily: FONT, fontSize: narrow ? 15.5 : 14, lineHeight: narrow ? '20px' : '19.25px', letterSpacing: narrow ? '-0.2px' : 'normal', margin: 0, ...(narrow ? { maxWidth: 236 } : null), color: INK2 }}>Your matric number stays hidden from other students. Only your name and department show.</p>
          </div>
        </Screen>
      );

    /* ---- 35 · the 6-digit email code -------------------------------- */
    case 'code':
      if (narrow) {
        /* Under 360 the shipped tree is the one every 320 plate was captured with, and it is
           approved: this pass cannot move a 320 plate. */
      return (
        <Screen onBack={() => go('recovery')} header="Verify email" foot={<Btn onClick={() => go('password')}>Verify</Btn>}>
          <h1 style={{ ...title(34), marginTop: 14 }}>Enter the 6-digit code</h1>
          <p style={{ ...SUB, marginTop: 6, fontSize: 16 }}>We sent it to i•••••@gmail.com</p>
          <KeyRow value="482" caret />
        </Screen>
      );
      }

      /* 35 on the frame's own coordinates. The design draws this one as `formScreen` with no
         fields: NavBar (title 17/600, chevron 28 with its ink at x 8), Head at px-6 pt-2 — so
         32/700 on a 35.2 line, tracking −0.03em, x 24 — then the six cells of its `extra`
         (`w-[46px] h-[58px] rounded-[14px] text-[26px] font-semibold`, `gap-2.5 px-5`, centred)
         with the fourth in `bg-card ring-2 ring-acc`, and a Foot pinned 34 px off the page.
         The frame gives this row no keyboard and no caret: the focus is the ring alone. */
      return (
        <Screen
          onBack={() => go('recovery')}
          header="Verify email"
          navTop={54}
          navPad={16}
          headerSize={17}
          backSize={28}
          backFlush
          foot={<Btn text={17} onClick={() => { if (val('code', '482').length < 6) rejectCode(); else go('password'); }}>Verify</Btn>}
          footStyle={{ paddingBottom: 'max(34px, env(safe-area-inset-bottom, 0px))' }}
        >
          <div style={{ paddingInline: 4, paddingTop: 8 }}>
            <h1 style={{ ...title(32, 35.2), letterSpacing: '-0.03em' }}>Enter the 6-digit code</h1>
            <p style={{ fontFamily: FONT, fontSize: 16, lineHeight: '22px', color: INK2, margin: '8px 0 0', textWrap: 'wrap' }}>We sent it to i•••••@gmail.com</p>
            <KeyRow value={val('code', '482')} frame focusIndex={Math.min(val('code', '482').length, 5)} error={codeBad} mt={24} />
          </div>
        </Screen>
      );

    /* ---- rows 52 / 55 / 56 · the three app screens, shared with the flow ---- */
    case 'su-failed':
      /* p.532, exactly as the app shows it after a submit the network never carried. The Book's
         two doors are live here too: "Try again" runs onRetry (which the real flow uses to resend)
         and "Finish later" leaves the draft where Welcome's resume card can find it. */
      return (
        <SuFailedScreen
          capture
          email="ibrahim.musa@gmail.com"
          onRetry={() => go('pending')}
          onFinishLater={() => undefined}
        />
      );
    case 'terms-new':
      /* p.535. The two design controls are an accept and a legal-sheet link; the app adds the
         third one ("Not now" → sign out) only when a sign-out handler exists, which a capture
         door does not pass, so the plate carries the design's two. */
      return <TermsNewScreen onAccept={() => undefined} />;
    case 'recovery-later':
      /* p.536, keyboard up: the frame paints a 300 px placeholder sheet, so the CTA sits at
         y 462 rather than on the safe area, and the caret is live in the field. */
      return (
        <RecoveryLaterScreen
          mode="capture"
          initialEmail="ibrahim.musa@gmail.com"
          onBack={() => go('recovery')}
        />
      );

    /* ---- 36 · a wrong code ------------------------------------------ */
    case 'code-wrong':
      if (narrow) {
        /* Under 360 the shipped tree is the one every 320 plate was captured with, and it is
           approved: this pass cannot move a 320 plate. */
      return (
        <Screen onBack={() => go('code')} foot={<Keypad onKey={() => undefined} />}>
          <h1 style={{ ...title(34), marginTop: 14 }}>Check your email</h1>
          <p style={{ ...SUB, marginTop: 6, fontSize: 16 }}>We sent a 6-digit code to i•••••@gmail.com</p>
          <KeyRow value="48210" error />
          <ErrLine mt={14}>That code is wrong. 2 tries left.</ErrLine>
          <p style={{ ...HELP, marginTop: 24 }}>
            Didn&rsquo;t get it?{' '}
            <button type="button" onClick={() => go('code')} style={{ border: 'none', background: 'transparent', padding: 0, fontFamily: FONT, fontSize: 15, fontWeight: 600, color: BRAND_TEXT, cursor: 'pointer' }}>
              Send a new code
            </button>
          </p>
        </Screen>
      );
      }

      /* 36 · the frame draws this one as `Page keyboard`: the same Head, then `Cells err` at
         mt-8 on an 8 px pitch inside px-6, the 14/600 red line with its 16 px alert mark, the
         15 px "Didn't get it?" line, and the pad as an overlay of its own — `bg-fill/60 px-3
         pt-2 pb-8`, a 3 × 4 grid on an 8 px pitch, keys 48 px tall at 10 px radius on `bg-card`
         with `shadow-sm` and 22 px marks. The pad is not the one row 26 prints. */
      return (
        <Screen
          onBack={() => go('code')}
          navTop={54}
          navPad={16}
          backSize={28}
          backFlush
          foot={<NumPad onKey={pushCode} />}
          footStyle={{ paddingInline: 0, paddingBottom: 0 }}
        >
          <div style={{ paddingInline: 4, paddingTop: 8 }}>
            <h1 style={{ ...title(32, 35.2), letterSpacing: '-0.03em' }}>Check your email</h1>
            <p style={{ fontFamily: FONT, fontSize: 16, lineHeight: '22px', color: INK2, margin: '8px 0 0', textWrap: 'wrap' }}>We sent a 6-digit code to i••••m@gmail.com</p>
            {/* the shake is the arrival, never the plate: `?signup=code-wrong` deep-links straight
                here for the Book's capture, and must paint the settled boxes */}
            <KeyRow value={val('code', '48210')} error frame shake={leave === 'code'} mt={32} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16, fontFamily: FONT, fontSize: 14, fontWeight: 600, lineHeight: '21px', color: RED }}>
              <DsCircleAlert size={16} style={{ flexShrink: 0 }} />
              That code is wrong. 2 tries left.
            </div>
            <p style={{ fontFamily: FONT, fontSize: 15, lineHeight: '22.5px', color: INK2, margin: '24px 0 0', textAlign: 'center', textWrap: 'wrap' }}>
              Didn&rsquo;t get it?{' '}
              <button type="button" onClick={() => go('code')} style={{ border: 'none', background: 'transparent', padding: 0, fontFamily: FONT, fontSize: 15, fontWeight: 600, lineHeight: '22.5px', color: BRAND_TEXT, cursor: 'pointer' }}>
                Send a new code
              </button>
            </p>
          </div>
        </Screen>
      );

    /* ---- 37 · an expired code --------------------------------------- */
    case 'code-expired':
      if (narrow) {
        /* Under 360 the shipped tree is the one every 320 plate was captured with, and it is
           approved: this pass cannot move a 320 plate. */
      return (
        <Screen
          onBack={() => go('code')}
          foot={
            <>
              <Btn icon={<DsSend size={20} />} onClick={() => go('code')}>Send a new code</Btn>
              <TextLink onClick={() => go('recovery')}>Use a different email</TextLink>
              <p style={{ ...HELP, marginTop: 2, textAlign: 'center', fontSize: 12.5 }}>You can ask for a new code again in 0:42</p>
            </>
          }
        >
          <h1 style={{ ...title(34), marginTop: 14 }}>That code has expired</h1>
          <p style={{ ...SUB, marginTop: 6, fontSize: 16 }}>Codes only work for 10 minutes. We can send a fresh one.</p>
          <KeyRow value="48210" muted />
        </Screen>
      );
      }

      /* 37 · no keyboard, and the cells are greyed by the design's own `opacity-40` wrapper
         rather than by a colour of ours. The Foot is three lines on the frame's 10 px pitch:
         the fill CTA with its 20 px send mark, `Btn v="plain"` (still a 52 px box, green ink,
         no background) and the 13 px countdown line. */
      return (
        <Screen
          onBack={() => go('code')}
          navTop={54}
          navPad={16}
          backSize={28}
          backFlush
          foot={
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Btn text={17} icon={<DsSend size={20} />} onClick={() => { setEdit((prev) => ({ ...prev, code: '' })); toast('New code sent'); go('code'); }}>Send a new code</Btn>
              <Btn text={17} tone="plain" onClick={() => go('recovery')}>Use a different email</Btn>
              <p style={{ fontFamily: FONT, fontSize: 13, lineHeight: '19.5px', color: INK2, margin: 0, textAlign: 'center' }}>You can ask for a new code again in 0:42</p>
            </div>
          }
          footStyle={{ paddingBottom: 'max(34px, env(safe-area-inset-bottom, 0px))' }}
        >
          <div style={{ paddingInline: 4, paddingTop: 8 }}>
            <h1 style={{ ...title(32, 35.2), letterSpacing: '-0.03em' }}>That code has expired</h1>
            <p style={{ fontFamily: FONT, fontSize: 16, lineHeight: '22px', color: INK2, margin: '8px 0 0', textWrap: 'wrap' }}>Codes only work for 10 minutes. We can send a fresh one.</p>
            <KeyRow value="48210" frame dim sepRing mt={32} />
          </div>
          {note ? <Toast text={note.text} out={note.out} /> : null}
        </Screen>
      );

    /* ---- 38 · create a password ------------------------------------- */
    case 'password':
      if (narrow) {
        /* Under 360 the shipped tree is the one every 320 plate was captured with, and it is
           approved: this pass cannot move a 320 plate. */
      return (
        <Screen onBack={() => go('code')} count="5 of 6" foot={<Btn onClick={() => go('age')}>Continue</Btn>}>
          <Bar segments={6} done={5} />
          <h1 style={{ ...title(34), marginTop: 16 }}>Create a password</h1>
          <p style={{ ...SUB, marginTop: 6, fontSize: 16 }}>Make it hard to guess, easy to remember.</p>
          <span style={{ display: 'flex', alignItems: 'center', gap: 11, marginTop: 18, height: 52, borderRadius: 14, paddingInline: 15, background: 'var(--surface)', boxShadow: `0 0 0 1.7px ${BRAND}` }}>
            <span style={{ display: 'flex', flexShrink: 0, color: INK2 }}><DsLock size={20} /></span>
            <input
              type={showPassword ? 'text' : 'password'}
              value={val('pw', 'campus123!')}
              onChange={(event) => patchPassword(event.currentTarget.value)}
              aria-label="Password"
              style={{ ...VALUE, flex: 1, minWidth: 0, border: 'none', background: 'transparent', outline: 'none', color: INK, letterSpacing: '0.02em' }}
            />
            <EyeToggle on={showPassword} onToggle={() => setShowPassword((v) => !v)} />
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12 }}>
            <span style={{ display: 'flex', flex: 1, height: 4, borderRadius: 2, background: 'var(--fill-2)', overflow: 'hidden' }}>
              <span style={{ width: password.length === 0 ? '2%' : password.length === 1 ? '56%' : '78%', background: BRAND }} />
            </span>
            <span style={{ fontFamily: FONT, fontSize: 13.5, fontWeight: 600, color: password.length === 0 ? INK2 : BRAND_TEXT }}>
              {record.password.length === 0 ? 'Too short' : record.password.length < 8 ? 'Good' : 'Strong'}
            </span>
          </div>
          <div style={{ marginTop: 4 }}>
            <TickLine mt={16}>At least 8 characters</TickLine>
            <TickLine mt={13}>A number and a symbol</TickLine>
            <TickLine mt={13}>Not your name or matric number</TickLine>
          </div>
        </Screen>
      );
      }

      /* 38 · the frame's `Progress` is 6 px tall on `bg-fill` with an 85 % accent fill for the
         design's strong password, and its rule list is three filled 19 px discs drawn in the
         page's own ink — not the 20 px tile with a check our TickLine prints. The well is the
         frame's focused one: `bg-card ring-2 ring-acc`, 20 px lock at x 36, 17 px value at x 68,
         the 2 × 22 caret and the 20 px eye at the right edge. */
      return (
        <Screen
          onBack={() => go('code')}
          count="5 of 6"
          navTop={54}
          navPad={16}
          countSize={13}
          backSize={28}
          backFlush
          foot={<Btn text={17} onClick={() => go('age')}>Continue</Btn>}
          footStyle={{ paddingBottom: 'max(34px, env(safe-area-inset-bottom, 0px))' }}
        >
          <Bar segments={6} done={5} mt={0} frame />
          <div style={{ paddingInline: 4, marginTop: 16, paddingTop: 8 }}>
            <h1 style={{ ...title(32, 35.2), letterSpacing: '-0.03em' }}>Create a password</h1>
            <p style={{ fontFamily: FONT, fontSize: 16, lineHeight: '22px', color: INK2, margin: '8px 0 0', textWrap: 'wrap' }}>Make it hard to guess, easy to remember.</p>
          </div>
          <div style={{ marginInline: 4, marginTop: 20 }}>
            <Field
              frame
              focus
              icon={<DsLock size={20} />}
              label=""
              type={showPassword ? 'text' : 'password'}
              value={val('pw', 'campus123!')}
              onChange={(v) => patchPassword(v)}
              labelMt={0}
              right={<EyeToggle on={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 16 }}>
              <span style={{ display: 'block', flex: 1, height: 6, borderRadius: 3, background: 'var(--fill)', overflow: 'hidden' }}>
                <span style={{ display: 'block', height: '100%', width: password.length === 0 ? '2%' : password.length === 1 ? '56%' : '85%', borderRadius: 3, background: BRAND }} />
              </span>
              <span style={{ fontFamily: FONT, fontSize: 14, fontWeight: 600, lineHeight: '21px', color: BRAND_TEXT }}>
                {record.password.length === 0 ? 'Too short' : record.password.length < 8 ? 'Good' : 'Strong'}
              </span>
            </div>
            <div style={{ marginTop: 16 }}>
              {['At least 8 characters', 'A number and a symbol', 'Not your name or matric number'].map((rule, i) => (
                <div key={rule} style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: i ? 10 : 0, fontFamily: FONT, fontSize: 15, lineHeight: '22.5px', color: INK }}>
                  <CheckCircle2 size={19} strokeWidth={2} fill="currentColor" stroke="var(--bg)" style={{ flexShrink: 0, color: BRAND_TEXT }} />
                  {rule}
                </div>
              ))}
            </div>
          </div>
        </Screen>
      );

    /* ---- 39 · the age gate ------------------------------------------ */
    case 'age':
      if (narrow) {
        /* Under 360 the shipped tree is the one every 320 plate was captured with, and it is
           approved: this pass cannot move a 320 plate. */
      return (
        <Screen
          onBack={() => go('password')}
          count="6 of 6"
          foot={
            <>
              <button
                type="button"
                onClick={() => setConsent((v) => !v)}
                className="hit-44"
                style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', paddingBlock: 2, border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
              >
                <span style={{ display: 'grid', placeItems: 'center', height: 20, width: 20, flexShrink: 0, borderRadius: 6, border: consent ? 'none' : '1.7px solid var(--line-strong)', background: consent ? BRAND : 'transparent', color: ON_BRAND }}>
                  {consent ? <Check size={13} strokeWidth={3.6} aria-hidden="true" /> : null}
                </span>
                <span style={{ fontFamily: FONT, fontSize: 14, lineHeight: '19px', color: INK }}>
                  I agree to the <span style={{ color: BRAND_TEXT, fontWeight: 600 }}>Terms</span> and <span style={{ color: BRAND_TEXT, fontWeight: 600 }}>Guidelines</span>
                </span>
              </button>
              <Btn onClick={() => go('proof')}>Create account</Btn>
            </>
          }
        >
          <Bar segments={6} done={6} />
          <h1 style={{ ...title(34), marginTop: 16 }}>One last thing</h1>
          <p style={{ ...SUB, marginTop: 6, fontSize: 16 }}>Confirm your birthday and our community promise.</p>
          <div className="su-n" style={{ position: 'relative', marginTop: 20, borderRadius: 20, padding: 6 }}>
            <div style={{ position: 'absolute', left: 6, right: 6, top: '50%', height: 40, marginTop: -20, borderRadius: 10, background: 'rgba(120,120,128,0.18)' }} />
            {[['14', 'March', '2002'], ['15', 'April', '2003'], ['16', 'May', '2004']].map((row, i) => (
              <div key={i} style={{ position: 'relative', display: 'grid', gridTemplateColumns: '1fr 1.15fr 1fr', alignItems: 'center', height: 40 }}>
                {row.map((cell, col) => (
                  <span key={col} style={{ textAlign: col === 0 ? 'left' : col === 2 ? 'right' : 'center', paddingInline: col === 1 ? 0 : 14, fontFamily: FONT, fontSize: 17, fontWeight: i === 1 ? 600 : 400, color: i === 1 ? INK : INK2, opacity: i === 1 ? 1 : 0.6 }}>
                    {cell}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <div style={{ marginTop: 8 }}>
            <TickLine icon={<DsHeart size={19} />} mt={16}>Be kind. No harassment, hate or doxxing.</TickLine>
            <TickLine icon={<DsHeart size={19} />} mt={15}>Anonymous never means consequence-free.</TickLine>
            <TickLine icon={<DsHeart size={19} />} mt={15}>Report anything that feels wrong. Real students review it.</TickLine>
          </div>
        </Screen>
      );
      }

      /* 39 · the frame draws the date wheel as one filled plate — `mx-5 mt-5 rounded-[22px]
         bg-fill p-1` with a 150 px window, a `bg-fill2` band 40 px tall across the middle and
         three columns of 22 px lines on an 8 px pitch, the outer two in `--l3`. Its promises are
         15 px lines with a 20 px heart-in-hand in the accent, 12 px apart. The Head sits under a
         step bar, so it starts at 16 + its own 8, as rows 38 and 26 do. */
      return (
        <Screen
          onBack={() => go('password')}
          count="6 of 6"
          navTop={54}
          navPad={16}
          countSize={13}
          backSize={28}
          backFlush
          still
          foot={
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                type="button"
                onClick={() => setConsent((v) => !v)}
                className="su-m-row hit-44"
                style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', paddingBottom: 4, border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left', fontFamily: FONT, fontSize: 14, lineHeight: '21px', color: INK2 }}
              >
                <span style={{ display: 'grid', placeItems: 'center', height: 24, width: 24, flexShrink: 0, borderRadius: 8, background: BRAND, color: ON_BRAND }}>
                  <Check size={16} strokeWidth={3.5} aria-hidden="true" />
                </span>
                <span style={{ minWidth: 0 }}>
                  I agree to the <span style={{ color: BRAND_TEXT }}>Terms</span> and <span style={{ color: BRAND_TEXT }}>Guidelines</span>
                </span>
              </button>
              <Btn text={17} onClick={() => go('proof')}>Create account</Btn>
            </div>
          }
          footStyle={{ paddingBottom: 'max(34px, env(safe-area-inset-bottom, 0px))' }}
        >
          <Bar segments={6} done={6} mt={0} frame />
          <div style={{ paddingInline: 4, marginTop: 16, paddingTop: 8 }}>
            <h1 style={{ ...title(32, 35.2), letterSpacing: '-0.03em' }}>One last thing</h1>
            <p style={{ fontFamily: FONT, fontSize: 16, lineHeight: '22px', color: INK2, margin: '8px 0 0', textWrap: 'wrap' }}>Confirm your birthday and our community promise.</p>
          </div>
          <div className="su-n" style={{ marginTop: 20, borderRadius: 22, padding: 4 }}>
            <div style={{ position: 'relative', display: 'flex', height: 150, alignItems: 'center', justifyContent: 'center', gap: 24, overflow: 'hidden', fontFamily: FONT, fontSize: 22, lineHeight: 'normal' }}>
              <span className="su-fill2n" style={{ position: 'absolute', left: 8, right: 8, top: '50%', height: 40, marginTop: -20, borderRadius: 12 }} />
              {/* the frame's own columns — days, then months, then years — each value on a 33 px
                  line (22 px at the frame's 1.5) on an 8 px pitch, the group centred on a 24 px
                  gap so the day column lands at x 98.5 exactly as the plate prints it */}
              {[['14', '15', '16'], ['March', 'April', 'May'], ['2002', '2003', '2004']].map((col, i) => (
                <span key={i} style={{ position: 'relative', zIndex: 10, display: 'flex', flexDirection: 'column', gap: 8, textAlign: 'center', lineHeight: '33px' }}>
                  <span className="su-l3i">{col[0]}</span>
                  <span style={{ fontWeight: 600, color: INK }}>{col[1]}</span>
                  <span className="su-l3i">{col[2]}</span>
                </span>
              ))}
            </div>
          </div>
          <div style={{ marginTop: 20, fontFamily: FONT, fontSize: 15, lineHeight: '22.5px', color: INK }}>
            {['Be kind. No harassment, hate or doxxing.', 'Anonymous never means consequence-free.', 'Report anything that feels wrong. Real students review it.'].map((line, i) => (
              <div key={line} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginTop: i ? 12 : 0 }}>
                <DsHeartHand size={20} style={{ flexShrink: 0, marginTop: 1, color: BRAND_TEXT }} />
                <span style={{ minWidth: 0 }}>{line}</span>
              </div>
            ))}
          </div>
        </Screen>
      );

    /* ---- 40 · pick your proof --------------------------------------- */
    case 'proof':
      if (narrow) {
        /* Under 360 the shipped tree is the one every 320 plate was captured with, and it is
           approved: this pass cannot move a 320 plate. */
      return (
        <Screen
          onBack={() => go('age')}
          header="Proof"
          foot={
            <>
              <Btn onClick={() => go('proof-camera')}>Continue</Btn>
              <TextLink onClick={() => go('pending')}>Continue without proof</TextLink>
            </>
          }
        >
          <h1 style={{ ...title(34), marginTop: 14 }}>Show you&rsquo;re one of us</h1>
          <p style={{ ...SUB, marginTop: 6, fontSize: 16 }}>Pick one. It&rsquo;s only seen by reviewers and deleted after approval.</p>
          <div className="su-list" style={{ marginTop: 14 }}>
            <Choice compact tile={<DsIdCard size={21} />} tileBg={BLUE} onClick={() => go('proof-camera')}>Student ID card photo</Choice>
            <Choice compact tile={<DsDoc size={21} />} tileBg={ORANGE} onClick={() => go('proof-camera')}>Admission letter</Choice>
            <Choice compact tile={<DsPersonTick size={21} />} tileBg={GREEN_TILE} onClick={() => go('vouch')}>A classmate vouches for me</Choice>
          </div>
        </Screen>
      );
      }

      /* 40 · the frame's `formScreen` with a `Group` of three `Row`s as its extra: the card is
         `mt-6 px-4` — x 16, 358 wide, 22 px radius on the card colour — with 52 px rows on
         border-top hairlines, a 30 px tile at 8 px radius holding an 18 px mark, the title at
         17/400 and the chevron 18 px in --l3, pulled 4 px back. Its Foot has a plain second
         line. Same three marks and colours the frame prints: id card in --blue, letter in
         --orange, vouch in --green. */
      return (
        <Screen
          onBack={() => go('age')}
          header="Proof"
          navTop={54}
          navPad={16}
          headerSize={17}
          backSize={28}
          backFlush
          foot={
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Btn text={17} onClick={() => go('proof-camera')}>Continue</Btn>
              <Btn text={17} tone="plain" onClick={() => go('pending')}>Continue without proof</Btn>
            </div>
          }
          footStyle={{ paddingBottom: 'max(34px, env(safe-area-inset-bottom, 0px))' }}
        >
          <div style={{ paddingInline: 4, paddingTop: 8 }}>
            <h1 style={{ ...title(32, 35.2), letterSpacing: '-0.03em' }}>Show you&rsquo;re one of us</h1>
            <p style={{ fontFamily: FONT, fontSize: 16, lineHeight: '22px', color: INK2, margin: '8px 0 0', textWrap: 'wrap' }}>Pick one. It&rsquo;s only seen by reviewers and deleted after approval.</p>
          </div>
          <div className="su-photo-card" style={{ marginInline: -4, marginTop: 24 }}>
            <Choice frame first tile={<DsIdCard size={18} />} tileBg={BLUE} onClick={() => go('proof-camera')}>Student ID card photo</Choice>
            <Choice frame tile={<DsDoc size={18} />} tileBg={ORANGE} onClick={() => go('proof-camera')}>Admission letter</Choice>
            <Choice frame tile={<DsPersonTick size={18} />} tileBg={GREEN_TILE} onClick={() => go('vouch')}>A classmate vouches for me</Choice>
          </div>
        </Screen>
      );

    /* ---- 41 · the camera, drawn dark in both themes ------------------ */
    case 'proof-camera':
      if (narrow) {
        /* Under 360 the shipped tree is the one every 320 plate was captured with, and it is
           approved: this pass cannot move a 320 plate. */
      return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 70, display: 'flex', flexDirection: 'column', background: '#111113', color: '#fff', fontFamily: FONT }}>
          <style>{NEUTRAL_CSS + SU_MOTION_CSS}</style>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 'max(58px, calc(env(safe-area-inset-top, 0px) + 6px))', paddingInline: 20 }}>
            <button type="button" onClick={() => go('proof')} aria-label="Close" className="hit-44" style={{ display: 'grid', placeItems: 'center', height: 36, width: 36, marginLeft: -6, borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,0.14)', color: '#fff', cursor: 'pointer' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
            <div style={{ display: 'flex', gap: 20, color: '#fff' }}>
              <DsFlash size={21} />
              <DsRotate size={21} />
            </div>
          </div>
          <p style={{ margin: '122px 20px 0', textAlign: 'center', fontFamily: FONT, fontSize: 16, fontWeight: 600, lineHeight: '21px', color: '#fff' }}>
            Fit your student ID inside the frame
          </p>
          <div style={{ margin: '13px 20px 0', height: 220 }}>
            <div style={{ height: '100%', borderRadius: 14, border: '2px dashed rgba(255,255,255,0.32)' }} />
          </div>
          <div style={{ display: 'flex', flex: 1, alignItems: 'flex-start', justifyContent: 'center', gap: 8, paddingTop: 34, paddingInline: 20, flexWrap: 'wrap' }}>
            {['Lay it flat', 'Good light', 'All 4 corners'].map((chip) => (
              <span key={chip} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 30, borderRadius: 15, paddingInline: 11, background: 'rgba(255,255,255,0.12)', fontFamily: FONT, fontSize: 13.5, color: 'rgba(255,255,255,0.86)' }}>
                <Check size={13} strokeWidth={3.2} aria-hidden="true" />
                {chip}
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 34px max(30px, env(safe-area-inset-bottom, 0px))' }}>
            <span style={{ display: 'grid', placeItems: 'center', height: 46, width: 46, borderRadius: 12, background: 'rgba(255,255,255,0.1)', color: '#fff' }}>
              <DsImage size={21} />
            </span>
            <button type="button" onClick={() => go('proof-review')} aria-label="Take photo" className="hit-44" style={{ display: 'grid', placeItems: 'center', height: 66, width: 66, borderRadius: '50%', border: '3.5px solid #fff', background: 'transparent', cursor: 'pointer' }}>
              <span style={{ height: 52, width: 52, borderRadius: '50%', background: '#fff' }} />
            </button>
            <span style={{ height: 46, width: 46 }} />
          </div>
        </div>
      );
      }

      /* 41 · the frame draws this one `full`: nothing is offset by a status bar, every piece is
         placed by its own inset — the ✕ at top 60 on a 38 px white/15 disc with a 20 px cross,
         flash and flip at 22 px on a 12 px gap; the card guide at inset-x-8, top 250, 230 tall,
         22 px radius, a 3 px dashed white/80 border, its caption on −36; the three tip chips at
         top 510 on the 12 px pitch, 12.5 px in white/80, 6 px × 12 px on white/12; and the bottom
         row at bottom 44 with px-10 — a 48 px gallery tile at 12 px radius on white/15 with a
         22 px mark, and the 78 px shutter ringed 5 px in white around a 5 px inset. The page is
         #111 under the frame's own radial wash. */
      return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 70, background: '#111111', color: '#fff', fontFamily: FONT, overflow: 'hidden' }}>
          <style>{NEUTRAL_CSS + SU_MOTION_CSS}</style>
          <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(90% 60% at 50% 40%, #2a2f2c, #0b0d0c)' }} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingInline: 20 }}>
            <button
              type="button"
              onClick={() => go('proof')}
              aria-label="Close"
              className="hit-44"
              style={{ display: 'grid', placeItems: 'center', height: 38, width: 38, borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,0.15)', color: '#fff', cursor: 'pointer' }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
            <div style={{ display: 'flex', gap: 12, color: '#fff' }}>
              <DsFlash size={22} />
              <DsRotate size={22} />
            </div>
          </div>
          <div className="su-m-view" style={{ position: 'absolute', left: 32, right: 32, top: 250, height: 230, borderRadius: 22, border: '3px dashed rgba(255,255,255,0.8)' }}>
            <div style={{ position: 'absolute', top: -36, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontSize: 15, fontWeight: 600, lineHeight: '21px', color: '#fff' }}>
              Fit your student ID inside the frame
            </div>
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 510, display: 'flex', justifyContent: 'center', gap: 8, paddingInline: 24, fontFamily: FONT, fontSize: 12.5, lineHeight: '18px', color: 'rgba(255,255,255,0.8)' }}>
            {['Lay it flat', 'Good light', 'All 4 corners'].map((chip) => (
              <span key={chip} style={{ display: 'flex', alignItems: 'center', gap: 4, borderRadius: 999, background: 'rgba(255,255,255,0.12)', padding: '6px 12px' }}>
                <Check size={13} strokeWidth={2.6} aria-hidden="true" />
                {chip}
              </span>
            ))}
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 44, display: 'flex', alignItems: 'center', justifyContent: 'space-around', paddingInline: 40 }}>
            <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', height: 48, width: 48, borderRadius: 12, background: 'rgba(255,255,255,0.15)', color: '#fff' }}>
              <DsImage size={22} />
            </span>
            <button
              type="button"
              onClick={() => go('proof-review')}
              aria-label="Take photo"
              className="hit-44"
              style={{ display: 'grid', placeItems: 'center', height: 78, width: 78, borderRadius: '50%', border: '5px solid #fff', background: 'transparent', padding: 5, cursor: 'pointer' }}
            >
              <span style={{ height: '100%', width: '100%', borderRadius: '50%', background: '#fff' }} />
            </button>
            <span style={{ width: 48 }} />
          </div>
        </div>
      );

    /* ---- 42 · check the photo --------------------------------------- */
    case 'proof-review':
      if (narrow) {
        /* Under 360 the shipped tree is the one every 320 plate was captured with, and it is
           approved: this pass cannot move a 320 plate. */
      return (
        <Screen
          onBack={() => go('proof-camera')}
          header="Check your photo"
          foot={
            <>
              <Btn onClick={() => go('pending')}>Use this photo</Btn>
              <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                <button type="button" onClick={() => go('proof-camera')} className="su-n hit-44" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7, flex: 1, height: 48, borderRadius: 24, border: 'none', fontFamily: FONT, fontSize: 15, fontWeight: 600, color: INK, cursor: 'pointer' }}>
                  <DsRotate size={17} />
                  Retake
                </button>
                <button type="button" onClick={() => go('proof')} className="hit-44" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7, flex: 1, height: 48, borderRadius: 24, border: 'none', background: 'rgba(220,38,38,0.1)', fontFamily: FONT, fontSize: 15, fontWeight: 600, color: RED, cursor: 'pointer' }}>
                  <DsTrash size={17} />
                  Remove
                </button>
              </div>
            </>
          }
        >
          <div style={{ marginTop: 16, borderRadius: 22, background: '#14261f', padding: narrow ? '24px 26px' : '30px 38px' }}>
            <div style={{ borderRadius: 10, background: '#fff', padding: 16 }}>
              <span style={{ display: 'block', fontFamily: FONT, fontSize: 12.5, fontWeight: 700, letterSpacing: '0.055em', color: '#3c3c43' }}>GOMBE STATE UNIVERSITY</span>
              <div style={{ display: 'flex', gap: 16, marginTop: 12 }}>
                <span style={{ height: 70, width: 56, flexShrink: 0, borderRadius: 8, background: '#d3dad6' }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7, justifyContent: 'center' }}>
                  <span style={{ fontFamily: FONT, fontSize: 14.5, fontWeight: 600, color: '#111' }}>IBRAHIM MUSA</span>
                  <span style={{ fontFamily: FONT, fontSize: 13.5, letterSpacing: '0.01em', color: '#6b7370' }}>{record.resetId}</span>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 14 }}>
                <span style={{ height: 5, width: '94%', borderRadius: 3, background: '#e4e8e5' }} />
                <span style={{ height: 5, width: '76%', borderRadius: 3, background: '#e4e8e5' }} />
                <span style={{ height: 5, width: '82%', borderRadius: 3, background: '#e4e8e5' }} />
              </div>
            </div>
          </div>
          <Note tone="green" icon={<DsShield size={15} />} mt={14}>
            Only the GSU Connect approvals team can see this. It is deleted 30 days after they decide.
          </Note>
        </Screen>
      );
      }

      /* 42 · the frame's review card is `mx-5 mt-3` — x 20, 358 ... 350 wide, 230 tall, 22 px
         radius on its own #1e2a24, `shadow-xl` — centring the photo itself at 270 × 170, 14 px
         radius, white with 12 px of padding: a 58 × 72 placeholder at 8 px radius in #cfd8d3,
         then the card's three 10 px lines on a 6 px pitch (the name medium, the number in the
         frame's mono) and three 6 px bars at 4 px on 90 / 70 / 80 %. The note under it is the
         frame's `Note tone="acc"`: 16 px radius, 14 px padding, 18 px eye-off, 13.5 px on a snug
         line in the accent. Its Foot is three lines on a 10 px pitch, the bottom two sharing one
         row on an 8 px gap — `v="gray"` and `v="danger"`, both `bg-fill` at 52 px. */
      return (
        <Screen
          onBack={() => go('proof-camera')}
          header="Check your photo"
          navTop={54}
          navPad={16}
          headerSize={17}
          backSize={28}
          backFlush
          foot={
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Btn text={17} onClick={() => go('pending')}>Use this photo</Btn>
              <div style={{ display: 'flex', gap: 8 }}>
                <Btn text={17} tone="gray" icon={<RotateCcw size={20} strokeWidth={2.4} />} onClick={() => go('proof-camera')}>Retake</Btn>
                <Btn text={17} tone="danger" icon={<Trash2 size={20} strokeWidth={2.4} />} onClick={() => setConfirmRemove(true)}>Remove</Btn>
              </div>
            </div>
          }
          footStyle={{ paddingBottom: 'max(34px, env(safe-area-inset-bottom, 0px))' }}
        >
          {confirmRemove ? (
            <Confirm
              title="Remove this photo?"
              onCancel={() => setConfirmRemove(false)}
              onConfirm={() => { setConfirmRemove(false); go('proof'); }}
            >
              The reviewer sees nothing until you send a photo again.
            </Confirm>
          ) : null}
          <div style={{ marginTop: 12, height: 230, borderRadius: 22, background: '#1e2a24', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            <div style={{ height: 170, width: 270, borderRadius: 14, background: '#fff', padding: 12, color: '#111111', fontFamily: FONT }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <span style={{ display: 'block', height: 72, width: 58, flexShrink: 0, borderRadius: 8, background: '#cfd8d3' }} />
                <span style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 10, fontWeight: 700, lineHeight: 'normal' }}>
                  <span>GOMBE STATE UNIVERSITY</span>
                  <span style={{ fontWeight: 500 }}>IBRAHIM MUSA</span>
                  <span style={{ fontWeight: 500, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>{val('id', 'GSU/21/CSC/1042')}</span>
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 12 }}>
                {[90, 70, 80].map((w) => (
                  <span key={w} style={{ display: 'block', height: 6, width: `${w}%`, borderRadius: 3, background: '#e5e9e7' }} />
                ))}
              </div>
            </div>
          </div>
          {/* the frame nests its Note (`mx-5`) inside the caller's `mx-5` box, so the tinted card
              sits 40 px in from the page edge and the copy breaks on three lines */}
          <div style={{ marginInline: 20, marginTop: 16 }}>
            <div className="su-soft" style={{ display: 'flex', gap: 10, marginInline: 20, borderRadius: 16, padding: 14, fontFamily: FONT, fontSize: 13.5, lineHeight: '18.5px', color: BRAND_TEXT }}>
              <EyeOff size={18} strokeWidth={2} style={{ flexShrink: 0, marginTop: 1 }} />
              <span style={{ minWidth: 0 }}>Only the GSU Connect approvals team can see this. It is deleted 30 days after they decide.</span>
            </div>
          </div>
        </Screen>
      );

    /* ---- 43 · who can vouch ----------------------------------------- */
    case 'vouch':
      return (
        <Screen
          onBack={() => go('proof')}
          header="Who can vouch for you?"
          foot={
            <button type="button" onClick={() => go('vouch-waiting')} className="su-n hit-44" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', height: 48, borderRadius: 24, border: 'none', fontFamily: FONT, fontSize: 16, fontWeight: 600, color: INK, cursor: 'pointer' }}>
              <DsLink size={18} />
              Share a vouch link instead
            </button>
          }
        >
          <div className="su-n" style={{ display: 'flex', alignItems: 'center', gap: 9, height: 42, marginTop: 10, borderRadius: 12, paddingInline: 13 }}>
            <DsSearch size={18} color={INK2} />
            <span style={{ ...VALUE, fontSize: 16, color: INK2 }}>Search verified classmates</span>
          </div>
          <p style={{ margin: '18px 0 0', fontFamily: FONT, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: INK2 }}>Computer Science · verified</p>
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 4 }}>
            {[
              { name: 'Hauwa Yusuf', handle: 'hauwa.y', level: '400L', photo: '/launch/people-4.jpg' },
              { name: 'Sani Garba', handle: 'sanigarba', level: '300L', photo: '/launch/people-5.jpg' },
              { name: 'Zainab Aliyu', handle: 'zee.aliyu', level: '100L', photo: '/launch/people-6.jpg' },
              { name: 'Chidi Okafor', handle: 'chidi.o', level: '200L', photo: '/launch/people-7.jpg' },
              { name: 'Blessing Eze', handle: 'blessing.e', level: '300L', photo: '/launch/people-8.jpg' },
            ].map((person) => (
              <div key={person.handle} style={{ display: 'flex', alignItems: 'center', gap: 12, paddingBlock: 9 }}>
                <Avatar src={person.photo} size={40} />
                <span style={{ minWidth: 0, flex: 1 }}>
                  <span style={{ display: 'block', fontFamily: FONT, fontSize: 16.5, lineHeight: '20px', fontWeight: 600 }}>{person.name}</span>
                  <span style={{ display: 'block', marginTop: 1, fontFamily: FONT, fontSize: 13.5, lineHeight: '18px', color: INK2 }}>@{person.handle} · {person.level}</span>
                </span>
                <button
                  type="button"
                  onClick={() => go('vouch-waiting')}
                  className="hit-44"
                  style={{ height: 30, borderRadius: 15, paddingInline: 15, border: 'none', background: BRAND, fontFamily: FONT, fontSize: 14, fontWeight: 600, color: ON_BRAND, cursor: 'pointer' }}
                >
                  Ask
                </button>
              </div>
            ))}
          </div>
        </Screen>
      );

    /* ---- 44 · the under-18 defaults --------------------------------- */
    case 'under18':
      /* 320 is the frame where this screen has least room: the tile, the title,
         the subtitle and four rows above a pinned button. The design's spacing
         is kept at 375 and up; below that the block tightens so the last row
         ("Location sharing off") clears the foot with room to spare instead of
         ending under it, and the whole screen still never scrolls at 640 px. */
      return (
        <Screen onBack={() => go('invite')} foot={<Btn onClick={() => go('invite')}>Continue</Btn>}>
          <div style={{ paddingTop: narrow ? 8 : 26 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
              <Tile bg={BLUE} size={narrow ? 82 : 98} radius={narrow ? 21 : 24}>
                <DsShieldTick size={narrow ? 40 : 46} />
              </Tile>
              <h1 style={{ ...title(narrow ? 22 : 25), marginTop: narrow ? 16 : 26, textAlign: 'center' }}>Safer by default</h1>
              <p style={{ ...SUB, marginTop: narrow ? 6 : 8, fontSize: narrow ? 15 : 16, lineHeight: narrow ? '20px' : '21px', textAlign: 'center', maxWidth: 300 }}>Because you&rsquo;re under 18, we turned on extra protection.</p>
              <div className="su-list" style={{ marginTop: narrow ? 12 : 22, textAlign: 'left' }}>
                {[
                  { icon: <DsLock size={19} />, text: 'Private account' },
                  { icon: <DsBell size={19} />, text: 'Anonymous posting is off' },
                  { icon: <DsChat size={19} />, text: 'Messages from your connections' },
                  { icon: <DsPinOff size={19} />, text: 'Location sharing off' },
                ].map((row) => (
                  <div key={row.text} style={{ display: 'flex', alignItems: 'center', gap: 12, paddingInline: 20, paddingBlock: narrow ? 9 : 14 }}>
                    <span style={{ display: 'flex', flexShrink: 0, color: BLUE }}>{row.icon}</span>
                    <span style={{ flex: 1, fontFamily: FONT, fontSize: 15.5, color: INK }}>{row.text}</span>
                    <Check size={17} strokeWidth={3} color={BRAND_TEXT} aria-hidden="true" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Screen>
      );

    /* ---- 45 · the invite code --------------------------------------- */
    case 'invite':
      return (
        <Screen
          onBack={() => go('under18')}
          count={
            <button type="button" onClick={() => go('pending')} className="hit-44" style={{ border: 'none', background: 'transparent', padding: 0, fontFamily: FONT, fontSize: 17, fontWeight: 600, color: BRAND_TEXT, cursor: 'pointer' }}>
              Skip
            </button>
          }
          footStyle={keyboard ? { paddingInline: 0, paddingBottom: 0 } : undefined}
          foot={
            keyboard ? (
              <>
                <div style={{ paddingInline: 20, paddingBottom: 10 }}>
                  <Btn onClick={() => go('pending')}>Apply code</Btn>
                </div>
                <Keyboard />
              </>
            ) : (
              <Btn onClick={() => go('pending')}>Apply code</Btn>
            )
          }
        >
          <h1 style={{ ...title(34), marginTop: 14 }}>Got an invite code?</h1>
          <p style={{ ...SUB, marginTop: 6, fontSize: 16 }}>Class reps and ambassadors can fast-track your approval.</p>
          <KeyRow value="GSU7K2" focusIndex={5} />
          <div className="su-n" style={{ display: 'flex', alignItems: 'center', gap: 11, marginTop: 18, borderRadius: 14, padding: '10px 12px' }}>
            <Avatar src="/launch/people-9.jpg" size={36} />
            <span style={{ minWidth: 0, flex: 1 }}>
              <span style={{ display: 'block', fontFamily: FONT, fontSize: 15.5, fontWeight: 600, lineHeight: '19px' }}>Amina Bello</span>
              <span style={{ display: 'block', marginTop: 1, fontFamily: FONT, fontSize: 13, lineHeight: '17px', color: INK2 }}>Class rep · Mass Communication</span>
            </span>
            <Badge>Valid</Badge>
          </div>
        </Screen>
      );

    /* ---- 46 · a code that does not work ----------------------------- */
    case 'invite-errors':
      return (
        <Screen
          onBack={() => go('invite')}
          header="Invite code"
          foot={
            <>
              <Btn onClick={() => go('invite')}>Apply code</Btn>
              <TextLink onClick={() => go('pending')}>Skip for now</TextLink>
            </>
          }
        >
          <h1 style={{ ...title(34), marginTop: 14 }}>Got an invite code?</h1>
          <p style={{ ...SUB, marginTop: 6, fontSize: 16 }}>It helps the reviewer approve you faster. Totally optional.</p>
          <span style={{ ...LABEL, display: 'block', marginTop: 18, fontSize: 13 }}>Code</span>
          <span className="su-err" style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6, height: 50, borderRadius: 12, boxShadow: `0 0 0 1.7px ${RED}`, paddingInline: 13 }}>
            <span style={{ display: 'flex', flexShrink: 0, color: INK2 }}><DsTicket size={19} /></span>
            <input
              value={val('invite', 'CSC200-8H3KQ2PA')}
              onChange={(event) => set('invite')(event.currentTarget.value)}
              aria-label="Invite code"
              style={{ ...VALUE, flex: 1, minWidth: 0, border: 'none', background: 'transparent', outline: 'none', color: INK, fontSize: 16 }}
            />
          </span>
          <ErrLine mt={8}>This code has been used up. Ask your friend for a new one.</ErrLine>
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 9 }}>
            {[
              { head: 'Wrong', body: 'We couldn&rsquo;t find that code. Check it and try again.', icon: <Info size={14} /> },
              { head: 'Expired', body: 'This code ended on 12 Dec. Ask for a new one.', icon: <DsClock size={14} /> },
              { head: 'Stopped', body: 'The person who made this code stopped it.', icon: <DsXCircle size={14} /> },
            ].map((note) => (
              <div key={note.head} className="su-n" style={{ display: 'flex', gap: 9, alignItems: 'flex-start', borderRadius: 10, padding: '9px 11px' }}>
                <span style={{ display: 'flex', flexShrink: 0, marginTop: 1, color: INK2 }}>{note.icon}</span>
                <p style={{ ...CARD_BODY, flex: 1, fontSize: 13.5, lineHeight: '18px' }}>
                  <span style={{ fontWeight: 700, color: INK }}>{note.head}: </span>
                  {note.head === 'Wrong' ? 'We couldn’t find that code. Check it and try again.' : note.body}
                </p>
              </div>
            ))}
          </div>
        </Screen>
      );

    /* ---- 47 · in the queue ------------------------------------------ */
    case 'pending':
      return (
        <StatusPage
          top={84}
          foot={
            <>
              <Btn icon={<DsBell size={19} />} onClick={() => go('vouch-waiting')}>Notify me when approved</Btn>
              <ChoiceRow tone="grey" onClick={() => go('faceid-offer')}>Browse while I wait</ChoiceRow>
            </>
          }
        >
          <div style={{ position: 'relative', display: 'grid', placeItems: 'center', height: 128, width: 128 }}>
            <svg width="128" height="128" viewBox="0 0 96 96" aria-hidden="true" style={{ position: 'absolute', inset: 0 }}>
              <circle cx="48" cy="48" r="43" fill="none" stroke="var(--fill-2)" strokeWidth="4" />
              <circle cx="48" cy="48" r="43" fill="none" stroke={BRAND} strokeWidth="4" strokeLinecap="round" strokeDasharray="270" strokeDashoffset="68" transform="rotate(-90 48 48)" />
            </svg>
            <span style={{ display: 'flex', color: BRAND_TEXT }}><DsHourglass size={42} /></span>
          </div>
          <h1 style={{ ...title(29), marginTop: 78, textAlign: 'center' }}>We&rsquo;re reviewing you</h1>
          <p style={{ ...SUB, marginTop: 7, fontSize: 15, lineHeight: '19px', textAlign: 'center' }}>Real students verify every account to keep GSU Connect private and safe.</p>
          <div style={{ width: '100%', marginTop: 6, textAlign: 'left' }}>
            <StatRow label="Position in queue" value="#12" />
            <StatRow label="Estimated time" value="~ 3 hours" />
            <StatRow label="Submitted" value="Today, 9:20 AM" last />
          </div>
        </StatusPage>
      );

    /* ---- 48 · not approved ------------------------------------------ */
    case 'not-approved':
      return (
        <StatusPage
          top={114}
          foot={
            <>
              <Btn onClick={() => go('more-info')}>Correct and send again</Btn>
              <ChoiceRow tone="grey" onClick={() => go('more-info')}>Appeal this decision</ChoiceRow>
              <TextLink onClick={() => go('proof')}>Contact support</TextLink>
            </>
          }
        >
          <Tile bg={RED} radius={22}><DsXCircle size={44} /></Tile>
          <h1 style={{ ...title(30), marginTop: 30, textAlign: 'center' }}>We couldn&rsquo;t approve this yet</h1>
          <p style={{ ...SUB, marginTop: 9, fontSize: 15.5, lineHeight: '20px', textAlign: 'center' }}>Your matric number didn&rsquo;t match the ID photo you sent.</p>
          <div className="su-card" style={{ width: '100%', marginTop: 26, textAlign: 'left', borderRadius: 20 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: INK2 }}>
              <DsQuote size={16} />
              <span style={{ fontFamily: FONT, fontSize: 12, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase' }}>Reviewer&rsquo;s note</span>
            </span>
            <p style={{ ...CARD_BODY, marginTop: 9, fontSize: 15.5, lineHeight: '21px', color: INK }}>
              &ldquo;The number on the card ends in 1024, but you typed 1042. Please check and send a clearer photo.&rdquo;
            </p>
            <p style={{ ...HELP, marginTop: 9, fontSize: 12 }}>Reviewed by GSU Connect approvals · today 10:14</p>
          </div>
        </StatusPage>
      );

    /* ---- 49 · the reviewer asks a question -------------------------- */
    case 'more-info':
      return (
        <Screen onBack={() => go('not-approved')} header="Reviewer has a question" foot={<Btn onClick={() => go('pending')}>Send answer</Btn>}>
          <div style={{ marginTop: 14, borderRadius: 12, background: GREEN_CARD, padding: '11px 13px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 7, color: BRAND_DEEP }}>
              <DsQuote size={13} />
              <span style={{ fontFamily: FONT, fontSize: 10, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase' }}>From the approvals team</span>
            </span>
            <p style={{ fontFamily: FONT, fontSize: 14.5, lineHeight: '19px', fontWeight: 600, color: BRAND_DEEP, marginTop: 6 }}>
              &ldquo;Which hostel do you live in? We need to confirm your level before approving.&rdquo;
            </p>
          </div>
          <div className="su-n" style={{ marginTop: 14, minHeight: 64, borderRadius: 12, padding: '12px 13px' }}>
            <span style={{ display: 'inline', fontFamily: FONT, fontSize: 14, lineHeight: '21px', color: INK }}>
              {val('answer', 'Hostel B, Block 3. I’m in 200L Computer Science.')}
            </span>
            <span style={{ display: 'inline-block', height: 17, width: 2, marginLeft: 1, verticalAlign: 'text-bottom', borderRadius: 1, background: BRAND }} />
          </div>
          <button type="button" onClick={() => undefined} className="hit-44" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, marginTop: 9, border: 'none', background: 'transparent', padding: 0, fontFamily: FONT, fontSize: 14.5, fontWeight: 600, color: BRAND_TEXT, cursor: 'pointer' }}>
            <DsClip size={16} />
            Add a photo (optional)
          </button>
        </Screen>
      );

    /* ---- 50 · the application you can edit -------------------------- */
    case 'edit-while-waiting':
      return (
        <Screen
          onBack={() => go('pending')}
          header="My application"
          count={
            <button type="button" onClick={() => go('pending')} className="hit-44" style={{ border: 'none', background: 'transparent', padding: 0, fontFamily: FONT, fontSize: 17, fontWeight: 600, color: BRAND_TEXT, cursor: 'pointer' }}>
              Save
            </button>
          }
        >
          <div className="su-card" style={{ marginTop: 10 }}>
            {[
              { state: 'done', head: 'Sent', body: 'Today 9:02' },
              { state: 'now', head: 'In review', body: 'Joy is looking at it' },
              { state: 'next', head: 'Decision', body: 'Usually within 24 hours' },
            ].map((step) => (
              <div key={step.head} style={{ display: 'flex', alignItems: 'center', gap: 13, paddingBlock: 15 }}>
                <span
                  style={{
                    display: 'grid',
                    placeItems: 'center',
                    height: 20,
                    width: 20,
                    flexShrink: 0,
                    borderRadius: '50%',
                    background: step.state === 'next' ? 'transparent' : BRAND,
                    border: step.state === 'next' ? '1.6px solid var(--line-strong)' : 'none',
                    color: ON_BRAND,
                  }}
                >
                  {step.state !== 'next' ? <Check size={12} strokeWidth={3.6} aria-hidden="true" /> : null}
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontFamily: FONT, fontSize: 15.5, fontWeight: 600, lineHeight: '20px' }}>{step.head}</span>
                  <span style={{ display: 'block', marginTop: 2, fontFamily: FONT, fontSize: 13.5, lineHeight: '18px', color: INK2 }}>{step.body}</span>
                </span>
                {step.state === 'now' ? <Badge tone="amber">Now</Badge> : null}
              </div>
            ))}
          </div>
          {[
            { label: 'Full name', key: 'name50', value: 'Ibrahim Musa' },
            { label: 'Level', key: 'level50', value: '200L' },
            { label: 'Department', key: 'dept50', value: 'Computer Science' },
          ].map((field) => (
            <div key={field.key} style={{ marginTop: 18 }}>
              <span style={{ display: 'block', fontFamily: FONT, fontSize: 13.5, lineHeight: '18px', color: INK2 }}>{field.label}</span>
              <span className="su-n" style={{ display: 'flex', alignItems: 'center', marginTop: 7, height: 54, borderRadius: 12, paddingInline: 16 }}>
                <input
                  value={val(field.key, field.value)}
                  onChange={(event) => set(field.key)(event.currentTarget.value)}
                  aria-label={field.label}
                  style={{ ...VALUE, flex: 1, minWidth: 0, border: 'none', background: 'transparent', outline: 'none', color: INK, fontSize: 17 }}
                />
              </span>
            </div>
          ))}
          <div className="su-card" style={{ marginTop: 22 }}>
            {[
              { icon: <DsIdCard size={17} />, bg: GREEN_TILE, text: 'Replace my proof' },
              { icon: <DsChat size={17} />, bg: BLUE, text: 'Contact support' },
            ].map((row, i) => (
              <button
                key={row.text}
                type="button"
                onClick={() => go('proof')}
                className="hit-44"
                style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', height: 52, padding: 0, border: 'none', borderTop: i ? '1px solid var(--line)' : 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
              >
                <span style={{ display: 'grid', placeItems: 'center', height: 32, width: 32, flexShrink: 0, borderRadius: 9, background: row.bg, color: '#fff' }}>{row.icon}</span>
                <span style={{ flex: 1, fontFamily: FONT, fontSize: 15.5, color: INK }}>{row.text}</span>
                <DsChevronRight size={16} color="var(--line-strong)" />
              </button>
            ))}
          </div>
        </Screen>
      );

    /* ---- 51 · approved ---------------------------------------------- */
    case 'approved':
      return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 70, display: 'flex', flexDirection: 'column', background: 'linear-gradient(162deg,#16a06c 0%,#0a6b45 100%)', color: '#fff', fontFamily: FONT, overflow: 'hidden' }}>
          <style>{NEUTRAL_CSS + SU_MOTION_CSS}</style>
          {CONFETTI.map(([top, left, colour, size], i) => (
            <span
              key={i}
              style={{
                position: 'absolute',
                top,
                left,
                height: size as number,
                width: size as number,
                borderRadius: i % 3 === 0 ? '50%' : 1.5,
                background: colour as string,
                opacity: 0.95,
                transform: `rotate(${i * 41}deg)`,
              }}
            />
          ))}
          <div style={{ display: 'flex', flex: 1, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingInline: 26, textAlign: 'center', position: 'relative' }}>
            <Avatar src="/launch/people-1.jpg" size={106} ring="#f0b429" />
            <h1 style={{ fontFamily: FONT, fontSize: narrow ? 31 : 35, fontWeight: 700, lineHeight: narrow ? '36px' : '40px', letterSpacing: '-0.03em', color: '#fff', marginTop: 12 }}>You&rsquo;re in, Ibrahim.</h1>
            <p style={{ fontFamily: FONT, fontSize: 17, lineHeight: '22px', letterSpacing: '-0.01em', color: 'rgba(255,255,255,0.88)', marginTop: 8 }}>Welcome to the campus. You earned your first badge.</p>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 16, height: 34, borderRadius: 17, paddingInline: 14, background: 'rgba(255,255,255,0.16)', color: '#fff' }}>
              <DsSparkleSmall size={16} />
              <span style={{ fontFamily: FONT, fontSize: 15, fontWeight: 600 }}>First Year Explorer</span>
            </span>
          </div>
          <div style={{ position: 'relative', paddingInline: 20, paddingBottom: 'max(24px, env(safe-area-inset-bottom, 0px))' }}>
            <Btn tone="white" onClick={() => go('faceid-offer')}>Let&rsquo;s go</Btn>
          </div>
        </div>
      );

    /* ---- 52 · under 16 ---------------------------------------------- */
    case 'under16':
      return (
        <StatusPage foot={<><Btn onClick={() => go('age')}>Okay</Btn><TextLink onClick={() => go('age')}>Why 16?</TextLink></>}>
          <Tile bg={ORANGE}><DsCalX size={38} /></Tile>
          <h1 style={{ ...title(25), marginTop: 18, textAlign: 'center' }}>You&rsquo;re a little early</h1>
          <p style={{ ...SUB, marginTop: 7, fontSize: 15, lineHeight: '19px', textAlign: 'center' }}>GSU Connect is for people aged 16 and over. Come back when you&rsquo;re 16, we&rsquo;ll be here.</p>
          <div style={{ width: '100%', textAlign: 'left' }}>
            <Note icon={<DsShield size={15} />}>We don&rsquo;t keep the date you entered. Nothing about this attempt is saved on your account.</Note>
          </div>
        </StatusPage>
      );

    /* ---- 53 · a vouch that is still waiting -------------------------- */
    case 'vouch-waiting':
      return (
        <StatusPage foot={<><Btn onClick={() => go('pending')}>Continue</Btn><TextLink onClick={() => go('vouch')}>Ask someone else</TextLink></>}>
          <Tile bg={BLUE}><DsPersonCheck size={38} /></Tile>
          <h1 style={{ ...title(29), marginTop: 40, textAlign: 'center' }}>Asked Hauwa to vouch</h1>
          <p style={{ ...SUB, marginTop: 7, fontSize: 15, lineHeight: '19px', textAlign: 'center' }}>She&rsquo;ll get a notification now. You can carry on, we&rsquo;ll keep your application moving.</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, width: '100%', marginTop: 20, textAlign: 'left' }}>
            <Avatar src="/launch/people-4.jpg" size={36} />
            <span style={{ minWidth: 0, flex: 1 }}>
              <span style={{ display: 'block', fontFamily: FONT, fontSize: 15, fontWeight: 600, lineHeight: '19px' }}>Hauwa Yusuf</span>
              <span style={{ display: 'block', fontFamily: FONT, fontSize: 12, lineHeight: '16px', color: INK2 }}>Asked just now · no answer yet</span>
            </span>
            <Badge tone="amber">Waiting</Badge>
          </div>
        </StatusPage>
      );

    /* ---- 54 · a vouch that came back no ----------------------------- */
    case 'vouch-no':
      return (
        <StatusPage foot={<><Btn onClick={() => go('vouch')}>Ask someone else</Btn><TextLink onClick={() => go('proof-camera')}>Upload my ID instead</TextLink></>}>
          <Tile bg={ORANGE}><DsPersonX size={38} /></Tile>
          <h1 style={{ ...title(29), marginTop: 40, textAlign: 'center' }}>Hauwa couldn&rsquo;t vouch</h1>
          <p style={{ ...SUB, marginTop: 7, fontSize: 15, lineHeight: '19px', textAlign: 'center' }}>That&rsquo;s okay, a no isn&rsquo;t held against you. Ask another classmate, or upload your ID card instead.</p>
        </StatusPage>
      );

    /* ---- 55 · the staff work email ---------------------------------- */
    case 'staff-email':
      return (
        <StatusPage foot={<><Btn onClick={() => go('staff-email-expired')}>Open Mail</Btn><TextLink onClick={() => go('recovery')}>Use a different email</TextLink></>}>
          <Tile bg={BLUE}><MailMark size={42} ink={BLUE} /></Tile>
          <h1 style={{ ...title(29), marginTop: 40, textAlign: 'center' }}>Check your work email</h1>
          <p style={{ ...SUB, marginTop: 7, fontSize: 15, lineHeight: '19px', textAlign: 'center' }}>We sent a confirmation link to {record.recoveryEmail}. Tap it to continue.</p>
        </StatusPage>
      );

    /* ---- 56 · an expired staff link --------------------------------- */
    case 'staff-email-expired':
      return (
        <StatusPage foot={<><Btn onClick={() => go('staff-email')}>Send a new link</Btn><TextLink onClick={() => go('more-info')}>Contact support</TextLink></>}>
          <Tile bg={ORANGE}><MailMark size={42} tick={false} ink={ORANGE} /></Tile>
          <h1 style={{ ...title(29), marginTop: 40, textAlign: 'center' }}>That link has expired</h1>
          <p style={{ ...SUB, marginTop: 7, fontSize: 15, lineHeight: '19px', textAlign: 'center' }}>For your security, links only work for 24 hours. We&rsquo;ll send you a fresh one.</p>
        </StatusPage>
      );

    default:
      return (
        <Screen>
          <h1 style={{ ...title(35), marginTop: 4 }}>Not built yet</h1>
        </Screen>
      );
  }
  };

  useLayoutEffect(() => {
    if (!leave) return undefined;
    const recipe = SU_ROUTES[state] ?? 'push';
    /* Still (safety) screens — the age gate and the under-18 notice — move on opacity only, and
       the chapter's tier caps them at 180 ms. Everything else takes its row's own enter. */
    const still = state === 'age' || state === 'under18' || state === 'under16' || state === 'locked';
    const ms = routeMotion(enterRef.current, leaveRef.current, recipe, { dir: suDirection(leave, state), still });
    const t = window.setTimeout(() => setLeave(null), ms + 80);
    return () => window.clearTimeout(t);
  }, [state, leave]);

  /* At rest the flow returns exactly the tree it returned before motion was wired: no wrapper,
     no extra element, so the Book's plates and the aligned residuals are untouched. */
  if (!leave) return tree(state);
  return (
    <>
      <div ref={leaveRef} aria-hidden="true" inert style={{ position: 'fixed', inset: 0, zIndex: 70 }}>
        {tree(leave)}
      </div>
      <div ref={enterRef} style={{ position: 'fixed', inset: 0, zIndex: 71 }}>
        {tree(state)}
      </div>
    </>
  );
};

type IconShape = React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties; colour?: string }>;

/* ------------------------------------------------------------------ */
/* The record and the checks the flow enforces                       */
/* ------------------------------------------------------------------ */

export const SIGNUP_STATES = [
  'faceid-offer', 'faceid-why', 'locked', 'forgot', 'reset-sent', 'new-password',
  'role', 'role-lecturer', 'role-staff', 'role-applicant', 'role-graduate',
  'matric', 'matric-wrong', 'matric-taken',
  'details', 'photo', 'departments', 'levels', 'handle',
  'recovery', 'code', 'code-wrong', 'code-expired',
  'password', 'age',
  'proof', 'proof-camera', 'proof-review', 'vouch', 'under18', 'invite', 'invite-errors',
  'pending', 'not-approved', 'more-info', 'edit-while-waiting', 'approved',
  'under16', 'vouch-waiting', 'vouch-no', 'staff-email', 'staff-email-expired',
  /* Door Book 02 · rows 52, 55 and 56. These three are the app's own screens — mounted by
     `AuthScreen` (a sign-up the network ate), by the policy gate in `MainShell` (a terms version
     the account has not accepted) and by `SettingsView` (a recovery email confirmed with a code) —
     so the door renders those components rather than drawing copies of them. */
  'su-failed', 'terms-new', 'recovery-later',
] as const;

export type SignupState = (typeof SIGNUP_STATES)[number];

export type LiveSignupRole = 'student' | 'lecturer' | 'staff' | 'applicant';

export interface SignupRecord {
  role: 'student' | 'lecturer' | 'staff' | 'applicant' | 'graduate';
  matric: string;
  fullName: string;
  department: string;
  level: string;
  handle: string;
  recoveryEmail: string;
  password: string;
  birthday: string;
  invite: string;
  proof: 'none' | 'camera' | 'review';
  confirm: string;
  office: string;
  officeId: string;
  resetId: string;
}

/** A GSU matric number: four digits, two or three letters, three digits. */
export function matricProblem(value: string): 'empty' | 'shape' | null {
  if (!value.trim()) return 'empty';
  return /^\d{4}[A-Z]{2,4}\d{3}$/i.test(value.trim()) ? null : 'shape';
}

export function passwordProblems(value: string): string[] {
  const out: string[] = [];
  if (value.length < 8) out.push('At least 8 characters');
  if (!/[A-Z]/.test(value)) out.push('One capital letter');
  if (!/[0-9]/.test(value)) out.push('One number');
  return out;
}

/** Invite codes are GSU- plus four characters; GSU-0000 is the spent example. */
export function inviteProblem(value: string): 'shape' | 'used' | null {
  const code = value.trim().toUpperCase();
  if (!code) return null;
  if (!/^GSU-[A-Z0-9]{4}$/.test(code)) return 'shape';
  return code === 'GSU-0000' ? 'used' : null;
}

export default SignupFlow;
