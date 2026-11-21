import {useCallback, useEffect, useRef, useState} from 'react';
import {CheckCircle2, ShieldCheck} from 'lucide-react';

const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim();
const scriptUrl = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
interface WidgetApi {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  remove(id: string): void;
}
declare global { interface Window { turnstile?: WidgetApi } }
let loading: Promise<WidgetApi> | undefined;
function loadApi(): Promise<WidgetApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!loading) loading = new Promise<WidgetApi>((resolve,reject) => {
    const script = document.createElement('script');
    const failed = () => { clearTimeout(timer); script.remove(); loading = undefined; reject(new Error('Widget unavailable')); };
    const timer = window.setTimeout(failed, 45000);
    script.async = true;
    script.src = scriptUrl;
    script.onload = () => { clearTimeout(timer); if(window.turnstile) resolve(window.turnstile); else failed(); };
    script.onerror = failed;
    document.head.appendChild(script);
  });
  return loading;
}

function Challenge({onToken}: {onToken:(value:string)=>void}) {
  const host = useRef<HTMLDivElement>(null);
  const [attempt,retry] = useState(0);
  const [status,setStatus] = useState<'loading'|'ready'|'slow'|'error'>('loading');
  const [verified,setVerified] = useState(false);

  // Cloudflare's widget keeps a fixed width and spills out of a narrow phone
  // card, so measure it and scale it down to whatever room the card has.
  const fit = () => {
    const el = host.current;
    if (!el) return;
    const box = el.querySelector('iframe');
    if (!box) return;
    const width = box.offsetWidth || 300;
    const height = box.offsetHeight || 0;
    const scale = el.clientWidth > 0 ? Math.min(1, el.clientWidth / width) : 1;
    box.style.transformOrigin = 'top left';
    box.style.transform = scale < 1 ? `scale(${scale})` : 'none';
    el.style.height = height ? `${Math.round(height * scale)}px` : '0px';
  };

  useEffect(() => {
    let active = true, id: string | undefined;
    const timers: number[] = [];
    const schedule = () => { [0, 250, 900, 2500, 5000].forEach(delay => timers.push(window.setTimeout(fit, delay))); };
    const slow = window.setTimeout(()=>{if(active) setStatus(s=>s==='loading'?'slow':s);},12000);
    const fail = () => { if(active){onToken('');setVerified(false);setStatus('error');} };
    setStatus('loading');
    setVerified(false);
    loadApi().then(api=>{
      if (!active || !host.current) return;
      id = api.render(host.current, {sitekey:siteKey, size:'flexible', appearance:'interaction-only',
        theme:document.documentElement.classList.contains('dark')?'dark':'auto',
        callback:(token:string)=>{if(active){onToken(token);setVerified(true);setStatus('ready');}fit();},
        'expired-callback':()=>{if(active){onToken('');setVerified(false);}fit();}, 'error-callback':()=>{fail();fit();}, 'timeout-callback':fail,
      });
      setStatus(s=>s==='error'?s:'ready');
      schedule();
    }).catch(fail);
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', fit);
    return ()=>{active=false; timers.forEach(clearTimeout); clearTimeout(slow); window.removeEventListener('resize', fit); window.removeEventListener('orientationchange', fit); onToken(''); if(id!==undefined)window.turnstile?.remove(id);};
  },[onToken,attempt]);

  const message = verified
    ? 'Verified. You can continue.'
    : status==='error'
      ? null
      : status==='slow'
        ? 'Still loading. You can keep filling in the form.'
        : 'Finish the check to continue.';

  return <div className="rounded-2xl border border-line/80 dark:border-line bg-sunken/60 dark:bg-sunken/60 px-3.5 py-3">
    <div className="flex items-center gap-3">
      <span aria-hidden="true" className={`w-9 h-9 shrink-0 rounded-xl flex items-center justify-center ${verified?'bg-brand text-on-brand':'bg-brand-subtle dark:bg-brand-subtle/60 text-brand'}`}>
        {verified ? <CheckCircle2 className="w-4.5 h-4.5" /> : <ShieldCheck className="w-4.5 h-4.5" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-ink">Security check</p>
        <p role="status" className="text-[11px] leading-snug text-ink-muted">
          {status==='error'
            ? <>Couldn’t load the check. Check your connection, then <button type="button" className="font-semibold text-brand underline cursor-pointer" onClick={()=>retry(n=>n+1)}>try again</button>.</>
            : message}
        </p>
      </div>
    </div>
    {/* Stays mounted but collapses when Cloudflare decides no tap is needed. */}
    <div ref={host} className="mt-2 w-full overflow-hidden" />
  </div>;
}

export const challengeNeeded = 'Please complete the security check, then try again.';
export function useTurnstile(scope: string) {
  const token = useRef('');
  const [attempt,reset] = useState(0);
  const onToken = useCallback((value:string)=>{token.current=value;},[]);
  return {
    widget:siteKey ? <Challenge key={`${scope}-${attempt}`} onToken={onToken}/> : null,
    consume() {
      if (!siteKey) return undefined;
      if (!token.current) throw new Error(challengeNeeded);
      const value = token.current;
      token.current=''; reset(n=>n+1); // A submitted token is single-use, even on failure.
      return value;
    },
  };
}
