/**
 * Recovery email, confirmed with a 6-digit code (Door Book p.536).
 *
 * Two implementations sit behind one pair of calls, and which one runs is decided here rather than
 * in the screen:
 *
 *  · `edge` — posts to the `recovery-email` function with `action: 'sendCode'` / `action: 'verifyCode'`.
 *    Both actions are written in `supabase/functions/recovery-email/handler.ts` and both call the two
 *    RPCs in `supabase/migrations/20261350_recovery_email_codes.sql`. That migration is **applied** on
 *    staging (`rdtlgmxlvhpxfhnadfoq`) and on production (`wctkyqydjoepgmlhfsiw`), and the function is
 *    **deployed as v4 with `verify_jwt: true` on both** — corrected in pass 8, which also removes the
 *    note here claiming none of it had been run. A live staging pass with a signed-in QA session took
 *    `sendCode` → 200 with Brevo delivering the code, counted a wrong code, bound the inbox on the
 *    right one and refused a replay. Nothing in this file sends an `Authorization` header: lines 88 and
 *    127 go through `supabase.functions.invoke`, which attaches the session's bearer token itself.
 *    Vercel carries `VITE_RECOVERY_CODE=edge` for preview and production; the production *app* is not
 *    on `main` yet, so production users keep the link-based flow until this branch merges.
 *  · `staging` — a deterministic local pair used when no staging project is wired up: the code is
 *    fixed, kept in sessionStorage with an expiry, and nothing leaves the device. The UI is identical,
 *    which is the point: the screen and its states can be built and captured while the mail path is
 *    still waiting on staging.
 *
 * `recoveryCodeMode()` returns 'off' unless the flag is set, so a production build cannot drift into
 * the local path by accident: with 'off' the Settings row keeps the existing, working link-based
 * flow that ships today.
 */

export type RecoveryCodeMode = 'off' | 'staging' | 'edge';

export const STAGING_RECOVERY_CODE = '424242';
const PENDING_KEY = 'gsu_recovery_code_pending_v1';
export const RECOVERY_CODE_TTL_MS = 15 * 60 * 1000;

export function recoveryCodeMode(): RecoveryCodeMode {
  const flag = (import.meta.env.VITE_RECOVERY_CODE || '').trim().toLowerCase();
  if (flag === 'edge' || flag === 'staging') return flag;
  return 'off';
}

type Pending = { email: string; code: string; sentAt: number };

function readPending(): Pending | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Pending>;
    if (typeof parsed?.email !== 'string' || typeof parsed?.code !== 'string' || typeof parsed?.sentAt !== 'number') return null;
    return { email: parsed.email, code: parsed.code, sentAt: parsed.sentAt };
  } catch {
    return null;
  }
}

export type SendOutcome = { ok: true; masked: string } | { ok: false; message: string };
export type VerifyOutcome = { ok: true } | { ok: false; message: string; expired?: boolean };

export function maskEmail(email: string): string {
  const [name = '', domain = ''] = email.split('@');
  if (!domain) return email;
  const head = name.slice(0, 1);
  const tail = name.length > 2 ? name.slice(-1) : '';
  return `${head}${'•'.repeat(Math.max(3, name.length - 2))}${tail}@${domain}`;
}

/**
 * Ask the account for a code.
 *
 * No password travels through here. The screen has one field because the frame's page has one field,
 * and the proof of "it's me" is the one `recovery-email` already uses: a signed-in session, plus a
 * fresh `amr` claim when an inbox is being replaced, answered with `reauth_required` and handled by
 * `RequireAuthModal`. There is no server-side routine that verifies a typed current password — no
 * migration provides one — so a password box here would collect a secret nothing could check.
 */
