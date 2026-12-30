/**
 * Chapter 03 · «Fill My Feed & Permissions» — the motion pack, wired (Book rows 57–68).
 *
 * Every number here is `docs/motion` rev 1.2's: the token table (`01-principles-and-tokens.md`,
 * `code/motion/tokens.ts`), the twelve page transitions, and the patterns named on this chapter's
 * own rows (`04-screen-motion/03-fill-my-feed-and-permissions.md`, `screen-motion.json`). Nothing
 * invents a duration or a curve; where the chapter's Standard tier and the pack disagree — the
 * smooth spring settles in 504 ms, the tier caps an animation at 480 — the tier wins, and the
 * difference is written at the rule that hits it.
 *
 * It borrows its tokens and its route runner from chapter 02 instead of re-declaring them
 * (`DUR`, `EASE`, `SP`, `GESTURE`, `routeMotion` are re-exported below), so one motion system
 * drives both chapters and a token change lands in both.
 *
 * Two halves, the same shape as `signupMotion`:
 *   * `FF_MOTION_CSS` is injected by the flow itself, so the pack's bytes ride in chapter 03's
 *     lazy chunk rather than the shared stylesheet, which sits at 41.8 KB of its 42 KB budget. It
 *     carries the six patterns a resting element can express on these rows — press (66, 68, every
 *     `Btn`), chip (57's hostels), tile (58's interests), row tint (59), the step-bar fill
 *     (57–60), the stamp (61), the shake (63 → 68) and the banner (67) — each with the
 *     reduced-motion twin the pattern library names, and nothing else: a rule no screen applies is
 *     dead weight, so the alert, sheet, viewfinder and ring rules chapter 02 needs are not
 *     repeated here until this chapter has an element for them.
 *   * `ffRoute` runs the page transitions with the Web Animations API, and `ffClose` the two exits
 *     the rows name. A transition needs the page that is leaving; this flow swaps steps inside one
 *     component, so the flow keeps a rendered copy of the previous step and hands it in as
 *     `leaveEl` — the trick chapter 02 uses for the same reason. `fill: 'none'` returns every
 *     element to its resting style when the motion ends, and the resting tree is what the Book's
 *     plates are captured from. The capture contexts run `reducedMotion: 'reduce'`, so the 48
 *     plates are the proof: wired on 2026-12-29 they came back byte-identical.
 *
 * The chapter's rules, kept: chips compress 0.94 → 1 on the Snappy spring with a 140 ms accent
 * cross-fade; the system permission panel is never animated and never loops; rows 66–68 take
 * opacity only; Reduce Motion keeps the fades and drops all travel, scale, parallax and loops.
 *
 * Not wired, because the app has no element to run them on — recorded rather than invented:
 *   * `progress-ring` (row 59's counter) — 59's reward line is text, not a ring;
 *   * `shutter` (row 63) — the web flow has no camera preview to snap;
 *   * `push-back`'s finger-driven edge swipe (rows 61–65) — no browser gesture to bind;
 *   * the `sheet` below row 64's alert — the photo library picker the row points at is not built.
 */

import { shouldReduceMotion } from './motionPref';
import { DUR, EASE, GESTURE, SP, routeMotion, type RouteMotion } from './signupMotion';
import type { FeedSetupStep } from './feedSetup';

export { DUR, EASE, GESTURE, SP, routeMotion };
export type { RouteMotion };

/** The chapter's steps — the type `src/lib/feedSetup.ts` already owns, not a second list. */
export type FeedStepName = FeedSetupStep;

/**
 * Each row's own `enter`, straight off `03-fill-my-feed-and-permissions.md`:
 *   * 57–60 `flow-step` (the pack's `step` recipe: x ±24 %, 280 ms, EASE.standard);
 *   * 61–62, 64–65 `push` (x 100 % → 0, 340 ms, EASE.ios, outgoing page −30 % + dim 0.12).
 *     Row 64 also prints `sheet`, but that is the gallery picker under the alert, which the app
 *     has not built — 64's own enter is the push;
 *   * 63 `camera-up` (`camera`: sheet-large from the bottom, exit `sheet-dismiss` 260 ms);
 *   * 66–68 `system-takeover` (opacity 0 → 1, 240 ms, no slide, no illustration loop).
 */
