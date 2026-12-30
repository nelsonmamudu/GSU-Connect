/**
 * Chapter 16 · «Notifications & Widgets» — the motion pack, wired (Book rows 569–624).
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
 *   * `NT16_MOTION_CSS` is injected by `StaffView` in its own lazy chunk, never the shared
 *     stylesheet (which sits at 41.7 KB of its 42.0 KB cap). It carries the whole chapter's
 *     surfaces AND its motion: the stylesheet budget cannot pay for a chapter's worth of rules,
 *     so the layout rules live beside the motion rules under `.nt-root`, and chapter 16 adds
 *     zero bytes to the CSS budget.
 *   * `nt16Route` runs the page transition with the Web Animations API. `fill: 'none'` returns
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
  NOTIFS16_SCREEN_IDS,
  NOTIFS16_TAB_SCREENS,
  NOTIFS16_STATIC_SCREENS,
  NOTIFS16_PARENT,
  isNotifs16ScreenId,
  readNotifs16Door,
  type Notifs16ScreenId,
} from './notifsDoor';

export {
  NOTIFS16_SCREEN_IDS,
  NOTIFS16_TAB_SCREENS,
  NOTIFS16_STATIC_SCREENS,
  NOTIFS16_PARENT,
  isNotifs16ScreenId,
  readNotifs16Door,
};
export type { Notifs16ScreenId };

/** The chapter's own numbers, named so no rule below carries a loose literal. */
export const NT16_TIMING = {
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
export function nt16Route(
  el: HTMLElement | null,
  kind: 'push' | 'still' | 'pop' = 'push',
): number {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !el?.animate) return 0;
  const reduce = shouldReduceMotion();
  const still = kind === 'still';
  if (reduce || still) {
    const ms = still ? NT16_TIMING.still : 160;
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: EASE.standard, fill: 'none' });
    return ms;
  }
  const from = kind === 'pop' ? '-30%' : '100%';
  el.animate(
    [{ transform: `translateX(${from})` }, { transform: 'translateX(0%)' }],
    { duration: NT16_TIMING.push, easing: EASE.ios, fill: 'none' },
  );
  return NT16_TIMING.push;
}

/**
 * The whole chapter's surfaces and its motion, in one injected string.
 * Colour roles read the app's own tokens so light and dark come from the same rules.
 */
