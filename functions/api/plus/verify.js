// POST /api/plus/verify
// Checks a Paystack transaction for the signed-in student and records the
// subscription and receipt. The amount, plan and student must match the
// reference stored by initialize.
import {
  corsHeaders,
  jsonResponse,
  paystackKeyProblem,
  paystackRequest,
  planFor,
  preflight,
  readJson,
  recordSuccessfulPayment,
  markPaymentFailed,
  requireUser,
  serverConfig,
  supabaseRest,
} from '../../_lib/plus.js';

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method === 'OPTIONS') return preflight(request, env);
  if (request.method !== 'POST') return jsonResponse(405, { error: 'Method not allowed' }, corsHeaders(request, env));
  const headers = corsHeaders(request, env);

  const keyProblem = paystackKeyProblem(env);
  if (keyProblem) return jsonResponse(503, { error: 'Payments are temporarily unavailable' }, headers);

  const session = await requireUser(request, env);
  if (!session.ok) return jsonResponse(session.status, { error: session.error }, headers);
  const { supabaseUrl, serviceKey } = serverConfig(env);
  if (!supabaseUrl || !serviceKey) return jsonResponse(503, { error: 'Payments are temporarily unavailable' }, headers);

  const body = await readJson(request);
  if (!body) return jsonResponse(400, { error: 'Invalid JSON body' }, headers);
  const reference = typeof body.reference === 'string' ? body.reference.trim() : '';
  if (!reference || reference.length > 120) {
    return jsonResponse(400, { error: 'A payment reference is required' }, headers);
  }

  let payment;
  try {
    const rows = await supabaseRest(env, `gsu_plus_payments?select=*&paystack_reference=eq.${encodeURIComponent(reference)}&limit=1`);
    payment = Array.isArray(rows) ? rows[0] : null;
  } catch {
    return jsonResponse(503, { error: 'Could not check your payment. Try again.' }, headers);
  }
  if (!payment) return jsonResponse(404, { error: 'Payment not found' }, headers);
  if (payment.user_id !== session.user.id) return jsonResponse(403, { error: 'Payment not found' }, headers);

  const plan = planFor(payment.plan);
  if (!plan) return jsonResponse(400, { error: 'Unknown plan' }, headers);

  const result = await paystackRequest(env, `/transaction/verify/${encodeURIComponent(reference)}`).catch(() => null);
  if (!result || !result.ok || !result.data || result.data.status !== true || !result.data.data) {
    return jsonResponse(502, { error: 'Could not check your payment. Try again.' }, headers);
  }
  const data = result.data.data;
  const meta = data.metadata && typeof data.metadata === 'object' ? data.metadata : {};
  const metaUser = typeof meta.user_id === 'string' ? meta.user_id : '';
  const metaPlan = planFor(meta.plan)?.id || '';

  if (data.status === 'success') {
    if (metaUser !== session.user.id || metaPlan !== plan.id) {
      return jsonResponse(400, { error: 'Payment details do not match' }, headers);
    }
    if (Number(data.amount) !== plan.amountKobo || (data.currency && data.currency !== 'NGN')) {
      return jsonResponse(400, { error: 'Payment amount does not match' }, headers);
    }
    let recorded;
    try {
      recorded = await recordSuccessfulPayment(env, {
        reference,
        userId: session.user.id,
        plan: plan.id,
        amountKobo: data.amount,
        channel: data.channel || null,
        cardLast4: data.authorization && typeof data.authorization.last4 === 'string'
          ? data.authorization.last4
          : null,
        email: data.customer?.email || payment.receipt_email || null,
        customerCode: data.customer?.customer_code || null,
        subscriptionCode: data.subscription_code || null,
        emailToken: data.authorization?.email_token || null,
        paidAt: data.paid_at || data.paidAt || new Date(),
        event: 'verify',
      });
    } catch {
      return jsonResponse(502, { error: 'Could not save your payment. Try again.' }, headers);
    }
    return jsonResponse(200, {
      status: 'success',
      reference,
      subscription: recorded.subscription,
      payment: recorded.payment,
    }, headers);
  }

  try {
    await markPaymentFailed(env, { reference, userId: session.user.id, plan: plan.id });
  } catch {
    // The failure is still reported to the client; the webhook will retry the row.
  }
  return jsonResponse(200, { status: 'failed', reference, message: data.gateway_response || 'Payment failed' }, headers);
}
