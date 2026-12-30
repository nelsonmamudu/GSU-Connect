/**
 * Chapter 17 · «Settings & Safety» — the motion pack, wired (Book rows 569–624).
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
 *   * `ST17_MOTION_CSS` is injected by `StaffView` in its own lazy chunk, never the shared
 *     stylesheet (which sits at 41.7 KB of its 42.0 KB cap). It carries the whole chapter's
 *     surfaces AND its motion: the stylesheet budget cannot pay for a chapter's worth of rules,
 *     so the layout rules live beside the motion rules under `.st-root`, and chapter 17 adds
 *     zero bytes to the CSS budget.
 *   * `st17Route` runs the page transition with the Web Animations API. `fill: 'none'` returns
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
  SETTINGS17_SCREEN_IDS,
  SETTINGS17_TAB_SCREENS,
  SETTINGS17_STILL_SCREENS,
  SETTINGS17_PARENT,
  isSettings17ScreenId,
  readSettings17Door,
  type Settings17ScreenId,
} from './settingsDoor';

export {
  SETTINGS17_SCREEN_IDS,
  SETTINGS17_TAB_SCREENS,
  SETTINGS17_STILL_SCREENS,
  SETTINGS17_PARENT,
  isSettings17ScreenId,
  readSettings17Door,
};
export type { Settings17ScreenId };

/** The chapter's own numbers, named so no rule below carries a loose literal. */
export const ST17_TIMING = {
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
export function st17Route(
  el: HTMLElement | null,
  kind: 'push' | 'still' | 'pop' = 'push',
): number {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !el?.animate) return 0;
  const reduce = shouldReduceMotion();
  const still = kind === 'still';
  if (reduce || still) {
    const ms = still ? ST17_TIMING.still : 160;
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: EASE.standard, fill: 'none' });
    return ms;
  }
  const from = kind === 'pop' ? '-30%' : '100%';
  el.animate(
    [{ transform: `translateX(${from})` }, { transform: 'translateX(0%)' }],
    { duration: ST17_TIMING.push, easing: EASE.ios, fill: 'none' },
  );
  return ST17_TIMING.push;
}

/**
 * The whole chapter's surfaces and its motion, in one injected string.
 * Colour roles read the app's own tokens so light and dark come from the same rules.
 */