export const NT16_MOTION_CSS = `
.nt-root{
--nt-bg:var(--bg);--nt-card:var(--surface);--nt-fill:var(--fill);--nt-fill2:var(--fill-2);
--nt-ink:var(--ink);--nt-l2:var(--ink-2);--nt-l3:var(--ink-3);--nt-sep:var(--line);
--nt-acc:var(--brand);--nt-acc-soft:var(--tint-bg);--nt-acc-fill:var(--brand-fill);--nt-on-acc:var(--on-brand);
--nt-red:var(--coral);--nt-blue:var(--sky);--nt-orange:#ff9500;--nt-green:#34c759;--nt-gold:var(--gold);
--nt-indigo:#5856d6;--nt-purple:#af52de;--nt-pink:#ff2d55;--nt-teal:#19a7b8;
--nt-ios:cubic-bezier(0.32, 0.72, 0, 1);--nt-standard:cubic-bezier(0.2, 0, 0, 1);
--nt-exit:cubic-bezier(0.3, 0, 0.8, 0.15);
position:relative;width:100%;min-height:100dvh;background:var(--nt-bg);color:var(--nt-ink);
font-family:var(--font-sans);letter-spacing:-0.012em;-webkit-font-smoothing:antialiased;overflow-x:hidden;
}
html.dark .nt-root{--nt-orange:#ff9f0a;--nt-green:#30d158;--nt-red:#ff453a;--nt-blue:#0a84ff;--nt-teal:#19a7b8}
.nt-root *{box-sizing:border-box}
.nt-page{display:flex;flex-direction:column;width:100%;max-width:720px;margin:0 auto;min-height:100dvh;
padding-top:env(safe-area-inset-top,0px);}
.nt-pane{display:flex;flex-direction:column;flex:1 1 auto;min-height:100dvh}
.nt-nav{position:relative;display:flex;height:48px;flex:0 0 48px;align-items:center;justify-content:space-between;padding:0 16px}
.nt-nav-l{position:relative;z-index:2;display:flex;min-width:70px;align-items:center;justify-content:flex-start}
.nt-nav-r{position:relative;z-index:2;display:flex;min-width:70px;align-items:center;justify-content:flex-end;gap:12px}
.nt-nav-c{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;text-align:center;pointer-events:none}
.nt-nav-t{font-size:17px;font-weight:600;line-height:1.15;color:var(--nt-ink)}
.nt-nav-s{font-size:12px;line-height:1.2;color:var(--nt-l2)}
.nt-back{display:flex;align-items:center;justify-content:flex-start;min-height:44px;min-width:44px;margin-left:-11px;
border:0;background:none;padding:0 4px;color:var(--nt-acc);font:inherit;font-size:17px;cursor:pointer}
.nt-back svg{margin-left:-6px}
.nt-text-btn{display:inline-flex;align-items:center;min-height:44px;border:0;background:none;padding:0 2px;
color:var(--nt-acc);font:inherit;font-size:17px;cursor:pointer}
.nt-large{display:flex;align-items:flex-end;justify-content:space-between;padding:4px 20px 8px}
.nt-large-t{font-size:34px;font-weight:700;line-height:1.1;letter-spacing:-0.03em;color:var(--nt-ink)}
.nt-large-s{margin-top:2px;font-size:15px;color:var(--nt-l2)}
.nt-head{margin-top:8px;padding:0 24px}
.nt-head-t{font-size:32px;font-weight:700;line-height:1.1;letter-spacing:-0.03em}
.nt-head-s{margin-top:8px;font-size:16px;line-height:1.3;color:var(--nt-l2)}
.nt-cap{padding:20px 24px 6px;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:var(--nt-l2)}
.nt-group{margin-top:24px;padding:0 16px}
.nt-group-h{padding:0 16px 6px;font-size:13px;line-height:1.2;color:var(--nt-l2);text-transform:uppercase;letter-spacing:0.04em}
.nt-search{display:flex;height:44px;align-items:center;gap:8px;margin:4px 16px 0;border-radius:14px;background:var(--nt-fill);padding:0 12px;color:var(--nt-l2)}
.nt-search svg{flex:0 0 auto}
.nt-search input{flex:1 1 auto;min-width:0;border:0;background:transparent;color:var(--nt-ink);font:inherit;font-size:15px;outline:0}
.nt-checkdot{display:inline-flex;height:24px;width:24px;flex:0 0 24px;align-items:center;justify-content:center;border-radius:999px;border:2px solid var(--nt-l3);color:#fff}
.nt-checkdot.on{border-color:var(--nt-green);background:var(--nt-green)}
.nt-radio{display:inline-flex;height:26px;width:26px;flex:0 0 26px;align-items:center;justify-content:center;border-radius:999px;border:2px solid var(--nt-l3);color:#fff}
.nt-radio.on{border-color:var(--nt-green);background:var(--nt-green)}
.nt-progress{display:flex;width:100%;overflow:hidden;border-radius:999px;background:var(--nt-fill)}
.nt-progress-i{display:block;height:100%;border-radius:999px;background:var(--nt-green)}
.nt-progress-i.red{background:var(--nt-red)}.nt-progress-i.blue{background:var(--nt-blue)}.nt-progress-i.orange{background:var(--nt-orange)}
.nt-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:0 16px}
.nt-tile{display:flex;flex-direction:column;align-items:flex-start;gap:8px;border:0;border-radius:20px;background:var(--nt-fill);padding:12px;text-align:left;font:inherit;color:inherit;cursor:pointer;position:relative}
.nt-tile-ico{display:flex;height:36px;width:36px;align-items:center;justify-content:center;border-radius:11px;color:#fff}
.nt-tile-ico svg{width:20px;height:20px}
.nt-tile-t{font-size:14px;font-weight:600;line-height:1.15}
.nt-tile-b{position:absolute;top:10px;right:8px}
.nt-stats4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:0 16px}
.nt-stats4 .nt-stat{padding:10px 8px;border-radius:16px}
.nt-stats4 .nt-stat-v{font-size:20px}
.nt-stats4 .nt-stat-l{font-size:11px}
.nt-listcard{margin:12px 16px 0;border-radius:20px;background:var(--nt-card);overflow:hidden;box-shadow:0 0 0 1px var(--nt-sep)}
.nt-listcard .nt-row{border-radius:0}
.nt-table{margin:8px 16px 0;border-radius:22px;background:var(--nt-card);overflow:hidden;box-shadow:0 0 0 1px var(--nt-sep)}
.nt-th,.nt-tr{display:grid;align-items:center;padding:0 14px;text-align:center}
.nt-th{height:38px;background:var(--nt-fill);font-size:12px;font-weight:600;color:var(--nt-l2)}
.nt-tr{min-height:48px;border-top:1px solid var(--nt-sep);font-size:14px}
.nt-th:first-child,.nt-tr>:first-child{text-align:left}
.nt-tick{color:var(--nt-green);font-weight:700}
.nt-dash{color:var(--nt-l3)}
.nt-row2{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;border:0;border-top:1px solid var(--nt-sep);background:var(--nt-card);padding:8px 16px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.nt-row2:first-child{border-top:0}
.nt-row2-b{flex:1 1 auto;min-width:0}
.nt-row2-t{display:block;font-size:15px;font-weight:600;line-height:1.25}
.nt-row2-s{display:block;margin-top:1px;font-size:12.5px;line-height:1.25;color:var(--nt-l2)}
.nt-sheetlist{border-radius:18px;background:var(--nt-card);overflow:hidden}
.nt-flagrow{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;border:0;border-top:1px solid var(--nt-sep);background:var(--nt-card);padding:6px 16px;text-align:left;font:inherit;color:inherit}
.nt-flagrow:first-child{border-top:0}
.nt-flag-t{flex:1 1 auto;min-width:0;font-size:15px;font-weight:500}
.nt-flag-s{display:block;margin-top:1px;font-size:11.5px;color:var(--nt-l2)}
.nt-kv{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:46px;padding:0 16px;border-top:1px solid var(--nt-sep);font-size:15px}
.nt-kv:first-child{border-top:0}
.nt-kv-l{color:var(--nt-l2)}
.nt-kv-v{font-weight:500;text-align:right}
.nt-kvbox{margin:10px 16px 0;border-radius:20px;background:var(--nt-card);overflow:hidden;box-shadow:0 0 0 1px var(--nt-sep)}
.nt-tag{display:inline-flex;border-radius:999px;padding:2px 8px;font-size:10.5px;font-weight:700;letter-spacing:0.03em;text-transform:uppercase}
.nt-tag.red{background:rgba(255,59,48,.14);color:var(--nt-red)}
.nt-tag.orange{background:rgba(255,149,0,.18);color:#c77700}
.nt-tag.green{background:rgba(52,199,89,.16);color:#1e8f45}
.nt-tag.blue{background:rgba(10,132,255,.15);color:var(--nt-blue)}
.nt-tag.gray{background:var(--nt-fill);color:var(--nt-l2)}
html.dark .nt-tag.orange{color:#ffb340}
html.dark .nt-tag.green{color:#4cd97c}
.nt-sec-h{padding:18px 20px 8px;font-size:12px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:var(--nt-l2)}
.nt-subhead{padding:14px 20px 4px;font-size:13px;color:var(--nt-l2)}
.nt-muted{color:var(--nt-l2);font-size:13px;line-height:1.35}
.nt-big{font-size:26px;font-weight:700;letter-spacing:-0.02em}
.nt-center{text-align:center}
.nt-pad{padding:0 16px}
.nt-scroll{padding-bottom:96px}
.nt-scrim-static{position:fixed;inset:0;z-index:59;background:rgba(0,0,0,0.4)}
.nt-code{width:44px;height:52px;border:0;border-radius:14px;background:var(--nt-fill);color:var(--nt-ink);font:inherit;font-size:22px;font-weight:700;text-align:center;outline:0}
.nt-code.on{background:var(--nt-card);box-shadow:0 0 0 2px var(--nt-green)}
.nt-dot{width:8px;height:8px;flex:0 0 8px;border-radius:999px;background:var(--nt-green)}
.nt-rows{margin-left:16px;margin-right:16px;border-radius:22px;background:var(--nt-card);overflow:hidden}
.nt-group .nt-rows{margin-left:0;margin-right:0}
.nt-row{display:flex;width:100%;min-height:52px;align-items:center;gap:12px;border:0;border-top:1px solid var(--nt-sep);
background:transparent;padding:8px 16px;text-align:left;font:inherit;color:inherit;cursor:pointer;
transition:background-color ${DUR.quick}ms ${EASE.standard}}
.nt-row:first-child{border-top:0}
.nt-row.nt-static{cursor:default}
.nt-row-main{display:flex;flex:1 1 auto;min-width:0;min-height:44px;align-items:center;gap:12px;padding:0;border:0;
background:none;font:inherit;color:inherit;text-align:left;cursor:pointer}
span.nt-row-main{cursor:inherit}
.nt-ico{display:flex;height:30px;width:30px;flex:0 0 30px;align-items:center;justify-content:center;border-radius:8px;color:#fff}
.nt-ico svg{width:18px;height:18px}
.nt-av{display:inline-flex;flex:0 0 auto;align-items:center;justify-content:center;border-radius:999px;color:#fff;
font-weight:700;letter-spacing:0}
.nt-row-b{min-width:0;flex:1 1 auto}
.nt-row-t{font-size:17px;line-height:1.25;color:var(--nt-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nt-row-t.danger{color:var(--nt-red)}
.nt-row-s{font-size:13px;line-height:1.25;color:var(--nt-l2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nt-row-r{display:flex;align-items:center;gap:8px;font-size:17px;color:var(--nt-l2);white-space:nowrap}
.nt-chev{flex:0 0 auto;margin-right:-4px;color:var(--nt-l3);width:18px;height:18px}
.nt-card{margin:4px 16px 0;border-radius:22px;background:var(--nt-card);padding:16px;box-shadow:0 0 0 1px var(--nt-line-ring,var(--nt-sep))}
.nt-card-title{margin-top:6px;font-size:21px;font-weight:700;line-height:1.15;letter-spacing:-0.02em}
.nt-emg-msg{display:block;width:100%;margin:6px 0 0;border:0;outline:0;background:transparent;color:inherit;padding:0;font:inherit;font-size:21px;font-weight:700;line-height:1.15;letter-spacing:-0.02em;resize:none;overflow:hidden}
.nt-card-sub{margin-top:2px;font-size:14px;line-height:1.3;color:var(--nt-l2)}
.nt-quote{margin:12px 16px 0;border-radius:18px;background:var(--nt-fill);padding:14px;font-size:15px;line-height:1.3}
.nt-quote-w{margin-bottom:4px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--nt-l2)}
.nt-note{margin:12px 16px 0;border-radius:16px;padding:12px 14px;font-size:13.5px;line-height:1.3}
.nt-note.gold{background:rgba(245,163,0,0.12);color:var(--gold-ink)}
.nt-note.indigo{background:rgba(88,86,214,0.12);color:var(--nt-indigo)}
html.dark .nt-note.indigo{color:#a5a3ff}
.nt-note.fill{background:var(--nt-fill);color:var(--nt-l2)}
.nt-badge{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:700;
line-height:1.4;text-transform:uppercase;letter-spacing:0.03em;width:fit-content}
.nt-badge.acc{background:var(--nt-acc-soft);color:var(--nt-acc)}
.nt-badge.gold{background:rgba(245,163,0,0.2);color:var(--gold-ink)}
.nt-badge.red{background:rgba(255,59,48,0.15);color:var(--nt-red)}
.nt-badge.indigo{background:rgba(88,86,214,0.15);color:var(--nt-indigo)}
.nt-badge.gray{background:var(--nt-fill);color:var(--nt-l2)}
.nt-badge.blue{background:rgba(10,132,255,0.15);color:var(--nt-blue)}
.nt-badge.pink{background:rgba(255,45,85,0.15);color:var(--nt-pink)}
.nt-foot{display:flex;flex-direction:column;gap:10px;margin-top:auto;padding:24px 20px calc(34px + env(safe-area-inset-bottom,0px))}
.nt-page.nt-tab .nt-foot{padding-bottom:calc(112px + env(safe-area-inset-bottom,0px))}
.nt-btn{position:relative;display:flex;width:100%;align-items:center;justify-content:center;gap:8px;border:0;
border-radius:999px;height:52px;padding:0 24px;font:inherit;font-size:17px;font-weight:600;cursor:pointer;
transition:transform ${NT16_TIMING.tapPress}ms ${EASE.standard},opacity ${DUR.quick}ms ${EASE.standard}}
.nt-btn:disabled{opacity:0.45;cursor:default}
.nt-btn svg{width:20px;height:20px;flex:0 0 auto}
.nt-btn.fill{background:var(--nt-acc-fill);color:var(--nt-on-acc)}
.nt-btn.tint{background:var(--nt-acc-soft);color:var(--nt-acc)}
.nt-btn.gray{background:var(--nt-fill);color:var(--nt-ink)}
.nt-btn.plain{background:transparent;color:var(--nt-acc)}
.nt-btn.danger{background:var(--nt-fill);color:var(--nt-red)}
.nt-btn.dangerFill{background:var(--nt-red);color:#fff}
.nt-btn.md{height:44px;font-size:16px;padding:0 20px}
.nt-btn.sm{width:fit-content;flex:0 0 auto;height:32px;font-size:14px;padding:0 16px}
.nt-btn.sm::after{content:"";position:absolute;inset:-6px}
.nt-btn.sm svg{width:15px;height:15px}
.nt-toggle{position:relative;display:inline-flex;flex:0 0 auto;width:51px;height:31px;border:0;border-radius:999px;
padding:0;background:var(--nt-fill2);cursor:pointer;transition:background-color ${DUR.quick}ms ${EASE.standard}}
.nt-toggle.on{background:var(--nt-green)}
.nt-toggle:disabled{opacity:0.5}
.nt-toggle::after{content:"";position:absolute;inset:-7px -4px}
.nt-toggle-k{position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:999px;background:#fff;
box-shadow:0 1px 3px rgba(0,0,0,0.25);transition:transform ${DUR.quick}ms ${EASE.standard}}
.nt-toggle.on .nt-toggle-k{transform:translateX(20px)}
.nt-chip{display:inline-flex;height:34px;align-items:center;gap:6px;border:0;border-radius:999px;padding:0 14px;
background:var(--nt-fill);color:var(--nt-ink);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.nt-chip.on{background:var(--nt-ink);color:var(--nt-bg)}
.nt-seg{display:flex;height:34px;border-radius:999px;background:var(--nt-fill);padding:3px}
.nt-seg-i{display:flex;flex:1 1 0;align-items:center;justify-content:center;border:0;border-radius:999px;
background:transparent;color:var(--nt-l2);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.nt-seg-i.on{background:var(--nt-card);color:var(--nt-ink);box-shadow:0 1px 2px rgba(0,0,0,0.12)}
.nt-field-label{margin-bottom:6px;padding:0 4px;font-size:13px;font-weight:600;color:var(--nt-l2)}
.nt-field{display:flex;height:54px;align-items:center;gap:12px;border-radius:16px;background:var(--nt-fill);padding:0 16px;
font-size:17px;color:var(--nt-ink)}
.nt-field.focus{background:var(--nt-card);box-shadow:0 0 0 2px var(--nt-acc)}
.nt-field svg{width:20px;height:20px;flex:0 0 auto;color:var(--nt-l2)}
.nt-field-v{min-width:0;flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nt-caret{display:inline-block;margin-left:1px;height:20px;width:2px;transform:translateY(4px);background:var(--nt-acc)}
.nt-area{min-height:110px;border-radius:16px;background:var(--nt-card);padding:14px;font-size:16px;line-height:1.3;
box-shadow:0 0 0 2px var(--nt-acc);width:100%;border:0;resize:none;font-family:inherit;color:var(--nt-ink)}
.nt-progress{position:relative;height:6px;border-radius:999px;background:var(--nt-fill);overflow:hidden}
.nt-progress > i,.nt-progress .nt-bar-fill{display:block;height:100%;border-radius:999px;background:var(--nt-acc);transform-origin:left center}
.nt-hero{display:flex;align-items:center;gap:12px;margin:0 16px;border-radius:24px;padding:16px;
background:var(--brand-glow);color:#fff;border:0;font:inherit;text-align:left;width:calc(100% - 32px);cursor:pointer}
.nt-hero-ico{display:flex;height:48px;width:48px;flex:0 0 48px;align-items:center;justify-content:center;border-radius:16px;background:rgba(255,255,255,0.2)}
.nt-hero-ico svg{width:26px;height:26px}
.nt-hero-t{font-size:18px;font-weight:700;line-height:1.2}
.nt-hero-s{font-size:13px;line-height:1.25;color:rgba(255,255,255,0.8)}
.nt-rolecard{display:flex;width:100%;align-items:center;gap:12px;border:0;border-radius:22px;background:var(--nt-fill);
padding:14px;text-align:left;font:inherit;color:inherit;cursor:pointer;
transition:transform ${NT16_TIMING.tapPress}ms ${EASE.standard}}
.nt-role-ico{display:flex;height:48px;width:48px;flex:0 0 48px;align-items:center;justify-content:center;border-radius:15px;color:#fff}
.nt-role-ico svg{width:24px;height:24px}
.nt-role-t{font-size:17px;font-weight:600;line-height:1.25}
.nt-role-s{font-size:13px;line-height:1.25;color:var(--nt-l2)}
.nt-rolecard-off{opacity:0.55;cursor:default}
.nt-rolecard-off:active{background:var(--nt-fill);transform:none}
.nt-role-off{margin-top:4px;font-size:13px;font-weight:600;line-height:1.25;color:var(--nt-l2)}
.nt-stats{display:flex;gap:10px;padding:0 16px}
.nt-stat{flex:1 1 0;border-radius:20px;background:var(--nt-fill);padding:14px}
.nt-stat-v{font-size:24px;font-weight:700;letter-spacing:-0.03em;line-height:1.15}
.nt-stat-l{font-size:12px;color:var(--nt-l2)}
.nt-steps{margin:12px 16px 0;border-radius:22px;background:var(--nt-card);padding:16px;display:flex;flex-direction:column;gap:12px}
.nt-step{display:flex;align-items:center;gap:12px}
.nt-step-d{display:flex;height:24px;width:24px;flex:0 0 24px;align-items:center;justify-content:center;border-radius:999px;
box-shadow:inset 0 0 0 2px var(--nt-l3);color:#fff}
.nt-step-d.on{background:var(--nt-acc-fill);box-shadow:none;color:var(--nt-on-acc)}
.nt-step-t{font-size:15px;font-weight:600}
.nt-step-s{font-size:12.5px;color:var(--nt-l2)}
.nt-bar{position:relative;display:flex;height:42px;align-items:center;overflow:hidden;border-radius:14px;background:var(--nt-fill);
padding:0 14px;font-size:15px;font-weight:600}
.nt-bar-fill{position:absolute;top:0;bottom:0;left:0;background:var(--nt-acc-soft);transform-origin:left center}
.nt-bar-t{position:relative;flex:1 1 auto}
.nt-bar-v{position:relative}
.nt-pollbar{position:relative;height:56px;overflow:hidden;border-radius:18px;background:var(--nt-fill)}
.nt-pollbar-fill{position:absolute;top:0;bottom:0;left:0;opacity:0.3;transform-origin:left center}
.nt-pollbar-t{position:relative;display:flex;height:100%;align-items:center;justify-content:space-between;padding:0 16px;
font-size:17px;font-weight:600}
.nt-poll-q{padding:8px 20px 0;font-size:24px;font-weight:700;line-height:1.18;letter-spacing:-0.02em}
.nt-poll-body{margin-top:20px;padding:0 16px;display:flex;flex-direction:column;gap:12px}
.nt-poll-foot{margin-top:12px;text-align:center;font-size:13px;color:var(--nt-l2)}
.nt-fact-note{margin:12px 16px 0;border-radius:16px;padding:12px 14px;font-size:13.5px;line-height:1.3}
.nt-file-preview{margin-top:12px;height:180px;border-radius:14px;background:var(--nt-fill);position:relative;overflow:hidden}
.nt-readcard{margin:4px 16px 0;border-radius:24px;background:var(--nt-fill);padding:16px}
.nt-read-num{font-size:34px;font-weight:700;line-height:1.05}
.nt-read-den{font-size:18px;font-weight:400;color:var(--nt-l2)}
.nt-read-pct{font-size:22px;font-weight:700;color:var(--nt-acc)}
.nt-read-l{font-size:13px;color:var(--nt-l2)}
.nt-answer{margin:0 16px 10px;border-radius:20px;background:var(--nt-card);padding:14px;box-shadow:0 0 0 1px var(--nt-sep)}
.nt-answer-h{display:flex;align-items:center;gap:8px}
.nt-answer-n{font-size:14px;font-weight:600}
.nt-answer-b{margin-top:8px;font-size:15px;line-height:1.3}
.nt-answer-m{margin-top:4px;font-size:12px;color:var(--nt-l2)}
.nt-answer-a{display:flex;gap:8px;margin-top:10px}
.nt-answer-note{margin-top:8px;border-radius:12px;background:var(--nt-fill);padding:8px 10px;font-size:13px;color:var(--nt-l2)}
.nt-sheet-wrap{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center}
.nt-scrim{position:absolute;inset:0;background:rgba(0,0,0,0.4);border:0;padding:0;cursor:pointer}
.nt-sheet{position:relative;width:100%;max-width:520px;background:var(--nt-bg);color:var(--nt-ink);
border-radius:40px 40px 0 0;padding:8px 0 calc(24px + env(safe-area-inset-bottom,0px));max-height:82dvh;overflow:auto;
animation:nt-sheet-in ${NT16_TIMING.sheet}ms ${EASE.ios} 1 both}
.nt-sheet.nt-sheet-tall{min-height:520px}
.nt-toggle-row{margin-top:12px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 20px;font-size:15px;color:var(--nt-ink)}
.nt-sheet-grab{width:38px;height:5px;border-radius:999px;background:var(--nt-l3);margin:0 auto 6px}
.nt-sheet-h{position:relative;display:flex;height:50px;align-items:center;justify-content:center}
.nt-sheet-t{font-size:17px;font-weight:600}
.nt-sheet-x{position:absolute;right:16px;display:flex;height:32px;width:32px;align-items:center;justify-content:center;
border:0;border-radius:999px;background:var(--nt-fill);color:var(--nt-ink);cursor:pointer}
.nt-sheet-body{padding:0 20px}
.nt-sheet-close{position:absolute;inset:-6px}
.nt-modal-wrap{position:fixed;inset:0;z-index:65;display:flex;align-items:center;justify-content:center;padding:24px}
.nt-modal{position:relative;width:290px;border-radius:30px;background:var(--nt-card);padding:24px 20px;text-align:center;
box-shadow:0 12px 40px rgba(0,0,0,0.3);animation:nt-modal-in ${NT16_TIMING.modal}ms ${EASE.standard} 1 both}
.nt-modal-t{font-size:17px;font-weight:600}
.nt-modal-m{margin-top:4px;font-size:14px;line-height:1.3;color:var(--nt-ink)}
.nt-modal-a{display:flex;flex-direction:column;gap:8px;margin-top:18px}
.nt-sheet-field{display:flex;height:48px;align-items:center;border-radius:14px;background:var(--nt-fill);padding:0 14px;
font-size:16px;color:var(--nt-ink);width:100%;border:0;font-family:inherit}
.nt-sheet-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid var(--nt-sep);font-size:15px}
.nt-sheet-row:first-child{border-top:0}
.nt-chips{display:flex;flex-wrap:wrap;gap:8px}
.nt-stamp{position:absolute;right:14px;top:14px;display:flex;height:34px;width:34px;align-items:center;justify-content:center;
border-radius:999px;background:var(--nt-acc-fill);color:var(--nt-on-acc);animation:nt-stamp-pop ${NT16_TIMING.stamp}ms ${EASE.standard} 1 both}
.nt-stamp svg{width:18px;height:18px}
.nt-m-stamp-check{stroke-dasharray:24;stroke-dashoffset:0}
.nt-history{margin:12px 16px 0;border-radius:16px;background:var(--nt-card);box-shadow:0 0 0 1px var(--nt-sep);overflow:hidden}
.nt-history-sum{display:flex;min-height:44px;cursor:pointer;align-items:center;gap:8px;padding:0 14px;font-size:14px;
font-weight:600;color:var(--nt-l2);list-style:none}
.nt-history-sum::-webkit-details-marker{display:none}
.nt-history-b{padding:0 14px 12px;font-size:13.5px;line-height:1.35;color:var(--nt-l2)}
.nt-error{margin:10px 20px 0;border-radius:14px;background:rgba(255,59,48,0.12);color:var(--nt-red);padding:10px 12px;
font-size:13px;line-height:1.3}
.nt-spacer{height:12px}
@keyframes nt-sheet-in{from{transform:translateY(100%)}to{transform:translateY(0)}}
@keyframes nt-modal-in{from{transform:scale(0.94);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes nt-stamp-pop{0%{transform:scale(1.35);opacity:0}60%{opacity:1}100%{transform:scale(1);opacity:1}}
@keyframes nt-fade-in{from{opacity:0}to{opacity:1}}
.nt-pane.nt-still-enter{animation:nt-fade-in ${NT16_TIMING.still}ms ${EASE.standard} 1 both}
.nt-press:active{transform:scale(${GESTURE.pressScale})}
.nt-row:active,.nt-rolecard:active{background:var(--nt-fill2)}
@media (prefers-reduced-motion: reduce){
.nt-press:active,.nt-btn:active,.nt-rolecard:active{transform:none}
.nt-row:active,.nt-rolecard:active{background:transparent}
.nt-sheet,.nt-modal,.nt-stamp,.nt-pane.nt-still-enter{animation:nt-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
.nt-btn,.nt-toggle,.nt-toggle-k,.nt-row{transition:none}
}
html[data-reduce-motion="true"] .nt-press:active,
html[data-reduce-motion="true"] .nt-btn:active,
html[data-reduce-motion="true"] .nt-rolecard:active{transform:none}
html[data-reduce-motion="true"] .nt-sheet,
html[data-reduce-motion="true"] .nt-modal,
html[data-reduce-motion="true"] .nt-stamp,
html[data-reduce-motion="true"] .nt-pane.nt-still-enter{animation:nt-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
html[data-reduce-motion="true"] .nt-btn,
html[data-reduce-motion="true"] .nt-toggle,
html[data-reduce-motion="true"] .nt-toggle-k,
html[data-reduce-motion="true"] .nt-row{transition:none}

/* Chapter 16 additions — Standard tier max 480 ms; static lock/widget frames never animate. */
.nt-static-enter{animation:none !important}
.nt-notif-page{padding-bottom:0}
.nt-large-head{display:flex;align-items:center;justify-content:space-between;padding:8px 18px 4px}
.nt-large-t{font-size:30px;font-weight:700;letter-spacing:-0.03em}
.nt-round-btn{width:38px;height:38px;min-width:38px;border:0;border-radius:999px;background:var(--nt-fill);color:var(--nt-ink);display:flex;align-items:center;justify-content:center;padding:0}
.nt-chips{display:flex;gap:8px;padding:10px 16px 4px;overflow-x:auto;scrollbar-width:none}
.nt-chip{border:0;border-radius:999px;background:var(--nt-fill);color:var(--nt-ink);font:inherit;font-size:13px;font-weight:600;padding:0 14px;min-height:36px;display:inline-flex;align-items:center}
.nt-chip.on{background:#111;color:#fff}
html.dark .nt-chip.on{background:#fff;color:#111}
.nt-sec-h{padding:16px 18px 6px;font-size:15px;font-weight:700;letter-spacing:-0.01em;color:var(--nt-ink)}
.nt-list{display:flex;flex-direction:column}
.nt-list-top{margin-top:8px}
.nt-row2{display:flex;align-items:center;gap:12px;width:100%;min-height:64px;border:0;border-top:1px solid var(--nt-sep);background:transparent;padding:9px 16px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.nt-row2:first-child{border-top:0}
.nt-list-top .nt-row2{border-top:0}
.nt-static-row{cursor:default}
.nt-row2-b{flex:1 1 auto;min-width:0}
.nt-row2-t{display:block;font-size:14.5px;font-weight:500;line-height:1.28;color:var(--nt-ink)}
.nt-row2-s{display:block;margin-top:1px;font-size:12px;line-height:1.25;color:var(--nt-l2)}
.nt-row-action{margin-top:5px;display:flex}
.nt-row-r{flex:none;font-size:12px;color:var(--nt-l2);display:flex;align-items:center;gap:6px}
.nt-tinted{animation:nt-new-in 480ms cubic-bezier(0.2,0,0,1) 1 both}
@keyframes nt-new-in{0%{opacity:0;transform:translateY(-10px);background:rgba(52,199,89,.14)}60%{opacity:1;transform:none;background:rgba(52,199,89,.14)}100%{opacity:1;transform:none;background:transparent}}
@media (prefers-reduced-motion: reduce){.nt-tinted{animation:none}}
html[data-reduce-motion="true"] .nt-tinted{animation:none}
.nt-thumb{width:40px;height:40px;border-radius:10px;display:block;flex:none}
.nt-thumb-a{background:linear-gradient(135deg,#7a9be6,#e6a15c)}
.nt-thumb-b{background:linear-gradient(135deg,#26547c,#ef476f)}
.nt-thumb-c{background:linear-gradient(135deg,#7dcfb6,#2a9d8f)}
.nt-inline-btn{border:0;border-radius:999px;background:#1e8f55;color:#fff;font:inherit;font-size:11px;font-weight:700;padding:0 12px;min-height:28px;display:inline-flex;align-items:center}
.nt-center-link{display:block;margin:18px auto 0;border:0;background:none;color:#1e8f55;font:inherit;font-size:14px;font-weight:600;padding:0 12px}
.nt-nav-link{border:0;background:none;color:#1e8f55;font:inherit;font-size:14px;font-weight:600;padding:0 2px;min-height:44px}
.nt-official-card{display:flex;align-items:flex-start;gap:10px;width:100%;margin:6px 14px 0;width:calc(100% - 28px);border:0;border-radius:14px;background:#fff7e6;box-shadow:0 0 0 1px rgba(201,138,0,.25);padding:10px;text-align:left;font:inherit;color:inherit}
html.dark .nt-official-card{background:#2f2816;box-shadow:0 0 0 1px rgba(255,179,64,.25)}
.nt-official-ico{width:32px;height:32px;border-radius:999px;background:#e6a319;color:#fff;display:flex;align-items:center;justify-content:center;flex:none}
.nt-official-k{display:block;font-size:10px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#a16b00}
html.dark .nt-official-k{color:#ffcf80}
.nt-official-t{display:block;margin-top:2px;font-size:13.5px;font-weight:600;line-height:1.28}
.nt-sheet-page{position:relative;min-height:100dvh;background:#0d0d0f;overflow:hidden}
.nt-sheet-scrim{position:absolute;inset:0;background:rgba(0,0,0,.55)}
.nt-vouch-sheet{position:absolute;left:10px;right:10px;bottom:0;border-radius:26px 26px 0 0;background:var(--nt-card);padding:8px 18px 26px;box-shadow:0 -8px 30px rgba(0,0,0,.25)}
.nt-vouch-x{position:absolute;top:14px;right:14px;width:32px;height:32px;border:0;border-radius:999px;background:var(--nt-fill);color:var(--nt-ink);display:flex;align-items:center;justify-content:center}
.nt-vouch-body{display:flex;flex-direction:column;align-items:center;text-align:center;padding-top:8px}
.nt-vouch-name{margin-top:10px;font-size:20px;font-weight:700}
.nt-vouch-sub{margin-top:2px;font-size:12px;color:var(--nt-l2)}
.nt-vouch-note{margin-top:12px;border-radius:14px;background:var(--nt-fill);padding:12px;font-size:12.5px;line-height:1.35;color:var(--nt-ink)}
.nt-vouch-actions{width:100%;margin-top:14px;display:flex;flex-direction:column;gap:8px}
.nt-link-btn{border:0;background:none;color:var(--nt-l2);font:inherit;font-size:12px;padding:0 8px;display:inline-flex;align-items:center;justify-content:center}
.nt-empty-body{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 34px 80px}
.nt-empty-ico{width:64px;height:64px;border-radius:999px;background:var(--nt-fill);display:flex;align-items:center;justify-content:center;color:var(--nt-l2);margin-bottom:14px}
.nt-empty-t{font-size:18px;font-weight:700}
.nt-empty-s{margin-top:6px;font-size:13px;line-height:1.35;color:var(--nt-l2)}
.nt-lock{position:relative;min-height:100dvh;overflow:hidden;color:#fff;background:#20262b}
.nt-lock-bg{position:absolute;inset:0;background:
radial-gradient(120% 70% at 20% 92%, rgba(199,84,114,.9) 0%, rgba(199,84,114,0) 60%),
radial-gradient(90% 60% at 85% 20%, rgba(120,150,170,.8) 0%, rgba(120,150,170,0) 65%),
linear-gradient(170deg,#5d6e7a 0%,#26313a 55%,#14181c 100%)}
.nt-lock-clock{position:relative;text-align:center;padding-top:48px}
.nt-lock-date{font-size:14px;font-weight:600;opacity:.95}
.nt-lock-time{font-size:72px;font-weight:300;line-height:1.05;letter-spacing:-0.02em;margin-top:2px}
.nt-lock-stack{position:relative;display:flex;flex-direction:column;gap:10px;padding:118px 10px 0}
.nt-lock-card{display:flex;align-items:flex-start;gap:10px;width:100%;border:0;border-radius:18px;background:rgba(238,240,238,.86);color:#111;padding:11px 12px;text-align:left;font:inherit}
.nt-lock-ico{width:28px;height:28px;border-radius:8px;background:#1e8f55;color:#fff;display:flex;align-items:center;justify-content:center;flex:none}
.nt-lock-h{display:flex;justify-content:space-between;gap:8px;font-size:13px;font-weight:700}
.nt-lock-app{font-size:12px;font-weight:600;color:#555}
.nt-lock-when{font-size:11px;font-weight:500;color:#6b6b6b;flex:none}
.nt-lock-b{display:block;margin-top:2px;font-size:12px;line-height:1.3;color:#333}
.nt-lock-open{box-shadow:0 0 0 2px rgba(255,255,255,.35)}
.nt-lock-actions-row{display:flex;gap:8px;padding:0 2px}
.nt-lock-act{flex:1;border:0;border-radius:999px;background:rgba(238,240,238,.86);color:#111;font:inherit;font-size:13px;font-weight:700;min-height:40px;display:flex;align-items:center;justify-content:center;gap:6px}
.nt-lock-act.on{background:#1e8f55;color:#fff}
.nt-lock-compact{align-items:center}
.nt-lock-undo{border:0;background:none;color:#1e8f55;font:inherit;font-size:13px;font-weight:700;min-height:36px;padding:0 4px}
.nt-widget-home{min-height:100dvh;background:linear-gradient(165deg,#e8f5ee 0%,#eef2f7 45%,#e6e1f6 100%);padding:0 12px 20px;color:#111}
html.dark .nt-widget-home{background:linear-gradient(165deg,#15231b 0%,#161a21 45%,#1c1830 100%);color:#fff}
.nt-widget-status{display:flex;justify-content:space-between;align-items:center;padding:12px 10px 14px;font-size:13px;font-weight:700}
.nt-widget-sig{display:flex;gap:4px;align-items:flex-end}
.nt-widget-sig i{display:block;width:8px;height:12px;border-radius:4px;background:#111;font-style:normal}
html.dark .nt-widget-sig i{background:#fff}
.nt-widgets-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.nt-wgt{display:flex;flex-direction:column;align-items:flex-start;gap:4px;border:0;border-radius:22px;padding:14px;text-align:left;font:inherit;color:#fff;min-height:128px;box-shadow:0 8px 20px rgba(20,30,50,.12)}
.nt-wgt-class{grid-column:1;background:linear-gradient(155deg,#1e8f55,#0b5a35)}
.nt-wgt-streak{grid-column:2;background:#fff;box-shadow:0 8px 20px rgba(20,30,50,.1)}
.nt-wgt-drop{grid-column:1 / span 2;background:linear-gradient(155deg,#5b4fd6,#2e2795);min-height:112px}
.nt-wgt-k{font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;opacity:.95}
.nt-wgt-big{font-size:21px;font-weight:800;line-height:1.1;letter-spacing:-0.01em}
.nt-wgt-s{font-size:11px;opacity:.92;line-height:1.3}
.nt-wgt-foot{margin-top:auto;font-size:10px;font-weight:600;opacity:.9}
.nt-wgt-row{display:flex;justify-content:space-between;align-items:center;width:100%}
.nt-wgt-chats{background:#fff;color:#111;grid-column:1;min-height:172px;gap:6px;box-shadow:0 8px 20px rgba(20,30,50,.1)}
.nt-wgt-badge{width:20px;height:20px;border-radius:999px;background:#ff3b30;color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center}
.nt-wgt-chat{display:flex;align-items:center;gap:5px;font-size:10px}
.nt-wgt-chat b{display:block;font-size:10px;line-height:1.15}
.nt-wgt-chat i{display:block;font-style:normal;font-size:9px;color:#6b6b6b;line-height:1.2}
.nt-wgt-chat .nt-av{width:22px;height:22px;font-size:8px}
.nt-wgt-checkin{background:linear-gradient(155deg,#ff8a7a,#ff4f4f);grid-column:2;min-height:172px;gap:2px}
.nt-wgt-checkin .nt-wgt-big{font-size:17px}
.nt-wgt-clash{grid-column:1 / span 2;background:linear-gradient(155deg,#5b4fd6,#2e2795);min-height:122px;gap:8px}
.nt-clash-row{display:flex;align-items:center;gap:8px;width:100%;font-size:11px}
.nt-clash-n{width:8px;font-weight:700}
.nt-clash-l{width:108px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nt-clash-bar{flex:1;height:8px;border-radius:999px;background:rgba(255,255,255,.22);overflow:hidden}
.nt-clash-bar i{display:block;height:100%;border-radius:999px;background:#6fe3a0}
`;
