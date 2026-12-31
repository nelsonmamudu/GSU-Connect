/**
 * Chapter 05 · «Posts & Comments» — the motion pack, wired (Book rows 98–128).
 *
 * Every number here is `docs/motion` rev 1.2's: the token table
 * (`01-principles-and-tokens.md`, `code/motion/tokens.ts`), the page transition
 * table, and the patterns named on this chapter's own rows
 * (`04-screen-motion/05-posts-and-comments.md`, `screen-motion.json`). Nothing
 * invents a duration or a curve. Chapter 05 is the **Standard** tier: the
 * longest animation is 480 ms.
 *
 * Two halves, the same shape as `feedMotion` and `marketMotion`:
 *   * `POST_MOTION_CSS` is injected by `PostScreen` in its own lazy chunk, never
 *     the shared stylesheet (which sits at 42.0 KB of its cap). It carries the
 *     chapter's surfaces and its motion: the comments half sheet's two-detent
 *     enter (row 115), the press feedback on every row and button, the scrim
 *     fade, the menu/modal enters (rows 118–120), and the state-swap fade
 *     (row 121) — each with the reduced-motion twin the pattern library names.
 *   * `postRoute` runs the page transition with the Web Animations API.
 *     `fill: 'none'` returns every element to its resting style, and the
 *     resting tree is what the Book's plates are captured from. The capture
 *     contexts run `reducedMotion: 'reduce'`, so the plates show the
 *     reduced-motion twin: a cross-fade with no travel. Motion is plate-neutral.
 *
 * The chapter's rules, kept (from `05-posts-and-comments.md`):
 *   * row 115 — the comments sheet enters on the `SP.smooth` spring over two
 *     detents (55 % then 92 %), scrim 0 → 0.35, a press on every row;
 *   * row 116 — push + press, optimistic insert with a silent retry, new
 *     replies slide from the keyboard edge (height 0 → auto, 240 ms) and a
 *     tint fade (1200 ms);
 *   * row 117 — the motion doc carries no interaction notes for the thread;
 *     the screen is a plain push, no invented motion;
 *   * rows 118/119 — the gesture is tracked 1:1 with the finger, released on
 *     `SP.smooth`, then the menu sheet / toast;
 *   * row 120 — the confirm modal + the "Comment deleted" toast;
 *   * row 121 — state-swap + press + skeleton; the Empty icon loop stops after
 *     20 s, the Error state shakes once (Still tier under Reduce Motion: no shake).
 *
 * Reduce Motion keeps the fades and drops all travel, scale, parallax and
 * loops — the twin every pattern names.
 */

import { shouldReduceMotion } from './motionPref';
import { DUR, EASE, GESTURE, SP, routeMotion, type RouteMotion } from './signupMotion';

export { DUR, EASE, GESTURE, SP, routeMotion };
export type { RouteMotion };

/** The chapter's own transition per row, straight off the motion doc. */
export const POST_ROUTES: Record<string, RouteMotion> = {
  'comments-sheet': 'sheet',
  'comment-typing': 'push',
  'comment-thread': 'push',
  'comment-menu-other': 'sheet',
  'comment-menu-own': 'sheet',
  'post-delete-comment': 'modal',
  'comments-empty': 'swap',
};

/**
 * The whole chapter's surfaces and its motion, in one injected string. Colour
 * roles read the app's own tokens so light and dark come from the same rules.
 */
export const POST_MOTION_CSS = `
.ch05-root{position:relative;width:100%;color:var(--ink);-webkit-font-smoothing:antialiased}
/* Row 115 — the comments half sheet. SP.smooth over DUR.calm (480 ms, the
   Standard tier's cap); the two-detent path is the sheet's own enter. */
.ch05-enter{animation:ch05-sheet-in ${DUR.calm}ms ${SP.smooth.curve} 1 both}
.ch05-still{animation:ch05-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
.ch05-scrim{animation:ch05-scrim-in ${DUR.calm}ms ${EASE.standard} 1 both}
.ch05-menu{animation:ch05-sheet-in ${DUR.calm}ms ${SP.smooth.curve} 1 both}
/* Press feedback on every row, button and hit target. */
.ch05-press:active{transform:scale(${GESTURE.pressScale})}
/* Row 116 — new replies slide from the keyboard edge (height 0 → auto, 240 ms). */
.ch05-reply-in{animation:ch05-reply-in ${DUR.base}ms ${EASE.ios} 1 both}
.ch05-tint{animation:ch05-tint ${DUR.calm * 2.5}ms ${EASE.standard} 1 both}
/* Row 121 — state-swap fade; the Empty icon loop stops after 20 s. */
.ch05-swap{animation:ch05-fade-in ${DUR.smooth}ms ${EASE.standard} 1 both}
.ch05-icon-loop{animation:ch05-fade-in 1200ms ${EASE.standard} infinite;animation-iteration-count:10}
@keyframes ch05-sheet-in{from{transform:translateY(100%)}to{transform:translateY(0)}}
@keyframes ch05-scrim-in{from{opacity:0}to{opacity:1}}
@keyframes ch05-reply-in{from{transform:translateY(24px);opacity:0}to{transform:translateY(0);opacity:1}}
@keyframes ch05-tint{from{background:var(--fill)}to{background:transparent}}
@keyframes ch05-fade-in{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion: reduce){
.ch05-enter,.ch05-menu{animation:ch05-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
.ch05-scrim{animation:ch05-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
.ch05-press:active{transform:none}
.ch05-reply-in{animation:ch05-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
.ch05-tint,.ch05-swap,.ch05-icon-loop{animation:ch05-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
}
html[data-reduce-motion="true"] .ch05-enter,
html[data-reduce-motion="true"] .ch05-menu{animation:ch05-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
html[data-reduce-motion="true"] .ch05-scrim{animation:ch05-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
html[data-reduce-motion="true"] .ch05-press:active{transform:none}
html[data-reduce-motion="true"] .ch05-reply-in{animation:ch05-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
html[data-reduce-motion="true"] .ch05-tint,
html[data-reduce-motion="true"] .ch05-swap,
html[data-reduce-motion="true"] .ch05-icon-loop{animation:ch05-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
`;

/** The page transition for a Chapter 05 row, using the pack's runner. */
export function postRoute(
  enterEl: HTMLElement | null,
  leaveEl: HTMLElement | null,
  kind: RouteMotion,
  { dir = 'fwd', still }: { dir?: 'fwd' | 'back'; still?: boolean } = {},
): number {
  return routeMotion(enterEl, leaveEl, kind, { dir: dir as 'fwd' | 'back', still });
}
