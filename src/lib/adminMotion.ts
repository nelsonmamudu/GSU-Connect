/**
 * Chapter 19 · «Admin & Management Console» — the motion pack, wired (Book rows 569–624).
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
 *   * `AD19_MOTION_CSS` is injected by `StaffView` in its own lazy chunk, never the shared
 *     stylesheet (which sits at 41.7 KB of its 42.0 KB cap). It carries the whole chapter's
 *     surfaces AND its motion: the stylesheet budget cannot pay for a chapter's worth of rules,
 *     so the layout rules live beside the motion rules under `.ad-root`, and chapter 19 adds
 *     zero bytes to the CSS budget.
 *   * `ad19Route` runs the page transition with the Web Animations API. `fill: 'none'` returns
 *     every element to its resting style, and the resting tree is what the Book's plates are
 *     captured from. The capture contexts run `reducedMotion: 'reduce'`, so the plates show the
 *     reduced-motion twin: a cross-fade with no travel.
 *
 * The chapter's patterns, from the 26 screen rows:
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
  ADMIN19_SCREEN_IDS,
  ADMIN19_TAB_SCREENS,
  ADMIN19_STILL_SCREENS,
  ADMIN19_PARENT,
  isAdmin19ScreenId,
  readAdmin19Door,
  type Admin19ScreenId,
} from './adminDoor';

export {
  ADMIN19_SCREEN_IDS,
  ADMIN19_TAB_SCREENS,
  ADMIN19_STILL_SCREENS,
  ADMIN19_PARENT,
  isAdmin19ScreenId,
  readAdmin19Door,
};
export type { Admin19ScreenId };

/** The chapter's own numbers, named so no rule below carries a loose literal. */
export const AD19_TIMING = {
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
  /** Ticker / count-up. */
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
export function ad19Route(
  el: HTMLElement | null,
  kind: 'push' | 'still' | 'pop' = 'push',
): number {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !el?.animate) return 0;
  const reduce = shouldReduceMotion();
  const still = kind === 'still';
  if (reduce || still) {
    const ms = still ? AD19_TIMING.still : 160;
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: EASE.standard, fill: 'none' });
    return ms;
  }
  const from = kind === 'pop' ? '-30%' : '100%';
  el.animate(
    [{ transform: `translateX(${from})` }, { transform: 'translateX(0%)' }],
    { duration: AD19_TIMING.push, easing: EASE.ios, fill: 'none' },
  );
  return AD19_TIMING.push;
}

/**
 * The whole chapter's surfaces and its motion, in one injected string.
 * Colour roles read the app's own tokens so light and dark come from the same rules.
 */
