// POST /api/plus/cancel
// Student actions on their own plan: cancel at period end, pause for a month, or resume.
// Cancelling keeps Plus until the end of the paid month. Pausing stops the next
// payment and still keeps Plus until the current period ends.
import {
  addMonthsSameDate,
  corsHeaders,
  jsonResponse,
  paystackRequest,
  preflight,
  readJson,
  requireUser,
  serverConfig,
  supabaseRest,
} from '../../_lib/plus.js';

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method === 'OPTIONS') return preflight(request, env);
  if (request.method !== 'POST') return jsonResponse(405, { error: 'Method not allowed' }, corsHeaders(request, env));
  const headers = corsHeaders(request, env);

  const session = await requireUser(request, env);
  if (!session.ok) return jsonResponse(session.status, { error: session.error }, headers);
  const { supabaseUrl, serviceKey } = serverConfig(env);
  if (!supabaseUrl || !serviceKey) return jsonResponse(503, { error: 'Payments are temporarily unavailable' }, headers);

  const body = await readJson(request);
  if (!body) return jsonResponse(400, { error: 'Invalid JSON body' }, headers);
  const action = typeof body.action === 'string' ? body.action : 'cancel';
  if (!['cancel', 'pause', 'resume'].includes(action)) {
    return jsonResponse(400, { error: 'Choose cancel, pause or resume' }, headers);
  }

  let existing;
  try {
    const rows = await supabaseRest(env, `gsu_plus_subscriptions?select=*&user_id=eq.${encodeURIComponent(session.user.id)}&limit=1`);
    existing = Array.isArray(rows) ? rows[0] : null;
  } catch {
    return jsonResponse(503, { error: 'Could not load your plan. Try again.' }, headers);
  }
  if (!existing) return jsonResponse(404, { error: 'You are not on GSU Connect Plus' }, headers);

  const now = new Date();
  const patch = { updated_at: now.toISOString() };
  if (action === 'cancel') {
    patch.status = 'cancelled';
    patch.cancelled_at = now.toISOString();
    patch.pause_ends_at = null;
  } else if (action === 'pause') {
    patch.status = 'paused';
    patch.pause_ends_at = addMonthsSameDate(now, 1).toISOString();
    patch.cancelled_at = null;
  } else {
    patch.status = 'active';
    patch.pause_ends_at = null;
    patch.cancelled_at = null;
    patch.grace_until = null;
  }

  // Stop Paystack from charging again when a subscription code exists. A failure
  // here does not hide the student's choice, which is stored in our own row.
  if ((action === 'cancel' || action === 'pause') && existing.paystack_subscription_code && env.PAYSTACK_SECRET_KEY) {
    try {
      await paystackRequest(env, '/subscription/disable', {
        method: 'POST',
        body: {
          code: existing.paystack_subscription_code,
          token: existing.paystack_email_token || '',
        },
      });
    } catch {
      // Logged without secrets. The subscription row still records the choice.
      console.error(JSON.stringify({ stage: 'plus_cancel', action, result: 'paystack_disable_failed' }));
    }
  }

  try {
    const rows = await supabaseRest(env, `gsu_plus_subscriptions?id=eq.${encodeURIComponent(existing.id)}`, {
      method: 'PATCH',
      body: patch,
      prefer: 'return=representation',
    });
    const subscription = Array.isArray(rows) ? rows[0] : existing;
    return jsonResponse(200, { status: action === 'cancel' ? 'cancelled' : action === 'pause' ? 'paused' : 'active', subscription }, headers);
  } catch {
    return jsonResponse(503, { error: 'Could not update your plan. Try again.' }, headers);
  }
}