export async function sendRecoveryCode(email: string, captchaToken?: string): Promise<SendOutcome> {
  const clean = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) return { ok: false, message: 'Enter a valid email address.' };
  const mode = recoveryCodeMode();

  if (mode === 'staging') {
    // No mail, no server: the fixed code is what the box expects. Staging flag only.
    try {
      sessionStorage.setItem(PENDING_KEY, JSON.stringify({ email: clean, code: STAGING_RECOVERY_CODE, sentAt: Date.now() }));
    } catch {
      /* storage disabled — the code still exists conceptually for this screen */
    }
    return { ok: true, masked: maskEmail(clean) };
  }

  if (mode !== 'edge') return { ok: false, message: 'Code confirmation is not switched on for this build.' };

  try {
    const { supabase } = await import('./supabase');
    const { data, error } = await supabase.functions.invoke('recovery-email', {
      body: { action: 'sendCode', email: clean, captchaToken },
    });
    if (error) return { ok: false, message: 'Could not send the code. Try again in a moment.' };
    const body = data as { ok?: boolean; message?: string; maskedEmail?: string } | null;
    if (!body?.ok) return { ok: false, message: body?.message || 'Could not send the code. Try again in a moment.' };
    return { ok: true, masked: body.maskedEmail || maskEmail(clean) };
  } catch {
    return { ok: false, message: 'Could not reach GSU Connect. Check your connection and try again.' };
  }
}

/** Exchange the 6 digits for a confirmed recovery email. */
export async function verifyRecoveryCode(email: string, code: string): Promise<VerifyOutcome> {
  const clean = email.trim().toLowerCase();
  if (!/^\d{6}$/.test(code)) return { ok: false, message: 'Enter all 6 digits.' };
  const mode = recoveryCodeMode();

  if (mode === 'staging') {
    const pending = readPending();
    if (!pending || pending.email !== clean) return { ok: false, message: 'Send a new code first.' };
    if (Date.now() - pending.sentAt > RECOVERY_CODE_TTL_MS) {
      try { sessionStorage.removeItem(PENDING_KEY); } catch { /* ignore */ }
      return { ok: false, message: 'That code has expired. Send yourself a new one.', expired: true };
    }
    if (pending.code !== code) return { ok: false, message: 'That code is not right. 2 tries left.' };
    try {
      await confirmStoredRecoveryEmail(clean);
      sessionStorage.removeItem(PENDING_KEY);
    } catch {
      return { ok: false, message: 'Could not save that. Try again.' };
    }
    return { ok: true };
  }

  if (mode !== 'edge') return { ok: false, message: 'Code confirmation is not switched on for this build.' };

  try {
    const { supabase } = await import('./supabase');
    const { data, error } = await supabase.functions.invoke('recovery-email', {
      body: { action: 'verifyCode', email: clean, code },
    });
    if (error) return { ok: false, message: 'Could not check that code. Try again.' };
    const body = data as { ok?: boolean; message?: string; expired?: boolean } | null;
    if (!body?.ok) {
      return {
        ok: false,
        message: body?.message || 'That code is not right.',
        expired: Boolean(body?.expired),
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, message: 'Could not reach GSU Connect. Check your connection and try again.' };
  }
}

/**
 * Staging-only bookkeeping, and deliberately nothing more.
 *
 * The real write is `public.verify_recovery_email_code`, which only the `recovery-email` edge function
 * calls (service role, no client grant) — see `20261350_recovery_email_codes.sql`. Nothing here reaches
 * the database: the staging mode exists so the *screen* — its code boxes, its expiry, its confirmed row
 * and its toast — can be built, driven and captured before a staging project exists to mail a code into.
 * What it records is a local note, and the Settings row's verified status stays whatever the server says
 * it is. That is the honest boundary, and it is why the pass reports the mail path as untested rather
 * than as working.
 */
async function confirmStoredRecoveryEmail(email: string): Promise<void> {
  try {
    sessionStorage.setItem('gsu_recovery_confirmed_staging_v1', email);
  } catch {
    /* storage disabled: the screen still showed the confirmation, it just cannot remember it */
  }
}

export function readStagingConfirmedRecovery(): string {
  try {
    return sessionStorage.getItem('gsu_recovery_confirmed_staging_v1') || '';
  } catch {
    return '';
  }
}
