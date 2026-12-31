/**
 * Chapter 15 · «Profile & Identity» — the motion pack, wired (Book rows 450–485). Standard tier, max 480 ms.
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
 *   * `PR15_MOTION_CSS` is injected by `StaffView` in its own lazy chunk, never the shared
 *     stylesheet (which sits at 41.7 KB of its 42.0 KB cap). It carries the whole chapter's
 *     surfaces AND its motion: the stylesheet budget cannot pay for a chapter's worth of rules,
 *     so the layout rules live beside the motion rules under `.pf-root`, and chapter 16 adds
 *     zero bytes to the CSS budget.
 *   * `pr15Route` runs the page transition with the Web Animations API. `fill: 'none'` returns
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
  PROFILE15_SCREEN_IDS,
  PROFILE15_TAB_SCREENS,
  PROFILE15_STATIC_SCREENS,
  PROFILE15_PARENT,
  isProfile15ScreenId,
  readProfile15Door,
  type Profile15ScreenId,
} from './profileDoor';

export {
  PROFILE15_SCREEN_IDS,
  PROFILE15_TAB_SCREENS,
  PROFILE15_STATIC_SCREENS,
  PROFILE15_PARENT,
  isProfile15ScreenId,
  readProfile15Door,
};
export type { Profile15ScreenId };

/** The chapter's own numbers, named so no rule below carries a loose literal. */
export const PR15_TIMING = {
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
  /** Ticker / coupf-up. */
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
export function pr15Route(
  el: HTMLElement | null,
  kind: 'push' | 'still' | 'pop' = 'push',
): number {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !el?.animate) return 0;
  const reduce = shouldReduceMotion();
  const still = kind === 'still';
  if (reduce || still) {
    const ms = still ? PR15_TIMING.still : 160;
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: EASE.standard, fill: 'none' });
    return ms;
  }
  const from = kind === 'pop' ? '-30%' : '100%';
  el.animate(
    [{ transform: `translateX(${from})` }, { transform: 'translateX(0%)' }],
    { duration: PR15_TIMING.push, easing: EASE.ios, fill: 'none' },
  );
  return PR15_TIMING.push;
}

/**
 * The whole chapter's surfaces and its motion, in one injected string.
 * Colour roles read the app's own tokens so light and dark come from the same rules.
 */
