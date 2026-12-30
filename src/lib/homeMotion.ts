/**
 * Chapter 04 · Home — the motion pack for rows 69–73.
 *
 * Everything in this file comes from the pack, not from the app's older hand-tuned
 * shell motion: the tokens are imported from `signupMotion` (DUR, EASE, SP, GESTURE —
 * the numbers in `docs/motion/01-principles-and-tokens.md`), the page recipes are the
 * transition table in that file, and the patterns are `docs/motion/02-pattern-library.md`
 * read against `docs/motion/04-screen-motion/04-home.md`, which names each row's enter /
 * exit and the patterns that belong on it:
 *
 *   69 home-foryou      fade-through in and out; push, viewer-morph, veil on the strip
 *   70 home-foryou-anon  in-place (a variant, not a route); veil, reactions, sheet, push
 *   71 home-following   fade-through; the strip's tab pill (`tabs`)
 *   72 home-campus      fade-through; push
 *   73 home-loading     state-swap; the skeleton pattern's own timeline
 *
 * Chapter 04 is Standard tier: nothing here runs longer than 480 ms. The smooth spring
 * settles in 504 ms, so no rule below uses it for travel; where a sheet or the tab content
 * needs that curve it runs over DUR.calm, exactly as the flow's chapter does.
 *
 * The CSS is a string, injected by `PulseView` inside `.hm-root`. That is deliberate twice
 * over: the stylesheet is at its 42.0 KB cap and cannot pay for a chapter's worth of rules,
 * and a Home screen's motion should not be reachable from a screen that never asked for it.
 *
 * What is deliberately NOT wired, and why, is written at the bottom of this file and in
 * comparison/design-vs-app/home/README.md — the pull-to-refresh Tether, the viewer morph and
 * the reaction tray belong to rows 74–89, which this pass does not touch.
 */

import { DUR, EASE, GESTURE, SP, routeMotion } from './signupMotion';
import { shouldReduceMotion } from './motionPref';

export { DUR, EASE, GESTURE, SP, routeMotion };

/** The recipes this chapter's five rows actually print. */
export type HomeRoute = 'fade' | 'push' | 'swap' | 'in-place';

/**
 * `HM_ROUTES` — one recipe per screen id, from `04-home.md`. `fade` is the table's
 * fade-through (bottom-bar tab roots), `swap` is state-swap (the loading state of the same
 * route), `in-place` means the row is a variant of the screen already on screen: nothing
 * navigates, so nothing may travel.
 */
export const HM_ROUTES: Record<string, HomeRoute> = {
  /* 69–72 · the three Home sub-tabs are route roots of the same tab. */
  'for-you': 'fade',
  connections: 'fade',
  campus: 'fade',
  /* 70 · kind: variant — "no navigation. A component variant". */
  anon: 'in-place',
  /* 73 · kind: state — the feed's loading state, entering and leaving by state-swap. */
  loading: 'swap',
  whispers: 'fade',
  /* Row 69's sponsored card: "Sponsored card → Deal detail. ⋯ on it (home-dept, push)". The deal
     page is the one deeper screen Home renders itself, so it is the one push this pass can wire
     end to end — see the closing note at the bottom of this file for the rest of them. */
  'deal-detail': 'push',
};

/** The pack's fade-through, in ms: out 140, then in 220 with scale 0.98 → 1. */
export const HM_FADE = { out: DUR.quick, in: DUR.base, scale: 0.98 } as const;

/**
 * Timings the CSS needs by name, so no rule in `HM_MOTION_CSS` carries a literal nothing
 * can trace: the tab pill rides SP.snappy (421 ms), the strip's label colour 140, the veil
 * 360 (its own number in `veil`), the seen-ring freeze 280, the ring loop 6 s, the shimmer
 * 1.4 s, the row entrance 220 on a 40 ms stagger, the count ticker 220 and the bottom-bar
 * icon pop 320.
 */
export const HM_TIMING = {
  label: DUR.quick,
  veil: 360,
  veilBlur: 10,
  ringLoop: 6000,
  ringSeen: 280,
  shimmer: 1400,
  skeletonWait: 150,
  rowEnter: DUR.base,
  stagger: 40,
  rowCap: 8,
  ticker: DUR.base,
  iconPop: DUR.smooth,
  pill: SP.snappy.ms,
} as const;

