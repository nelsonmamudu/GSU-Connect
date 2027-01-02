/**
 * Chapter 07 · «Create» — the camera, the edit studio and the post details
 * (rows 153–185).
 *
 * The motion pack and the chapter's own layout CSS, wired for the chapter's
 * screens. Same two-half shape as `profileMotion`:
 *
 *   * `CREATE07_MOTION_CSS` is injected by `Create07ChapterView` in its own lazy
 *     chunk, never the shared stylesheet (which sits at its 42 KB cap). It carries
 *     the whole chapter's surfaces AND its motion: the shared stylesheet cannot pay
 *     for a chapter's worth of rules, so the layout rules live beside the motion
 *     rules under `.c07-root`, and this pass adds zero bytes to the CSS budget.
 *   * `c07Route` runs the page transition with the Web Animations API. `fill: 'none'`
 *     returns every element to its resting style, and the resting tree is what the
 *     Book's plates are captured from. The capture contexts run `reducedMotion:
 *     'reduce'`, so the plates show the reduced-motion twin: a cross-fade with no
 *     travel.
 *
 * The chapter's patterns, from the screen rows: the camera is a full-bleed
 * takeover (the photo is the hero, chrome fades); the edit studio sheets push over
 * it; the Clips recorder is a recording state with a segmented progress bar that
 * fills once. Pass 1 (153–169) is always-dark; Pass 2 (170–185) is theme-aware
 * except the always-dark voice-review, details-anon-on and meme-edit rows.
 */

import { shouldReduceMotion } from './motionPref';
import { DUR, EASE, GESTURE, routeMotion, type RouteMotion } from './signupMotion';

export { DUR, EASE, GESTURE, routeMotion };
export type { RouteMotion };

import {
  CREATE07_SCREEN_IDS,
  CREATE07_TAB_SCREENS,
  CREATE07_STATIC_SCREENS,
  CREATE07_SHEET_SCREENS,
  CREATE07_PARENT,
  isCreate07ScreenId,
  readCreate07Door,
  type Create07ScreenId,
} from './create07Door';

export {
  CREATE07_SCREEN_IDS,
  CREATE07_TAB_SCREENS,
  CREATE07_STATIC_SCREENS,
  CREATE07_SHEET_SCREENS,
  CREATE07_PARENT,
  isCreate07ScreenId,
  readCreate07Door,
};
export type { Create07ScreenId };

export const CREATE07_TIMING = {
  /** The camera takeover: the photo holds, the chrome fades in over the photo. */
  camera: 280,
  /** A push between two dark screens (camera → edit, edit → edit). */
  push: 320,
  /** The sheet that rises over the camera (stickers, music, crop toolbar). */
  sheet: 360,
  /** A recording-state change (clip-tools → clip-recording → clip-review). */
  still: 180,
} as const;

/**
 * The page transition for this chapter's screens. The camera is a takeover (the
 * photo is the hero); the edit studio is a push; the sheets rise. Reduced motion
 * collapses everything to a cross-fade, which is what the plates are captured as.
 */
export function c07Route(
  el: HTMLElement | null,
  kind: 'push' | 'sheet' | 'still' | 'pop' = 'push',
): number {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !el?.animate) return 0;
  const reduce = shouldReduceMotion();
  const still = kind === 'still';
  if (reduce || still) {
    const ms = still ? CREATE07_TIMING.still : 160;
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: EASE.standard, fill: 'none' });
    return ms;
  }
  const ms = kind === 'sheet' ? CREATE07_TIMING.sheet : CREATE07_TIMING.push;
  if (kind === 'sheet') {
    el.animate(
      [{ transform: 'translateY(100%)' }, { transform: 'translateY(0%)' }],
      { duration: ms, easing: EASE.ios, fill: 'none' },
    );
    return ms;
  }
  const from = kind === 'pop' ? '-30%' : '100%';
  el.animate(
    [{ transform: `translateX(${from})` }, { transform: 'translateX(0%)' }],
    { duration: ms, easing: EASE.ios, fill: 'none' },
  );
  return ms;
}

/**
 * The whole chapter's surfaces and its motion, in one injected string.
 *
 * Every screen in this pass is Always-dark, so the rules read the dark tokens
 * directly. The camera chrome is glass buttons over the photo; the edit studio
 * is a right rail of glass buttons and bottom destination pills; the Clips
 * recorder is a segmented progress bar and a red shutter. The photo is the hero
 * everywhere, drawn from the design's own asset (no `getUserMedia` in a capture).
 */
