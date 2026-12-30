/**
 * Chapter 18 · «System States» — the motion pack, wired (Book rows 569–624).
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
 *   * `ST18_MOTION_CSS` is injected by `StaffView` in its own lazy chunk, never the shared
 *     stylesheet (which sits at 41.7 KB of its 42.0 KB cap). It carries the whole chapter's
 *     surfaces AND its motion: the stylesheet budget cannot pay for a chapter's worth of rules,
 *     so the layout rules live beside the motion rules under `.sn-root`, and chapter 18 adds
 *     zero bytes to the CSS budget.
 *   * `st18Route` runs the page transition with the Web Animations API. `fill: 'none'` returns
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
  STATE18_SCREEN_IDS,
  STATE18_TAB_SCREENS,
  STATE18_STILL_SCREENS,
  STATE18_PARENT,
  isState18ScreenId,
  readState18Door,
  type State18ScreenId,
} from './stateDoor';

export {
  STATE18_SCREEN_IDS,
  STATE18_TAB_SCREENS,
  STATE18_STILL_SCREENS,
  STATE18_PARENT,
  isState18ScreenId,
  readState18Door,
};
export type { State18ScreenId };

/** The chapter's own numbers, named so no rule below carries a loose literal. */
export const ST18_TIMING = {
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
export function st18Route(
  el: HTMLElement | null,
  kind: 'push' | 'still' | 'pop' = 'push',
): number {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !el?.animate) return 0;
  const reduce = shouldReduceMotion();
  const still = kind === 'still';
  if (reduce || still) {
    const ms = still ? ST18_TIMING.still : 160;
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: EASE.standard, fill: 'none' });
    return ms;
  }
  const from = kind === 'pop' ? '-30%' : '100%';
  el.animate(
    [{ transform: `translateX(${from})` }, { transform: 'translateX(0%)' }],
    { duration: ST18_TIMING.push, easing: EASE.ios, fill: 'none' },
  );
  return ST18_TIMING.push;
}

/**
 * The whole chapter's surfaces and its motion, in one injected string.
 * Colour roles read the app's own tokens so light and dark come from the same rules.
 */
