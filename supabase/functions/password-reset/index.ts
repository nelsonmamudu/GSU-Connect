import {verifyTurnstile} from './turnstile.ts';
import {NATIVE_AUTH_REDIRECT, resetRedirect} from './redirect.ts';
// GSU Connect — Password Reset Edge Function (Hardened)
// Resolves a Matric Number / Staff ID / verified recovery email to an account,
// uses only that account's verified recovery destination, generates a Supabase
// recovery link, and emails it via Brevo.
//
// Security properties:
//   - Strict POST-only & input validation (before any DB lookup)
//   - Per-IP and per-identifier rate limiting (durable Postgres RPC + in-memory fallback)
//   - Identical response body, status, headers, and timing floor whether or not the account exists
//   - Zero logging of secrets, service-role keys, tokens, reset URLs, or PII
//
// Required secrets:
//   BREVO_API_KEY       — Brevo transactional API key
//   BREVO_SENDER_EMAIL  — a sender address verified in Brevo
//   ALLOWED_APP_ORIGINS — comma-separated exact HTTPS origins (no wildcards or paths)
//   APP_URL             — the deployed app URL (used as the reset redirect)
//   ALLOWED_APP_ORIGINS — also the CORS allowlist; see ../_shared/cors.ts

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { parseAllowedOrigins, withCorsPolicy } from '../_shared/cors.ts';
import { isNativeAppRequest } from '../_shared/native-request.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MAX_BODY_BYTES = 4096;
const WINDOW_SECONDS = 900; // 15 minutes
const WINDOW_MS = WINDOW_SECONDS * 1000;
const IP_MAX_REQUESTS = 10;
const IDENTIFIER_MAX_REQUESTS = 3;
const RESPONSE_FLOOR_MS = 350;

// Destination ceilings, per 24 hours. Two budgets rather than one: a single
// total-per-inbox cap is a silent lockout, because refusing answers exactly
// like sending and anyone who knows an identifier for an account can spend the
// whole day's allowance. See the charge site below.
const DESTINATION_WINDOW_SECONDS = 86400;
const DESTINATION_PER_CALLER_MAX = 5; // 5 sends to one inbox from one caller
const DESTINATION_TOTAL_MAX = 20; // 20 sends to one inbox from everyone

// In-memory fallback sliding-window limiter (used if DB rate-limit RPC is unavailable)
const memoryBuckets = new Map<string, number[]>();

function checkMemoryRateLimit(key: string, maxRequests: number, nowMs: number): boolean {
  const cutoff = nowMs - WINDOW_MS;
  const recent = (memoryBuckets.get(key) ?? []).filter((ts) => ts > cutoff);
  if (recent.length >= maxRequests) {
    memoryBuckets.set(key, recent);
    return false;
  }
  recent.push(nowMs);
  memoryBuckets.set(key, recent);

  // Bound map size to prevent unbounded memory growth across long-lived isolates
  if (memoryBuckets.size > 5000) {
    for (const [k, times] of memoryBuckets.entries()) {
      const alive = times.filter((ts) => ts > cutoff);
      if (alive.length === 0) memoryBuckets.delete(k);
      else memoryBuckets.set(k, alive);
    }
  }
  return true;
}

