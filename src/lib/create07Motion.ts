/**
 * Chapter 07 · «Create» Pass 1 — the camera and the edit studio (rows 153–169).
 *
 * The motion pack and the chapter's own layout CSS, wired for the 15 always-dark
 * screens of this pass. Same two-half shape as `profileMotion`:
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
 * The chapter's patterns, from the 15 screen rows: the camera is a full-bleed
 * takeover (the photo is the hero, chrome fades); the edit studio sheets push over
 * it; the Clips recorder is a recording state with a segmented progress bar that
 * fills once. Every surface is Always-dark, so the rules read the app's dark tokens
 * directly and never depend on the global theme.
 */

import { shouldReduceMotion } from './motionPref';
import { DUR, EASE, GESTURE, routeMotion, type RouteMotion } from './signupMotion';

export { DUR, EASE, GESTURE, routeMotion };
export type { RouteMotion };

import {
  CREATE07_SCREEN_IDS,
  CREATE07_TAB_SCREENS,
  CREATE07_STATIC_SCREENS,
  CREATE07_PARENT,
  isCreate07ScreenId,
  readCreate07Door,
  type Create07ScreenId,
} from './create07Door';

export {
  CREATE07_SCREEN_IDS,
  CREATE07_TAB_SCREENS,
  CREATE07_STATIC_SCREENS,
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
.c07-gal-nav{display:flex;align-items:center;justify-content:space-between;padding:0 20px;height:58px}
.c07-gal-title{display:flex;align-items:center;gap:4px;font-size:17px;font-weight:600;color:#fff}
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
.c07-btn.green{background:#2bd68c;color:#000}
.c07-btn.glass{background:rgba(255,255,255,.2);color:#fff}
/* hit target helper */
.c07-hit{min-width:44px;min-height:44px}
/* the recording red dot pulse uses a keyframe above; keep it contained */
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
}
@media (prefers-reduced-motion:reduce){.c07-rec-pill .dot{animation:none}}
`;
