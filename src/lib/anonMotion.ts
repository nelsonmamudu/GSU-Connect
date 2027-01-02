/**
 * Chapter 06 · «Anonymous» — styles injected by the lazy chapter chunk so the
 * first-load CSS budget stays untouched. Colour roles read the app's tokens;
 * the always-dark screens carry their own .c06-dark scope.
 */
import { shouldReduceMotion } from './motionPref';
import { DUR, EASE } from './signupMotion';

export const C06_TIMING = { push: DUR.smooth, quick: DUR.quick } as const;

export function c06Route(el: HTMLElement | null, kind: 'push' | 'pop' = 'push'): number {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !el?.animate) return 0;
  if (shouldReduceMotion()) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: EASE.standard, fill: 'none' });
    return 160;
  }
  const from = kind === 'pop' ? '-30%' : '100%';
  el.animate([{ transform: `translateX(${from})` }, { transform: 'translateX(0%)' }], {
    duration: C06_TIMING.push,
    easing: EASE.ios,
    fill: 'none',
  });
  return C06_TIMING.push;
}

export const C06_CSS = `
.c06-root{--a-bg:var(--bg);--a-card:var(--surface);--a-fill:var(--fill);--a-fill2:var(--fill-2);
--a-ink:var(--ink);--a-l2:var(--ink-2);--a-l3:var(--ink-3);--a-sep:var(--line);
--a-acc:var(--brand-fill);--a-acc-soft:var(--accent-soft);--a-on-acc:var(--on-brand);
--a-red:var(--coral);--a-blue:var(--sky);--a-orange:#ff9500;--a-pink:#ff2d55;--a-gold:var(--gold);
--a-indigo:#5856d6;--a-purple:#af52de;
position:relative;width:100%;min-height:100dvh;background:var(--a-bg);color:var(--a-ink);
font-family:var(--font-sans);letter-spacing:-0.012em;-webkit-font-smoothing:antialiased;overflow-x:hidden}
html.dark .c06-root{--a-red:#ff453a;--a-orange:#ff9f0a;--a-blue:#0a84ff}
.c06-dark{--a-bg:#000000;--a-card:#1c1c1e;--a-fill:rgba(120,120,128,0.24);--a-fill2:rgba(120,120,128,0.36);
--a-ink:#f5f8f6;--a-l2:#b7c0bb;--a-l3:#8c9792;--a-sep:rgba(255,255,255,0.13);--a-acc:#2bd68c;--a-acc-soft:#072217;--a-on-acc:#000000;--a-red:#ff453a}
.c06-root *{box-sizing:border-box}
.c06-page.c06-dark{background:#000;color:var(--a-ink)}
.c06-root button{font-family:inherit;color:inherit}
.c06-page{display:flex;flex-direction:column;width:100%;max-width:720px;margin:0 auto;min-height:100dvh;padding-top:env(safe-area-inset-top,0px);position:relative}
.c06-page.c06-tab{padding-bottom:96px}
.c06-pane{display:flex;flex-direction:column;flex:1 1 auto;min-height:100dvh}
.c06-nav{position:relative;display:flex;height:48px;flex:0 0 48px;align-items:center;justify-content:space-between;padding:0 16px}
.c06-nav-l{display:flex;min-width:70px;align-items:center;justify-content:flex-start;position:relative;z-index:2}
.c06-nav-r{display:flex;min-width:70px;align-items:center;justify-content:flex-end;gap:8px;position:relative;z-index:2}
.c06-nav-c{position:absolute;left:76px;right:76px;display:flex;flex-direction:column;align-items:center;text-align:center;pointer-events:none}
.c06-nav-t{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:17px;font-weight:600;line-height:1.15;color:var(--a-ink)}
.c06-back{display:flex;align-items:center;justify-content:flex-start;min-height:44px;min-width:44px;margin-left:-11px;border:0;background:none;padding:0 4px;color:var(--a-acc);font:inherit;font-size:17px;cursor:pointer}
.c06-back svg{margin-left:-6px}
.c06-textbtn{display:inline-flex;align-items:center;min-height:44px;border:0;background:none;padding:0 2px;color:var(--a-acc);font:inherit;font-size:17px;cursor:pointer}
.c06-large{display:flex;align-items:flex-end;justify-content:space-between;padding:4px 20px 8px}
.c06-large-t{font-size:34px;font-weight:700;line-height:1.1;letter-spacing:-0.03em;color:var(--a-ink)}
.c06-large-s{margin-top:2px;font-size:15px;color:var(--a-l2)}
.c06-unread{position:absolute;top:4px;right:4px;width:9px;height:9px;border-radius:999px;background:#ff3b30;box-shadow:0 0 0 2px var(--a-bg)}
.c06-circle{display:inline-flex;height:38px;width:38px;flex:0 0 38px;align-items:center;justify-content:center;border:0;border-radius:999px;background:var(--a-fill);color:var(--a-ink);cursor:pointer;position:relative}
.c06-circle::after{content:"";position:absolute;inset:-3px}
.c06-tap{display:flex;width:100%;border:0;background:none;padding:0;text-align:left;font:inherit;color:inherit;cursor:pointer;min-height:44px}
.c06-menu{margin:8px 12px 20px}
.c06-menu .c06-row{padding:8px 12px;gap:10px}
.c06-menu .c06-row-t{font-size:clamp(12.5px,4.05vw,17px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media (max-width:340px){.c06-x-top{padding:2px 16px 0 !important}.c06-x-icon{height:60px !important;width:60px !important;border-radius:18px !important}.c06-x-icon svg{width:32px;height:32px}.c06-x-title{margin-top:8px !important;font-size:22px !important}.c06-x-points{padding:10px 16px 0 !important;gap:8px !important}.c06-x-pt{font-size:14px !important}.c06-x-pb{font-size:12.5px !important;line-height:1.3 !important}.c06-x-foot{padding:10px 16px 12px !important}}
.c06-rows{margin:12px 16px 0;border-radius:22px;background:var(--a-card);overflow:hidden;box-shadow:0 0 0 1px var(--a-sep)}
.c06-row{display:flex;width:100%;min-height:52px;align-items:center;gap:12px;border:0;border-top:1px solid var(--a-sep);background:transparent;padding:8px 16px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.c06-row:first-child{border-top:0}
.c06-row-ico{display:flex;height:30px;width:30px;flex:0 0 30px;align-items:center;justify-content:center;border-radius:8px;color:#fff}
.c06-row-ico svg{width:18px;height:18px}
.c06-row-b{min-width:0;flex:1 1 auto}
.c06-row-t{display:block;font-size:17px;line-height:1.25;color:var(--a-ink)}
.c06-row-s{display:block;font-size:13px;line-height:1.25;color:var(--a-l2)}
.c06-chev{flex:0 0 auto;color:var(--a-l3);width:18px;height:18px}
.c06-btn{display:flex;width:100%;align-items:center;justify-content:center;gap:8px;border:0;border-radius:999px;min-height:52px;height:auto;padding:10px 20px;text-align:center;white-space:normal;line-height:1.2;font:inherit;font-size:17px;font-weight:600;cursor:pointer}
.c06-btn svg{width:20px;height:20px;flex:0 0 auto}
.c06-btn.fill{background:var(--a-acc);color:var(--a-on-acc)}
.c06-btn.tint{background:var(--a-acc-soft);color:var(--a-acc)}
.c06-btn.gray{background:var(--a-fill);color:var(--a-ink)}
.c06-btn.plain{background:none;color:var(--a-acc)}
.c06-btn.white{background:#fff;color:var(--a-indigo)}
.c06-btn.sm{min-height:34px;padding:6px 14px;font-size:14px;width:auto}
.c06-foot{display:flex;flex-direction:column;gap:10px;width:100%;max-width:720px;margin:auto auto 0;padding:16px 20px 34px}
.c06-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch}
.c06-chiprow{display:flex;gap:8px;overflow-x:auto;padding:0 16px 4px;scrollbar-width:none}
.c06-chiprow::-webkit-scrollbar{display:none}
.c06-chip{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;min-height:34px;padding:6px 14px;border-radius:999px;background:var(--a-fill);color:var(--a-ink);font-size:15px;font-weight:600;border:0;cursor:pointer;white-space:nowrap}
.c06-chip.on{background:var(--a-ink);color:var(--a-bg)}
.c06-seg{display:flex;height:36px;border-radius:999px;background:var(--a-fill);padding:3px;width:100%}
.c06-seg button{flex:1 1 0;display:flex;align-items:center;justify-content:center;border:0;background:none;border-radius:999px;font:inherit;font-size:13px;font-weight:600;color:var(--a-l2);cursor:pointer;min-height:30px}
.c06-seg button.on{background:var(--a-card);color:var(--a-ink);box-shadow:0 1px 3px rgba(0,0,0,0.12)}
.c06-pad{padding-left:16px;padding-right:16px}
.c06-pulse{position:relative;display:block;overflow:hidden;border-radius:28px;text-align:left;color:#fff;
background:linear-gradient(150deg,#14112f 0%,#271e6b 55%,#4b2fb8 100%);box-shadow:0 18px 34px -18px rgba(60,40,160,0.75)}
.c06-pulse-dots{pointer-events:none;position:absolute;inset:0;opacity:.7;background-image:radial-gradient(rgba(255,255,255,0.10) 1px,transparent 1.2px);background-size:14px 14px}
.c06-pulse-wm{pointer-events:none;position:absolute;right:-40px;bottom:-40px;transform:rotate(-14deg);color:rgba(255,255,255,0.07)}
.c06-pulse-in{position:relative;padding:18px}
.c06-pulse-top{display:flex;align-items:center;gap:8px;min-width:0}
.c06-abadge{display:inline-flex;align-items:center;gap:6px;flex:0 0 auto;border-radius:999px;background:rgba(255,255,255,0.14);padding:5px 12px 5px 8px;font-size:10.5px;font-weight:700;line-height:1.2;letter-spacing:0.16em;text-transform:uppercase;color:rgba(255,255,255,0.92);box-shadow:inset 0 0 0 1px rgba(255,255,255,0.15)}
.c06-abadge svg{width:14px;height:14px}
.c06-hot{flex:0 0 auto;border-radius:999px;background:rgba(255,45,85,0.9);padding:3px 8px;font-size:10.5px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase}
.c06-pulse-meta{margin-left:auto;min-width:0;flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right;font-size:12.5px;color:rgba(255,255,255,0.65)}
.c06-quote{position:absolute;left:-4px;top:-24px;font-size:56px;font-weight:900;line-height:1;color:rgba(255,255,255,0.15);user-select:none;pointer-events:none}
.c06-pulse-text{position:relative;margin-top:16px;font-size:21px;font-weight:600;line-height:1.28;letter-spacing:-0.02em}
.c06-pulse-text.sm{font-size:18px}
.c06-pulse-react{display:flex;align-items:center;gap:8px;margin-top:20px;flex-wrap:wrap}
.c06-react{display:inline-flex;align-items:center;gap:6px;height:32px;border-radius:999px;background:rgba(255,255,255,0.12);padding:0 12px;font-size:14px;font-weight:600;box-shadow:inset 0 0 0 1px rgba(255,255,255,0.10);border:0;cursor:pointer;color:#fff}
.c06-react.on{background:#fff;color:#271e6b}
.c06-react svg{width:16px;height:16px}
.c06-pulse-c{margin-left:auto;display:flex;align-items:center;gap:4px;font-size:14px;font-weight:600;color:rgba(255,255,255,0.8)}
.c06-pulse-c svg{width:18px;height:18px}
.c06-pulse-foot{display:flex;align-items:center;gap:6px;margin-top:14px;border-top:1px solid rgba(255,255,255,0.10);padding-top:12px;font-size:11.5px;color:rgba(255,255,255,0.55)}
.c06-pulse-foot svg{width:12px;height:12px}
.c06-fab{position:fixed;right:16px;bottom:104px;z-index:30;display:inline-flex;align-items:center;gap:8px;border:0;border-radius:999px;padding:14px 20px;font:inherit;font-size:16px;font-weight:600;color:#fff;background:linear-gradient(135deg,#5856d6,#af52de);box-shadow:0 14px 26px -8px rgba(88,86,214,0.7);cursor:pointer}
.c06-av{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;border-radius:999px;background:linear-gradient(135deg,#5856d6,#af52de);color:#fff}
.c06-sheet-wrap{position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;justify-content:flex-end}
.c06-dim{position:absolute;inset:0;background:rgba(0,0,0,0.4);border:0;padding:0;cursor:pointer}
.c06-sheet{position:relative;display:flex;flex-direction:column;margin:0 8px 8px;border-radius:40px;background:var(--a-bg);color:var(--a-ink);overflow:hidden;max-height:calc(100dvh - 24px);box-shadow:0 20px 50px rgba(0,0,0,0.35)}
.c06-grab{width:38px;height:5px;border-radius:999px;background:var(--a-l3);margin:8px auto 0;flex:0 0 5px;opacity:.5}
.c06-sheet-head{position:relative;display:flex;height:50px;flex:0 0 50px;align-items:center;justify-content:center;font-size:17px;font-weight:600}
.c06-sheet-x{position:absolute;right:16px;display:inline-flex;height:32px;width:32px;align-items:center;justify-content:center;border:0;border-radius:999px;background:var(--a-fill);color:var(--a-l2);cursor:pointer}
.c06-sheet-body{min-height:0;flex:1 1 auto;overflow-y:auto}
.c06-alert-wrap{position:fixed;inset:0;z-index:75;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.4);padding:24px}
.c06-alert{width:290px;max-width:100%;overflow:hidden;border-radius:30px;background:var(--a-card);color:var(--a-ink);text-align:center;box-shadow:0 20px 50px rgba(0,0,0,0.35)}
.c06-alert-b{padding:24px 20px 20px}
.c06-alert-t{font-size:17px;font-weight:600}
.c06-alert-m{margin-top:4px;font-size:14px;line-height:1.35;color:var(--a-ink)}
.c06-alert-acts{display:flex;border-top:1px solid var(--a-sep)}
.c06-alert-acts button{flex:1 1 0;height:48px;border:0;border-left:1px solid var(--a-sep);background:none;font:inherit;font-size:17px;color:var(--a-acc);cursor:pointer}
.c06-alert-acts button:first-child{border-left:0}
.c06-alert-acts button.danger{color:var(--a-red)}
.c06-alert-acts button.bold{font-weight:600}
.c06-ghost{padding:64px 20px 0}
.c06-ghost-r{display:flex;align-items:center;gap:12px;margin-bottom:16px}
.c06-sk{background:var(--a-fill);border-radius:8px}
.c06-note{display:flex;gap:10px;margin:8px 16px 0;border-radius:16px;padding:14px;font-size:13.5px;line-height:1.35}
.c06-note.red{background:rgba(255,59,48,0.12);color:var(--a-red)}
.c06-note.indigo{background:rgba(88,86,214,0.12);color:var(--a-indigo)}
.c06-note.blue{background:rgba(10,132,255,0.12);color:var(--a-blue)}
.c06-note svg{width:18px;height:18px;flex:0 0 18px;margin-top:1px}
.c06-field{display:flex;align-items:center;gap:8px;margin:0 16px;height:40px;border-radius:14px;background:var(--a-fill);padding:0 12px;font-size:16px;color:var(--a-l2)}
.c06-field input{min-width:0;flex:1;border:0;background:none;outline:none;font:inherit;color:var(--a-ink)}
.c06-photo{position:relative;border-radius:20px;overflow:hidden;background:
radial-gradient(55% 65% at 68% 38%,rgba(255,214,170,0.85),transparent 60%),
radial-gradient(60% 80% at 30% 70%,rgba(46,28,22,0.55),transparent 65%),
linear-gradient(150deg,#c9a17a 0%,#a97654 45%,#6e4a3a 100%)}
.c06-photo::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,0.10),rgba(0,0,0,0.12))}
.c06-blur{filter:blur(7px);user-select:none}
.c06-fade{position:relative}
.c06-hide{filter:blur(7px);user-select:none}
.c06-reveal{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;border-radius:18px;background:rgba(0,0,0,0.55);padding:12px 16px;text-align:center;color:#fff;white-space:nowrap;border:0;cursor:pointer}
.c06-react-grid{display:flex;flex-wrap:wrap;gap:8px;margin:12px 16px 0;border-radius:22px;background:rgba(255,255,255,0.08);padding:12px}
.c06-react-opt{display:inline-flex;height:40px;width:40px;align-items:center;justify-content:center;border-radius:999px;background:rgba(255,255,255,0.10);border:0;color:#fff;cursor:pointer}
.c06-react-opt svg{width:18px;height:18px}
.c06-capsule{display:inline-flex;align-items:center;justify-content:center;border-radius:999px;background:rgba(255,255,255,0.12);padding:8px 16px;font-size:14px;font-weight:600}
.c06-statebox{margin:16px 16px 0;border-radius:22px;background:var(--a-card);box-shadow:0 0 0 1px var(--a-sep);padding:16px}
.c06-metric{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px;text-align:center}
.c06-metric>div{border-radius:14px;background:var(--a-fill);padding:10px 4px}
.c06-metric b{display:block;font-size:20px;line-height:1.1}
.c06-metric span{display:block;margin-top:2px;font-size:11px;color:var(--a-l2)}
.c06-row-metatag{display:inline-flex;align-items:center;gap:4px;border-radius:999px;background:var(--a-fill);padding:2px 8px;font-size:11px;font-weight:700;letter-spacing:0.03em;text-transform:uppercase;color:var(--a-l2)}
.c06-underline{text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:2px}
.c06-flagger{background:rgba(255,59,48,0.4);border-radius:4px;padding:0 4px;text-decoration:underline;text-decoration-color:#ff3b30;text-decoration-thickness:2px}
.c06-wave{display:flex;flex:1;align-items:center;gap:3px;height:36px}
.c06-wave i{display:block;width:3px;border-radius:999px;background:currentColor;opacity:.28}
.c06-wave i.on{opacity:1}

.c06-kb{flex:0 0 auto;margin-top:auto;background:#d1d1d6;color:#000;padding:6px 4px 26px;user-select:none}
.c06-kb-sug{display:flex;height:38px;align-items:center;justify-content:space-around;font-size:15px;border-bottom:1px solid rgba(0,0,0,0.12);margin-bottom:8px}
.c06-kb-sug span{flex:1;text-align:center;border-left:1px solid rgba(0,0,0,0.12);line-height:24px}
.c06-kb-sug span:first-child{border-left:0}
.c06-kb-row{display:flex;justify-content:center;gap:5px;margin-bottom:8px}
.c06-kb-key{display:flex;flex:1 1 0;max-width:34px;height:50px;align-items:center;justify-content:center;border-radius:6px;background:#fff;font-size:19px;text-transform:lowercase;box-shadow:0 1px 0 rgba(0,0,0,0.3)}
.c06-kb-key.fn{flex:1.4 1 0;max-width:46px;font-size:12px;background:#b6b9c2}
.c06-kb-key.wide{flex:1.4 1 0;max-width:46px;font-size:14px}
.c06-kb-key.space{flex:5 1 0;max-width:none;font-size:15px}
.c06-kb-key.go{flex:1.8 1 0;max-width:62px;font-size:15px;background:#00875a;color:#fff}
.c06-compose-input{display:block;width:100%;margin-top:12px;border:0;background:none;outline:none;resize:none;font:inherit;font-size:20px;line-height:1.3;color:var(--a-ink);padding:0}
.c06-compose-tools{display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--a-sep);background:var(--a-card);padding:8px 16px}
.c06-homehead{display:flex;align-items:center;gap:10px;padding:4px 16px 8px}
.c06-brand{display:flex;align-items:center;gap:8px;font-size:21px;font-weight:700;letter-spacing:-0.02em;white-space:nowrap}
.c06-hometabs{display:flex;gap:4px;border-bottom:1px solid var(--a-sep);padding:0 12px}
.c06-hometabs span{flex:1 1 0;padding:8px 0 10px;text-align:center;font-size:16px;font-weight:600;color:var(--a-l2);border-bottom:2px solid transparent}
.c06-hometabs span.on{color:var(--a-ink);border-bottom-color:var(--a-acc)}
@media (max-width:340px){.c06-compose136 .c06-nav{padding:0 12px}.c06-compose136 .c06-nav-l{min-width:56px}.c06-compose136 .c06-nav-r{min-width:64px}.c06-compose136 .c06-nav-c{left:70px;right:76px}.c06-compose136 .c06-nav-t{font-size:15px}.c06-brand{font-size:18px;gap:6px}.c06-sent-t{font-size:24px;white-space:nowrap}.c06-nav-c{left:70px;right:70px}.c06-wave{gap:2px}.c06-wave i{width:2px}.c06-empty-t{font-size:17px}
.c06-large-t{font-size:31px}
.c06-pulse-text{font-size:19px}
.c06-pulse-text.sm{font-size:17px}
.c06-seg button{font-size:12px}
.c06-nav-c{left:70px;right:70px}
.c06-metric b{font-size:18px}
}
`;
