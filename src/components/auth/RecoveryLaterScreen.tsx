/**
 * Door Book p.536 — `recovery-later`, "Recovery email · add later".
 *
 * Settings → Account → Recovery email. The plate is the address step with the keyboard up: 32 px
 * page head, one email field, the "we never use this for marketing" helper, and a "Send code" CTA
 * that rides above the keyboard (`!bottom-[330px]` in the frame). Everything the Book asks for on
 * the way through lives in this same component as later steps:
 *
 *  · code step    — six 58 px boxes, auto-advance, paste, backspace, a 15-minute expiry countdown
 *  · expired      — the code aged out: the boxes are spent, "Send again" is the CTA
 *  · confirmed    — green check row, "Recovery email set" toast, status flips from Unconfirmed
 *
 * The plate only ever shows the first step, so the other three are documented additions rather
 * than design matches — the residual report says which pixels belong to which state.
 *
 * There is deliberately no password field, although one was here earlier. The frame's page has
 * exactly one input — `Email` — and its lead says what the code is for: "If you ever lose your
 * password, this is how we know it's you." A password box would answer a question the design never
 * asks, and it could not be honoured anyway: nothing in `supabase/migrations` verifies a current
 * password server-side, so the field was collecting a secret the edge function could not check.
 * The shipped proof of "it's me" is the one the link flow already uses — a session, and a fresh
 * `amr` claim when an inbox is being REPLACED — and the function answers `reauth_required`, which
 * `RequireAuthModal` already handles. So: one field, as drawn.
 *
 * Staging: `send`/`verify` come from the caller. `SettingsView` passes the real `recovery-email`
 * function calls when `import.meta.env.VITE_RECOVERY_CODE === 'edge'`, otherwise the local staging
 * pair in `src/lib/recoveryCode.ts` (deterministic code, no mail sent).
 *
 * `mode='capture'` is only about I/O and clocks: it steps the door without calling anything, and it
 * stops the expiry countdown from advancing mid-capture, which is what makes the plate byte-stable.
 * It paints nothing the live app does not paint. The keyboard-up state the plate shows comes from
 * `focused`, below, and the capture harness sets it by clicking the field.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Check, ChevronLeft, Clock, Mail } from 'lucide-react';
import { haptic } from '../../lib/haptics';
import { InlineToast } from '../system/Toast';
import { DsChevronLeft } from '../system/icons';
import { SU, suBtn, suScreen, suTitle, useSuNarrow } from '../../lib/suChrome';

const P: CSSProperties = { fontFamily: SU.font, fontSize: 16, lineHeight: '22px', color: SU.ink2, margin: 0, textWrap: 'wrap' };
const MICRO: CSSProperties = { fontFamily: SU.font, fontSize: 13, lineHeight: '19px', color: SU.ink2, margin: 0, textWrap: 'wrap' };
const LABEL: CSSProperties = { fontFamily: SU.font, fontSize: 13, lineHeight: '19px', fontWeight: 600, color: SU.ink2, margin: 0, textTransform: 'none' };

const FIELD: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  height: 54,
  borderRadius: 16,
  padding: '0 16px',
  background: SU.surface,
  border: `1px solid ${SU.line}`,
};

export type RecoveryStep = 'address' | 'code';
export type RecoverySendResult =
  | { ok: true; masked?: string; expiresAt?: number }
  | { ok: false; message: string };
export type RecoveryVerifyResult = { ok: true } | { ok: false; message: string; expired?: boolean };

const EXPIRY_MS = 15 * 60 * 1000;

/** The page the Book draws on p.536, with the code steps bolted on. */
export function RecoveryLaterScreen({
  mode = 'live',
  layout = 'fixed',
  initialStep = 'address',
  initialEmail = '',
  initialExpired = false,
  status = 'unconfirmed',
  maskedEmail = '',
  onSend,
  onVerify,
  onBack,
  onConfirmed,
}: {
  mode?: 'live' | 'capture';
  /** 'fixed' is the frame's full-bleed page (and the capture door); 'flow' drops the page into the
   *  app's own Settings drill-down, which already owns the scroll container and the tab bar. */
  layout?: 'fixed' | 'flow';
  initialStep?: RecoveryStep;
  initialEmail?: string;
  initialExpired?: boolean;
  status?: 'unconfirmed' | 'pending' | 'confirmed';
  maskedEmail?: string;
  onSend?: (email: string) => Promise<RecoverySendResult>;
  onVerify?: (code: string) => Promise<RecoveryVerifyResult>;
  onBack?: () => void;
  onConfirmed?: (email: string) => void;
}) {
  const capture = mode === 'capture';
  const narrow = useSuNarrow();
  const [step, setStep] = useState<RecoveryStep>(initialStep);
  const [email, setEmail] = useState(initialEmail);
  const [focused, setFocused] = useState(false);
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [busy, setBusy] = useState(false);
  const [expired, setExpired] = useState(initialExpired);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [set, setSet] = useState(status === 'confirmed');
  const [toast, setToast] = useState('');
  const [sheet, setSheet] = useState(0);
  const [left, setLeft] = useState(900);
  const boxRefs = useRef<Array<HTMLInputElement | null>>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  /* The keyboard, and why the CTA rides it.
   *
   * p.536 is drawn with the sheet up: `<Page keyboard>` ends in a 300 px band and its foot is
   * `!bottom-[330px]`, i.e. the button sits 30 px clear of a 300 px keyboard. On iOS Safari the
   * layout viewport does not shrink when the keyboard opens, so a foot pinned to `bottom: 0` ends up
   * under the sheet — the reserve is not a plate trick, it is the only way the CTA stays tappable.
   * Two inputs feed it: the height the browser reports through `visualViewport` (Chrome, Android,
   * and iOS when it does resize), and the frame's own 300 px once the address field has focus, which
   * is the state the Book is showing. Whichever is bigger wins.
   *
   * The response is to cut the page down to the live area — `bottom: <sheet>` on the root, the CTA
   * then sticky to the bottom of what is left, 30 px clear of the edge, exactly where the frame puts
   * it — rather than floating a fixed bar over a page that is still full height. That distinction is
   * what makes the short viewport work: at 320 x 640 a 300 px sheet leaves 340 px of page, the form
   * is 400 px tall, so it scrolls, and the sticky CTA rides the bottom of the live area instead of
   * landing on top of the field it belongs to.
   *
   * Nothing here paints a keyboard. On a real phone the sheet covers the reserved band; in a static
   * capture the band is empty page, and the residual report counts it as the frame's fiction. */
  const KEYBOARD_SHEET = 300;
  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    const sync = () => {
      if (!vv) return setSheet(0);
      const gap = window.innerHeight - vv.height - vv.offsetTop;
      setSheet(gap > 120 ? Math.round(gap) : 0);
    };
    sync();
    vv?.addEventListener('resize', sync);
    window.addEventListener('resize', sync);
    return () => {
      vv?.removeEventListener('resize', sync);
      window.removeEventListener('resize', sync);
    };
  }, []);
  /* The estimate is only taken where the page can hold its form above it. Under the narrow door a
   * 320 x 640 screen has ~340 px of live area for a ~470 px form, so the estimate would push the
   * sticky CTA onto the field it belongs to; there the button keeps its resting place and a REAL
   * sheet (measured above) still lifts it. So: `narrow` is a layout fact about the device, not a
   * capture flag, and it is the 320 plate that shows the keyboard-down state. */
  const lift = Math.max(layout === 'fixed' ? sheet : 0, focused && !narrow && layout === 'fixed' ? KEYBOARD_SHEET : 0);

  // 15-minute countdown, started when a code goes out and stopped when it is confirmed.
  useEffect(() => {
    if (step !== 'code' || set || capture || expired) return undefined;
    const started = Date.now();
    setLeft(900);
    timer.current = setInterval(() => {
      const remaining = 900 - Math.floor((Date.now() - started) / 1000);
      setLeft(Math.max(0, remaining));
      if (remaining <= 0) {
        setExpired(true);
        haptic('warning');
        if (timer.current) clearInterval(timer.current);
      }
    }, 1000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [step, set, capture, expired]);

  const code = digits.join('');
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

  const send = useCallback(async () => {
    if (busy) return;
    setError('');
    if (!emailOk) {
      setError('Enter the email you want to use for recovery.');
      setShake(true);
      haptic('warning');
      return;
    }
    haptic('medium');
    if (capture) {
      setStep('code');
      setDigits(['', '', '', '', '', '']);
      return;
    }
    setBusy(true);
    const res = onSend ? await onSend(email.trim()) : { ok: false as const, message: 'Recovery codes are not wired up here yet.' };
    setBusy(false);
    if (!res.ok) {
      setError(res.message);
      setShake(true);
      haptic('warning');
      return;
    }
    setExpired(false);
    setStep('code');
    setDigits(['', '', '', '', '', '']);
    haptic('success');
    window.setTimeout(() => boxRefs.current[0]?.focus(), 60);
  }, [busy, capture, email, emailOk, onSend]);

  const verify = useCallback(
    async (value: string) => {
      if (value.length !== 6 || busy) return;
      setBusy(true);
      setError('');
      const res = capture ? { ok: true as const } : onVerify ? await onVerify(value) : { ok: false as const, message: 'Could not check that code.' };
      setBusy(false);
      if (!res.ok) {
        const bad = 'expired' in res && res.expired;
        if (bad) setExpired(true);
        else setShake(true);
        setError(bad ? 'That code has expired. Send yourself a new one.' : res.message);
        setDigits(['', '', '', '', '', '']);
        boxRefs.current[0]?.focus();
        return;
      }
      setExpired(false);
      setSet(true);
      haptic('success');
      setToast('Recovery email set');
      onConfirmed?.(email.trim());
    },
    [busy, capture, email, onVerify, onConfirmed],
  );

  const setDigit = useCallback(
    (i: number, v: string) => {
      const clean = v.replace(/\D/g, '');
      if (!clean && !v) return;
      setDigits((prev) => {
        const next = [...prev];
        if (clean.length > 1) {
          // Paste lands in one box; spread it forward from there.
          for (let k = 0; k < clean.length && i + k < 6; k += 1) next[i + k] = clean[k];
        } else {
          next[i] = clean.slice(-1);
        }
        const joined = next.join('');
        if (joined.length === 6) window.setTimeout(() => verify(joined), 40);
        return next;
      });
      if (clean && i < 5) boxRefs.current[i + 1]?.focus();
    },
    [verify],
  );

  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const footStyle = useMemo<CSSProperties>(() => {
    if (layout === 'flow') {
      // The Settings drill-down owns its scroll container and its tab bar, so this page never floats
      // a bar over it: the CTA is the next row in that column and the app's own scroll reaches it.
      return { position: 'static', marginTop: 26, display: 'flex', flexDirection: 'column', gap: 10 };
    }
    if (lift && layout === 'fixed') {
      /* Sticky inside the live area, 30 px off its bottom edge — the frame's `!bottom-[330px]`
         reading, but expressed as the page's own layout instead of a bar pinned to the viewport. */
      return {
        position: 'sticky',
        bottom: 0,
        marginTop: 'auto',
        marginBottom: 30,
        padding: '0 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        background: SU.bg,
        transition: 'bottom 180ms ease-out',
        flexShrink: 0,
      };
    }
    return {
      position: 'fixed',
      left: 0,
      right: 0,
      bottom: 0,
      padding: '14px 20px max(34px, env(safe-area-inset-bottom, 0px))',
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
      background: SU.bg,
      transition: 'bottom 180ms ease-out',
    };
  }, [lift, layout]);

  return (
    <div
      style={
        layout === 'flow'
          ? { display: 'flex', flexDirection: 'column', color: SU.ink, fontFamily: SU.font, paddingBottom: 8 }
          : { ...suScreen, overflowY: 'auto', ...(lift ? { bottom: lift } : null) }
      }
      /* `su-zip` is the scope the shake keyframes live in (src/styles/auth-flow.css) — the same
         scope the other sign-up screens use. Without it the class is inert and a wrong code is
         silent, so the animation the pack specifies never plays. */
      className="su-zip"
      data-screen="recovery-later"
    >
      {/* nav bar — the frame's 48 px bar at y54 with the back chevron at x8 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          height: 48,
          marginTop: layout === 'flow' ? 4 : 0,
          padding: '0 8px',
          position: 'relative',
        }}
      >
        <button
          type="button"
          aria-label="Back to Account"
          className="hit-44 grid place-items-center rounded-full"
          style={{ height: 28, width: 28, background: 'transparent', border: 'none', color: SU.brandText, cursor: 'pointer', padding: 0 }}
          onClick={() => {
            haptic('light');
            if (onBack) onBack();
            else if (step === 'code') setStep('address');
          }}
        >
          {onBack ? <DsChevronLeft size={28} /> : <ChevronLeft size={28} strokeWidth={2.2} />}
        </button>
        <span style={{ fontFamily: SU.font, fontSize: 17, fontWeight: 600, letterSpacing: '-0.016em', marginLeft: 4 }}>Account</span>
        {/* The frame centres the page title in the nav bar. At 320 the bar is not wide enough to
            hold "Account" and the centred title at once — the two collide — so the narrow tree
            leaves the title to the 28 px head below it, the way the app's other drill-downs do. */}
        {!narrow ? (
          <span style={{ ...MICRO, position: 'absolute', left: 0, right: 0, textAlign: 'center', fontSize: 17, pointerEvents: 'none' }}>
            Recovery email
          </span>
        ) : null}
      </div>

      {/* The frame sets this page's text column at x 24 and its controls at x 20 — the head and the
          lead sit 4 px inside the field, which is 350 wide at 390. Same split here: the block is on
          the 20 px gutter, the two text rows carry the extra 4. */}
      <div
        style={{
          padding: '8px 20px 0',
          display: 'flex',
          flexDirection: 'column',
          /* When the sheet is up, the CTA is sticky at the bottom of the live area, so the last row
             needs this much runway to scroll clear of it (52 px button + the frame's 30 px clearance
             + a line of air). When the sheet is down, the fixed foot floats below the flow and the
             column keeps its usual long tail. */
          paddingBottom: lift ? 94 : 128,
        }}
      >
        <h1 style={{ ...suTitle(narrow ? 28 : 32, narrow ? 32 : 35), marginInline: 4, maxWidth: 342 }}>Add a recovery email</h1>
        <p style={{ ...P, marginTop: 8, marginInline: 4, maxWidth: 342 }}>
          If you ever lose your password, this is how we know it’s you.
        </p>

        <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <p style={LABEL}>Email</p>
          <StatusChip set={set} step={step} maskedEmail={maskedEmail} />
        </div>

        {step === 'address' ? (
          <>
            {/* The frame's `Field focus` puts the accent on the border of the field that has the
                keyboard. That is what `focused` already means here, so the plate gets it from the
                same state the device does — no painted-on border. */}
            <label style={{ ...FIELD, marginTop: 6, borderColor: error ? SU.red : focused ? SU.brand : SU.line }}>
              <Mail size={20} strokeWidth={2} style={{ color: SU.ink2, flexShrink: 0 }} aria-hidden="true" />
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="you@email.com"
                aria-label="Recovery email address"
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                aria-invalid={error ? true : undefined}
                style={{
                  flex: 1,
                  minWidth: 0,
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  fontFamily: SU.font,
                  fontSize: 17,
                  letterSpacing: '-0.011em',
                  color: SU.ink,
                  caretColor: SU.brand,
                }}
              />
            </label>
            <p style={{ ...MICRO, marginTop: 16, maxWidth: 350 }}>
              We’ll send a 6-digit code to confirm it. We never use this email for marketing.
            </p>
          </>
        ) : (
          <>
            <p style={{ ...LABEL, marginTop: 4 }}>Enter the 6-digit code</p>
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }} className={shake ? 'shake' : ''} onAnimationEnd={() => setShake(false)}>
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => {
                    boxRefs.current[i] = el;
                  }}
                  value={d}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  aria-label={`Digit ${i + 1} of 6`}
                  maxLength={6}
                  disabled={expired}
                  onChange={(e) => setDigit(i, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace' && !digits[i] && i > 0) {
                      e.preventDefault();
                      setDigits((prev) => {
                        const next = [...prev];
                        next[i - 1] = '';
                        return next;
                      });
                      boxRefs.current[i - 1]?.focus();
                    }
                  }}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    height: 58,
                    borderRadius: 14,
                    border: `1px solid ${error ? SU.red : d ? SU.brand : SU.line}`,
                    background: SU.surface,
                    color: SU.ink,
                    fontFamily: SU.font,
                    fontSize: 24,
                    fontWeight: 700,
                    letterSpacing: '-0.02em',
                    textAlign: 'center',
                    outline: 'none',
                    caretColor: SU.brand,
                  }}
                />
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 14 }}>
              <Clock size={14} strokeWidth={2.2} style={{ color: expired ? SU.red : SU.ink2 }} aria-hidden="true" />
              <p style={{ ...MICRO, fontSize: 13, margin: 0 }}>
                {expired ? 'That code has expired.' : `Codes expire after 15 minutes. ${mm}:${ss}`}
              </p>
              <button
                type="button"
                className="hit-44"
                style={{ ...suBtn('plain'), width: 'auto', height: 'auto', padding: '2px 4px', fontSize: 13, fontWeight: 600, marginLeft: 'auto' }}
                onClick={() => {
                  haptic('light');
                  void send();
                }}
              >
                Send again
              </button>
            </div>
          </>
        )}

        {error ? (
          <p role="alert" style={{ ...MICRO, color: SU.red, marginTop: 14 }} className={shake ? 'shake' : ''} onAnimationEnd={() => setShake(false)}>
            {error}
          </p>
        ) : null}

        {set ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 18 }}>
            <span style={{ display: 'grid', placeItems: 'center', height: 28, width: 28, borderRadius: 14, background: SU.brand, color: SU.onBrand, flexShrink: 0 }}>
              <Check size={17} strokeWidth={2.6} aria-hidden="true" />
            </span>
            <p style={{ ...P, color: SU.ink, fontWeight: 600, margin: 0 }}>
              Recovery email set{maskedEmail || email ? ` · ${maskedEmail || email}` : ''}
            </p>
          </div>
        ) : null}
      </div>

      <div style={footStyle}>
        {step === 'address' ? (
          <button type="button" className="hit-44" style={suBtn('primary')} disabled={busy} aria-busy={busy || undefined} onClick={() => void send()}>
            {busy ? 'Sending…' : 'Send code'}
          </button>
        ) : (
          <>
            <button
              type="button"
              className="hit-44"
              style={{ ...suBtn('primary'), ...(code.length !== 6 || expired || busy ? { opacity: 0.45 } : null) }}
              disabled={code.length !== 6 || expired || busy}
              onClick={() => void verify(code)}
            >
              {busy ? 'Checking…' : 'Save'}
            </button>
            <button
              type="button"
              className="hit-44"
              style={suBtn('plain')}
              onClick={() => {
                haptic('light');
                setStep('address');
                setError('');
                setExpired(false);
              }}
            >
              Use a different email
            </button>
          </>
        )}
      </div>

      
      {toast ? (
        <div style={{ position: 'fixed', top: 60, left: 12, right: 12, zIndex: 40, display: 'flex', justifyContent: 'center' }}>
          <InlineToast text={toast} tone="success" onDismiss={() => setToast('')} />
        </div>
      ) : null}
    </div>
  );
}

function StatusChip({ set, step, maskedEmail }: { set: boolean; step: RecoveryStep; maskedEmail: string }) {
  if (set) {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600, color: SU.brandText }}>
        <Check size={13} strokeWidth={2.6} aria-hidden="true" />
        Confirmed{maskedEmail ? ` · ${maskedEmail}` : ''}
      </span>
    );
  }
  if (step === 'code') {
    return <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--gold-ink, #7a5200)' }}>Unconfirmed</span>;
  }
  return <span style={{ fontSize: 12, fontWeight: 600, color: SU.ink2 }}>Unconfirmed</span>;
}
