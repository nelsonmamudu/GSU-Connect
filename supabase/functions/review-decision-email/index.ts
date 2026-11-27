import {
  reviewDecisionEmailHandler,
  type ReviewDecisionMail,
} from './handler.ts';

const url = (Deno.env.get('SUPABASE_URL') ?? '').replace(/\/$/, '');
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

async function rpc(name: string, args: Record<string, unknown>) {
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

const handler = reviewDecisionEmailHandler({
  workerToken: Deno.env.get('REVIEW_DECISION_WORKER_SECRET') ?? '',
  async claim(limit: number) {
    return await rpc('claim_review_decision_emails', { p_limit: limit });
  },
  async complete(jobId, outcome, failureCode) {
    return await rpc('complete_review_decision_email', {
      p_job_id: jobId,
      p_outcome: outcome,
      p_failure_code: failureCode ?? null,
    });
  },
  deliver,
});

Deno.serve(handler);
