// Admin-triggered password reset.
//
// The caller must be a signed-in admin. The database RPC
// admin_begin_password_reset() re-checks is_admin() on the server, enforces the
// per-admin and per-account rate limits, resolves the destination address, and
// writes an audit row. This function only generates the recovery link and sends
// the email; it never returns an address, link, token or password to the caller.

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { parseAllowedOrigins, withCorsPolicy } from '../_shared/cors.ts';
import { resetRedirect } from '../password-reset/redirect.ts';

const MAX_BODY_BYTES = 4096;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function json(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed.' }, 405);
  }

  try {
    const authHeader = req.headers.get('Authorization') || '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) return json({ error: 'Authentication required.' }, 401);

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
    const userId = String((parsedBody as { userId?: unknown }).userId || '').trim();
    if (!UUID_RE.test(userId)) {
      return json({ error: 'Choose a valid account.' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const anonKey =
      Deno.env.get('SUPABASE_ANON_KEY') || Deno.env.get('SUPABASE_PUBLISHABLE_KEY') || '';
    const brevoKey = Deno.env.get('BREVO_API_KEY') || '';
    const senderEmail = Deno.env.get('BREVO_SENDER_EMAIL') || '';
    const appUrl = (Deno.env.get('APP_URL') || '').trim();
    const allowedAppOrigins = (Deno.env.get('ALLOWED_APP_ORIGINS') || '').trim();
    if (!supabaseUrl || !serviceKey || !anonKey) {
      console.error('admin-password-reset: missing Supabase configuration');
      return json({ error: 'Password reset is not configured on this server.' }, 503);
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: userData, error: userError } = await admin.auth.getUser(token);
    if (userError || !userData?.user) {
      return json({ error: 'Sign in again and retry.' }, 401);
    }

    if (!brevoKey || !senderEmail) {
      console.error('admin-password-reset: missing email configuration');
      return json({ error: 'Password reset email is not configured on this server.' }, 503);
    }
    const safeAppUrl = resetRedirect(appUrl, allowedAppOrigins || appUrl);
    if (!safeAppUrl) {
      console.error('admin-password-reset: invalid APP_URL configuration');
      return json({ error: 'Password reset is not configured on this server.' }, 503);
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: resetData, error: resetError } = await userClient.rpc(
      'admin_begin_password_reset',
      { p_user_id: userId }
    );
    if (resetError) {
      const message = resetError.message || '';
      if (/only admins/i.test(message)) {
        return json({ error: 'Only admins can send password resets.' }, 403);
      }
      if (/too many password reset/i.test(message)) {
        return json(
          { error: 'Too many password reset emails. Try again later.' },
          429,
          { 'Retry-After': '3600' }
        );
      }
      if (/account not found|no sign-in address|no recovery email/i.test(message)) {
        return json({ error: message }, 400);
      }
      console.error('admin-password-reset: begin RPC failed', resetError.code ?? 'unknown');
      return json({ error: 'Could not prepare the password reset.' }, 500);
    }

    const target = (resetData || {}) as { auth_email?: unknown; delivery_email?: unknown };
    const authEmail = typeof target.auth_email === 'string' ? target.auth_email : '';
    const deliveryEmail = typeof target.delivery_email === 'string' ? target.delivery_email : '';
    if (!authEmail || !deliveryEmail) {
      console.error('admin-password-reset: incomplete reset target');
      return json({ error: 'This account has no recovery email address on file.' }, 400);
    }

    const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
      type: 'recovery',
      email: authEmail,
      options: { redirectTo: safeAppUrl },
    });
    if (linkError || !linkData?.properties?.hashed_token) {
      console.error('admin-password-reset: generateLink failed', linkError?.status ?? 'unknown');
      return json({ error: 'Could not create the reset link. Try again.' }, 502);
    }

    const resetUrl =
      `${supabaseUrl}/auth/v1/verify?token=${encodeURIComponent(linkData.properties.hashed_token)}` +
      `&type=recovery&redirect_to=${encodeURIComponent(safeAppUrl)}`;

    const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': brevoKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { email: senderEmail, name: 'GSU Connect' },
        to: [{ email: deliveryEmail }],
        subject: 'Reset your GSU Connect password',
        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto;">
            <h2 style="color: #047857;">Reset your GSU Connect password</h2>
            <p>An administrator asked us to send you a password reset link for your GSU Connect account.
            Click the button below to choose a new password. This link expires in 1 hour.</p>
            <p style="margin: 24px 0;">
              <a href="${escapeHtmlAttr(resetUrl)}"
                 style="background: #047857; color: #ffffff; padding: 12px 24px; border-radius: 12px; text-decoration: none; font-weight: bold;">
                Set New Password
              </a>
            </p>
            <p style="color: #666666; font-size: 13px;">If you did not expect this, contact the school admin. Your password will not change until you use the link.</p>
          </div>`,
      }),
    });
    if (!brevoRes.ok) {
      console.error('admin-password-reset: email provider returned status', brevoRes.status);
      return json({ error: 'The email provider refused the message. Try again later.' }, 502);
    }

    return json({ ok: true }, 200);
  } catch (err) {
    console.error('admin-password-reset: unexpected failure', err instanceof Error ? err.name : 'UnknownError');
    return json({ error: 'Could not send the password reset email.' }, 500);
  }
};

Deno.serve(
  withCorsPolicy(handler, {
    allowedOrigins: () => parseAllowedOrigins(Deno.env.get('ALLOWED_APP_ORIGINS')),
  })
);