export const FF_ROUTES: Record<FeedStepName, RouteMotion> = {
  courses: 'step',
  interests: 'step',
  follow: 'step',
  notifs: 'step',
  done: 'push',
  'perm-push': 'push',
  'perm-camera': 'camera',
  'perm-photos': 'push',
  'perm-location': 'push',
  'add-to-home': 'takeover',
  'push-off': 'takeover',
  denied: 'takeover',
};

/** The chapter's own order, for forward/back direction. */
const FF_ORDER: FeedStepName[] = ['courses', 'interests', 'follow', 'notifs', 'done'];

/** Permission screens sit after `notifs`; `denied` and `push-off` sit after their own ask. */
const FF_AFTER: Partial<Record<FeedStepName, FeedStepName>> = {
  'perm-push': 'notifs',
  'perm-camera': 'notifs',
  'perm-photos': 'notifs',
  'perm-location': 'notifs',
  'add-to-home': 'perm-push',
  'push-off': 'perm-push',
  denied: 'notifs',
};

/** Whether `from → to` moves deeper into the chapter's own order. */
export function ffDirection(from: FeedStepName | null, to: FeedStepName): 'fwd' | 'back' {
  if (!from) return 'fwd';
  const depth = (s: FeedStepName): number => {
    const head = FF_ORDER.indexOf(s);
    if (head >= 0) return head;
    const anchor = FF_AFTER[s];
    return (anchor ? depth(anchor) : 0) + 0.5;
  };
  return depth(to) >= depth(from) ? 'fwd' : 'back';
}

/**
 * The chapter's durations, in ms, for the rules a component needs in JavaScript. They are the same
 * literals `FF_MOTION_CSS` carries, so a screen never hand-writes one: the component reads
 * `FF_TIMING.shake`, the CSS reads `--ff-shake`.
 */
export const FF_TIMING = {
  /** chapter rule: the accent fill cross-fades on a chip or tile. */
  tint: 140,
  /** rows 63 → 68: the refused card shakes once. */
  shake: 320,
  /** rows 66–68: system-takeover in, fade-out. */
  takeover: 240,
  fadeOut: 180,
  toastOut: 180,
  fadeThrough: 200,
} as const;

/**
 * Runs one chapter-03 step change. `enterEl` is the screen arriving, `leaveEl` the copy of the
 * screen going; `kind` is that row's own `enter`.
 *
 * One correction to the pack's default, printed at the rule: leaving a `camera-up` screen is the
 * row's `sheet-dismiss` — 260 ms, EASE.exit — while `routeMotion`'s mirrored camera recipe would
 * run the 480 ms entry curve backwards. So this function owns that exit and delegates everything
 * else untouched. `push-back` on rows 61–65 is the pack's finger-driven edge swipe (24 px zone);
 * a browser has no such gesture, so the back chevron runs the mirrored push and the swipe is
 * documented as unwired rather than invented.
 */
export function ffRoute(
  enterEl: HTMLElement | null,
  leaveEl: HTMLElement | null,
  from: FeedStepName | null,
  to: FeedStepName,
): number {
  const kind = FF_ROUTES[to];
  const dir = ffDirection(from, to);
  if (dir === 'back' && kind === 'camera') {
    if (typeof window === 'undefined' || shouldReduceMotion()) {
      return routeMotion(enterEl, leaveEl, kind, { dir: 'back' });
    }
    const ms = FF_SHEET_DISMISS;
    leaveEl?.animate?.(
      [{ transform: 'translateY(0%)' }, { transform: 'translateY(100%)' }],
      { duration: ms, easing: EASE.exit, fill: 'none' },
    );
    enterEl?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: EASE.standard, fill: 'none' });
    return ms;
  }
  return routeMotion(enterEl, leaveEl, kind, { dir });
}

