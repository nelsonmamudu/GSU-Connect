/* The chrome the Door Book's chapter 02 rows are built on, in one place.
 *
 * Rows 15–56 are drawn inside `SignupFlow.tsx`, which carries its own copy of these constants.
 * The three screens pass 7 adds — p.532 `su-failed`, p.535 `terms-new`, p.536 `recovery-later` —
 * are real app screens, not capture-only cases: they are mounted by `AuthScreen`, by the policy
 * gate in `MainShell` and by `SettingsView`, and the same components are what the capture doors
 * render. So they cannot live inside the renderer; this module is the shared half of their chrome.
 *
 * Every number here is the frame's (`comparison/tools/signup/renderer/src/kit.tsx`), measured off
 * the rendered DOM with `/tmp/ck/r6/tree.mjs` at 390 — the convention pass 4 established and
 * passes 5 and 6 kept. The colours are the app's tokens: deliberate difference 5 is final
 * (`--ink-2 #5F6367`, `--brand #007A51`, `--ink #0B0F0D` stay as the app has them), so a green
 * button reads #007A51 here where the page paints #00875A, and that is said so in the row's note
 * rather than tuned away.
 */
import { useEffect, useState, type CSSProperties } from 'react';

export const SU = {
  font: 'var(--font-display)',
  ink: 'var(--ink)',
  ink2: 'var(--ink-2)',
  brand: 'var(--brand-fill)',
  brandText: 'var(--brand-ink)',
  onBrand: 'var(--on-brand)',
  red: 'var(--red)',
  bg: 'var(--bg)',
  surface: 'var(--surface)',
  line: 'var(--line)',
  fill: 'var(--fill-2)',
  /** The page's tone gradients for a Hero tile. Kept as literals: these are illustration fills,
   *  not the app's semantic colours, and no token in the app carries them. */
  tone: {
    orange: 'linear-gradient(to bottom right, #FFB340, #FF7A00)',
    blue: 'linear-gradient(to bottom right, #38BDF8, #007AFF)',
    acc: 'linear-gradient(to bottom right, #2BD68C, #00875A)',
    gold: 'linear-gradient(to bottom right, #FFD45C, #F5A300)',
    red: 'linear-gradient(to bottom right, #FF6A5F, #FF3B30)',
  },
} as const;

/** Under 360 the phone is holding the app's own narrower tree, not the frame's 390 layout:
 *  the hero shrinks a step, the head drops to 24, and a scrolling column is allowed to run under
 *  the pinned controls. Same threshold the sign-up chapter uses for its 320 plates. */
export const useSuNarrow = (max = 359): boolean => {
  const [narrow, setNarrow] = useState(() =>
    typeof window === 'undefined' ? false : window.matchMedia(`(max-width:${max}px)`).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(`(max-width:${max}px)`);
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener?.('change', on);
    window.addEventListener('resize', on);
    return () => {
      mq.removeEventListener?.('change', on);
      window.removeEventListener('resize', on);
    };
  }, [max]);
  return narrow;
};

/** The frame's title role: 700 on a tight line, negative tracking — `kit.tsx` `text-bold`. */
export const suTitle = (size: number, lh?: number): CSSProperties => ({
  fontFamily: SU.font,
  fontSize: size,
  fontWeight: 700,
  lineHeight: lh ? `${lh}px` : 1.08,
  letterSpacing: '-0.022em',
  color: SU.ink,
  margin: 0,
});

/** The frame's `Foot`: two 52 px controls on a 10 px pitch, pinned 34 px off the page. */
export const suFoot: CSSProperties = {
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 0,
  padding: '0 20px max(34px, env(safe-area-inset-bottom, 0px))',
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
};

export const suBtn = (tone: 'primary' | 'plain' | 'gray' = 'primary'): CSSProperties => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 7,
  height: 52,
  width: '100%',
  borderRadius: 26,
  border: 'none',
  fontFamily: SU.font,
  fontSize: 17,
  fontWeight: 600,
  letterSpacing: '-0.011em',
  cursor: 'pointer',
  ...(tone === 'primary'
    ? { background: SU.brand, color: SU.onBrand }
    : tone === 'gray'
      ? { background: SU.fill, color: SU.ink }
      : { background: 'transparent', color: 'var(--brand-fill)' }),
});

/** The frame draws every chapter page under a 54 px status bar; the app has no such bar, it has
 *  `env(safe-area-inset-top)` (0 in a browser, ~47–59 px on a phone). `auth-flow.css` already
 *  exposes that as `--sat`, and this is the same normalisation pass 4–6 used for rows 15–56: a
 *  plate measured at y 118 in the frame is `var(--sat) + 64` in the app, never a literal 118. */
export const suTop = (belowSafeArea: number): string =>
  `calc(var(--sat, env(safe-area-inset-top, 0px)) + ${belowSafeArea}px)`;

/** A screen that owns the whole viewport — the Door Book's `Page` with no chrome of its own. */
export const suScreen: CSSProperties = {
  position: 'fixed',
  zIndex: 100,
  left: 0,
  right: 0,
  bottom: 0,
  top: 0,
  display: 'flex',
  flexDirection: 'column',
  background: SU.bg,
  color: SU.ink,
  fontFamily: SU.font,
  overflow: 'hidden',
  /* The frame's `Page` is `pt-54`: a 54 px band along the top edge where the phone draws its
     status bar. The capture must carry that band or every row of the plate sits 54 px too high, so
     it is a literal 54 that only grows — never shrinks — for a real notch. This is the chapter's
     own convention: `navTop={54}` on rows 35 onward does the same thing. */
  paddingTop: 'max(54px, env(safe-area-inset-top, 0px))',
};

/** The frame's `Hero`: 104 px tile, 32 px radius, 52 px mark at 1.8, its own drop shadow. */
export const SuHero = ({
  tone, icon, top = 118, narrow = false, tight = false,
}: {
  tone: keyof typeof SU.tone;
  icon: React.ReactNode;
  top?: number;
  /** The frame's own step down for a 320 phone. */
  narrow?: boolean;
  /** A third step, for pages that also carry cards: 320 x 640 has to hold the whole page, foot included. */
  tight?: boolean;
}) => (
  <div
    style={{
      display: 'grid',
      placeItems: 'center',
      height: tight ? 76 : narrow ? 92 : 104,
      width: tight ? 76 : narrow ? 92 : 104,
      borderRadius: tight ? 24 : narrow ? 28 : 32,
      background: SU.tone[tone],
      color: '#fff',
      boxShadow: '0 18px 30px -12px rgba(0,0,0,0.35)',
      flexShrink: 0,
    }}
  >
    {icon}
  </div>
);