export const PR15_MOTION_CSS = `
.pf-root{
--pf-bg:var(--bg);--pf-card:var(--surface);--pf-fill:var(--fill);--pf-fill2:var(--fill-2);
--pf-ink:var(--ink);--pf-l2:var(--ink-2);--pf-l3:var(--ink-3);--pf-sep:var(--line);
--pf-acc:var(--brand);--pf-acc-soft:var(--tipf-bg);--pf-acc-fill:var(--brand-fill);--pf-on-acc:var(--on-brand);
--pf-red:var(--coral);--pf-blue:var(--sky);--pf-orange:#ff9500;--pf-green:#34c759;--pf-gold:var(--gold);
--pf-indigo:#5856d6;--pf-purple:#af52de;--pf-pink:#ff2d55;--pf-teal:#19a7b8;
--pf-ios:cubic-bezier(0.32, 0.72, 0, 1);--pf-standard:cubic-bezier(0.2, 0, 0, 1);
--pf-exit:cubic-bezier(0.3, 0, 0.8, 0.15);
position:relative;width:100%;min-height:100dvh;background:var(--pf-bg);color:var(--pf-ink);
fopf-family:var(--fopf-sans);letter-spacing:-0.012em;-webkit-fopf-smoothing:antialiased;overflow-x:hidden;
}
html.dark .pf-root{--pf-orange:#ff9f0a;--pf-green:#30d158;--pf-red:#ff453a;--pf-blue:#0a84ff;--pf-teal:#19a7b8}
.pf-root *{box-sizing:border-box}
.pf-page{display:flex;flex-direction:column;width:100%;max-width:720px;margin:0 auto;min-height:100dvh;
padding-top:env(safe-area-inset-top,0px);}
.pf-pane{display:flex;flex-direction:column;flex:1 1 auto;min-height:100dvh}
.pf-nav{position:relative;display:flex;height:48px;flex:0 0 48px;align-items:center;justify-content:space-between;padding:0 16px}
.pf-nav-l{position:relative;z-index:2;display:flex;min-width:70px;align-items:center;justify-content:flex-start}
.pf-nav-r{position:relative;z-index:2;display:flex;min-width:70px;align-items:center;justify-content:flex-end;gap:12px}
.pf-nav-c{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;text-align:center;pointer-events:none}
.pf-nav-t{fopf-size:17px;fopf-weight:600;line-height:1.15;color:var(--pf-ink)}
.pf-nav-s{fopf-size:12px;line-height:1.2;color:var(--pf-l2)}
.pf-back{display:flex;align-items:center;justify-content:flex-start;min-height:44px;min-width:44px;margin-left:-11px;
border:0;background:none;padding:0 4px;color:var(--pf-acc);font:inherit;fopf-size:17px;cursor:pointer}
.pf-back svg{margin-left:-6px}
.pf-text-btn{display:inline-flex;align-items:center;min-height:44px;border:0;background:none;padding:0 2px;
color:var(--pf-acc);font:inherit;fopf-size:17px;cursor:pointer}
.pf-large{display:flex;align-items:flex-end;justify-content:space-between;padding:4px 20px 8px}
.pf-large-t{fopf-size:34px;fopf-weight:700;line-height:1.1;letter-spacing:-0.03em;color:var(--pf-ink)}
.pf-large-s{margin-top:2px;fopf-size:15px;color:var(--pf-l2)}
.pf-head{margin-top:8px;padding:0 24px}
.pf-head-t{fopf-size:32px;fopf-weight:700;line-height:1.1;letter-spacing:-0.03em}
.pf-head-s{margin-top:8px;fopf-size:16px;line-height:1.3;color:var(--pf-l2)}
.pf-cap{padding:20px 24px 6px;fopf-size:13px;fopf-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:var(--pf-l2)}
.pf-group{margin-top:24px;padding:0 16px}
.pf-group-h{padding:0 16px 6px;fopf-size:13px;line-height:1.2;color:var(--pf-l2);text-transform:uppercase;letter-spacing:0.04em}
.pf-search{display:flex;height:44px;align-items:center;gap:8px;margin:4px 16px 0;border-radius:14px;background:var(--pf-fill);padding:0 12px;color:var(--pf-l2)}
.pf-search svg{flex:0 0 auto}
.pf-search input{flex:1 1 auto;min-width:0;border:0;background:transparent;color:var(--pf-ink);font:inherit;fopf-size:15px;outline:0}
.pf-checkdot{display:inline-flex;height:24px;width:24px;flex:0 0 24px;align-items:center;justify-content:center;border-radius:999px;border:2px solid var(--pf-l3);color:#fff}
.pf-checkdot.on{border-color:var(--pf-green);background:var(--pf-green)}
.pf-radio{display:inline-flex;height:26px;width:26px;flex:0 0 26px;align-items:center;justify-content:center;border-radius:999px;border:2px solid var(--pf-l3);color:#fff}
.pf-radio.on{border-color:var(--pf-green);background:var(--pf-green)}
.pf-progress{display:flex;width:100%;overflow:hidden;border-radius:999px;background:var(--pf-fill)}
.pf-progress-i{display:block;height:100%;border-radius:999px;background:var(--pf-green)}
.pf-progress-i.red{background:var(--pf-red)}.pf-progress-i.blue{background:var(--pf-blue)}.pf-progress-i.orange{background:var(--pf-orange)}
.pf-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:0 16px}
.pf-tile{display:flex;flex-direction:column;align-items:flex-start;gap:8px;border:0;border-radius:20px;background:var(--pf-fill);padding:12px;text-align:left;font:inherit;color:inherit;cursor:pointer;position:relative}
.pf-tile-ico{display:flex;height:36px;width:36px;align-items:center;justify-content:center;border-radius:11px;color:#fff}
.pf-tile-ico svg{width:20px;height:20px}
.pf-tile-t{fopf-size:14px;fopf-weight:600;line-height:1.15}
.pf-tile-b{position:absolute;top:10px;right:8px}
.pf-stats4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:0 16px}
.pf-stats4 .pf-stat{padding:10px 8px;border-radius:16px}
.pf-stats4 .pf-stat-v{fopf-size:20px}
.pf-stats4 .pf-stat-l{fopf-size:11px}
.pf-listcard{margin:12px 16px 0;border-radius:20px;background:var(--pf-card);overflow:hidden;box-shadow:0 0 0 1px var(--pf-sep)}
.pf-listcard .pf-row{border-radius:0}
.pf-table{margin:8px 16px 0;border-radius:22px;background:var(--pf-card);overflow:hidden;box-shadow:0 0 0 1px var(--pf-sep)}
.pf-th,.pf-tr{display:grid;align-items:center;padding:0 14px;text-align:center}
.pf-th{height:38px;background:var(--pf-fill);fopf-size:12px;fopf-weight:600;color:var(--pf-l2)}
.pf-tr{min-height:48px;border-top:1px solid var(--pf-sep);fopf-size:14px}
.pf-th:first-child,.pf-tr>:first-child{text-align:left}
.pf-tick{color:var(--pf-green);fopf-weight:700}
.pf-dash{color:var(--pf-l3)}
.pf-row2{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;border:0;border-top:1px solid var(--pf-sep);background:var(--pf-card);padding:8px 16px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.pf-row2:first-child{border-top:0}
.pf-row2-b{flex:1 1 auto;min-width:0}
.pf-row2-t{display:block;fopf-size:15px;fopf-weight:600;line-height:1.25}
.pf-row2-s{display:block;margin-top:1px;fopf-size:12.5px;line-height:1.25;color:var(--pf-l2)}
.pf-sheetlist{border-radius:18px;background:var(--pf-card);overflow:hidden}
.pf-flagrow{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;border:0;border-top:1px solid var(--pf-sep);background:var(--pf-card);padding:6px 16px;text-align:left;font:inherit;color:inherit}
.pf-flagrow:first-child{border-top:0}
.pf-flag-t{flex:1 1 auto;min-width:0;fopf-size:15px;fopf-weight:500}
.pf-flag-s{display:block;margin-top:1px;fopf-size:11.5px;color:var(--pf-l2)}
.pf-kv{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:46px;padding:0 16px;border-top:1px solid var(--pf-sep);fopf-size:15px}
.pf-kv:first-child{border-top:0}
.pf-kv-l{color:var(--pf-l2)}
.pf-kv-v{fopf-weight:500;text-align:right}
.pf-kvbox{margin:10px 16px 0;border-radius:20px;background:var(--pf-card);overflow:hidden;box-shadow:0 0 0 1px var(--pf-sep)}
.pf-tag{display:inline-flex;border-radius:999px;padding:2px 8px;fopf-size:10.5px;fopf-weight:700;letter-spacing:0.03em;text-transform:uppercase}
.pf-tag.red{background:rgba(255,59,48,.14);color:var(--pf-red)}
.pf-tag.orange{background:rgba(255,149,0,.18);color:#c77700}
.pf-tag.green{background:rgba(52,199,89,.16);color:#1e8f45}
.pf-tag.blue{background:rgba(10,132,255,.15);color:var(--pf-blue)}
.pf-tag.gray{background:var(--pf-fill);color:var(--pf-l2)}
html.dark .pf-tag.orange{color:#ffb340}
html.dark .pf-tag.green{color:#4cd97c}
.pf-sec-h{padding:18px 20px 8px;fopf-size:12px;fopf-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:var(--pf-l2)}
.pf-subhead{padding:14px 20px 4px;fopf-size:13px;color:var(--pf-l2)}
.pf-muted{color:var(--pf-l2);fopf-size:13px;line-height:1.35}
.pf-big{fopf-size:26px;fopf-weight:700;letter-spacing:-0.02em}
.pf-center{text-align:center}
.pf-pad{padding:0 16px}
.pf-scroll{padding-bottom:96px}
.pf-scrim-static{position:fixed;inset:0;z-index:59;background:rgba(0,0,0,0.4)}
.pf-code{width:44px;height:52px;border:0;border-radius:14px;background:var(--pf-fill);color:var(--pf-ink);font:inherit;fopf-size:22px;fopf-weight:700;text-align:center;outline:0}
.pf-code.on{background:var(--pf-card);box-shadow:0 0 0 2px var(--pf-green)}
.pf-dot{width:8px;height:8px;flex:0 0 8px;border-radius:999px;background:var(--pf-green)}
.pf-rows{margin-left:16px;margin-right:16px;border-radius:22px;background:var(--pf-card);overflow:hidden}
.pf-group .pf-rows{margin-left:0;margin-right:0}
.pf-row{display:flex;width:100%;min-height:52px;align-items:center;gap:12px;border:0;border-top:1px solid var(--pf-sep);
background:transparent;padding:8px 16px;text-align:left;font:inherit;color:inherit;cursor:pointer;
transition:background-color ${DUR.quick}ms ${EASE.standard}}
.pf-row:first-child{border-top:0}
.pf-row.pf-static{cursor:default}
.pf-row-main{display:flex;flex:1 1 auto;min-width:0;min-height:44px;align-items:center;gap:12px;padding:0;border:0;
background:none;font:inherit;color:inherit;text-align:left;cursor:pointer}
span.pf-row-main{cursor:inherit}
.pf-ico{display:flex;height:30px;width:30px;flex:0 0 30px;align-items:center;justify-content:center;border-radius:8px;color:#fff}
.pf-ico svg{width:18px;height:18px}
.pf-av{display:inline-flex;flex:0 0 auto;align-items:center;justify-content:center;border-radius:999px;color:#fff;
fopf-weight:700;letter-spacing:0}
.pf-row-b{min-width:0;flex:1 1 auto}
.pf-row-t{fopf-size:17px;line-height:1.25;color:var(--pf-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pf-row-t.danger{color:var(--pf-red)}
.pf-row-s{fopf-size:13px;line-height:1.25;color:var(--pf-l2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pf-row-r{display:flex;align-items:center;gap:8px;fopf-size:17px;color:var(--pf-l2);white-space:nowrap}
.pf-chev{flex:0 0 auto;margin-right:-4px;color:var(--pf-l3);width:18px;height:18px}
.pf-card{margin:4px 16px 0;border-radius:22px;background:var(--pf-card);padding:16px;box-shadow:0 0 0 1px var(--pf-line-ring,var(--pf-sep))}
.pf-card-title{margin-top:6px;fopf-size:21px;fopf-weight:700;line-height:1.15;letter-spacing:-0.02em}
.pf-emg-msg{display:block;width:100%;margin:6px 0 0;border:0;outline:0;background:transparent;color:inherit;padding:0;font:inherit;fopf-size:21px;fopf-weight:700;line-height:1.15;letter-spacing:-0.02em;resize:none;overflow:hidden}
.pf-card-sub{margin-top:2px;fopf-size:14px;line-height:1.3;color:var(--pf-l2)}
.pf-quote{margin:12px 16px 0;border-radius:18px;background:var(--pf-fill);padding:14px;fopf-size:15px;line-height:1.3}
.pf-quote-w{margin-bottom:4px;fopf-size:12px;fopf-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--pf-l2)}
.pf-note{margin:12px 16px 0;border-radius:16px;padding:12px 14px;fopf-size:13.5px;line-height:1.3}
.pf-note.gold{background:rgba(245,163,0,0.12);color:var(--gold-ink)}
.pf-note.indigo{background:rgba(88,86,214,0.12);color:var(--pf-indigo)}
html.dark .pf-note.indigo{color:#a5a3ff}
.pf-note.fill{background:var(--pf-fill);color:var(--pf-l2)}
.pf-badge{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:2px 8px;fopf-size:11px;fopf-weight:700;
line-height:1.4;text-transform:uppercase;letter-spacing:0.03em;width:fit-content}
.pf-badge.acc{background:var(--pf-acc-soft);color:var(--pf-acc)}
.pf-badge.gold{background:rgba(245,163,0,0.2);color:var(--gold-ink)}
.pf-badge.red{background:rgba(255,59,48,0.15);color:var(--pf-red)}
.pf-badge.indigo{background:rgba(88,86,214,0.15);color:var(--pf-indigo)}
.pf-badge.gray{background:var(--pf-fill);color:var(--pf-l2)}
.pf-badge.blue{background:rgba(10,132,255,0.15);color:var(--pf-blue)}
.pf-badge.pink{background:rgba(255,45,85,0.15);color:var(--pf-pink)}
.pf-foot{display:flex;flex-direction:column;gap:10px;margin-top:auto;padding:24px 20px calc(34px + env(safe-area-inset-bottom,0px))}
.pf-page.pf-tab .pf-foot{padding-bottom:calc(112px + env(safe-area-inset-bottom,0px))}
.pf-btn{position:relative;display:flex;width:100%;align-items:center;justify-content:center;gap:8px;border:0;
border-radius:999px;height:52px;padding:0 24px;font:inherit;fopf-size:17px;fopf-weight:600;cursor:pointer;
transition:transform ${PR15_TIMING.tapPress}ms ${EASE.standard},opacity ${DUR.quick}ms ${EASE.standard}}
.pf-btn:disabled{opacity:0.45;cursor:default}
.pf-btn svg{width:20px;height:20px;flex:0 0 auto}
.pf-btn.fill{background:var(--pf-acc-fill);color:var(--pf-on-acc)}
.pf-btn.tint{background:var(--pf-acc-soft);color:var(--pf-acc)}
.pf-btn.gray{background:var(--pf-fill);color:var(--pf-ink)}
.pf-btn.plain{background:transparent;color:var(--pf-acc)}
.pf-btn.danger{background:var(--pf-fill);color:var(--pf-red)}
.pf-btn.dangerFill{background:var(--pf-red);color:#fff}
.pf-btn.md{height:44px;fopf-size:16px;padding:0 20px}
.pf-btn.sm{width:fit-content;flex:0 0 auto;height:32px;fopf-size:14px;padding:0 16px}
.pf-btn.sm::after{content:"";position:absolute;inset:-6px}
.pf-btn.sm svg{width:15px;height:15px}
.pf-toggle{position:relative;display:inline-flex;flex:0 0 auto;width:51px;height:31px;border:0;border-radius:999px;
padding:0;background:var(--pf-fill2);cursor:pointer;transition:background-color ${DUR.quick}ms ${EASE.standard}}
.pf-toggle.on{background:var(--pf-green)}
.pf-toggle:disabled{opacity:0.5}
.pf-toggle::after{content:"";position:absolute;inset:-7px -4px}
.pf-toggle-k{position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:999px;background:#fff;
box-shadow:0 1px 3px rgba(0,0,0,0.25);transition:transform ${DUR.quick}ms ${EASE.standard}}
.pf-toggle.on .pf-toggle-k{transform:translateX(20px)}
.pf-chip{display:inline-flex;height:34px;align-items:center;gap:6px;border:0;border-radius:999px;padding:0 14px;
background:var(--pf-fill);color:var(--pf-ink);font:inherit;fopf-size:14px;fopf-weight:600;cursor:pointer}
.pf-chip.on{background:var(--pf-ink);color:var(--pf-bg)}
.pf-seg{display:flex;height:34px;border-radius:999px;background:var(--pf-fill);padding:3px}
.pf-seg-i{display:flex;flex:1 1 0;align-items:center;justify-content:center;border:0;border-radius:999px;
background:transparent;color:var(--pf-l2);font:inherit;fopf-size:13px;fopf-weight:600;cursor:pointer}
.pf-seg-i.on{background:var(--pf-card);color:var(--pf-ink);box-shadow:0 1px 2px rgba(0,0,0,0.12)}
.pf-field-label{margin-bottom:6px;padding:0 4px;fopf-size:13px;fopf-weight:600;color:var(--pf-l2)}
.pf-field{display:flex;height:54px;align-items:center;gap:12px;border-radius:16px;background:var(--pf-fill);padding:0 16px;
fopf-size:17px;color:var(--pf-ink)}
.pf-field.focus{background:var(--pf-card);box-shadow:0 0 0 2px var(--pf-acc)}
.pf-field svg{width:20px;height:20px;flex:0 0 auto;color:var(--pf-l2)}
.pf-field-v{min-width:0;flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pf-caret{display:inline-block;margin-left:1px;height:20px;width:2px;transform:translateY(4px);background:var(--pf-acc)}
.pf-area{min-height:110px;border-radius:16px;background:var(--pf-card);padding:14px;fopf-size:16px;line-height:1.3;
box-shadow:0 0 0 2px var(--pf-acc);width:100%;border:0;resize:none;fopf-family:inherit;color:var(--pf-ink)}
.pf-progress{position:relative;height:6px;border-radius:999px;background:var(--pf-fill);overflow:hidden}
.pf-progress > i,.pf-progress .pf-bar-fill{display:block;height:100%;border-radius:999px;background:var(--pf-acc);transform-origin:left center}
.pf-hero{display:flex;align-items:center;gap:12px;margin:0 16px;border-radius:24px;padding:16px;
background:var(--brand-glow);color:#fff;border:0;font:inherit;text-align:left;width:calc(100% - 32px);cursor:pointer}
.pf-hero-ico{display:flex;height:48px;width:48px;flex:0 0 48px;align-items:center;justify-content:center;border-radius:16px;background:rgba(255,255,255,0.2)}
.pf-hero-ico svg{width:26px;height:26px}
.pf-hero-t{fopf-size:18px;fopf-weight:700;line-height:1.2}
.pf-hero-s{fopf-size:13px;line-height:1.25;color:rgba(255,255,255,0.8)}
.pf-rolecard{display:flex;width:100%;align-items:center;gap:12px;border:0;border-radius:22px;background:var(--pf-fill);
padding:14px;text-align:left;font:inherit;color:inherit;cursor:pointer;
transition:transform ${PR15_TIMING.tapPress}ms ${EASE.standard}}
.pf-role-ico{display:flex;height:48px;width:48px;flex:0 0 48px;align-items:center;justify-content:center;border-radius:15px;color:#fff}
.pf-role-ico svg{width:24px;height:24px}
.pf-role-t{fopf-size:17px;fopf-weight:600;line-height:1.25}
.pf-role-s{fopf-size:13px;line-height:1.25;color:var(--pf-l2)}
.pf-rolecard-off{opacity:0.55;cursor:default}
.pf-rolecard-off:active{background:var(--pf-fill);transform:none}
.pf-role-off{margin-top:4px;fopf-size:13px;fopf-weight:600;line-height:1.25;color:var(--pf-l2)}
.pf-stats{display:flex;gap:10px;padding:0 16px}
.pf-stat{flex:1 1 0;border-radius:20px;background:var(--pf-fill);padding:14px}
.pf-stat-v{fopf-size:24px;fopf-weight:700;letter-spacing:-0.03em;line-height:1.15}
.pf-stat-l{fopf-size:12px;color:var(--pf-l2)}
.pf-steps{margin:12px 16px 0;border-radius:22px;background:var(--pf-card);padding:16px;display:flex;flex-direction:column;gap:12px}
.pf-step{display:flex;align-items:center;gap:12px}
.pf-step-d{display:flex;height:24px;width:24px;flex:0 0 24px;align-items:center;justify-content:center;border-radius:999px;
box-shadow:inset 0 0 0 2px var(--pf-l3);color:#fff}
.pf-step-d.on{background:var(--pf-acc-fill);box-shadow:none;color:var(--pf-on-acc)}
.pf-step-t{fopf-size:15px;fopf-weight:600}
.pf-step-s{fopf-size:12.5px;color:var(--pf-l2)}
.pf-bar{position:relative;display:flex;height:42px;align-items:center;overflow:hidden;border-radius:14px;background:var(--pf-fill);
padding:0 14px;fopf-size:15px;fopf-weight:600}
.pf-bar-fill{position:absolute;top:0;bottom:0;left:0;background:var(--pf-acc-soft);transform-origin:left center}
.pf-bar-t{position:relative;flex:1 1 auto}
.pf-bar-v{position:relative}
.pf-pollbar{position:relative;height:56px;overflow:hidden;border-radius:18px;background:var(--pf-fill)}
.pf-pollbar-fill{position:absolute;top:0;bottom:0;left:0;opacity:0.3;transform-origin:left center}
.pf-pollbar-t{position:relative;display:flex;height:100%;align-items:center;justify-content:space-between;padding:0 16px;
fopf-size:17px;fopf-weight:600}
.pf-poll-q{padding:8px 20px 0;fopf-size:24px;fopf-weight:700;line-height:1.18;letter-spacing:-0.02em}
.pf-poll-body{margin-top:20px;padding:0 16px;display:flex;flex-direction:column;gap:12px}
.pf-poll-foot{margin-top:12px;text-align:center;fopf-size:13px;color:var(--pf-l2)}
.pf-fact-note{margin:12px 16px 0;border-radius:16px;padding:12px 14px;fopf-size:13.5px;line-height:1.3}
.pf-file-preview{margin-top:12px;height:180px;border-radius:14px;background:var(--pf-fill);position:relative;overflow:hidden}
.pf-readcard{margin:4px 16px 0;border-radius:24px;background:var(--pf-fill);padding:16px}
.pf-read-num{fopf-size:34px;fopf-weight:700;line-height:1.05}
.pf-read-den{fopf-size:18px;fopf-weight:400;color:var(--pf-l2)}
.pf-read-pct{fopf-size:22px;fopf-weight:700;color:var(--pf-acc)}
.pf-read-l{fopf-size:13px;color:var(--pf-l2)}
.pf-answer{margin:0 16px 10px;border-radius:20px;background:var(--pf-card);padding:14px;box-shadow:0 0 0 1px var(--pf-sep)}
.pf-answer-h{display:flex;align-items:center;gap:8px}
.pf-answer-n{fopf-size:14px;fopf-weight:600}
.pf-answer-b{margin-top:8px;fopf-size:15px;line-height:1.3}
.pf-answer-m{margin-top:4px;fopf-size:12px;color:var(--pf-l2)}
.pf-answer-a{display:flex;gap:8px;margin-top:10px}
.pf-answer-note{margin-top:8px;border-radius:12px;background:var(--pf-fill);padding:8px 10px;fopf-size:13px;color:var(--pf-l2)}
.pf-sheet-wrap{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center}
.pf-scrim{position:absolute;inset:0;background:rgba(0,0,0,0.4);border:0;padding:0;cursor:pointer}
.pf-sheet{position:relative;width:100%;max-width:520px;background:var(--pf-bg);color:var(--pf-ink);
border-radius:40px 40px 0 0;padding:8px 0 calc(24px + env(safe-area-inset-bottom,0px));max-height:82dvh;overflow:auto;
animation:pf-sheet-in ${PR15_TIMING.sheet}ms ${EASE.ios} 1 both}
.pf-sheet.pf-sheet-tall{min-height:520px}
.pf-toggle-row{margin-top:12px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 20px;fopf-size:15px;color:var(--pf-ink)}
.pf-sheet-grab{width:38px;height:5px;border-radius:999px;background:var(--pf-l3);margin:0 auto 6px}
.pf-sheet-h{position:relative;display:flex;height:50px;align-items:center;justify-content:center}
.pf-sheet-t{fopf-size:17px;fopf-weight:600}
.pf-sheet-x{position:absolute;right:16px;display:flex;height:32px;width:32px;align-items:center;justify-content:center;
border:0;border-radius:999px;background:var(--pf-fill);color:var(--pf-ink);cursor:pointer}
.pf-sheet-body{padding:0 20px}
.pf-sheet-close{position:absolute;inset:-6px}
.pf-modal-wrap{position:fixed;inset:0;z-index:65;display:flex;align-items:center;justify-content:center;padding:24px}
.pf-modal{position:relative;width:290px;border-radius:30px;background:var(--pf-card);padding:24px 20px;text-align:center;
box-shadow:0 12px 40px rgba(0,0,0,0.3);animation:pf-modal-in ${PR15_TIMING.modal}ms ${EASE.standard} 1 both}
.pf-modal-t{fopf-size:17px;fopf-weight:600}
.pf-modal-m{margin-top:4px;fopf-size:14px;line-height:1.3;color:var(--pf-ink)}
.pf-modal-a{display:flex;flex-direction:column;gap:8px;margin-top:18px}
.pf-sheet-field{display:flex;height:48px;align-items:center;border-radius:14px;background:var(--pf-fill);padding:0 14px;
fopf-size:16px;color:var(--pf-ink);width:100%;border:0;fopf-family:inherit}
.pf-sheet-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid var(--pf-sep);fopf-size:15px}
.pf-sheet-row:first-child{border-top:0}
.pf-chips{display:flex;flex-wrap:wrap;gap:8px}
.pf-stamp{position:absolute;right:14px;top:14px;display:flex;height:34px;width:34px;align-items:center;justify-content:center;
border-radius:999px;background:var(--pf-acc-fill);color:var(--pf-on-acc);animation:pf-stamp-pop ${PR15_TIMING.stamp}ms ${EASE.standard} 1 both}
.pf-stamp svg{width:18px;height:18px}
.pf-m-stamp-check{stroke-dasharray:24;stroke-dashoffset:0}
.pf-history{margin:12px 16px 0;border-radius:16px;background:var(--pf-card);box-shadow:0 0 0 1px var(--pf-sep);overflow:hidden}
.pf-history-sum{display:flex;min-height:44px;cursor:pointer;align-items:center;gap:8px;padding:0 14px;fopf-size:14px;
fopf-weight:600;color:var(--pf-l2);list-style:none}
.pf-history-sum::-webkit-details-marker{display:none}
.pf-history-b{padding:0 14px 12px;fopf-size:13.5px;line-height:1.35;color:var(--pf-l2)}
.pf-error{margin:10px 20px 0;border-radius:14px;background:rgba(255,59,48,0.12);color:var(--pf-red);padding:10px 12px;
fopf-size:13px;line-height:1.3}
.pf-spacer{height:12px}
@keyframes pf-sheet-in{from{transform:translateY(100%)}to{transform:translateY(0)}}
@keyframes pf-modal-in{from{transform:scale(0.94);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes pf-stamp-pop{0%{transform:scale(1.35);opacity:0}60%{opacity:1}100%{transform:scale(1);opacity:1}}
@keyframes pf-fade-in{from{opacity:0}to{opacity:1}}
.pf-pane.pf-still-enter{animation:pf-fade-in ${PR15_TIMING.still}ms ${EASE.standard} 1 both}
.pf-press:active{transform:scale(${GESTURE.pressScale})}
.pf-row:active,.pf-rolecard:active{background:var(--pf-fill2)}
@media (prefers-reduced-motion: reduce){
.pf-press:active,.pf-btn:active,.pf-rolecard:active{transform:none}
.pf-row:active,.pf-rolecard:active{background:transparent}
.pf-sheet,.pf-modal,.pf-stamp,.pf-pane.pf-still-enter{animation:pf-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
.pf-btn,.pf-toggle,.pf-toggle-k,.pf-row{transition:none}
}
html[data-reduce-motion="true"] .pf-press:active,
html[data-reduce-motion="true"] .pf-btn:active,
html[data-reduce-motion="true"] .pf-rolecard:active{transform:none}
html[data-reduce-motion="true"] .pf-sheet,
html[data-reduce-motion="true"] .pf-modal,
html[data-reduce-motion="true"] .pf-stamp,
html[data-reduce-motion="true"] .pf-pane.pf-still-enter{animation:pf-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
html[data-reduce-motion="true"] .pf-btn,
html[data-reduce-motion="true"] .pf-toggle,
html[data-reduce-motion="true"] .pf-toggle-k,
html[data-reduce-motion="true"] .pf-row{transition:none}

/* Chapter 16 additions — Standard tier max 480 ms; static lock/widget frames never animate. */
.pf-static-enter{animation:none !important}
.pf-notif-page{padding-bottom:0}
.pf-large-head{display:flex;align-items:center;justify-content:space-between;padding:8px 18px 4px}
.pf-large-t{fopf-size:30px;fopf-weight:700;letter-spacing:-0.03em}
.pf-round-btn{width:38px;height:38px;min-width:38px;border:0;border-radius:999px;background:var(--pf-fill);color:var(--pf-ink);display:flex;align-items:center;justify-content:center;padding:0}
.pf-chips{display:flex;gap:8px;padding:10px 16px 4px;overflow-x:auto;scrollbar-width:none}
.pf-chip{border:0;border-radius:999px;background:var(--pf-fill);color:var(--pf-ink);font:inherit;fopf-size:13px;fopf-weight:600;padding:0 14px;min-height:36px;display:inline-flex;align-items:center}
.pf-chip.on{background:#111;color:#fff}
html.dark .pf-chip.on{background:#fff;color:#111}
.pf-sec-h{padding:16px 18px 6px;fopf-size:15px;fopf-weight:700;letter-spacing:-0.01em;color:var(--pf-ink)}
.pf-list{display:flex;flex-direction:column}
.pf-list-top{margin-top:8px}
.pf-row2{display:flex;align-items:center;gap:12px;width:100%;min-height:64px;border:0;border-top:1px solid var(--pf-sep);background:transparent;padding:9px 16px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.pf-row2:first-child{border-top:0}
.pf-list-top .pf-row2{border-top:0}
.pf-static-row{cursor:default}
.pf-row2-b{flex:1 1 auto;min-width:0}
.pf-row2-t{display:block;fopf-size:14.5px;fopf-weight:500;line-height:1.28;color:var(--pf-ink)}
.pf-row2-s{display:block;margin-top:1px;fopf-size:12px;line-height:1.25;color:var(--pf-l2)}
.pf-row-action{margin-top:5px;display:flex}
.pf-row-r{flex:none;fopf-size:12px;color:var(--pf-l2);display:flex;align-items:center;gap:6px}
.pf-tinted{animation:pf-new-in 480ms cubic-bezier(0.2,0,0,1) 1 both}
@keyframes pf-new-in{0%{opacity:0;transform:translateY(-10px);background:rgba(52,199,89,.14)}60%{opacity:1;transform:none;background:rgba(52,199,89,.14)}100%{opacity:1;transform:none;background:transparent}}
@media (prefers-reduced-motion: reduce){.pf-tinted{animation:none}}
html[data-reduce-motion="true"] .pf-tinted{animation:none}
.pf-thumb{width:40px;height:40px;border-radius:10px;display:block;flex:none}
.pf-thumb-a{background:linear-gradient(135deg,#7a9be6,#e6a15c)}
.pf-thumb-b{background:linear-gradient(135deg,#26547c,#ef476f)}
.pf-thumb-c{background:linear-gradient(135deg,#7dcfb6,#2a9d8f)}
.pf-inline-btn{border:0;border-radius:999px;background:#1e8f55;color:#fff;font:inherit;fopf-size:11px;fopf-weight:700;padding:0 12px;min-height:28px;display:inline-flex;align-items:center}
.pf-center-link{display:block;margin:18px auto 0;border:0;background:none;color:#1e8f55;font:inherit;fopf-size:14px;fopf-weight:600;padding:0 12px}
.pf-nav-link{border:0;background:none;color:#1e8f55;font:inherit;fopf-size:14px;fopf-weight:600;padding:0 2px;min-height:44px}
.pf-official-card{display:flex;align-items:flex-start;gap:10px;width:100%;margin:6px 14px 0;width:calc(100% - 28px);border:0;border-radius:14px;background:#fff7e6;box-shadow:0 0 0 1px rgba(201,138,0,.25);padding:10px;text-align:left;font:inherit;color:inherit}
html.dark .pf-official-card{background:#2f2816;box-shadow:0 0 0 1px rgba(255,179,64,.25)}
.pf-official-ico{width:32px;height:32px;border-radius:999px;background:#e6a319;color:#fff;display:flex;align-items:center;justify-content:center;flex:none}
.pf-official-k{display:block;fopf-size:10px;fopf-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#a16b00}
html.dark .pf-official-k{color:#ffcf80}
.pf-official-t{display:block;margin-top:2px;fopf-size:13.5px;fopf-weight:600;line-height:1.28}
.pf-sheet-page{position:relative;min-height:100dvh;background:#0d0d0f;overflow:hidden}
.pf-sheet-scrim{position:absolute;inset:0;background:rgba(0,0,0,.55)}
.pf-vouch-sheet{position:absolute;left:10px;right:10px;bottom:0;border-radius:26px 26px 0 0;background:var(--pf-card);padding:8px 18px 26px;box-shadow:0 -8px 30px rgba(0,0,0,.25)}
.pf-vouch-x{position:absolute;top:14px;right:14px;width:32px;height:32px;border:0;border-radius:999px;background:var(--pf-fill);color:var(--pf-ink);display:flex;align-items:center;justify-content:center}
.pf-vouch-body{display:flex;flex-direction:column;align-items:center;text-align:center;padding-top:8px}
.pf-vouch-name{margin-top:10px;fopf-size:20px;fopf-weight:700}
.pf-vouch-sub{margin-top:2px;fopf-size:12px;color:var(--pf-l2)}
.pf-vouch-note{margin-top:12px;border-radius:14px;background:var(--pf-fill);padding:12px;fopf-size:12.5px;line-height:1.35;color:var(--pf-ink)}
.pf-vouch-actions{width:100%;margin-top:14px;display:flex;flex-direction:column;gap:8px}
.pf-link-btn{border:0;background:none;color:var(--pf-l2);font:inherit;fopf-size:12px;padding:0 8px;display:inline-flex;align-items:center;justify-content:center}
.pf-empty-body{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 34px 80px}
.pf-empty-ico{width:64px;height:64px;border-radius:999px;background:var(--pf-fill);display:flex;align-items:center;justify-content:center;color:var(--pf-l2);margin-bottom:14px}
.pf-empty-t{fopf-size:18px;fopf-weight:700}
.pf-empty-s{margin-top:6px;fopf-size:13px;line-height:1.35;color:var(--pf-l2)}
.pf-lock{position:relative;min-height:100dvh;overflow:hidden;color:#fff;background:#20262b}
.pf-lock-bg{position:absolute;inset:0;background:
radial-gradient(120% 70% at 20% 92%, rgba(199,84,114,.9) 0%, rgba(199,84,114,0) 60%),
radial-gradient(90% 60% at 85% 20%, rgba(120,150,170,.8) 0%, rgba(120,150,170,0) 65%),
linear-gradient(170deg,#5d6e7a 0%,#26313a 55%,#14181c 100%)}
.pf-lock-clock{position:relative;text-align:center;padding-top:48px}
.pf-lock-date{fopf-size:14px;fopf-weight:600;opacity:.95}
.pf-lock-time{fopf-size:72px;fopf-weight:300;line-height:1.05;letter-spacing:-0.02em;margin-top:2px}
.pf-lock-stack{position:relative;display:flex;flex-direction:column;gap:10px;padding:118px 10px 0}
.pf-lock-card{display:flex;align-items:flex-start;gap:10px;width:100%;border:0;border-radius:18px;background:rgba(238,240,238,.86);color:#111;padding:11px 12px;text-align:left;font:inherit}
.pf-lock-ico{width:28px;height:28px;border-radius:8px;background:#1e8f55;color:#fff;display:flex;align-items:center;justify-content:center;flex:none}
.pf-lock-h{display:flex;justify-content:space-between;gap:8px;fopf-size:13px;fopf-weight:700}
.pf-lock-app{fopf-size:12px;fopf-weight:600;color:#555}
.pf-lock-when{fopf-size:11px;fopf-weight:500;color:#6b6b6b;flex:none}
.pf-lock-b{display:block;margin-top:2px;fopf-size:12px;line-height:1.3;color:#333}
.pf-lock-open{box-shadow:0 0 0 2px rgba(255,255,255,.35)}
.pf-lock-actions-row{display:flex;gap:8px;padding:0 2px}
.pf-lock-act{flex:1;border:0;border-radius:999px;background:rgba(238,240,238,.86);color:#111;font:inherit;fopf-size:13px;fopf-weight:700;min-height:40px;display:flex;align-items:center;justify-content:center;gap:6px}
.pf-lock-act.on{background:#1e8f55;color:#fff}
.pf-lock-compact{align-items:center}
.pf-lock-undo{border:0;background:none;color:#1e8f55;font:inherit;fopf-size:13px;fopf-weight:700;min-height:36px;padding:0 4px}
.pf-widget-home{min-height:100dvh;background:linear-gradient(165deg,#e8f5ee 0%,#eef2f7 45%,#e6e1f6 100%);padding:0 12px 20px;color:#111}
html.dark .pf-widget-home{background:linear-gradient(165deg,#15231b 0%,#161a21 45%,#1c1830 100%);color:#fff}
.pf-widget-status{display:flex;justify-content:space-between;align-items:center;padding:12px 10px 14px;fopf-size:13px;fopf-weight:700}
.pf-widget-sig{display:flex;gap:4px;align-items:flex-end}
.pf-widget-sig i{display:block;width:8px;height:12px;border-radius:4px;background:#111;fopf-style:normal}
html.dark .pf-widget-sig i{background:#fff}
.pf-widgets-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.pf-wgt{display:flex;flex-direction:column;align-items:flex-start;gap:4px;border:0;border-radius:22px;padding:14px;text-align:left;font:inherit;color:#fff;min-height:128px;box-shadow:0 8px 20px rgba(20,30,50,.12)}
.pf-wgt-class{grid-column:1;background:linear-gradient(155deg,#1e8f55,#0b5a35)}
.pf-wgt-streak{grid-column:2;background:#fff;box-shadow:0 8px 20px rgba(20,30,50,.1)}
.pf-wgt-drop{grid-column:1 / span 2;background:linear-gradient(155deg,#5b4fd6,#2e2795);min-height:112px}
.pf-wgt-k{fopf-size:10px;fopf-weight:700;letter-spacing:.06em;text-transform:uppercase;opacity:.95}
.pf-wgt-big{fopf-size:21px;fopf-weight:800;line-height:1.1;letter-spacing:-0.01em}
.pf-wgt-s{fopf-size:11px;opacity:.92;line-height:1.3}
.pf-wgt-foot{margin-top:auto;fopf-size:10px;fopf-weight:600;opacity:.9}
.pf-wgt-row{display:flex;justify-content:space-between;align-items:center;width:100%}
.pf-wgt-chats{background:#fff;color:#111;grid-column:1;min-height:172px;gap:6px;box-shadow:0 8px 20px rgba(20,30,50,.1)}
.pf-wgt-badge{width:20px;height:20px;border-radius:999px;background:#ff3b30;color:#fff;fopf-size:10px;fopf-weight:700;display:flex;align-items:center;justify-content:center}
.pf-wgt-chat{display:flex;align-items:center;gap:5px;fopf-size:10px}
.pf-wgt-chat b{display:block;fopf-size:10px;line-height:1.15}
.pf-wgt-chat i{display:block;fopf-style:normal;fopf-size:9px;color:#6b6b6b;line-height:1.2}
.pf-wgt-chat .pf-av{width:22px;height:22px;fopf-size:8px}
.pf-wgt-checkin{background:linear-gradient(155deg,#ff8a7a,#ff4f4f);grid-column:2;min-height:172px;gap:2px}
.pf-wgt-checkin .pf-wgt-big{fopf-size:17px}
.pf-wgt-clash{grid-column:1 / span 2;background:linear-gradient(155deg,#5b4fd6,#2e2795);min-height:122px;gap:8px}
.pf-clash-row{display:flex;align-items:center;gap:8px;width:100%;fopf-size:11px}
.pf-clash-n{width:8px;fopf-weight:700}
.pf-clash-l{width:108px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pf-clash-bar{flex:1;height:8px;border-radius:999px;background:rgba(255,255,255,.22);overflow:hidden}
.pf-clash-bar i{display:block;height:100%;border-radius:999px;background:#6fe3a0}
/* Chapter 15 · Profile & Identity surfaces */
.p15-scroll{flex:1 1 auto;overflow-y:auto;-webkit-overflow-scrolling:touch}
.pf-cover{height:118px;background:linear-gradient(135deg,#1fa855 0%,#0f7a43 55%,#07552d 100%);position:relative}
html.dark .pf-cover{background:linear-gradient(135deg,#155c36 0%,#0b3b23 100%)}
.pf-gear{position:absolute;top:12px;right:14px;display:flex;height:38px;width:38px;align-items:center;justify-content:center;border:0;border-radius:999px;background:rgba(0,0,0,.38);color:#fff;cursor:pointer}
.pf-round-ov{position:absolute;top:12px;display:flex;height:38px;width:38px;align-items:center;justify-content:center;border:0;border-radius:999px;background:rgba(0,0,0,.3);color:#fff;cursor:pointer}
.pf-round-ov.l{left:14px}.pf-round-ov.r{right:14px}
.p15-avwrap{position:relative;z-index:2;margin:-44px 0 0 16px;width:88px;height:88px;border-radius:999px;background:var(--pf-bg);padding:4px;display:flex}
.p15-avwrap.centered{margin:-44px auto 0}
.p15-av{display:flex;width:80px;height:80px;flex:0 0 80px;align-items:center;justify-content:center;border-radius:999px;color:#fff;font-size:25px;font-weight:700;background:linear-gradient(135deg,#8a6a58,#3c2c25);overflow:hidden}
.p15-av.sm{width:48px;height:48px;flex:0 0 48px;font-size:16px}
.p15-av.md{width:64px;height:64px;flex:0 0 64px;font-size:20px}
.p15-av.lg{width:84px;height:84px;flex:0 0 84px;font-size:27px}
.p15-av.a1{background:linear-gradient(135deg,#d38d5f,#7a4b2e)}
.p15-av.a2{background:linear-gradient(135deg,#c76a5a,#6d2d2d)}
.p15-av.a3{background:linear-gradient(135deg,#8f6a52,#3d2a20)}
.p15-av.a4{background:linear-gradient(135deg,#c99a6b,#6b4426)}
.p15-av.a5{background:linear-gradient(135deg,#7f8fa6,#39465a)}
.p15-av.a6{background:linear-gradient(135deg,#b07a6a,#5a332b)}
.p15-av.ring-green{box-shadow:0 0 0 3px #25c26e}
.p15-av.ring-gold{box-shadow:0 0 0 3px #f5a300}
.p15-av.ring-blue{box-shadow:0 0 0 3px #3b82f6}
.p15-av.ring-aurora{box-shadow:0 0 0 3px #8b5cf6,0 0 0 5px #22d3ee}
.p15-av.ring-flame{box-shadow:0 0 0 3px #ff7a1a}
.p15-av.ring-white{box-shadow:0 0 0 3px #fff}
.pf-body{padding:0 20px}
.pf-name{display:flex;align-items:center;gap:6px;margin-top:10px;font-size:24px;font-weight:700;line-height:1.15;letter-spacing:-0.02em}
.pf-name.centered{justify-content:center;font-size:21px;margin-top:14px}
.pf-vf{display:inline-flex;align-items:center;color:#25c26e}
.pf-vf.gold{color:#f5a300}
.pf-name .pf-vf svg{width:19px;height:19px}
.pf-handle{font-size:13px;line-height:1.3;color:var(--pf-l2);margin-top:2px}
.pf-bio{font-size:14.5px;line-height:1.35;margin-top:5px;overflow:hidden}
.p15-stats{display:flex;gap:24px;padding:14px 20px 0}
.p15-stat-v{font-size:19px;font-weight:700;line-height:1.15}
.p15-stat-l{font-size:11.5px;color:var(--pf-l2);margin-top:1px}
.pf-acts{display:flex;gap:10px;flex-wrap:wrap;padding:14px 20px 0}
.pf-pill{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:38px;padding:0 16px;border:0;border-radius:999px;background:var(--pf-fill);font:inherit;font-size:13.5px;font-weight:600;color:var(--pf-ink);cursor:pointer;white-space:nowrap;position:relative}
.pf-pill svg{width:16px;height:16px}
.pf-pill.on{background:var(--pf-acc-fill);color:#fff}
.pf-pill.line{background:transparent;box-shadow:0 0 0 1px var(--pf-sep)}
.pf-pill.sm{height:32px;padding:0 12px;font-size:12.5px}
.pf-pill.sm::after{content:"";position:absolute;inset:-6px -2px}
.p15-tabs{display:flex;margin-top:16px;border-bottom:1px solid var(--pf-sep)}
.p15-tab{position:relative;flex:1;height:41px;border:0;background:none;font:inherit;font-size:13px;font-weight:600;color:var(--pf-l2);cursor:pointer}
.p15-tab.on{color:var(--pf-ink);background:linear-gradient(var(--pf-ink),var(--pf-ink)) center bottom / 52% 2px no-repeat}
.pf-itabs{display:flex;margin-top:14px;border-top:1px solid var(--pf-sep);border-bottom:1px solid var(--pf-sep)}
.pf-itab{position:relative;display:flex;flex:1;height:44px;align-items:center;justify-content:center;border:0;background:none;color:var(--pf-l3);cursor:pointer}
.pf-itab.on{color:var(--pf-ink);background:linear-gradient(var(--pf-ink),var(--pf-ink)) center bottom / 48% 2px no-repeat}
.pf-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px}
.p15-ph{position:relative;display:block;aspect-ratio:1;border:0;padding:0;overflow:hidden;cursor:pointer;background:#888}
.p15-ph.a{background:linear-gradient(140deg,#c5a58a,#6b4a35 55%,#2f3b2a)}
.p15-ph.b{background:linear-gradient(140deg,#b7c2c9,#6d7b84 55%,#3e4a52)}
.p15-ph.c{background:linear-gradient(140deg,#d7b36a,#8b6b2e 55%,#3f3a1f)}
.p15-ph.d{background:linear-gradient(140deg,#9db6c9,#4b6480 55%,#26344a)}
.p15-ph.e{background:linear-gradient(140deg,#d9a4a4,#8a4b4b 55%,#402323)}
.p15-ph.f{background:linear-gradient(140deg,#a9c7a0,#557a4b 55%,#2b3d26)}
.p15-ph.g{background:linear-gradient(140deg,#b6a8d9,#5c4b8a 55%,#2e2547)}
.p15-ph.h{background:linear-gradient(140deg,#d6c48f,#8d7a42 55%,#40381e)}
.p15-ph-c{position:absolute;left:6px;bottom:6px;display:flex;align-items:center;gap:3px;color:#fff;font-size:11px;font-weight:600;text-shadow:0 1px 3px rgba(0,0,0,.5)}
.p15-ph-c svg{width:12px;height:12px}
.pf-sect{margin:18px 20px 0;font-size:11.5px;font-weight:700;letter-spacing:.05em;color:var(--pf-l2)}
.p15-list{margin:8px 16px 0;border-radius:18px;background:var(--pf-card);box-shadow:0 0 0 1px var(--pf-sep);overflow:hidden}
.p15-list .p15-row{padding-left:14px;padding-right:14px}
.p15-row{display:flex;width:100%;min-height:56px;align-items:center;gap:12px;border:0;border-top:1px solid var(--pf-sep);background:transparent;padding:8px 16px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.p15-row:first-child{border-top:0}
.p15-row.plain{cursor:default}
.p15-row-b{flex:1 1 auto;min-width:0}
.p15-row-t{display:block;font-size:15px;font-weight:600;line-height:1.25;color:var(--pf-ink)}
.p15-row-s{display:block;font-size:12px;line-height:1.3;color:var(--pf-l2);margin-top:1px}
.p15-row-r{font-size:13px;color:var(--pf-l2);white-space:nowrap;display:flex;align-items:center;gap:6px}
.p15-ico{display:flex;height:32px;width:32px;flex:0 0 32px;align-items:center;justify-content:center;border-radius:9px;color:#fff}
.p15-ico svg{width:18px;height:18px}
.p15-ico.round{border-radius:999px;height:36px;width:36px;flex:0 0 36px}
.p15-seg{display:flex;height:36px;border-radius:999px;background:var(--pf-fill);padding:3px}
.p15-seg-i{flex:1 1 0;border:0;border-radius:999px;background:transparent;font:inherit;font-size:12.5px;font-weight:600;color:var(--pf-l2);cursor:pointer}
.p15-seg-i.on{background:var(--pf-card);color:var(--pf-ink);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.pf-collect{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:12px 16px 0}
.pf-coll{position:relative;display:flex;flex-direction:column;border:0;border-radius:16px;background:var(--pf-card);padding:0;overflow:hidden;text-align:left;font:inherit;color:inherit;box-shadow:0 0 0 1px var(--pf-sep);cursor:pointer}
.pf-coll-img{height:96px;position:relative;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:1px;background:var(--pf-sep)}
.pf-coll-img i{display:block}
.pf-coll-img .p15-ph{aspect-ratio:auto;height:100%;min-height:0}
.pf-coll-b{padding:9px 12px 11px}
.pf-coll-t{display:block;font-size:14px;font-weight:700;line-height:1.2}
.pf-coll-s{display:block;font-size:11.5px;color:var(--pf-l2);margin-top:2px}
.pf-coll-add{display:flex;flex-direction:column;align-items:center;justify-content:center;aspect-ratio:1;border:0;border-radius:16px;background:var(--pf-fill);color:var(--pf-acc);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.pf-mutual{display:flex;align-items:center;gap:8px;padding:12px 20px 0;font-size:12px;color:var(--pf-l2)}
.pf-mutual-avs{display:flex}
.pf-mutual-avs .p15-av{width:22px;height:22px;flex:0 0 22px;font-size:8px;margin-left:-7px;box-shadow:0 0 0 1.5px var(--pf-card)}
.pf-mutual-avs .p15-av:first-child{margin-left:0}
.pf-seal{display:inline-flex;align-items:center;gap:4px;border-radius:999px;background:rgba(245,163,0,.16);padding:3px 9px;font-size:10px;font-weight:700;letter-spacing:.04em;color:#a86a00;text-transform:uppercase}
html.dark .pf-seal{color:#ffb340}
.p15-rolecard{margin:0 16px 10px;border-radius:20px;background:var(--pf-card);box-shadow:0 0 0 1px var(--pf-sep);padding:14px;display:flex;gap:12px;align-items:flex-start;cursor:pointer;width:calc(100% - 32px);border:0;text-align:left;font:inherit;color:inherit}
.pf-roleico{display:flex;height:44px;width:44px;flex:0 0 44px;align-items:center;justify-content:center;border-radius:14px;color:#fff}
.pf-roleico svg{width:22px;height:22px}
.pf-mid{display:flex;flex-direction:column;align-items:center;text-align:center;padding:24px 32px 0}
.pf-mid-ico{display:flex;height:58px;width:58px;align-items:center;justify-content:center;border-radius:999px;background:var(--pf-fill);color:var(--pf-l2);margin-bottom:12px}
.pf-mid-t{font-size:17px;font-weight:700;line-height:1.25}
.pf-mid-s{font-size:12.5px;line-height:1.4;color:var(--pf-l2);margin-top:4px}
.pf-emptycard{margin:22px 16px 0;border-radius:20px;background:var(--pf-fill);padding:20px 16px;display:flex;flex-direction:column;align-items:center;text-align:center}
.pf-privacy-card{margin:26px 16px 0;border-radius:20px;background:var(--pf-fill);padding:26px 20px;display:flex;flex-direction:column;align-items:center;text-align:center}
.pf-priv-ico{display:flex;height:46px;width:46px;align-items:center;justify-content:center;border-radius:999px;background:var(--pf-fill2);color:var(--pf-l2);margin-bottom:10px}
.p15-badges{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:8px 16px 0}
.p15-badge{border-radius:20px;background:var(--pf-card);box-shadow:0 0 0 1px var(--pf-sep);padding:12px 10px 13px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:7px;border:0;font:inherit;color:inherit;cursor:pointer}
.p15-badge-ico{display:flex;height:44px;width:44px;align-items:center;justify-content:center;border-radius:14px;color:#fff}
.p15-badge-ico svg{width:22px;height:22px}
.p15-badge-ico.locked{background:var(--pf-fill2);color:var(--pf-l3)}
.p15-badge-k{font-size:11.5px;font-weight:700;line-height:1.2}
.p15-badge-s{font-size:10px;line-height:1.2;color:var(--pf-l2)}
.pf-theme-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px 12px;padding:10px 16px 0}
.pf-theme{display:flex;flex-direction:column;gap:6px;border:0;background:none;padding:0;text-align:left;font:inherit;color:inherit;cursor:pointer}
.pf-theme-sw{position:relative;height:96px;border-radius:18px}
.pf-theme.on .pf-theme-sw{box-shadow:0 0 0 2px var(--pf-acc)}
.pf-theme-l{display:flex;align-items:center;justify-content:space-between;font-size:13px;font-weight:600;padding:0 2px}
.pf-theme-l svg{width:13px;height:13px;color:var(--pf-l3)}
.pf-theme-sw em{position:absolute;right:8px;bottom:8px;display:flex;height:22px;width:22px;align-items:center;justify-content:center;border-radius:999px;background:rgba(0,0,0,.35);color:#fff;font-style:normal}
.pf-theme-sw em svg{width:12px;height:12px}
.pf-theme-green{background:linear-gradient(145deg,#12a05a,#1fc36e 55%,#0e7a43)}
.pf-theme-sunset{background:linear-gradient(145deg,#ff7a1a,#ff5a5f 65%,#ff8a5c)}
.pf-theme-ocean{background:linear-gradient(145deg,#4f8ef7,#2a6fd6 60%,#1d4fb0)}
.pf-theme-midnight{background:linear-gradient(145deg,#1f2a4a,#10162a 65%,#090c18)}
.pf-theme-card{display:flex;align-items:center;gap:10px;margin:16px 16px 0;border-radius:16px;background:var(--pf-card);box-shadow:0 0 0 1px var(--pf-sep);min-height:52px;padding:0 14px;border:0;font:inherit;color:inherit;text-align:left;cursor:pointer;width:calc(100% - 32px)}
.pf-theme-card b{flex:1;font-size:15px;font-weight:600}
.pf-frames-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:8px 16px 0}
.pf-frame{border-radius:20px;background:var(--pf-card);box-shadow:0 0 0 1px var(--pf-sep);padding:12px 6px 11px;display:flex;flex-direction:column;align-items:center;gap:6px;border:0;font:inherit;color:inherit;cursor:pointer}
.pf-frame.on{box-shadow:0 0 0 2px var(--pf-acc)}
.pf-frame-ring{display:flex;height:58px;width:58px;align-items:center;justify-content:center;border-radius:999px}
.pf-frame-ring i{display:block;height:48px;width:48px;border-radius:999px;background:linear-gradient(135deg,#9a8b80,#4b3d35)}
.pf-frame-k{font-size:12px;font-weight:700;line-height:1.15}
.pf-frame-s{font-size:10px;line-height:1.15;color:var(--pf-l2)}
.pf-ring-plain{box-shadow:inset 0 0 0 4px #d7d7dc}
.pf-ring-dept{box-shadow:inset 0 0 0 4px #3b82f6}
.pf-ring-gold{box-shadow:inset 0 0 0 4px #f5a300}
.pf-ring-aurora{box-shadow:inset 0 0 0 4px #8b5cf6,inset 0 0 0 7px #22d3ee}
.pf-ring-flame{box-shadow:inset 0 0 0 4px #ff7a1a}
.pf-ring-conn{box-shadow:inset 0 0 0 4px #25c26e}
.pf-preview{position:relative;min-height:100dvh;display:flex;flex-direction:column;background:linear-gradient(180deg,#ff7a1a 0%,#ff8a4a 38%,#ffb38f 100%);color:#fff}
html.dark .pf-preview{background:linear-gradient(180deg,#3a1d0c 0%,#5a2a12 45%,#2a1410 100%)}
.pf-preview .pf-pv-nav{display:flex;height:48px;align-items:center;padding:0 16px;justify-content:space-between;color:#fff}
.pf-pv-stats{margin:24px 20px 0;border-radius:20px;background:rgba(255,255,255,.92);color:#16181d;display:flex;padding:14px 8px;box-shadow:0 6px 20px rgba(0,0,0,.08)}
.pf-pv-stats > div{flex:1;text-align:center}
.pf-pv-v{font-size:20px;font-weight:700;line-height:1.15}
.pf-pv-l{font-size:11px;color:#6b6f76;margin-top:2px}
.pf-plus-hero{display:flex;flex-direction:column;align-items:center;text-align:center;padding:8px 24px 0}
.pf-plus-ico{display:flex;height:76px;width:76px;align-items:center;justify-content:center;border-radius:22px;color:#fff;margin-bottom:14px}
.pf-plus-ico.green{background:linear-gradient(145deg,#1fc36e,#0e7a43)}
.pf-plus-ico.gold{background:linear-gradient(145deg,#ffc84a,#f5a300)}
.pf-plus-ico.red{background:linear-gradient(145deg,#ff6b62,#e0382e)}
.pf-plus-ico svg{width:36px;height:36px}
.pf-plus-t{font-size:24px;font-weight:700;line-height:1.15;letter-spacing:-.02em}
.pf-plus-s{font-size:13.5px;line-height:1.35;color:var(--pf-l2);margin-top:6px}
.pf-plus-list{margin:20px 20px 0;border-radius:18px;background:var(--pf-card);box-shadow:0 0 0 1px var(--pf-sep);padding:4px 14px}
.pf-plus-li{display:flex;align-items:center;gap:10px;padding:11px 0;border-top:1px solid var(--pf-sep);font-size:14px}
.pf-plus-li:first-child{border-top:0}
.pf-plus-li svg{width:18px;height:18px;color:#25c26e;flex:0 0 18px}
.pf-plus-feature{display:flex;align-items:center;gap:10px;margin:0 24px 10px;font-size:14px}
.pf-plus-feature svg{width:18px;height:18px;color:#25c26e;flex:0 0 18px}
.pf-lockmark{display:inline-flex;align-items:center;gap:3px;font-size:10px;font-weight:700;color:var(--pf-l2);line-height:1.1}
.pf-lockmark svg{width:12px;height:12px}
.pf-receipts{display:flex;flex-direction:column;gap:6px;padding:4px 0 2px}
.pf-receipt-row{display:flex;flex-direction:column;gap:2px;border-radius:14px;background:var(--pf-fill);padding:10px 12px}
.pf-receipt-t{font-size:13px;font-weight:700;color:var(--pf-ink)}
.pf-receipt-s{font-size:12px;color:var(--pf-l2)}
.pf-receipt-ref{font-size:10.5px;color:var(--pf-l3);word-break:break-all}
.pf-terms{font-size:10.5px;line-height:1.35;color:var(--pf-l2);text-align:center;padding:10px 28px 0}
.pf-planbox{margin:12px 20px 0;border-radius:16px;background:var(--pf-fill);padding:12px 14px}
.pf-planline{display:flex;justify-content:space-between;font-size:13px;padding:2px 0}
.pf-planline b{font-size:15px}
.pf-payopt{display:flex;align-items:center;gap:10px;margin:10px 20px 0;min-height:50px;border-radius:14px;background:var(--pf-card);box-shadow:0 0 0 1px var(--pf-sep);padding:0 14px;font:inherit;font-size:14px;font-weight:600;color:var(--pf-ink);cursor:pointer;width:calc(100% - 40px);text-align:left}
.pf-payopt.on{box-shadow:0 0 0 1.5px #25c26e;background:rgba(37,194,110,.07)}
.pf-payopt b{flex:1}
.pf-payopt svg{width:18px;height:18px}
.pf-manage-row{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;padding:0 20px;border:0;border-top:1px solid var(--pf-sep);background:none;font:inherit;font-size:15px;color:var(--pf-ink);text-align:left;cursor:pointer}
.pf-manage-row b{flex:1;font-weight:500}
.pf-manage-row.danger{color:var(--pf-red)}
.pf-cancel-h{font-size:25px;font-weight:700;line-height:1.15;letter-spacing:-.02em;padding:10px 20px 0}
.pf-cancel-s{font-size:13.5px;line-height:1.4;color:var(--pf-l2);padding:8px 20px 0}
.pf-cancel-card{margin:18px 20px 0;border-radius:18px;background:var(--pf-card);box-shadow:0 0 0 1px var(--pf-sep);padding:12px 16px}
.pf-cancel-cap{font-size:10.5px;font-weight:700;letter-spacing:.05em;color:var(--pf-l2);margin-bottom:4px}
.pf-cancel-li{display:flex;align-items:center;gap:8px;padding:5px 0;font-size:14px}
.pf-cancel-li::before{content:"−";color:#e0382e;font-weight:700;width:12px}
.pf-member{position:relative;margin:8px auto 0;width:min(300px,calc(100% - 44px));border-radius:22px;padding:16px;color:#fff;background:linear-gradient(145deg,#1fc36e 0%,#0e7a43 45%,#064a2a 100%);box-shadow:0 14px 30px rgba(8,60,34,.28);overflow:hidden;text-align:left;border:0;font:inherit;cursor:pointer}
.pf-member::after{content:"";position:absolute;right:-50px;top:-60px;width:180px;height:180px;border-radius:999px;background:rgba(255,255,255,.12);pointer-events:none}
.pf-member.midnight{background:linear-gradient(145deg,#2b2558 0%,#17143a 50%,#0b0a1f 100%)}
.pf-member.sunrise{background:linear-gradient(145deg,#ff9a3c 0%,#ff5a5f 55%,#c22d5a 100%)}
.pf-member.gold{background:linear-gradient(145deg,#ffd45e 0%,#d99a16 50%,#8a5e06 100%)}
.pf-mem-top{display:flex;align-items:flex-start;justify-content:space-between;position:relative;z-index:1}
.pf-mem-brand{display:flex;align-items:center;gap:6px;font-size:11px;font-weight:800;letter-spacing:.04em;line-height:1.15}
.pf-mem-brand small{display:block;font-size:8px;font-weight:600;letter-spacing:.12em;opacity:.85}
.pf-mem-chip{width:26px;height:19px;border-radius:5px;background:linear-gradient(135deg,#e8f6ff,#9ad9ff 45%,#f7c8ff 75%,#b6f5d0);box-shadow:inset 0 0 0 1px rgba(255,255,255,.5)}
.pf-mem-photo{position:relative;z-index:1;margin:12px auto 0;width:104px;height:112px;border-radius:18px;background:linear-gradient(145deg,#8a6a58,#3c2c25);box-shadow:0 0 0 2px rgba(255,255,255,.35);display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:700}
.pf-mem-name{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;gap:5px;font-size:21px;font-weight:700;margin-top:12px;letter-spacing:-.01em}
.pf-mem-handle{position:relative;z-index:1;text-align:center;font-size:11px;opacity:.9;margin-top:1px}
.pf-mem-dept{position:relative;z-index:1;text-align:center;font-size:11.5px;font-weight:600;margin-top:8px;opacity:.95}
.pf-mem-foot{position:relative;z-index:1;display:flex;justify-content:space-between;margin-top:16px;font-size:8.5px;letter-spacing:.03em;opacity:.92}
.pf-mem-foot b{display:block;font-size:11px;letter-spacing:0;margin-top:1px}
.pf-mem-id{text-align:right}
.pf-mem-tap{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;gap:5px;font-size:10px;opacity:.85;margin-top:10px}
.pf-qrpage{position:relative;min-height:100dvh;display:flex;flex-direction:column;background:#0c0d0f;color:#fff}
.pf-qrpage .pf-nav-t,.pf-qrpage .pf-text-btn,.pf-qrpage .pf-back{color:#fff}
.pf-qrcard{position:relative;width:min(300px,calc(100% - 52px));margin:4px auto 0;border-radius:24px;padding:12px;background:linear-gradient(160deg,#24292b,#101314 60%,#0a0c0d);box-shadow:0 0 0 1px rgba(255,255,255,.1);overflow:hidden;text-align:center}
.pf-qr-top{height:4px;border-radius:999px;width:62%;margin:0 auto 12px;background:linear-gradient(90deg,#7fe0c2,#fff,#a7d8ff)}
.pf-qr-t{font-size:17px;font-weight:700}
.pf-qr-s{font-size:10px;color:#a9b0b4;margin-top:2px}
.pf-qr-tile{width:min(190px,calc(100% - 30px));aspect-ratio:1;margin:12px auto 10px;border-radius:16px;background:#fff;display:flex;align-items:center;justify-content:center;padding:12px}
.pf-qr-tile svg{width:100%;height:100%;display:block}
.pf-qr-mark{display:inline-flex;align-items:center;gap:4px;border-radius:999px;background:#1b1f21;padding:3px 10px;font-size:10.5px;font-weight:600;color:#fff}
.pf-qr-meta{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:8px;font-size:8px;color:#a9b0b4;padding:0 2px}
.pf-qr-meta span{display:inline-flex;align-items:center;gap:3px}
.pf-qr-meta svg{width:9px;height:9px}
.pf-barcode{height:15px;margin-top:8px;border-radius:2px;background:repeating-linear-gradient(90deg,#e8ebec 0 2px,transparent 2px 4px,#e8ebec 4px 5px,transparent 5px 8px,#e8ebec 8px 11px,transparent 11px 13px)}
.pf-qr-note{margin:12px 22px 0;border-radius:14px;background:#1c1e21;padding:11px 13px;font-size:11.5px;line-height:1.35;color:#d5d9dc;display:flex;gap:7px}
.pf-qr-note svg{width:14px;height:14px;flex:0 0 14px;margin-top:1px}
.pf-softline{display:flex;align-items:center;justify-content:center;gap:6px;border-radius:999px;background:#1b1e20;min-height:42px;font-size:13px;font-weight:600;color:#7fe0c2;border:0;font-family:inherit;cursor:pointer;width:100%}
.pf-wallet-card{display:flex;height:116px;width:184px;margin:14px auto 0;border-radius:18px;background:linear-gradient(145deg,#1fc36e 0%,#0e7a43 45%,#064a2a 100%);box-shadow:0 10px 22px rgba(8,60,34,.22);position:relative;overflow:hidden}
.pf-wallet-card::after{content:"";position:absolute;right:-34px;top:-40px;width:120px;height:120px;border-radius:999px;background:rgba(255,255,255,.12)}
.pf-styles-row{display:flex;gap:12px;padding:12px 20px 0;justify-content:center}
.pf-style{display:flex;flex-direction:column;align-items:center;gap:6px;border:0;background:none;padding:0;font:inherit;color:inherit;font-size:11px;font-weight:600;cursor:pointer}
.pf-style-sw{position:relative;display:flex;height:52px;width:52px;align-items:center;justify-content:center;border-radius:14px;color:#fff}
.pf-style-sw.on{box-shadow:0 0 0 2px var(--pf-acc)}
.pf-style-sw em{position:absolute;right:3px;top:3px;display:flex;height:15px;width:15px;align-items:center;justify-content:center;border-radius:999px;background:rgba(0,0,0,.45);font-style:normal}
.pf-style-sw em svg{width:9px;height:9px}
.pf-lec-tag{display:inline-flex;align-items:center;border-radius:999px;background:rgba(245,163,0,.16);color:#a86a00;font-size:10px;font-weight:700;letter-spacing:.06em;padding:4px 10px;margin-top:8px}
html.dark .pf-lec-tag{color:#ffb340}
.pf-sheet-scene{position:relative;min-height:100dvh;display:flex;flex-direction:column;overflow:hidden;background:var(--pf-bg)}
.pf-under{position:absolute;inset:0;padding:64px 16px 0;display:flex;flex-direction:column;gap:20px;background:#e6e6e8}
html.dark .pf-under{background:#1c1c1e}
.pf-under-i{display:flex;align-items:center;gap:12px}
.pf-under-av{width:42px;height:42px;flex:0 0 42px;border-radius:999px;background:#d2d2d6}
html.dark .pf-under-av{background:#2c2c2e}
.pf-under-b{flex:1;display:flex;flex-direction:column;gap:8px}
.pf-under-b i{display:block;height:10px;border-radius:999px;background:#d2d2d6}
html.dark .pf-under-b i{background:#2c2c2e}
.pf-under-b i:first-child{width:44%}
.pf-under-b i:last-child{width:72%}
.pf-dim{position:absolute;inset:0;background:rgba(0,0,0,.28)}
.pf-bsheet{position:absolute;left:0;right:0;bottom:0;z-index:2;border-radius:26px 26px 0 0;background:var(--pf-card);padding:8px 0 24px;box-shadow:0 -10px 40px rgba(0,0,0,.22);animation:pf-sheet-in ${PR15_TIMING.sheet}ms ${EASE.ios} 1 both}
.pf-bsheet-grab{width:38px;height:5px;border-radius:999px;background:var(--pf-l3);opacity:.55;margin:0 auto 4px}
.pf-bsheet-h{position:relative;display:flex;min-height:44px;align-items:center;justify-content:center;padding:0 48px;font-size:16px;font-weight:700;text-align:center}
.pf-bsheet-x{position:absolute;right:14px;display:flex;height:30px;width:30px;align-items:center;justify-content:center;border:0;border-radius:999px;background:var(--pf-fill);color:var(--pf-l2);cursor:pointer}
.pf-bsheet-body{padding:6px 0 0}
.pf-bsheet .p15-row{padding-left:20px;padding-right:20px;min-height:56px}
.pf-sheet-cta{padding:18px 20px 0}
.pf-alert{position:absolute;left:26px;right:26px;bottom:132px;z-index:2;border-radius:22px;background:var(--pf-card);padding:20px 16px 0;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.32);animation:pf-modal-in ${PR15_TIMING.modal}ms ${EASE.standard} 1 both}
.pf-alert-t{font-size:16px;font-weight:700}
.pf-alert-m{font-size:12.5px;line-height:1.4;color:var(--pf-l2);margin:6px 4px 16px}
.pf-alert-a{display:flex;border-top:1px solid var(--pf-sep);margin:0 -16px}
.pf-alert-b{flex:1;height:46px;border:0;background:none;font:inherit;font-size:16px;font-weight:600;color:var(--pf-acc);cursor:pointer}
.pf-alert-b + .pf-alert-b{border-left:1px solid var(--pf-sep)}
.pf-alert-b.danger{color:#e0382e}
.pf-darkstage{position:relative;min-height:100dvh;background:#070809;overflow:hidden}
.pf-darkcard-outline{position:absolute;left:50%;top:200px;width:236px;height:150px;transform:translateX(-50%);border-radius:24px;box-shadow:0 0 0 1.5px rgba(31,194,110,.55)}
.pf-darkstage .pf-under{background:#0b0c0d}
.pf-darkstage .pf-under-av,.pf-darkstage .pf-under-b i{background:#202327}
.pf-qr-scan{position:relative;flex:1;display:flex;flex-direction:column;align-items:center;padding-top:36px}
.pf-sheetbar-sm{display:flex;gap:10px;padding:16px 20px 0}
.pf-sheetbar-sm .pf-pill{flex:1;height:40px}
.pf-fullbtn{width:100%;height:50px;border:0;border-radius:999px;background:#18a75a;color:#fff;font:inherit;font-size:16px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px}
.pf-fullbtn.soft{background:rgba(255,255,255,.16);color:#fff}
.pf-fullbtn.dark{background:#1c1f22;color:#fff}
.pf-fullbtn svg{width:19px;height:19px}
.pf-cover-edit{height:104px;background:linear-gradient(135deg,#1fa855 0%,#0f7a43 55%,#07552d 100%)}
.pf-edit-av{position:relative;z-index:1;margin:-38px auto 0;width:80px;height:80px;border-radius:999px;background:var(--pf-bg);padding:4px;display:flex}
.pf-edit-av .p15-av{width:72px;height:72px;flex:0 0 72px;font-size:22px}
.pf-change{display:block;margin:6px auto 0;border:0;background:none;color:#18a75a;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.p15-field-l{font-size:11.5px;color:var(--pf-l2);margin:14px 20px 5px}
.p15-field{display:flex;min-height:48px;align-items:center;border-radius:14px;background:var(--pf-fill);margin:0 20px;padding:0 14px;font-size:15px}
.p15-field.focus{background:rgba(224,56,46,.07);box-shadow:0 0 0 1.5px #e0382e}
.pf-err{display:flex;align-items:center;gap:5px;font-size:11px;color:#e0382e;margin:5px 22px 0}
.pf-err svg{width:12px;height:12px}
.pf-bioarea{min-height:56px;align-items:flex-start;padding:12px 14px;flex-direction:column;gap:2px}
.p15-caret{display:inline-block;width:1.5px;height:17px;background:#18a75a;vertical-align:-2px;margin-left:2px;animation:p15-caret-blink 1s steps(2) infinite}
@keyframes p15-caret-blink{0%,100%{opacity:1}50%{opacity:0}}
.pf-pv-mini{display:flex;flex-direction:column;align-items:center;text-align:center;gap:2px;padding:8px 20px 0}
.pf-check{display:inline-flex;color:#25c26e}
.pf-flex1{flex:1 1 auto}
.p15-pad{padding-top:14px}
.pf-plainbtn{display:block;width:100%;min-height:46px;border:0;background:none;color:#18a75a;font:inherit;font-size:15px;font-weight:600;cursor:pointer}
.pf-pv-head{font-size:22px;font-weight:700;padding:6px 20px 0;display:flex;align-items:center;gap:6px}
.p15-ph-lg{aspect-ratio:auto;height:112px}
.pf-share-card{display:flex;height:110px;width:100%;border-radius:18px;background:linear-gradient(145deg,#1fc36e 0%,#0e7a43 45%,#064a2a 100%);margin:10px 0 12px;position:relative;overflow:hidden}
.pf-cardprev{position:relative;width:min(250px,calc(100% - 40px));margin:4px auto 0}
.pf-cardprev .pf-member{width:100%;margin:0}
@keyframes pf-sheet-in{from{transform:translateY(100%)}to{transform:translateY(0)}}
@keyframes pf-modal-in{from{transform:scale(.94);opacity:0}to{transform:scale(1);opacity:1}}
@media (prefers-reduced-motion: reduce){.pf-bsheet{animation:pf-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}.pf-alert{animation:pf-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}.p15-caret{animation:none}}
html[data-reduce-motion="true"] .pf-bsheet{animation:pf-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
html[data-reduce-motion="true"] .pf-alert{animation:pf-fade-in ${DUR.quick}ms ${EASE.standard} 1 both}
html[data-reduce-motion="true"] .p15-caret{animation:none}
`;
