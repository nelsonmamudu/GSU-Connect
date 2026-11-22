import {useCallback, useEffect, useRef, useState} from 'react';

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

/**
 * Turnstile, worn quietly. `interaction-only` keeps the widget out of the form
 * until Cloudflare actually needs a person to act, so the screen shows no grey
 * "Verifying…" box and no badge competing with the primary button. If the
 * script cannot load, or the check errors, the only thing that appears is one
 * line of plain text with a retry — never a widget frame.
 */
function Challenge({onToken}: {onToken:(value:string)=>void}) {
  const host = useRef<HTMLDivElement>(null);
  const [attempt,retry] = useState(0);
  const [status,setStatus] = useState<'loading'|'ready'|'error'>('loading');
  useEffect(() => {
    let active = true, id: string | undefined;
    const fail = () => { if(active){onToken('');setStatus('error');} };
    setStatus('loading');
    loadApi().then(api=>{
      if (!active || !host.current) return;
      // The widget has a 300px minimum; flexible keeps it from spilling in tight cards.
      const size = host.current.clientWidth >= 300 ? 'flexible' : 'compact';
      id = api.render(host.current, {sitekey:siteKey, size,
        appearance:'interaction-only',
        theme:document.documentElement.classList.contains('dark')?'dark':'light',
        language:'en',
        callback:(token:string)=>{if(active){onToken(token);setStatus('ready');}},
        'expired-callback':()=>{if(active) onToken('');},
        'error-callback':fail, 'timeout-callback':fail,
      });
      setStatus(s=>s==='error'?s:'ready');
    }).catch(fail);
    return ()=>{active=false; onToken(''); if(id!==undefined)window.turnstile?.remove(id);};
  },[onToken,attempt]);

  return <div className="turnstile-host w-full">
    <div ref={host} className="w-full" />
    {status==='error' && <p role="status" className="mt-1 text-[12px] leading-snug text-ink-muted">
      Couldn’t finish the quick security check. Check your connection, then{' '}
      <button type="button" className="font-semibold text-brand underline cursor-pointer" onClick={()=>retry(n=>n+1)}>try again</button>.
    </p>}
  </div>;
}

export const challengeNeeded = 'The security check didn’t finish. Please try again.';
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