/** row 63's `sheet-dismiss`: the exit the row prints, 260 ms, EASE.exit. */
const FF_SHEET_DISMISS = 260;

/** The chapter's two exits, which are patterns rather than page transitions. */
export type FeedClose = 'through' | 'out';

/* fade-through is `state-swap`'s own clock (200 ms, EASE.standard); fade-out is rows 66–68's
   literal, 180 ms. Reduced twin: the same fade, no easing drama — the pattern library's shape. */
const CLOSE: Record<FeedClose, { ms: number; reduced: number }> = {
  through: { ms: FF_TIMING.fadeThrough, reduced: 160 },
  out: { ms: FF_TIMING.fadeOut, reduced: FF_TIMING.fadeOut },
};

/**
 * Leaves the flow: the whole screen fades, then `done` runs. Returns 0 and calls `done` on the
 * next frame when there is nothing to animate, so a caller can always rely on it firing.
 */
export function ffClose(el: HTMLElement | null, kind: FeedClose, done: () => void): number {
  const move = CLOSE[kind];
  const ms = shouldReduceMotion() ? move.reduced : move.ms;
  if (!el?.animate) {
    window.setTimeout(done, 0);
    return 0;
  }
  const frame = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: EASE.standard, fill: 'forwards' });
  let fired = false;
  const finish = () => {
    if (fired) return;
    fired = true;
    done();
  };
  frame.addEventListener('finish', finish, { once: true });
  frame.addEventListener('cancel', finish, { once: true });
  window.setTimeout(finish, ms + 80);
  return ms;
}

/**
 * The patterns as CSS. Names are prefixed `ff-m-` so nothing here can be mistaken for chapter 02's
 * rules or for the flow's old, hand-tuned Tailwind (`transition active:scale-[0.99]`), both of
 * which this file replaces.
 */
