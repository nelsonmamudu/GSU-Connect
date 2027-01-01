/**
 * Chapter 12 · «Campus Hub» — surfaces and motion, in one injected string.
 * Colour roles read the app's own tokens so light and dark come from the same rules.
 * Kept in this lazy chunk, never the shared stylesheet (CSS budget stays untouched).
 */

import { shouldReduceMotion } from './motionPref';
import { DUR, EASE } from './signupMotion';

export const C12_TIMING = {
  push: DUR.smooth,
  quick: DUR.quick,
} as const;

/** Run the chapter's page transition. Reduced twin: cross-fade, no travel. */
export function cp12Route(el: HTMLElement | null, kind: 'push' | 'pop' = 'push'): number {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !el?.animate) return 0;
  if (shouldReduceMotion()) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: EASE.standard, fill: 'none' });
    return 160;
  }
  const from = kind === 'pop' ? '-30%' : '100%';
  el.animate([{ transform: `translateX(${from})` }, { transform: 'translateX(0%)' }], {
    duration: C12_TIMING.push,
    easing: EASE.ios,
    fill: 'none',
  });
  return C12_TIMING.push;
}

export const CP12_CSS = `
.c12-root{
--c12-bg:var(--bg);--c12-card:var(--surface);--c12-fill:var(--fill);--c12-fill2:var(--fill-2);
--c12-ink:var(--ink);--c12-l2:var(--ink-2);--c12-l3:var(--ink-3);--c12-sep:var(--line);
--c12-acc:var(--brand);--c12-acc-soft:var(--accent-soft);--c12-acc-fill:var(--brand-fill);--c12-on-acc:var(--on-brand);
--c12-red:var(--coral);--c12-blue:var(--sky);--c12-orange:#ff9500;--c12-green:#34c759;--c12-gold:var(--gold);
--c12-indigo:#5856d6;--c12-purple:#af52de;--c12-pink:#ff2d55;--c12-teal:#19a7b8;
position:relative;width:100%;min-height:100dvh;background:var(--c12-bg);color:var(--c12-ink);
font-family:var(--font-sans);letter-spacing:-0.012em;-webkit-font-smoothing:antialiased;overflow-x:hidden;
}
html.dark .c12-root{--c12-orange:#ff9f0a;--c12-green:#30d158;--c12-red:#ff453a;--c12-blue:#0a84ff}
.c12-root *{box-sizing:border-box}
.c12-root button{font-family:inherit;color:inherit}
.c12-page{display:flex;flex-direction:column;width:100%;max-width:720px;margin:0 auto;min-height:100dvh;padding-top:env(safe-area-inset-top,0px);position:relative}
.c12-page.c12-tab{padding-bottom:96px}
.c12-pane{display:flex;flex-direction:column;flex:1 1 auto;min-height:100dvh}
.c12-nav{position:relative;display:flex;height:48px;flex:0 0 48px;align-items:center;justify-content:space-between;padding:0 16px}
.c12-nav-l{display:flex;min-width:70px;align-items:center;justify-content:flex-start;position:relative;z-index:2}
.c12-nav-r{display:flex;min-width:70px;align-items:center;justify-content:flex-end;gap:12px;position:relative;z-index:2}
.c12-nav-c{position:absolute;left:74px;right:74px;display:flex;flex-direction:column;align-items:center;text-align:center;pointer-events:none}
.c12-nav-t{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:17px;font-weight:600;line-height:1.15;color:var(--c12-ink)}
.c12-back{display:flex;align-items:center;justify-content:flex-start;min-height:44px;min-width:44px;margin-left:-11px;border:0;background:none;padding:0 4px;color:var(--c12-acc);font:inherit;font-size:17px;cursor:pointer}
.c12-back svg{margin-left:-6px}
.c12-text-btn{display:inline-flex;align-items:center;min-height:44px;border:0;background:none;padding:0 2px;color:var(--c12-acc);font:inherit;font-size:17px;cursor:pointer}
.c12-large{display:flex;align-items:flex-end;justify-content:space-between;padding:4px 20px 8px}
.c12-large-t{font-size:34px;font-weight:700;line-height:1.1;letter-spacing:-0.03em;color:var(--c12-ink)}
.c12-large-s{margin-top:2px;font-size:15px;color:var(--c12-l2)}
.c12-circle{display:inline-flex;height:38px;width:38px;flex:0 0 38px;align-items:center;justify-content:center;border:0;border-radius:999px;background:var(--c12-fill);color:var(--c12-ink);cursor:pointer;position:relative}
.c12-circle::after{content:"";position:absolute;inset:-3px}
.c12-ico-wrap{display:flex;height:30px;width:30px;flex:0 0 30px;align-items:center;justify-content:center;border-radius:8px;color:#fff}
.c12-tap{display:flex;width:100%;border:0;background:none;padding:0;text-align:left;font:inherit;color:inherit;cursor:pointer;min-height:44px}
.c12-rows{margin:12px 16px 0;border-radius:22px;background:var(--c12-card);overflow:hidden;box-shadow:0 0 0 1px var(--c12-sep)}
.c12-row{display:flex;width:100%;min-height:52px;align-items:center;gap:12px;border:0;border-top:1px solid var(--c12-sep);background:transparent;padding:8px 16px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.c12-row:first-child{border-top:0}
.c12-row-main{display:flex;flex:1 1 auto;min-width:0;align-items:center;gap:12px}
.c12-row-b{min-width:0;flex:1 1 auto}
.c12-row-t{display:block;font-size:17px;line-height:1.25;color:var(--c12-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.c12-row-s{display:block;font-size:13px;line-height:1.25;color:var(--c12-l2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.c12-row-r{display:flex;align-items:center;gap:8px;font-size:15px;color:var(--c12-l2);white-space:nowrap}
.c12-chev{flex:0 0 auto;color:var(--c12-l3);width:18px;height:18px}
.c12-badge{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:700;line-height:1.4;text-transform:uppercase;letter-spacing:0.03em;width:fit-content;white-space:nowrap}
.c12-badge.acc{background:var(--c12-acc-soft);color:var(--c12-acc)}
.c12-badge.gold{background:rgba(245,163,0,0.2);color:var(--c12-gold)}
.c12-badge.red{background:rgba(255,59,48,0.15);color:var(--c12-red)}
.c12-badge.indigo{background:rgba(88,86,214,0.15);color:var(--c12-indigo)}
.c12-badge.gray{background:var(--c12-fill);color:var(--c12-l2)}
.c12-badge.blue{background:rgba(10,132,255,0.15);color:var(--c12-blue)}
.c12-btn{display:flex;width:100%;align-items:center;justify-content:center;gap:8px;border:0;border-radius:999px;min-height:52px;height:auto;padding:10px 20px;text-align:center;white-space:normal;line-height:1.2;font:inherit;font-size:17px;font-weight:600;cursor:pointer}
.c12-btn svg{width:20px;height:20px;flex:0 0 auto}
.c12-btn.fill{background:var(--c12-acc-fill);color:var(--c12-on-acc)}
.c12-btn.tint{background:var(--c12-acc-soft);color:var(--c12-acc)}
.c12-btn.gray{background:var(--c12-fill);color:var(--c12-ink)}
.c12-btn.plain{background:transparent;color:var(--c12-acc)}
.c12-btn.danger{background:var(--c12-fill);color:var(--c12-red)}
.c12-btn.white{background:#fff;color:#111}
.c12-btn.md{height:auto;min-height:44px;font-size:16px;padding:8px 20px}
.c12-btn.sm{width:fit-content;flex:0 0 auto;height:34px;font-size:14px;padding:0 16px;min-width:44px}
.c12-btn.sm svg{width:15px;height:15px}
.c12-btn.nofull{width:fit-content;flex:0 0 auto}
.c12-chip{display:inline-flex;height:34px;flex:0 0 auto;align-items:center;gap:5px;border:0;border-radius:999px;padding:0 14px;background:var(--c12-fill);color:var(--c12-ink);font:inherit;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap;position:relative}
.c12-chip.on{background:var(--c12-ink);color:var(--c12-bg)}
.c12-chips{display:flex;gap:8px;padding:0 16px;overflow:hidden}
.c12-seg{display:flex;height:34px;border-radius:999px;background:var(--c12-fill);padding:3px}
.c12-seg-i{display:flex;flex:1 1 0;align-items:center;justify-content:center;border:0;border-radius:999px;background:transparent;color:var(--c12-l2);font:inherit;font-size:13px;font-weight:600;cursor:pointer;min-height:28px;position:relative}
.c12-seg-i::after{content:"";position:absolute;inset:-3px 0}
.c12-seg-i.on{background:var(--c12-card);color:var(--c12-ink);box-shadow:0 1px 2px rgba(0,0,0,0.12)}
.c12-foot{display:flex;flex-direction:column;gap:10px;margin-top:auto;padding:24px 20px calc(34px + env(safe-area-inset-bottom,0px))}
.c12-page.c12-tab .c12-foot{padding-bottom:calc(112px + env(safe-area-inset-bottom,0px))}
.c12-toggle{position:relative;display:inline-flex;flex:0 0 auto;width:51px;height:31px;border:0;border-radius:999px;padding:0;background:var(--c12-fill2);cursor:pointer}
.c12-toggle.on{background:var(--c12-green)}
.c12-toggle::after{content:"";position:absolute;inset:-7px -4px}
.c12-toggle-k{position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:999px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,0.25)}
.c12-toggle.on .c12-toggle-k{transform:translateX(20px)}
.c12-progress{display:flex;width:100%;overflow:hidden;border-radius:999px;background:var(--c12-fill)}
.c12-progress > i{display:block;height:100%;border-radius:999px;background:var(--c12-acc)}
.c12-progress > i.red{background:var(--c12-red)}
.c12-field-label{margin-bottom:6px;padding:0 4px;font-size:13px;font-weight:600;color:var(--c12-l2)}
.c12-field{display:flex;height:54px;align-items:center;gap:12px;border-radius:16px;background:var(--c12-fill);padding:0 16px;font-size:17px;color:var(--c12-ink)}
.c12-field.focus{background:var(--c12-card);box-shadow:0 0 0 2px var(--c12-acc)}
.c12-field svg{width:20px;height:20px;flex:0 0 auto;color:var(--c12-l2)}
.c12-field-v{min-width:0;flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.c12-caret{display:inline-block;margin-left:1px;height:20px;width:2px;transform:translateY(4px);background:var(--c12-acc)}
.c12-search{display:flex;height:40px;align-items:center;gap:8px;margin:0 16px;border-radius:14px;background:var(--c12-fill);padding:0 12px;color:var(--c12-l2);font-size:16px}
.c12-search.rounded{border-radius:999px;padding:0 16px}
.c12-search svg{width:18px;height:18px;flex:0 0 auto}
.c12-search input{flex:1;min-width:0;border:0;background:transparent;font:inherit;font-size:16px;color:var(--c12-ink);outline:0}
.c12-card{margin:4px 16px 0;border-radius:22px;background:var(--c12-card);padding:16px;box-shadow:0 0 0 1px var(--c12-sep)}
.c12-fillcard{border-radius:18px;background:var(--c12-fill);padding:14px}
.c12-av{display:inline-flex;flex:0 0 auto;align-items:center;justify-content:center;border-radius:999px;color:#fff;font-weight:700;letter-spacing:0}
.c12-goldring{border-radius:999px;padding:3px;background:var(--c12-gold);display:inline-flex}
.c12-avatar-office{display:inline-flex;align-items:center;justify-content:center;border-radius:999px;background:linear-gradient(135deg,#0b6b4a,#02402c);color:#fff}
.c12-sheet-wrap{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center}
.c12-scrim{position:absolute;inset:0;background:rgba(0,0,0,0.4);border:0;padding:0;cursor:pointer}
.c12-sheet{position:relative;width:100%;max-width:520px;background:var(--c12-bg);color:var(--c12-ink);border-radius:40px 40px 0 0;padding:8px 0 calc(24px + env(safe-area-inset-bottom,0px));max-height:92dvh;overflow:auto}
.c12-sheet-grab{width:38px;height:5px;border-radius:999px;background:var(--c12-l3);margin:0 auto 6px}
.c12-sheet-h{position:relative;display:flex;min-height:50px;align-items:center;justify-content:center;padding:0 48px;text-align:center}
.c12-sheet-t{font-size:17px;font-weight:600}
.c12-sheet-x{position:absolute;right:16px;top:8px;display:flex;height:34px;width:34px;align-items:center;justify-content:center;border:0;border-radius:999px;background:var(--c12-fill);color:var(--c12-ink);cursor:pointer}
.c12-sheet-body{padding:0 16px}
.c12-ghost{display:flex;flex-direction:column;gap:18px;padding:70px 20px 0}
.c12-ghost-row{display:flex;align-items:center;gap:14px}
.c12-ghost-av{width:48px;height:48px;border-radius:999px;background:var(--c12-fill)}
.c12-ghost-lines{flex:1;display:flex;flex-direction:column;gap:8px}
.c12-ghost-line{height:12px;border-radius:999px;background:var(--c12-fill)}
.c12-empty{text-align:center;padding:0 32px}
.c12-empty-ico{display:inline-flex;color:var(--c12-l3)}
.c12-rows-plain{display:flex;flex-direction:column}
.c12-hero{display:flex;margin:4px 16px 0;flex-direction:column;border-radius:24px;background:var(--brand-glow);padding:16px;color:#fff}
.c12-tab-space{padding-bottom:96px}
.c12-photo{position:relative;overflow:hidden;background:#d8d2c8}
.c12-photo::after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 56% 38%,rgba(255,255,255,0.5) 0 12%,transparent 13%),linear-gradient(150deg,rgba(255,255,255,0.28),transparent 55%)}
.c12-photo.p1{background:radial-gradient(circle at 50% 40%,#e9cfa8 0 16%,transparent 17%),linear-gradient(160deg,#93b05c 0%,#4f7034 55%,#2b3f1d 100%)}
.c12-photo.p2{background:radial-gradient(circle at 58% 36%,#f0e6d6 0 15%,transparent 16%),linear-gradient(160deg,#b4d0e0 0%,#6d93ab 50%,#3c586c 100%)}
.c12-photo.p3{background:radial-gradient(circle at 48% 38%,#e7a9bd 0 16%,transparent 17%),linear-gradient(160deg,#d9a0b4 0%,#a8607a 55%,#5b2f45 100%)}
@media (prefers-reduced-motion: reduce){
.c12-pane{animation:none !important}
}
`;
