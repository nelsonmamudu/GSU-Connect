import {useCallback, useEffect, useRef, useState} from 'react';
import {isNativeShell} from '../lib/platform';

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
function Challenge({
  onToken,
  onInteractiveChange,
}: {
  onToken:(value:string)=>void;
  onInteractiveChange:(value:boolean)=>void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [attempt,retry] = useState(0);
  const [status,setStatus] = useState<'loading'|'ready'|'error'>('loading');
  const [interactive,setInteractive] = useState(false);
  const reveal = useCallback((value:boolean) => {
    setInteractive(value);
    onInteractiveChange(value);
  }, [onInteractiveChange]);
  useEffect(() => {
    let active = true, id: string | undefined;
    const fail = () => { if(active){onToken('');setStatus('error');reveal(true);} };
    setStatus('loading');
    reveal(false);
    loadApi().then(api=>{
      if (!active || !host.current) return;
      // The widget has a 300px minimum; flexible keeps it from spilling in tight cards.
      const size = host.current.clientWidth >= 300 ? 'flexible' : 'compact';
      id = api.render(host.current, {sitekey:siteKey, size,
        appearance:'interaction-only',
        theme:document.documentElement.classList.contains('dark')?'dark':'light',
        language:'en',
        callback:(token:string)=>{if(active){onToken(token);setStatus('ready');}},
        'before-interactive-callback':()=>{if(active)reveal(true);},
        'after-interactive-callback':()=>{if(active)reveal(false);},
        'expired-callback':()=>{if(active) onToken('');},
        'error-callback':fail, 'timeout-callback':fail,
      });
      setStatus(s=>s==='error'?s:'ready');
    }).catch(fail);
    return ()=>{active=false; onToken(''); onInteractiveChange(false); if(id!==undefined)window.turnstile?.remove(id);};
  },[onToken,onInteractiveChange,reveal,attempt]);

  const visible = interactive || status === 'error';
  return <div
    data-turnstile-slot
    data-interactive={visible ? 'true' : 'false'}
    className={`turnstile-host w-full min-w-0 max-w-full overflow-hidden rounded-[14px] border border-dashed transition-[max-height,opacity,padding] duration-200 ${
      visible
        ? 'max-h-[68px] min-h-[68px] border-line bg-surface px-3 py-2 opacity-100'
        : 'pointer-events-none max-h-0 min-h-0 border-transparent px-3 py-0 opacity-0'
    }`}
  >
    <div ref={host} className="w-full min-w-0 max-w-full" />
    {status==='error' && <p role="status" className="text-[12px] leading-snug text-ink-muted">
      Couldn’t finish the quick security check. Check your connection, then{' '}
      <button type="button" className="hit-44 inline-flex items-center px-1 font-semibold text-brand underline cursor-pointer" onClick={()=>retry(n=>n+1)}>try again</button>.
    </p>}
  </div>;
}

export const challengeNeeded = 'The security check didn’t finish. Please try again.';
/** How long a submit will wait for the silent check before giving up. */
const tokenWaitMs = 12000;

const serverVerifiedScopes = new Set([
  'forgot',
  'recovery',
  'recovery-change',
  'recovery-resend',
]);

export function useTurnstile(scope: string) {
  // A challenge must never be a client-only gate. Production Supabase Auth has
  // its built-in CAPTCHA disabled so the installed Android app can sign in;
  // requiring a browser token before direct sign-in/sign-up therefore blocked
  // legitimate browsers without adding server-side protection. Run Turnstile
  // only for flows whose Edge Function verifies the token. Native requests use
  // the separately authenticated app-shell exemption in those functions.
  const active =
    Boolean(siteKey) &&
    !isNativeShell() &&
    serverVerifiedScopes.has(scope);
  const token = useRef('');
  const [attempt,reset] = useState(0);
  const [ready,setReady] = useState(false);
  const [interactive,setInteractive] = useState(false);
  const waiters = useRef<Array<() => void>>([]);
  const onToken = useCallback((value:string)=>{
    token.current = value;
    if (!value) return;
    setReady(true);
    const pending = waiters.current;
    waiters.current = [];
    pending.forEach((resolve)=>resolve());
  },[]);
  return {
    widget:active ? <Challenge key={`${scope}-${attempt}`} onToken={onToken} onInteractiveChange={setInteractive}/> : null,
    /** True when this screen runs a Turnstile widget (web, key configured). */
    required: active,
    /** True only while Cloudflare asks the person to interact with the check. */
    interactive,
    /** True once the widget has issued a token that has not been used yet. */
    ready,
    /**
     * Resolves with a fresh token. Pressing the button in the first moment after
     * the form mounts used to fail the submit because the silent check had not
     * returned yet; now the submit waits for it (invisible mode issues the token
     * without any interaction) and only gives up after `tokenWaitMs`.
     */
    async consume(): Promise<string | undefined> {
      if (!active) return undefined;
      if (!token.current) {
        await new Promise<void>((resolve) => {
          let settled = false;
          const done = () => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timer);
            waiters.current = waiters.current.filter((w) => w !== done);
            resolve();
          };
          const timer = window.setTimeout(done, tokenWaitMs);
          waiters.current.push(done);
        });
      }
      if (!token.current) throw new Error(challengeNeeded);
      const value = token.current;
      token.current=''; reset(n=>n+1); // A submitted token is single-use, even on failure.
      return value;
    },
    /** Render a brand-new widget. Called after every outcome, so the next
     *  attempt never reuses a consumed token. */
    reset(): void {
      token.current = '';
      setReady(false);
      reset(n=>n+1);
    },
  };
}
