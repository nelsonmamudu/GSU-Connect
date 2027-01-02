/**
 * Chapter 08 · «Moments, Notices & Clips» — styles injected by the lazy
 * chapter chunk so first-load CSS stays untouched. Always-dark screens carry
 * their own .m08-dark scope; theme-aware screens read the app's tokens.
 */
import { shouldReduceMotion } from './motionPref';
import { DUR, EASE } from './signupMotion';

export const M08_TIMING = { push: DUR.smooth, quick: DUR.quick } as const;

export function m08Route(el: HTMLElement | null, kind: 'push' | 'pop' = 'push'): number {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !el?.animate) return 0;
  if (shouldReduceMotion()) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: EASE.standard, fill: 'none' });
    return 160;
  }
  const from = kind === 'pop' ? '-30%' : '100%';
  el.animate([{ transform: `translateX(${from})` }, { transform: 'translateX(0%)' }], {
    duration: M08_TIMING.push,
    easing: EASE.ios,
    fill: 'none',
  });
  return M08_TIMING.push;
}

export const M08_CSS = `
.m08-root{--m-bg:var(--bg);--m-card:var(--surface);--m-fill:var(--fill);--m-fill2:var(--fill-2);
--m-ink:var(--ink);--m-l2:var(--ink-2);--m-l3:var(--ink-3);--m-sep:var(--line);
--m-acc:var(--brand-fill);--m-acc-soft:var(--accent-soft);--m-on-acc:var(--on-brand);
--m-red:var(--coral);--m-blue:var(--sky);--m-orange:#ff9500;--m-gold:var(--gold);
--m-indigo:#5856d6;--m-pink:#ff2d55;--m-purple:#af52de;
position:relative;width:100%;min-height:100dvh;background:var(--m-bg);color:var(--m-ink);
font-family:var(--font-sans);letter-spacing:-0.012em;-webkit-font-smoothing:antialiased;overflow-x:hidden}
html.dark .m08-root{--m-red:#ff453a;--m-orange:#ff9f0a;--m-blue:#0a84ff}
.m08-dark{--m-bg:#000;--m-card:#1c1c1e;--m-fill:rgba(120,120,128,.24);--m-fill2:rgba(120,120,128,.36);
--m-ink:#f5f8f6;--m-l2:rgba(235,235,245,.6);--m-l3:rgba(235,235,245,.3);--m-sep:rgba(255,255,255,.13);
--m-acc:#2bd68c;--m-acc-soft:#072217;--m-on-acc:#000;--m-red:#ff453a;--m-orange:#ff9f0a;--m-blue:#0a84ff}
.m08-root *{box-sizing:border-box}
.m08-root :where(button),.m08-root input{font-family:inherit}
.m08-root :where(button),.m08-root :where(input){-webkit-appearance:none;appearance:none}
.m08-root :where(button){cursor:pointer;border:0;background:none;color:inherit;padding:0;box-shadow:none}
.m08-pane{display:flex;flex-direction:column;flex:1 1 auto;min-height:100dvh}
.m08-page{position:relative;display:flex;flex-direction:column;width:100%;max-width:720px;margin:0 auto;min-height:100dvh;background:var(--m-bg);color:var(--m-ink);overflow:hidden;flex:1 1 auto}
.m08-page.m08-full{padding-top:0}
.m08-page.m08-tab{padding-bottom:104px}
.m08-photo{background-size:cover;background-position:center;background-repeat:no-repeat;position:relative}
.m08-abs{position:absolute}
.m08-scroll{overflow-y:auto;-webkit-overflow-scrolling:touch}
.m08-noscroll::-webkit-scrollbar{display:none}
.m08-nav{position:relative;display:flex;height:48px;flex:0 0 48px;align-items:center;justify-content:space-between;padding:0 16px;z-index:5}
.m08-nav.bordered{border-bottom:1px solid var(--m-sep)}
.m08-nav-l{display:flex;min-width:70px;align-items:center;justify-content:flex-start;position:relative;z-index:2;gap:8px}
.m08-nav-r{display:flex;min-width:70px;align-items:center;justify-content:flex-end;position:relative;z-index:2;gap:12px}
.m08-nav-c{position:absolute;left:74px;right:74px;display:flex;flex-direction:column;align-items:center;text-align:center;pointer-events:none}
.m08-nav-t{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:17px;font-weight:600;line-height:1.15}
.m08-nav-s{font-size:12px;line-height:1.2;color:var(--m-l2)}
.m08-back{display:inline-flex;align-items:center;margin-left:-8px;font-size:17px;color:var(--m-acc)}
.m08-textbtn{font-size:17px;color:var(--m-acc)}
.m08-cap{font-size:13px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--m-l2);padding:12px 20px 4px}
.m08-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:999px;font-weight:600;flex:0 0 auto;white-space:nowrap}
.m08-btn.lg{height:52px;padding:0 24px;font-size:17px;width:100%}
.m08-btn.md{height:44px;padding:0 20px;font-size:16px}
.m08-btn.sm{height:32px;padding:0 16px;font-size:14px}
.m08-btn.fill{background:var(--m-acc);color:var(--m-on-acc)}
.m08-btn.tint{background:var(--m-acc-soft);color:var(--m-acc)}
.m08-naira{font-family:var(--font-sans)}
.m08-btn.gray{background:var(--m-fill);color:var(--m-ink)}
.m08-btn.white{background:#fff;color:#000}
.m08-btn.plain{background:none;color:var(--m-acc)}
.m08-btn.notfull{width:auto}
.m08-toggle{position:relative;height:31px;width:51px;flex:0 0 51px;border-radius:999px;background:var(--m-fill2);transition:background .18s}
.m08-toggle.on{background:var(--m-acc)}
.m08-toggle i{position:absolute;top:2px;left:2px;height:27px;width:27px;border-radius:999px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:left .18s}
.m08-toggle.on i{left:22px}
.m08-row-wrap{margin:0 16px;border-radius:16px;overflow:hidden;background:var(--m-card)}
.m08-row{display:flex;height:52px;width:100%;align-items:center;gap:12px;padding:0 16px;font-size:17px;text-align:left}
.m08-row + .m08-row{border-top:1px solid var(--m-sep)}
.m08-row-ic{display:inline-flex;height:28px;width:28px;flex:0 0 28px;align-items:center;justify-content:center;border-radius:8px;color:#fff}
.m08-row-t{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.m08-row-t.bold{font-weight:600}
.m08-row-sub{font-size:13px;color:var(--m-l2)}
.m08-foot{position:absolute;left:20px;right:20px;bottom:24px;z-index:10;display:flex;flex-direction:column;gap:10px}
.m08-foot.m08-foot-tab{bottom:104px}
.m08-sheet-wrap{position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;justify-content:flex-end}
.m08-dim{position:absolute;inset:0;background:rgba(0,0,0,.4);border:0;width:100%;cursor:default}
.m08-sheet{position:relative;display:flex;flex-direction:column;margin:0 8px 8px;border-radius:40px;background:var(--m-bg);color:var(--m-ink);overflow:hidden;max-height:calc(100dvh - 24px);box-shadow:0 20px 50px rgba(0,0,0,.35);width:auto}
.m08-grab{height:5px;width:38px;border-radius:999px;background:var(--m-l3);margin:8px auto 0;flex:0 0 auto}
.m08-sheet-head{position:relative;display:flex;height:50px;flex:0 0 50px;align-items:center;justify-content:center;font-size:17px;font-weight:600}
.m08-sheet-x{position:absolute;right:14px;top:9px;display:inline-flex;height:32px;width:32px;align-items:center;justify-content:center;border-radius:999px;background:var(--m-fill);color:var(--m-l2)}
.m08-sheet-body{min-height:0;flex:1 1 auto;overflow:hidden}
.m08-action-wrap{position:fixed;inset:0;z-index:72}
.m08-action{position:absolute;left:10px;right:10px;bottom:24px;display:flex;flex-direction:column;gap:8px}
.m08-action-group{border-radius:28px;overflow:hidden;background:rgba(28,28,30,.94);color:#fff}
.m08-action-row{display:flex;height:56px;width:100%;align-items:center;justify-content:space-between;padding:0 20px;font-size:19px;text-align:left}
.m08-action-row + .m08-action-row{border-top:1px solid rgba(255,255,255,.13)}
.m08-action-cancel{display:flex;height:56px;width:100%;align-items:center;justify-content:center;border-radius:28px;background:rgba(28,28,30,.94);font-size:19px;font-weight:600;color:#2bd68c}
.m08-kb{position:absolute;left:0;right:0;bottom:0;z-index:20;background:#17171a;padding:6px 4px 12px;user-select:none}
.m08-kb-sug{display:flex;height:38px;align-items:center;margin-bottom:6px;padding:0 8px;font-size:16px;color:#fff}
.m08-kb-sug span{flex:1 1 0;text-align:center;border-left:1px solid rgba(255,255,255,.14)}
.m08-kb-sug span:first-child{border-left:0}
.m08-kb-row{display:flex;justify-content:center;gap:6px;padding:0 3px;margin-top:9px}
.m08-kb-row:first-of-type{margin-top:0}
.m08-kb-row.mid{padding:0 19px}
.m08-kb-key{display:flex;height:42px;flex:1 1 0;max-width:34px;align-items:center;justify-content:center;border-radius:8px;background:#3a3a3c;color:#fff;font-size:22px;box-shadow:0 1px 0 rgba(0,0,0,.3)}
.m08-kb-key.fn{flex:0 0 42px;max-width:42px;background:#2c2c2e}
.m08-kb-row.bot{display:flex;gap:6px;padding:0 3px;margin-top:9px}
.m08-kb-key.num{flex:0 0 46px;max-width:46px;font-size:16px;background:#2c2c2e}
.m08-kb-key.space{flex:1 1 auto;max-width:none;font-size:16px}
.m08-kb-key.ret{flex:0 0 82px;max-width:82px;background:#2bd68c;color:#000;font-size:16px}
.m08-kb-foot{display:flex;justify-content:space-between;padding:10px 18px 0;color:rgba(255,255,255,.6)}
.m08-home-ind{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);width:110px;height:5px;border-radius:999px;background:rgba(255,255,255,.8);z-index:55;pointer-events:none}
.m08-grad-b{background:linear-gradient(to top,rgba(0,0,0,.7),rgba(0,0,0,0))}
.m08-grad-t{background:linear-gradient(to bottom,rgba(0,0,0,.55),rgba(0,0,0,0))}
.m08-grad-both{background:linear-gradient(to bottom,rgba(0,0,0,.5),rgba(0,0,0,0) 45%,rgba(0,0,0,.55))}
.m08-progress{display:flex;gap:4px;position:absolute;left:12px;right:12px;top:14px;z-index:4}
.m08-progress i{height:3px;flex:1 1 0;border-radius:999px;background:rgba(255,255,255,.35);overflow:hidden}
.m08-progress b{display:block;height:100%;border-radius:999px;background:#fff}
.m08-progress.gold b{background:var(--m-gold)}
.m08-pane-anim{animation:m08in .26s cubic-bezier(.22,.8,.28,1)}
@keyframes m08in{from{opacity:.4;transform:translateY(8px)}to{opacity:1;transform:none}}
.m08-empty-ic{display:flex;height:70px;width:70px;align-items:center;justify-content:center;border-radius:999px;background:rgba(255,255,255,.1)}
.m08-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:2px}
.m08-grid3 > *{aspect-ratio:3/4}
.m08-grid3.tight{gap:2px}
.m08-chip{display:inline-flex;height:54px;align-items:center;justify-content:center;border-radius:16px;background:var(--m-fill);font-size:17px;font-weight:700}
.m08-chip.on{background:var(--m-acc);color:var(--m-on-acc)}
.m08-input{display:flex;align-items:center;gap:8px;border-radius:999px;background:var(--m-fill);padding:0 16px;height:44px;font-size:16px}
.m08-input input{flex:1;min-width:0;border:0;background:transparent;color:var(--m-ink);font-size:16px;outline:none}
.m08-comment-sheet{position:absolute;left:0;right:0;top:220px;bottom:300px;border-radius:40px 40px 0 0;background:var(--m-bg);overflow:hidden;display:flex;flex-direction:column}
.m08-comment-sheet input::placeholder{color:rgba(255,255,255,.85);opacity:1}
@media (max-height:700px){.m08-comment-sheet{top:110px;bottom:220px}}
@media (max-width:340px){
.m08-nav{padding:0 12px}
.m08-nav-l{min-width:56px}
.m08-nav-r{min-width:56px}
.m08-nav-c{left:62px;right:62px}
.m08-nav-t{font-size:16px}
.m08-btn.lg{height:48px;font-size:16px;padding:0 18px}
.m08-kb-key{height:40px;font-size:20px}
.m08-foot{left:16px;right:16px;bottom:16px}
.m08-sheet{margin:0 4px 4px;border-radius:32px}
.m08-action{left:6px;right:6px;bottom:10px}
}
`;