export const AD19_MOTION_CSS = `
.ad-root{
--ad-bg:var(--bg);--ad-card:var(--surface);--ad-fill:var(--fill);--ad-fill2:var(--fill-2);
--ad-ink:var(--ink);--ad-l2:var(--ink-2);--ad-l3:var(--ink-3);--ad-sep:var(--line);
--ad-acc:var(--brand);--ad-acc-soft:var(--tint-bg);--ad-acc-fill:var(--brand-fill);--ad-on-acc:var(--on-brand);
--ad-red:var(--coral);--ad-blue:var(--sky);--ad-orange:#ff9500;--ad-green:#34c759;--ad-gold:var(--gold);
--ad-indigo:#5856d6;--ad-purple:#af52de;--ad-pink:#ff2d55;--ad-teal:#19a7b8;
--ad-ios:cubic-bezier(0.32, 0.72, 0, 1);--ad-standard:cubic-bezier(0.2, 0, 0, 1);
--ad-exit:cubic-bezier(0.3, 0, 0.8, 0.15);
position:relative;width:100%;min-height:100dvh;background:var(--ad-bg);color:var(--ad-ink);
font-family:var(--font-sans);letter-spacing:-0.012em;-webkit-font-smoothing:antialiased;overflow-x:hidden;
}
html.dark .ad-root{--ad-orange:#ff9f0a;--ad-green:#30d158;--ad-red:#ff453a;--ad-blue:#0a84ff;--ad-teal:#19a7b8}
.ad-root *{box-sizing:border-box}
.ad-page{display:flex;flex-direction:column;width:100%;max-width:720px;margin:0 auto;min-height:100dvh;
padding-top:env(safe-area-inset-top,0px);}
.ad-pane{display:flex;flex-direction:column;flex:1 1 auto;min-height:100dvh}
.ad-nav{position:relative;display:flex;height:48px;flex:0 0 48px;align-items:center;justify-content:space-between;padding:0 16px}
.ad-nav-l{position:relative;z-index:2;display:flex;min-width:70px;align-items:center;justify-content:flex-start}
.ad-nav-r{position:relative;z-index:2;display:flex;min-width:70px;align-items:center;justify-content:flex-end;gap:12px}
.ad-nav-c{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;text-align:center;pointer-events:none}
.ad-nav-t{font-size:17px;font-weight:600;line-height:1.15;color:var(--ad-ink)}
.ad-nav-s{font-size:12px;line-height:1.2;color:var(--ad-l2)}
.ad-back{display:flex;align-items:center;justify-content:flex-start;min-height:44px;min-width:44px;margin-left:-11px;
border:0;background:none;padding:0 4px;color:var(--ad-acc);font:inherit;font-size:17px;cursor:pointer}
.ad-back svg{margin-left:-6px}
.ad-text-btn{display:inline-flex;align-items:center;min-height:44px;border:0;background:none;padding:0 2px;
color:var(--ad-acc);font:inherit;font-size:17px;cursor:pointer}
.ad-large{display:flex;align-items:flex-end;justify-content:space-between;padding:4px 20px 8px}
.ad-large-t{font-size:34px;font-weight:700;line-height:1.1;letter-spacing:-0.03em;color:var(--ad-ink)}
.ad-large-s{margin-top:2px;font-size:15px;color:var(--ad-l2)}
.ad-head{margin-top:8px;padding:0 24px}
.ad-head-t{font-size:32px;font-weight:700;line-height:1.1;letter-spacing:-0.03em}
.ad-head-s{margin-top:8px;font-size:16px;line-height:1.3;color:var(--ad-l2)}
.ad-cap{padding:20px 24px 6px;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:var(--ad-l2)}
.ad-group{margin-top:24px;padding:0 16px}
.ad-group-h{padding:0 16px 6px;font-size:13px;line-height:1.2;color:var(--ad-l2);text-transform:uppercase;letter-spacing:0.04em}
.ad-search{display:flex;height:44px;align-items:center;gap:8px;margin:4px 16px 0;border-radius:14px;background:var(--ad-fill);padding:0 12px;color:var(--ad-l2)}
.ad-search svg{flex:0 0 auto}
.ad-search input{flex:1 1 auto;min-width:0;border:0;background:transparent;color:var(--ad-ink);font:inherit;font-size:15px;outline:0}
.ad-checkdot{display:inline-flex;height:24px;width:24px;flex:0 0 24px;align-items:center;justify-content:center;border-radius:999px;border:2px solid var(--ad-l3);color:#fff}
.ad-checkdot.on{border-color:var(--ad-green);background:var(--ad-green)}
.ad-radio{display:inline-flex;height:26px;width:26px;flex:0 0 26px;align-items:center;justify-content:center;border-radius:999px;border:2px solid var(--ad-l3);color:#fff}
.ad-radio.on{border-color:var(--ad-green);background:var(--ad-green)}
.ad-progress{display:flex;width:100%;overflow:hidden;border-radius:999px;background:var(--ad-fill)}
.ad-progress-i{display:block;height:100%;border-radius:999px;background:var(--ad-green)}
.ad-progress-i.red{background:var(--ad-red)}.ad-progress-i.blue{background:var(--ad-blue)}.ad-progress-i.orange{background:var(--ad-orange)}
.ad-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:0 16px}
.ad-tile{display:flex;flex-direction:column;align-items:flex-start;gap:8px;border:0;border-radius:20px;background:var(--ad-fill);padding:12px;text-align:left;font:inherit;color:inherit;cursor:pointer;position:relative}
.ad-tile-ico{display:flex;height:36px;width:36px;align-items:center;justify-content:center;border-radius:11px;color:#fff}
.ad-tile-ico svg{width:20px;height:20px}
.ad-tile-t{font-size:14px;font-weight:600;line-height:1.15}
.ad-tile-b{position:absolute;top:10px;right:8px}
.ad-stats4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:0 16px}
.ad-stats4 .ad-stat{padding:10px 8px;border-radius:16px}
.ad-stats4 .ad-stat-v{font-size:20px}
.ad-stats4 .ad-stat-l{font-size:11px}
.ad-listcard{margin:12px 16px 0;border-radius:20px;background:var(--ad-card);overflow:hidden;box-shadow:0 0 0 1px var(--ad-sep)}
.ad-listcard .ad-row{border-radius:0}
.ad-table{margin:8px 16px 0;border-radius:22px;background:var(--ad-card);overflow:hidden;box-shadow:0 0 0 1px var(--ad-sep)}
.ad-th,.ad-tr{display:grid;align-items:center;padding:0 14px;text-align:center}
.ad-th{height:38px;background:var(--ad-fill);font-size:12px;font-weight:600;color:var(--ad-l2)}
.ad-tr{min-height:48px;border-top:1px solid var(--ad-sep);font-size:14px}
.ad-th:first-child,.ad-tr>:first-child{text-align:left}
.ad-tick{color:var(--ad-green);font-weight:700}
.ad-dash{color:var(--ad-l3)}
.ad-row2{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;border:0;border-top:1px solid var(--ad-sep);background:var(--ad-card);padding:8px 16px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.ad-row2:first-child{border-top:0}
.ad-row2-b{flex:1 1 auto;min-width:0}
.ad-row2-t{display:block;font-size:15px;font-weight:600;line-height:1.25}
.ad-row2-s{display:block;margin-top:1px;font-size:12.5px;line-height:1.25;color:var(--ad-l2)}
.ad-sheetlist{border-radius:18px;background:var(--ad-card);overflow:hidden}
.ad-flagrow{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;border:0;border-top:1px solid var(--ad-sep);background:var(--ad-card);padding:6px 16px;text-align:left;font:inherit;color:inherit}
.ad-flagrow:first-child{border-top:0}
.ad-flag-t{flex:1 1 auto;min-width:0;font-size:15px;font-weight:500}
.ad-flag-s{display:block;margin-top:1px;font-size:11.5px;color:var(--ad-l2)}
.ad-kv{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:46px;padding:0 16px;border-top:1px solid var(--ad-sep);font-size:15px}
.ad-kv:first-child{border-top:0}
.ad-kv-l{color:var(--ad-l2)}
.ad-kv-v{font-weight:500;text-align:right}
.ad-kvbox{margin:10px 16px 0;border-radius:20px;background:var(--ad-card);overflow:hidden;box-shadow:0 0 0 1px var(--ad-sep)}
.ad-tag{display:inline-flex;border-radius:999px;padding:2px 8px;font-size:10.5px;font-weight:700;letter-spacing:0.03em;text-transform:uppercase}
.ad-tag.red{background:rgba(255,59,48,.14);color:var(--ad-red)}
.ad-tag.orange{background:rgba(255,149,0,.18);color:#c77700}
.ad-tag.green{background:rgba(52,199,89,.16);color:#1e8f45}
.ad-tag.blue{background:rgba(10,132,255,.15);color:var(--ad-blue)}
.ad-tag.gray{background:var(--ad-fill);color:var(--ad-l2)}
html.dark .ad-tag.orange{color:#ffb340}
html.dark .ad-tag.green{color:#4cd97c}
.ad-sec-h{padding:18px 20px 8px;font-size:12px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:var(--ad-l2)}
.ad-subhead{padding:14px 20px 4px;font-size:13px;color:var(--ad-l2)}
.ad-muted{color:var(--ad-l2);font-size:13px;line-height:1.35}
.ad-big{font-size:26px;font-weight:700;letter-spacing:-0.02em}
.ad-center{text-align:center}
.ad-pad{padding:0 16px}
.ad-scroll{padding-bottom:96px}
.ad-scrim-static{position:fixed;inset:0;z-index:59;background:rgba(0,0,0,0.4)}
.ad-code{width:44px;height:52px;border:0;border-radius:14px;background:var(--ad-fill);color:var(--ad-ink);font:inherit;font-size:22px;font-weight:700;text-align:center;outline:0}
.ad-code.on{background:var(--ad-card);box-shadow:0 0 0 2px var(--ad-green)}
.ad-dot{width:8px;height:8px;flex:0 0 8px;border-radius:999px;background:var(--ad-green)}
.ad-rows{margin-left:16px;margin-right:16px;border-radius:22px;background:var(--ad-card);overflow:hidden}
.ad-group .ad-rows{margin-left:0;margin-right:0}
.ad-row{display:flex;width:100%;min-height:52px;align-items:center;gap:12px;border:0;border-top:1px solid var(--ad-sep);
background:transparent;padding:8px 16px;text-align:left;font:inherit;color:inherit;cursor:pointer;
transition:background-color ${DUR.quick}ms ${EASE.standard}}
.ad-row:firad-child{border-top:0}
.ad-row.ad-static{cursor:default}
.ad-row-main{display:flex;flex:1 1 auto;min-width:0;min-height:44px;align-items:center;gap:12px;padding:0;border:0;
background:none;font:inherit;color:inherit;text-align:left;cursor:pointer}
span.ad-row-main{cursor:inherit}
.ad-ico{display:flex;height:30px;width:30px;flex:0 0 30px;align-items:center;justify-content:center;border-radius:8px;color:#fff}
.ad-ico svg{width:18px;height:18px}
.ad-av{display:inline-flex;flex:0 0 auto;align-items:center;justify-content:center;border-radius:999px;color:#fff;
font-weight:700;letter-spacing:0}
.ad-row-b{min-width:0;flex:1 1 auto}
.ad-row-t{font-size:17px;line-height:1.25;color:var(--ad-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ad-row-t.danger{color:var(--ad-red)}
.ad-row-s{font-size:13px;line-height:1.25;color:var(--ad-l2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ad-row-r{display:flex;align-items:center;gap:8px;font-size:17px;color:var(--ad-l2);white-space:nowrap}
.ad-chev{flex:0 0 auto;margin-right:-4px;color:var(--ad-l3);width:18px;height:18px}
.ad-card{margin:4px 16px 0;border-radius:22px;background:var(--ad-card);padding:16px;box-shadow:0 0 0 1px var(--ad-line-ring,var(--ad-sep))}
.ad-card-title{margin-top:6px;font-size:21px;font-weight:700;line-height:1.15;letter-spacing:-0.02em}
.ad-emg-msg{display:block;width:100%;margin:6px 0 0;border:0;outline:0;background:transparent;color:inherit;padding:0;font:inherit;font-size:21px;font-weight:700;line-height:1.15;letter-spacing:-0.02em;resize:none;overflow:hidden}
.ad-card-sub{margin-top:2px;font-size:14px;line-height:1.3;color:var(--ad-l2)}
.ad-quote{margin:12px 16px 0;border-radius:18px;background:var(--ad-fill);padding:14px;font-size:15px;line-height:1.3}
.ad-quote-w{margin-bottom:4px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--ad-l2)}
.ad-note{margin:12px 16px 0;border-radius:16px;padding:12px 14px;font-size:13.5px;line-height:1.3}
.ad-note.gold{background:rgba(245,163,0,0.12);color:var(--gold-ink)}
.ad-note.indigo{background:rgba(88,86,214,0.12);color:var(--ad-indigo)}
html.dark .ad-note.indigo{color:#a5a3ff}
.ad-note.fill{background:var(--ad-fill);color:var(--ad-l2)}
.ad-badge{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:700;
line-height:1.4;text-transform:uppercase;letter-spacing:0.03em;width:fit-content}
.ad-badge.acc{background:var(--ad-acc-soft);color:var(--ad-acc)}
.ad-badge.gold{background:rgba(245,163,0,0.2);color:var(--gold-ink)}
.ad-badge.red{background:rgba(255,59,48,0.15);color:var(--ad-red)}
.ad-badge.indigo{background:rgba(88,86,214,0.15);color:var(--ad-indigo)}
.ad-badge.gray{background:var(--ad-fill);color:var(--ad-l2)}
.ad-badge.blue{background:rgba(10,132,255,0.15);color:var(--ad-blue)}
.ad-badge.pink{background:rgba(255,45,85,0.15);color:var(--ad-pink)}
.ad-foot{display:flex;flex-direction:column;gap:10px;margin-top:auto;padding:24px 20px calc(34px + env(safe-area-inset-bottom,0px))}
.ad-page.ad-tab .ad-foot{padding-bottom:calc(112px + env(safe-area-inset-bottom,0px))}
.ad-btn{position:relative;display:flex;width:100%;align-items:center;justify-content:center;gap:8px;border:0;
border-radius:999px;height:52px;padding:0 24px;font:inherit;font-size:17px;font-weight:600;cursor:pointer;
transition:transform ${AD19_TIMING.tapPress}ms ${EASE.standard},opacity ${DUR.quick}ms ${EASE.standard}}
.ad-btn:disabled{opacity:0.45;cursor:default}
.ad-btn svg{width:20px;height:20px;flex:0 0 auto}
.ad-btn.fill{background:var(--ad-acc-fill);color:var(--ad-on-acc)}
.ad-btn.tint{background:var(--ad-acc-soft);color:var(--ad-acc)}
.ad-btn.gray{background:var(--ad-fill);color:var(--ad-ink)}
.ad-btn.plain{background:transparent;color:var(--ad-acc)}
.ad-btn.danger{background:var(--ad-fill);color:var(--ad-red)}
.ad-btn.dangerFill{background:var(--ad-red);color:#fff}
.ad-btn.md{height:44px;font-size:16px;padding:0 20px}
.ad-btn.sm{width:fit-content;flex:0 0 auto;height:32px;font-size:14px;padding:0 16px}
.ad-btn.sm::after{content:"";position:absolute;inset:-6px}
.ad-btn.sm svg{width:15px;height:15px}
.ad-toggle{position:relative;display:inline-flex;flex:0 0 auto;width:51px;height:31px;border:0;border-radius:999px;
padding:0;background:var(--ad-fill2);cursor:pointer;transition:background-color ${DUR.quick}ms ${EASE.standard}}
.ad-toggle.on{background:var(--ad-green)}
.ad-toggle:disabled{opacity:0.5}
.ad-toggle::after{content:"";position:absolute;inset:-7px -4px}
.ad-toggle-k{position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:999px;background:#fff;
box-shadow:0 1px 3px rgba(0,0,0,0.25);transition:transform ${DUR.quick}ms ${EASE.standard}}
.ad-toggle.on .ad-toggle-k{transform:translateX(20px)}
.ad-chip{display:inline-flex;height:34px;align-items:center;gap:6px;border:0;border-radius:999px;padding:0 14px;
background:var(--ad-fill);color:var(--ad-ink);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.ad-chip.on{background:var(--ad-ink);color:var(--ad-bg)}
.ad-seg{display:flex;height:34px;border-radius:999px;background:var(--ad-fill);padding:3px}
.ad-seg-i{display:flex;flex:1 1 0;align-items:center;justify-content:center;border:0;border-radius:999px;
background:transparent;color:var(--ad-l2);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.ad-seg-i.on{background:var(--ad-card);color:var(--ad-ink);box-shadow:0 1px 2px rgba(0,0,0,0.12)}
.ad-field-label{margin-bottom:6px;padding:0 4px;font-size:13px;font-weight:600;color:var(--ad-l2)}
.ad-field{display:flex;height:54px;align-items:center;gap:12px;border-radius:16px;background:var(--ad-fill);padding:0 16px;
font-size:17px;color:var(--ad-ink)}
.ad-field.focus{background:var(--ad-card);box-shadow:0 0 0 2px var(--ad-acc)}
.ad-field svg{width:20px;height:20px;flex:0 0 auto;color:var(--ad-l2)}
.ad-field-v{min-width:0;flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ad-caret{display:inline-block;margin-left:1px;height:20px;width:2px;transform:translateY(4px);background:var(--ad-acc)}
.ad-area{min-height:110px;border-radius:16px;background:var(--ad-card);padding:14px;font-size:16px;line-height:1.3;
box-shadow:0 0 0 2px var(--ad-acc);width:100%;border:0;resize:none;font-family:inherit;color:var(--ad-ink)}
.ad-progress{position:relative;height:6px;border-radius:999px;background:var(--ad-fill);overflow:hidden}
.ad-progress > i,.ad-progress .ad-bar-fill{display:block;height:100%;border-radius:999px;background:var(--ad-acc);transform-origin:left center}
.ad-hero{display:flex;align-items:center;gap:12px;margin:0 16px;border-radius:24px;padding:16px;
background:var(--brand-glow);color:#fff;border:0;font:inherit;text-align:left;width:calc(100% - 32px);cursor:pointer}
.ad-hero-ico{display:flex;height:48px;width:48px;flex:0 0 48px;align-items:center;justify-content:center;border-radius:16px;background:rgba(255,255,255,0.2)}
.ad-hero-ico svg{width:26px;height:26px}
.ad-hero-t{font-size:18px;font-weight:700;line-height:1.2}
.ad-hero-s{font-size:13px;line-height:1.25;color:rgba(255,255,255,0.8)}
.ad-rolecard{display:flex;width:100%;align-items:center;gap:12px;border:0;border-radius:22px;background:var(--ad-fill);
padding:14px;text-align:left;font:inherit;color:inherit;cursor:pointer;
transition:transform ${AD19_TIMING.tapPress}ms ${EASE.standard}}
.ad-role-ico{display:flex;height:48px;width:48px;flex:0 0 48px;align-items:center;justify-content:center;border-radius:15px;color:#fff}
.ad-role-ico svg{width:24px;height:24px}
.ad-role-t{font-size:17px;font-weight:600;line-height:1.25}
.ad-role-s{font-size:13px;line-height:1.25;color:var(--ad-l2)}
.ad-rolecard-off{opacity:0.55;cursor:default}
.ad-rolecard-off:active{background:var(--ad-fill);transform:none}
.ad-role-off{margin-top:4px;font-size:13px;font-weight:600;line-height:1.25;color:var(--ad-l2)}
.ad-stats{display:flex;gap:10px;padding:0 16px}
.ad-stat{flex:1 1 0;border-radius:20px;background:var(--ad-fill);padding:14px}
.ad-stat-v{font-size:24px;font-weight:700;letter-spacing:-0.03em;line-height:1.15}
.ad-stat-l{font-size:12px;color:var(--ad-l2)}
.ad-steps{margin:12px 16px 0;border-radius:22px;background:var(--ad-card);padding:16px;display:flex;flex-direction:column;gap:12px}
.ad-step{display:flex;align-items:center;gap:12px}
.ad-step-d{display:flex;height:24px;width:24px;flex:0 0 24px;align-items:center;justify-content:center;border-radius:999px;
box-shadow:inset 0 0 0 2px var(--ad-l3);color:#fff}
.ad-step-d.on{background:var(--ad-acc-fill);box-shadow:none;color:var(--ad-on-acc)}
.ad-step-t{font-size:15px;font-weight:600}
.ad-step-s{font-size:12.5px;color:var(--ad-l2)}
.ad-bar{position:relative;display:flex;height:42px;align-items:center;overflow:hidden;border-radius:14px;background:var(--ad-fill);
padding:0 14px;font-size:15px;font-weight:600}
.ad-bar-fill{position:absolute;top:0;bottom:0;left:0;background:var(--ad-acc-soft);transform-origin:left center}
.ad-bar-t{position:relative;flex:1 1 auto}
.ad-bar-v{position:relative}
.ad-pollbar{position:relative;height:56px;overflow:hidden;border-radius:18px;background:var(--ad-fill)}
.ad-pollbar-fill{position:absolute;top:0;bottom:0;left:0;opacity:0.3;transform-origin:left center}
.ad-pollbar-t{position:relative;display:flex;height:100%;align-items:center;justify-content:space-between;padding:0 16px;
font-size:17px;font-weight:600}
.ad-poll-q{padding:8px 20px 0;font-size:24px;font-weight:700;line-height:1.18;letter-spacing:-0.02em}
.ad-poll-body{margin-top:20px;padding:0 16px;display:flex;flex-direction:column;gap:12px}
.ad-poll-foot{margin-top:12px;text-align:center;font-size:13px;color:var(--ad-l2)}
.ad-fact-note{margin:12px 16px 0;border-radius:16px;padding:12px 14px;font-size:13.5px;line-height:1.3}
.ad-file-preview{margin-top:12px;height:180px;border-radius:14px;background:var(--ad-fill);position:relative;overflow:hidden}
.ad-readcard{margin:4px 16px 0;border-radius:24px;background:var(--ad-fill);padding:16px}
.ad-read-num{font-size:34px;font-weight:700;line-height:1.05}
.ad-read-den{font-size:18px;font-weight:400;color:var(--ad-l2)}
.ad-read-pct{font-size:22px;font-weight:700;color:var(--ad-acc)}
.ad-read-l{font-size:13px;color:var(--ad-l2)}
.ad-answer{margin:0 16px 10px;border-radius:20px;background:var(--ad-card);padding:14px;box-shadow:0 0 0 1px var(--ad-sep)}
.ad-answer-h{display:flex;align-items:center;gap:8px}
.ad-answer-n{font-size:14px;font-weight:600}
.ad-answer-b{margin-top:8px;font-size:15px;line-height:1.3}
.ad-answer-m{margin-top:4px;font-size:12px;color:var(--ad-l2)}
.ad-answer-a{display:flex;gap:8px;margin-top:10px}
.ad-answer-note{margin-top:8px;border-radius:12px;background:var(--ad-fill);padding:8px 10px;font-size:13px;color:var(--ad-l2)}
.ad-sheet-wrap{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center}
.ad-scrim{position:absolute;inset:0;background:rgba(0,0,0,0.4);border:0;padding:0;cursor:pointer}
.ad-sheet{position:relative;width:100%;max-width:520px;background:var(--ad-bg);color:var(--ad-ink);
border-radius:40px 40px 0 0;padding:8px 0 calc(24px + env(safe-area-inset-bottom,0px));max-height:82dvh;overflow:auto;
animation:ad-sheet-in ${AD19_TIMING.sheet}ms ${EASE.ios} 1 both}
.ad-sheet.ad-sheet-tall{min-height:520px}
.ad-toggle-row{margin-top:12px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 20px;font-size:15px;color:var(--ad-ink)}
.ad-sheet-grab{width:38px;height:5px;border-radius:999px;background:var(--ad-l3);margin:0 auto 6px}
.ad-sheet-h{position:relative;display:flex;height:50px;align-items:center;justify-content:center}
.ad-sheet-t{font-size:17px;font-weight:600}
.ad-sheet-x{position:absolute;right:16px;display:flex;height:32px;width:32px;align-items:center;justify-content:center;
border:0;border-radius:999px;background:var(--ad-fill);color:var(--ad-ink);cursor:pointer}
.ad-sheet-body{padding:0 20px}
.ad-sheet-close{position:absolute;inset:-6px}
.ad-modal-wrap{position:fixed;inset:0;z-index:65;display:flex;align-items:center;justify-content:center;padding:24px}
.ad-modal{position:relative;width:290px;border-radius:30px;background:var(--ad-card);padding:24px 20px;text-align:center;
box-shadow:0 12px 40px rgba(0,0,0,0.3);animation:ad-modal-in ${AD19_TIMING.modal}ms ${EASE.standard} 1 both}
.ad-modal-t{font-size:17px;font-weight:600}
.ad-modal-m{margin-top:4px;font-size:14px;line-height:1.3;color:var(--ad-ink)}
.ad-modal-a{display:flex;flex-direction:column;gap:8px;margin-top:18px}
.ad-sheet-field{display:flex;height:48px;align-items:center;border-radius:14px;background:var(--ad-fill);padding:0 14px;
font-size:16px;color:var(--ad-ink);width:100%;border:0;font-family:inherit}
.ad-sheet-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid var(--ad-sep);font-size:15px}
.ad-sheet-row:firad-child{border-top:0}
.ad-chips{display:flex;flex-wrap:wrap;gap:8px}
.ad-stamp{position:absolute;right:14px;top:14px;display:flex;height:34px;width:34px;align-items:center;justify-content:center;
border-radius:999px;background:var(--ad-acc-fill);color:var(--ad-on-acc);animation:ad-stamp-pop ${AD19_TIMING.stamp}ms ${EASE.standard} 1 both}
.ad-stamp svg{width:18px;height:18px}
.ad-m-stamp-check{stroke-dasharray:24;stroke-dashoffset:0}
.ad-history{margin:12px 16px 0;border-radius:16px;background:var(--ad-card);box-shadow:0 0 0 1px var(--ad-sep);overflow:hidden}
.ad-history-sum{display:flex;min-height:44px;cursor:pointer;align-items:center;gap:8px;padding:0 14px;font-size:14px;
font-weight:600;color:var(--ad-l2);liad-style:none}
.ad-history-sum::-webkit-details-marker{display:none}
.ad-history-b{padding:0 14px 12px;font-size:13.5px;line-height:1.35;color:var(--ad-l2)}
.ad-error{margin:10px 20px 0;border-radius:14px;background:rgba(255,59,48,0.12);color:var(--ad-red);padding:10px 12px;
font-size:13px;line-height:1.3}
.ad-spacer{height:12px}
@keyframes ad-sheet-in{from{transform:translateY(100%)}to{transform:translateY(0)}}
@keyframes ad-modal-in{from{transform:scale(0.94);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes ad-stamp-pop{0%{transform:scale(1.35);opacity:0}60%{opacity:1}100%{transform:scale(1);opacity:1}}
@keyframes ad-fade-in{from{opacity:0}to{opacity:1}}
.ad-pane.ad-still-enter{animation:ad-fade-in ${AD19_TIMING.still}ms ${EASE.standard} 1 both}
.ad-press:active{transform:scale(${GESTURE.pressScale})}
.ad-row:active,.ad-rolecard:active{background:var(--ad-fill2)}
@media (prefers-reduced-motion: reduce){
.ad-press:active,.ad-btn:active,.ad-rolecard:active{transform:none}
.ad-row:active,.ad-rolecard:active{background:transparent}
.ad-sheet,.ad-modal,.ad-stamp,.ad-pane.ad-still-enter{animation:ad-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
.ad-btn,.ad-toggle,.ad-toggle-k,.ad-row{transition:none}
}
html[data-reduce-motion="true"] .ad-press:active,
html[data-reduce-motion="true"] .ad-btn:active,
html[data-reduce-motion="true"] .ad-rolecard:active{transform:none}
html[data-reduce-motion="true"] .ad-sheet,
html[data-reduce-motion="true"] .ad-modal,
html[data-reduce-motion="true"] .ad-stamp,
html[data-reduce-motion="true"] .ad-pane.ad-still-enter{animation:ad-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
html[data-reduce-motion="true"] .ad-btn,
html[data-reduce-motion="true"] .ad-toggle,
html[data-reduce-motion="true"] .ad-toggle-k,
html[data-reduce-motion="true"] .ad-row{transition:none}
`;