export const ST18_MOTION_CSS = `
.sn-root{
--sn-bg:var(--bg);--sn-card:var(--surface);--sn-fill:var(--fill);--sn-fill2:var(--fill-2);
--sn-ink:var(--ink);--sn-l2:var(--ink-2);--sn-l3:var(--ink-3);--sn-sep:var(--line);
--sn-acc:var(--brand);--sn-acc-soft:var(--tint-bg);--sn-acc-fill:var(--brand-fill);--sn-on-acc:var(--on-brand);
--sn-red:var(--coral);--sn-blue:var(--sky);--sn-orange:#ff9500;--sn-green:#34c759;--sn-gold:var(--gold);
--sn-indigo:#5856d6;--sn-purple:#af52de;--sn-pink:#ff2d55;--sn-teal:#19a7b8;
--sn-ios:cubic-bezier(0.32, 0.72, 0, 1);--sn-standard:cubic-bezier(0.2, 0, 0, 1);
--sn-exit:cubic-bezier(0.3, 0, 0.8, 0.15);
position:relative;width:100%;min-height:100dvh;background:var(--sn-bg);color:var(--sn-ink);
font-family:var(--font-sans);letter-spacing:-0.012em;-webkit-font-smoothing:antialiased;overflow-x:hidden;
}
html.dark .sn-root{--sn-orange:#ff9f0a;--sn-green:#30d158;--sn-red:#ff453a;--sn-blue:#0a84ff;--sn-teal:#19a7b8}
.sn-root *{box-sizing:border-box}
.sn-page{display:flex;flex-direction:column;width:100%;max-width:720px;margin:0 auto;min-height:100dvh;
padding-top:env(safe-area-inset-top,0px);}
.sn-pane{display:flex;flex-direction:column;flex:1 1 auto;min-height:100dvh}
.sn-nav{position:relative;display:flex;height:48px;flex:0 0 48px;align-items:center;justify-content:space-between;padding:0 16px}
.sn-nav-l{position:relative;z-index:2;display:flex;min-width:70px;align-items:center;justify-content:flex-start}
.sn-nav-r{position:relative;z-index:2;display:flex;min-width:70px;align-items:center;justify-content:flex-end;gap:12px}
.sn-nav-c{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;text-align:center;pointer-events:none}
.sn-nav-t{font-size:17px;font-weight:600;line-height:1.15;color:var(--sn-ink)}
.sn-nav-s{font-size:12px;line-height:1.2;color:var(--sn-l2)}
.sn-back{display:flex;align-items:center;justify-content:flex-start;min-height:44px;min-width:44px;margin-left:-11px;
border:0;background:none;padding:0 4px;color:var(--sn-acc);font:inherit;font-size:17px;cursor:pointer}
.sn-back svg{margin-left:-6px}
.sn-text-btn{display:inline-flex;align-items:center;min-height:44px;border:0;background:none;padding:0 2px;
color:var(--sn-acc);font:inherit;font-size:17px;cursor:pointer}
.sn-large{display:flex;align-items:flex-end;justify-content:space-between;padding:4px 20px 8px}
.sn-large-t{font-size:34px;font-weight:700;line-height:1.1;letter-spacing:-0.03em;color:var(--sn-ink)}
.sn-large-s{margin-top:2px;font-size:15px;color:var(--sn-l2)}
.sn-head{margin-top:8px;padding:0 24px}
.sn-head-t{font-size:32px;font-weight:700;line-height:1.1;letter-spacing:-0.03em}
.sn-head-s{margin-top:8px;font-size:16px;line-height:1.3;color:var(--sn-l2)}
.sn-cap{padding:20px 24px 6px;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:var(--sn-l2)}
.sn-group{margin-top:24px;padding:0 16px}
.sn-group-h{padding:0 16px 6px;font-size:13px;line-height:1.2;color:var(--sn-l2);text-transform:uppercase;letter-spacing:0.04em}
.sn-search{display:flex;height:44px;align-items:center;gap:8px;margin:4px 16px 0;border-radius:14px;background:var(--sn-fill);padding:0 12px;color:var(--sn-l2)}
.sn-search svg{flex:0 0 auto}
.sn-search input{flex:1 1 auto;min-width:0;border:0;background:transparent;color:var(--sn-ink);font:inherit;font-size:15px;outline:0}
.sn-checkdot{display:inline-flex;height:24px;width:24px;flex:0 0 24px;align-items:center;justify-content:center;border-radius:999px;border:2px solid var(--sn-l3);color:#fff}
.sn-checkdot.on{border-color:var(--sn-green);background:var(--sn-green)}
.sn-radio{display:inline-flex;height:26px;width:26px;flex:0 0 26px;align-items:center;justify-content:center;border-radius:999px;border:2px solid var(--sn-l3);color:#fff}
.sn-radio.on{border-color:var(--sn-green);background:var(--sn-green)}
.sn-progress{display:flex;width:100%;overflow:hidden;border-radius:999px;background:var(--sn-fill)}
.sn-progress-i{display:block;height:100%;border-radius:999px;background:var(--sn-green)}
.sn-progress-i.red{background:var(--sn-red)}.sn-progress-i.blue{background:var(--sn-blue)}.sn-progress-i.orange{background:var(--sn-orange)}
.sn-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:0 16px}
.sn-tile{display:flex;flex-direction:column;align-items:flex-start;gap:8px;border:0;border-radius:20px;background:var(--sn-fill);padding:12px;text-align:left;font:inherit;color:inherit;cursor:pointer;position:relative}
.sn-tile-ico{display:flex;height:36px;width:36px;align-items:center;justify-content:center;border-radius:11px;color:#fff}
.sn-tile-ico svg{width:20px;height:20px}
.sn-tile-t{font-size:14px;font-weight:600;line-height:1.15}
.sn-tile-b{position:absolute;top:10px;right:8px}
.sn-stats4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:0 16px}
.sn-stats4 .sn-stat{padding:10px 8px;border-radius:16px}
.sn-stats4 .sn-stat-v{font-size:20px}
.sn-stats4 .sn-stat-l{font-size:11px}
.sn-listcard{margin:12px 16px 0;border-radius:20px;background:var(--sn-card);overflow:hidden;box-shadow:0 0 0 1px var(--sn-sep)}
.sn-listcard .sn-row{border-radius:0}
.sn-table{margin:8px 16px 0;border-radius:22px;background:var(--sn-card);overflow:hidden;box-shadow:0 0 0 1px var(--sn-sep)}
.sn-th,.sn-tr{display:grid;align-items:center;padding:0 14px;text-align:center}
.sn-th{height:38px;background:var(--sn-fill);font-size:12px;font-weight:600;color:var(--sn-l2)}
.sn-tr{min-height:48px;border-top:1px solid var(--sn-sep);font-size:14px}
.sn-th:first-child,.sn-tr>:first-child{text-align:left}
.sn-tick{color:var(--sn-green);font-weight:700}
.sn-dash{color:var(--sn-l3)}
.sn-row2{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;border:0;border-top:1px solid var(--sn-sep);background:var(--sn-card);padding:8px 16px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.sn-row2:first-child{border-top:0}
.sn-row2-b{flex:1 1 auto;min-width:0}
.sn-row2-t{display:block;font-size:15px;font-weight:600;line-height:1.25}
.sn-row2-s{display:block;margin-top:1px;font-size:12.5px;line-height:1.25;color:var(--sn-l2)}
.sn-sheetlist{border-radius:18px;background:var(--sn-card);overflow:hidden}
.sn-flagrow{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;border:0;border-top:1px solid var(--sn-sep);background:var(--sn-card);padding:6px 16px;text-align:left;font:inherit;color:inherit}
.sn-flagrow:first-child{border-top:0}
.sn-flag-t{flex:1 1 auto;min-width:0;font-size:15px;font-weight:500}
.sn-flag-s{display:block;margin-top:1px;font-size:11.5px;color:var(--sn-l2)}
.sn-kv{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:46px;padding:0 16px;border-top:1px solid var(--sn-sep);font-size:15px}
.sn-kv:first-child{border-top:0}
.sn-kv-l{color:var(--sn-l2)}
.sn-kv-v{font-weight:500;text-align:right}
.sn-kvbox{margin:10px 16px 0;border-radius:20px;background:var(--sn-card);overflow:hidden;box-shadow:0 0 0 1px var(--sn-sep)}
.sn-tag{display:inline-flex;border-radius:999px;padding:2px 8px;font-size:10.5px;font-weight:700;letter-spacing:0.03em;text-transform:uppercase}
.sn-tag.red{background:rgba(255,59,48,.14);color:var(--sn-red)}
.sn-tag.orange{background:rgba(255,149,0,.18);color:#c77700}
.sn-tag.green{background:rgba(52,199,89,.16);color:#1e8f45}
.sn-tag.blue{background:rgba(10,132,255,.15);color:var(--sn-blue)}
.sn-tag.gray{background:var(--sn-fill);color:var(--sn-l2)}
html.dark .sn-tag.orange{color:#ffb340}
html.dark .sn-tag.green{color:#4cd97c}
.sn-sec-h{padding:18px 20px 8px;font-size:12px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:var(--sn-l2)}
.sn-subhead{padding:14px 20px 4px;font-size:13px;color:var(--sn-l2)}
.sn-muted{color:var(--sn-l2);font-size:13px;line-height:1.35}
.sn-big{font-size:26px;font-weight:700;letter-spacing:-0.02em}
.sn-center{text-align:center}
.sn-pad{padding:0 16px}
.sn-scroll{padding-bottom:96px}
.sn-scrim-static{position:fixed;inset:0;z-index:59;background:rgba(0,0,0,0.4)}
.sn-code{width:44px;height:52px;border:0;border-radius:14px;background:var(--sn-fill);color:var(--sn-ink);font:inherit;font-size:22px;font-weight:700;text-align:center;outline:0}
.sn-code.on{background:var(--sn-card);box-shadow:0 0 0 2px var(--sn-green)}
.sn-dot{width:8px;height:8px;flex:0 0 8px;border-radius:999px;background:var(--sn-green)}
.sn-rows{margin-left:16px;margin-right:16px;border-radius:22px;background:var(--sn-card);overflow:hidden}
.sn-group .sn-rows{margin-left:0;margin-right:0}
.sn-row{display:flex;width:100%;min-height:52px;align-items:center;gap:12px;border:0;border-top:1px solid var(--sn-sep);
background:transparent;padding:8px 16px;text-align:left;font:inherit;color:inherit;cursor:pointer;
transition:background-color ${DUR.quick}ms ${EASE.standard}}
.sn-row:first-child{border-top:0}
.sn-row.sn-static{cursor:default}
.sn-row-main{display:flex;flex:1 1 auto;min-width:0;min-height:44px;align-items:center;gap:12px;padding:0;border:0;
background:none;font:inherit;color:inherit;text-align:left;cursor:pointer}
span.sn-row-main{cursor:inherit}
.sn-ico{display:flex;height:30px;width:30px;flex:0 0 30px;align-items:center;justify-content:center;border-radius:8px;color:#fff}
.sn-ico svg{width:18px;height:18px}
.sn-av{display:inline-flex;flex:0 0 auto;align-items:center;justify-content:center;border-radius:999px;color:#fff;
font-weight:700;letter-spacing:0}
.sn-row-b{min-width:0;flex:1 1 auto}
.sn-row-t{font-size:17px;line-height:1.25;color:var(--sn-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sn-row-t.danger{color:var(--sn-red)}
.sn-row-s{font-size:13px;line-height:1.25;color:var(--sn-l2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sn-row-r{display:flex;align-items:center;gap:8px;font-size:17px;color:var(--sn-l2);white-space:nowrap}
.sn-chev{flex:0 0 auto;margin-right:-4px;color:var(--sn-l3);width:18px;height:18px}
.sn-card{margin:4px 16px 0;border-radius:22px;background:var(--sn-card);padding:16px;box-shadow:0 0 0 1px var(--sn-line-ring,var(--sn-sep))}
.sn-card-title{margin-top:6px;font-size:21px;font-weight:700;line-height:1.15;letter-spacing:-0.02em}
.sn-emg-msg{display:block;width:100%;margin:6px 0 0;border:0;outline:0;background:transparent;color:inherit;padding:0;font:inherit;font-size:21px;font-weight:700;line-height:1.15;letter-spacing:-0.02em;resize:none;overflow:hidden}
.sn-card-sub{margin-top:2px;font-size:14px;line-height:1.3;color:var(--sn-l2)}
.sn-quote{margin:12px 16px 0;border-radius:18px;background:var(--sn-fill);padding:14px;font-size:15px;line-height:1.3}
.sn-quote-w{margin-bottom:4px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--sn-l2)}
.sn-note{margin:12px 16px 0;border-radius:16px;padding:12px 14px;font-size:13.5px;line-height:1.3}
.sn-note.gold{background:rgba(245,163,0,0.12);color:var(--gold-ink)}
.sn-note.indigo{background:rgba(88,86,214,0.12);color:var(--sn-indigo)}
html.dark .sn-note.indigo{color:#a5a3ff}
.sn-note.fill{background:var(--sn-fill);color:var(--sn-l2)}
.sn-badge{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:700;
line-height:1.4;text-transform:uppercase;letter-spacing:0.03em;width:fit-content}
.sn-badge.acc{background:var(--sn-acc-soft);color:var(--sn-acc)}
.sn-badge.gold{background:rgba(245,163,0,0.2);color:var(--gold-ink)}
.sn-badge.red{background:rgba(255,59,48,0.15);color:var(--sn-red)}
.sn-badge.indigo{background:rgba(88,86,214,0.15);color:var(--sn-indigo)}
.sn-badge.gray{background:var(--sn-fill);color:var(--sn-l2)}
.sn-badge.blue{background:rgba(10,132,255,0.15);color:var(--sn-blue)}
.sn-badge.pink{background:rgba(255,45,85,0.15);color:var(--sn-pink)}
.sn-foot{display:flex;flex-direction:column;gap:10px;margin-top:auto;padding:24px 20px calc(34px + env(safe-area-inset-bottom,0px))}
.sn-page.sn-tab .sn-foot{padding-bottom:calc(112px + env(safe-area-inset-bottom,0px))}
.sn-btn{position:relative;display:flex;width:100%;align-items:center;justify-content:center;gap:8px;border:0;
border-radius:999px;height:52px;padding:0 24px;font:inherit;font-size:17px;font-weight:600;cursor:pointer;
transition:transform ${ST18_TIMING.tapPress}ms ${EASE.standard},opacity ${DUR.quick}ms ${EASE.standard}}
.sn-btn:disabled{opacity:0.45;cursor:default}
.sn-btn svg{width:20px;height:20px;flex:0 0 auto}
.sn-btn.fill{background:var(--sn-acc-fill);color:var(--sn-on-acc)}
.sn-btn.tint{background:var(--sn-acc-soft);color:var(--sn-acc)}
.sn-btn.gray{background:var(--sn-fill);color:var(--sn-ink)}
.sn-btn.plain{background:transparent;color:var(--sn-acc)}
.sn-btn.danger{background:var(--sn-fill);color:var(--sn-red)}
.sn-btn.dangerFill{background:var(--sn-red);color:#fff}
.sn-btn.md{height:44px;font-size:16px;padding:0 20px}
.sn-btn.sm{width:fit-content;flex:0 0 auto;height:32px;font-size:14px;padding:0 16px}
.sn-btn.sm::after{content:"";position:absolute;inset:-6px}
.sn-btn.sm svg{width:15px;height:15px}
.sn-toggle{position:relative;display:inline-flex;flex:0 0 auto;width:51px;height:31px;border:0;border-radius:999px;
padding:0;background:var(--sn-fill2);cursor:pointer;transition:background-color ${DUR.quick}ms ${EASE.standard}}
.sn-toggle.on{background:var(--sn-green)}
.sn-toggle:disabled{opacity:0.5}
.sn-toggle::after{content:"";position:absolute;inset:-7px -4px}
.sn-toggle-k{position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:999px;background:#fff;
box-shadow:0 1px 3px rgba(0,0,0,0.25);transition:transform ${DUR.quick}ms ${EASE.standard}}
.sn-toggle.on .sn-toggle-k{transform:translateX(20px)}
.sn-chip{display:inline-flex;height:34px;align-items:center;gap:6px;border:0;border-radius:999px;padding:0 14px;
background:var(--sn-fill);color:var(--sn-ink);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.sn-chip.on{background:var(--sn-ink);color:var(--sn-bg)}
.sn-seg{display:flex;height:34px;border-radius:999px;background:var(--sn-fill);padding:3px}
.sn-seg-i{display:flex;flex:1 1 0;align-items:center;justify-content:center;border:0;border-radius:999px;
background:transparent;color:var(--sn-l2);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.sn-seg-i.on{background:var(--sn-card);color:var(--sn-ink);box-shadow:0 1px 2px rgba(0,0,0,0.12)}
.sn-field-label{margin-bottom:6px;padding:0 4px;font-size:13px;font-weight:600;color:var(--sn-l2)}
.sn-field{display:flex;height:54px;align-items:center;gap:12px;border-radius:16px;background:var(--sn-fill);padding:0 16px;
font-size:17px;color:var(--sn-ink)}
.sn-field.focus{background:var(--sn-card);box-shadow:0 0 0 2px var(--sn-acc)}
.sn-field svg{width:20px;height:20px;flex:0 0 auto;color:var(--sn-l2)}
.sn-field-v{min-width:0;flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sn-caret{display:inline-block;margin-left:1px;height:20px;width:2px;transform:translateY(4px);background:var(--sn-acc)}
.sn-area{min-height:110px;border-radius:16px;background:var(--sn-card);padding:14px;font-size:16px;line-height:1.3;
box-shadow:0 0 0 2px var(--sn-acc);width:100%;border:0;resize:none;font-family:inherit;color:var(--sn-ink)}
.sn-progress{position:relative;height:6px;border-radius:999px;background:var(--sn-fill);overflow:hidden}
.sn-progress > i,.sn-progress .sn-bar-fill{display:block;height:100%;border-radius:999px;background:var(--sn-acc);transform-origin:left center}
.sn-hero{display:flex;align-items:center;gap:12px;margin:0 16px;border-radius:24px;padding:16px;
background:var(--brand-glow);color:#fff;border:0;font:inherit;text-align:left;width:calc(100% - 32px);cursor:pointer}
.sn-hero-ico{display:flex;height:48px;width:48px;flex:0 0 48px;align-items:center;justify-content:center;border-radius:16px;background:rgba(255,255,255,0.2)}
.sn-hero-ico svg{width:26px;height:26px}
.sn-hero-t{font-size:18px;font-weight:700;line-height:1.2}
.sn-hero-s{font-size:13px;line-height:1.25;color:rgba(255,255,255,0.8)}
.sn-rolecard{display:flex;width:100%;align-items:center;gap:12px;border:0;border-radius:22px;background:var(--sn-fill);
padding:14px;text-align:left;font:inherit;color:inherit;cursor:pointer;
transition:transform ${ST18_TIMING.tapPress}ms ${EASE.standard}}
.sn-role-ico{display:flex;height:48px;width:48px;flex:0 0 48px;align-items:center;justify-content:center;border-radius:15px;color:#fff}
.sn-role-ico svg{width:24px;height:24px}
.sn-role-t{font-size:17px;font-weight:600;line-height:1.25}
.sn-role-s{font-size:13px;line-height:1.25;color:var(--sn-l2)}
.sn-rolecard-off{opacity:0.55;cursor:default}
.sn-rolecard-off:active{background:var(--sn-fill);transform:none}
.sn-role-off{margin-top:4px;font-size:13px;font-weight:600;line-height:1.25;color:var(--sn-l2)}
.sn-stats{display:flex;gap:10px;padding:0 16px}
.sn-stat{flex:1 1 0;border-radius:20px;background:var(--sn-fill);padding:14px}
.sn-stat-v{font-size:24px;font-weight:700;letter-spacing:-0.03em;line-height:1.15}
.sn-stat-l{font-size:12px;color:var(--sn-l2)}
.sn-steps{margin:12px 16px 0;border-radius:22px;background:var(--sn-card);padding:16px;display:flex;flex-direction:column;gap:12px}
.sn-step{display:flex;align-items:center;gap:12px}
.sn-step-d{display:flex;height:24px;width:24px;flex:0 0 24px;align-items:center;justify-content:center;border-radius:999px;
box-shadow:inset 0 0 0 2px var(--sn-l3);color:#fff}
.sn-step-d.on{background:var(--sn-acc-fill);box-shadow:none;color:var(--sn-on-acc)}
.sn-step-t{font-size:15px;font-weight:600}
.sn-step-s{font-size:12.5px;color:var(--sn-l2)}
.sn-bar{position:relative;display:flex;height:42px;align-items:center;overflow:hidden;border-radius:14px;background:var(--sn-fill);
padding:0 14px;font-size:15px;font-weight:600}
.sn-bar-fill{position:absolute;top:0;bottom:0;left:0;background:var(--sn-acc-soft);transform-origin:left center}
.sn-bar-t{position:relative;flex:1 1 auto}
.sn-bar-v{position:relative}
.sn-pollbar{position:relative;height:56px;overflow:hidden;border-radius:18px;background:var(--sn-fill)}
.sn-pollbar-fill{position:absolute;top:0;bottom:0;left:0;opacity:0.3;transform-origin:left center}
.sn-pollbar-t{position:relative;display:flex;height:100%;align-items:center;justify-content:space-between;padding:0 16px;
font-size:17px;font-weight:600}
.sn-poll-q{padding:8px 20px 0;font-size:24px;font-weight:700;line-height:1.18;letter-spacing:-0.02em}
.sn-poll-body{margin-top:20px;padding:0 16px;display:flex;flex-direction:column;gap:12px}
.sn-poll-foot{margin-top:12px;text-align:center;font-size:13px;color:var(--sn-l2)}
.sn-fact-note{margin:12px 16px 0;border-radius:16px;padding:12px 14px;font-size:13.5px;line-height:1.3}
.sn-file-preview{margin-top:12px;height:180px;border-radius:14px;background:var(--sn-fill);position:relative;overflow:hidden}
.sn-readcard{margin:4px 16px 0;border-radius:24px;background:var(--sn-fill);padding:16px}
.sn-read-num{font-size:34px;font-weight:700;line-height:1.05}
.sn-read-den{font-size:18px;font-weight:400;color:var(--sn-l2)}
.sn-read-pct{font-size:22px;font-weight:700;color:var(--sn-acc)}
.sn-read-l{font-size:13px;color:var(--sn-l2)}
.sn-answer{margin:0 16px 10px;border-radius:20px;background:var(--sn-card);padding:14px;box-shadow:0 0 0 1px var(--sn-sep)}
.sn-answer-h{display:flex;align-items:center;gap:8px}
.sn-answer-n{font-size:14px;font-weight:600}
.sn-answer-b{margin-top:8px;font-size:15px;line-height:1.3}
.sn-answer-m{margin-top:4px;font-size:12px;color:var(--sn-l2)}
.sn-answer-a{display:flex;gap:8px;margin-top:10px}
.sn-answer-note{margin-top:8px;border-radius:12px;background:var(--sn-fill);padding:8px 10px;font-size:13px;color:var(--sn-l2)}
.sn-sheet-wrap{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center}
.sn-scrim{position:absolute;inset:0;background:rgba(0,0,0,0.4);border:0;padding:0;cursor:pointer}
.sn-sheet{position:relative;width:100%;max-width:520px;background:var(--sn-bg);color:var(--sn-ink);
border-radius:40px 40px 0 0;padding:8px 0 calc(24px + env(safe-area-inset-bottom,0px));max-height:82dvh;overflow:auto;
animation:sn-sheet-in ${ST18_TIMING.sheet}ms ${EASE.ios} 1 both}
.sn-sheet.sn-sheet-tall{min-height:520px}
.sn-toggle-row{margin-top:12px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 20px;font-size:15px;color:var(--sn-ink)}
.sn-sheet-grab{width:38px;height:5px;border-radius:999px;background:var(--sn-l3);margin:0 auto 6px}
.sn-sheet-h{position:relative;display:flex;height:50px;align-items:center;justify-content:center}
.sn-sheet-t{font-size:17px;font-weight:600}
.sn-sheet-x{position:absolute;right:16px;display:flex;height:32px;width:32px;align-items:center;justify-content:center;
border:0;border-radius:999px;background:var(--sn-fill);color:var(--sn-ink);cursor:pointer}
.sn-sheet-body{padding:0 20px}
.sn-sheet-close{position:absolute;inset:-6px}
.sn-modal-wrap{position:fixed;inset:0;z-index:65;display:flex;align-items:center;justify-content:center;padding:24px}
.sn-modal{position:relative;width:290px;border-radius:30px;background:var(--sn-card);padding:24px 20px;text-align:center;
box-shadow:0 12px 40px rgba(0,0,0,0.3);animation:sn-modal-in ${ST18_TIMING.modal}ms ${EASE.standard} 1 both}
.sn-modal-t{font-size:17px;font-weight:600}
.sn-modal-m{margin-top:4px;font-size:14px;line-height:1.3;color:var(--sn-ink)}
.sn-modal-a{display:flex;flex-direction:column;gap:8px;margin-top:18px}
.sn-sheet-field{display:flex;height:48px;align-items:center;border-radius:14px;background:var(--sn-fill);padding:0 14px;
font-size:16px;color:var(--sn-ink);width:100%;border:0;font-family:inherit}
.sn-sheet-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid var(--sn-sep);font-size:15px}
.sn-sheet-row:first-child{border-top:0}
.sn-chips{display:flex;flex-wrap:wrap;gap:8px}
.sn-stamp{position:absolute;right:14px;top:14px;display:flex;height:34px;width:34px;align-items:center;justify-content:center;
border-radius:999px;background:var(--sn-acc-fill);color:var(--sn-on-acc);animation:sn-stamp-pop ${ST18_TIMING.stamp}ms ${EASE.standard} 1 both}
.sn-stamp svg{width:18px;height:18px}
.sn-m-stamp-check{stroke-dasharray:24;stroke-dashoffset:0}
.sn-history{margin:12px 16px 0;border-radius:16px;background:var(--sn-card);box-shadow:0 0 0 1px var(--sn-sep);overflow:hidden}
.sn-history-sum{display:flex;min-height:44px;cursor:pointer;align-items:center;gap:8px;padding:0 14px;font-size:14px;
font-weight:600;color:var(--sn-l2);list-style:none}
.sn-history-sum::-webkit-details-marker{display:none}
.sn-history-b{padding:0 14px 12px;font-size:13.5px;line-height:1.35;color:var(--sn-l2)}
.sn-error{margin:10px 20px 0;border-radius:14px;background:rgba(255,59,48,0.12);color:var(--sn-red);padding:10px 12px;
font-size:13px;line-height:1.3}
.sn-spacer{height:12px}
@keyframes sn-sheet-in{from{transform:translateY(100%)}to{transform:translateY(0)}}
@keyframes sn-modal-in{from{transform:scale(0.94);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes sn-stamp-pop{0%{transform:scale(1.35);opacity:0}60%{opacity:1}100%{transform:scale(1);opacity:1}}
@keyframes sn-fade-in{from{opacity:0}to{opacity:1}}
.sn-pane.sn-still-enter{animation:sn-fade-in ${ST18_TIMING.still}ms ${EASE.standard} 1 both}
.sn-press:active{transform:scale(${GESTURE.pressScale})}
.sn-row:active,.sn-rolecard:active{background:var(--sn-fill2)}
@media (prefers-reduced-motion: reduce){
.sn-press:active,.sn-btn:active,.sn-rolecard:active{transform:none}
.sn-row:active,.sn-rolecard:active{background:transparent}
.sn-sheet,.sn-modal,.sn-stamp,.sn-pane.sn-still-enter{animation:sn-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
.sn-btn,.sn-toggle,.sn-toggle-k,.sn-row{transition:none}
}
html[data-reduce-motion="true"] .sn-press:active,
html[data-reduce-motion="true"] .sn-btn:active,
html[data-reduce-motion="true"] .sn-rolecard:active{transform:none}
html[data-reduce-motion="true"] .sn-sheet,
html[data-reduce-motion="true"] .sn-modal,
html[data-reduce-motion="true"] .sn-stamp,
html[data-reduce-motion="true"] .sn-pane.sn-still-enter{animation:sn-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
html[data-reduce-motion="true"] .sn-btn,
html[data-reduce-motion="true"] .sn-toggle,
html[data-reduce-motion="true"] .sn-toggle-k,
html[data-reduce-motion="true"] .sn-row{transition:none}

/* Chapter 18 additions — screens are small; the base already carries nav, buttons,
   tags, progress, fields and shimmer (all capped at Quiet tier ≤ 320 ms). */
.sn-state{flex:1 1 auto;min-height:100%;display:flex;flex-direction:column}
.sn-state-body{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 26px 40px}
.sn-state-ico{width:64px;height:64px;border-radius:18px;display:flex;align-items:center;justify-content:center;color:#fff;margin-bottom:16px}
.sn-state-t{font-size:20px;font-weight:700;letter-spacing:-0.01em}
.sn-state-s{margin-top:8px;font-size:14px;line-height:1.35;color:var(--sn-l2);max-width:280px}
.sn-state-actions{width:100%;max-width:290px;margin-top:18px;display:flex;flex-direction:column;gap:8px;align-items:stretch}
.sn-state-link{background:none;border:0;color:var(--sn-green);font-weight:600;font-size:14px;padding:10px 0}
.sn-state-code{margin-top:18px;font-size:11px;color:var(--sn-l2);letter-spacing:0.02em}
.sn-nav-abs{position:absolute;top:8px;left:10px;z-index:2}
.sn-tab{padding-bottom:0}
.sn-banner{margin:4px 12px 10px;padding:10px 12px;border-radius:14px;background:#fff3dc;color:#9a5b00;font-size:13px;font-weight:500;display:flex;gap:8px;align-items:flex-start;line-height:1.3}
html[data-theme="dark"] .sn-banner{background:#3a2c12;color:#ffcf80}
.sn-photo-ph{margin:0 12px;height:104px;border-radius:16px;background:var(--sn-fill);color:var(--sn-l2);font-size:12px;font-weight:600;display:flex;align-items:center;justify-content:center;border:0}
.sn-photo-loaded{display:block;width:100%;height:100%;border-radius:16px;background:linear-gradient(135deg,#c8e6d3,#8fc7ab)}
.sn-photo-loaded::after{content:'Photo loaded';position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:12px;font-weight:600;color:#245a3c}
.sn-photo-ph{position:relative}
.sn-toastpill{display:flex;align-items:center;gap:10px;min-height:46px;padding:10px 14px;border-radius:999px;background:var(--sn-card);box-shadow:0 0 0 1px var(--sn-sep),0 1px 2px rgba(0,0,0,0.04);font-size:13px;font-weight:500}
.sn-toastpill-i{display:flex;align-items:center}
.sn-bannercard{display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:16px;background:var(--sn-card);box-shadow:0 0 0 1px var(--sn-sep),0 2px 8px rgba(0,0,0,0.05);font-size:13px}
.sn-bannercard-i{width:34px;height:34px;border-radius:10px;background:#34c759;color:#fff;display:flex;align-items:center;justify-content:center;flex:none}
.sn-empty-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:10px 16px}
.sn-empty-tile{min-height:104px;border-radius:18px;background:var(--sn-fill);display:flex;flex-direction:column;justify-content:center;padding:12px;text-align:center;align-items:center;gap:2px}
.sn-empty-ico{color:var(--sn-l2);margin-bottom:6px;display:flex}
.sn-skel-list{padding:8px 0}
.sn-skel-row{display:flex;align-items:center;gap:12px;padding:10px 16px}
.sn-skel{display:block;background:var(--sn-fill);border-radius:8px}
.sn-skel-av{width:40px;height:40px;border-radius:999px;flex:none}
.sn-skel-line{height:11px}
.sn-skel-block{width:100%}
.sn-skel-shimmer{animation:sn-shimmer 220ms ${EASE.standard} 1 both}
@keyframes sn-shimmer{from{opacity:.45}to{opacity:1}}
@media (prefers-reduced-motion: reduce){.sn-skel-shimmer{animation:none}}
html[data-reduce-motion="true"] .sn-skel-shimmer{animation:none}
.sn-skel-card{display:flex;gap:10px;align-items:center;padding:12px;border-radius:16px;background:var(--sn-card);box-shadow:0 0 0 1px var(--sn-sep)}
.sn-offline-strip{display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:12px;background:var(--sn-fill);font-size:13px;font-weight:500;color:var(--sn-l2)}
.sn-inline-err{margin:12px 16px 0;padding:20px 16px;border-radius:18px;background:var(--sn-card);box-shadow:0 0 0 1px var(--sn-sep);text-align:center;display:flex;flex-direction:column;align-items:center;color:var(--sn-l2);font-size:13px}
.sn-warn-strip,.sn-ok-strip{display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:12px;font-size:12px;font-weight:500}
.sn-warn-strip{background:#fff3dc;color:#9a5b00}
.sn-ok-strip{background:#e3f7ea;color:#1c7a42}
html[data-theme="dark"] .sn-warn-strip{background:#3a2c12;color:#ffcf80}
html[data-theme="dark"] .sn-ok-strip{background:#12301e;color:#6fdc9a}
.sn-field.err{box-shadow:0 0 0 2px #ff3b30 inset}
.sn-field-err{display:flex;align-items:center;gap:5px;margin-top:5px;color:#ff3b30;font-size:12px;font-weight:500}
.sn-foot{padding:10px 16px 22px;display:flex;flex-direction:column}
.sn-btn[disabled]{opacity:1}
.sn-btn.fill .sn-spin{border-color:rgba(255,255,255,.45);border-top-color:#fff}
.sn-btn.gray .sn-spin{border-color:rgba(0,0,0,.15);border-top-color:#8e8e93}
.sn-confirm-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px 12px 20px}
.sn-confirm-box{border-radius:12px;background:var(--sn-card);box-shadow:0 0 0 1px var(--sn-sep),0 1px 3px rgba(0,0,0,.08);padding:8px 7px}
.sn-confirm-q{font-size:9.5px;font-weight:700;line-height:1.25;min-height:24px}
.sn-confirm-btns{display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:9px;font-weight:600;color:var(--sn-l2)}
.sn-confirm-btns span:first-child{color:var(--sn-green)}
.sn-confirm-danger{color:#ff3b30}
.sn-confirm-safe{color:var(--sn-green)}
.sn-progress{display:block;background:var(--sn-fill);border-radius:999px;overflow:hidden}
.sn-progress-i{display:block;height:100%;background:#34c759;border-radius:999px}
.sn-update-ok{margin-top:0;padding:12px;border-radius:14px;background:#e3f7ea}
.sn-update-fail{margin-top:14px;padding:12px;border-radius:14px;background:#fde8e7}
html[data-theme="dark"] .sn-update-ok{background:#12301e}
html[data-theme="dark"] .sn-update-fail{background:#3a1a18}
.sn-layout-card{padding:10px;border-radius:18px;background:var(--sn-card);box-shadow:0 0 0 1px var(--sn-sep)}
.sn-layout-cols{display:flex;gap:6px;height:96px}
.sn-layout-col{flex:1;border-radius:8px;background:var(--sn-fill);padding:6px;display:flex;flex-direction:column;gap:5px}
.sn-layout-nav{flex:0 0 26px;align-items:center;color:var(--sn-l2)}
.sn-row2{display:flex;align-items:center;gap:12px;padding:10px 12px;font-size:13px}
.sn-mail{border-radius:14px;overflow:hidden;background:var(--sn-card);box-shadow:0 0 0 1px var(--sn-sep)}
.sn-mail-h{background:linear-gradient(135deg,#34c759,#0f8a45);color:#fff;font-size:11px;font-weight:700;letter-spacing:.06em;padding:8px 12px}
.sn-mail-b{padding:10px 12px;font-size:12px}
.sn-mail-btn{display:inline-block;background:linear-gradient(135deg,#34c759,#0f8a45);color:#fff;font-size:11px;font-weight:600;padding:6px 12px;border-radius:999px}
.sn-web-hero{border-radius:20px;padding:18px 16px;color:#fff;background:linear-gradient(135deg,#1fa855,#0c6e3a)}
.sn-store-btn{display:inline-block;background:#fff;color:#111;font-size:11px;font-weight:700;padding:7px 12px;border-radius:999px}
.sn-web-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}
.sn-web-card{border-radius:14px;background:var(--sn-card);box-shadow:0 0 0 1px var(--sn-sep);min-height:72px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.sn-appicon{width:58px;height:58px;border-radius:15px;display:inline-flex;align-items:center;justify-content:center}
.sn-appicon-ring{width:26px;height:26px;border-radius:999px;border:4px solid rgba(255,255,255,.92);box-shadow:0 0 0 4px rgba(255,255,255,.0)}
.sn-safety-card{margin-top:14px;padding:12px;border-radius:16px;background:var(--sn-card);box-shadow:0 0 0 1px var(--sn-sep);font-size:12px;line-height:1.35}
.sn-safety-h{display:flex;align-items:center;gap:8px;font-weight:700;font-size:14px;color:var(--sn-l1)}
.sn-shot{display:block;height:88px;border-radius:12px;background:linear-gradient(145deg,#34c759,#0d7a3e)}

.sn-web-ico{color:var(--sn-green)}
`;