export const FF_MOTION_CSS = `
/* --- tokens, verbatim from docs/motion/code/motion/motion.css, scoped to the flow (.ff-root)
   rather than :root, so chapter 03's numbers cannot reach any other screen's CSS. The smooth
   spring settles in 504 ms, past the chapter's Standard ceiling of 480: no rule below uses it,
   and the sheet/camera routes run the same curve over DUR.calm (480) in routeMotion. --- */
.ff-root{
--dur-instant:80ms;--dur-quick:140ms;--dur-base:220ms;--dur-smooth:320ms;--dur-calm:480ms;--dur-hero:720ms;
--ease-standard:cubic-bezier(0.2, 0, 0, 1);--ease-enter:cubic-bezier(0.05, 0.7, 0.1, 1);--ease-exit:cubic-bezier(0.3, 0, 0.8, 0.15);--ease-ios:cubic-bezier(0.32, 0.72, 0, 1);
--spring-tap:linear(0, 0.0645, 0.1423, 0.2832, 0.3817, 0.5234, 0.6092, 0.7211, 0.7837, 0.8598, 0.8997, 0.9453, 0.9767, 0.9913, 1.0058, 1.0116, 1.0163, 1.0173, 1.017, 1.0159, 1.0137, 1.012, 1.0095, 1.0079, 1.0057, 1.004, 1.003, 1.0019, 1.0013, 1.0006, 1.0003, 1, 0.9999, 0.9997, 0.9997, 1);--spring-tap-ms:371ms;
--spring-snappy:linear(0, 0.0488, 0.1462, 0.2673, 0.3951, 0.4782, 0.594, 0.6956, 0.7811, 0.8505, 0.9048, 0.9458, 0.9755, 0.996, 1.0055, 1.0149, 1.0198, 1.0215, 1.0211, 1.0193, 1.0169, 1.0142, 1.0123, 1.0097, 1.0074, 1.0054, 1.0038, 1.0025, 1.0015, 1.0008, 1.0002, 1, 0.9998, 0.9996, 0.9995, 1);--spring-snappy-ms:421ms;
--spring-smooth:linear(0, 0.0284, 0.1102, 0.1887, 0.3012, 0.3849, 0.4897, 0.561, 0.6452, 0.7, 0.7624, 0.8018, 0.8356, 0.8728, 0.8956, 0.9203, 0.9353, 0.9513, 0.9608, 0.9709, 0.9768, 0.983, 0.9866, 0.9904, 0.9925, 0.9942, 0.9959, 0.9969, 0.9979, 0.9984, 0.9989, 0.9992, 0.9995, 0.9997, 0.9998, 1);--spring-smooth-ms:504ms;
/* recipe literals off the chapter's own rows, named so no screen can hand-write a duration:
   accent cross-fade 140 (chapter rule), fade-out 180 (rows 66-68),
   stamp draw 280 (row 61), shake 320 (rows 63 → 68), toast out 180 (row 67). */
--ff-tint:140ms;--ff-out:180ms;--ff-stamp:280ms;--ff-shake:320ms;
}
/* --- press: surfaces 0.97 on SP.tap. Replaces the flow's old active:scale-[0.99]. --- */
.ff-m-press{transition:transform var(--spring-tap-ms) var(--spring-tap),background-color var(--dur-quick) var(--ease-standard),opacity var(--dur-instant) var(--ease-standard);}
.ff-m-press:active{transform:scale(0.97);}
.ff-m-press:disabled{transition:opacity var(--dur-quick) var(--ease-standard);}
/* --- chips (row 57's hostel row): 0.94 → 1 on SP.snappy + a 140 ms accent cross-fade. --- */
.ff-m-chip{transition:transform var(--spring-snappy-ms) var(--spring-snappy),background-color var(--ff-tint) var(--ease-standard),color var(--ff-tint) var(--ease-standard),box-shadow var(--ff-tint) var(--ease-standard);}
.ff-m-chip:active{transform:scale(0.94);}
/* --- tiles (row 58's interest grid): same press, but the accent ring fades rather than snaps. --- */
.ff-m-tile{transition:transform var(--spring-tap-ms) var(--spring-tap),background-color var(--ff-tint) var(--ease-standard),color var(--ff-tint) var(--ease-standard),box-shadow var(--ff-tint) var(--ease-standard);}
.ff-m-tile:active{transform:scale(0.97);}
/* --- rows (row 59's follow list): tint only, never scale (the pack's rule for list rows). --- */
.ff-m-row{transition:background-color var(--dur-quick) var(--ease-standard);}
.ff-m-row:active{background-color:rgba(120,120,128,0.18);}
/* --- the back chevron: anchored at its left edge so it tugs toward it, 0.94 on SP.tap. --- */
.ff-m-back{transform-origin:left center;transition:transform var(--spring-tap-ms) var(--spring-tap),opacity var(--dur-instant) var(--ease-standard);}
.ff-m-back:active{transform:scaleX(0.94);}
.ff-m-link{transition:opacity var(--dur-quick) var(--ease-standard);}
.ff-m-link:active{opacity:0.55;}
/* --- step bar (rows 57–60): the fill tweens over DUR.smooth, the flow-step recipe's progress. --- */
.ff-m-seg{transition:background-color var(--dur-smooth) var(--ease-standard);}
/* --- shake (row 63's denied camera, the pack's +/-6px, three cycles, 320 ms, once). --- */
@keyframes ff-shake{0%{transform:translateX(0)}14%{transform:translateX(-6px)}30%{transform:translateX(6px)}45%{transform:translateX(-5px)}60%{transform:translateX(5px)}78%{transform:translateX(-2px)}100%{transform:translateX(0)}}
.ff-m-shake{animation:ff-shake var(--ff-shake) ease-in-out 1 none;}
/* --- the stamp (row 61 Success→Stamp): scale 1.35 → 1, rotate −8° → 0, once.
     Runs 1 none, not 1 both: the last frame is the element's own resting style, and holding it
     forwards keeps the tile on a composited layer — measured, that residue is 7 px at the rounded
     corners against the Book's plate. With none, the settled frame is byte-identical. --- */
@keyframes ff-stamp{from{opacity:0;transform:scale(1.35) rotate(-8deg)}to{opacity:1;transform:scale(1) rotate(0deg)}}
.ff-m-stamp{animation:ff-stamp var(--ff-stamp) var(--ease-enter) 1 none;}
/* --- banner (row 67): in y +40 → 0 + scale .96 → 1 on SP.snappy; out y 0 → +10, 180 ms. --- */
@keyframes ff-toast-in{from{opacity:0;transform:translateY(40px) scale(0.96)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes ff-toast-out{from{opacity:1;transform:translateY(0)}to{opacity:0;transform:translateY(10px)}}
@keyframes ff-fade-in{from{opacity:0}to{opacity:1}}
.ff-m-toast{animation:ff-toast-in var(--spring-snappy-ms) var(--spring-snappy) 1 both;}
.ff-m-toast-out{animation:ff-toast-out var(--ff-out) var(--ease-exit) 1 both;}
/* --- rows 66–68 enter by system-takeover (opacity only, 240 ms) and leave by fade-out:
     both halves are run by ffRoute / ffClose with the Web Animations API, so no class here. --- */
@keyframes ff-fade-out{from{opacity:1}to{opacity:0}}
/* --- reduced motion: every pattern's own twin. Fades stay; travel, scale, spring and loops go. --- */
@media (prefers-reduced-motion: reduce){
  .ff-m-press,.ff-m-press:active,.ff-m-chip,.ff-m-chip:active,.ff-m-tile,.ff-m-tile:active,.ff-m-back,.ff-m-back:active{transform:none !important;transition:background-color var(--ff-tint) var(--ease-standard),color var(--ff-tint) var(--ease-standard),box-shadow var(--ff-tint) var(--ease-standard),opacity var(--dur-instant) var(--ease-standard);}
  .ff-m-stamp,.ff-m-shake{animation:none !important;}
  .ff-m-seg{transition:none !important;}
  .ff-m-toast{animation:ff-fade-in var(--dur-quick) linear 1 none;}
  .ff-m-toast-out{animation:ff-toast-out var(--ff-out) linear 1 both;}
}
html[data-reduce-motion="true"] .ff-m-press,html[data-reduce-motion="true"] .ff-m-press:active,html[data-reduce-motion="true"] .ff-m-chip,html[data-reduce-motion="true"] .ff-m-chip:active,html[data-reduce-motion="true"] .ff-m-tile,html[data-reduce-motion="true"] .ff-m-tile:active,html[data-reduce-motion="true"] .ff-m-back,html[data-reduce-motion="true"] .ff-m-back:active{transform:none !important;transition:background-color var(--ff-tint) var(--ease-standard),color var(--ff-tint) var(--ease-standard),box-shadow var(--ff-tint) var(--ease-standard),opacity var(--dur-instant) var(--ease-standard);}
html[data-reduce-motion="true"] .ff-m-stamp,html[data-reduce-motion="true"] .ff-m-shake{animation:none !important;}
html[data-reduce-motion="true"] .ff-m-seg{transition:none !important;}
html[data-reduce-motion="true"] .ff-m-toast{animation:ff-fade-in var(--dur-quick) linear 1 none;}
`;
/**
 * FF_SHELL_CSS — not motion. The Door Book draws design 57 in two revisions, and
 * only the dark one puts the course list on its own card (measured off the frames:
 * card x 20..370, fill rgb(29,29,29), hairlines rgb(59,59,59); the light frame has
 * no card at all, just hairlines on the content column). A theme-dependent box
 * cannot be an inline style, and the stylesheet is at its 42.0 KB cap, so it rides
 * in the flow's own lazy chunk as a string the component injects.
 */
export const FF_SHELL_CSS = `
.ff-root .ff-course-list { background: transparent; }
html.dark .ff-root .ff-course-list { background: var(--surface); }
`;
