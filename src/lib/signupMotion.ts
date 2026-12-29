/**
 * Chapter 02 · the motion pack, wired.
 *
 * Everything in this file is a number from `docs/motion` rev 1.2 — the token tables
 * (`01-principles-and-tokens.md`, `code/motion/tokens.ts`), the twelve page transitions and
 * the patterns named on the chapter's own screen rows (`04-screen-motion/02-sign-in-and-sign-up.md`,
 * `screen-motion.json`). Nothing here invents a duration or a curve: where the pack and the
 * chapter's Standard tier disagree, the tier wins and the difference is commented at the rule.
 *
 * Two halves:
 *   * `SU_MOTION_CSS` is injected with the chapter's other surfaces (`NEUTRAL_CSS`), so the
 *     pack's numbers live in Chapter 02's own lazy chunk rather than in the shared stylesheet,
 *     which is at 41.8 KB of its 42 KB budget. It carries every pattern that a resting element
 *     can express — press, tint, shake, toast, stamp, digit, ring slide, modal, sheet scrim —
 *     each with the reduced-motion twin the pattern library names.
 *   * `routeMotion` runs the page transitions with the Web Animations API. A transition needs
 *     the page that is leaving, which the chapter's own flow does not keep mounted, so the
 *     caller hands it a rendered copy of the previous screen; `fill: 'none'` means every element
 *     returns to its resting style when the motion ends, and the resting tree is what the
 *     Book's plates are captured from.
 */

import { shouldReduceMotion } from './motionPref';

/** DUR, seconds → ms (`01-principles-and-tokens.md`). */
export const DUR = {
  instant: 80,
  quick: 140,
  base: 220,
  smooth: 320,
  calm: 480,
  hero: 720,
} as const;

/** EASE, the four curves the pack allows for tweens. */
export const EASE = {
  standard: 'cubic-bezier(0.2, 0, 0, 1)',
  enter: 'cubic-bezier(0.05, 0.7, 0.1, 1)',
  exit: 'cubic-bezier(0.3, 0, 0.8, 0.15)',
  ios: 'cubic-bezier(0.32, 0.72, 0, 1)',
  linear: 'linear',
} as const;

/**
 * SP, the pack's springs as CSS `linear()` curves (`code/motion/motion.css`). Each entry is the
 * duration the spring settles in, then the curve; mass 1, stiffness / damping per the table.
 */
export const SP = {
  /** 700 / 40 — press feedback, toggles. No overshoot. */
  tap: { ms: 371, curve: 'linear(0, 0.0645, 0.1423, 0.2832, 0.3817, 0.5234, 0.6092, 0.7211, 0.7837, 0.8598, 0.8997, 0.9453, 0.9767, 0.9913, 1.0058, 1.0116, 1.0163, 1.0173, 1.017, 1.0159, 1.0137, 1.012, 1.0095, 1.0079, 1.0057, 1.004, 1.003, 1.0019, 1.0013, 1.0006, 1.0003, 1, 0.9999, 0.9997, 0.9997, 1)' },
  /** 520 / 34 — the default for UI. ~2 % overshoot. */
  snappy: { ms: 421, curve: 'linear(0, 0.0488, 0.1462, 0.2673, 0.3951, 0.4782, 0.594, 0.6956, 0.7811, 0.8505, 0.9048, 0.9458, 0.9755, 0.996, 1.0055, 1.0149, 1.0198, 1.0215, 1.0211, 1.0193, 1.0169, 1.0142, 1.0123, 1.0097, 1.0074, 1.0054, 1.0038, 1.0025, 1.0015, 1.0008, 1.0002, 1, 0.9998, 0.9996, 0.9995, 1)' },
  /** 300 / 32 — sheets, cards, big surfaces. No overshoot. 504 ms settles, and the chapter's
   *  Standard tier caps any animation at 480, so sheets run this curve over `DUR.calm`. */
  smooth: { ms: DUR.calm, curve: 'linear(0, 0.0284, 0.1102, 0.1887, 0.3012, 0.3849, 0.4897, 0.561, 0.6452, 0.7, 0.7624, 0.8018, 0.8356, 0.8728, 0.8956, 0.9203, 0.9353, 0.9513, 0.9608, 0.9709, 0.9768, 0.983, 0.9866, 0.9904, 0.9925, 0.9942, 0.9959, 0.9969, 0.9979, 0.9984, 0.9989, 0.9992, 0.9995, 0.9997, 0.9998, 1)' },
} as const;