/**
 * fade-through as the table writes it: the outgoing pane's opacity 1 → 0 in 140 ms,
 * THEN the incoming pane 0 → 1 with scale 0.98 → 1 in 220 ms. The sequence is the whole
 * recipe, so the entering half carries a delay rather than sharing one clock with the
 * outgoing half. Reduced motion keeps both fades and drops the scale and the gap.
 *
 * Returns the longest the transition can still be running, so the caller knows when it is
 * safe to drop the copy of the pane that left.
 */
export function hmFadeThrough(enterEl: HTMLElement | null, leaveEl: HTMLElement | null): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 0;
  const reduce = shouldReduceMotion();
  if (reduce) {
    const ms = 160;
    if (leaveEl?.animate) leaveEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: EASE.standard, fill: 'none' });
    if (enterEl?.animate) enterEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: EASE.standard, fill: 'none' });
    return ms;
  }
  if (leaveEl?.animate) {
    leaveEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: HM_FADE.out, easing: EASE.standard, fill: 'none' });
  }
  if (enterEl?.animate) {
    enterEl.animate(
      [
        { transform: `scale(${HM_FADE.scale})`, opacity: 0 },
        { transform: 'scale(1)', opacity: 1 },
      ],
      { duration: HM_FADE.in, delay: HM_FADE.out, easing: EASE.standard, fill: 'backwards' },
    );
  }
  return HM_FADE.out + HM_FADE.in;
}

/**
 * One entry point for the chapter, so a screen asks for its own recipe by id and cannot
 * pick a duration. Returns how long the transition runs at most.
 */
export function hmRoute(
  enterEl: HTMLElement | null,
  leaveEl: HTMLElement | null,
  from: string,
  to: string,
): number {
  const kind = HM_ROUTES[to] || HM_ROUTES[from] || 'fade';
  if (kind === 'in-place') return 0;
  if (kind === 'fade') return hmFadeThrough(enterEl, leaveEl);
  /* 73's state-swap, and any push the chapter later gains, ride the shared runner so the
     reduced-motion twin and the mirror come from the same place as the rest of the app. */
  return routeMotion(enterEl, leaveEl, kind === 'swap' ? 'swap' : 'push', { dir: 'fwd' });
}

/**
 * The incoming half of fade-through, for a move where the shell has no copy of the pane that
 * left — a root-tab switch, where React has already swapped the stage. Same 220 ms, same scale
 * 0.98 → 1, same curve; only the 140 ms outgoing fade is absent, which is written up as the
 * chapter's one structural departure (rows 69–73 log it; the pane-level switch in PulseView runs
 * the full recipe because that is where a ghost can be parked).
 */
export function hmFadeIn(el: HTMLElement | null): number {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !el?.animate) return 0;
  const reduce = shouldReduceMotion();
  if (reduce) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: EASE.standard, fill: 'none' });
    return 160;
  }
  el.animate(
    [
      { transform: `scale(${HM_FADE.scale})`, opacity: 0 },
      { transform: 'scale(1)', opacity: 1 },
    ],
    { duration: HM_FADE.in, easing: EASE.standard, fill: 'none' },
  );
  return HM_FADE.in;
}

/**
 * The chapter's `push`, both ways, for the deeper moves Home owns: x 100% → 0 on EASE.ios over
 * 340 ms, with the screen it came from sliding to −30% under a 0.12 scrim; back is the mirror.
 * Kept as its own entry point so a component never reaches for routeMotion directly and cannot
 * pick a direction, a curve or a duration of its own.
 */
export function hmPush(enterEl: HTMLElement | null, leaveEl: HTMLElement | null, dir: 'fwd' | 'back'): number {
  return routeMotion(enterEl, leaveEl, 'push', { dir });
}

/** How long a route can still be moving, so the ghost copy of the old pane can be dropped. */
export function hmRouteBudget(from: string, to: string): number {
  return hmRoute(null, null, from, to) || HM_FADE.out + HM_FADE.in;
}

/**
 * The patterns as CSS, scoped to `.hm-root`. Nothing here is the app's old shell motion:
 * `.gx-press` (transform .3s var(--spring)) and the bottom bar's `--spring` inline tweens
 * are replaced on these surfaces by the rules below, and the pack's own reduced-motion twin
 * is written twice — once for the OS setting, once for the app's own Reduce Motion switch
 * (`html[data-reduce-motion="true"]`), because the plates are captured with both.
 */
