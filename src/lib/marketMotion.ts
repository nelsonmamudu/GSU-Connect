/**
 * Chapter 14 · «Marketplace, Ride Share & Events» — the motion pack, wired (Book rows 396–449). Standard tier, max 480 ms.
 *
 * Every number here is `docs/motion` rev 1.2's: the token table (`01-principles-and-tokens.md`,
 * `code/motion/tokens.ts`), the page transition table, and the patterns named on this chapter's
 * own rows (`04-screen-motion/20-lecturer-and-office-tools.md`, `screen-motion.json`). Nothing
 * invents a duration or a curve. Where the chapter's Quiet tier (longest animation 320 ms) and
 * the transition table's 340 ms push disagree, the tier wins: the push runs EASE.ios over
 * `DUR.smooth` (320 ms) rather than `DUR.smooth + 20`. The two safety rows (661
 * emergency-compose, 662 mod-report-open) are **Still**: opacity only, 180 ms, no travel, no
 * scale, no bounce.
 *
 * Two halves, the same shape as `homeMotion` and `feedMotion`:
 *   * `MK14_MOTION_CSS` is injected by `StaffView` in its own lazy chunk, never the shared
 *     stylesheet (which sits at 41.7 KB of its 42.0 KB cap). It carries the whole chapter's
 *     surfaces AND its motion: the stylesheet budget cannot pay for a chapter's worth of rules,
 *     so the layout rules live beside the motion rules under `.m14-root`, and chapter 16 adds
 *     zero bytes to the CSS budget.
 *   * `mk14Route` runs the page transition with the Web Animations API. `fill: 'none'` returns
 *     every element to its resting style, and the resting tree is what the Book's plates are
 *     captured from. The capture contexts run `reducedMotion: 'reduce'`, so the plates show the
 *     reduced-motion twin: a cross-fade with no travel.
 *
 * The chapter's patterns, from the 12 screen rows:
 *   press (every button, chip, toggle), rows tint but never scale, the live poll's bars fill and
 *   the numbers tick (rows 651, 659, 667; capped at 320 ms, once, `charts draw once`), the
 *   announcement read count ticks up (row 666), the file-verify Stamp's check draws in 280 ms
 *   (row 653), the modal confirm (rows 648, 655 — Stop code, Delete), and the sheet for the
 *   audience picker / load-and-found pieces (rows 656, 658).
 *
 * Not wired, because the app has no element to run it on — recorded rather than invented:
 *   * `shutter` (row 658's Add a found item) — the app's camera capture belongs to the Create
 *     rows; this pass toasts "Opening camera…" and opens the add-item sheet;
 *   * the interactive edge-swipe half of `push-back` — the browser has no system back gesture
 *     bound in this screen; Android hardware back steps the chapter's own stack instead.
 */

import { shouldReduceMotion } from './motionPref';
import { DUR, EASE, GESTURE, routeMotion, type RouteMotion } from './signupMotion';

export { DUR, EASE, GESTURE, routeMotion };
export type { RouteMotion };

import {
  MARKET14_SCREEN_IDS,
  MARKET14_TAB_SCREENS,
  MARKET14_STATIC_SCREENS,
  MARKET14_PARENT,
  isMarket14ScreenId,
  readMarket14Door,
  type Market14ScreenId,
} from './marketDoor';

export {
  MARKET14_SCREEN_IDS,
  MARKET14_TAB_SCREENS,
  MARKET14_STATIC_SCREENS,
  MARKET14_PARENT,
  isMarket14ScreenId,
  readMarket14Door,
};
export type { Market14ScreenId };

/** The chapter's own numbers, named so no rule below carries a loose literal. */
export const MK14_TIMING = {
  /** Quiet tier's longest animation (`01-principles-and-tokens.md`). */
  longest: DUR.smooth,
  /** Still tier: opacity only. */
  still: 180,
  /** The push, capped to the Quiet tier (the table prints 340). */
  push: DUR.smooth,
  /** Sheet / modal follows the pack, capped at the tier. */
  sheet: DUR.smooth,
  modal: DUR.smooth,
  /** Poll bars / survey bars draw once. */
  bar: DUR.smooth,
  /** Ticker / coum14-up. */
  ticker: DUR.smooth,
  /** Stamp's check draws 280 ms (row 653). */
  stamp: 280,
  /** Tap spring (SP.tap), used only for a press, never for travel. */
  tapPress: DUR.instant,
} as const;

/**
 * Run the chapter's page transition.
 *   * push — x 100% → 0 on EASE.ios over 320 ms (Quiet tier cap; the table prints 340).
 *   * still — opacity 0 → 1 over 180 ms, nothing else (safety rows 661, 662 and every
 *     transition into or out of them).
 * Reduced twin: cross-fade 160 ms, no travel. Returns the ms the move can still be running.
 */
export function mk14Route(
  el: HTMLElement | null,
  kind: 'push' | 'still' | 'pop' = 'push',
): number {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !el?.animate) return 0;
  const reduce = shouldReduceMotion();
  const still = kind === 'still';
  if (reduce || still) {
    const ms = still ? MK14_TIMING.still : 160;
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: EASE.standard, fill: 'none' });
    return ms;
  }
  const from = kind === 'pop' ? '-30%' : '100%';
  el.animate(
    [{ transform: `translateX(${from})` }, { transform: 'translateX(0%)' }],
    { duration: MK14_TIMING.push, easing: EASE.ios, fill: 'none' },
  );
  return MK14_TIMING.push;
}

/**
 * The whole chapter's surfaces and its motion, in one injected string.
 * Colour roles read the app's own tokens so light and dark come from the same rules.
 */