/** GESTURE, the thresholds the pack repeats on every screen. */
export const GESTURE = {
  pressScale: 0.97,
  pressScaleSmall: 0.92,
  rowTint: 'rgba(120, 120, 128, 0.18)',
  edgeBack: 24,
  toastMs: 3000,
  sheetDismissFrac: 0.35,
} as const;

/** The page transitions this chapter uses, with the numbers off the transition table. */
export type RouteMotion = 'push' | 'step' | 'sheet' | 'camera' | 'modal' | 'takeover' | 'swap';

interface Move {
  /** Frames for the arriving page. */
  in: Keyframe[];
  /** Frames for the page that is leaving, drawn underneath. */
  out: Keyframe[];
  /** How long the arriving page runs; the outgoing page uses the same clock. */
  ms: number;
  easing: string;
  /** A black scrim on the outgoing page (push 0.12, sheet 0.35, modal 0.40). */
  dim: number;
  /** The twin the pattern library names when Reduce Motion is on. */
  reduced: { in: Keyframe[]; out: Keyframe[]; ms: number };
}

const MOVES: Record<RouteMotion, Move> = {
  /* push — x: 100% → 0 · 340 ms · EASE.ios · outgoing x: 0 → −30 % + dim 0 → 0.12.
     Back is the mirror; the pack's finger-driven edge swipe is a native gesture and is
     documented as unwired rather than invented here. Reduced twin: cross-fade 160 ms. */
  push: {
    in: [{ transform: 'translateX(100%)' }, { transform: 'translateX(0%)' }],
    out: [{ transform: 'translateX(0%)' }, { transform: 'translateX(-30%)' }],
    ms: 340,
    easing: EASE.ios,
    dim: 0.12,
    reduced: { in: [{ opacity: 0 }, { opacity: 1 }], out: [{ opacity: 1 }, { opacity: 0 }], ms: 160 },
  },
  /* flow-step — new x: +24% → 0 + opacity, old opacity → 0 + x → −24 %, 280 ms EASE.standard.
     Reduced twin: cross-fade 160 ms, progress jumps. */
  step: {
    in: [{ transform: 'translateX(24%)', opacity: 0 }, { transform: 'translateX(0%)', opacity: 1 }],
    out: [{ transform: 'translateX(0%)', opacity: 1 }, { transform: 'translateX(-24%)', opacity: 0 }],
    ms: 280,
    easing: EASE.standard,
    dim: 0,
    reduced: { in: [{ opacity: 0 }, { opacity: 1 }], out: [{ opacity: 1 }, { opacity: 0 }], ms: 160 },
  },
  /* sheet — y: 100% → detent on SP.smooth, scrim 0 → 0.35; dismiss 220 ms EASE.exit.
     The spring's own settle is 504 ms; the Standard tier's 480 ms cap runs the same curve. */
  sheet: {
    in: [{ transform: 'translateY(100%)' }, { transform: 'translateY(0%)' }],
    out: [{ opacity: 1 }, { opacity: 1 }],
    ms: SP.smooth.ms,
    easing: SP.smooth.curve,
    dim: 0.35,
    reduced: { in: [{ transform: 'translateY(24px)', opacity: 0 }, { transform: 'translateY(0px)', opacity: 1 }], out: [{ opacity: 1 }, { opacity: 1 }], ms: 180 },
  },
  /* camera-up — sheet-large from the bottom, the viewfinder fading in after 120 ms;
     exit 260 ms. Same twin as the sheet. */
  camera: {
    in: [{ transform: 'translateY(100%)' }, { transform: 'translateY(0%)' }],
    out: [{ opacity: 1 }, { opacity: 1 }],
    ms: SP.smooth.ms,
    easing: SP.smooth.curve,
    dim: 0.12,
    reduced: { in: [{ transform: 'translateY(24px)', opacity: 0 }, { transform: 'translateY(0px)', opacity: 1 }], out: [{ opacity: 1 }, { opacity: 1 }], ms: 180 },
  },
  /* modal — scrim 0 → 0.40 in 220 ms, dialog scale .94 → 1 + opacity on SP.snappy.
     Reduced twin: opacity only, 120 ms. */
  modal: {
    in: [{ transform: 'scale(0.94)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
    out: [{ opacity: 0 }, { opacity: 1 }],
    ms: SP.snappy.ms,
    easing: SP.snappy.curve,
    dim: 0.4,
    reduced: { in: [{ opacity: 0 }, { opacity: 1 }], out: [{ opacity: 0 }, { opacity: 1 }], ms: 120 },
  },
  /* system-takeover — opacity 0 → 1 in 240 ms, no slide, no loops. The Still-tier screens
     (row 39) run the same shape at their own 180 ms cap; `takeoverStill` is that variant. */
  takeover: {
    in: [{ opacity: 0 }, { opacity: 1 }],
    out: [{ opacity: 1 }, { opacity: 1 }],
    ms: 240,
    easing: EASE.standard,
    dim: 0,
    reduced: { in: [{ opacity: 0 }, { opacity: 1 }], out: [{ opacity: 1 }, { opacity: 1 }], ms: 180 },
  },
  /* state-swap — in place: old content opacity → 0 in 120 ms, new 0 → 1 with y 6 → 0 in 200 ms. */
  swap: {
    in: [{ transform: 'translateY(6px)', opacity: 0 }, { transform: 'translateY(0px)', opacity: 1 }],
    out: [{ opacity: 1 }, { opacity: 0 }],
    ms: 200,
    easing: EASE.standard,
    dim: 0,
    reduced: { in: [{ opacity: 0 }, { opacity: 1 }], out: [{ opacity: 1 }, { opacity: 0 }], ms: 160 },
  },
};

/** The Still (safety) tier's own takeover: opacity only, 180 ms, no travel. */
const TAKEOVER_STILL: Move = { ...MOVES.takeover, ms: 180 };

/** Back navigation: the mirror of the same recipe, per the transition table. */
function mirror(move: Move): Move {
  return {
    ...move,
    in: [...move.out].reverse(),
    out: [...move.in].reverse(),
    dim: move.dim,
  };
}

export interface RouteOptions {
  /** 'fwd' opens a deeper screen, 'back' returns. */
  dir: 'fwd' | 'back';
  /** The Still (safety) tier caps a screen at opacity-only 180 ms. */
  still?: boolean;
}

/**
 * Runs one page transition. `enterEl` is the screen that is arriving, `leaveEl` the copy of the
 * screen that is going — either may be null, in which case only the other half moves. Returns the
 * longest frame time so the caller knows when to drop the outgoing copy.
 */
export function routeMotion(
  enterEl: HTMLElement | null,
  leaveEl: HTMLElement | null,
  kind: RouteMotion,
  { dir, still }: RouteOptions,
): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 0;
  let move = MOVES[kind];
  if (kind === 'takeover' && still) move = TAKEOVER_STILL;
  if (dir === 'back') move = mirror(move);
  const reduce = shouldReduceMotion();
  const frames = reduce ? move.reduced : move;
  const ms = frames.ms;
  const timing: KeyframeAnimationOptions = { duration: ms, easing: reduce ? EASE.standard : move.easing, fill: 'none' };

  if (frames.in.length > 1 && enterEl?.animate) enterEl.animate(frames.in, timing);
  if (frames.out.length > 1 && leaveEl?.animate) leaveEl.animate(frames.out, timing);

  /* The dim is a black overlay on the page that is leaving — never a brightness filter. */
  if (move.dim > 0 && leaveEl && !reduce) {
    const scrim = document.createElement('div');
    scrim.setAttribute('aria-hidden', 'true');
    scrim.style.cssText = 'position:absolute;inset:0;background:#000;pointer-events:none;z-index:1';
    leaveEl.appendChild(scrim);
    scrim.animate([{ opacity: 0 }, { opacity: move.dim }], { duration: ms, easing: move.easing, fill: 'none' });
    scrim.addEventListener('animationend', () => scrim.remove(), { once: true });
    window.setTimeout(() => scrim.remove(), ms + 80);
  }
  return ms;
}

/** How long a route recipe can still be running, so the caller knows when to unmount the copy. */
export function routeBudget(kind: RouteMotion, dir: 'fwd' | 'back' = 'fwd'): number {
  const move = MOVES[kind];
  return (dir === 'fwd' ? move.ms : mirror(move).ms) + 120;
}

/**
 * The chapter's own screens, each with the recipe its row in `04-screen-motion/02-sign-in-and-
 * sign-up.md` prints. Rows outside this map — the chapter's status pages and the screens of
 * other chapters — are left alone: "if it is not in this book, don't animate it".
 */
export const SU_ROUTES: Record<string, RouteMotion> = {
  /* 21-25 · the role picker is a step, the other four are routes off it. */
  role: 'step',
  'role-lecturer': 'push',
  'role-staff': 'push',
  'role-applicant': 'step',
  'role-graduate': 'push',
  /* 26-34 · the ID path, the details sheet and the lists. */
  matric: 'step',
  'matric-wrong': 'swap',
  'matric-taken': 'swap',
  details: 'step',
  photo: 'sheet',
  departments: 'push',
  levels: 'sheet',
  handle: 'swap',
  recovery: 'step',
  /* 35-42 · the code screens, the password, the age gate and the proof path. */
  code: 'push',
  'code-wrong': 'push',
  'code-expired': 'push',
  password: 'step',
  /* row 39's own tier is Still (safety) and its enter is system-takeover: opacity only, 180 ms. */
  age: 'takeover',
  proof: 'push',
  'proof-camera': 'camera',
  'proof-review': 'push',
  /* the rest of the chapter, from the same table: five states arrive by state-swap, four
     results and two safety notices arrive by push or takeover, none of them invented. */
  vouch: 'push',
  'vouch-waiting': 'push',
  'vouch-no': 'push',
  invite: 'push',
  'invite-errors': 'swap',
  pending: 'push',
  'not-approved': 'push',
  'more-info': 'push',
  under18: 'takeover',
  under16: 'takeover',
  locked: 'takeover',
  approved: 'takeover',
};

/** Whether `from → to` moves deeper into the chapter's own order. */
const SU_ORDER = ['role', 'role-lecturer', 'role-staff', 'role-applicant', 'role-graduate', 'matric', 'matric-wrong', 'matric-taken', 'details', 'photo', 'departments', 'levels', 'handle', 'recovery', 'code', 'code-wrong', 'code-expired', 'password', 'age', 'proof', 'proof-camera', 'proof-review'] as const;

export function suDirection(from: string, to: string): 'fwd' | 'back' {
  const a = SU_ORDER.indexOf(from as (typeof SU_ORDER)[number]);
  const b = SU_ORDER.indexOf(to as (typeof SU_ORDER)[number]);
  if (a < 0 || b < 0) return b > a ? 'fwd' : 'back';
  return b >= a ? 'fwd' : 'back';
}

/**
 * The patterns as CSS. Values are the pack's; the names are prefixed `su-m-` so nothing here
 * can be mistaken for the app's older, hand-tuned motion (`--d-push`, `--spring`, `rise`).
 */
export const SU_MOTION_CSS = `
/* --- tokens, verbatim from docs/motion/code/motion/motion.css --- */
:root{
--dur-instant:80ms;--dur-quick:140ms;--dur-base:220ms;--dur-smooth:320ms;--dur-calm:480ms;--dur-hero:720ms;
--ease-standard:cubic-bezier(0.2, 0, 0, 1);--ease-enter:cubic-bezier(0.05, 0.7, 0.1, 1);--ease-exit:cubic-bezier(0.3, 0, 0.8, 0.15);--ease-ios:cubic-bezier(0.32, 0.72, 0, 1);
--spring-tap:linear(0, 0.0645, 0.1423, 0.2832, 0.3817, 0.5234, 0.6092, 0.7211, 0.7837, 0.8598, 0.8997, 0.9453, 0.9767, 0.9913, 1.0058, 1.0116, 1.0163, 1.0173, 1.017, 1.0159, 1.0137, 1.012, 1.0095, 1.0079, 1.0057, 1.004, 1.003, 1.0019, 1.0013, 1.0006, 1.0003, 1, 0.9999, 0.9997, 0.9997, 1);--spring-tap-ms:371ms;
--spring-snappy:linear(0, 0.0488, 0.1462, 0.2673, 0.3951, 0.4782, 0.594, 0.6956, 0.7811, 0.8505, 0.9048, 0.9458, 0.9755, 0.996, 1.0055, 1.0149, 1.0198, 1.0215, 1.0211, 1.0193, 1.0169, 1.0142, 1.0123, 1.0097, 1.0074, 1.0054, 1.0038, 1.0025, 1.0015, 1.0008, 1.0002, 1, 0.9998, 0.9996, 0.9995, 1);--spring-snappy-ms:421ms;
--spring-smooth:linear(0, 0.0284, 0.1102, 0.1887, 0.3012, 0.3849, 0.4897, 0.561, 0.6452, 0.7, 0.7624, 0.8018, 0.8356, 0.8728, 0.8956, 0.9203, 0.9353, 0.9513, 0.9608, 0.9709, 0.9768, 0.983, 0.9866, 0.9904, 0.9925, 0.9942, 0.9959, 0.9969, 0.9979, 0.9984, 0.9989, 0.9992, 0.9995, 0.9997, 0.9998, 1);--spring-smooth-ms:504ms;
/* recipe literals from the pattern library and the chapter's own rules (not DUR tokens),
   kept named so no screen can hand-write a duration: shake once = 320, ring slide = 120,
   boxes clear = 400, underline fade = 200, modal exit = 160, camera exit = 260,
   toast exit = 180, toast hold = 3000, stamp ripple = 600, skeleton loop = 1400. */
--su-ring:120ms;--su-clear:400ms;--su-underline:200ms;--su-shake:320ms;--su-modal-exit:160ms;--su-camera-exit:260ms;--su-toast-exit:180ms;--su-toast-hold:3000ms;--su-ripple:600ms;--su-shimmer:1400ms;
}
/* --- press, toggle & chip: surfaces scale .97, small controls .92, rows only tint. --- */
.su-m-surf{transition:transform var(--spring-tap-ms) var(--spring-tap),background-color var(--dur-quick) var(--ease-standard),opacity var(--dur-instant) var(--ease-standard);}
.su-m-surf:active{transform:scale(0.97);}
.su-m-surf-sm:active{transform:scale(0.92);}
.su-m-row{transition:background-color var(--dur-quick) var(--ease-standard);}
.su-m-row:active{background-color:rgba(120,120,128,0.18);}
/* --- error shake: +/-6px, three cycles, 320ms, once; the message fades up 4px. --- */
@keyframes su-shake{0%{transform:translateX(0)}14%{transform:translateX(-6px)}30%{transform:translateX(6px)}45%{transform:translateX(-5px)}60%{transform:translateX(5px)}78%{transform:translateX(-2px)}100%{transform:translateX(0)}}
.su-m-shake{animation:su-shake var(--su-shake) ease-in-out 1 both;}
@keyframes su-msg{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:translateY(0)}}
.su-m-msg{animation:su-msg var(--su-underline) var(--ease-standard) 1 both;}
/* --- toast: y +40 -> 0, scale .96 -> 1 on SP.snappy, out after 3s: y +10, 180ms. --- */
@keyframes su-toast-in{from{opacity:0;transform:translateY(40px) scale(0.96)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes su-toast-out{from{opacity:1;transform:translateY(0)}to{opacity:0;transform:translateY(10px)}}
.su-m-toast{animation:su-toast-in var(--spring-snappy-ms) var(--spring-snappy) 1 both;}
.su-m-toast-out{animation:su-toast-out var(--su-toast-exit) var(--ease-exit) 1 both;}
/* --- the stamp: scale 1.35 -> 1, rotate -8deg -> 0 on SP.snappy, ripple .9 -> 1.6 in 600ms. --- */
@keyframes su-stamp{from{opacity:0;transform:scale(1.35) rotate(-8deg)}to{opacity:1;transform:scale(1) rotate(0deg)}}
@keyframes su-ripple{from{transform:scale(0.9);opacity:0.7}to{transform:scale(1.6);opacity:0}}
.su-m-stamp{animation:su-stamp var(--spring-snappy-ms) var(--spring-snappy) 1 both;}
.su-m-ripple{animation:su-ripple var(--su-ripple) var(--ease-standard) 1 both;}
/* --- chapter rule: a code digit drops in on the tap spring. --- */
@keyframes su-digit{from{opacity:0;transform:translateY(-6px) scale(1.08)}to{opacity:1;transform:translateY(0) scale(1)}}
.su-m-digit{animation:su-digit var(--spring-tap-ms) var(--spring-tap) 1 both;}
/* --- sheet, modal and camera overlays, on the same clock as the route layer. --- */
@keyframes su-sheet-in{from{transform:translateY(100%)}to{transform:translateY(0)}}
@keyframes su-sheet-out{from{transform:translateY(0)}to{transform:translateY(100%)}}
@keyframes su-modal-in{from{opacity:0;transform:scale(0.94)}to{opacity:1;transform:scale(1)}}
@keyframes su-modal-out{from{opacity:1;transform:scale(1)}to{opacity:0;transform:scale(0.97)}}
.su-m-scrim{animation:su-scrim var(--dur-base) var(--ease-standard) 1 both;}
.su-m-sheet{animation:su-sheet-in var(--dur-calm) var(--spring-smooth) 1 both;}
.su-m-sheet-out{animation:su-sheet-out var(--dur-base) var(--ease-exit) 1 both;}
.su-m-modal{animation:su-modal-in var(--spring-snappy-ms) var(--spring-snappy) 1 both;}
.su-m-modal-out{animation:su-modal-out var(--su-modal-exit) var(--ease-exit) 1 both;}
/* the viewfinder inside a camera-up sheet fades after 120 ms, the pattern's own delay */
@keyframes su-view{from{opacity:0}to{opacity:1}}
.su-m-view{animation:su-view var(--dur-quick) var(--ease-standard) 1 both;animation-delay:120ms;}
/* --- chapter rule: the focus ring slides to the next box in 120 ms. --- */
.su-m-ring{position:absolute;top:0;height:58px;width:46px;border-radius:14px;background:var(--surface);box-shadow:inset 0 0 0 2px var(--brand-fill);pointer-events:none;transition:transform var(--su-ring) var(--ease-standard);}
/* --- skeleton: the pack's loop, stopped under reduced motion (motion.css .gsu-skel). --- */
@keyframes su-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
.su-m-skel{animation:su-shimmer var(--su-shimmer) linear infinite;}
/* --- the step bar's fill, tweened with the flow-step recipe's progress width. --- */
.su-m-seg{transition:background-color var(--dur-smooth) var(--ease-standard);}
/* --- Still (safety): the tier's own rule. Opacity only, 180 ms, nothing moves or bounces. --- */
.su-m-still .su-m-surf:active,.su-m-still .su-m-surf-sm:active{transform:none;}
.su-m-still .su-m-surf{transition:opacity var(--dur-quick) var(--ease-standard);}
/* --- reduced motion: every pattern's own twin, from the pattern library. --- */
@media (prefers-reduced-motion: reduce){
  .su-m-surf,.su-m-surf:active,.su-m-surf-sm:active{transform:none !important;transition:background-color var(--dur-quick) var(--ease-standard),opacity var(--dur-instant) var(--ease-standard);}
  .su-m-shake,.su-m-digit,.su-m-stamp{animation:none !important;}
  .su-m-ripple{display:none !important;}
  .su-m-msg{animation:su-msg 140ms linear 1 both;}
  .su-m-toast{animation:su-toast-in 140ms linear 1 both;}
  .su-m-toast-out{animation:su-modal-out 140ms linear 1 both;}
  .su-m-sheet,.su-m-sheet-out,.su-m-modal,.su-m-modal-out,.su-m-view{animation:su-modal-in 180ms linear 1 both;}
  .su-m-skel{animation:none !important;}
  .su-m-ring{transition:none !important;}
  .su-m-seg{transition:none !important;}
}
html[data-reduce-motion="true"] .su-m-surf,html[data-reduce-motion="true"] .su-m-surf:active,html[data-reduce-motion="true"] .su-m-surf-sm:active{transform:none !important;}
html[data-reduce-motion="true"] .su-m-shake,html[data-reduce-motion="true"] .su-m-digit,html[data-reduce-motion="true"] .su-m-stamp{animation:none !important;}
html[data-reduce-motion="true"] .su-m-ripple{display:none !important;}
html[data-reduce-motion="true"] .su-m-sheet,html[data-reduce-motion="true"] .su-m-sheet-out,html[data-reduce-motion="true"] .su-m-modal,html[data-reduce-motion="true"] .su-m-modal-out,html[data-reduce-motion="true"] .su-m-view{animation:su-modal-in 180ms linear 1 both;}
html[data-reduce-motion="true"] .su-m-still .su-m-surf{transition:none !important;}
html[data-reduce-motion="true"] .su-m-toast{animation:su-toast-in 140ms linear 1 both;}
html[data-reduce-motion="true"] .su-m-toast-out{animation:su-modal-out 140ms linear 1 both;}
html[data-reduce-motion="true"] .su-m-skel{animation:none !important;}
html[data-reduce-motion="true"] .su-m-ring,html[data-reduce-motion="true"] .su-m-seg{transition:none !important;}
`;
