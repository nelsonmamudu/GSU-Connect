// POST /api/plus/initialize
// Starts a Paystack checkout for GSU Plus. The amount and plan come from the
// server catalogue, never from the request body.
import {
  callbackUrl,
  corsHeaders,
  jsonResponse,
  makeReference,
  paystackKeyProblem,
  paystackRequest,
  planFor,
  preflight,
  readJson,
  recordPendingPayment,
  requireUser,
  allowedOrigin,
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

  const body = await readJson(request);
  if (!body) return jsonResponse(400, { error: 'Invalid JSON body' }, headers);
  const plan = planFor(body.plan);
  if (!plan) return jsonResponse(400, { error: 'Choose the monthly or yearly plan' }, headers);

  const email = typeof session.user.email === 'string' ? session.user.email.trim() : '';
  if (!email) return jsonResponse(400, { error: 'Add an email address to your account first' }, headers);

  const reference = makeReference(session.user.id);
  let pending;
  try {
    pending = await recordPendingPayment(env, {
      userId: session.user.id,
      plan: plan.id,
      reference,
      email,
    });
  } catch {
    return jsonResponse(503, { error: 'Could not start your payment. Try again.' }, headers);
  }

  const planCode = plan.id === 'monthly'
    ? (env.PAYSTACK_PLAN_MONTHLY || '').trim()
    : (env.PAYSTACK_PLAN_YEARLY || '').trim();
  const origin = allowedOrigin(request, env);
  const result = await paystackRequest(env, '/transaction/initialize', {
    method: 'POST',
    body: {
      email,
      amount: plan.amountKobo,
      currency: 'NGN',
      reference,
      callback_url: callbackUrl(env, origin || 'https://gsuconnect.com'),
      channels: ['card', 'bank_transfer'],
      metadata: {
        product: 'gsu_plus',
        user_id: session.user.id,
        plan: plan.id,
      },
      ...(planCode ? { plan: planCode } : {}),
    },
  }).catch(() => null);

  if (!result || !result.ok || !result.data || result.data.status !== true || !result.data.data?.authorization_url) {
    if (pending?.id) {
      try {
        await recordPendingPayment(env, { userId: session.user.id, plan: plan.id, reference, email });
      } catch {
        // The stale pending row is harmless: webhook/verify only marks it success on real payment.
      }
    }
    return jsonResponse(502, { error: 'Paystack could not start the payment. Try again.' }, headers);
  }

  return jsonResponse(200, {
    reference,
    authorization_url: result.data.data.authorization_url,
    access_code: result.data.data.access_code || null,
    plan: plan.id,
    amount: plan.amountKobo,
    public_key: (env.PAYSTACK_PUBLIC_KEY || '').trim() || null,
  }, headers);
}
