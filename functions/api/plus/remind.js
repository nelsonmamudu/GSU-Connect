// POST /api/plus/remind
// Daily cron: email the renewal reminder 3 days before a plan renews.
// Protected by CRON_SECRET, the same secret the proof cleanup worker uses.
import {
  jsonResponse,
  REMINDER_DAYS_BEFORE,
  sendEmail,
  serverConfig,
  supabaseRest,
} from '../../_lib/plus.js';

const DAY = 86_400_000;

function bearerOk(request, env) {
  const secret = (env.CRON_SECRET || '').trim();
  if (!secret) return false;
  const header = request.headers.get('authorization') || '';
  return header === `Bearer ${secret}`;
}

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== 'POST' && request.method !== 'GET') {
    return jsonResponse(405, { error: 'Method not allowed' });
  }
  if (!bearerOk(request, env)) return jsonResponse(401, { error: 'Unauthorized' });
  const { supabaseUrl, serviceKey } = serverConfig(env);
  if (!supabaseUrl || !serviceKey) return jsonResponse(503, { error: 'Server not configured' });

  const now = new Date();
  const from = new Date(now.getTime() + (REMINDER_DAYS_BEFORE - 0.5) * DAY).toISOString();
  const to = new Date(now.getTime() + (REMINDER_DAYS_BEFORE + 0.5) * DAY).toISOString();
  let rows;
  try {
    rows = await supabaseRest(env, `gsu_plus_subscriptions?select=*&status=eq.active&current_period_end=gte.${encodeURIComponent(from)}&current_period_end=lte.${encodeURIComponent(to)}&reminder_sent_at=is.null&limit=200`);
  } catch {
    return jsonResponse(503, { error: 'Could not load renewals' });
  }

  let sent = 0;
  let skipped = 0;
  for (const row of Array.isArray(rows) ? rows : []) {
    let email = '';
    try {
      const payments = await supabaseRest(env, `gsu_plus_payments?select=receipt_email&user_id=eq.${encodeURIComponent(row.user_id)}&status=eq.success&receipt_email=not.is.null&order=paid_at.desc&limit=1`);
      email = Array.isArray(payments) && payments[0]?.receipt_email ? payments[0].receipt_email : '';
    } catch {
      email = '';
    }
    if (!email) {
      skipped += 1;
      continue;
    }
    const renews = new Date(row.current_period_end);
    const renewsLabel = renews.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    const result = await sendEmail(env, {
      to: email,
      subject: 'GSU Connect Plus renews in 3 days',
      text: `Your GSU Connect Plus plan renews on ${renewsLabel} for ${row.plan === 'yearly' ? '₦4,500 a year' : '₦500 a month'}.\n\nNothing to do to keep Plus. To change your card or cancel, open Settings → GSU Connect Plus. If a payment fails, Plus stays on for 5 days.`,
    });
    if (result.sent) {
      sent += 1;
      try {
        await supabaseRest(env, `gsu_plus_subscriptions?id=eq.${encodeURIComponent(row.id)}`, {
          method: 'PATCH',
          body: { reminder_sent_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        });
      } catch {
        // The next run may try again; a duplicate reminder is better than none.
      }
    } else {
      skipped += 1;
    }
  }

  return jsonResponse(200, { checked: Array.isArray(rows) ? rows.length : 0, sent, skipped });
}