export const ST17_MOTION_CSS = `
.st-root{
--st-bg:var(--bg);--st-card:var(--surface);--st-fill:var(--fill);--st-fill2:var(--fill-2);
--st-ink:var(--ink);--st-l2:var(--ink-2);--st-l3:var(--ink-3);--st-sep:var(--line);
--st-acc:var(--brand);--st-acc-soft:var(--tint-bg);--st-acc-fill:var(--brand-fill);--st-on-acc:var(--on-brand);
--st-red:var(--coral);--st-blue:var(--sky);--st-orange:#ff9500;--st-green:#34c759;--st-gold:var(--gold);
--st-indigo:#5856d6;--st-purple:#af52de;--st-pink:#ff2d55;--st-teal:#19a7b8;
--st-ios:cubic-bezier(0.32, 0.72, 0, 1);--st-standard:cubic-bezier(0.2, 0, 0, 1);
--st-exit:cubic-bezier(0.3, 0, 0.8, 0.15);
position:relative;width:100%;min-height:100dvh;background:var(--st-bg);color:var(--st-ink);
font-family:var(--font-sans);letter-spacing:-0.012em;-webkit-font-smoothing:antialiased;overflow-x:hidden;
}
html.dark .st-root{--st-orange:#ff9f0a;--st-green:#30d158;--st-red:#ff453a;--st-blue:#0a84ff;--st-teal:#19a7b8}
.st-root *{box-sizing:border-box}
.st-page{display:flex;flex-direction:column;width:100%;max-width:720px;margin:0 auto;min-height:100dvh;
padding-top:env(safe-area-inset-top,0px);}
.st-pane{display:flex;flex-direction:column;flex:1 1 auto;min-height:100dvh}
.st-nav{position:relative;display:flex;height:48px;flex:0 0 48px;align-items:center;justify-content:space-between;padding:0 16px}
.st-nav-l{position:relative;z-index:2;display:flex;min-width:70px;align-items:center;justify-content:flex-start}
.st-nav-r{position:relative;z-index:2;display:flex;min-width:70px;align-items:center;justify-content:flex-end;gap:12px}
.st-nav-c{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;text-align:center;pointer-events:none}
.st-nav-t{font-size:17px;font-weight:600;line-height:1.15;color:var(--st-ink)}
.st-nav-s{font-size:12px;line-height:1.2;color:var(--st-l2)}
.st-back{display:flex;align-items:center;justify-content:flex-start;min-height:44px;min-width:44px;margin-left:-11px;
border:0;background:none;padding:0 4px;color:var(--st-acc);font:inherit;font-size:17px;cursor:pointer}
.st-back svg{margin-left:-6px}
.st-text-btn{display:inline-flex;align-items:center;min-height:44px;border:0;background:none;padding:0 2px;
color:var(--st-acc);font:inherit;font-size:17px;cursor:pointer}
.st-large{display:flex;align-items:flex-end;justify-content:space-between;padding:4px 20px 8px}
.st-large-t{font-size:34px;font-weight:700;line-height:1.1;letter-spacing:-0.03em;color:var(--st-ink)}
.st-large-s{margin-top:2px;font-size:15px;color:var(--st-l2)}
.st-head{margin-top:8px;padding:0 24px}
.st-head-t{font-size:32px;font-weight:700;line-height:1.1;letter-spacing:-0.03em}
.st-head-s{margin-top:8px;font-size:16px;line-height:1.3;color:var(--st-l2)}
.st-cap{padding:20px 24px 6px;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:var(--st-l2)}
.st-group{margin-top:24px;padding:0 16px}
.st-group-h{padding:0 16px 6px;font-size:13px;line-height:1.2;color:var(--st-l2);text-transform:uppercase;letter-spacing:0.04em}
.st-search{display:flex;height:44px;align-items:center;gap:8px;margin:4px 16px 0;border-radius:14px;background:var(--st-fill);padding:0 12px;color:var(--st-l2)}
.st-search svg{flex:0 0 auto}
.st-search input{flex:1 1 auto;min-width:0;border:0;background:transparent;color:var(--st-ink);font:inherit;font-size:15px;outline:0}
.st-checkdot{display:inline-flex;height:24px;width:24px;flex:0 0 24px;align-items:center;justify-content:center;border-radius:999px;border:2px solid var(--st-l3);color:#fff}
.st-checkdot.on{border-color:var(--st-green);background:var(--st-green)}
.st-radio{display:inline-flex;height:26px;width:26px;flex:0 0 26px;align-items:center;justify-content:center;border-radius:999px;border:2px solid var(--st-l3);color:#fff}
.st-radio.on{border-color:var(--st-green);background:var(--st-green)}
.st-progress{display:flex;width:100%;overflow:hidden;border-radius:999px;background:var(--st-fill)}
.st-progress-i{display:block;height:100%;border-radius:999px;background:var(--st-green)}
.st-progress-i.red{background:var(--st-red)}.st-progress-i.blue{background:var(--st-blue)}.st-progress-i.orange{background:var(--st-orange)}
.st-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:0 16px}
.st-tile{display:flex;flex-direction:column;align-items:flex-start;gap:8px;border:0;border-radius:20px;background:var(--st-fill);padding:12px;text-align:left;font:inherit;color:inherit;cursor:pointer;position:relative}
.st-tile-ico{display:flex;height:36px;width:36px;align-items:center;justify-content:center;border-radius:11px;color:#fff}
.st-tile-ico svg{width:20px;height:20px}
.st-tile-t{font-size:14px;font-weight:600;line-height:1.15}
.st-tile-b{position:absolute;top:10px;right:8px}
.st-stats4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:0 16px}
.st-stats4 .st-stat{padding:10px 8px;border-radius:16px}
.st-stats4 .st-stat-v{font-size:20px}
.st-stats4 .st-stat-l{font-size:11px}
.st-listcard{margin:12px 16px 0;border-radius:20px;background:var(--st-card);overflow:hidden;box-shadow:0 0 0 1px var(--st-sep)}
.st-listcard .st-row{border-radius:0}
.st-table{margin:8px 16px 0;border-radius:22px;background:var(--st-card);overflow:hidden;box-shadow:0 0 0 1px var(--st-sep)}
.st-th,.st-tr{display:grid;align-items:center;padding:0 14px;text-align:center}
.st-th{height:38px;background:var(--st-fill);font-size:12px;font-weight:600;color:var(--st-l2)}
.st-tr{min-height:48px;border-top:1px solid var(--st-sep);font-size:14px}
.st-th:first-child,.st-tr>:first-child{text-align:left}
.st-tick{color:var(--st-green);font-weight:700}
.st-dash{color:var(--st-l3)}
.st-row2{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;border:0;border-top:1px solid var(--st-sep);background:var(--st-card);padding:8px 16px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.st-row2:first-child{border-top:0}
.st-row2-b{flex:1 1 auto;min-width:0}
.st-row2-t{display:block;font-size:15px;font-weight:600;line-height:1.25}
.st-row2-s{display:block;margin-top:1px;font-size:12.5px;line-height:1.25;color:var(--st-l2)}
.st-sheetlist{border-radius:18px;background:var(--st-card);overflow:hidden}
.st-flagrow{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;border:0;border-top:1px solid var(--st-sep);background:var(--st-card);padding:6px 16px;text-align:left;font:inherit;color:inherit}
.st-flagrow:first-child{border-top:0}
.st-flag-t{flex:1 1 auto;min-width:0;font-size:15px;font-weight:500}
.st-flag-s{display:block;margin-top:1px;font-size:11.5px;color:var(--st-l2)}
.st-kv{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:46px;padding:0 16px;border-top:1px solid var(--st-sep);font-size:15px}
.st-kv:first-child{border-top:0}
.st-kv-l{color:var(--st-l2)}
.st-kv-v{font-weight:500;text-align:right}
.st-kvbox{margin:10px 16px 0;border-radius:20px;background:var(--st-card);overflow:hidden;box-shadow:0 0 0 1px var(--st-sep)}
.st-tag{display:inline-flex;border-radius:999px;padding:2px 8px;font-size:10.5px;font-weight:700;letter-spacing:0.03em;text-transform:uppercase}
.st-tag.red{background:rgba(255,59,48,.14);color:var(--st-red)}
.st-tag.orange{background:rgba(255,149,0,.18);color:#c77700}
.st-tag.green{background:rgba(52,199,89,.16);color:#1e8f45}
.st-tag.blue{background:rgba(10,132,255,.15);color:var(--st-blue)}
.st-tag.gray{background:var(--st-fill);color:var(--st-l2)}
html.dark .st-tag.orange{color:#ffb340}
html.dark .st-tag.green{color:#4cd97c}
.st-sec-h{padding:18px 20px 8px;font-size:12px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:var(--st-l2)}
.st-subhead{padding:14px 20px 4px;font-size:13px;color:var(--st-l2)}
.st-muted{color:var(--st-l2);font-size:13px;line-height:1.35}
.st-big{font-size:26px;font-weight:700;letter-spacing:-0.02em}
.st-center{text-align:center}
.st-pad{padding:0 16px}
.st-scroll{padding-bottom:96px}
.st-scrim-static{position:fixed;inset:0;z-index:59;background:rgba(0,0,0,0.4)}
.st-code{width:44px;height:52px;border:0;border-radius:14px;background:var(--st-fill);color:var(--st-ink);font:inherit;font-size:22px;font-weight:700;text-align:center;outline:0}
.st-code.on{background:var(--st-card);box-shadow:0 0 0 2px var(--st-green)}
.st-dot{width:8px;height:8px;flex:0 0 8px;border-radius:999px;background:var(--st-green)}
.st-rows{margin-left:16px;margin-right:16px;border-radius:22px;background:var(--st-card);overflow:hidden}
.st-group .st-rows{margin-left:0;margin-right:0}
.st-row{display:flex;width:100%;min-height:52px;align-items:center;gap:12px;border:0;border-top:1px solid var(--st-sep);
background:transparent;padding:8px 16px;text-align:left;font:inherit;color:inherit;cursor:pointer;
transition:background-color ${DUR.quick}ms ${EASE.standard}}
.st-row:first-child{border-top:0}
.st-row.st-static{cursor:default}
.st-row-main{display:flex;flex:1 1 auto;min-width:0;min-height:44px;align-items:center;gap:12px;padding:0;border:0;
background:none;font:inherit;color:inherit;text-align:left;cursor:pointer}
span.st-row-main{cursor:inherit}
.st-ico{display:flex;height:30px;width:30px;flex:0 0 30px;align-items:center;justify-content:center;border-radius:8px;color:#fff}
.st-ico svg{width:18px;height:18px}
.st-av{display:inline-flex;flex:0 0 auto;align-items:center;justify-content:center;border-radius:999px;color:#fff;
font-weight:700;letter-spacing:0}
.st-row-b{min-width:0;flex:1 1 auto}
.st-row-t{font-size:17px;line-height:1.25;color:var(--st-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.st-row-t.danger{color:var(--st-red)}
.st-row-s{font-size:13px;line-height:1.25;color:var(--st-l2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.st-row-r{display:flex;align-items:center;gap:8px;font-size:17px;color:var(--st-l2);white-space:nowrap}
.st-chev{flex:0 0 auto;margin-right:-4px;color:var(--st-l3);width:18px;height:18px}
.st-card{margin:4px 16px 0;border-radius:22px;background:var(--st-card);padding:16px;box-shadow:0 0 0 1px var(--st-line-ring,var(--st-sep))}
.st-card-title{margin-top:6px;font-size:21px;font-weight:700;line-height:1.15;letter-spacing:-0.02em}
.st-emg-msg{display:block;width:100%;margin:6px 0 0;border:0;outline:0;background:transparent;color:inherit;padding:0;font:inherit;font-size:21px;font-weight:700;line-height:1.15;letter-spacing:-0.02em;resize:none;overflow:hidden}
.st-card-sub{margin-top:2px;font-size:14px;line-height:1.3;color:var(--st-l2)}
.st-quote{margin:12px 16px 0;border-radius:18px;background:var(--st-fill);padding:14px;font-size:15px;line-height:1.3}
.st-quote-w{margin-bottom:4px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--st-l2)}
.st-note{margin:12px 16px 0;border-radius:16px;padding:12px 14px;font-size:13.5px;line-height:1.3}
.st-note.gold{background:rgba(245,163,0,0.12);color:var(--gold-ink)}
.st-note.indigo{background:rgba(88,86,214,0.12);color:var(--st-indigo)}
html.dark .st-note.indigo{color:#a5a3ff}
.st-note.fill{background:var(--st-fill);color:var(--st-l2)}
.st-badge{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:700;
line-height:1.4;text-transform:uppercase;letter-spacing:0.03em;width:fit-content}
.st-badge.acc{background:var(--st-acc-soft);color:var(--st-acc)}
.st-badge.gold{background:rgba(245,163,0,0.2);color:var(--gold-ink)}
.st-badge.red{background:rgba(255,59,48,0.15);color:var(--st-red)}
.st-badge.indigo{background:rgba(88,86,214,0.15);color:var(--st-indigo)}
.st-badge.gray{background:var(--st-fill);color:var(--st-l2)}
.st-badge.blue{background:rgba(10,132,255,0.15);color:var(--st-blue)}
.st-badge.pink{background:rgba(255,45,85,0.15);color:var(--st-pink)}
.st-foot{display:flex;flex-direction:column;gap:10px;margin-top:auto;padding:24px 20px calc(34px + env(safe-area-inset-bottom,0px))}
.st-page.st-tab .st-foot{padding-bottom:calc(112px + env(safe-area-inset-bottom,0px))}
.st-btn{position:relative;display:flex;width:100%;align-items:center;justify-content:center;gap:8px;border:0;
border-radius:999px;height:52px;padding:0 24px;font:inherit;font-size:17px;font-weight:600;cursor:pointer;
transition:transform ${ST17_TIMING.tapPress}ms ${EASE.standard},opacity ${DUR.quick}ms ${EASE.standard}}
.st-btn:disabled{opacity:0.45;cursor:default}
.st-btn svg{width:20px;height:20px;flex:0 0 auto}
.st-btn.fill{background:var(--st-acc-fill);color:var(--st-on-acc)}
.st-btn.tint{background:var(--st-acc-soft);color:var(--st-acc)}
.st-btn.gray{background:var(--st-fill);color:var(--st-ink)}
.st-btn.plain{background:transparent;color:var(--st-acc)}
.st-btn.danger{background:var(--st-fill);color:var(--st-red)}
.st-btn.dangerFill{background:var(--st-red);color:#fff}
.st-btn.md{height:44px;font-size:16px;padding:0 20px}
.st-btn.sm{width:fit-content;flex:0 0 auto;height:32px;font-size:14px;padding:0 16px}
.st-btn.sm::after{content:"";position:absolute;inset:-6px}
.st-btn.sm svg{width:15px;height:15px}
.st-toggle{position:relative;display:inline-flex;flex:0 0 auto;width:51px;height:31px;border:0;border-radius:999px;
padding:0;background:var(--st-fill2);cursor:pointer;transition:background-color ${DUR.quick}ms ${EASE.standard}}
.st-toggle.on{background:var(--st-green)}
.st-toggle:disabled{opacity:0.5}
.st-toggle::after{content:"";position:absolute;inset:-7px -4px}
.st-toggle-k{position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:999px;background:#fff;
box-shadow:0 1px 3px rgba(0,0,0,0.25);transition:transform ${DUR.quick}ms ${EASE.standard}}
.st-toggle.on .st-toggle-k{transform:translateX(20px)}
.st-chip{display:inline-flex;height:34px;align-items:center;gap:6px;border:0;border-radius:999px;padding:0 14px;
background:var(--st-fill);color:var(--st-ink);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.st-chip.on{background:var(--st-ink);color:var(--st-bg)}
.st-seg{display:flex;height:34px;border-radius:999px;background:var(--st-fill);padding:3px}
.st-seg-i{display:flex;flex:1 1 0;align-items:center;justify-content:center;border:0;border-radius:999px;
background:transparent;color:var(--st-l2);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.st-seg-i.on{background:var(--st-card);color:var(--st-ink);box-shadow:0 1px 2px rgba(0,0,0,0.12)}
.st-field-label{margin-bottom:6px;padding:0 4px;font-size:13px;font-weight:600;color:var(--st-l2)}
.st-field{display:flex;height:54px;align-items:center;gap:12px;border-radius:16px;background:var(--st-fill);padding:0 16px;
font-size:17px;color:var(--st-ink)}
.st-field.focus{background:var(--st-card);box-shadow:0 0 0 2px var(--st-acc)}
.st-field svg{width:20px;height:20px;flex:0 0 auto;color:var(--st-l2)}
.st-field-v{min-width:0;flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.st-caret{display:inline-block;margin-left:1px;height:20px;width:2px;transform:translateY(4px);background:var(--st-acc)}
.st-area{min-height:110px;border-radius:16px;background:var(--st-card);padding:14px;font-size:16px;line-height:1.3;
box-shadow:0 0 0 2px var(--st-acc);width:100%;border:0;resize:none;font-family:inherit;color:var(--st-ink)}
.st-progress{position:relative;height:6px;border-radius:999px;background:var(--st-fill);overflow:hidden}
.st-progress > i,.st-progress .st-bar-fill{display:block;height:100%;border-radius:999px;background:var(--st-acc);transform-origin:left center}
.st-hero{display:flex;align-items:center;gap:12px;margin:0 16px;border-radius:24px;padding:16px;
background:var(--brand-glow);color:#fff;border:0;font:inherit;text-align:left;width:calc(100% - 32px);cursor:pointer}
.st-hero-ico{display:flex;height:48px;width:48px;flex:0 0 48px;align-items:center;justify-content:center;border-radius:16px;background:rgba(255,255,255,0.2)}
.st-hero-ico svg{width:26px;height:26px}
.st-hero-t{font-size:18px;font-weight:700;line-height:1.2}
.st-hero-s{font-size:13px;line-height:1.25;color:rgba(255,255,255,0.8)}
.st-rolecard{display:flex;width:100%;align-items:center;gap:12px;border:0;border-radius:22px;background:var(--st-fill);
padding:14px;text-align:left;font:inherit;color:inherit;cursor:pointer;
transition:transform ${ST17_TIMING.tapPress}ms ${EASE.standard}}
.st-role-ico{display:flex;height:48px;width:48px;flex:0 0 48px;align-items:center;justify-content:center;border-radius:15px;color:#fff}
.st-role-ico svg{width:24px;height:24px}
.st-role-t{font-size:17px;font-weight:600;line-height:1.25}
.st-role-s{font-size:13px;line-height:1.25;color:var(--st-l2)}
.st-rolecard-off{opacity:0.55;cursor:default}
.st-rolecard-off:active{background:var(--st-fill);transform:none}
.st-role-off{margin-top:4px;font-size:13px;font-weight:600;line-height:1.25;color:var(--st-l2)}
.st-stats{display:flex;gap:10px;padding:0 16px}
.st-stat{flex:1 1 0;border-radius:20px;background:var(--st-fill);padding:14px}
.st-stat-v{font-size:24px;font-weight:700;letter-spacing:-0.03em;line-height:1.15}
.st-stat-l{font-size:12px;color:var(--st-l2)}
.st-steps{margin:12px 16px 0;border-radius:22px;background:var(--st-card);padding:16px;display:flex;flex-direction:column;gap:12px}
.st-step{display:flex;align-items:center;gap:12px}
.st-step-d{display:flex;height:24px;width:24px;flex:0 0 24px;align-items:center;justify-content:center;border-radius:999px;
box-shadow:inset 0 0 0 2px var(--st-l3);color:#fff}
.st-step-d.on{background:var(--st-acc-fill);box-shadow:none;color:var(--st-on-acc)}
.st-step-t{font-size:15px;font-weight:600}
.st-step-s{font-size:12.5px;color:var(--st-l2)}
.st-bar{position:relative;display:flex;height:42px;align-items:center;overflow:hidden;border-radius:14px;background:var(--st-fill);
padding:0 14px;font-size:15px;font-weight:600}
.st-bar-fill{position:absolute;top:0;bottom:0;left:0;background:var(--st-acc-soft);transform-origin:left center}
.st-bar-t{position:relative;flex:1 1 auto}
.st-bar-v{position:relative}
.st-pollbar{position:relative;height:56px;overflow:hidden;border-radius:18px;background:var(--st-fill)}
.st-pollbar-fill{position:absolute;top:0;bottom:0;left:0;opacity:0.3;transform-origin:left center}
.st-pollbar-t{position:relative;display:flex;height:100%;align-items:center;justify-content:space-between;padding:0 16px;
font-size:17px;font-weight:600}
.st-poll-q{padding:8px 20px 0;font-size:24px;font-weight:700;line-height:1.18;letter-spacing:-0.02em}
.st-poll-body{margin-top:20px;padding:0 16px;display:flex;flex-direction:column;gap:12px}
.st-poll-foot{margin-top:12px;text-align:center;font-size:13px;color:var(--st-l2)}
.st-fact-note{margin:12px 16px 0;border-radius:16px;padding:12px 14px;font-size:13.5px;line-height:1.3}
.st-file-preview{margin-top:12px;height:180px;border-radius:14px;background:var(--st-fill);position:relative;overflow:hidden}
.st-readcard{margin:4px 16px 0;border-radius:24px;background:var(--st-fill);padding:16px}
.st-read-num{font-size:34px;font-weight:700;line-height:1.05}
.st-read-den{font-size:18px;font-weight:400;color:var(--st-l2)}
.st-read-pct{font-size:22px;font-weight:700;color:var(--st-acc)}
.st-read-l{font-size:13px;color:var(--st-l2)}
.st-answer{margin:0 16px 10px;border-radius:20px;background:var(--st-card);padding:14px;box-shadow:0 0 0 1px var(--st-sep)}
.st-answer-h{display:flex;align-items:center;gap:8px}
.st-answer-n{font-size:14px;font-weight:600}
.st-answer-b{margin-top:8px;font-size:15px;line-height:1.3}
.st-answer-m{margin-top:4px;font-size:12px;color:var(--st-l2)}
.st-answer-a{display:flex;gap:8px;margin-top:10px}
.st-answer-note{margin-top:8px;border-radius:12px;background:var(--st-fill);padding:8px 10px;font-size:13px;color:var(--st-l2)}
.st-sheet-wrap{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center}
.st-scrim{position:absolute;inset:0;background:rgba(0,0,0,0.4);border:0;padding:0;cursor:pointer}
.st-sheet{position:relative;width:100%;max-width:520px;background:var(--st-bg);color:var(--st-ink);
border-radius:40px 40px 0 0;padding:8px 0 calc(24px + env(safe-area-inset-bottom,0px));max-height:82dvh;overflow:auto;
animation:st-sheet-in ${ST17_TIMING.sheet}ms ${EASE.ios} 1 both}
.st-sheet.st-sheet-tall{min-height:520px}
.st-toggle-row{margin-top:12px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 20px;font-size:15px;color:var(--st-ink)}
.st-sheet-grab{width:38px;height:5px;border-radius:999px;background:var(--st-l3);margin:0 auto 6px}
.st-sheet-h{position:relative;display:flex;height:50px;align-items:center;justify-content:center}
.st-sheet-t{font-size:17px;font-weight:600}
.st-sheet-x{position:absolute;right:16px;display:flex;height:32px;width:32px;align-items:center;justify-content:center;
border:0;border-radius:999px;background:var(--st-fill);color:var(--st-ink);cursor:pointer}
.st-sheet-body{padding:0 20px}
.st-sheet-close{position:absolute;inset:-6px}
.st-modal-wrap{position:fixed;inset:0;z-index:65;display:flex;align-items:center;justify-content:center;padding:24px}
.st-modal{position:relative;width:290px;border-radius:30px;background:var(--st-card);padding:24px 20px;text-align:center;
box-shadow:0 12px 40px rgba(0,0,0,0.3);animation:st-modal-in ${ST17_TIMING.modal}ms ${EASE.standard} 1 both}
.st-modal-t{font-size:17px;font-weight:600}
.st-modal-m{margin-top:4px;font-size:14px;line-height:1.3;color:var(--st-ink)}
.st-modal-a{display:flex;flex-direction:column;gap:8px;margin-top:18px}
.st-sheet-field{display:flex;height:48px;align-items:center;border-radius:14px;background:var(--st-fill);padding:0 14px;
font-size:16px;color:var(--st-ink);width:100%;border:0;font-family:inherit}
.st-sheet-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid var(--st-sep);font-size:15px}
.st-sheet-row:first-child{border-top:0}
.st-chips{display:flex;flex-wrap:wrap;gap:8px}
.st-stamp{position:absolute;right:14px;top:14px;display:flex;height:34px;width:34px;align-items:center;justify-content:center;
border-radius:999px;background:var(--st-acc-fill);color:var(--st-on-acc);animation:st-stamp-pop ${ST17_TIMING.stamp}ms ${EASE.standard} 1 both}
.st-stamp svg{width:18px;height:18px}
.st-m-stamp-check{stroke-dasharray:24;stroke-dashoffset:0}
.st-history{margin:12px 16px 0;border-radius:16px;background:var(--st-card);box-shadow:0 0 0 1px var(--st-sep);overflow:hidden}
.st-history-sum{display:flex;min-height:44px;cursor:pointer;align-items:center;gap:8px;padding:0 14px;font-size:14px;
font-weight:600;color:var(--st-l2);list-style:none}
.st-history-sum::-webkit-details-marker{display:none}
.st-history-b{padding:0 14px 12px;font-size:13.5px;line-height:1.35;color:var(--st-l2)}
.st-error{margin:10px 20px 0;border-radius:14px;background:rgba(255,59,48,0.12);color:var(--st-red);padding:10px 12px;
font-size:13px;line-height:1.3}
.st-spacer{height:12px}
@keyframes st-sheet-in{from{transform:translateY(100%)}to{transform:translateY(0)}}
@keyframes st-modal-in{from{transform:scale(0.94);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes st-stamp-pop{0%{transform:scale(1.35);opacity:0}60%{opacity:1}100%{transform:scale(1);opacity:1}}
@keyframes st-fade-in{from{opacity:0}to{opacity:1}}
.st-pane.st-still-enter{animation:st-fade-in ${ST17_TIMING.still}ms ${EASE.standard} 1 both}
.st-press:active{transform:scale(${GESTURE.pressScale})}
.st-row:active,.st-rolecard:active{background:var(--st-fill2)}
@media (prefers-reduced-motion: reduce){
.st-press:active,.st-btn:active,.st-rolecard:active{transform:none}
.st-row:active,.st-rolecard:active{background:transparent}
.st-sheet,.st-modal,.st-stamp,.st-pane.st-still-enter{animation:st-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
.st-btn,.st-toggle,.st-toggle-k,.st-row{transition:none}
}
html[data-reduce-motion="true"] .st-press:active,
html[data-reduce-motion="true"] .st-btn:active,
html[data-reduce-motion="true"] .st-rolecard:active{transform:none}
html[data-reduce-motion="true"] .st-sheet,
html[data-reduce-motion="true"] .st-modal,
html[data-reduce-motion="true"] .st-stamp,
html[data-reduce-motion="true"] .st-pane.st-still-enter{animation:st-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
html[data-reduce-motion="true"] .st-btn,
html[data-reduce-motion="true"] .st-toggle,
html[data-reduce-motion="true"] .st-toggle-k,
html[data-reduce-motion="true"] .st-row{transition:none}

/* Chapter 17 additions */
.st-gap{margin-top:24px}
.st-signout-row{width:100%;border:0;background:none;color:var(--st-red);font:inherit;font-size:15px;font-weight:600;padding:16px 20px;text-align:left}
.st-row-link{color:var(--st-green);font-size:14px;font-weight:600}
.st-danger-t{color:var(--st-red);font-weight:600}
.st-icon-btn{border:0;background:none;display:flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0}
.st-qr{width:104px;height:104px;flex:0 0 104px;border-radius:12px;background:
linear-gradient(#111 25%,transparent 25%,transparent 40%,#111 40%,#111 55%,transparent 55%,transparent 70%,#111 70%) 0 0/24px 24px,
#fff;box-shadow:0 0 0 1px var(--st-sep)}
.st-qr-i{display:block;width:34px;height:34px;margin:35px;background:#fff;outline:5px solid #111;outline-offset:-4px}
.st-step-t{font-size:14px;font-weight:700}
.st-codes{display:flex;gap:8px;margin-top:12px;justify-content:space-between}
.st-code{width:44px;height:52px;border-radius:14px;background:var(--st-fill);display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700}
.st-spare{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
.st-spare-i{border-radius:12px;background:var(--st-fill);padding:10px 12px;font-size:12px;font-weight:600;color:var(--st-l2);letter-spacing:0.03em}
.st-pill-btn{border:0;border-radius:999px;background:var(--st-fill);color:var(--st-ink);font:inherit;font-size:13px;font-weight:600;padding:0 14px;min-height:34px;display:inline-flex;align-items:center}
.st-spin{display:inline-block;width:14px;height:14px;border-radius:999px;border:2px solid rgba(0,0,0,.15);border-top-color:var(--st-green);animation:st-spin 320ms linear 1 both}
@keyframes st-spin{to{transform:rotate(180deg)}}
.st-ready-card{margin-top:14px;padding:14px;border-radius:18px;background:rgba(52,199,89,.14)}
.st-dim{position:relative;background:var(--st-bg)}
.st-mock-feed{min-height:100dvh;padding-top:6px}
.st-anon-card{margin:14px 16px 0;padding:14px;border-radius:18px;color:#fff;background:linear-gradient(160deg,#3b2a8c,#1c1440);min-height:140px}
.st-sheet-opts{border-radius:16px;overflow:hidden}
.st-days{display:flex;gap:6px;padding:12px 16px 0;justify-content:space-between}
.st-day{flex:1 1 0;max-width:44px;height:44px;border:0;border-radius:999px;background:var(--st-fill);color:var(--st-ink);font:inherit;font-size:13px;font-weight:600}
.st-day.on{background:#1e8f55;color:#fff}
.st-theme-row{display:flex;gap:10px;padding:10px 16px 0}
.st-theme-btn{flex:1;border:0;background:none;padding:0;display:flex;flex-direction:column;align-items:center;gap:4px}
.st-theme-card{display:block;width:100%;height:88px;border-radius:12px;background:#fff;box-shadow:0 0 0 1px var(--st-sep)}
.st-theme-card.on{box-shadow:0 0 0 2px #1e8f55}
.st-theme-card.dark{background:#000}
.st-theme-card.auto{background:linear-gradient(90deg,#fff 50%,#111 50%);overflow:hidden;position:relative}
.st-theme-l{font-size:11px;color:var(--st-l2);font-weight:600}
.st-swatches{display:flex;gap:10px;padding:6px 16px 0}
.st-swatch{width:30px;height:30px;min-width:30px;border:0;border-radius:999px;padding:0}
.st-swatch.on{outline:2px solid var(--st-ink);outline-offset:2px}
.st-slider{flex:1;accent-color:#1e8f55}
.st-preview-card{margin:18px 16px 0;border-radius:16px;background:var(--st-fill);padding:12px 14px;box-shadow:0 0 0 1px var(--st-sep)}
.st-saver-card{margin:14px 16px 0;border-radius:18px;background:rgba(52,199,89,.14);padding:14px}
.st-static-row{border-top:1px solid var(--st-sep)}
.st-link-btn{border:0;background:none;padding:0 4px;font:inherit;color:var(--st-acc);display:inline-flex;align-items:center;justify-content:center}
.st-empty-note{padding:30px 20px;text-align:center;color:var(--st-l2)}
.st-center-hero{display:flex;flex-direction:column;align-items:center;text-align:center;padding:28px 26px 0}
.st-hero-ico{width:64px;height:64px;border-radius:18px;display:flex;align-items:center;justify-content:center;color:#fff;margin-bottom:14px}
.st-hero-t{font-size:22px;font-weight:700;letter-spacing:-0.01em}
.st-hero-s{margin-top:7px;font-size:14px;line-height:1.35;color:var(--st-l2);max-width:290px}
.st-steps{padding:8px 16px 0;display:flex;flex-direction:column;gap:14px}
.st-step{display:flex;gap:12px;align-items:flex-start}
.st-step-ico{width:30px;height:30px;border-radius:10px;background:var(--st-fill);display:flex;align-items:center;justify-content:center;flex:none;color:var(--st-l2)}
.st-step .st-step-t{display:block}
.st-step-s{display:block;margin-top:2px;font-size:12px;line-height:1.3;color:var(--st-l2)}
.st-strikes-row{display:flex;justify-content:center;gap:10px;margin-top:16px}
.st-strike-tile{width:44px;height:44px;border-radius:14px;background:var(--st-fill);display:flex;align-items:center;justify-content:center;font-weight:700;color:var(--st-l2)}
.st-strike-tile.on{background:#fff0d9;color:#9a5b00}
.st-textarea{display:block;width:100%;min-height:110px;border:0;border-radius:16px;background:var(--st-fill);padding:12px 14px;font:inherit;font-size:14px;line-height:1.35;color:var(--st-ink);resize:none;outline:0}
.st-verify-step{display:flex;gap:12px;align-items:flex-start;padding:10px 0}
.st-verify-step .st-row2-t,.st-verify-step .st-row2-s{display:block}
.st-refused{margin-top:12px;padding:12px;border-radius:14px;background:rgba(255,59,48,.12);color:var(--st-red)}
.st-choice{border:0;border-radius:999px;background:var(--st-fill);color:var(--st-ink);font:inherit;font-size:13px;font-weight:600;padding:0 16px;min-height:38px}
.st-choice.on{background:#1e8f55;color:#fff}
.st-input-box{display:flex;align-items:center;gap:8px;min-height:46px;border:0;border-radius:12px;background:var(--st-fill);padding:0 12px;font:inherit;font-size:14px;color:var(--st-ink);width:100%;text-align:left}
.st-input-edit{outline:0}
.st-focus-green{box-shadow:0 0 0 2px var(--st-green)}
.st-mistakes{padding:8px 14px 0;display:flex;flex-direction:column;gap:10px}
.st-mistake{border-radius:14px;background:var(--st-card);box-shadow:0 0 0 1px var(--st-sep),0 1px 3px rgba(0,0,0,.06);padding:10px 11px}
.st-mistake-h{display:flex;align-items:center;gap:8px;font-weight:700;font-size:12px;margin-bottom:3px}
.st-mistake-h .st-ico{width:24px;height:24px;border-radius:7px}
.st-lockrow{font-size:10px;color:var(--st-l2);margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.st-diag{margin-top:10px;border-radius:10px;background:var(--st-fill);padding:8px 10px;font-size:11px;color:var(--st-l2)}
.st-about-logo{width:56px;height:56px;border-radius:15px;background:linear-gradient(135deg,#1fa855,#0c6e3a);display:flex;align-items:center;justify-content:center}
.st-about-ring{width:26px;height:26px;border-radius:999px;border:4px solid rgba(255,255,255,.92)}
.st-independence{margin:14px 16px 0;border-radius:16px;background:var(--st-fill);padding:12px 14px}
.st-nav-ico{border:0;background:none;color:var(--st-green);display:flex;align-items:center;justify-content:center;min-width:44px;min-height:44px}
.st-nav-save{border:0;background:none;color:var(--st-green);font:inherit;font-size:15px;font-weight:600;min-height:44px;padding:0 4px}
.st-doc{padding:8px 20px 24px}
.st-doc h2{font-size:17px;font-weight:700;margin:16px 0 6px}
.st-doc p{font-size:13px;line-height:1.45;color:var(--st-l2);margin:0}
.st-dim-page{filter:brightness(.72)}
.st-alert-wrap{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 46px}
.st-alert{width:100%;max-width:280px;border-radius:18px;background:var(--st-card);overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,.3)}
.st-alert-t{padding:18px 16px 0;text-align:center;font-size:16px;font-weight:700}
.st-alert-m{padding:4px 16px 14px;text-align:center;font-size:12px;color:var(--st-l2)}
.st-alert-a{display:flex;border-top:1px solid var(--st-sep)}
.st-alert-btn{flex:1;border:0;background:none;font:inherit;font-size:15px;font-weight:500;min-height:46px;border-left:1px solid var(--st-sep)}
.st-alert-btn:first-child{border-left:0}
.st-reasons{border-radius:14px;background:var(--st-fill);padding-bottom:6px}
.st-reason{display:flex;align-items:center;gap:8px;width:100%;border:0;background:none;padding:0 12px;text-align:left;color:var(--st-ink);font:inherit}
.st-reason-radio{width:18px;height:18px;border-radius:999px;border:2px solid var(--st-l3);flex:none}
.st-reason-radio.on{border-color:#1e8f55;background:#1e8f55;box-shadow:inset 0 0 0 2px var(--st-fill)}
.st-keyboard{margin-top:auto;background:#d1d3d9;padding:8px 4px 10px;display:flex;flex-direction:column;gap:6px}
.st-kb-row{display:flex;gap:4px;justify-content:center}
.st-kb-key{flex:1;max-width:32px;height:34px;border-radius:5px;background:#fff;display:flex;align-items:center;justify-content:center;font-size:12px;box-shadow:0 1px 0 rgba(0,0,0,.3)}
.st-kb-key.wide{max-width:150px;flex:4}
.st-kb-key.go{max-width:44px;background:#1e8f55;color:#fff}
`;