export const MK14_MOTION_CSS = `
.m14-root{
--m14-bg:var(--bg);--m14-card:var(--surface);--m14-fill:var(--fill);--m14-fill2:var(--fill-2);
--m14-ink:var(--ink);--m14-l2:var(--ink-2);--m14-l3:var(--ink-3);--m14-sep:var(--line);
--m14-acc:var(--brand);--m14-acc-soft:var(--tim14-bg);--m14-acc-fill:var(--brand-fill);--m14-on-acc:var(--on-brand);
--m14-red:var(--coral);--m14-blue:var(--sky);--m14-orange:#ff9500;--m14-green:#34c759;--m14-gold:var(--gold);
--m14-indigo:#5856d6;--m14-purple:#af52de;--m14-pink:#ff2d55;--m14-teal:#19a7b8;
--m14-ios:cubic-bezier(0.32, 0.72, 0, 1);--m14-standard:cubic-bezier(0.2, 0, 0, 1);
--m14-exit:cubic-bezier(0.3, 0, 0.8, 0.15);
position:relative;width:100%;min-height:100dvh;background:var(--m14-bg);color:var(--m14-ink);
fom14-family:var(--fom14-sans);letter-spacing:-0.012em;-webkit-fom14-smoothing:antialiased;overflow-x:hidden;
}
html.dark .m14-root{--m14-orange:#ff9f0a;--m14-green:#30d158;--m14-red:#ff453a;--m14-blue:#0a84ff;--m14-teal:#19a7b8}
.m14-root *{box-sizing:border-box}
.m14-page{display:flex;flex-direction:column;width:100%;max-width:720px;margin:0 auto;min-height:100dvh;
padding-top:env(safe-area-inset-top,0px);}
.m14-pane{display:flex;flex-direction:column;flex:1 1 auto;min-height:100dvh}
.m14-nav{position:relative;display:flex;height:48px;flex:0 0 48px;align-items:center;justify-content:space-between;padding:0 16px}
.m14-nav-l{position:relative;z-index:2;display:flex;min-width:70px;align-items:center;justify-content:flex-start}
.m14-nav-r{position:relative;z-index:2;display:flex;min-width:70px;align-items:center;justify-content:flex-end;gap:12px}
.m14-nav-c{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;text-align:center;pointer-events:none}
.m14-nav-t{fom14-size:17px;fom14-weight:600;line-height:1.15;color:var(--m14-ink)}
.m14-nav-s{fom14-size:12px;line-height:1.2;color:var(--m14-l2)}
.m14-back{display:flex;align-items:center;justify-content:flex-start;min-height:44px;min-width:44px;margin-left:-11px;
border:0;background:none;padding:0 4px;color:var(--m14-acc);font:inherit;fom14-size:17px;cursor:pointer}
.m14-back svg{margin-left:-6px}
.m14-text-btn{display:inline-flex;align-items:center;min-height:44px;border:0;background:none;padding:0 2px;
color:var(--m14-acc);font:inherit;fom14-size:17px;cursor:pointer}
.m14-large{display:flex;align-items:flex-end;justify-content:space-between;padding:4px 20px 8px}
.m14-large-t{fom14-size:34px;fom14-weight:700;line-height:1.1;letter-spacing:-0.03em;color:var(--m14-ink)}
.m14-large-s{margin-top:2px;fom14-size:15px;color:var(--m14-l2)}
.m14-head{margin-top:8px;padding:0 24px}
.m14-head-t{fom14-size:32px;fom14-weight:700;line-height:1.1;letter-spacing:-0.03em}
.m14-head-s{margin-top:8px;fom14-size:16px;line-height:1.3;color:var(--m14-l2)}
.m14-cap{padding:20px 24px 6px;fom14-size:13px;fom14-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:var(--m14-l2)}
.m14-group{margin-top:24px;padding:0 16px}
.m14-group-h{padding:0 16px 6px;fom14-size:13px;line-height:1.2;color:var(--m14-l2);text-transform:uppercase;letter-spacing:0.04em}
.m14-search{display:flex;height:44px;align-items:center;gap:8px;margin:4px 16px 0;border-radius:14px;background:var(--m14-fill);padding:0 12px;color:var(--m14-l2)}
.m14-search svg{flex:0 0 auto}
.m14-search input{flex:1 1 auto;min-width:0;border:0;background:transparent;color:var(--m14-ink);font:inherit;fom14-size:15px;outline:0}
.m14-checkdot{display:inline-flex;height:24px;width:24px;flex:0 0 24px;align-items:center;justify-content:center;border-radius:999px;border:2px solid var(--m14-l3);color:#fff}
.m14-checkdot.on{border-color:var(--m14-green);background:var(--m14-green)}
.m14-radio{display:inline-flex;height:26px;width:26px;flex:0 0 26px;align-items:center;justify-content:center;border-radius:999px;border:2px solid var(--m14-l3);color:#fff}
.m14-radio.on{border-color:var(--m14-green);background:var(--m14-green)}
.m14-progress{display:flex;width:100%;overflow:hidden;border-radius:999px;background:var(--m14-fill)}
.m14-progress-i{display:block;height:100%;border-radius:999px;background:var(--m14-green)}
.m14-progress-i.red{background:var(--m14-red)}.m14-progress-i.blue{background:var(--m14-blue)}.m14-progress-i.orange{background:var(--m14-orange)}
.m14-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:0 16px}
.m14-tile{display:flex;flex-direction:column;align-items:flex-start;gap:8px;border:0;border-radius:20px;background:var(--m14-fill);padding:12px;text-align:left;font:inherit;color:inherit;cursor:pointer;position:relative}
.m14-tile-ico{display:flex;height:36px;width:36px;align-items:center;justify-content:center;border-radius:11px;color:#fff}
.m14-tile-ico svg{width:20px;height:20px}
.m14-tile-t{fom14-size:14px;fom14-weight:600;line-height:1.15}
.m14-tile-b{position:absolute;top:10px;right:8px}
.m14-stats4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:0 16px}
.m14-stats4 .m14-stat{padding:10px 8px;border-radius:16px}
.m14-stats4 .m14-stat-v{fom14-size:20px}
.m14-stats4 .m14-stat-l{fom14-size:11px}
.m14-listcard{margin:12px 16px 0;border-radius:20px;background:var(--m14-card);overflow:hidden;box-shadow:0 0 0 1px var(--m14-sep)}
.m14-listcard .m14-row{border-radius:0}
.m14-table{margin:8px 16px 0;border-radius:22px;background:var(--m14-card);overflow:hidden;box-shadow:0 0 0 1px var(--m14-sep)}
.m14-th,.m14-tr{display:grid;align-items:center;padding:0 14px;text-align:center}
.m14-th{height:38px;background:var(--m14-fill);fom14-size:12px;fom14-weight:600;color:var(--m14-l2)}
.m14-tr{min-height:48px;border-top:1px solid var(--m14-sep);fom14-size:14px}
.m14-th:first-child,.m14-tr>:first-child{text-align:left}
.m14-tick{color:var(--m14-green);fom14-weight:700}
.m14-dash{color:var(--m14-l3)}
.m14-row2{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;border:0;border-top:1px solid var(--m14-sep);background:var(--m14-card);padding:8px 16px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.m14-row2:first-child{border-top:0}
.m14-row2-b{flex:1 1 auto;min-width:0}
.m14-row2-t{display:block;fom14-size:15px;fom14-weight:600;line-height:1.25}
.m14-row2-s{display:block;margin-top:1px;fom14-size:12.5px;line-height:1.25;color:var(--m14-l2)}
.m14-sheetlist{border-radius:18px;background:var(--m14-card);overflow:hidden}
.m14-flagrow{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;border:0;border-top:1px solid var(--m14-sep);background:var(--m14-card);padding:6px 16px;text-align:left;font:inherit;color:inherit}
.m14-flagrow:first-child{border-top:0}
.m14-flag-t{flex:1 1 auto;min-width:0;fom14-size:15px;fom14-weight:500}
.m14-flag-s{display:block;margin-top:1px;fom14-size:11.5px;color:var(--m14-l2)}
.m14-kv{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:46px;padding:0 16px;border-top:1px solid var(--m14-sep);fom14-size:15px}
.m14-kv:first-child{border-top:0}
.m14-kv-l{color:var(--m14-l2)}
.m14-kv-v{fom14-weight:500;text-align:right}
.m14-kvbox{margin:10px 16px 0;border-radius:20px;background:var(--m14-card);overflow:hidden;box-shadow:0 0 0 1px var(--m14-sep)}
.m14-tag{display:inline-flex;border-radius:999px;padding:2px 8px;fom14-size:10.5px;fom14-weight:700;letter-spacing:0.03em;text-transform:uppercase}
.m14-tag.red{background:rgba(255,59,48,.14);color:var(--m14-red)}
.m14-tag.orange{background:rgba(255,149,0,.18);color:#c77700}
.m14-tag.green{background:rgba(52,199,89,.16);color:#1e8f45}
.m14-tag.blue{background:rgba(10,132,255,.15);color:var(--m14-blue)}
.m14-tag.gray{background:var(--m14-fill);color:var(--m14-l2)}
html.dark .m14-tag.orange{color:#ffb340}
html.dark .m14-tag.green{color:#4cd97c}
.m14-sec-h{padding:18px 20px 8px;fom14-size:12px;fom14-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:var(--m14-l2)}
.m14-subhead{padding:14px 20px 4px;fom14-size:13px;color:var(--m14-l2)}
.m14-muted{color:var(--m14-l2);fom14-size:13px;line-height:1.35}
.m14-big{fom14-size:26px;fom14-weight:700;letter-spacing:-0.02em}
.m14-center{text-align:center}
.m14-pad{padding:0 16px}
.m14-scroll{padding-bottom:96px}
.m14-scrim-static{position:fixed;inset:0;z-index:59;background:rgba(0,0,0,0.4)}
.m14-code{width:44px;height:52px;border:0;border-radius:14px;background:var(--m14-fill);color:var(--m14-ink);font:inherit;fom14-size:22px;fom14-weight:700;text-align:center;outline:0}
.m14-code.on{background:var(--m14-card);box-shadow:0 0 0 2px var(--m14-green)}
.m14-dot{width:8px;height:8px;flex:0 0 8px;border-radius:999px;background:var(--m14-green)}
.m14-rows{margin-left:16px;margin-right:16px;border-radius:22px;background:var(--m14-card);overflow:hidden}
.m14-group .m14-rows{margin-left:0;margin-right:0}
.m14-row{display:flex;width:100%;min-height:52px;align-items:center;gap:12px;border:0;border-top:1px solid var(--m14-sep);
background:transparent;padding:8px 16px;text-align:left;font:inherit;color:inherit;cursor:pointer;
transition:background-color ${DUR.quick}ms ${EASE.standard}}
.m14-row:first-child{border-top:0}
.m14-row.m14-static{cursor:default}
.m14-row-main{display:flex;flex:1 1 auto;min-width:0;min-height:44px;align-items:center;gap:12px;padding:0;border:0;
background:none;font:inherit;color:inherit;text-align:left;cursor:pointer}
span.m14-row-main{cursor:inherit}
.m14-ico{display:flex;height:30px;width:30px;flex:0 0 30px;align-items:center;justify-content:center;border-radius:8px;color:#fff}
.m14-ico svg{width:18px;height:18px}
.m14-av{display:inline-flex;flex:0 0 auto;align-items:center;justify-content:center;border-radius:999px;color:#fff;
fom14-weight:700;letter-spacing:0}
.m14-row-b{min-width:0;flex:1 1 auto}
.m14-row-t{fom14-size:17px;line-height:1.25;color:var(--m14-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.m14-row-t.danger{color:var(--m14-red)}
.m14-row-s{fom14-size:13px;line-height:1.25;color:var(--m14-l2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.m14-row-r{display:flex;align-items:center;gap:8px;fom14-size:17px;color:var(--m14-l2);white-space:nowrap}
.m14-chev{flex:0 0 auto;margin-right:-4px;color:var(--m14-l3);width:18px;height:18px}
.m14-card{margin:4px 16px 0;border-radius:22px;background:var(--m14-card);padding:16px;box-shadow:0 0 0 1px var(--m14-line-ring,var(--m14-sep))}
.m14-card-title{margin-top:6px;fom14-size:21px;fom14-weight:700;line-height:1.15;letter-spacing:-0.02em}
.m14-emg-msg{display:block;width:100%;margin:6px 0 0;border:0;outline:0;background:transparent;color:inherit;padding:0;font:inherit;fom14-size:21px;fom14-weight:700;line-height:1.15;letter-spacing:-0.02em;resize:none;overflow:hidden}
.m14-card-sub{margin-top:2px;fom14-size:14px;line-height:1.3;color:var(--m14-l2)}
.m14-quote{margin:12px 16px 0;border-radius:18px;background:var(--m14-fill);padding:14px;fom14-size:15px;line-height:1.3}
.m14-quote-w{margin-bottom:4px;fom14-size:12px;fom14-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--m14-l2)}
.m14-note{margin:12px 16px 0;border-radius:16px;padding:12px 14px;fom14-size:13.5px;line-height:1.3}
.m14-note.gold{background:rgba(245,163,0,0.12);color:var(--gold-ink)}
.m14-note.indigo{background:rgba(88,86,214,0.12);color:var(--m14-indigo)}
html.dark .m14-note.indigo{color:#a5a3ff}
.m14-note.fill{background:var(--m14-fill);color:var(--m14-l2)}
.m14-badge{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:2px 8px;fom14-size:11px;fom14-weight:700;
line-height:1.4;text-transform:uppercase;letter-spacing:0.03em;width:fit-content}
.m14-badge.acc{background:var(--m14-acc-soft);color:var(--m14-acc)}
.m14-badge.gold{background:rgba(245,163,0,0.2);color:var(--gold-ink)}
.m14-badge.red{background:rgba(255,59,48,0.15);color:var(--m14-red)}
.m14-badge.indigo{background:rgba(88,86,214,0.15);color:var(--m14-indigo)}
.m14-badge.gray{background:var(--m14-fill);color:var(--m14-l2)}
.m14-badge.blue{background:rgba(10,132,255,0.15);color:var(--m14-blue)}
.m14-badge.pink{background:rgba(255,45,85,0.15);color:var(--m14-pink)}
.m14-foot{display:flex;flex-direction:column;gap:10px;margin-top:auto;padding:24px 20px calc(34px + env(safe-area-inset-bottom,0px))}
.m14-page.m14-tab .m14-foot{padding-bottom:calc(112px + env(safe-area-inset-bottom,0px))}
.m14-btn{position:relative;display:flex;width:100%;align-items:center;justify-content:center;gap:8px;border:0;
border-radius:999px;height:52px;padding:0 24px;font:inherit;fom14-size:17px;fom14-weight:600;cursor:pointer;
transition:transform ${MK14_TIMING.tapPress}ms ${EASE.standard},opacity ${DUR.quick}ms ${EASE.standard}}
.m14-btn:disabled{opacity:0.45;cursor:default}
.m14-btn svg{width:20px;height:20px;flex:0 0 auto}
.m14-btn.fill{background:var(--m14-acc-fill);color:var(--m14-on-acc)}
.m14-btn.tint{background:var(--m14-acc-soft);color:var(--m14-acc)}
.m14-btn.gray{background:var(--m14-fill);color:var(--m14-ink)}
.m14-btn.plain{background:transparent;color:var(--m14-acc)}
.m14-btn.danger{background:var(--m14-fill);color:var(--m14-red)}
.m14-btn.dangerFill{background:var(--m14-red);color:#fff}
.m14-btn.md{height:44px;fom14-size:16px;padding:0 20px}
.m14-btn.sm{width:fit-content;flex:0 0 auto;height:32px;fom14-size:14px;padding:0 16px}
.m14-btn.sm::after{content:"";position:absolute;inset:-6px}
.m14-btn.sm svg{width:15px;height:15px}
.m14-toggle{position:relative;display:inline-flex;flex:0 0 auto;width:51px;height:31px;border:0;border-radius:999px;
padding:0;background:var(--m14-fill2);cursor:pointer;transition:background-color ${DUR.quick}ms ${EASE.standard}}
.m14-toggle.on{background:var(--m14-green)}
.m14-toggle:disabled{opacity:0.5}
.m14-toggle::after{content:"";position:absolute;inset:-7px -4px}
.m14-toggle-k{position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:999px;background:#fff;
box-shadow:0 1px 3px rgba(0,0,0,0.25);transition:transform ${DUR.quick}ms ${EASE.standard}}
.m14-toggle.on .m14-toggle-k{transform:translateX(20px)}
.m14-chip{display:inline-flex;height:34px;align-items:center;gap:6px;border:0;border-radius:999px;padding:0 14px;
background:var(--m14-fill);color:var(--m14-ink);font:inherit;fom14-size:14px;fom14-weight:600;cursor:pointer}
.m14-chip.on{background:var(--m14-ink);color:var(--m14-bg)}
.m14-seg{display:flex;height:34px;border-radius:999px;background:var(--m14-fill);padding:3px}
.m14-seg-i{display:flex;flex:1 1 0;align-items:center;justify-content:center;border:0;border-radius:999px;
background:transparent;color:var(--m14-l2);font:inherit;fom14-size:13px;fom14-weight:600;cursor:pointer}
.m14-seg-i.on{background:var(--m14-card);color:var(--m14-ink);box-shadow:0 1px 2px rgba(0,0,0,0.12)}
.m14-field-label{margin-bottom:6px;padding:0 4px;fom14-size:13px;fom14-weight:600;color:var(--m14-l2)}
.m14-field{display:flex;height:54px;align-items:center;gap:12px;border-radius:16px;background:var(--m14-fill);padding:0 16px;
fom14-size:17px;color:var(--m14-ink)}
.m14-field.focus{background:var(--m14-card);box-shadow:0 0 0 2px var(--m14-acc)}
.m14-field svg{width:20px;height:20px;flex:0 0 auto;color:var(--m14-l2)}
.m14-field-v{min-width:0;flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.m14-caret{display:inline-block;margin-left:1px;height:20px;width:2px;transform:translateY(4px);background:var(--m14-acc)}
.m14-area{min-height:110px;border-radius:16px;background:var(--m14-card);padding:14px;fom14-size:16px;line-height:1.3;
box-shadow:0 0 0 2px var(--m14-acc);width:100%;border:0;resize:none;fom14-family:inherit;color:var(--m14-ink)}
.m14-progress{position:relative;height:6px;border-radius:999px;background:var(--m14-fill);overflow:hidden}
.m14-progress > i,.m14-progress .m14-bar-fill{display:block;height:100%;border-radius:999px;background:var(--m14-acc);transform-origin:left center}
.m14-hero{display:flex;align-items:center;gap:12px;margin:0 16px;border-radius:24px;padding:16px;
background:var(--brand-glow);color:#fff;border:0;font:inherit;text-align:left;width:calc(100% - 32px);cursor:pointer}
.m14-hero-ico{display:flex;height:48px;width:48px;flex:0 0 48px;align-items:center;justify-content:center;border-radius:16px;background:rgba(255,255,255,0.2)}
.m14-hero-ico svg{width:26px;height:26px}
.m14-hero-t{fom14-size:18px;fom14-weight:700;line-height:1.2}
.m14-hero-s{fom14-size:13px;line-height:1.25;color:rgba(255,255,255,0.8)}
.m14-rolecard{display:flex;width:100%;align-items:center;gap:12px;border:0;border-radius:22px;background:var(--m14-fill);
padding:14px;text-align:left;font:inherit;color:inherit;cursor:pointer;
transition:transform ${MK14_TIMING.tapPress}ms ${EASE.standard}}
.m14-role-ico{display:flex;height:48px;width:48px;flex:0 0 48px;align-items:center;justify-content:center;border-radius:15px;color:#fff}
.m14-role-ico svg{width:24px;height:24px}
.m14-role-t{fom14-size:17px;fom14-weight:600;line-height:1.25}
.m14-role-s{fom14-size:13px;line-height:1.25;color:var(--m14-l2)}
.m14-rolecard-off{opacity:0.55;cursor:default}
.m14-rolecard-off:active{background:var(--m14-fill);transform:none}
.m14-role-off{margin-top:4px;fom14-size:13px;fom14-weight:600;line-height:1.25;color:var(--m14-l2)}
.m14-stats{display:flex;gap:10px;padding:0 16px}
.m14-stat{flex:1 1 0;border-radius:20px;background:var(--m14-fill);padding:14px}
.m14-stat-v{fom14-size:24px;fom14-weight:700;letter-spacing:-0.03em;line-height:1.15}
.m14-stat-l{fom14-size:12px;color:var(--m14-l2)}
.m14-steps{margin:12px 16px 0;border-radius:22px;background:var(--m14-card);padding:16px;display:flex;flex-direction:column;gap:12px}
.m14-step{display:flex;align-items:center;gap:12px}
.m14-step-d{display:flex;height:24px;width:24px;flex:0 0 24px;align-items:center;justify-content:center;border-radius:999px;
box-shadow:inset 0 0 0 2px var(--m14-l3);color:#fff}
.m14-step-d.on{background:var(--m14-acc-fill);box-shadow:none;color:var(--m14-on-acc)}
.m14-step-t{fom14-size:15px;fom14-weight:600}
.m14-step-s{fom14-size:12.5px;color:var(--m14-l2)}
.m14-bar{position:relative;display:flex;height:42px;align-items:center;overflow:hidden;border-radius:14px;background:var(--m14-fill);
padding:0 14px;fom14-size:15px;fom14-weight:600}
.m14-bar-fill{position:absolute;top:0;bottom:0;left:0;background:var(--m14-acc-soft);transform-origin:left center}
.m14-bar-t{position:relative;flex:1 1 auto}
.m14-bar-v{position:relative}
.m14-pollbar{position:relative;height:56px;overflow:hidden;border-radius:18px;background:var(--m14-fill)}
.m14-pollbar-fill{position:absolute;top:0;bottom:0;left:0;opacity:0.3;transform-origin:left center}
.m14-pollbar-t{position:relative;display:flex;height:100%;align-items:center;justify-content:space-between;padding:0 16px;
fom14-size:17px;fom14-weight:600}
.m14-poll-q{padding:8px 20px 0;fom14-size:24px;fom14-weight:700;line-height:1.18;letter-spacing:-0.02em}
.m14-poll-body{margin-top:20px;padding:0 16px;display:flex;flex-direction:column;gap:12px}
.m14-poll-foot{margin-top:12px;text-align:center;fom14-size:13px;color:var(--m14-l2)}
.m14-fact-note{margin:12px 16px 0;border-radius:16px;padding:12px 14px;fom14-size:13.5px;line-height:1.3}
.m14-file-preview{margin-top:12px;height:180px;border-radius:14px;background:var(--m14-fill);position:relative;overflow:hidden}
.m14-readcard{margin:4px 16px 0;border-radius:24px;background:var(--m14-fill);padding:16px}
.m14-read-num{fom14-size:34px;fom14-weight:700;line-height:1.05}
.m14-read-den{fom14-size:18px;fom14-weight:400;color:var(--m14-l2)}
.m14-read-pct{fom14-size:22px;fom14-weight:700;color:var(--m14-acc)}
.m14-read-l{fom14-size:13px;color:var(--m14-l2)}
.m14-answer{margin:0 16px 10px;border-radius:20px;background:var(--m14-card);padding:14px;box-shadow:0 0 0 1px var(--m14-sep)}
.m14-answer-h{display:flex;align-items:center;gap:8px}
.m14-answer-n{fom14-size:14px;fom14-weight:600}
.m14-answer-b{margin-top:8px;fom14-size:15px;line-height:1.3}
.m14-answer-m{margin-top:4px;fom14-size:12px;color:var(--m14-l2)}
.m14-answer-a{display:flex;gap:8px;margin-top:10px}
.m14-answer-note{margin-top:8px;border-radius:12px;background:var(--m14-fill);padding:8px 10px;fom14-size:13px;color:var(--m14-l2)}
.m14-sheet-wrap{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center}
.m14-scrim{position:absolute;inset:0;background:rgba(0,0,0,0.4);border:0;padding:0;cursor:pointer}
.m14-sheet{position:relative;width:100%;max-width:520px;background:var(--m14-bg);color:var(--m14-ink);
border-radius:40px 40px 0 0;padding:8px 0 calc(24px + env(safe-area-inset-bottom,0px));max-height:82dvh;overflow:auto;
animation:m14-sheet-in ${MK14_TIMING.sheet}ms ${EASE.ios} 1 both}
.m14-sheet.m14-sheet-tall{min-height:520px}
.m14-toggle-row{margin-top:12px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 20px;fom14-size:15px;color:var(--m14-ink)}
.m14-sheet-grab{width:38px;height:5px;border-radius:999px;background:var(--m14-l3);margin:0 auto 6px}
.m14-sheet-h{position:relative;display:flex;height:50px;align-items:center;justify-content:center}
.m14-sheet-t{fom14-size:17px;fom14-weight:600}
.m14-sheet-x{position:absolute;right:16px;display:flex;height:32px;width:32px;align-items:center;justify-content:center;
border:0;border-radius:999px;background:var(--m14-fill);color:var(--m14-ink);cursor:pointer}
.m14-sheet-body{padding:0 20px}
.m14-sheet-close{position:absolute;inset:-6px}
.m14-modal-wrap{position:fixed;inset:0;z-index:65;display:flex;align-items:center;justify-content:center;padding:24px}
.m14-modal{position:relative;width:290px;border-radius:30px;background:var(--m14-card);padding:24px 20px;text-align:center;
box-shadow:0 12px 40px rgba(0,0,0,0.3);animation:m14-modal-in ${MK14_TIMING.modal}ms ${EASE.standard} 1 both}
.m14-modal-t{fom14-size:17px;fom14-weight:600}
.m14-modal-m{margin-top:4px;fom14-size:14px;line-height:1.3;color:var(--m14-ink)}
.m14-modal-a{display:flex;flex-direction:column;gap:8px;margin-top:18px}
.m14-sheet-field{display:flex;height:48px;align-items:center;border-radius:14px;background:var(--m14-fill);padding:0 14px;
fom14-size:16px;color:var(--m14-ink);width:100%;border:0;fom14-family:inherit}
.m14-sheet-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid var(--m14-sep);fom14-size:15px}
.m14-sheet-row:first-child{border-top:0}
.m14-chips{display:flex;flex-wrap:wrap;gap:8px}
.m14-stamp{position:absolute;right:14px;top:14px;display:flex;height:34px;width:34px;align-items:center;justify-content:center;
border-radius:999px;background:var(--m14-acc-fill);color:var(--m14-on-acc);animation:m14-stamp-pop ${MK14_TIMING.stamp}ms ${EASE.standard} 1 both}
.m14-stamp svg{width:18px;height:18px}
.m14-m-stamp-check{stroke-dasharray:24;stroke-dashoffset:0}
.m14-history{margin:12px 16px 0;border-radius:16px;background:var(--m14-card);box-shadow:0 0 0 1px var(--m14-sep);overflow:hidden}
.m14-history-sum{display:flex;min-height:44px;cursor:pointer;align-items:center;gap:8px;padding:0 14px;fom14-size:14px;
fom14-weight:600;color:var(--m14-l2);list-style:none}
.m14-history-sum::-webkit-details-marker{display:none}
.m14-history-b{padding:0 14px 12px;fom14-size:13.5px;line-height:1.35;color:var(--m14-l2)}
.m14-error{margin:10px 20px 0;border-radius:14px;background:rgba(255,59,48,0.12);color:var(--m14-red);padding:10px 12px;
fom14-size:13px;line-height:1.3}
.m14-spacer{height:12px}
@keyframes m14-sheet-in{from{transform:translateY(100%)}to{transform:translateY(0)}}
@keyframes m14-modal-in{from{transform:scale(0.94);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes m14-stamp-pop{0%{transform:scale(1.35);opacity:0}60%{opacity:1}100%{transform:scale(1);opacity:1}}
@keyframes m14-fade-in{from{opacity:0}to{opacity:1}}
.m14-pane.m14-still-enter{animation:m14-fade-in ${MK14_TIMING.still}ms ${EASE.standard} 1 both}
.m14-press:active{transform:scale(${GESTURE.pressScale})}
.m14-row:active,.m14-rolecard:active{background:var(--m14-fill2)}
@media (prefers-reduced-motion: reduce){
.m14-press:active,.m14-btn:active,.m14-rolecard:active{transform:none}
.m14-row:active,.m14-rolecard:active{background:transparent}
.m14-sheet,.m14-modal,.m14-stamp,.m14-pane.m14-still-enter{animation:m14-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
.m14-btn,.m14-toggle,.m14-toggle-k,.m14-row{transition:none}
}
html[data-reduce-motion="true"] .m14-press:active,
html[data-reduce-motion="true"] .m14-btn:active,
html[data-reduce-motion="true"] .m14-rolecard:active{transform:none}
html[data-reduce-motion="true"] .m14-sheet,
html[data-reduce-motion="true"] .m14-modal,
html[data-reduce-motion="true"] .m14-stamp,
html[data-reduce-motion="true"] .m14-pane.m14-still-enter{animation:m14-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
html[data-reduce-motion="true"] .m14-btn,
html[data-reduce-motion="true"] .m14-toggle,
html[data-reduce-motion="true"] .m14-toggle-k,
html[data-reduce-motion="true"] .m14-row{transition:none}

/* Chapter 16 additions — Standard tier max 480 ms; static lock/widget frames never animate. */
.m14-static-enter{animation:none !important}
.m14-notif-page{padding-bottom:0}
.m14-large-head{display:flex;align-items:center;justify-content:space-between;padding:8px 18px 4px}
.m14-large-t{fom14-size:30px;fom14-weight:700;letter-spacing:-0.03em}
.m14-round-btn{width:38px;height:38px;min-width:38px;border:0;border-radius:999px;background:var(--m14-fill);color:var(--m14-ink);display:flex;align-items:center;justify-content:center;padding:0}
.m14-chips{display:flex;gap:8px;padding:10px 16px 4px;overflow-x:auto;scrollbar-width:none}
.m14-chip{border:0;border-radius:999px;background:var(--m14-fill);color:var(--m14-ink);font:inherit;fom14-size:13px;fom14-weight:600;padding:0 14px;min-height:36px;display:inline-flex;align-items:center}
.m14-chip.on{background:#111;color:#fff}
html.dark .m14-chip.on{background:#fff;color:#111}
.m14-sec-h{padding:16px 18px 6px;fom14-size:15px;fom14-weight:700;letter-spacing:-0.01em;color:var(--m14-ink)}
.m14-list{display:flex;flex-direction:column}
.m14-list-top{margin-top:8px}
.m14-row2{display:flex;align-items:center;gap:12px;width:100%;min-height:64px;border:0;border-top:1px solid var(--m14-sep);background:transparent;padding:9px 16px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.m14-row2:first-child{border-top:0}
.m14-list-top .m14-row2{border-top:0}
.m14-static-row{cursor:default}
.m14-row2-b{flex:1 1 auto;min-width:0}
.m14-row2-t{display:block;fom14-size:14.5px;fom14-weight:500;line-height:1.28;color:var(--m14-ink)}
.m14-row2-s{display:block;margin-top:1px;fom14-size:12px;line-height:1.25;color:var(--m14-l2)}
.m14-row-action{margin-top:5px;display:flex}
.m14-row-r{flex:none;fom14-size:12px;color:var(--m14-l2);display:flex;align-items:center;gap:6px}
.m14-tinted{animation:m14-new-in 480ms cubic-bezier(0.2,0,0,1) 1 both}
@keyframes m14-new-in{0%{opacity:0;transform:translateY(-10px);background:rgba(52,199,89,.14)}60%{opacity:1;transform:none;background:rgba(52,199,89,.14)}100%{opacity:1;transform:none;background:transparent}}
@media (prefers-reduced-motion: reduce){.m14-tinted{animation:none}}
html[data-reduce-motion="true"] .m14-tinted{animation:none}
.m14-thumb{width:40px;height:40px;border-radius:10px;display:block;flex:none}
.m14-thumb-a{background:linear-gradient(135deg,#7a9be6,#e6a15c)}
.m14-thumb-b{background:linear-gradient(135deg,#26547c,#ef476f)}
.m14-thumb-c{background:linear-gradient(135deg,#7dcfb6,#2a9d8f)}
.m14-inline-btn{border:0;border-radius:999px;background:#1e8f55;color:#fff;font:inherit;fom14-size:11px;fom14-weight:700;padding:0 12px;min-height:28px;display:inline-flex;align-items:center}
.m14-center-link{display:block;margin:18px auto 0;border:0;background:none;color:#1e8f55;font:inherit;fom14-size:14px;fom14-weight:600;padding:0 12px}
.m14-nav-link{border:0;background:none;color:#1e8f55;font:inherit;fom14-size:14px;fom14-weight:600;padding:0 2px;min-height:44px}
.m14-official-card{display:flex;align-items:flex-start;gap:10px;width:100%;margin:6px 14px 0;width:calc(100% - 28px);border:0;border-radius:14px;background:#fff7e6;box-shadow:0 0 0 1px rgba(201,138,0,.25);padding:10px;text-align:left;font:inherit;color:inherit}
html.dark .m14-official-card{background:#2f2816;box-shadow:0 0 0 1px rgba(255,179,64,.25)}
.m14-official-ico{width:32px;height:32px;border-radius:999px;background:#e6a319;color:#fff;display:flex;align-items:center;justify-content:center;flex:none}
.m14-official-k{display:block;fom14-size:10px;fom14-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#a16b00}
html.dark .m14-official-k{color:#ffcf80}
.m14-official-t{display:block;margin-top:2px;fom14-size:13.5px;fom14-weight:600;line-height:1.28}
.m14-sheet-page{position:relative;min-height:100dvh;background:#0d0d0f;overflow:hidden}
.m14-sheet-scrim{position:absolute;inset:0;background:rgba(0,0,0,.55)}
.m14-vouch-sheet{position:absolute;left:10px;right:10px;bottom:0;border-radius:26px 26px 0 0;background:var(--m14-card);padding:8px 18px 26px;box-shadow:0 -8px 30px rgba(0,0,0,.25)}
.m14-vouch-x{position:absolute;top:14px;right:14px;width:32px;height:32px;border:0;border-radius:999px;background:var(--m14-fill);color:var(--m14-ink);display:flex;align-items:center;justify-content:center}
.m14-vouch-body{display:flex;flex-direction:column;align-items:center;text-align:center;padding-top:8px}
.m14-vouch-name{margin-top:10px;fom14-size:20px;fom14-weight:700}
.m14-vouch-sub{margin-top:2px;fom14-size:12px;color:var(--m14-l2)}
.m14-vouch-note{margin-top:12px;border-radius:14px;background:var(--m14-fill);padding:12px;fom14-size:12.5px;line-height:1.35;color:var(--m14-ink)}
.m14-vouch-actions{width:100%;margin-top:14px;display:flex;flex-direction:column;gap:8px}
.m14-link-btn{border:0;background:none;color:var(--m14-l2);font:inherit;fom14-size:12px;padding:0 8px;display:inline-flex;align-items:center;justify-content:center}
.m14-empty-body{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 34px 80px}
.m14-empty-ico{width:64px;height:64px;border-radius:999px;background:var(--m14-fill);display:flex;align-items:center;justify-content:center;color:var(--m14-l2);margin-bottom:14px}
.m14-empty-t{fom14-size:18px;fom14-weight:700}
.m14-empty-s{margin-top:6px;fom14-size:13px;line-height:1.35;color:var(--m14-l2)}
.m14-lock{position:relative;min-height:100dvh;overflow:hidden;color:#fff;background:#20262b}
.m14-lock-bg{position:absolute;inset:0;background:
radial-gradient(120% 70% at 20% 92%, rgba(199,84,114,.9) 0%, rgba(199,84,114,0) 60%),
radial-gradient(90% 60% at 85% 20%, rgba(120,150,170,.8) 0%, rgba(120,150,170,0) 65%),
linear-gradient(170deg,#5d6e7a 0%,#26313a 55%,#14181c 100%)}
.m14-lock-clock{position:relative;text-align:center;padding-top:48px}
.m14-lock-date{fom14-size:14px;fom14-weight:600;opacity:.95}
.m14-lock-time{fom14-size:72px;fom14-weight:300;line-height:1.05;letter-spacing:-0.02em;margin-top:2px}
.m14-lock-stack{position:relative;display:flex;flex-direction:column;gap:10px;padding:118px 10px 0}
.m14-lock-card{display:flex;align-items:flex-start;gap:10px;width:100%;border:0;border-radius:18px;background:rgba(238,240,238,.86);color:#111;padding:11px 12px;text-align:left;font:inherit}
.m14-lock-ico{width:28px;height:28px;border-radius:8px;background:#1e8f55;color:#fff;display:flex;align-items:center;justify-content:center;flex:none}
.m14-lock-h{display:flex;justify-content:space-between;gap:8px;fom14-size:13px;fom14-weight:700}
.m14-lock-app{fom14-size:12px;fom14-weight:600;color:#555}
.m14-lock-when{fom14-size:11px;fom14-weight:500;color:#6b6b6b;flex:none}
.m14-lock-b{display:block;margin-top:2px;fom14-size:12px;line-height:1.3;color:#333}
.m14-lock-open{box-shadow:0 0 0 2px rgba(255,255,255,.35)}
.m14-lock-actions-row{display:flex;gap:8px;padding:0 2px}
.m14-lock-act{flex:1;border:0;border-radius:999px;background:rgba(238,240,238,.86);color:#111;font:inherit;fom14-size:13px;fom14-weight:700;min-height:40px;display:flex;align-items:center;justify-content:center;gap:6px}
.m14-lock-act.on{background:#1e8f55;color:#fff}
.m14-lock-compact{align-items:center}
.m14-lock-undo{border:0;background:none;color:#1e8f55;font:inherit;fom14-size:13px;fom14-weight:700;min-height:36px;padding:0 4px}
.m14-widget-home{min-height:100dvh;background:linear-gradient(165deg,#e8f5ee 0%,#eef2f7 45%,#e6e1f6 100%);padding:0 12px 20px;color:#111}
html.dark .m14-widget-home{background:linear-gradient(165deg,#15231b 0%,#161a21 45%,#1c1830 100%);color:#fff}
.m14-widget-status{display:flex;justify-content:space-between;align-items:center;padding:12px 10px 14px;fom14-size:13px;fom14-weight:700}
.m14-widget-sig{display:flex;gap:4px;align-items:flex-end}
.m14-widget-sig i{display:block;width:8px;height:12px;border-radius:4px;background:#111;fom14-style:normal}
html.dark .m14-widget-sig i{background:#fff}
.m14-widgets-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.m14-wgt{display:flex;flex-direction:column;align-items:flex-start;gap:4px;border:0;border-radius:22px;padding:14px;text-align:left;font:inherit;color:#fff;min-height:128px;box-shadow:0 8px 20px rgba(20,30,50,.12)}
.m14-wgt-class{grid-column:1;background:linear-gradient(155deg,#1e8f55,#0b5a35)}
.m14-wgt-streak{grid-column:2;background:#fff;box-shadow:0 8px 20px rgba(20,30,50,.1)}
.m14-wgt-drop{grid-column:1 / span 2;background:linear-gradient(155deg,#5b4fd6,#2e2795);min-height:112px}
.m14-wgt-k{fom14-size:10px;fom14-weight:700;letter-spacing:.06em;text-transform:uppercase;opacity:.95}
.m14-wgt-big{fom14-size:21px;fom14-weight:800;line-height:1.1;letter-spacing:-0.01em}
.m14-wgt-s{fom14-size:11px;opacity:.92;line-height:1.3}
.m14-wgt-foot{margin-top:auto;fom14-size:10px;fom14-weight:600;opacity:.9}
.m14-wgt-row{display:flex;justify-content:space-between;align-items:center;width:100%}
.m14-wgt-chats{background:#fff;color:#111;grid-column:1;min-height:172px;gap:6px;box-shadow:0 8px 20px rgba(20,30,50,.1)}
.m14-wgt-badge{width:20px;height:20px;border-radius:999px;background:#ff3b30;color:#fff;fom14-size:10px;fom14-weight:700;display:flex;align-items:center;justify-content:center}
.m14-wgt-chat{display:flex;align-items:center;gap:5px;fom14-size:10px}
.m14-wgt-chat b{display:block;fom14-size:10px;line-height:1.15}
.m14-wgt-chat i{display:block;fom14-style:normal;fom14-size:9px;color:#6b6b6b;line-height:1.2}
.m14-wgt-chat .m14-av{width:22px;height:22px;fom14-size:8px}
.m14-wgt-checkin{background:linear-gradient(155deg,#ff8a7a,#ff4f4f);grid-column:2;min-height:172px;gap:2px}
.m14-wgt-checkin .m14-wgt-big{fom14-size:17px}
.m14-wgt-clash{grid-column:1 / span 2;background:linear-gradient(155deg,#5b4fd6,#2e2795);min-height:122px;gap:8px}
.m14-clash-row{display:flex;align-items:center;gap:8px;width:100%;fom14-size:11px}
.m14-clash-n{width:8px;fom14-weight:700}
.m14-clash-l{width:108px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.m14-clash-bar{flex:1;height:8px;border-radius:999px;background:rgba(255,255,255,.22);overflow:hidden}
.m14-clash-bar i{display:block;height:100%;border-radius:999px;background:#6fe3a0}
/* Chapter 14 · Marketplace, Ride Share & Events surfaces */
.mk-body{flex:1 1 auto;display:flex;flex-direction:column}
.mk-pad{padding-left:16px;padding-right:16px}
.mk-h1{font-size:32px;font-weight:700;line-height:1.1;letter-spacing:-0.03em}
.mk-top{display:flex;align-items:center;justify-content:space-between;padding:6px 16px 8px}
.mk-top-r{display:flex;align-items:center;gap:8px}
.mk-circle{position:relative;display:inline-flex;height:36px;width:36px;align-items:center;justify-content:center;border:0;border-radius:999px;background:var(--m14-fill);color:var(--m14-ink);cursor:pointer;flex:0 0 36px}
.mk-circle.acc{background:var(--m14-acc-fill);color:#fff}
.mk-circle.plain{background:transparent;color:var(--m14-acc)}
.mk-circle.ov{background:rgba(0,0,0,.38);color:#fff}
.mk-circle.ovr{position:absolute;top:12px;right:12px;z-index:2}
.mk-circle.ovl{position:absolute;top:12px;left:12px;z-index:2}
.mk-searchbar{display:flex;height:40px;align-items:center;gap:8px;margin:0 16px;border-radius:999px;background:var(--m14-fill);padding:0 14px;color:var(--m14-l2);font-size:14px}
.mk-searchbar svg{width:16px;height:16px;flex:0 0 auto}
.mk-searchbar input{flex:1;min-width:0;border:0;background:transparent;font:inherit;font-size:14px;color:var(--m14-ink);outline:0}
.mk-searchbar.focus{box-shadow:0 0 0 1.5px #18a75a;background:var(--m14-card);color:var(--m14-ink)}
.mk-chips{display:flex;gap:7px;padding:10px 16px 0;overflow:hidden}
.mk-chip{display:inline-flex;height:32px;flex:0 0 auto;align-items:center;gap:4px;border:0;border-radius:999px;background:var(--m14-fill);padding:0 12px;font:inherit;font-size:12px;font-weight:600;color:var(--m14-ink);cursor:pointer;white-space:nowrap}
.mk-chip svg{width:13px;height:13px}
.mk-chip.on{background:#111;color:#fff}
html.dark .mk-chip.on{background:#fff;color:#111}
.mk-nav{display:flex;height:46px;flex:0 0 46px;align-items:center;justify-content:space-between;padding:0 14px;gap:8px}
.mk-nav-t{flex:1;min-width:0;text-align:center;font-size:15px;font-weight:700;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mk-nav-r{min-width:52px;text-align:right;display:flex;justify-content:flex-end}
.mk-link{display:inline-flex;align-items:center;min-height:44px;border:0;background:none;padding:0 2px;font:inherit;font-size:14px;font-weight:600;color:var(--m14-acc);cursor:pointer;white-space:nowrap}
.mk-link.plain{color:var(--m14-l2)}
.mk-link.red{color:#e0382e}
.mk-link-btn{border:0;border-radius:999px;background:var(--m14-acc-fill);color:#fff;height:30px;padding:0 14px;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.mk-grid2{display:grid;grid-template-columns:1fr 1fr;gap:14px 12px;padding:12px 16px 0}
.mk-lcard{display:flex;flex-direction:column;border:0;background:none;padding:0;text-align:left;font:inherit;color:inherit;cursor:pointer;min-width:0}
.mk-img{position:relative;display:block;height:146px;border-radius:16px;overflow:hidden;background:linear-gradient(140deg,#b9c2c9,#56616a)}
.mk-img.tall{height:172px}
.mk-img.sm{height:96px;border-radius:12px}
.mk-img.g1{background:radial-gradient(circle at 50% 38%,#e6c9a8 0 14%,transparent 15%),linear-gradient(160deg,#93b05c 0%,#4f7034 55%,#2b3f1d 100%)}
.mk-img.g2{background:radial-gradient(circle at 62% 32%,#f2e8da 0 17%,transparent 18%),linear-gradient(160deg,#b4d0e0 0%,#6d93ab 50%,#3c586c 100%)}
.mk-img.g3{background:radial-gradient(circle at 46% 36%,#5b3d2a 0 15%,transparent 16%),linear-gradient(160deg,#d9a55e 0%,#a8602f 55%,#5b2f17 100%)}
.mk-img.g4{background:radial-gradient(circle at 54% 40%,#c9b7a4 0 14%,transparent 15%),linear-gradient(160deg,#8f8377 0%,#5a4a3e 55%,#2c221c 100%)}
.mk-img.g5{background:radial-gradient(circle at 45% 35%,#3a4a5e 0 15%,transparent 16%),linear-gradient(160deg,#c6d3df 0%,#7b91a8 55%,#3d4f63 100%)}
.mk-img.g6{background:radial-gradient(circle at 55% 36%,#2a2a2a 0 15%,transparent 16%),linear-gradient(160deg,#9aa6b2 0%,#586571 55%,#2a323a 100%)}
.mk-badge{display:inline-flex;align-items:center;border-radius:999px;padding:3px 8px;font-size:9.5px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;line-height:1.2;width:fit-content}
.mk-badge.green{background:#18a75a;color:#fff}
.mk-badge.live{background:rgba(24,167,90,.15);color:#0e8a47}
html.dark .mk-badge.live{color:#4ade80}
.mk-badge.amber{background:rgba(245,158,11,.18);color:#a16207}
html.dark .mk-badge.amber{color:#fbbf24}
.mk-badge.red{background:rgba(224,56,46,.14);color:#c72c22}
html.dark .mk-badge.red{color:#ff7a70}
.mk-badge.gray{background:var(--m14-fill);color:var(--m14-l2)}
.mk-badge.pale{background:rgba(255,255,255,.9);color:#111}
.mk-heart{position:absolute;top:8px;right:8px;display:flex;height:28px;width:28px;align-items:center;justify-content:center;border:0;border-radius:999px;background:rgba(0,0,0,.32);color:#fff;cursor:pointer}
.mk-heart svg{width:14px;height:14px}
.mk-price{display:block;margin-top:7px;font-size:16px;font-weight:800;line-height:1.15;letter-spacing:-0.01em}
.mk-price .n{font-size:12px;font-weight:700;margin-right:1px}
.mk-title{display:block;margin-top:2px;font-size:13px;font-weight:600;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mk-sub{display:block;margin-top:1px;font-size:11px;line-height:1.25;color:var(--m14-l2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mk-tag{position:absolute;left:8px;bottom:8px}
.mk-none{display:flex;justify-content:center;padding:36px 0 8px}
.mk-none-ico{display:flex;height:64px;width:64px;align-items:center;justify-content:center;border-radius:18px;color:#fff}
.mk-none-ico.blue{background:#1b74e4}
.mk-none-ico.green{background:#18a75a}
.mk-none-ico.amber{background:#f59e0b}
.mk-none-ico.red{background:#e0382e}
.mk-none-ico svg{width:30px;height:30px}
.mk-mid{padding:16px 30px 0;text-align:center}
.mk-mid-t{font-size:22px;font-weight:700;line-height:1.18;letter-spacing:-.02em}
.mk-mid-s{font-size:13px;line-height:1.4;color:var(--m14-l2);margin-top:8px}
.mk-foot{display:flex;flex-direction:column;gap:8px;padding:20px 20px 26px}
.mk-page.m14-tab .mk-foot{padding-bottom:calc(106px + env(safe-area-inset-bottom,0px))}
.mk-emptycircle{display:flex;height:62px;width:62px;align-items:center;justify-content:center;border-radius:999px;background:var(--m14-fill);color:var(--m14-l2);margin-bottom:14px}
.mk-emptycircle svg{width:26px;height:26px}
.mk-fullbtn{display:flex;width:100%;height:48px;align-items:center;justify-content:center;gap:8px;border:0;border-radius:999px;background:#18a75a;color:#fff;font:inherit;font-size:16px;font-weight:600;cursor:pointer}
.mk-fullbtn svg{width:18px;height:18px}
.mk-fullbtn.gray{background:var(--m14-fill);color:var(--m14-ink)}
.mk-fullbtn.redsoft{background:var(--m14-fill);color:#e0382e}
.mk-fullbtn.plain{background:none;color:#18a75a}
.mk-fullbtn.redplain{background:none;color:#e0382e}
.mk-fullbtn.soft{background:rgba(255,255,255,.16);color:#fff}
.mk-listcard{margin:10px 16px 0;border-radius:18px;background:var(--m14-card);box-shadow:0 0 0 1px var(--m14-sep);overflow:hidden}
.mk-row{display:flex;width:100%;min-height:54px;align-items:center;gap:11px;border:0;border-top:1px solid var(--m14-sep);background:transparent;padding:8px 14px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.mk-row:first-child{border-top:0}
.mk-row.plain{cursor:default}
.mk-row-b{flex:1 1 auto;min-width:0}
.mk-row-t{display:block;font-size:14.5px;font-weight:600;line-height:1.25}
.mk-row-s{display:block;font-size:11.5px;line-height:1.3;color:var(--m14-l2);margin-top:1px}
.mk-row-r{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--m14-l2);white-space:nowrap}
.mk-mico{display:flex;height:30px;width:30px;flex:0 0 30px;align-items:center;justify-content:center;border-radius:8px;color:#fff}
.mk-mico svg{width:16px;height:16px}
.mk-mico.round{border-radius:999px;height:34px;width:34px;flex:0 0 34px}
.mk-seg{display:flex;height:34px;border-radius:999px;background:var(--m14-fill);padding:3px}
.mk-seg-i{flex:1 1 0;border:0;border-radius:999px;background:transparent;font:inherit;font-size:12.5px;font-weight:600;color:var(--m14-l2);cursor:pointer;white-space:nowrap}
.mk-seg-i.on{background:var(--m14-card);color:var(--m14-ink);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.mk-pad16{padding-left:16px;padding-right:16px}
.mk-field-l{font-size:11.5px;font-weight:600;color:var(--m14-l2);margin:13px 16px 5px}
.mk-field{display:flex;min-height:44px;align-items:center;gap:8px;border-radius:12px;background:var(--m14-fill);margin:0 16px;padding:0 12px;font-size:14px;color:var(--m14-ink)}
.mk-field.focus{background:var(--m14-card);box-shadow:0 0 0 1.5px #18a75a}
.mk-field svg{width:16px;height:16px;color:var(--m14-l2);flex:0 0 16px}
.mk-field-v{flex:1;min-width:0}
.mk-field small{display:block;font-size:10px;color:var(--m14-l2);line-height:1.1}
.mk-field b{display:block;font-size:14px;font-weight:600;line-height:1.25}
.mk-caret{display:inline-block;width:1.5px;height:16px;background:#18a75a;vertical-align:-2px;margin-left:2px;animation:mk-blink 1s steps(2) infinite}
@keyframes mk-blink{0%,100%{opacity:1}50%{opacity:0}}
.mk-note{display:flex;align-items:flex-start;gap:8px;margin:12px 16px 0;border-radius:12px;padding:10px 12px;font-size:11.5px;line-height:1.4}
.mk-note svg{width:15px;height:15px;flex:0 0 15px;margin-top:1px}
.mk-note.fill{background:var(--m14-fill);color:var(--m14-l2)}
.mk-note.green{background:rgba(24,167,90,.1);color:#146c40}
html.dark .mk-note.green{color:#6ee7a8}
.mk-note.amber{background:rgba(245,158,11,.14);color:#8a5a00}
html.dark .mk-note.amber{color:#fbbf24}
.mk-note.red{background:rgba(224,56,46,.1);color:#b3261e}
html.dark .mk-note.red{color:#ff8a80}
.mk-note.green svg{color:#18a75a}
.mk-note.amber svg{color:#d98a00}
.mk-note.red svg{color:#e0382e}
.mk-seller{display:flex;width:calc(100% - 32px);margin:12px 16px 0;align-items:center;gap:10px;border:0;border-radius:16px;background:var(--m14-fill);padding:10px 12px;font:inherit;color:inherit;text-align:left;cursor:pointer}
.mk-seller-b{flex:1;min-width:0}
.mk-seller-t{display:flex;align-items:center;gap:4px;font-size:13.5px;font-weight:700;line-height:1.2}
.mk-seller-t svg{width:14px;height:14px;color:#25c26e}
.mk-seller-s{display:block;font-size:11px;color:var(--m14-l2);margin-top:1px}
.mk-tip{display:flex;align-items:center;gap:6px;padding:10px 18px 0;font-size:11.5px;color:var(--m14-l2)}
.mk-tip svg{width:13px;height:13px;color:#18a75a;flex:0 0 13px}
.mk-pill-row{display:flex;gap:8px;padding:12px 16px 0}
.mk-pill-row .mk-fullbtn{flex:1;height:40px;font-size:14px}
.mk-stat3{display:flex;justify-content:center;gap:28px;padding:12px 16px 0;text-align:center}
.mk-stat3 b{display:block;font-size:17px;font-weight:800;line-height:1.15}
.mk-stat3 span{display:block;font-size:10.5px;color:var(--m14-l2);margin-top:1px}
.mk-profile-mid{display:flex;flex-direction:column;align-items:center;text-align:center;padding:8px 20px 0}
.mk-profile-mid .m14-av{width:74px;height:74px;flex:0 0 74px;font-size:23px;background:linear-gradient(135deg,#c98a6b,#6e3f2b)}
.mk-name{display:flex;align-items:center;gap:4px;font-size:19px;font-weight:700;margin-top:8px;letter-spacing:-.01em}
.mk-name svg{width:16px;height:16px;color:#25c26e}
.mk-hint{font-size:11.5px;color:var(--m14-l2);margin-top:2px}
.mk-sect{display:flex;align-items:center;gap:6px;padding:16px 16px 0;font-size:10.5px;font-weight:700;letter-spacing:.05em;color:var(--m14-l2)}
.mk-itemrow{display:flex;width:calc(100% - 32px);margin:8px 16px 0;align-items:center;gap:10px;border:0;border-radius:16px;background:var(--m14-card);box-shadow:0 0 0 1px var(--m14-sep);padding:9px 10px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.mk-itemrow .mk-thumb{width:52px;height:52px;flex:0 0 52px;border-radius:11px}
.mk-thumb{position:relative;display:block;border-radius:10px;overflow:hidden;background:linear-gradient(140deg,#b9c2c9,#56616a)}
.mk-thumb.g1{background:radial-gradient(circle at 50% 38%,#e6c9a8 0 14%,transparent 15%),linear-gradient(160deg,#93b05c 0%,#4f7034 55%,#2b3f1d 100%)}
.mk-thumb.g2{background:radial-gradient(circle at 62% 32%,#f2e8da 0 17%,transparent 18%),linear-gradient(160deg,#b4d0e0 0%,#6d93ab 50%,#3c586c 100%)}
.mk-thumb.g3{background:radial-gradient(circle at 46% 36%,#5b3d2a 0 15%,transparent 16%),linear-gradient(160deg,#d9a55e 0%,#a8602f 55%,#5b2f17 100%)}
.mk-thumb.g4{background:radial-gradient(circle at 54% 40%,#c9b7a4 0 14%,transparent 15%),linear-gradient(160deg,#8f8377 0%,#5a4a3e 55%,#2c221c 100%)}
.mk-chipsline{display:flex;gap:5px;flex-wrap:wrap;margin-top:3px}
.mk-tinybadge{display:inline-flex;border-radius:999px;padding:1px 6px;font-size:8.5px;font-weight:700;letter-spacing:.03em}
.mk-tinybadge.green{background:rgba(24,167,90,.14);color:#0e8a47}
html.dark .mk-tinybadge.green{color:#4ade80}
.mk-tinybadge.amber{background:rgba(245,158,11,.16);color:#a16207}
html.dark .mk-tinybadge.amber{color:#fbbf24}
.mk-tinybadge.red{background:rgba(224,56,46,.14);color:#c72c22}
.mk-photorow{display:flex;gap:8px;padding:8px 16px 0}
.mk-photo{width:84px;height:84px;border-radius:14px}
.mk-addphoto{display:flex;height:84px;width:84px;flex:0 0 84px;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:1.5px dashed var(--m14-l3);border-radius:14px;background:transparent;color:var(--m14-l2);font:inherit;font-size:10.5px;cursor:pointer}
.mk-addphoto svg{width:18px;height:18px}
.mk-opt{display:flex;width:calc(100% - 32px);margin:8px 16px 0;align-items:center;gap:10px;min-height:52px;border:0;border-radius:14px;background:var(--m14-card);box-shadow:0 0 0 1px var(--m14-sep);padding:8px 12px;font:inherit;color:inherit;text-align:left;cursor:pointer}
.mk-opt.on{box-shadow:0 0 0 1.5px #18a75a;background:rgba(24,167,90,.06)}
.mk-opt-b{flex:1;min-width:0}
.mk-opt-t{display:block;font-size:14px;font-weight:700;line-height:1.2}
.mk-opt-s{display:block;font-size:10.5px;color:var(--m14-l2);margin-top:1px}
.mk-opt-r{font-size:15px;font-weight:800}
.mk-check{display:flex;height:19px;width:19px;align-items:center;justify-content:center;border-radius:999px;border:1.5px solid var(--m14-l3);color:#fff;flex:0 0 19px}
.mk-check.on{border-color:#18a75a;background:#18a75a}
.mk-timeline{margin:16px 24px 0;display:flex;flex-direction:column;gap:0}
.mk-tl{position:relative;display:flex;gap:12px;padding-bottom:18px}
.mk-tl:last-child{padding-bottom:0}
.mk-tl::before{content:"";position:absolute;left:9px;top:22px;bottom:-2px;width:1.5px;background:var(--m14-sep)}
.mk-tl:last-child::before{display:none}
.mk-tl-i{position:relative;z-index:1;display:flex;height:20px;width:20px;flex:0 0 20px;align-items:center;justify-content:center;border-radius:999px;background:var(--m14-fill);color:var(--m14-l3)}
.mk-tl.done .mk-tl-i{background:#18a75a;color:#fff}
.mk-tl.now .mk-tl-i{background:var(--m14-card);box-shadow:inset 0 0 0 2px #18a75a;color:#18a75a}
.mk-tl-i svg{width:11px;height:11px}
.mk-tl-t{font-size:13.5px;font-weight:700;line-height:1.25}
.mk-tl-s{font-size:11px;color:var(--m14-l2);margin-top:1px}
.mk-steps{padding:14px 0 0}
.mk-step .mk-tl-t{font-size:12.5px}
.mk-map{position:relative;height:132px;margin:8px 16px 0;border-radius:16px;overflow:hidden;background:linear-gradient(160deg,#dcebdc,#cfe1d0)}
html.dark .mk-map{background:linear-gradient(160deg,#1d2b21,#18231b)}
.mk-map svg.mk-route{position:absolute;inset:0;width:100%;height:100%}
.mk-map-pin{position:absolute;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:9px;font-weight:700;padding:2px 6px;border-radius:999px;background:#fff;color:#111;box-shadow:0 2px 6px rgba(0,0,0,.15);white-space:nowrap}
html.dark .mk-map-pin{background:#2c2f33;color:#fff}
.mk-map-pin.a{left:8px;bottom:8px}
.mk-map-pin.b{right:8px;top:8px}
.mk-trip{display:flex;width:calc(100% - 32px);margin:9px 16px 0;gap:10px;border:0;border-radius:16px;background:var(--m14-card);box-shadow:0 0 0 1px var(--m14-sep);padding:10px 12px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.mk-trip .m14-av{width:36px;height:36px;flex:0 0 36px;font-size:12px;background:linear-gradient(135deg,#b07a6a,#5a332b)}
.mk-trip-b{flex:1;min-width:0}
.mk-trip-h{display:flex;align-items:center;gap:4px;font-size:13.5px;font-weight:700;line-height:1.2}
.mk-trip-h svg{width:13px;height:13px;color:#25c26e}
.mk-trip-s{display:block;font-size:10.5px;color:var(--m14-l2);margin-top:1px}
.mk-trip-route{display:flex;align-items:center;gap:5px;font-size:10.5px;color:var(--m14-l2);margin-top:5px}
.mk-dot{display:inline-block;width:6px;height:6px;border-radius:999px;flex:0 0 6px}
.mk-dot.green{background:#18a75a}.mk-dot.orange{background:#f59e0b}
.mk-trip-r{text-align:right;flex:0 0 auto}
.mk-trip-price{display:flex;align-items:baseline;justify-content:flex-end;gap:1px;font-size:16px;font-weight:800;line-height:1.1}
.mk-trip-price .n{font-size:11px;margin-right:1px}
.mk-trip-per{display:block;font-size:9.5px;color:var(--m14-l2)}
.mk-trip-time{display:block;font-size:9.5px;color:var(--m14-l2);margin-top:4px;white-space:nowrap}
.mk-request-card{margin:8px 16px 0;border-radius:18px;background:var(--m14-fill);padding:11px 12px}
.mk-req-top{display:flex;align-items:center;gap:9px}
.mk-req-top .m14-av{width:36px;height:36px;flex:0 0 36px;font-size:12px;background:linear-gradient(135deg,#c98a6b,#6e3f2b)}
.mk-bubble{background:var(--m14-card);border-radius:12px;padding:8px 10px;font-size:12px;line-height:1.35;margin-top:8px}
.mk-req-acts{display:flex;gap:8px;margin-top:8px}
.mk-req-btn{flex:1;height:36px;border:0;border-radius:999px;background:var(--m14-card);font:inherit;font-size:12.5px;font-weight:700;color:var(--m14-ink);cursor:pointer}
.mk-req-btn.acc{background:#18a75a;color:#fff}
.mk-chat{flex:1;display:flex;flex-direction:column;gap:8px;padding:12px 14px 0;overflow:hidden}
.mk-chat-row{display:flex;align-items:flex-end;gap:6px;max-width:88%}
.mk-chat-row.me{align-self:flex-end;flex-direction:row-reverse}
.mk-chat-row .m14-av{width:24px;height:24px;flex:0 0 24px;font-size:8px;background:linear-gradient(135deg,#c98a6b,#6e3f2b)}
.mk-chat-b{display:flex;flex-direction:column;gap:2px}
.mk-chat-bubble{padding:8px 11px;border-radius:16px;background:var(--m14-fill);font-size:13px;line-height:1.3}
.mk-chat-row.me .mk-chat-bubble{background:#18a75a;color:#fff}
.mk-chat-time{display:flex;align-items:center;gap:3px;font-size:9px;color:var(--m14-l2);padding:0 4px}
.mk-chat-row.me .mk-chat-time{justify-content:flex-end;color:var(--m14-l2)}
.mk-chat-time svg{width:11px;height:11px;color:#3aa0ff}
.mk-composer{display:flex;align-items:center;gap:8px;padding:8px 12px 12px;border-top:1px solid var(--m14-sep)}
.mk-composer-in{flex:1;display:flex;height:38px;align-items:center;border:0;border-radius:999px;background:var(--m14-fill);padding:0 14px;font:inherit;font-size:13px;color:var(--m14-l2);text-align:left;cursor:pointer}
.mk-send{display:flex;height:36px;width:36px;align-items:center;justify-content:center;border:0;border-radius:999px;background:#18a75a;color:#fff;cursor:pointer}
.mk-send svg{width:16px;height:16px}
.mk-rate-row{display:flex;align-items:center;gap:10px;margin:8px 16px 0;border-radius:16px;background:var(--m14-fill);padding:9px 10px}
.mk-rate-row .m14-av{width:36px;height:36px;flex:0 0 36px;font-size:12px;background:linear-gradient(135deg,#c98a6b,#6e3f2b)}
.mk-rate-b{flex:1;font-size:13.5px;font-weight:700}
.mk-thumb-btn{display:flex;height:34px;width:34px;align-items:center;justify-content:center;border:0;border-radius:999px;background:var(--m14-fill);color:var(--m14-l2);cursor:pointer}
.mk-thumb-btn svg{width:16px;height:16px}
.mk-thumb-btn.on{background:#18a75a;color:#fff}
.mk-toast{display:flex;align-items:center;gap:7px;margin:16px 16px 0;border-radius:999px;background:var(--m14-card);box-shadow:0 4px 16px rgba(0,0,0,.12),0 0 0 1px var(--m14-sep);padding:10px 14px;font-size:12.5px;font-weight:600}
.mk-toast svg{width:15px;height:15px;color:#18a75a}
.mk-ev-card{margin:10px 16px 0;border:0;border-radius:18px;background:var(--m14-card);box-shadow:0 0 0 1px var(--m14-sep);overflow:hidden;padding:0;text-align:left;font:inherit;color:inherit;cursor:pointer;width:calc(100% - 32px);display:block}
.mk-ev-img{position:relative;height:150px;background:linear-gradient(150deg,#b4d0e0,#5e8098)}
.mk-ev-img.g1{background:radial-gradient(circle at 50% 38%,#e6c9a8 0 14%,transparent 15%),linear-gradient(160deg,#93b05c 0%,#4f7034 55%,#2b3f1d 100%)}
.mk-ev-img.g2{background:radial-gradient(circle at 62% 32%,#f2e8da 0 17%,transparent 18%),linear-gradient(160deg,#b4d0e0 0%,#6d93ab 50%,#3c586c 100%)}
.mk-ev-img.g4{background:radial-gradient(circle at 54% 40%,#c9b7a4 0 14%,transparent 15%),linear-gradient(160deg,#8f8377 0%,#5a4a3e 55%,#2c221c 100%)}
.mk-ev-body{padding:11px 13px 12px}
.mk-ev-t{display:block;font-size:16px;font-weight:700;line-height:1.2}
.mk-ev-s{display:block;font-size:11.5px;color:var(--m14-l2);margin-top:2px}
.mk-hero{position:relative;height:236px;background:linear-gradient(150deg,#b4d0e0,#5e8098);flex:0 0 236px}
.mk-hero.g1{background:radial-gradient(circle at 50% 38%,#e6c9a8 0 14%,transparent 15%),linear-gradient(160deg,#93b05c 0%,#4f7034 55%,#2b3f1d 100%)}
.mk-hero.g2{background:radial-gradient(circle at 62% 32%,#f2e8da 0 17%,transparent 18%),linear-gradient(160deg,#b4d0e0 0%,#6d93ab 50%,#3c586c 100%)}
.mk-hero-sheet{margin-top:-24px;position:relative;z-index:1;border-radius:24px 24px 0 0;background:var(--m14-bg);padding:18px 18px 0;flex:1 1 auto;display:flex;flex-direction:column}
.mk-pill-green{display:inline-flex;align-items:center;gap:4px;border-radius:999px;background:rgba(24,167,90,.14);color:#127a45;padding:4px 10px;font-size:11px;font-weight:700;width:fit-content;margin-top:8px}
html.dark .mk-pill-green{color:#6ee7a8}
.mk-pill-green svg{width:13px;height:13px}
.mk-attend{display:flex;align-items:center;gap:8px;margin-top:12px;font-size:12px;color:var(--m14-l2)}
.mk-attend .m14-av{width:24px;height:24px;flex:0 0 24px;font-size:8px;margin-left:-8px;box-shadow:0 0 0 1.5px var(--m14-bg);background:linear-gradient(135deg,#c98a6b,#6e3f2b)}
.mk-attend .m14-av:first-child{margin-left:0}
.mk-ticket{margin:12px 20px 0;border-radius:20px;background:var(--m14-card);box-shadow:0 8px 26px rgba(0,0,0,.1),0 0 0 1px var(--m14-sep);overflow:hidden}
.mk-ticket-img{height:112px;background:linear-gradient(150deg,#b4d0e0,#5e8098);position:relative}
.mk-ticket-body{padding:12px 14px 18px;text-align:center}
.mk-ticket-t{font-size:18px;font-weight:700;line-height:1.2}
.mk-ticket-s{font-size:11.5px;color:var(--m14-l2);margin-top:2px}
.mk-qr{width:156px;height:156px;margin:18px auto 10px}
.mk-qr svg{width:100%;height:100%;display:block}
.mk-code{font-size:11px;letter-spacing:.12em;color:var(--m14-l2);font-weight:600}
.mk-qty{display:flex;align-items:center;gap:8px}
.mk-qty button{display:flex;height:26px;width:26px;align-items:center;justify-content:center;border:0;border-radius:999px;background:var(--m14-fill);color:var(--m14-ink);cursor:pointer}
.mk-qty span{min-width:22px;text-align:center;font-size:14px;font-weight:700}
.mk-lines{margin:12px 20px 0;border-top:1px solid var(--m14-sep);padding-top:10px}
.mk-line{display:flex;justify-content:space-between;font-size:13px;color:var(--m14-l2);padding:3px 0}
.mk-line.total{font-size:15px;font-weight:800;color:var(--m14-ink);border-top:1px solid var(--m14-sep);margin-top:5px;padding-top:8px}
.mk-opt2{display:flex;width:calc(100% - 40px);margin:8px 20px 0;align-items:center;gap:10px;min-height:50px;border:0;border-radius:14px;background:var(--m14-card);box-shadow:0 0 0 1px var(--m14-sep);padding:7px 12px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.mk-opt2.on{box-shadow:0 0 0 1.5px #18a75a;background:rgba(24,167,90,.06)}
.mk-opt2-b{flex:1}
.mk-opt2-t{display:block;font-size:13.5px;font-weight:700;line-height:1.2}
.mk-opt2-s{display:block;font-size:10.5px;color:var(--m14-l2);margin-top:1px}
.mk-ticket-mini{margin:10px 16px 0;border-radius:16px;overflow:hidden;background:var(--m14-card);box-shadow:0 0 0 1px var(--m14-sep)}
.mk-ticket-mini .mk-ticket-img{height:108px;border-radius:0}
.mk-ticket-mini-b{padding:10px 12px 12px}
.mk-used{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(20,22,24,.48);color:#fff;font-size:15px;font-weight:800;letter-spacing:.16em}
.mk-checkbig{display:flex;flex-direction:column;align-items:center;gap:3px;margin:12px 16px 0;border-radius:16px;background:var(--m14-card);box-shadow:0 0 0 1px var(--m14-sep);padding:18px 12px}
.mk-checkbig-ico{display:flex;height:40px;width:40px;align-items:center;justify-content:center;border-radius:999px;background:rgba(24,167,90,.15);color:#18a75a}
.mk-checkbig-ico svg{width:20px;height:20px}
.mk-checkbig b{font-size:14px;font-weight:700;margin-top:4px}
.mk-checkbig span{font-size:11.5px;color:var(--m14-l2)}
.mk-statbox{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px 16px 0}
.mk-statbox > div{border-radius:14px;background:var(--m14-fill);padding:9px 10px}
.mk-statbox b{display:block;font-size:19px;font-weight:800;line-height:1.1}
.mk-statbox span{display:block;font-size:10px;color:var(--m14-l2);margin-top:1px}
.mk-progress{height:5px;border-radius:999px;background:var(--m14-fill);margin:10px 16px 0;overflow:hidden}
.mk-progress i{display:block;height:100%;width:29%;border-radius:999px;background:var(--m14-acc)}
.mk-progress-s{font-size:10.5px;color:var(--m14-l2);padding:4px 16px 0}
.mk-guest{display:flex;width:calc(100% - 32px);margin:0 16px;align-items:center;gap:10px;border:0;border-top:1px solid var(--m14-sep);background:none;padding:9px 0;text-align:left;font:inherit;color:inherit;cursor:pointer}
.mk-guest:first-child{border-top:0}
.mk-guest .m14-av{width:34px;height:34px;flex:0 0 34px;font-size:11px;background:linear-gradient(135deg,#c98a6b,#6e3f2b)}
.mk-guest-b{flex:1;min-width:0}
.mk-guest-t{display:block;font-size:13.5px;font-weight:700;line-height:1.2}
.mk-guest-s{display:block;font-size:10.5px;color:var(--m14-l2);margin-top:1px}
.mk-scanpage{position:relative;display:flex;flex-direction:column;min-height:100dvh;background:#08090a;color:#fff}
.mk-scanpage .mk-nav-t{color:#fff}
.mk-scanpage .mk-nav-t small{display:block;font-size:10px;font-weight:500;color:#9aa0a6;margin-top:2px}
.mk-scanframe{width:min(190px,56vw);aspect-ratio:0.92;margin:26px auto 0;border-radius:24px;box-shadow:0 0 0 3px #fff;background:rgba(255,255,255,.03)}
.mk-rescard{display:flex;align-items:center;gap:9px;margin:10px 22px 0;border-radius:14px;padding:11px 12px;color:#fff}
.mk-rescard.ok{background:#1fbf6b}
.mk-rescard.bad{background:#e0382e}
.mk-rescard svg{width:22px;height:22px;flex:0 0 22px}
.mk-rescard b{display:block;font-size:13px;font-weight:700;line-height:1.2}
.mk-rescard span{display:block;font-size:10px;opacity:.9;margin-top:1px}
.mk-scanfoot{display:flex;align-items:center;gap:10px;margin:auto 20px 26px;padding-top:20px}
.mk-scanfoot .mk-fullbtn{background:#fff;color:#111;flex:1;height:44px;font-size:14px}
.mk-torch{display:flex;height:44px;width:44px;flex:0 0 44px;align-items:center;justify-content:center;border:0;border-radius:999px;background:#1c1f22;color:#fff;cursor:pointer}
.mk-torch svg{width:18px;height:18px}
.mk-foot-note{font-size:10px;line-height:1.35;color:var(--m14-l2);text-align:center;padding:8px 24px 0}
.mk-scene{position:relative;min-height:100dvh;display:flex;flex-direction:column;overflow:hidden;background:var(--m14-bg)}
.mk-under{position:absolute;inset:0;padding:64px 16px 0;display:flex;flex-direction:column;gap:20px;background:#e6e6e8}
html.dark .mk-under{background:#1c1c1e}
.mk-under-i{display:flex;align-items:center;gap:12px}
.mk-under-av{width:42px;height:42px;flex:0 0 42px;border-radius:999px;background:#d2d2d6}
.mk-under-b{flex:1;display:flex;flex-direction:column;gap:8px}
.mk-under-b i{display:block;height:10px;border-radius:999px;background:#d2d2d6}
html.dark .mk-under-av,html.dark .mk-under-b i{background:#2c2c2e}
.mk-under-b i:first-child{width:44%}
.mk-under-b i:last-child{width:72%}
html.dark .mk-under{background:#1c1c1e}
html.dark .mk-under-av,html.dark .mk-under-b i{background:#2c2c2e}
.mk-dim{position:absolute;inset:0;background:rgba(0,0,0,.28)}
.mk-sheet{position:absolute;left:0;right:0;bottom:0;z-index:2;border-radius:26px 26px 0 0;background:var(--m14-card);padding:8px 0 22px;box-shadow:0 -10px 40px rgba(0,0,0,.22);animation:mk-sheet-in 320ms cubic-bezier(0.32,0.72,0,1) 1 both;max-height:92dvh;overflow:auto}
.mk-grab{width:38px;height:5px;border-radius:999px;background:var(--m14-l3);opacity:.55;margin:0 auto 4px}
.mk-sheet-h{position:relative;display:flex;min-height:42px;align-items:center;justify-content:center;padding:0 46px;font-size:16px;font-weight:700;text-align:center}
.mk-sheet-x{position:absolute;right:12px;display:flex;height:30px;width:30px;align-items:center;justify-content:center;border:0;border-radius:999px;background:var(--m14-fill);color:var(--m14-l2);cursor:pointer}
.mk-sheet-sub{font-size:12px;color:var(--m14-l2);text-align:center;padding:0 24px 6px}
.mk-alert{position:absolute;left:30px;right:30px;bottom:120px;z-index:2;border-radius:22px;background:var(--m14-card);padding:20px 16px 0;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.32);animation:mk-modal-in 320ms cubic-bezier(0.2,0,0,1) 1 both}
.mk-alert-t{font-size:16px;font-weight:700}
.mk-alert-m{font-size:12.5px;line-height:1.4;color:var(--m14-l2);margin:6px 4px 16px}
.mk-alert-a{display:flex;border-top:1px solid var(--m14-sep);margin:0 -16px}
.mk-alert-b{flex:1;height:46px;border:0;background:none;font:inherit;font-size:15px;font-weight:600;color:#18a75a;cursor:pointer}
.mk-alert-b + .mk-alert-b{border-left:1px solid var(--m14-sep)}
.mk-alert-b.danger{color:#e0382e}
.mk-kb{flex:0 0 auto;background:#d1d4da;padding:6px 4px 10px;margin-top:auto}
html.dark .mk-kb{background:#1f2022}
.mk-kb-row{display:flex;gap:5px;padding:0 2px 7px}
.mk-kb-row:last-child{padding-bottom:0}
.mk-key{display:flex;flex:1 1 0;height:42px;align-items:center;justify-content:center;border:0;border-radius:5px;background:#fff;color:#111;font:inherit;font-size:19px;box-shadow:0 1px 0 rgba(0,0,0,.28);cursor:default}
html.dark .mk-key{background:#5d6066;color:#fff}
.mk-key.fn{flex:1.45 1 0;background:#adb3bd;font-size:13px}
html.dark .mk-key.fn{background:#3a3c40}
.mk-key.space{flex:4.2 1 0;font-size:13px}
.mk-key.go{flex:1.6 1 0;background:#18a75a;color:#fff;font-size:13px;font-weight:600}
.mk-key svg{width:18px;height:18px}
.mk-done{display:flex;flex-direction:column;align-items:center;text-align:center;padding:26px 30px 0}
.mk-done-ico{display:flex;height:82px;width:82px;align-items:center;justify-content:center;border-radius:24px;color:#fff;margin-bottom:16px}
.mk-done-ico svg{width:38px;height:38px}
.mk-done-t{font-size:24px;font-weight:700;line-height:1.15;letter-spacing:-.02em}
.mk-done-s{font-size:13.5px;line-height:1.4;color:var(--m14-l2);margin-top:6px}
.mk-stepbadge{display:flex;align-items:center;gap:8px;margin:12px 16px 0;border-radius:16px;background:var(--m14-fill);padding:10px 12px}
.mk-stepbadge .m14-av{width:30px;height:30px;flex:0 0 30px;font-size:10px;background:linear-gradient(135deg,#c98a6b,#6e3f2b)}
.mk-stepbadge-t{display:flex;align-items:center;gap:5px;font-size:13px;font-weight:700}
.mk-stepbadge-t svg{width:14px;height:14px;color:#25c26e}
.mk-stepbadge-s{display:block;font-size:10.5px;color:var(--m14-l2);margin-top:1px}
.mk-appear{margin-top:12px;border-radius:16px;background:var(--m14-fill);padding:12px 14px}
.mk-appear-t{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700}
.mk-appear-t svg{width:14px;height:14px;color:#e0382e}
.mk-appear-s{font-size:11.5px;line-height:1.4;color:var(--m14-l2);margin-top:5px}
.mk-role-mid{display:flex;flex-direction:column;align-items:center;text-align:center;padding:10px 26px 0}
.mk-role-ico{display:flex;height:58px;width:58px;align-items:center;justify-content:center;border-radius:16px;color:#fff}
.mk-role-ico svg{width:28px;height:28px}
.mk-role-t{font-size:21px;font-weight:700;margin-top:14px;letter-spacing:-.01em}
.mk-role-s{font-size:13px;line-height:1.4;color:var(--m14-l2);margin-top:6px}
@keyframes mk-sheet-in{from{transform:translateY(100%)}to{transform:translateY(0)}}
@keyframes mk-modal-in{from{transform:scale(.94);opacity:0}to{transform:scale(1);opacity:1}}
@media (prefers-reduced-motion: reduce){.mk-sheet{animation:m14-fade-in 160ms cubic-bezier(0.2,0,0,1) 1 both}.mk-alert{animation:m14-fade-in 160ms cubic-bezier(0.2,0,0,1) 1 both}.mk-caret{animation:none}}
html[data-reduce-motion="true"] .mk-sheet{animation:m14-fade-in 160ms cubic-bezier(0.2,0,0,1) 1 both}
html[data-reduce-motion="true"] .mk-alert{animation:m14-fade-in 160ms cubic-bezier(0.2,0,0,1) 1 both}
html[data-reduce-motion="true"] .mk-caret{animation:none}
`;