export const HM_MOTION_CSS = `
/* --- tokens, verbatim from docs/motion/code/motion/motion.css, scoped to Home's root. --- */
/* The token block covers two roots: Home's own pane, and the bottom bar — which is a sibling of
   the app's screens, not a child, so it carries .hm-dock and reads the same numbers. */
.hm-root,
.hm-dock{
--dur-instant:80ms;--dur-quick:140ms;--dur-base:220ms;--dur-smooth:320ms;--dur-calm:480ms;--dur-hero:720ms;
--ease-standard:cubic-bezier(0.2, 0, 0, 1);--ease-enter:cubic-bezier(0.05, 0.7, 0.1, 1);--ease-exit:cubic-bezier(0.3, 0, 0.8, 0.15);--ease-ios:cubic-bezier(0.32, 0.72, 0, 1);
--spring-tap:linear(0, 0.0645, 0.1423, 0.2832, 0.3817, 0.5234, 0.6092, 0.7211, 0.7837, 0.8598, 0.8997, 0.9453, 0.9767, 0.9913, 1.0058, 1.0116, 1.0163, 1.0173, 1.017, 1.0159, 1.0137, 1.012, 1.0095, 1.0079, 1.0057, 1.004, 1.003, 1.0019, 1.0013, 1.0006, 1.0003, 1, 0.9999, 0.9997, 0.9997, 1);--spring-tap-ms:371ms;
--spring-snappy:linear(0, 0.0488, 0.1462, 0.2673, 0.3951, 0.4782, 0.594, 0.6956, 0.7811, 0.8505, 0.9048, 0.9458, 0.9755, 0.996, 1.0055, 1.0149, 1.0198, 1.0215, 1.0211, 1.0193, 1.0169, 1.0142, 1.0123, 1.0097, 1.0074, 1.0054, 1.0038, 1.0025, 1.0015, 1.0008, 1.0002, 1, 0.9998, 0.9996, 0.9995, 1);--spring-snappy-ms:421ms;
--spring-smooth:linear(0, 0.0284, 0.1102, 0.1887, 0.3012, 0.3849, 0.4897, 0.561, 0.6452, 0.7, 0.7624, 0.8018, 0.8356, 0.8728, 0.8956, 0.9203, 0.9353, 0.9513, 0.9608, 0.9709, 0.9768, 0.983, 0.9866, 0.9904, 0.9925, 0.9942, 0.9959, 0.9969, 0.9979, 0.9984, 0.9989, 0.9992, 0.9995, 0.9997, 0.9998, 1);--spring-smooth-ms:504ms;
/* recipe literals off 04-home.md, named so no screen can hand-write a duration:
   veil 360 (row 70's anonymous card), ring loop 6s and seen-freeze 280 (chapter rule),
   shimmer 1400 + 150 wait + 220/40 stagger (row 73's skeleton), ticker 220 (chapter rule),
   icon pop 320 and pill 421 (the tabs pattern). */
--hm-veil:360ms;--hm-ring-loop:6s;--hm-ring-seen:280ms;--hm-shimmer:1400ms;--hm-wait:150ms;
--hm-row:220ms;--hm-stagger:40ms;--hm-ticker:220ms;--hm-pop:320ms;--hm-pill:421ms;--hm-poll:480ms;--hm-dock:480ms;
}

/* --- the bottom bar, as the tabs pattern's second half draws it. Only while Home is mounted:
       this style tag lives in PulseView's tree, so the dock runs the pack's clocks on rows 69–73
       and whatever the next converted chapter installs everywhere else. The old inline
       540ms var(--spring) on the dock's size tween and duration-[540ms] on the pill are gone
       from the component, and these rules are the only thing that puts motion back. --- */
.hm-dock .gx-tabbar{transition:width var(--hm-dock) var(--spring-smooth),height var(--hm-dock) var(--spring-smooth),bottom var(--hm-dock) var(--spring-smooth);}
.hm-dock-thumb{transition:transform var(--hm-pill) var(--spring-snappy),width var(--hm-pill) var(--spring-snappy),opacity var(--dur-quick) var(--ease-standard);}
.hm-dock-tab{transition:transform var(--spring-tap-ms) var(--spring-tap),color var(--dur-quick) var(--ease-standard);}
.hm-dock-tab:active{transform:scale(0.97);}
.hm-dock .gx-dock-motion{transition:transform var(--hm-dock) var(--spring-smooth),opacity var(--dur-smooth) var(--ease-standard);}

/* --- press: surfaces scale 0.97 on SP.tap, chips and icons 0.92. This replaces the shell's
       .gx-press on every Home surface below; the pack's rule is that only these two press
       languages exist, so nothing here keeps a second curve. --- */
.hm-m-press{transition:transform var(--spring-tap-ms) var(--spring-tap),background-color var(--dur-quick) var(--ease-standard),opacity var(--dur-instant) var(--ease-standard);}
.hm-m-press:active{transform:scale(0.97);}
.hm-m-press:disabled{transition:opacity var(--dur-quick) var(--ease-standard);}
.hm-m-chip{transition:transform var(--spring-tap-ms) var(--spring-tap),background-color var(--dur-quick) var(--ease-standard),color var(--dur-quick) var(--ease-standard);}
.hm-m-chip:active{transform:scale(0.92);}
/* --- the shell's own rules, re-pointed at the pack INSIDE Home only. These four classes come
       from src/index.css (transform .3s var(--spring), .5s var(--spring), scale(.88)), which
       is shared CSS that this pass may not edit and cannot raise a ceiling for. Overriding them
       here is what keeps the promise "one motion system per screen": a control on rows 69–73 can
       only ever move on the pack's clocks, while the same class still behaves as before on the
       chapters that have not been converted. --- */
.hm-root .gx-press,
.hm-root .gx-press-sm,
.hm-root .gx-chip{transition:transform var(--spring-tap-ms) var(--spring-tap),background-color var(--dur-quick) var(--ease-standard),opacity var(--dur-instant) var(--ease-standard),color var(--dur-quick) var(--ease-standard);}
.hm-root .gx-press:active,
.hm-root .gx-press-sm:active{transform:scale(0.97);}
.hm-root .gx-post-action{transition:transform var(--spring-tap-ms) var(--spring-tap),color var(--dur-quick) var(--ease-standard);}
.hm-root .gx-post-action:active{transform:scale(0.92);}
.hm-root .gx-dock-motion{transition:transform var(--hm-dock) var(--spring-smooth),opacity var(--dur-smooth) var(--ease-standard);}

/* --- rows: tint only, never scale — the pack does not let list rows jitter the scroll. --- */
.hm-m-row{transition:background-color var(--dur-quick) var(--ease-standard);}
.hm-m-row:active{background-color:rgba(120,120,128,0.18);}

/* --- tabs (rows 69/71/72): ONE shared pill under the strip's labels, sliding on SP.snappy,
       with the label colour fading over 140 ms. The pill is positioned by the strip in JS;
       this rule is the only motion it has. --- */
.hm-m-pill{transition:transform var(--hm-pill) var(--spring-snappy),width var(--hm-pill) var(--spring-snappy),opacity var(--dur-quick) var(--ease-standard);}
.hm-m-tab{transition:color var(--dur-quick) var(--ease-standard);}

/* --- veil (row 70): the anonymous card blurs in over 360 ms with no bounce and no travel.
       blur() ends at 0, so the iteration count is 1 with fill none: fill both would hold a composited layer and
       leave residue in the plate. --- */
@keyframes hm-veil{0%{opacity:0;filter:blur(10px)}100%{opacity:1;filter:blur(0)}}
.hm-m-veil{animation:hm-veil var(--hm-veil) var(--ease-standard) 1 none;}
.hm-m-veil-ghost{animation:hm-veil var(--hm-veil) var(--ease-standard) 1 none reverse;}

/* --- skeleton (row 73): the shimmer loop the pack prints — 1.4 s linear — is already the
       app's shared .gx-skel in src/index.css (animation: shimmer 1.4s linear infinite), so no
       duplicate is injected here; row 73 keeps that rule. What the chapter adds is the content
       that replaces it: rows enter 0 → 1 with y 8 → 0 over 220 ms, 40 ms apart, capped at 8 by
       the caller. --- */
@keyframes hm-row-in{0%{opacity:0;transform:translateY(8px)}100%{opacity:1;transform:translateY(0)}}
.hm-m-row-in{animation:hm-row-in var(--hm-row) var(--ease-standard) 1 none;}
/* the stagger, written out for the eight rows the pattern caps it at — a ninth post and beyond
   enter instantly. Nothing is queued for rows the list never mounted. */
.hm-m-stagger>*:nth-child(1){animation:hm-row-in var(--hm-row) var(--ease-standard) 1 none;}
.hm-m-stagger>*:nth-child(2){animation:hm-row-in var(--hm-row) var(--ease-standard) 40ms 1 none;}
.hm-m-stagger>*:nth-child(3){animation:hm-row-in var(--hm-row) var(--ease-standard) 80ms 1 none;}
.hm-m-stagger>*:nth-child(4){animation:hm-row-in var(--hm-row) var(--ease-standard) 120ms 1 none;}
.hm-m-stagger>*:nth-child(5){animation:hm-row-in var(--hm-row) var(--ease-standard) 160ms 1 none;}
.hm-m-stagger>*:nth-child(6){animation:hm-row-in var(--hm-row) var(--ease-standard) 200ms 1 none;}
.hm-m-stagger>*:nth-child(7){animation:hm-row-in var(--hm-row) var(--ease-standard) 240ms 1 none;}
.hm-m-stagger>*:nth-child(8){animation:hm-row-in var(--hm-row) var(--ease-standard) 280ms 1 none;}

/* --- poll (the chapter rule "counts tick", pattern poll): bars grow from 0 to the real
       percentage on the smooth spring. The spring settles in 504 ms, past the Standard tier's
       480, so the tween runs the curve over --hm-poll — the same handling the flow's chapter
       gives its sheets. --- */
.hm-m-poll{transition:width var(--hm-poll) var(--spring-smooth);}

/* --- ring (chapter rule): unseen rings rotate their conic gradient 360 / 6s linear, seen rings
       are static grey, and the strip caps the loop at three rings at a time (MomentsStrip carries
       the count). What turns is the gradient's own start angle, registered with @property so it can
       be interpolated, not the ring box: rotating the box would spin the author's face, and the
       first attempt at this rule painted a copy of the gradient on a pseudo-element, which moved
       the ring's outer antialiasing by a device pixel and cost 670 pixels of an otherwise identical
       plate. At 0deg the background string is the same gradient on the same box as the static one
       it replaces, which is what makes this rule plate-neutral by construction. --- */
@property --hm-angle{syntax:'<angle>';inherits:false;initial-value:0deg}
@keyframes hm-ring-turn{to{--hm-angle:360deg}}
.hm-root .hm-m-ring-spin{background:conic-gradient(from var(--hm-angle), var(--gold), var(--tint-2), var(--gold));animation:hm-ring-turn var(--hm-ring-loop) linear infinite;}
.hm-m-ring-seen{transition:opacity var(--hm-ring-seen) var(--ease-standard),filter var(--hm-ring-seen) var(--ease-standard);}

/* --- ticker (chapter rule): only the digit that changed moves, 220 ms on SP.snappy, up when
       the number grows and down when it shrinks. --- */
@keyframes hm-tick-up{0%{transform:translateY(100%);opacity:0}100%{transform:translateY(0);opacity:1}}
@keyframes hm-tick-down{0%{transform:translateY(-100%);opacity:0}100%{transform:translateY(0);opacity:1}}
.hm-m-tick-up{animation:hm-tick-up var(--hm-ticker) var(--spring-snappy) 1 none;}
.hm-m-tick-down{animation:hm-tick-down var(--hm-ticker) var(--spring-snappy) 1 none;}

/* --- bottom bar (the tabs pattern's other half): the icon pops 1 → 1.22 → 1 over 320 ms and
       thickens its stroke; the pill that carries it rides SP.snappy. --- */
@keyframes hm-icon-pop{0%{transform:scale(1)}40%{transform:scale(1.22)}100%{transform:scale(1)}}
.hm-m-pop{animation:hm-icon-pop var(--hm-pop) var(--ease-standard) 1 none;}

/* --- reduced-motion twins, the pack's own: keep the fades, drop travel, scale, blur,
       parallax, particles and loops. Written twice — the OS setting and the app's switch —
       because the Book's plates are captured under the app switch. --- */
@media (prefers-reduced-motion: reduce){
  .hm-m-press:active,.hm-m-chip:active{transform:none;}
  .hm-dock-tab:active{transform:none;}
  .hm-dock-thumb{transition:opacity var(--dur-quick) var(--ease-standard);}
  .hm-m-pill{transition:opacity var(--dur-quick) var(--ease-standard);}
  .hm-m-veil,.hm-m-veil-ghost{animation:hm-fade-160 var(--dur-quick) var(--ease-standard) 1 none;}
  /* the pack's twin for the skeleton is "no shimmer (static grey)" — the same number the
       shared .gx-skel already respects through this media query. */
  .hm-m-skeleton{animation:none;background-image:none;}
  .hm-m-row-in{animation:hm-fade-140 var(--dur-quick) var(--ease-standard) 1 none;}
  .hm-m-stagger>*{animation:hm-fade-140 var(--dur-quick) var(--ease-standard) 1 none;}
  .hm-root .hm-m-ring-spin{animation:none;}
  .hm-m-tick-up,.hm-m-tick-down{animation:hm-fade-100 100ms var(--ease-standard) 1 none;}
  .hm-m-pop{animation:none;}
}
html[data-reduce-motion="true"] .hm-dock-tab:active{transform:none;}
html[data-reduce-motion="true"] .hm-dock-thumb{transition:opacity var(--dur-quick) var(--ease-standard);}
html[data-reduce-motion="true"] .hm-root .hm-m-press:active,
html[data-reduce-motion="true"] .hm-root .hm-m-chip:active{transform:none;}
html[data-reduce-motion="true"] .hm-root .hm-m-pill{transition:opacity var(--dur-quick) var(--ease-standard);}
html[data-reduce-motion="true"] .hm-root .hm-m-veil,
html[data-reduce-motion="true"] .hm-root .hm-m-veil-ghost{animation:hm-fade-160 var(--dur-quick) var(--ease-standard) 1 none;}
html[data-reduce-motion="true"] .hm-root .hm-m-skeleton{animation:none;background-image:none;}
html[data-reduce-motion="true"] .hm-root .hm-m-row-in{animation:hm-fade-140 var(--dur-quick) var(--ease-standard) 1 none;}
html[data-reduce-motion="true"] .hm-root .hm-m-stagger>*{animation:hm-fade-140 var(--dur-quick) var(--ease-standard) 1 none;}
html[data-reduce-motion="true"] .hm-root .hm-m-ring-spin{animation:none;}
html[data-reduce-motion="true"] .hm-root .hm-m-tick-up,
html[data-reduce-motion="true"] .hm-root .hm-m-tick-down{animation:hm-fade-100 100ms var(--ease-standard) 1 none;}
html[data-reduce-motion="true"] .hm-root .hm-m-pop{animation:none;}
@keyframes hm-fade-160{0%{opacity:0}100%{opacity:1}}
@keyframes hm-fade-140{0%{opacity:0}100%{opacity:1}}
@keyframes hm-fade-100{0%{opacity:0}100%{opacity:1}}
`;

/**
 * NOT WIRED IN THIS PASS, with the reason — the same honesty rule the flow's chapter keeps:
 *
 * 1. `pull` (row 74 `home-refresh`) — the Tether draws itself on drag, tracked 1:1 with the
 *    finger. The gesture belongs to the feed's pull-to-refresh row, which is design 74 and
 *    outside this pass. Home keeps its existing pull behaviour untouched.
 * 2. `viewer-morph` (row 69's ring tap → moments-viewer) — the shared-element morph is
 *    specified for the viewer, whose own row (83–88) is outside this pass. Morphing a ring
 *    into a viewer that has not been rebuilt would animate half a transition.
 * 3. `reactions` and `sheet` (row 70's tray and menu) — rows 76 and 78. The anonymous card's
 *    emoji pills already exist; their tray is those rows' motion, not this row's.
 * 4. `spark-like` (row 75) and `ticker` on a like — the burst is row 75. `.hm-m-tick-*` is
 *    provided here because the chapter rule ("counts tick") is Home-wide, and the feed's own
 *    count is the only number on rows 69–73 that changes in place.
 */
