import { useEffect, useState } from 'react';
import { MailCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useTurnstile } from './Turnstile';
import { friendlyEntryError } from '../utils/entryErrors';
import { maskEmail } from '../utils/maskEmail';
import { isNativeShell } from '../lib/platform';
import { fetchMyRecoveryStatus, requestRecoveryEmailVerification, isReauthRequired, functionsErrorCode, reauthRequiredError, signOutUser } from '../services/authService';
import { fetchOwnRecoveryEmail } from '../services/supabaseService';
import { trackFunnel } from '../services/funnel';
import { Alert } from './ui/Alert';
import { Button } from './ui/Button';
import { Field } from './ui/Field';
import { Input } from './ui/Input';

// Shown to every signed-in account until the SERVER reports a verified
// binding for this account (my_recovery_status RPC; auth.uid() only, returns
// at most a masked address) or the user dismisses it with "Later" (snoozed
// 7 days). The client has no other source of truth about verified state;
// it does not keep a local "verified" flag. If the status RPC cannot be
// reached the card hides itself — an unreachable backend must produce no
// nudge rather than a broken one. After signup the typed inbox (stashed in
// sessionStorage) drives the card until the stash is cleared by a successful
// send.
const DISMISS_KEY = 'gsu_recovery_verify_dismissed_until';
const SIGNUP_KEY = 'gsu_signup_recovery';
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;
const EMAIL_RE = /^[a-z0-9][a-z0-9._+-]*@[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/;
export const RECOVERY_VERIFIED_EVENT = 'gsu-recovery-verified';

function readSignupEmail(): string {
  try {
    return (sessionStorage.getItem(SIGNUP_KEY) || '').trim().toLowerCase();
  } catch {
    return '';
  }
}
function isSnoozed(): boolean {
  try { return Number(localStorage.getItem(DISMISS_KEY) || 0) > Date.now(); } catch { return false; }
}

interface RecoveryEmailPromptProps {
  /** Called after "Later"/"Done" so the host can collapse the slot it opened. */
  onDismiss?: () => void;
}

/**
 * The recovery-email nudge, rendered as an inline strip in the document flow.
 *
 * It is deliberately not a dialog, sheet or fixed overlay: it must never cover
 * a header, a page title or content the user is reading, and it must never
 * block a tap. The host decides whether it is allowed on screen at all.
 */
export function RecoveryEmailPrompt({
  onDismiss,
}: RecoveryEmailPromptProps = {}) {
  const [signupEmail, setSignupEmail] = useState(readSignupEmail);
  const [mode, setMode] = useState<'hidden' | 'signup' | 'login' | 'change' | 'sent'>('hidden');
  const [status, setStatus] = useState<{ verified: boolean; maskedEmail: string | null } | null>(null);
  const [knownEmail, setKnownEmail] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [reauthRequired, setReauthRequired] = useState(false);
  const changeCheck = useTurnstile('recovery-change');
  const resendCheck = useTurnstile('recovery-resend');

  useEffect(() => {
    let active = true;
    const onVerified = () => setMode('hidden');
    window.addEventListener(RECOVERY_VERIFIED_EVENT, onVerified);
    fetchMyRecoveryStatus()
      .then((s) => {
        if (!active) return;
        setStatus(s);
        if (s.verified) { setMode('hidden'); return; }
        if (readSignupEmail()) { setMode('signup'); return; }
        if (isSnoozed()) { setMode('hidden'); return; }
        setMode('login');
      })
      .catch(() => {
        // Fail closed: no verified-state source, no nudge.
        if (active) {
          setStatus(null);
          setMode('hidden');
        }
      });
    fetchOwnRecoveryEmail()
      .then((email) => { if (active) setKnownEmail(email); })
      .catch(() => { /* display/resend fallback is optional */ });
    return () => {
      active = false;
      window.removeEventListener(RECOVERY_VERIFIED_EVENT, onVerified);
    };
  }, []);

  useEffect(() => {
    if (mode !== 'hidden') trackFunnel('recovery_prompt_shown', { mode });
  }, [mode]);

  if (mode === 'hidden') return null;

  const snooze = () => {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now() + SNOOZE_MS)); } catch { /* ignore */ }
    setMode('hidden');
    onDismiss?.();
  };
  const forgetSignupKey = () => {
    try { sessionStorage.removeItem(SIGNUP_KEY); } catch { /* ignore */ }
    setSignupEmail('');
  };
  const sent = (masked: string) => {
    // Clear the signup stash after a successful send: the address now lives
    // only in the pending challenge / verified binding server-side.
    forgetSignupKey();
    trackFunnel('recovery_email_sent', { mode });
    setMessage(`Verification link sent to ${masked}. It expires in 60 minutes — check your spam folder.`);
    setMode('sent');
    setPassword('');
    setNewEmail('');
  };

  // Where a resend goes: the freshly-stashed signup address, or the legacy
  // recovery address (the owner's own typed value). A verified masked_email
  // from the server is never a send target — it is display-only.
  const resendTarget = signupEmail || knownEmail;
  const shownMasked = signupEmail
    ? maskEmail(signupEmail)
    : status?.maskedEmail ?? (knownEmail ? maskEmail(knownEmail) : null);

  const resend = async () => {
    setBusy(true); setMessage('');
    try {
      if (!resendTarget) { setMessage('Enter the inbox to verify with “Add one now”.'); setBusy(false); return; }
      const token = await resendCheck.consume();
      const { error } = await supabase.functions.invoke('recovery-email', {
        body: {
          action: 'send',
          email: resendTarget,
          captchaToken: token,
          // The app gets a gsuconnect:// link back; a browser gets https.
          platform: isNativeShell() ? 'native' : 'web',
        },
      });
      if (error) {
        const statusCode = (error as { context?: { status?: number } })?.context?.status;
        if (statusCode === 403 && (await functionsErrorCode(error)) === 'reauth_required') {
          throw reauthRequiredError();
        }
        throw new Error(statusCode === 429
          ? 'Too many verification requests. Please wait a few minutes and try again.'
          : 'Could not send the verification email. Please check your connection and try again.');
      }
      sent(maskEmail(resendTarget));
    } catch (err) {
      if (isReauthRequired(err)) { setReauthRequired(true); setMessage(''); }
      else setMessage(friendlyEntryError(err, 'Could not send the verification email.'));
    } finally {
      setBusy(false);
    }
  };
  const changeAddress = async () => {
    const clean = newEmail.trim().toLowerCase();
    if (!EMAIL_RE.test(clean) || clean.length > 254) { setMessage('Please enter a valid email address.'); return; }
    if (!password) { setMessage('Please enter your current password.'); return; }
    setBusy(true); setMessage('');
    try {
      await requestRecoveryEmailVerification(clean, password, await changeCheck.consume());
      sent(maskEmail(clean));
    } catch (err) {
      if (isReauthRequired(err)) { setReauthRequired(true); setMessage(''); }
      else setMessage(friendlyEntryError(err, 'Could not send the verification email.'));
    } finally {
      setBusy(false);
    }
  };

  const title = mode === 'signup' ? 'Verify your recovery email' : 'Verify a recovery email';

  /*
   * Body content is shared by every mode. The banner keeps the copy on the
   * leading edge and the actions beneath it, so the strip stays a single
   * readable block on a phone and never pushes the page title off screen.
   */
  const body = reauthRequired ? (
    <>
      <Alert variant="warn">
        For your security, sign in again before changing your verified recovery address — the current session is too old to make this change.
      </Alert>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => { void signOutUser('local'); }}>
          Sign in again
        </Button>
        <Button type="button" variant="outline" onClick={() => setReauthRequired(false)}>
          Dismiss
        </Button>
      </div>
    </>
  ) : mode === 'sent' ? (
    <>
      <Alert variant="success">{message}</Alert>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => { forgetSignupKey(); snooze(); }}>Done</Button>
      </div>
    </>
  ) : mode === 'change' ? (
    <form onSubmit={(e) => { e.preventDefault(); void changeAddress(); }} className="space-y-2">
      <p>Use a different inbox. Your current recovery email stays active until you confirm the new one.</p>
      <Field label="New recovery email" htmlFor="recovery-new-email">
        <Input
          id="recovery-new-email"
          type="email"
          required
          placeholder="you@example.com"
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
        />
      </Field>
      <Field label="Current password" htmlFor="recovery-current-password">
        <Input
          id="recovery-current-password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="Your current password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      {changeCheck.widget}
      {message && <Alert variant="error">{message}</Alert>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={busy} loadingLabel="Sending…">
          Send verification link
        </Button>
        <Button type="button" variant="outline" onClick={() => { setMode(signupEmail ? 'signup' : 'login'); setMessage(''); }}>
          Back
        </Button>
      </div>
    </form>
  ) : (
    <>
      <p>
        {shownMasked
          ? <>We sent a verification link to <span className="break-all font-semibold text-ink">{shownMasked}</span>. Confirm it to make this your verified recovery inbox.</>
          : 'Add a verified recovery inbox so password reset links reach the inbox you choose, not just the address you signed up with.'}
      </p>
      <p className="text-[12px] text-ink-muted">Check your spam folder — the link expires in 60 minutes.</p>
      {resendCheck.widget}
      {message && <Alert variant="error">{message}</Alert>}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        {resendTarget && (
          <Button type="button" onClick={resend} loading={busy} loadingLabel="Sending…">
            Resend link
          </Button>
        )}
        <Button type="button" variant="secondary" onClick={() => { setMode('change'); setMessage(''); }}>
          {shownMasked ? 'Correct address' : 'Add one now'}
        </Button>
        <Button type="button" variant="outline" onClick={() => { forgetSignupKey(); snooze(); }}>
          Later
        </Button>
      </div>
    </>
  );

  return (
    <div
      role="status"
      aria-label={title}
      className="rounded-2xl border border-line bg-surface px-3.5 py-3 text-[13px] text-ink-body shadow-resting"
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <span className="mt-px flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-brand">
          <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-[13px] font-bold leading-tight text-ink">{title}</p>
          {body}
        </div>
      </div>
    </div>
  );
}
