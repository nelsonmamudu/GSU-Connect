// POST /api/plus/webhook
// Paystack webhook. The signature is verified over the exact raw body on every
// call. An invalid or missing signature is refused before any row is touched.
import {
  handlePaystackEvent,
  jsonResponse,
  serverConfig,
  verifyPaystackSignature,
  webhookSignatureHeader,
} from '../../_lib/plus.js';

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== 'POST') return jsonResponse(405, { error: 'Method not allowed' });

  const { paystackSecret } = serverConfig(env);
  if (!paystackSecret) return jsonResponse(503, { error: 'Webhook is not configured' });

  const rawBody = await request.text();
  const signature = webhookSignatureHeader(request);
  if (!verifyPaystackSignature(paystackSecret, rawBody, signature)) {
    return jsonResponse(401, { error: 'Invalid signature' });
  }

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return jsonResponse(400, { error: 'Invalid JSON body' });
  }
  if (!event || typeof event !== 'object') return jsonResponse(400, { error: 'Invalid event' });

  try {
    const result = await handlePaystackEvent(env, event);
    if (result.ok === false && result.reason === 'invalid_event') {
      return jsonResponse(400, { error: 'Invalid event' });
    }
    return jsonResponse(200, { received: true });
  } catch {
    // Paystack retries non-2xx responses. Let it retry a storage failure, but
    // never include a secret or a stack in the body.
    console.error(JSON.stringify({ stage: 'plus_webhook', event: typeof event.event === 'string' ? event.event : 'unknown' }));
    return jsonResponse(500, { error: 'Could not record the event' });
  }
}