function json(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

// Mirrors public.norm_hash: hex(sha256(lower(btrim(txt))))
async function normHash(txt: string): Promise<string> {
  const data = new TextEncoder().encode(txt.trim().toLowerCase());
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * The key one inbox's reset budget is counted on.
 *
 * This is deliberately NOT phase1_private.recovery_email_key(text), which is
 * the database's conservative *identity* key: it decides "is this the same
 * mailbox?" for binding a recovery address, so it only folds what is provably
 * the same inbox. An anti-flood key needs the opposite bias — every spelling of
 * one inbox on one budget — so this folds +tag sub-addressing for EVERY domain,
 * because Gmail, Google Workspace, Outlook, Yahoo, iCloud and Proton all deliver
 * `box+anything@` to `box@`. Dots are folded only where the provider ignores
 * them (gmail.com/googlemail.com). A local part that collapses to nothing falls
 * back to the trimmed address, so distinct inputs never share an empty key.
 *
 * Keep the two roles separate: tightening identity would wrongly merge two
 * people's addresses, and loosening this one would give one mailbox a fresh
 * budget per alias.
 */
function resetDestinationKey(email: string): string {
  const canonical = email.trim().toLowerCase();
  const at = canonical.indexOf('@');
  if (at < 1) return canonical; // no local part to canonicalise

  let local = canonical.slice(0, at);
  const domain = canonical.slice(at + 1);

  const plus = local.indexOf('+');
  if (plus > -1) local = local.slice(0, plus);

  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    local = local.replace(/\./g, '');
    return local === '' ? canonical : `${local}@gmail.com`;
  }

  return local === '' ? canonical : `${local}@${domain}`;
}

/**
 * Login addresses are synthetic: idToInternalEmail() builds `<matric>@
 * gsuconnect.app` and nothing receives mail there. The resolver refuses them;
 * this is the second check so a stale RPC cannot make the function mail one.
 */
function isInternalOnlyAddress(email: string): boolean {
  const at = email.lastIndexOf('@');
  if (at === -1) return false;
  const domain = email.slice(at + 1).trim().toLowerCase();
  return domain === 'gsuconnect.app' || domain === 'gsuconnect.invalid';
}

/**
 * Keyed digest for the IP rate-limit ledger. A bare SHA-256 of an IPv4 address
 * is trivially reversible (~32 bits of entropy) if the ledger ever leaks, so
 * the IP is HMAC'd with a server secret and domain-separated by a prefix — the
 * same treatment recovery-email gives its own ledger.
 */
async function hmacSha256(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * The key for the IP digest. RATE_LIMIT_PEPPER is the purpose-built secret;
 * TURNSTILE_SECRET_KEY is accepted because it is the one secret guaranteed to
 * be configured wherever a browser request gets this far. With neither, the
 * previous unsalted digest is used so the rate limit keeps working rather than
 * silently switching itself off.
 */
function ipHashSecret(): string {
  return (
    Deno.env.get('RATE_LIMIT_PEPPER')?.trim() ||
    Deno.env.get('TURNSTILE_SECRET_KEY')?.trim() ||
    ''
  );
}

/**
 * Client IP. Verified empirically on 2026-11-25 against the live project:
 *   - a forged cf-connecting-ip is rejected by Cloudflare before it reaches the
 *     function (HTTP 403), so the header can only come from Cloudflare itself;
 *   - a forged x-forwarded-for does *not* win: Cloudflare appends the real peer
 *     address, so the RIGHTMOST entry is the trusted one. The old code took the
 *     first entry, which the caller controls — that is the bug this fixes.
 */
function extractClientIp(req: Request): string {
  const cfIp = req.headers.get('cf-connecting-ip')?.trim();
  if (cfIp && cfIp.length <= 64) return cfIp;

  const xff = req.headers.get('x-forwarded-for');
  if (xff) {
    const parts = xff.split(',').map((part) => part.trim()).filter(Boolean);
    const last = parts[parts.length - 1];
    if (last && last.length <= 64) return last;
  }

  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp && realIp.length <= 64) return realIp;
  return '';
}

function validateIdentifier(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  // Reject control characters and newlines before trimming
  if (/[\x00-\x1F\x7F]/.test(raw)) return null;
  const trimmed = raw.trim();
  if (trimmed.length < 3 || trimmed.length > 120) return null;

  if (trimmed.includes('@')) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) return null;
    return trimmed;
  }

  if (!/^[a-zA-Z0-9._+\-/()\s]{3,120}$/.test(trimmed)) return null;
  const alnumCount = trimmed.replace(/[^a-zA-Z0-9]/g, '').length;
  if (alnumCount < 3) return null;
  return trimmed;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function waitResponseFloor(startedAt: number): Promise<void> {
  const jitter = Math.floor(Math.random() * 75);
  const targetMs = RESPONSE_FLOOR_MS + jitter;
  const elapsed = Date.now() - startedAt;
  if (elapsed < targetMs) {
    await new Promise((resolve) => setTimeout(resolve, targetMs - elapsed));
  }
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed.' }, 405);
  }

  const startedAt = Date.now();
  const genericSuccess = () => json({ ok: true }, 200);

  try {
    const contentLengthHeader = req.headers.get('content-length');
    if (contentLengthHeader && Number(contentLengthHeader) > MAX_BODY_BYTES) {
      return json({ error: 'Request payload is too large.' }, 413);
    }

    const rawText = await req.text();
    if (new TextEncoder().encode(rawText).length > MAX_BODY_BYTES) {
      return json({ error: 'Request payload is too large.' }, 413);
    }

    let parsedBody: unknown;
    try {
      parsedBody = rawText ? JSON.parse(rawText) : {};
    } catch {
      return json({ error: 'Invalid JSON request body.' }, 400);
    }

    if (!parsedBody || typeof parsedBody !== 'object' || Array.isArray(parsedBody)) {
      return json({ error: 'Invalid request payload.' }, 400);
    }

    const identifier = validateIdentifier((parsedBody as { identifier?: unknown }).identifier);
    if (!identifier) {
      return json(
        { error: 'Please enter a valid Matric Number, Staff ID, or email.' },
        400
      );
    }

    // Change 1: a failed security check is its own answer, decided before any
    // account lookup, so it can never be read as "account exists / does not".
    // The installed app cannot render Turnstile, so it is exempt here and the
    // durable rate limits below are what bound it. Browsers keep the challenge.
    const nativeApp = isNativeAppRequest(req, (parsedBody as {platform?:unknown}).platform);
    if (!nativeApp && !await verifyTurnstile((parsedBody as {captchaToken?:unknown}).captchaToken, Deno.env.get('TURNSTILE_SECRET_KEY'))) {
      await waitResponseFloor(startedAt);
      return json(
        { error: 'Security check failed, refresh and try again.', code: 'captcha_failed' },
        403
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const brevoKey = Deno.env.get('BREVO_API_KEY');
    const senderEmail = Deno.env.get('BREVO_SENDER_EMAIL');
    const appUrl = (Deno.env.get('APP_URL') || 'https://gsuconnect.com').trim();

    const clientIp = extractClientIp(req);
    const ipSecret = ipHashSecret();
    const ipHash = clientIp
      ? ipSecret
        ? await hmacSha256(ipSecret, `password-reset-ip:${clientIp}`)
        : await normHash(clientIp)
      : '';

    // One canonical rate-limit key for every supported identifier. Phone-specific
    // normalization is intentionally absent: phone is no longer an auth path.
    const identifierRateHash = await normHash(identifier.toLowerCase());

    // Enforce rate limit BEFORE checking secrets or looking up any account.
    if (supabaseUrl && serviceKey) {
      const admin = createClient(supabaseUrl, serviceKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      let allowed = true;
      const { data: rpcAllowed, error: rateErr } = await admin.rpc(
        'consume_password_reset_rate_limit',
        {
          p_ip_hash: ipHash,
          p_identifier_hash: identifierRateHash,
          p_window_seconds: WINDOW_SECONDS,
          p_ip_max: IP_MAX_REQUESTS,
          p_identifier_max: IDENTIFIER_MAX_REQUESTS,
        }
      );

      if (!rateErr && typeof rpcAllowed === 'boolean') {
        allowed = rpcAllowed;
      } else {
        const nowMs = Date.now();
        const ipOk = ipHash
          ? checkMemoryRateLimit(`ip:${ipHash}`, IP_MAX_REQUESTS, nowMs)
          : true;
        const idOk = checkMemoryRateLimit(
          `id:${identifierRateHash}`,
          IDENTIFIER_MAX_REQUESTS,
          nowMs
        );
        allowed = ipOk && idOk;
      }

      if (!allowed) {
        await waitResponseFloor(startedAt);
        return json(
          { error: 'Too many password reset requests. Please try again later.' },
          429,
          { 'Retry-After': String(WINDOW_SECONDS) }
        );
      }

      if (!brevoKey || !senderEmail) {
        console.error('password-reset: missing email or app configuration');
        await waitResponseFloor(startedAt);
        return genericSuccess();
      }

      // Where the link returns to. The website uses the configured APP_URL, which
      // must appear in ALLOWED_APP_ORIGINS; the installed app asks for its own
      // callback explicitly (platform: 'native') and gets that fixed scheme.
      // Anything else is treated as a configuration error, not trusted.
      const configuredOrigins = (Deno.env.get('ALLOWED_APP_ORIGINS') || '').trim();
      const wantsNativeApp = (parsedBody as { platform?: unknown }).platform === 'native';
      const safeAppUrl = resetRedirect(
        wantsNativeApp ? NATIVE_AUTH_REDIRECT : appUrl,
        configuredOrigins || appUrl
      );
      if (!safeAppUrl) {
        console.error('password-reset: invalid APP_URL configuration');
        await waitResponseFloor(startedAt);
        return genericSuccess();
      }

      // 1. Resolve matric/staff IDs by their existing digest, or a verified
      // recovery email by the database-private keyed HMAC. This service-role RPC
      // also returns only the currently verified destination for that account.
      const { data: resolvedRows, error: resolveError } = await admin.rpc(
        'resolve_password_reset_account',
        { identifier }
      );
      const resolved = Array.isArray(resolvedRows) ? resolvedRows[0] : resolvedRows;
      const account = resolved && typeof resolved === 'object'
        ? resolved as { auth_email?: unknown; owner_id?: unknown; recovery_email?: unknown }
        : null;
      const authEmail = typeof account?.auth_email === 'string' ? account.auth_email : '';
      const ownerId = typeof account?.owner_id === 'string' ? account.owner_id : '';
      const toEmail = typeof account?.recovery_email === 'string' ? account.recovery_email : '';

      if (resolveError || !authEmail || !ownerId || !toEmail) {
        await waitResponseFloor(startedAt);
        return genericSuccess();
      }

      if (isInternalOnlyAddress(toEmail)) {
        await waitResponseFloor(startedAt);
        return genericSuccess();
      }

      // 1b. Destination ceilings, counted on a hash of the CANONICAL address.
      // The resolver may now fall back to the address an account gave at
      // sign-up — an address nobody has proved they own — so one inbox has to
      // be bounded independently of the caller's IP and identifier.
      //
      // Two budgets, not one. A refusal answers exactly like a send, so a
      // single total-per-inbox cap is a lockout: whoever knows one identifier
      // for an account (a matric number is not a secret) can spend the whole
      // day's allowance and the owner's request is silently dropped. Charging
      // each caller separately gives the owner a budget no third party can
      // spend, while the total still stops one inbox being used as a spam sink:
      //
      //   per inbox:  20 / 24h       (every caller together)
      //   per caller: 5 / 24h        (one caller, one inbox)
      //
      // The SHARED bucket is charged first. Both consumes are irreversible —
      // consume_reset_destination_limit has no refund — so whichever is charged
      // first pays for a request the second refuses. The shared ceiling is the
      // one a third party can exhaust, so charging it first is what keeps a
      // refused request from eating the owner's own five: a blocked mailbox
      // costs the caller nothing, and the owner's allowance survives the
      // 24 hours it takes the shared window to roll over. The reverse order
      // (caller first) is what this fixes. A caller already over its own five
      // does keep spending one shared slot per attempt, which is bounded by the
      // identifier and IP limits and is the same bucket an attacker is already
      // draining.
      //
      // An unknown caller IP falls back to the shared bucket alone — the tighter
      // bound that can be proved for it. A missing RPC (migration not applied
      // yet) or a ledger failure leaves delivery allowed, exactly like the
      // rate-limit fallback above: this is a spam guard, not an authentication
      // check. The hashes are domain separated so a caller bucket can never
      // collide with an inbox bucket.
      const destinationKey = resetDestinationKey(toEmail);
      const destinationBudgets: { hash: string; max: number }[] = [];
      destinationBudgets.push({
        hash: await normHash(destinationKey),
        max: DESTINATION_TOTAL_MAX,
      });
      if (ipHash) {
        destinationBudgets.push({
          hash: await normHash(`password-reset-dest-caller:${ipHash}:${destinationKey}`),
          max: DESTINATION_PER_CALLER_MAX,
        });
      }

      for (const budget of destinationBudgets) {
        const { data: destinationAllowed, error: destinationError } = await admin.rpc(
          'consume_reset_destination_limit',
          {
            p_destination_hash: budget.hash,
            p_window_seconds: DESTINATION_WINDOW_SECONDS,
            p_max: budget.max,
          }
        );
        if (destinationError) {
          console.error('password-reset: destination limit unavailable', destinationError.code ?? 'unknown');
        } else if (destinationAllowed === false) {
          await waitResponseFloor(startedAt);
          return genericSuccess();
        }
      }

      // 2. Generate a Supabase password-recovery link for the auth account.
      const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
        type: 'recovery',
        email: authEmail,
        options: { redirectTo: safeAppUrl },
      });
      if (linkError || !linkData?.properties?.hashed_token) {
        console.error('password-reset: generateLink failed', linkError?.status ?? 'unknown');
        await waitResponseFloor(startedAt);
        return genericSuccess();
      }

      const resetUrl =
        `${supabaseUrl}/auth/v1/verify?token=${encodeURIComponent(linkData.properties.hashed_token)}` +
        `&type=recovery&redirect_to=${encodeURIComponent(safeAppUrl)}`;

      // 3. Email the link to the verified recovery address via Brevo.
      const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { email: senderEmail, name: 'GSU Connect' },
          to: [{ email: toEmail }],
          subject: 'Reset your GSU Connect password',
          htmlContent: `
            <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto;">
              <h2 style="color: #047857;">Reset your GSU Connect password</h2>
              <p>We received a request to reset the password for your GSU Connect account.
              Click the button below to choose a new password. This link expires in 1 hour.</p>
              <p style="margin: 24px 0;">
                <a href="${escapeHtmlAttr(resetUrl)}"
                   style="background: #047857; color: #ffffff; padding: 12px 24px; border-radius: 12px; text-decoration: none; font-weight: bold;">
                  Set New Password
                </a>
              </p>
              <p style="color: #666666; font-size: 13px;">If you did not request this, you can safely ignore this email. Your password will not change.</p>
            </div>`,
        }),
      });
      if (!brevoRes.ok) {
        // Log only HTTP status code — never response body, headers, keys, or recipient email.
        console.error('password-reset: email provider returned status', brevoRes.status);
      }

      await waitResponseFloor(startedAt);
      return genericSuccess();
    }

    // Missing Supabase config: still apply memory rate limit & return generic response
    const nowMs = Date.now();
    const ipOk = ipHash ? checkMemoryRateLimit(`ip:${ipHash}`, IP_MAX_REQUESTS, nowMs) : true;
    const idOk = checkMemoryRateLimit(
      `id:${identifierRateHash}`,
      IDENTIFIER_MAX_REQUESTS,
      nowMs
    );
    if (!ipOk || !idOk) {
      await waitResponseFloor(startedAt);
      return json(
        { error: 'Too many password reset requests. Please try again later.' },
        429,
        { 'Retry-After': String(WINDOW_SECONDS) }
      );
    }

    console.error('password-reset: missing required Supabase configuration');
    await waitResponseFloor(startedAt);
    return genericSuccess();
  } catch (err) {
    // Never log raw error objects that could carry request/header metadata.
    const errName = err instanceof Error ? err.name : 'UnknownError';
    console.error('password-reset: unexpected failure', errName);
    await waitResponseFloor(startedAt);
    return genericSuccess();
  }
};

Deno.serve(
  withCorsPolicy(handler, {
    allowedOrigins: () => parseAllowedOrigins(Deno.env.get('ALLOWED_APP_ORIGINS')),
  })
);