export const CREATE07_MOTION_CSS = `
.c07-root{position:fixed;inset:0;z-index:60;background:#000;color:#fff;overflow:hidden;
  font-family:var(--font-sans,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif);
  -webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
.c07-root *{box-sizing:border-box}
.c07-pane{position:absolute;inset:0;will-change:transform,opacity}
.c07-static-enter{opacity:0}
/* the photo the viewfinder is drawn on — the design's own asset, never a camera */
.c07-cam{position:absolute;inset:0;background-size:cover;background-position:center;background-repeat:no-repeat}
.c07-scrim{position:absolute;inset:0;background:rgba(0,0,0,.25)}
.c07-grad-top{position:absolute;left:0;right:0;top:0;height:150px;background:linear-gradient(to bottom,rgba(0,0,0,.55),transparent)}
.c07-grad-bot{position:absolute;left:0;right:0;bottom:0;height:300px;background:linear-gradient(to top,rgba(0,0,0,.7),transparent)}
/* glass circle button — the camera's chrome */
.c07-glass{display:flex;align-items:center;justify-content:center;border-radius:9999px;
  background:rgba(0,0,0,.4);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:#fff;
  border:0;cursor:pointer;flex-shrink:0}
.c07-glass:active{transform:scale(.94)}
.c07-glass svg{display:block}
/* top bar row of the camera */
.c07-topbar{position:absolute;left:16px;right:16px;top:62px;display:flex;align-items:center;justify-content:space-between}
/* right rail of glass tools */
.c07-rail{position:absolute;right:16px;top:130px;display:flex;flex-direction:column;gap:12px}
.c07-rail-item{display:flex;flex-direction:column;align-items:center;gap:2px;color:#fff}
.c07-rail-item .c07-glass{width:42px;height:42px}
.c07-rail-item span{font-size:10px;font-weight:600;line-height:1}
/* mode carousel — five chips fit at 375 and 320 with a margin on both sides */
.c07-modes{display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:20px;padding:0 12px;color:#fff;flex-wrap:nowrap}
.c07-mode{font-size:14px;font-weight:600;padding:4px 10px;border-radius:9999px;color:rgba(255,255,255,.65);border:0;background:transparent;cursor:pointer;white-space:nowrap;flex-shrink:0}
.c07-mode.on{background:rgba(255,255,255,.25);color:#fff}
/* the camera's bottom block: the mode carousel sits above the chrome row,
   clear of the album thumb, shutter and flip (the design's mb-5 gap) */
.c07-cam-bottom{position:absolute;left:0;right:0;bottom:34px;display:flex;flex-direction:column;align-items:center;color:#fff}
/* bottom chrome row */
.c07-bottom{position:relative;left:0;right:0;display:flex;align-items:center;justify-content:space-between;padding:0 36px;color:#fff}
.c07-thumb{width:48px;height:48px;border-radius:14px;border:2px solid #fff;background-size:cover;background-position:center;background-repeat:no-repeat}
.c07-shutter{display:flex;align-items:center;justify-content:center;width:82px;height:82px;border-radius:9999px;border:5px solid #fff}
.c07-shutter-inner{width:62px;height:62px;border-radius:9999px;background:#fff}
.c07-shutter-rec{width:34px;height:34px;border-radius:10px;background:#ff3b30}
/* the auto / timer pill */
.c07-pill{display:flex;align-items:center;gap:6px;border-radius:9999px;padding:8px 12px;font-size:13px;font-weight:600;color:#fff}
.c07-pill.auto{background:rgba(0,0,0,.35)}
.c07-pill.rec{background:#ff3b30}
.c07-pill .dot{width:8px;height:8px;border-radius:9999px;background:#fff}
/* edit studio: right rail + bottom destination pills */
.c07-edit-rail{position:absolute;right:16px;top:130px;display:flex;flex-direction:column;gap:12px}
.c07-edit-rail .c07-glass{width:44px;height:44px}
.c07-dest{position:absolute;left:16px;right:16px;bottom:36px;display:flex;align-items:center;gap:8px}
.c07-dest-pill{display:flex;align-items:center;justify-content:center;gap:8px;height:52px;border-radius:9999px;font-size:15px;font-weight:600;border:0;cursor:pointer;flex:1;white-space:nowrap;overflow:hidden;padding:0 4px}
.c07-dest-pill.ghost{flex:0 0 52px;background:#5856d6;color:#fff}
.c07-dest-pill.moment{background:rgba(255,255,255,.25);color:#fff}
.c07-dest-pill.post{background:#fff;color:#000}
.c07-avatar{display:inline-flex;flex-shrink:0}
/* the design's text cursor: a narrow vertical dark strip with the letters
   stacked top to bottom, tilted like the design's -rotate-3 badge */
.c07-notes-tag{display:inline-flex;align-items:center;justify-content:center;background:#1c1c1e;color:#fff;
  padding:3px 5px;border-radius:4px;font-size:10px;font-weight:800;letter-spacing:.04em;
  writing-mode:vertical-rl;white-space:nowrap;transform:rotate(-3deg)}
.c07-text-badge{position:absolute;left:32px;top:300px;transform:rotate(-3deg);background:#fff;color:#000;
  padding:6px 12px;border-radius:10px;font-size:22px;font-weight:800;line-height:1.2;white-space:nowrap}
.c07-text-overlay{position:absolute;top:300px;font-size:40px}
/* edit screens: a top bar with Cancel / Done */
.c07-editbar{position:absolute;left:0;right:0;top:58px;display:flex;align-items:center;justify-content:space-between;padding:0 20px;color:#fff}
.c07-editbar button{background:none;border:0;color:#fff;font-size:17px;font-weight:600;cursor:pointer;padding:0}
/* font row */
.c07-fonts{position:absolute;left:0;right:0;top:130px;display:flex;justify-content:center;gap:8px}
.c07-font{padding:6px 14px;border-radius:9999px;font-size:14px;font-weight:700;border:0;cursor:pointer}
.c07-font.on{background:#fff;color:#000}
.c07-font{background:rgba(0,0,0,.4);color:#fff}
/* colour dots */
.c07-colors{position:absolute;left:0;right:0;bottom:330px;display:flex;justify-content:center;gap:10px}
.c07-color{width:28px;height:28px;border-radius:9999px;border:0;cursor:pointer}
.c07-color.on{box-shadow:0 0 0 3px #fff,0 0 0 5px rgba(0,0,0,.4)}
.c07-edit-bottom{position:absolute;left:0;right:0;bottom:0;height:300px;background:rgba(0,0,0,.7)}
/* sticker / music sheet */
.c07-sheet{position:absolute;inset:0;z-index:45}
.c07-sheet-scrim{position:absolute;inset:0;background:rgba(0,0,0,.4)}
.c07-sheet-card{position:absolute;left:8px;right:8px;bottom:8px;background:#1c1c1e;color:#fff;
  border-radius:40px;box-shadow:0 -8px 40px rgba(0,0,0,.5);overflow:hidden;display:flex;flex-direction:column}
.c07-sheet-grab{margin:8px auto 0;width:38px;height:5px;border-radius:9999px;background:rgba(255,255,255,.3);flex-shrink:0}
.c07-sheet-head{display:flex;align-items:center;justify-content:center;height:50px;flex-shrink:0;font-size:17px;font-weight:600;position:relative}
.c07-sheet-close{position:absolute;right:16px;top:9px}
.c07-sheet-body{min-height:0;flex:1;overflow:hidden;padding:16px}
.c07-search{display:flex;align-items:center;gap:8px;height:38px;border-radius:12px;background:#2c2c2e;padding:0 12px;color:#a1a1a6;font-size:16px}
/* the theme-aware search field: light grey field with grey placeholder in
   light, the dark field in dark — the design's page-level search */
.c07-search.theme{background:var(--fill);color:var(--ink-3)}
.c07-pack-row{display:flex;align-items:center;justify-content:space-between;margin-top:12px;padding:10px 16px;border-radius:14px;background:#2c2c2e;font-size:15px;font-weight:600;cursor:pointer}
.c07-emoji-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:12px}
.c07-emoji{display:flex;align-items:center;justify-content:center;aspect-ratio:1;border-radius:16px;background:#2c2c2e;font-size:34px}
.c07-tool-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}
.c07-tool{display:flex;align-items:center;justify-content:center;gap:6px;padding:8px 4px;border-radius:9999px;background:#3a3a3c;font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden}
/* music tracks */
.c07-seg{display:flex;height:34px;border-radius:9999px;background:#2c2c2e;padding:3px;margin-top:12px}
.c07-seg-i{flex:1;display:flex;align-items:center;justify-content:center;border-radius:9999px;font-size:13px;font-weight:700;text-align:center;background:transparent;color:#a1a1a6;border:0;cursor:pointer;transition:background .15s}
.c07-seg-i.on{background:#1c1c1e;color:#fff;box-shadow:0 1px 3px rgba(0,0,0,.4)}
.c07-track{display:flex;align-items:center;gap:12px;padding:10px 0}
.c07-track-cover{display:flex;align-items:center;justify-content:center;width:50px;height:50px;border-radius:12px;color:#fff;flex-shrink:0}
.c07-track-info{flex:1;min-width:0}
.c07-track-title{font-size:16px;font-weight:600;color:#fff}
.c07-track-sub{font-size:13px;color:#a1a1a6;margin-top:2px}
/* draw screen */
.c07-draw-tools{position:absolute;left:0;right:0;bottom:60px;display:flex;align-items:center;justify-content:center;gap:16px;color:#fff}
.c07-draw-tool{display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 14px;border-radius:16px;font-size:11px;font-weight:600;border:0;cursor:pointer}
.c07-draw-tool.on{background:#fff;color:#000}
.c07-draw-tool{background:rgba(0,0,0,.45);color:#fff}
.c07-size-slider{position:absolute;left:16px;top:240px;width:8px;height:220px;border-radius:9999px;background:rgba(255,255,255,.4)}
.c07-size-handle{position:absolute;left:-7px;top:70px;width:22px;height:22px;border-radius:9999px;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.4)}
/* crop screen */
.c07-crop-frame{position:absolute;left:24px;right:24px;top:150px}
.c07-crop-photo{width:100%;aspect-ratio:4/5;border-radius:0;opacity:.6;background-size:cover;background-position:center;background-repeat:no-repeat}
.c07-crop-box{position:absolute;inset:14%;border:2px solid #fff}
.c07-crop-grid-v{position:absolute;top:0;bottom:0;width:1px;background:rgba(255,255,255,.5)}
.c07-crop-grid-h{position:absolute;left:0;right:0;height:1px;background:rgba(255,255,255,.5)}
.c07-crop-handle{position:absolute;width:18px;height:18px;border:4px solid #fff}
.c07-aspect-row{position:absolute;left:0;right:0;bottom:150px;display:flex;justify-content:center;gap:8px}
.c07-aspect{padding:8px 16px;border-radius:9999px;font-size:14px;font-weight:700;border:0;cursor:pointer}
.c07-aspect.on{background:#fff;color:#000}
.c07-aspect{background:rgba(255,255,255,.15);color:#fff}
.c07-crop-bottom{position:absolute;left:0;right:0;bottom:74px;display:flex;align-items:center;justify-content:space-around;padding:0 48px;color:#fff}
.c07-crop-rotate{width:26px;height:26px}
.c07-crop-dial{position:relative;width:160px;height:2px;background:rgba(255,255,255,.4)}
.c07-crop-needle{position:absolute;left:90px;top:-6px;width:2px;height:14px;background:#fff}
/* multi-photo strip */
.c07-multi-top{position:absolute;left:0;right:0;top:58px;display:flex;align-items:center;justify-content:space-between;padding:0 20px;color:#fff}
.c07-multi-count{border-radius:9999px;background:rgba(0,0,0,.45);padding:4px 12px;font-size:13px;font-weight:700;letter-spacing:.04em}
.c07-multi-strip{position:absolute;left:0;right:0;bottom:44px;display:flex;align-items:center;gap:10px;background:rgba(0,0,0,.55);padding:12px 16px;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
.c07-multi-thumb{position:relative;width:52px;height:64px;border-radius:10px;background-size:cover;background-position:center;background-repeat:no-repeat}
.c07-multi-thumb.on{box-shadow:0 0 0 2px #fff}
.c07-multi-x{position:absolute;right:-4px;top:-4px;display:flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:9999px;background:#fff;color:#000}
.c07-multi-add{display:flex;align-items:center;justify-content:center;width:52px;height:64px;border-radius:10px;border:1px dashed rgba(255,255,255,.6);color:#fff}
/* gallery albums */
.c07-gal-nav{display:flex;align-items:center;justify-content:space-between;padding:0 16px;height:54px;flex-shrink:0}
.c07-gal-title{display:flex;align-items:center;gap:4px;font-size:17px;font-weight:700;color:var(--ink);cursor:pointer;pointer-events:auto;background:none;border:0}
.c07-gal-banner{display:flex;align-items:center;gap:8px;margin:8px 16px 4px;padding:10px 14px;border-radius:14px;background:#2c2c2e;font-size:13px;color:#a1a1a6}
.c07-gal-banner .c07-link{margin-left:auto;font-weight:600;color:#2bd68c;cursor:pointer;background:none;border:0;font-size:13px}
.c07-gal-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:2px;padding:0 16px}
.c07-gal-cell{position:relative;aspect-ratio:1;background-size:cover;background-position:center;background-repeat:no-repeat;border-radius:4px}
.c07-gal-num{position:absolute;right:4px;top:4px;display:flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:9999px;background:#2bd68c;color:#fff;font-size:12px;font-weight:700}
.c07-gal-note{margin:16px;padding:14px;border-radius:18px;background:#2c2c2e;text-align:center;font-size:13.5px;color:#a1a1a6}
/* video trim */
.c07-trim-top{position:absolute;left:0;right:0;top:58px;display:flex;justify-content:space-between;padding:0 20px;color:#fff}
.c07-trim-play{position:absolute;left:0;right:0;top:360px;display:flex;justify-content:center}
.c07-trim-play .c07-glass{width:70px;height:70px}
.c07-trim-bar{position:absolute;left:16px;right:16px;bottom:190px}
.c07-trim-label{display:flex;justify-content:space-between;font-size:12px;font-weight:600;color:#fff;margin-bottom:6px}
.c07-trim-strip{position:relative;display:flex;height:56px;border-radius:10px;overflow:hidden;box-shadow:0 0 0 3px #ffd60a}
.c07-trim-seg{height:100%;flex:1;background-size:cover;background-position:center;background-repeat:no-repeat}
.c07-trim-cover{position:absolute;left:16px;right:16px;bottom:80px}
.c07-trim-cover-label{font-size:12px;font-weight:600;color:#fff;margin-bottom:6px}
.c07-trim-cover-row{display:flex;gap:6px}
.c07-trim-cover-thumb{width:44px;height:60px;border-radius:8px;background-size:cover;background-position:center;background-repeat:no-repeat}
.c07-trim-cover-thumb.on{box-shadow:0 0 0 2px #fff}
/* clip tools: speed panel + length chooser */
.c07-clip-sound{position:absolute;left:0;right:0;top:58px;display:flex;justify-content:center}
.c07-clip-sound .c07-pill{background:rgba(0,0,0,.5);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
.c07-speed-panel{position:absolute;left:24px;right:24px;bottom:190px;border-radius:9999px;background:rgba(0,0,0,.55);padding:4px;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
.c07-speed-row{display:flex}
.c07-speed-i{flex:1;padding:8px 0;border-radius:9999px;font-size:14px;font-weight:700;text-align:center;color:#fff;border:0;cursor:pointer}
.c07-speed-i.on{background:#fff;color:#000}
.c07-length-row{position:absolute;left:0;right:0;bottom:60px;display:flex;align-items:center;justify-content:center;gap:24px;color:#fff}
.c07-length-i{font-size:14px;font-weight:700;color:rgba(255,255,255,.6);background:none;border:0;cursor:pointer}
.c07-length-i.shutter-wrap{display:flex;align-items:center;justify-content:center;width:78px;height:78px;border-radius:9999px;border:5px solid #fff;padding:4px;background:none;cursor:pointer;flex-shrink:0}
.c07-length-i.shutter-wrap .c07-shutter-inner{width:100%;height:100%;border-radius:18px;background:#ff375f}
/* clip recording */
.c07-rec-progress{position:absolute;left:16px;right:16px;top:52px;display:flex;gap:4px}
.c07-rec-seg{flex:1;height:4px;border-radius:9999px;background:rgba(255,255,255,.3)}
.c07-rec-seg-fill{height:100%;border-radius:9999px;background:#ff375f}
.c07-rec-timer{position:absolute;left:0;right:0;top:72px;display:flex;justify-content:center}
.c07-rec-pill{display:flex;align-items:center;gap:6px;border-radius:9999px;background:#ff375f;padding:4px 12px;font-size:13px;font-weight:700;color:#fff}
.c07-rec-pill .dot{width:8px;height:8px;border-radius:9999px;background:#fff;animation:c07-pulse 1s infinite}
@keyframes c07-pulse{0%,100%{opacity:1}50%{opacity:.4}}
.c07-rec-bottom{position:absolute;left:0;right:0;bottom:60px;display:flex;align-items:center;justify-content:space-around;padding:0 32px;color:#fff}
.c07-rec-btn{display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:9999px;background:rgba(0,0,0,.45);border:0;cursor:pointer;color:#fff}
.c07-rec-shutter{width:88px;height:88px;border-radius:9999px;border:5px solid #ff375f;padding:8px}
.c07-rec-shutter-inner{width:100%;height:100%;border-radius:18px;background:#ff375f}
.c07-rec-check{display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:9999px;background:#fff;color:#000;border:0;cursor:pointer}
/* clip review */
.c07-review-top{position:absolute;left:0;right:0;top:58px;display:flex;align-items:center;justify-content:space-between;padding:0 20px;color:#fff}
.c07-review-sound{position:absolute;left:16px;right:16px;bottom:96px;border-radius:18px;background:rgba(0,0,0,.55);padding:12px;color:#fff;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
.c07-review-sound-title{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600}
.c07-review-mix{display:flex;align-items:center;gap:8px;margin-top:8px}
.c07-review-bar{flex:1;height:4px;border-radius:9999px;background:rgba(255,255,255,.3);position:relative;overflow:hidden}
.c07-review-bar-fill{height:100%;border-radius:9999px;background:#fff}
/* nav bar for the non-camera dark screens */
.c07-navbar{display:flex;align-items:center;justify-content:space-between;height:58px;padding:0 20px;color:#fff}
.c07-nav-title{font-size:17px;font-weight:600}
.c07-nav-btn{background:none;border:0;color:#fff;font-size:17px;font-weight:600;cursor:pointer}
.c07-nav-btn.accent{color:#2bd68c}
/* rounded buttons (Next / Publish) */
.c07-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border-radius:9999px;font-weight:600;border:0;cursor:pointer}
.c07-btn.sm{padding:6px 16px;font-size:14px}
.c07-btn.white{background:#fff;color:#000}
/* the design's green: --acc in light (dark green, white label), mint in
   dark (black label). Pass 1 is always-dark, so this is unchanged there. */
.c07-btn.green{background:var(--brand-fill);color:var(--on-brand)}
.c07-btn.glass{background:rgba(255,255,255,.2);color:#fff}
/* hit target helper */
.c07-hit{min-width:44px;min-height:44px}
/* the recording red dot pulse uses a keyframe above; keep it contained */

/* ================================================================== */
/* Pass 3 (rows 186–194) · the composers, the posting lifecycle and  */
/* the create menu. 186 create-text and 188 create-voice are always-  */
/* dark; the rest are theme-aware.                                    */
/* ================================================================== */
/* 186 · create-text — always dark                                     */
.c07-tx{position:absolute;inset:0;overflow:hidden}\n.c07-tx-bg{position:absolute;inset:0;background:linear-gradient(135deg,#00875a,#0a3d6b)}\n.c07-tx-top{position:absolute;left:16px;right:16px;top:62px;display:flex;align-items:center;justify-content:space-between}\n.c07-tx-top-right{display:flex;align-items:center;gap:8px}\n.c07-tx-next{display:flex;align-items:center;justify-content:center;height:36px;padding:0 18px;border-radius:9999px;background:#fff;color:#000;font-size:15px;font-weight:700;border:0;cursor:pointer;flex-shrink:0}\n.c07-tx-text{position:absolute;left:32px;right:32px;top:210px;text-align:center;font-size:32px;font-weight:800;line-height:1.15;letter-spacing:-0.02em;color:#fff}\n.c07-tx-kb-dots{position:relative;height:34px}\n.c07-tx-dot{position:absolute;top:0;width:28px;height:28px;border-radius:9999px;border:2px solid rgba(255,255,255,.45);cursor:pointer;padding:0;box-sizing:border-box;background:radial-gradient(circle at 50% 14%,rgba(255,255,255,.9) 0 4%,rgba(255,255,255,.38) 11%,transparent 36%),linear-gradient(180deg,color-mix(in srgb,var(--dot) 60%,white) 0%,var(--dot) 52%,color-mix(in srgb,var(--dot) 72%,black) 100%);box-shadow:inset 0 2px 3px rgba(255,255,255,.35);background-clip:padding-box}\n.c07-tx-dot.on{border-color:#fff;box-shadow:0 0 0 2px rgba(255,255,255,.5)}
.c07-tx-kb-dots{position:absolute;top:0px;left:0;right:0;height:30px}\n.c07-tx-kb{position:absolute;left:0;right:0;bottom:0;height:313px;background:linear-gradient(to bottom,rgba(32,62,66,.82),rgba(24,24,26,.96));border-top:1px solid rgba(255,255,255,.12);backdrop-filter:blur(12px)}\n.c07-tx-kb-row{display:flex;align-items:center;padding:8px 16px;gap:8px}\n.c07-tx-kb-field{flex:1;height:30px;border-radius:8px;background:rgba(255,255,255,.1)}\n.c07-tx-kb-sugg-strip{padding:8px 0 44px}
.c07-tx-kb-sugg{position:absolute;left:0;right:0;top:25px;display:flex;align-items:center;padding:0 16px}
.c07-tx-kb-sugg-i{position:absolute;font-size:15px;color:rgba(255,255,255,.85);font-weight:500}
.c07-tx-kb-sugg-i.i{left:70px}
.c07-tx-kb-sugg-i.the{left:199px}
.c07-tx-kb-sugg-i.today{left:320px}
.c07-tx-kb-tick{position:absolute;width:1px;height:36px;top:-22px;background:rgba(255,255,255,.32)}
.c07-tx-kb-tick.t1{left:71px}
.c07-tx-kb-tick.t2{left:196px}
.c07-tx-kb-tick.t3{left:329px}
.c07-tx-kb-keys{display:flex;flex-direction:column;gap:12px;padding:0 8px 2px}
.c07-tx-kb-key{min-width:26px;height:44px;border-radius:6px;background:#1c1c1e;color:#fff;font-size:16px;font-weight:500;display:flex;align-items:center;justify-content:center;flex:1;max-width:34px;text-transform:lowercase}
.c07-tx-kb-key.shift,.c07-tx-kb-key.del{flex:0 0 auto;min-width:38px;max-width:42px;font-size:14px;background:rgb(63,84,87)}
.c07-tx-kb-key.space{flex:3;max-width:none;font-size:12px}
.c07-tx-kb-key.ret{flex:0 0 auto;min-width:64px;max-width:80px;background:rgb(41,209,137);color:#fff;font-size:13px;font-weight:600}
.c07-tx-kb-safe{display:flex;justify-content:space-between;align-items:center;padding:0 20px 0}
.c07-tx-kb-icon-btn{display:flex;align-items:center;justify-content:center;width:16px!important;height:16px!important;background:none;border:0;cursor:pointer;color:rgba(255,255,255,.7)}
.c07-tx-kb-icon-btn.right{margin-left:auto}\n.c07-tx-kb-keyrow{display:flex;gap:6px;justify-content:center}\n.c07-tx-kb-key{min-width:26px;height:44px;border-radius:6px;color:#fff;font-size:15px;font-weight:500;display:flex;align-items:center;justify-content:center;flex:1;max-width:34px}\n.c07-tx-kb-key.wide{flex:2;max-width:none;background:rgb(63,84,87)}\n/* 187 · create-poll */
.c07-poll-body{flex:1;overflow-y:auto;padding:0 16px 24px}\n.c07-poll-question{display:flex;align-items:center;gap:4px;margin:4px 0 0;padding:0 16px;height:58px;border-radius:16px;background:var(--card);border:2px solid var(--brand-fill);font-size:16px;color:var(--ink)}\n.c07-poll-caret{display:inline-block;width:2px;height:22px;background:var(--brand-fill);flex-shrink:0}\n.c07-poll-options{margin-top:16px;display:flex;flex-direction:column;gap:10px}\n.c07-poll-opt{display:flex;align-items:center;gap:12px;height:52px;padding:0 16px;border-radius:16px;background:var(--fill)}\n.c07-poll-grip{color:var(--ink-3);flex-shrink:0}\n.c07-poll-opt-text{flex:1;font-size:16px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.c07-poll-remove{display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;border:0;background:none;cursor:pointer;color:var(--red);flex-shrink:0}\n.c07-poll-add{display:flex;align-items:center;gap:8px;padding:10px 4px;font-size:16px;font-weight:700;color:var(--brand);background:none;border:0;cursor:pointer}\n.c07-poll-dur-label{margin-top:20px;font-size:13px;font-weight:600;color:var(--ink-2)}\n.c07-poll-seg{display:flex;height:34px;border-radius:9999px;background:var(--fill);padding:3px;margin-top:8px}\n.c07-poll-seg-i{flex:1;display:flex;align-items:center;justify-content:center;border-radius:9999px;font-size:13px;font-weight:700;background:transparent;color:var(--ink-2);border:0;cursor:pointer;transition:background .15s}\n.c07-poll-seg-i.on{background:var(--card);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.15)}\n.c07-poll-anon{display:flex;align-items:center;gap:10px;margin-top:16px;height:55px;padding:0 16px;border-radius:16px;background:var(--fill);font-size:16px}\n.c07-poll-anon-ic{color:var(--indigo);flex-shrink:0}\n.c07-poll-anon span{flex:1}\n/* 188 · create-voice — always dark */
.c07-vc{position:absolute;inset:0;background:#000;overflow:hidden;display:flex;flex-direction:column}\n.c07-vc-bg{position:absolute;inset:0;background:linear-gradient(to bottom,#101111,#0b1e39);z-index:0}
.c07-vc-x-btn{display:flex;align-items:center;justify-content:center;width:25px;height:25px;border-radius:9999px;background:rgba(255,255,255,.15);color:#fff;border:0;cursor:pointer}\n.c07-vc-title{position:absolute;left:0;right:0;top:72px;text-align:center;font-size:17px;font-weight:700;color:#fff;z-index:3}
.c07-vc-timer{position:absolute;left:0;right:0;top:212px;text-align:center;z-index:2}\n.c07-vc-time{font-size:57px;font-weight:300;font-variant-numeric:tabular-nums;color:#fff;letter-spacing:-0.01em}\n.c07-vc-sub{font-size:14px;color:rgba(255,255,255,.6);margin-top:19.5px}\n.c07-vc-wave{position:absolute;left:0;right:0;top:361px;display:flex;align-items:center;justify-content:center;gap:4px;padding:0 24px;height:77px;z-index:2}\n.c07-vc-wave span{width:4px;border-radius:9999px;background:#2bd68c;flex-shrink:0}\n.c07-vc-wave span.on{background:#2bd68c}\n.c07-vc-mask{position:absolute;left:calc(50% + 11px);transform:translateX(-50%);top:486px;display:flex;align-items:center;gap:10px;padding:4.75px 16px;border-radius:9999px;background:rgb(39,48,61);color:#fff;font-size:14px;width:224px;z-index:2;box-sizing:border-box}\n.c07-vc-mask-ic{color:#a9a2ff;flex-shrink:0}\n.c07-vc-mask span{flex:1;white-space:nowrap}\n.c07-vc-cancel{margin:auto 0 43px;display:flex;flex-direction:column;align-items:center;gap:16px;position:relative;z-index:2}\n.c07-vc-cancel-hint{font-size:13px;color:rgba(255,255,255,.6)}\n.c07-vc-mic{display:flex;align-items:center;justify-content:center;width:96px;height:96px;border-radius:9999px;background:rgba(255,59,48,.25)}\n.c07-vc-mic{width:96px;height:96px;background:rgba(255,69,58,.22)}
.c07-vc-mic{display:flex;align-items:center;justify-content:center;border-radius:9999px}
.c07-vc-mic-circle{display:flex;align-items:center;justify-content:center;width:68px;height:68px;border-radius:9999px;background:#ff453a;color:#fff}\n/* 189 · create-gallery */
.c07-gal-banner{display:flex;align-items:center;gap:8px;margin:8px 16px 4px;padding:10px 14px;border-radius:14px;background:var(--fill);font-size:13px;color:var(--ink-2)}\n.c07-gal-banner svg{flex-shrink:0;color:var(--ink-2)}\n.c07-gal-banner span{flex:1}\n.c07-gal-grid-3{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;padding:4px 0 16px;flex:1;min-width:0;overflow:hidden}\n.c07-gal-cell-3{position:relative;aspect-ratio:1;min-width:0;border:0;background-size:cover;background-position:center;background-repeat:no-repeat;cursor:pointer;padding:0;border-radius:0}\n.c07-gal-cell-3.on{box-shadow:inset 0 0 0 3px var(--brand-fill)}\n.c07-gal-num-3{position:absolute;right:4px;top:4px;display:flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:9999px;background:var(--brand-fill);color:var(--on-brand);font-size:12px;font-weight:700}\n.c07-gal-recents{display:flex;align-items:center;gap:4px;cursor:pointer;pointer-events:auto}\n/* 190 / 191 · create-uploading & create-posted (app shell) */
.c07-up{position:absolute;inset:0;background:var(--bg);color:var(--ink);display:flex;flex-direction:column;overflow:hidden}\n.c07-up-header{display:flex;align-items:center;justify-content:space-between;padding:10px 16px;min-height:64px;flex-shrink:0;gap:8px}
.c07-up-avatar-plain{display:inline-flex;width:44px;height:44px;border-radius:9999px;overflow:hidden;flex-shrink:0}\n.c07-up-name{font-size:17px;font-weight:700;color:var(--ink)}\n.c07-up-hbtns{display:flex;gap:8px}
.c07-up-logo{display:flex;align-items:center;gap:6px;flex:0 0 auto}
.c07-up-logo-mark{display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,#00875a,#0a8f5a);color:#fff;flex-shrink:0}
.c07-up-logo-text{font-size:15px;font-weight:700;color:var(--ink)}\n.c07-up-icon{display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:none;border:0;cursor:pointer;color:var(--ink-2)}
.c07-up-icon{background:var(--fill);color:var(--ink-2)}
.c07-up-badge{position:absolute;top:6px;right:6px;width:8px;height:8px;border-radius:9999px;background:#ff3b30;border:1.5px solid var(--bg)}\n.c07-up-seg{display:flex;justify-content:space-between;padding:8px 20px 4px;flex-shrink:0;overflow:visible;position:relative}
.c07-up-seg-191{margin-top:104px}
.c07-up-seg-hdr{margin-top:38px}
.c07-up-seg-line{height:1px;background:var(--line);margin:3px 16px 0;flex-shrink:0;position:relative;z-index:1}
.c07-up-seg-line + .c07-up-rings{margin-top:6px}\n.c07-up-seg-i{padding:6px 14px;font-size:14px;font-weight:700;background:none;border:0;cursor:pointer;color:var(--ink-2);position:relative;flex:1;text-align:center}\n.c07-up-seg-i.on{color:var(--ink);font-weight:800;background-image:linear-gradient(var(--brand),var(--brand));background-size:70px 4px;background-position:center calc(100% - 2px);background-repeat:no-repeat}
\n.c07-up-rings{display:flex;gap:14px;padding:8px 16px;margin-top:13px;overflow:hidden;min-width:0;width:100%;max-width:100%;box-sizing:border-box}\n.c07-up-ring{display:flex;flex-direction:column;align-items:center;width:69px;flex-shrink:0;position:relative;overflow:hidden}\n.c07-up-ring-av{position:relative;display:flex;align-items:center;justify-content:center;width:68px;height:68px;border-radius:9999px;padding:2px;box-sizing:border-box;background:var(--fill-2)}\n.c07-up-ring-av.gold{background:var(--gold)}\n.c07-up-ring-av.me{background:var(--brand-fill)}\n.c07-up-ring-av.green{background:#00875a}\n.c07-up-ring-av.orange{background:#ff9f0a}\n.c07-up-ring-av.blue{background:#0a84ff}\n.c07-up-ring-av.red{background:#ff3b30}\n.c07-up-ring-av.tealblue{background:linear-gradient(135deg,#0a84ff,#20c5b4)}
.c07-up-ring-av.crest{background:linear-gradient(135deg,#00875a,#0a8f5a);box-shadow:inset 0 0 0 2px #fff;color:#fff}\n.c07-up-ring-img{display:block;width:100%;height:100%;border-radius:9999px;object-fit:cover}\n.c07-up-ring-av.plain{width:36px;height:36px;padding:0;margin-top:16px;background:transparent}\n.c07-up-ring-av.plain .c07-up-ring-add{width:18px;height:18px;bottom:-3px;right:-3px}\n.c07-up-ring-l{margin-top:4px;font-size:11px;color:var(--ink);text-align:center;width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.c07-up-ring-add{position:absolute;bottom:-2px;right:-2px;display:flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:9999px;background:var(--brand-fill);color:var(--on-brand);border:2px solid var(--bg)}\n.c07-up-card{margin:8px 16px;padding:12px;border-radius:20px;background:var(--card);box-shadow:0 0 0 1px var(--line);flex-shrink:0;overflow:hidden}\n.c07-up-card-head{display:flex;align-items:center;gap:10px}\n.c07-up-card-who{flex:1;min-width:0}\n.c07-up-card-name{font-size:15px;font-weight:700;color:var(--ink)}\n.c07-up-card-meta{font-size:12px;color:var(--ink-2);margin-top:1px}\n.c07-up-card-x,.c07-up-card-menu{display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;background:none;border:0;cursor:pointer;color:var(--ink-2);flex-shrink:0}\n.c07-up-card-text{display:block;width:100%;text-align:left;font-size:16px;line-height:1.4;color:var(--ink);background:none;border:0;cursor:pointer;padding:8px 0 0;word-break:break-word}\n.c07-up-bar{height:5px;border-radius:9999px;background:var(--fill-2);margin-top:10px;overflow:hidden}\n.c07-up-bar-fill{height:100%;width:62%;border-radius:9999px;background:var(--brand-fill)}\n.c07-up-card-photo{width:100%;aspect-ratio:4/5;border-radius:16px;background-size:cover;background-position:center;margin-top:8px}
.c07-up-card-191{margin:0;padding:0;border-radius:0;background:transparent;box-shadow:none;border:0}
.c07-up-card-191 .c07-up-card-head{padding:0 16px}
.c07-up-card-191 .c07-up-card-text{padding:8px 16px 0}
.c07-up-card-191 .c07-up-card-photo{border-radius:16px;margin:8px 16px 0;width:auto}
.c07-up-card-191 .c07-up-card-stats{padding:8px 16px 0}
.c07-up-card-191 .c07-avatar{background:transparent!important}\n.c07-up-card-190{display:flex;align-items:center;gap:12px;margin:7px 0 0 16px;padding:12px;border-radius:20px;background:var(--fill);flex-shrink:0;overflow:hidden;position:relative;height:73px}
.c07-up-card-190-photo{width:48px;height:48px;border-radius:12px;background-size:cover;background-position:center;flex-shrink:0}
.c07-up-card-190-body{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center}
.c07-up-card-190-text{font-size:16px;font-weight:800;color:var(--ink);word-break:break-word}
.c07-up-card-190 .c07-up-bar{margin-top:8px}
.c07-up-card-stats{display:flex;align-items:center;gap:18px;margin-top:10px}\n.c07-up-stat{display:flex;align-items:center;gap:5px;font-size:13px;color:var(--ink-2)}\n.c07-up-stat-right{margin-left:auto;display:flex;gap:14px;color:var(--ink-2)}\n.c07-up-toast{position:absolute;left:16px;right:16px;top:10px;z-index:40;display:flex;align-items:center;gap:8px;padding:10px 14px;border-radius:9999px;background:var(--bar);box-shadow:0 4px 16px rgba(0,0,0,.12);backdrop-filter:blur(12px)}
.c07-up-toast-191{background:#000;color:#fff;border-radius:9999px;top:59px;min-height:49px}\n.c07-up-toast-ic-circle{display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:9999px;background:transparent;border:2px solid #34c759;color:#34c759;flex-shrink:0}
.c07-up-toast-ic{color:#34c759;flex-shrink:0}
[data-theme="dark"] .c07-up-toast-191,.c07-dark .c07-up-toast-191{background:#fff;color:#000}
[data-theme="dark"] .c07-up-toast-191 .c07-up-toast-text,.c07-dark .c07-up-toast-191 .c07-up-toast-text{color:#000}
[data-theme="dark"] .c07-up-toast-191 .c07-up-toast-view,.c07-dark .c07-up-toast-191 .c07-up-toast-view{color:#34c759}\n.c07-up-toast-text{flex:1;font-size:15px;font-weight:500;color:#fff}\n.c07-up-toast-view{display:flex;align-items:center;justify-content:center;height:32px;padding:0 14px;border-radius:9999px;background:none;border:0;cursor:pointer;font-size:15px;font-weight:700;color:#34c759;flex-shrink:0}\n.c07-up-tabbar{position:absolute;left:14px;right:14px;bottom:22px;z-index:40;display:flex;align-items:center;justify-content:space-between;height:64px;padding:0 8px;border-radius:9999px;background:var(--bar);box-shadow:0 8px 24px rgba(0,0,0,.18);backdrop-filter:blur(20px)}\n.c07-up-tab{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;width:56px;color:var(--ink-2);flex-shrink:0;position:relative;padding:6px 4px;border-radius:9999px}\n.c07-up-tab span{font-size:10px;font-weight:600}
.c07-up-tab.on{background:var(--fill);color:var(--brand)}
.c07-up-tab.on span{color:var(--brand)}
.c07-up-tab-badge{position:absolute;top:2px;left:50%;transform:translateX(10px);min-width:16px;height:16px;border-radius:9999px;background:#ff3b30;color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;padding:0 4px;border:1.5px solid var(--bar)}\n.c07-up-tab-create{display:flex;align-items:center;justify-content:center;width:50px;height:50px;border-radius:9999px;background:var(--brand-fill);color:var(--on-brand);border:0;cursor:pointer;flex-shrink:0;box-shadow:0 4px 12px rgba(0,135,90,.4)}\n/* 192 · create-discard */
.c07-disc-backdrop{position:absolute;inset:0;background:rgb(191,191,191);overflow:hidden}
[data-theme="dark"] .c07-disc-backdrop,.c07-dark .c07-disc-backdrop{background:#000}
.c07-disc-backdrop-nav{display:flex;align-items:center;justify-content:center;padding:0 16px;height:54px}
.c07-disc-backdrop-title{font-size:17px;font-weight:700;color:#424242}
[data-theme="dark"] .c07-disc-backdrop-title,.c07-dark .c07-disc-backdrop-title{color:rgba(255,255,255,.5)}\n.c07-disc-scrim{position:absolute;inset:0;background:rgba(0,0,0,.2)}\n.c07-disc-card{position:absolute;left:20px;right:20px;bottom:8px;display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:10px;padding:0;border-radius:0;background:transparent;overflow:visible}\n.c07-disc-action{display:flex;align-items:center;justify-content:flex-start;height:48px;width:100%;max-width:100%;border:0;background:none;cursor:pointer;font-size:17px;font-weight:400;color:var(--ink);padding:0 20px;text-align:left;box-sizing:border-box}\n.c07-disc-action.danger{color:var(--red);background:transparent}
.c07-disc-action.save{color:var(--brand);background:transparent}\n.c07-disc-action-group{display:flex;flex-direction:column;width:100%;border-radius:20px;overflow:hidden;background:#f4f4f6}
[data-theme="dark"] .c07-disc-action-group,.c07-dark .c07-disc-action-group{background:#161618}
.c07-disc-action-group .c07-disc-action:first-child{border-bottom:1px solid var(--line)}
.c07-disc-cancel{display:flex;align-items:center;justify-content:center;height:54px;width:100%;margin-top:0;border:0;border-radius:20px;background:#fff;cursor:pointer;font-size:19px;font-weight:500;color:var(--brand);text-align:center}
[data-theme="dark"] .c07-disc-cancel,.c07-dark .c07-disc-cancel{background:#1c1c1e}\n/* 193 · content-types */
.c07-ct-bg{position:absolute;inset:0;background:#000}\n.c07-ct-scrim{position:absolute;inset:0;z-index:44}\n.c07-ct-sheet{position:absolute;left:8px;right:8px;bottom:0;top:200px;z-index:45;background:var(--bg);border-radius:40px 40px 0 0;box-shadow:0 -8px 40px rgba(0,0,0,.3);display:flex;flex-direction:column}\n.c07-ct-grabber{width:36px;height:5px;border-radius:9999px;background:var(--fill-2);margin:8px auto 4px}
.c07-ct-title{display:flex;align-items:center;justify-content:center;padding:8px 20px 16px;font-size:18px;font-weight:500;color:var(--ink);text-align:center}
.c07-ct-body{padding:0 16px 100px;flex:1}\n.c07-ct-row{display:flex;align-items:center;gap:12px;width:100%;min-height:90px;padding:0;border:0;background:none;cursor:pointer;text-align:left;border-bottom:1px solid var(--line)}\n.c07-ct-row:last-child{border-bottom:0}\n.c07-ct-ic{display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:13px;color:#fff;flex-shrink:0}\n.c07-ct-main{flex:1;min-width:0}\n.c07-ct-title-t{display:block;font-size:18px;font-weight:600;color:var(--ink)}\n.c07-ct-sub{display:block;font-size:15px;line-height:1.4;color:var(--ink-2);margin-top:2px}\n.c07-ct-chev{color:var(--ink-3);flex-shrink:0}\n/* 194 · create-menu */
.c07-cm-bg{position:absolute;inset:0;background:#000}\n.c07-cm-scrim{position:absolute;inset:0;z-index:44}\n.c07-cm-sheet{position:absolute;left:8px;right:8px;bottom:0;top:140px;z-index:45;background:var(--bg);border-radius:40px 40px 0 0;box-shadow:0 -8px 40px rgba(0,0,0,.3);overflow-y:auto}\n.c07-cm-grabber{width:36px;height:5px;border-radius:9999px;background:var(--fill-2);margin:8px auto 0}
.c07-cm-head{display:flex;align-items:center;justify-content:center;position:relative;padding:8px 20px 12px}\n.c07-cm-head-title{font-size:20px;font-weight:700;color:var(--ink)}\n.c07-cm-x{position:absolute;right:12px;top:12px;display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:var(--fill);border:0;cursor:pointer;color:var(--ink)}\n.c07-cm-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:13px;padding:4px 20px 14px}\n.c07-cm-tile{display:flex;flex-direction:column;align-items:center;gap:8px;padding:15px 8px;border-radius:22px;background:var(--fill);border:0;cursor:pointer;text-align:center;height:110px;box-sizing:border-box}\n.c07-cm-ic{display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:15px;color:#fff;flex-shrink:0}\n.c07-cm-label{font-size:15px;font-weight:700;color:var(--ink)}\n.c07-cm-group-head{padding:16px 20px 6px;font-size:13px;font-weight:400!important;text-transform:uppercase;letter-spacing:.04em;color:rgb(134,134,139)!important}
.c07-cm-sheet .c07-cm-group-head{color:rgb(134,134,139)!important;font-weight:400!important}
\n.c07-cm-group{display:flex;flex-direction:column;padding:0 20px}\n.c07-cm-row{display:flex;align-items:center;gap:14px;padding:0 20px;height:56.5px;box-sizing:border-box;border:0;background:none;cursor:pointer;text-align:left;width:100%;border-top:1px solid var(--line)}\n.c07-cm-row:first-child{border-top:0}\n.c07-cm-row-ic{display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;color:#fff;flex-shrink:0}\n.c07-cm-row-main{flex:1;min-width:0}\n.c07-cm-row-title{display:block;font-size:17px;font-weight:400;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.c07-cm-row-sub{display:block;font-size:14px;color:var(--ink-2);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.c07-cm-row-chev{color:var(--ink-3);flex-shrink:0}\n.c07-cm-draft{display:flex;align-items:center;justify-content:center;width:100%;height:44px;margin:12px 20px 0;border-radius:14px;background:var(--fill);border:0;cursor:pointer;font-size:15px;font-weight:600;color:var(--ink)}\n.c07-cm-notsure{display:flex;align-items:center;justify-content:center;width:calc(100% - 40px);height:44px;margin:8px 20px 0;border:0;background:none;cursor:pointer;font-size:14px;font-weight:600;color:var(--brand)}\n

/* ================================================================== */
/* Pass 2 (rows 170–185) · the post details, audience and fun tools.   */
/* Theme-aware surfaces: these rows read the app's tokens so they      */
/* match the global light/dark theme. The always-dark rows (176, 179, */
/* 184) paint their own dark surface like Pass 1.                      */
/* ================================================================== */
/* the theme-aware page surface */
.c07-page{position:absolute;inset:0;background:var(--bg);color:var(--ink);\
  display:flex;flex-direction:column;font-size:16px}
/* nav bar: back left, title centre, action right */
.c07-nav{display:flex;align-items:center;justify-content:space-between;height:58px;\
  padding:0 16px;flex-shrink:0;position:relative}
.c07-nav-title{position:absolute;left:0;right:0;text-align:center;font-size:17px;font-weight:600;color:var(--ink);pointer-events:none}
.c07-nav-btn{background:none;border:0;color:var(--ink);font-size:17px;font-weight:600;cursor:pointer;padding:0;display:flex;align-items:center;gap:2px}
.c07-nav-btn.accent{color:var(--brand)}
.c07-poll-cancel{color:var(--brand);font-weight:400}
.c07-nav-back{display:flex;align-items:center}
/* a rounded content card */
.c07-card{background:var(--card);border-radius:22px;box-shadow:0 0 0 1px var(--line);overflow:hidden;margin:0 16px}
/* a row inside a card */
.c07-row{display:flex;align-items:center;gap:12px;padding:13px 16px;min-height:54px;cursor:pointer;border:0;background:none;width:100%;text-align:left;color:var(--ink)}
.c07-row + .c07-row{border-top:1px solid var(--line)}
.c07-row-ic{display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9px;flex-shrink:0;color:#fff}
.c07-row-main{flex:1;min-width:0}
.c07-row-title{display:block;font-size:16px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.c07-row-sub{display:block;font-size:13px;color:var(--ink-2);margin-top:2px;\
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.c07-row-right{display:flex;align-items:center;gap:4px;color:var(--ink-3);font-size:15px;\
  flex-shrink:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.c07-row-chev{color:var(--ink-3)}
/* a chip */
.c07-chip{display:inline-flex;align-items:center;padding:7px 14px;border-radius:9999px;\
  font-size:15px;font-weight:600;border:0;cursor:pointer;background:var(--fill);color:var(--ink)}
.c07-chip.on{background:var(--brand-fill);color:var(--on-brand)}
/* the design's selected chip / tab: a black pill with white text in light,
   a white pill with dark text in dark (the inverse of the page) */
.c07-chip-pick.on{background:var(--ink);color:var(--bg)}
/* a toggle switch: the button carries a 44px hit area (hit-44) while the
   track and knob stay the design's 31px / 27px, drawn as pseudo-elements */
.c07-toggle{width:51px;height:44px;border-radius:9999px;background:transparent;\
  position:relative;border:0;cursor:pointer;flex-shrink:0;padding:0}
.c07-toggle::before{content:'';position:absolute;left:0;top:50%;transform:translateY(-50%);\
  width:51px;height:31px;border-radius:9999px;background:var(--fill-2);transition:background .2s}
.c07-toggle.on::before{background:var(--brand-fill)}
.c07-toggle::after{content:'';position:absolute;top:50%;left:2px;width:27px;height:27px;min-width:0;min-height:0;\
  border-radius:9999px;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.25);\
  transform:translateY(-50%);transition:transform .2s}
.c07-toggle.on::after{transform:translateY(-50%) translateX(20px)}
.c07-vc-toggle.on::before{background:#7d7aff}
/* a note banner */
.c07-note{display:flex;align-items:flex-start;gap:10px;margin:12px 16px;padding:13px 15px;\
  border-radius:20px;font-size:13.5px;line-height:1.4}
.c07-note-ic{flex-shrink:0;margin-top:1px}
.c07-note.acc{background:var(--brand-soft);color:var(--brand-ink)}
.c07-note.indigo{background:color-mix(in srgb,var(--indigo) 14%,transparent);color:var(--indigo)}
.c07-note.warn{background:var(--gold-soft);color:var(--gold-ink)}
/* bottom button row */
.c07-foot{padding:16px;display:flex;gap:10px;flex-shrink:0}
.c07-foot .c07-btn{flex:1}
/* a text field */
.c07-field{margin:12px 16px;padding:14px 16px;border-radius:16px;background:var(--fill);\
  font-size:16px;color:var(--ink)}
.c07-field-label{font-size:13px;font-weight:600;color:var(--ink-2);padding:12px 16px 0}
/* keyboard area */
.c07-kb{position:absolute;left:0;right:0;bottom:0;height:300px;background:var(--fill);\
  border-top:1px solid var(--line)}
.c07-kb-row{display:flex;align-items:center;gap:8px;padding:10px 16px;color:var(--ink-3)}
.c07-kb-send{display:flex;align-items:center;justify-content:center;width:40px;height:40px;\
  border-radius:9999px;background:var(--brand-fill);color:var(--on-brand);border:0;cursor:pointer;flex-shrink:0}
/* the light sheet variant (Pass 2 sheets over a theme page) */
.c07-sheet-light .c07-sheet-card{background:var(--card);color:var(--ink)}
.c07-sheet-light .c07-sheet-grab{background:var(--line-strong)}
.c07-sheet-light .c07-sheet-head{color:var(--ink)}
.c07-sheet-light .c07-search{background:var(--fill);color:var(--ink-3)}
/* the dimmed feed skeleton the design draws behind these sheets: grey
   avatar circles and post bars, dimmed by the sheet's own scrim */
.c07-feed-bg{position:absolute;inset:0;padding:16px;display:flex;flex-direction:column;gap:14px;\
  opacity:.5;pointer-events:none}
.c07-fb-row{display:flex;align-items:center;gap:10px}
.c07-fb-av{width:38px;height:38px;border-radius:9999px;flex-shrink:0;background:var(--fill-2)}
.c07-fb-bar{height:12px;border-radius:6px;background:var(--fill-2);flex:1}
.c07-fb-bar.w70{flex:0 0 70%}
.c07-fb-bar.w50{flex:0 0 50%}
.c07-fb-bar.w40{flex:0 0 40%}
.c07-fb-bar.tall{height:64px;border-radius:14px}
/* the green pill used for the design's sheet/screen action buttons:
   full-width, mint in dark, black label */
.c07-pill-green{display:flex;align-items:center;justify-content:center;width:100%;\
  height:50px;border-radius:9999px;background:var(--brand-fill);color:var(--on-brand);\
  font-size:16px;font-weight:700;border:0;cursor:pointer}
/* the green pill in a nav header's right slot (not full-width) */
.c07-nav-pill{display:flex;align-items:center;justify-content:center;height:36px;\
  padding:0 18px;border-radius:9999px;background:var(--brand-fill);color:var(--on-brand);\
  font-size:15px;font-weight:700;border:0;cursor:pointer;flex-shrink:0}
/* ================================================================== */
/* 170 · create-share — Post details                                    */
/* ================================================================== */
.c07-share-cap{display:flex;gap:12px;padding:12px 16px 0;align-items:flex-start}
.c07-share-text{flex:1;font-size:18px;line-height:1.4;color:var(--ink)}
.c07-share-photo{width:76px;height:96px;border-radius:16px;background-size:cover;background-position:center;flex-shrink:0}
.c07-share-tip{margin:12px 20px 0;font-size:13px;color:var(--ink-2);line-height:1.4}
/* ================================================================== */
/* 171 · place-search (sheet)                                          */
/* ================================================================== */
.c07-place-label{padding:12px 4px 4px;font-size:13px;font-weight:600;\
  text-transform:uppercase;letter-spacing:.04em;color:var(--ink-2)}
.c07-place-row .c07-row-right{color:var(--ink-2);font-size:13px}
/* ================================================================== */
/* 172 · tag-people                                                    */
/* ================================================================== */
.c07-tag-photo{margin:16px;aspect-ratio:4/5;border-radius:22px;background-size:cover;background-position:center;position:relative;overflow:hidden}
.c07-tag-chip{position:absolute;left:30%;top:40%;background:rgba(0,0,0,.7);color:#fff;\
  padding:4px 12px;border-radius:9999px;font-size:13px;font-weight:600;display:flex;align-items:center;gap:4px}
.c07-tag-chip::before{content:'';position:absolute;left:50%;top:-4px;width:8px;height:8px;\
  background:rgba(0,0,0,.7);transform:translateX(-50%) rotate(45deg)}
.c07-people-row{display:flex;align-items:center;gap:12px;padding:10px 20px;min-height:52px}
.c07-people-av{width:40px;height:40px;border-radius:9999px;background-size:cover;background-position:center;flex-shrink:0}
.c07-people-name{flex:1;font-size:16px;font-weight:600;color:var(--ink)}
.c07-people-plus{color:var(--brand);flex-shrink:0}
/* ================================================================== */
/* 173 · close-friends                                                */
/* ================================================================== */
.c07-cf-label{padding:16px 20px 4px;font-size:13px;font-weight:600;\
  text-transform:uppercase;letter-spacing:.04em;color:var(--ink-2)}
.c07-cf-check{width:26px;height:26px;border-radius:9999px;border:2px solid var(--line-strong);\
  display:flex;align-items:center;justify-content:center;flex-shrink:0;color:var(--on-brand)}
.c07-cf-check.on{background:var(--brand-fill);border-color:var(--brand-fill)}
.c07-cf-handle{font-size:13px;color:var(--ink-2)}
/* ================================================================== */
/* 175 · moment-audience (sheet)                                      */
/* ================================================================== */
.c07-sheet-cta{padding:12px 16px 4px}
.c07-sheet-cta .c07-btn{width:100%}
/* ================================================================== */
/* 176 · voice-review — always dark                                   */
/* ================================================================== */
.c07-vr{position:absolute;inset:0;background:#000;color:#fff;display:flex;flex-direction:column}
.c07-vr-card{margin:16px;padding:20px;border-radius:26px;background:rgba(255,255,255,.08)}
.c07-vr-wave{display:flex;align-items:center;gap:3px;height:40px}
.c07-vr-wave span{width:4px;border-radius:9999px;flex-shrink:0}
.c07-vr-time{display:flex;justify-content:space-between;font-size:13px;\
  font-variant-numeric:tabular-nums;margin-top:12px;color:rgba(255,255,255,.6)}
.c07-vr-ctrls{display:flex;justify-content:center;gap:20px;margin-top:12px}
.c07-vr-btn{display:flex;align-items:center;justify-content:center;border-radius:9999px;border:0;cursor:pointer;color:#fff}
.c07-vr-btn.sm{width:48px;height:48px;background:rgba(255,255,255,.12)}
.c07-vr-btn.play{width:56px;height:56px;background:#fff;color:#000}
.c07-vr-mask{display:flex;align-items:center;gap:12px;margin:12px 16px 0;padding:14px;\
  border-radius:20px;background:rgba(255,255,255,.08);color:#fff}
.c07-vr-mask-ic{color:#a9a2ff;flex-shrink:0}
.c07-vr-mask-title{font-size:15px;font-weight:600}
.c07-vr-mask-sub{font-size:12px;color:rgba(255,255,255,.6);margin-top:1px}
.c07-vr-words{margin:12px 16px 0;padding:14px;border-radius:16px;\
  background:rgba(255,255,255,.08);color:rgba(255,255,255,.5);font-size:15px}
/* the design's voice-review bottom block: a full-width green Post pill near
   the bottom, with the green "Try again" text link centred below it */
.c07-vr-foot{margin:auto 16px 0;padding:16px 0 28px;display:flex;flex-direction:column;gap:8px;flex-shrink:0}
.c07-vr-pill{display:flex;align-items:center;justify-content:center;width:100%;height:50px;\
  border-radius:9999px;background:#2bd68c;color:#000;font-size:16px;font-weight:700;border:0;cursor:pointer}
.c07-vr-try{text-align:center;font-size:15px;font-weight:600;color:#2bd68c;\
  background:none;border:0;cursor:pointer;padding:2px}
/* ================================================================== */
/* 177 · drafts                                                       */
/* ================================================================== */
.c07-draft-row{display:flex;align-items:center;gap:12px;margin:0 16px 10px;padding:12px;\
  border:0;border-radius:20px;background:var(--card);\
  box-shadow:0 0 0 1px var(--line);cursor:pointer;\
  width:calc(100% - 32px);text-align:left}
.c07-draft-row:last-child{margin-bottom:0}
.c07-draft-thumb{width:62px;height:62px;border-radius:14px;background-size:cover;background-position:center;flex-shrink:0}
.c07-draft-kind{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--ink-2)}
.c07-draft-title{font-size:16px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.c07-draft-sub{font-size:13px;color:var(--ink-2);margin-top:1px}
.c07-draft-chev{color:var(--ink-3);flex-shrink:0}
/* ================================================================== */
/* 178 · upload-failed                                               */
/* ================================================================== */
.c07-uf{padding:24px 16px}
.c07-uf-card{margin-bottom:14px;padding:16px;border-radius:22px;\
  background:var(--card);box-shadow:0 0 0 1px var(--line)}
.c07-uf-head{display:flex;align-items:center;gap:12px}
.c07-uf-ic{display:flex;align-items:center;justify-content:center;width:42px;height:42px;\
  border-radius:13px;flex-shrink:0;color:#fff}
.c07-uf-ic.red{background:var(--red)}
.c07-uf-ic.orange{background:var(--gold)}
.c07-uf-title{font-size:16px;font-weight:600;color:var(--ink)}
.c07-uf-sub{font-size:13.5px;color:var(--ink-2);margin-top:1px}
.c07-uf-bar{height:5px;border-radius:9999px;background:var(--fill-2);margin-top:12px;overflow:hidden}
.c07-uf-bar-fill{height:100%;border-radius:9999px;background:var(--red)}
.c07-uf-btns{display:flex;gap:8px;margin-top:12px}
.c07-uf-btns .c07-btn{flex:1}
.c07-btn.gray{background:var(--fill);color:var(--ink)}
.c07-btn.plain{background:transparent;color:var(--brand);box-shadow:none}
/* ================================================================== */
/* 179 · details-anon-on — always dark                               */
/* ================================================================== */
.c07-da{position:absolute;inset:0;background:#000;color:#fff;display:flex;flex-direction:column}
.c07-da-banner{display:flex;align-items:center;gap:12px;margin:12px 20px 0;padding:16px;\
  border-radius:20px;background:linear-gradient(150deg,#14112f,#271e6b 55%,#4b2fb8);color:#fff}
.c07-da-banner-title{font-size:16px;font-weight:600;color:#fff;flex:1}
.c07-da-banner-sub{font-size:12.5px;color:rgba(255,255,255,.7);margin-top:1px}
.c07-da-rows{margin:12px 16px 0;opacity:.45;border-radius:22px;overflow:hidden;background:#1c1c1e}
.c07-da-rows .c07-row{color:#fff}
.c07-da-rows .c07-row-title{color:#fff}
.c07-da-rows .c07-row-sub{color:rgba(255,255,255,.6)}
.c07-da-rows .c07-row-right{color:rgba(255,255,255,.6)}
.c07-da-note{margin:16px 20px;padding:14px;border-radius:20px;\
  background:rgba(142,124,255,.15);color:#c9c0ff;font-size:13.5px;line-height:1.4;\
  display:flex;gap:8px;align-items:flex-start}
/* ================================================================== */
/* 180 · event-create-2                                              */
/* ================================================================== */
.c07-ev-cover{margin:16px;height:150px;border-radius:22px;background-size:cover;\
  background-position:center;position:relative;overflow:hidden}
.c07-ev-cover-btn{position:absolute;bottom:10px;right:10px;display:flex;align-items:center;gap:6px;\
  background:rgba(0,0,0,.6);color:#fff;padding:6px 12px;border-radius:9999px;\
  font-size:13px;font-weight:600;border:0;cursor:pointer}
.c07-ev-strip{margin:0 16px;border-radius:18px;overflow:hidden;background:var(--card);box-shadow:0 0 0 1px var(--line);\
  display:flex}
.c07-ev-day{flex:1;padding:12px 0;text-align:center;font-size:20px;font-weight:600;color:var(--ink-3)}
.c07-ev-day.on{background:var(--fill);color:var(--ink)}
.c07-ev-day-w{font-size:11px;color:var(--ink-2);margin-top:2px}
/* ================================================================== */
/* 181 · topic-pick (sheet)                                          */
/* ================================================================== */
.c07-topic-wrap{display:flex;flex-wrap:wrap;gap:8px;padding:8px 0}
/* ================================================================== */
/* 182 · quick-poll                                                  */
/* ================================================================== */
.c07-qp{position:absolute;inset:0;background:var(--bg);color:var(--ink);display:flex;flex-direction:column}
.c07-qp-question{padding:16px 20px 0;font-size:22px;font-weight:700;letter-spacing:-.02em;color:var(--ink)}
.c07-qp-cards{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:16px 20px 0}
.c07-qp-card{position:relative;height:190px;border-radius:22px;background-size:cover;\
  background-position:center;overflow:hidden}
.c07-qp-card::after{content:'';position:absolute;inset:0;background:rgba(0,0,0,.35)}
.c07-qp-label{position:absolute;left:12px;bottom:12px;right:12px;border-radius:9999px;\
  padding:6px 12px;text-align:center;font-size:15px;font-weight:700;color:#fff}
.c07-qp-swap{display:flex;justify-content:center;padding:12px 0}
.c07-qp-swap-btn{display:flex;align-items:center;gap:6px;background:var(--fill);\
  padding:8px 14px;border-radius:9999px;font-size:14px;font-weight:600;border:0;cursor:pointer;color:var(--ink)}
/* ================================================================== */
/* 183 · meme-templates                                              */
/* ================================================================== */
.c07-mt-search{margin:12px 16px 0}
.c07-mt-chips{display:flex;gap:8px;padding:12px 16px;overflow:hidden}
.c07-mt-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:0 16px}
.c07-mt-card{position:relative;aspect-ratio:1;border-radius:20px;background-size:cover;\
  background-position:center;overflow:hidden;cursor:pointer;border:0;padding:0}
.c07-mt-top{position:absolute;left:12px;right:12px;top:8px;text-align:center;\
  font-size:15px;font-weight:800;text-transform:uppercase;color:#fff;\
  text-shadow:0 2px 0 #000,0 0 6px #000;line-height:1}
.c07-mt-bot{position:absolute;left:12px;right:12px;bottom:8px;text-align:center;\
  font-size:15px;font-weight:800;text-transform:uppercase;color:#fff;\
  text-shadow:0 2px 0 #000,0 0 6px #000;line-height:1}
/* ================================================================== */
/* 184 · meme-edit — always dark, keyboard                           */
/* ================================================================== */
.c07-me{position:absolute;inset:0;background:#000;color:#fff;display:flex;flex-direction:column}
.c07-me-photo{margin:12px 16px 0;aspect-ratio:1;border-radius:22px;background-size:cover;\
  background-position:center;position:relative;overflow:hidden}
/* the green caret the design draws over the meme photo */
.c07-me-caret{position:absolute;left:50%;top:34px;transform:translateX(-50%);\
  width:2px;height:34px;background:var(--accent);border-radius:2px}
.c07-me-top{position:absolute;left:12px;right:12px;top:10px;text-align:center;\
  font-size:30px;font-weight:800;text-transform:uppercase;color:#fff;\
  text-shadow:0 2px 0 #000,0 0 6px #000;line-height:1}
.c07-me-bot{position:absolute;left:12px;right:12px;bottom:10px;text-align:center;\
  font-size:30px;font-weight:800;text-transform:uppercase;color:#fff;\
  text-shadow:0 2px 0 #000,0 0 6px #000;line-height:1}
.c07-me-tools{display:flex;gap:8px;padding:12px 16px;overflow:hidden}
.c07-me-tool{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;\
  width:64px;height:58px;border-radius:16px;background:rgba(255,255,255,.12);\
  font-size:12px;font-weight:600;border:0;cursor:pointer;color:#fff;flex-shrink:0}
.c07-me-font{margin:0 16px;padding:12px 16px;border-radius:16px;background:rgba(255,255,255,.12);\
  display:flex;align-items:center;justify-content:space-between;font-size:15px;color:#fff}
/* the keyboard block the design draws under the font pill (meme-edit) */
.c07-me .c07-kb{background:#161616;border-top:1px solid rgba(255,255,255,.12)}
.c07-me .c07-kb-row{color:rgba(255,255,255,.5)}
.c07-kb-keys{display:flex;flex-direction:column;gap:6px;padding:8px 12px 12px}
.c07-kb-keyrow{display:flex;gap:6px;justify-content:center}
.c07-kb-key{min-width:26px;height:34px;border-radius:8px;background:rgba(255,255,255,.12);\
  color:#fff;font-size:15px;font-weight:600;display:flex;align-items:center;justify-content:center;\
  flex:1;max-width:34px}
.c07-kb-key.wide{flex:2;max-width:none}
/* ================================================================== */
/* 320 keeps the 375 layout: reposition the edit-text overlay, tighten chips */
@media (max-width:360px){
  .c07-modes{gap:6px;padding:0 8px}
  .c07-mode{font-size:12px;padding:4px 7px}
  /* at 320 (640 tall) the speed panel rises so it never covers the right rail */
  .c07-speed-panel{bottom:140px}
  .c07-fonts{top:108px;gap:6px}
  .c07-font{font-size:12px;padding:5px 10px}
  .c07-text-overlay{top:196px;font-size:32px}
  .c07-colors{bottom:250px;gap:8px}
  .c07-color{width:24px;height:24px}
  .c07-edit-bottom{height:210px}
  .c07-editbar{padding:0 12px}
  .c07-editbar button{padding:0 4px;white-space:nowrap}
  .c07-tool{font-size:11px;padding:7px 2px}
  .c07-tool-grid{gap:6px}
  .c07-dest{gap:6px}
  .c07-dest-pill{font-size:13px;gap:6px}
  .c07-dest-pill.ghost{flex:0 0 44px}
  /* Pass 2: tighten the wider layouts at 320 */
  .c07-share-text{font-size:16px}
  .c07-share-photo{width:60px;height:76px}
  .c07-qp-question{font-size:18px;padding:12px 16px 0}
  .c07-qp-cards{padding:12px 16px 0;gap:8px}
  .c07-qp-card{height:150px}
  .c07-mt-grid{gap:8px}
  .c07-mt-chips{gap:6px;padding:10px 12px}
  .c07-mt-chips .c07-chip{font-size:13px;padding:6px 10px;flex-shrink:1}
  .c07-me-top,.c07-me-bot{font-size:22px}
  .c07-me-tool{width:56px;height:52px;font-size:11px}
  .c07-uf{padding:16px 12px}
  .c07-uf-card{padding:12px}
  .c07-uf-btns .c07-btn{white-space:nowrap;overflow:hidden;font-size:13px;padding:6px 8px}
  /* Pass 3: tighten the wider layouts at 320 */
  /* 186 create-text */
  .c07-tx-text{font-size:26px;top:200px}
  
  .c07-tx-dot{width:28px;height:28px;margin-top:0}
  .c07-tx-kb-key{min-width:22px;font-size:14px;height:44px;background:#1c1c1e}
.c07-tx-kb-key.shift,.c07-tx-kb-key.del{min-width:32px;max-width:36px;font-size:12px;background:rgb(63,84,87)}
.c07-tx-kb-key.ret{min-width:52px;max-width:64px;font-size:12px;background:rgb(41,209,137);color:#fff}
  /* 187 create-poll */
  .c07-poll-opt{padding:12px 14px;gap:8px}
  .c07-poll-opt-text{font-size:15px}
  .c07-poll-seg-i{font-size:12px}
  .c07-poll-anon{font-size:15px;padding:10px 14px}
  /* 188 create-voice */
  .c07-vc-time{font-size:57px}
  .c07-vc-wave{gap:3px;padding:0 16px}
  .c07-vc-wave span{width:3px}
  .c07-vc-mask{font-size:13px;padding:3.75px 14px;width:224px;box-sizing:border-box}
  /* 189 create-gallery */
  .c07-gal-grid-3{padding:4px 0 12px;gap:3px}
  /* 190/191 uploading & posted */
  .c07-up-ring{width:72px}
  .c07-up-ring-av{width:68px;height:68px}\n  .c07-up-ring-av.plain{width:36px;height:36px}
  .c07-up-ring-l{font-size:10px}
  .c07-up-card{margin:6px 12px;padding:10px}
  .c07-up-card-text{font-size:15px}
  .c07-up-tabbar{left:10px;right:10px;bottom:20px}
  .c07-up-tab{width:52px}
  /* 192 create-discard */
  .c07-disc-card{left:16px;right:16px}
  .c07-disc-action,.c07-disc-cancel{font-size:17px}
  /* 193 content-types */
  .c07-ct-row{padding:12px 0;gap:10px}
  .c07-ct-ic{width:40px;height:40px}
  .c07-ct-title{font-size:16px}
  .c07-ct-sub{font-size:12px}
  /* 194 create-menu */
  .c07-cm-grid{gap:8px;padding:8px 16px 12px}
  .c07-cm-tile{padding:12px 6px;gap:6px;height:110px;box-sizing:border-box}
  .c07-cm-ic{width:42px;height:42px}
  .c07-cm-label{font-size:13px}
  .c07-cm-row{padding:0 14px;height:56.5px;box-sizing:border-box}
  .c07-cm-row-title{font-size:15px;font-weight:400}
  .c07-cm-row-sub{font-size:12px}
}
@media (prefers-reduced-motion:reduce){.c07-rec-pill .dot{animation:none}}
`;
