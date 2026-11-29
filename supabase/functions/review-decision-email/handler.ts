export interface ReviewDecisionEmailJob {
  job_id: number;
  event_key: string;
  decision: 'approved' | 'rejected';
  recovery_email: string | null;
  first_name: string;
  login_label: 'matric number' | 'staff ID';
  attempt_no: number;
}

export interface ReviewDecisionMail {
  to: string;
  subject: string;
  textContent: string;
  htmlContent: string;
  idempotencyKey: string;
}

interface Dependencies {
  workerToken: string;
  claim(limit: number): Promise<{ data: unknown; error: { message?: string } | null }>;
  complete(
    jobId: number,
    outcome: 'sent' | 'skipped' | 'failed',
    failureCode?: string
  ): Promise<{ data: unknown; error: { message?: string } | null }>;
  deliver(mail: ReviewDecisionMail): Promise<{ ok: boolean; status?: number }>;
}

const responseHeaders = {
  'Cache-Control': 'no-store',
  'Content-Type': 'application/json',
};

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: responseHeaders });

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function safeFirstName(value: unknown): string {
  if (typeof value !== 'string') return 'there';
  const first = value.trim().split(/\s+/)[0]?.slice(0, 60) ?? '';
  const safe = first.replace(/[^\p{L}\p{M}'’\-]/gu, '');
  return safe || 'there';
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function reviewDecisionCopy(
  decision: 'approved' | 'rejected',
  firstName: string,
  loginLabel: 'matric number' | 'staff ID'
): { subject: string; text: string } {
  if (decision === 'approved') {
    return {
      subject: 'You’re approved on GSU Connect',
      text: `Hi ${firstName}, good news: your GSU Connect account has been approved. Open the app and sign in with your ${loginLabel} to join your class groups and read official notices. For your privacy, the verification document you uploaded is scheduled for deletion within 24 hours. Questions? Write to support@gsuconnect.com. — GSU Connect. Independent and student-built; not an official GSU service.`,
    };
  }
  return {
    subject: 'An update on your GSU Connect registration',
    text: `Hi ${firstName}, a reviewer couldn’t approve your registration yet. Open the app to see the reason and send replacement proof. You can also correct your department and level, then resubmit. Think this is a mistake? Write to support@gsuconnect.com. — GSU Connect. Independent and student-built; not an official GSU service.`,
  };
}

export function reviewDecisionHtml(text: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<style>
  :root { color-scheme: light dark; supported-color-schemes: light dark; }
  body, .page { background:#f3f7f4 !important; color:#0b1f17 !important; }
  .card { background:#ffffff !important; border-color:#dce7e0 !important; }
  .copy { color:#243c31 !important; }
  @media (prefers-color-scheme: dark) {
    body, .page { background:#0a1410 !important; color:#e9f6ee !important; }
    .card { background:#12241b !important; border-color:#2a4035 !important; }
    .copy { color:#d8e9df !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:#f3f7f4;color:#0b1f17;font-family:Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="page" style="width:100%;background:#f3f7f4">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="card" style="width:100%;max-width:560px;background:#ffffff;border:1px solid #dce7e0;border-radius:20px">
<tr><td style="padding:28px 24px">
<p class="copy" style="margin:0;color:#243c31;font-size:16px;line-height:1.65">${escapeHtml(text)}</p>
<p style="margin:24px 0 0;text-align:center"><a href="https://gsuconnect.com" style="display:inline-block;background:#0f7a50;color:#ffffff;text-decoration:none;font-weight:700;padding:13px 22px;border-radius:999px">Open GSU Connect</a></p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function parseJobs(value: unknown): ReviewDecisionEmailJob[] {
  if (!Array.isArray(value)) return [];
  return value.filter((row): row is ReviewDecisionEmailJob => {
    if (!row || typeof row !== 'object') return false;
    const job = row as Partial<ReviewDecisionEmailJob>;
    return Number.isSafeInteger(job.job_id) &&
      typeof job.event_key === 'string' && UUID_RE.test(job.event_key) &&
      (job.decision === 'approved' || job.decision === 'rejected') &&
      (job.recovery_email === null || typeof job.recovery_email === 'string') &&
      typeof job.first_name === 'string' &&
      (job.login_label === 'matric number' || job.login_label === 'staff ID') &&
      Number.isSafeInteger(job.attempt_no);
  });
}

function failureCode(status?: number): string {
  if (!status) return 'network';
  if (status === 429) return 'provider_429';
  if (status >= 500) return 'provider_5xx';
  return 'provider_rejected';
}

/**
 * No request data selects an account or recipient. A caller can only ask the
 * worker to drain database-authorized jobs; claim/complete remain service-role
 * RPCs. The dedicated bearer is read from Edge secrets and Supabase Vault, and
 * the cron command itself contains neither it nor a destination address.
 */
export function reviewDecisionEmailHandler(deps: Dependencies) {
  return async (req: Request): Promise<Response> => {
    if (req.method !== 'POST') return json(405, { error: 'Method not allowed.' });
    const expectedToken = deps.workerToken.trim();
    if (
      expectedToken.length < 32 ||
      req.headers.get('authorization') !== `Bearer ${expectedToken}`
    ) {
      return json(401, { error: 'Unauthorized.' });
    }
    const size = Number(req.headers.get('content-length') || '0');
    if (Number.isFinite(size) && size > 256) return json(413, { error: 'Payload too large.' });

    let claimed: { data: unknown; error: { message?: string } | null };
    try {
      claimed = await deps.claim(25);
    } catch {
      console.error(JSON.stringify({ stage: 'claim', kind: 'network' }));
      return json(503, { error: 'Worker unavailable.' });
    }
    if (claimed.error) {
      console.error(JSON.stringify({ stage: 'claim', kind: 'rpc' }));
      return json(503, { error: 'Worker unavailable.' });
    }

    const jobs = parseJobs(claimed.data);
    const counts = { processed: 0, sent: 0, skipped: 0, retryScheduled: 0, failed: 0 };

    for (const job of jobs) {
      counts.processed += 1;
      if (!job.recovery_email || !EMAIL_RE.test(job.recovery_email)) {
        const done = await deps.complete(job.job_id, 'skipped');
        if (!done.error && done.data === 'skipped') counts.skipped += 1;
        else console.error(JSON.stringify({ stage: 'complete', kind: 'rpc' }));
        continue;
      }

      const firstName = safeFirstName(job.first_name);
      const copy = reviewDecisionCopy(job.decision, firstName, job.login_label);
      let delivery: { ok: boolean; status?: number };
      try {
        delivery = await deps.deliver({
          to: job.recovery_email,
          subject: copy.subject,
          textContent: copy.text,
          htmlContent: reviewDecisionHtml(copy.text),
          idempotencyKey: job.event_key,
        });
      } catch {
        delivery = { ok: false };
      }

      if (delivery.ok) {
        const done = await deps.complete(job.job_id, 'sent');
        if (!done.error && done.data === 'sent') counts.sent += 1;
        else console.error(JSON.stringify({ stage: 'complete', kind: 'rpc' }));
        continue;
      }

      const done = await deps.complete(job.job_id, 'failed', failureCode(delivery.status));
      if (!done.error && done.data === 'retry') counts.retryScheduled += 1;
      else if (!done.error && done.data === 'failed') counts.failed += 1;
      else console.error(JSON.stringify({ stage: 'complete', kind: 'rpc' }));
    }

    return json(200, counts);
  };
}
