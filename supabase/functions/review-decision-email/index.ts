import {
  pendingReminderEmailHandler,
  reviewDecisionEmailHandler,
  type ReviewDecisionMail,
} from './handler.ts';
import { parseAllowedOrigins, withCorsPolicy } from '../_shared/cors.ts';

const url = (Deno.env.get('SUPABASE_URL') ?? '').replace(/\/$/, '');
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const apiKey =
  Deno.env.get('SUPABASE_ANON_KEY') ||
  Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ||
  serviceKey;

async function serviceRpc(name: string, args: Record<string, unknown>) {
  if (!url || !serviceKey) {
    return { data: null, error: { message: 'missing_configuration' } };
  }
  try {
    const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      return { data: null, error: { message: `rpc_${response.status}` } };
    }
    return { data: await response.json(), error: null };
  } catch {
    return { data: null, error: { message: 'rpc_network' } };
  }
}

// Runs under the caller's own JWT so row-level checks and auth.uid() stay the
// caller's, never the service role's.
async function userRpc(token: string, name: string, args: Record<string, unknown>) {
  if (!url || !apiKey) {
    return { data: null, error: { message: 'missing_configuration' } };
  }
  try {
    const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      let message = `rpc_${response.status}`;
      try {
        const body = (await response.json()) as { message?: unknown };
        if (typeof body.message === 'string' && body.message) message = body.message;
      } catch {
        // Keep the generic status message.
      }
      return { data: null, error: { message } };
    }
    return { data: await response.json(), error: null };
  } catch {
    return { data: null, error: { message: 'rpc_network' } };
  }
}

async function verifyCaller(token: string): Promise<boolean> {
  if (!url || !apiKey) return false;
  try {
    const response = await fetch(`${url}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return false;
    const body = (await response.json()) as { id?: unknown };
    return typeof body.id === 'string' && body.id.length > 0;
  } catch {
    return false;
  }
}

const deliver = async (mail: ReviewDecisionMail): Promise<{ ok: boolean; status?: number }> => {
  const sender = Deno.env.get('BREVO_SENDER_EMAIL');
  const apiKey = Deno.env.get('BREVO_API_KEY');
  if (!sender || !apiKey) return { ok: false };

  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { email: sender, name: 'GSU Connect' },
        to: [{ email: mail.to }],
        subject: mail.subject,
        textContent: mail.textContent,
        htmlContent: mail.htmlContent,
        // Brevo reads idempotencyKey from the message's custom headers object,
        // not the HTTP request headers. The same UUID is sent on every retry.
        headers: { idempotencyKey: mail.idempotencyKey },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) return { ok: true, status: response.status };
    if (response.status === 400) {
      try {
        const body = await response.json() as { code?: unknown; message?: unknown };
        if (
          body.code === 'duplicate_parameter' &&
          typeof body.message === 'string' &&
          /idempotency/i.test(body.message)
        ) {
          // Brevo already accepted this exact event inside its idempotency window.
          return { ok: true, status: response.status };
        }
      } catch {
        // A malformed provider response remains a generic delivery failure.
      }
    }
    return { ok: false, status: response.status };
  } catch {
    return { ok: false };
  }
};

const workerToken = (Deno.env.get('REVIEW_DECISION_WORKER_SECRET') ?? '').trim();

const worker = reviewDecisionEmailHandler({
  workerToken,
  async claim(limit: number) {
    return await serviceRpc('claim_review_decision_emails', { p_limit: limit });
  },
  async complete(jobId, outcome, failureCode) {
    return await serviceRpc('complete_review_decision_email', {
      p_job_id: jobId,
      p_outcome: outcome,
      p_failure_code: failureCode ?? null,
    });
  },
  deliver,
});

const reminder = pendingReminderEmailHandler({
  authenticate: verifyCaller,
  async prepare(token, target) {
    return await userRpc(token, 'prepare_pending_reminder', { target });
  },
  async complete(token, target, eventKey, outcome) {
    return await userRpc(token, 'complete_pending_reminder', {
      target,
      p_event_key: eventKey,
      outcome,
    });
  },
  deliver,
});

// The private cron worker authenticates with its dedicated bearer token. Every
// other request is a signed-in reviewer and runs under their own JWT.
const handler = async (req: Request): Promise<Response> => {
  const authorization = (req.headers.get('authorization') ?? '').trim();
  if (workerToken.length >= 32 && authorization === `Bearer ${workerToken}`) {
    return await worker(req);
  }
  return await reminder(req);
};

Deno.serve(
  withCorsPolicy(handler, {
    allowedOrigins: () => parseAllowedOrigins(Deno.env.get('ALLOWED_APP_ORIGINS')),
  })
);
