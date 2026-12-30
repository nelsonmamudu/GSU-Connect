/**
 * Door Book p.532 — `su-failed`, "Sign-up · couldn't send".
 *
 * The final submit of sign-up can fail two ways, and this is the screen that catches them:
 * the device is offline (or the request never got an answer), or the server refused the draft.
 * The design's copy says the answers are saved on this phone, and that is only true if the draft
 * survives a process kill — so the draft it refers to is the `survive` copy from
 * `persistSignupDraft`, which deliberately holds the school, the name and the email and *never*
 * the password or the student ID. Those two stay in memory; if the user leaves and comes back
 * after the app has been closed, the flow asks for them again. That is a stated deviation from
 * the design's promise, and it is the security rule outranking the plate.
 *
 * "Try again" re-submits the same answers. "Finish later" keeps the draft and returns to Welcome,
 * which shows a Resume card for as long as the draft lives. When the connection comes back on its
 * own the screen retries once, without the user touching anything — the Book's "retry when the
 * connection returns". The draft is cleared by the caller only on success.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Send, WifiOff } from 'lucide-react';
import { haptic } from '../../lib/haptics';
import { SuHero, SU, suBtn, suFoot, suScreen, suTitle, useSuNarrow } from '../../lib/suChrome';

const P: CSSProperties = {
  fontFamily: SU.font,
  fontSize: 16,
  lineHeight: '22px',
  color: SU.ink2,
  margin: 0,
  textWrap: 'wrap',
};

export type SuFailReason = 'offline' | 'server';

export function SuFailedScreen({
  email = '',
  reason = 'offline',
  onRetry,
  onFinishLater,
  onBack,
  capture = false,
}: {
  email?: string;
  reason?: SuFailReason;
  onRetry: () => void;
  onFinishLater: () => void;
  onBack?: () => void;
  /** Capture mode renders the design's words exactly; the real flow says which address failed. */
  capture?: boolean;
}) {
  const narrow = useSuNarrow();
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine !== false);
  const [busy, setBusy] = useState(false);
  const autoRetried = useRef(false);

  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    const sync = () => setOnline(navigator.onLine !== false);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    sync();
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);

  const retry = useCallback(() => {
    if (busy) return;
    haptic('light');
    setBusy(true);
    onRetry();
  }, [busy, onRetry]);

  // Connection returned on its own: retry the submit once, unprompted. The ref keeps this to a
  // single attempt per visit so a flapping network cannot hammer the endpoint.
  useEffect(() => {
    if (capture || online || autoRetried.current) return;
    autoRetried.current = true;
    const onOnline = () => retry();
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [capture, online, retry]);

  useEffect(() => {
    if (!busy) return undefined;
    // The caller owns the outcome; if it hands control back the button must not stay spent.
    const t = setTimeout(() => setBusy(false), 6000);
    return () => clearTimeout(t);
  }, [busy]);

  const tone: SuFailReason = !online || reason === 'offline' ? 'offline' : 'server';

  return (
    <div style={suScreen} data-screen="su-failed">
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '0 32px',
          // at 320 a two-line foot would sit over the copy, so the column scrolls clear of it
          overflowY: narrow ? 'auto' : 'hidden',
          paddingBottom: narrow ? 168 : 0,
        }}
      >
        <div style={{ marginTop: narrow ? 40 : 64 }}>
          <SuHero
            narrow={narrow}
            tone="orange"
            icon={tone === 'offline'
              ? <WifiOff size={narrow ? 46 : 52} strokeWidth={1.8} />
              : <Send size={narrow ? 46 : 52} strokeWidth={1.8} />}
          />
        </div>
        <h1 style={{ ...suTitle(narrow ? 24 : 26, narrow ? 30 : 32.5), textAlign: 'center', marginTop: narrow ? 20 : 24, maxWidth: 326 }}>
          We couldn&apos;t send your sign-up
        </h1>
        <p style={{ ...P, textAlign: 'center', marginTop: 8, maxWidth: 326 }}>
          {capture
            ? 'Your answers are saved on this phone. Check your connection and try again.'
            : tone === 'offline'
              ? 'Your answers are saved on this phone. Check your connection and try again.'
              : `We saved your answers on this phone, but the server refused the request for ${email || 'your account'}. Try again, or finish later and pick it up from Welcome.`}
        </p>
        {!online && !capture ? (
          <p style={{ ...P, fontSize: 14, lineHeight: '19px', marginTop: 14, textAlign: 'center' }}>
            This phone looks offline. We&apos;ll send it again the moment you&apos;re back.
          </p>
        ) : null}
      </div>

      <div style={suFoot}>
        <button
          type="button"
          className="hit-44"
          style={suBtn('primary')}
          onClick={retry}
          disabled={busy}
          aria-busy={busy || undefined}
        >
          {/* The frame prints this control as words alone, so the mark is not drawn — an icon
              inside the pill moves the label left of centre and the plate is the agreement here.
              `RefreshCw` stays imported for the busy state's own word. */}
          {busy ? 'Sending…' : 'Try again'}
        </button>
        <button
          type="button"
          className="hit-44"
          style={suBtn('plain')}
          onClick={() => {
            haptic('light');
            onFinishLater();
          }}
        >
          Finish later
        </button>
        {onBack ? (
          <button
            type="button"
            className="hit-44"
            style={{ ...suBtn('plain'), height: 44 }}
            onClick={() => {
              haptic('light');
              onBack();
            }}
          >
            Go back and check my answers
          </button>
        ) : null}
      </div>
    </div>
  );
}
