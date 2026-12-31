// Shared helpers for the GSU Plus Pages Functions.
//
// Every secret is read from the Pages environment (`context.env`). The Paystack
// secret key never leaves the server: the browser receives only the checkout URL
// and (optionally) the public key. Supabase is called with the service key, the
// same key names the Node API routes already use.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const PLUS_PLANS = {
  monthly: { id: 'monthly', amountKobo: 50000, label: '₦500 / month', months: 1 },
  yearly: { id: 'yearly', amountKobo: 450000, label: '₦4,500 / year', months: 12 },
};

export const GRACE_DAYS = 5;
export const SHIELDS_PER_MONTH = 2;
export const REMINDER_DAYS_BEFORE = 3;
export const PAYSTACK_API = 'https://api.paystack.co';
export const DEFAULT_SITE = 'https://gsuconnect.com';

export function planFor(value) {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(PLUS_PLANS, value)
    ? PLUS_PLANS[value]
    : null;
}

/** Add calendar months, keeping the same day where that day exists in the target month. */
export function addMonthsSameDate(value, months) {
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const day = date.getUTCDate();
  const target = new Date(Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth() + months,
    1,
    date.getUTCHours(),
    date.getUTCMinutes(),
    date.getUTCSeconds(),
    date.getUTCMilliseconds(),
  ));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return target;
}

/** The paid period for a new payment: starts now, ends the same date next month or year. */
export function periodFor(plan, start = new Date()) {
  const chosen = planFor(plan);
  if (!chosen) return null;
  const from = start instanceof Date ? start : new Date(start);
  return { start: from, end: addMonthsSameDate(from, chosen.months) };
}

/** Next period for a renewal: continue from the current end when it is still ahead. */
export function renewalPeriod(plan, previousEnd, now = new Date()) {
  const chosen = planFor(plan);
  if (!chosen) return null;
  const base = previousEnd && previousEnd > now ? previousEnd : now;
  return { start: base, end: addMonthsSameDate(base, chosen.months) };
}

export function paystackSignature(secret, rawBody) {
  return createHmac('sha512', String(secret)).update(String(rawBody), 'utf8').digest('hex');
}

/** Verify the `x-paystack-signature` header over the exact raw request body. */
export function verifyPaystackSignature(secret, rawBody, signature) {
  if (!secret || typeof rawBody !== 'string' || !rawBody) return false;
  if (typeof signature !== 'string' || !/^[a-f0-9]{128}$/i.test(signature)) return false;
  const expected = Buffer.from(paystackSignature(secret, rawBody), 'hex');
  const supplied = Buffer.from(signature.toLowerCase(), 'hex');
  if (expected.length !== supplied.length) return false;
  return timingSafeEqual(expected, supplied);
}

export function jsonResponse(status, payload, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

const DEFAULT_ORIGINS = ['https://gsuconnect.com', 'https://www.gsuconnect.com', 'https://localhost', 'capacitor://localhost'];

export function allowedOrigin(request, env = {}) {
  const raw = request?.headers?.get?.('origin') ?? '';
  if (!raw) return null;
  let origin = raw;
  try {
    const parsed = new URL(raw);
    if (parsed.origin === 'null') origin = `${parsed.protocol}//${parsed.host}`;
    else origin = parsed.origin;
  } catch {
    return null;
  }
  const allowed = new Set(DEFAULT_ORIGINS);
  for (const entry of String(env.ALLOWED_APP_ORIGINS || '').split(',')) {
    const value = entry.trim();
    if (value.startsWith('https://')) allowed.add(value.replace(/\/+$/, ''));
  }
  if (allowed.has(origin)) return origin;
  try {
    const parsed = new URL(origin);
    if ((parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') && env.ENVIRONMENT !== 'production') {
      return origin;
    }
  } catch {
    return null;
  }
  return null;
}

export function corsHeaders(request, env = {}, methods = 'POST, OPTIONS') {
  const origin = allowedOrigin(request, env);
  if (!origin) return { Vary: 'Origin' };
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
    'Access-Control-Allow-Methods': methods,
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

export function preflight(request, env, methods = 'POST, OPTIONS') {
  return new Response(null, { status: 204, headers: corsHeaders(request, env, methods) });
}

function trimmed(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function serverConfig(env = {}) {
  const supabaseUrl = (trimmed(env.VITE_SUPABASE_URL) || trimmed(env.SUPABASE_URL)).replace(/\/+$/, '');
  const serviceKey = trimmed(env.GSU_SUPABASE_SECRET_KEY)
    || trimmed(env.SUPABASE_SERVICE_ROLE_KEY)
    || trimmed(env.SUPABASE_SECRET_KEY);
  const paystackSecret = trimmed(env.PAYSTACK_SECRET_KEY);
  const paystackPublic = trimmed(env.PAYSTACK_PUBLIC_KEY);
  return { supabaseUrl, serviceKey, paystackSecret, paystackPublic };
}

export function paystackKeyProblem(env = {}) {
  const { paystackSecret } = serverConfig(env);
  if (!paystackSecret) return 'PAYSTACK_SECRET_KEY is not set';
  // A public key starts with pk_. Refuse an obvious mix-up early.
  if (paystackSecret.startsWith('pk_')) return 'PAYSTACK_SECRET_KEY is a public key';
  return null;
}

export async function requireUser(request, env = {}) {
  const { supabaseUrl, serviceKey } = serverConfig(env);
  if (!supabaseUrl || !serviceKey) {
    return { ok: false, status: 503, error: 'Payments are temporarily unavailable' };
  }
  const header = request?.headers?.get?.('authorization') ?? request?.headers?.get?.('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return { ok: false, status: 401, error: 'Sign in to continue' };
  let response;
  try {
    response = await fetch(`${supabaseUrl}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: serviceKey,
        authorization: `Bearer ${token}`,
      },
    });
  } catch {
    return { ok: false, status: 503, error: 'Could not check your session' };
  }
  if (!response.ok) return { ok: false, status: 401, error: 'Sign in to continue' };
  let user;
  try {
    user = await response.json();
  } catch {
    return { ok: false, status: 401, error: 'Sign in to continue' };
  }
  if (!user || typeof user.id !== 'string' || !user.id) {
    return { ok: false, status: 401, error: 'Sign in to continue' };
  }
  return { ok: true, user };
}

export async function supabaseRest(env, path, { method = 'GET', body, prefer } = {}) {
  const { supabaseUrl, serviceKey } = serverConfig(env);
  if (!supabaseUrl || !serviceKey) throw new Error('Supabase is not configured');
  const headers = {
    apikey: serviceKey,
    authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  };
  if (prefer) headers.Prefer = prefer;
  const response = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    const message = data && typeof data === 'object' && typeof data.message === 'string'
      ? data.message
      : `Supabase returned ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return data;
}

export async function paystackRequest(env, path, { method = 'GET', body } = {}) {
  const { paystackSecret } = serverConfig(env);
  if (!paystackSecret) throw new Error('Paystack is not configured');
  const response = await fetch(`${PAYSTACK_API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${paystackSecret}`,
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  return { ok: response.ok, status: response.status, data };
}

export function callbackUrl(env = {}, origin = null) {
  const base = trimmed(env.APP_URL) || (origin && origin.startsWith('https://gsuconnect.com') ? origin : '') || DEFAULT_SITE;
  return `${base.replace(/\/+$/, '')}/?profile15=plus-pay`;
}

export function makeReference(userId, now = Date.now()) {
  const short = String(userId || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) || 'user';
  const random = Math.random().toString(36).slice(2, 10);
  return `gsuplus_${short}_${now}_${random}`;
}

export async function sendEmail(env, { to, subject, text, html }) {
  const apiKey = trimmed(env.BREVO_API_KEY);
  const sender = trimmed(env.BREVO_SENDER_EMAIL);
  if (!apiKey || !sender || !to) return { sent: false, reason: 'email_not_configured' };
  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { email: sender, name: 'GSU Connect' },
        to: [{ email: to }],
        subject,
        textContent: text,
        ...(html ? { htmlContent: html } : {}),
      }),
    });
    return { sent: response.ok, reason: response.ok ? 'sent' : `status_${response.status}` };
  } catch {
    return { sent: false, reason: 'network_error' };
  }
}

function naira(kobo) {
  return `₦${Math.round(Number(kobo) / 100).toLocaleString('en-NG')}`;
}

function dateLabel(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

async function findSubscription(env, { userId, reference }) {
  if (userId) {
    const rows = await supabaseRest(env, `gsu_plus_subscriptions?select=*&user_id=eq.${encodeURIComponent(userId)}&limit=1`);
    if (Array.isArray(rows) && rows[0]) return rows[0];
  }
  if (reference) {
    const rows = await supabaseRest(env, `gsu_plus_subscriptions?select=*&paystack_reference=eq.${encodeURIComponent(reference)}&limit=1`);
    if (Array.isArray(rows) && rows[0]) return rows[0];
  }
  return null;
}

async function findPayment(env, reference) {
  if (!reference) return null;
  const rows = await supabaseRest(env, `gsu_plus_payments?select=*&paystack_reference=eq.${encodeURIComponent(reference)}&limit=1`);
  return Array.isArray(rows) && rows[0] ? rows[0] : null;
}

export async function recordPendingPayment(env, { userId, plan, reference, email }) {
  const chosen = planFor(plan);
  if (!chosen) throw new Error('Unknown plan');
  const body = {
    user_id: userId,
    paystack_reference: reference,
    plan: chosen.id,
    amount_kobo: chosen.amountKobo,
    currency: 'NGN',
    status: 'pending',
    receipt_email: email || null,
    updated_at: new Date().toISOString(),
  };
  const rows = await supabaseRest(env, 'gsu_plus_payments?on_conflict=paystack_reference', {
    method: 'POST',
    body,
    prefer: 'resolution=merge-duplicates,return=representation',
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function markPaymentFailed(env, { reference, userId, plan }) {
  const now = new Date();
  if (reference) {
    const payment = await findPayment(env, reference);
    if (payment) {
      await supabaseRest(env, `gsu_plus_payments?id=eq.${encodeURIComponent(payment.id)}`, {
        method: 'PATCH',
        body: { status: 'failed', updated_at: now.toISOString() },
      });
    }
  }
  const existing = await findSubscription(env, { userId: userId || null, reference: reference || null });
  if (!existing) return null;
  // A failed renewal keeps Plus for 5 days. A first payment that failed has no
  // subscription row yet, so there is nothing to put into grace.
  if (existing.status === 'active' || existing.status === 'grace') {
    const graceUntil = new Date(now.getTime() + GRACE_DAYS * 86_400_000).toISOString();
    const rows = await supabaseRest(env, `gsu_plus_subscriptions?id=eq.${encodeURIComponent(existing.id)}`, {
      method: 'PATCH',
      body: { status: 'grace', grace_until: graceUntil, updated_at: now.toISOString() },
      prefer: 'return=representation',
    });
    return Array.isArray(rows) ? rows[0] : existing;
  }
  return existing;
}

export async function recordSuccessfulPayment(env, {
  reference,
  userId,
  plan,
  amountKobo,
  channel,
  cardLast4,
  email,
  customerCode,
  subscriptionCode,
  emailToken,
  paidAt,
  event,
}) {
  const chosen = planFor(plan);
  if (!chosen) throw new Error('Unknown plan');
  if (Number(amountKobo) !== chosen.amountKobo) throw new Error('Amount does not match plan');
  const existingPayment = reference ? await findPayment(env, reference) : null;
  if (existingPayment && existingPayment.status === 'success') {
    const sub = await findSubscription(env, { userId: existingPayment.user_id, reference });
    return { subscription: sub, payment: existingPayment, duplicate: true };
  }

  const now = paidAt instanceof Date ? paidAt : new Date(paidAt || Date.now());
  const existing = await findSubscription(env, { userId });
  const isRenewal = Boolean(existing && existing.status !== 'cancelled' && existing.status !== 'paused');
  const previousEnd = existing && existing.current_period_end ? new Date(existing.current_period_end) : null;
  const period = isRenewal
    ? renewalPeriod(chosen.id, previousEnd, now)
    : periodFor(chosen.id, now);

  const paymentRow = {
    user_id: userId,
    paystack_reference: reference,
    plan: chosen.id,
    amount_kobo: chosen.amountKobo,
    currency: 'NGN',
    status: 'success',
    channel: channel || null,
    card_last4: cardLast4 || null,
    receipt_email: email || existingPayment?.receipt_email || null,
    paid_at: now.toISOString(),
    updated_at: new Date().toISOString(),
  };
  const paymentRows = await supabaseRest(env, 'gsu_plus_payments?on_conflict=paystack_reference', {
    method: 'POST',
    body: paymentRow,
    prefer: 'resolution=merge-duplicates,return=representation',
  });
  const payment = Array.isArray(paymentRows) ? paymentRows[0] : paymentRows;

  const subscriptionRow = {
    user_id: userId,
    plan: chosen.id,
    status: 'active',
    paystack_reference: reference,
    paystack_customer_code: customerCode || existing?.paystack_customer_code || null,
    paystack_subscription_code: subscriptionCode || existing?.paystack_subscription_code || null,
    paystack_email_token: emailToken || existing?.paystack_email_token || null,
    payment_method: channel || existing?.payment_method || null,
    card_last4: cardLast4 || existing?.card_last4 || null,
    current_period_start: period.start.toISOString(),
    current_period_end: period.end.toISOString(),
    grace_until: null,
    cancelled_at: null,
    pause_ends_at: null,
    reminder_sent_at: null,
    streak_shields_granted: SHIELDS_PER_MONTH,
    updated_at: new Date().toISOString(),
  };
  const subscriptionRows = await supabaseRest(env, 'gsu_plus_subscriptions?on_conflict=user_id', {
    method: 'POST',
    body: subscriptionRow,
    prefer: 'resolution=merge-duplicates,return=representation',
  });
  const subscription = Array.isArray(subscriptionRows) ? subscriptionRows[0] : subscriptionRows;

  if (payment?.id) {
    const paid = payment.receipt_email
      ? await sendEmail(env, {
          to: payment.receipt_email,
          subject: 'Your GSU Connect Plus receipt',
          text: `Thank you for GSU Connect Plus.\n\nPlan: ${chosen.label}\nAmount: ${naira(chosen.amountKobo)}\nReference: ${reference}\nPaid: ${dateLabel(now)}\nRenews: ${dateLabel(period.end)}\n\nYour receipt is also in Settings. Cancel any time in Settings; Plus stays until the end of the paid period.`,
        })
      : { sent: false, reason: 'no_email' };
    if (paid.sent) {
      await supabaseRest(env, `gsu_plus_payments?id=eq.${encodeURIComponent(payment.id)}`, {
        method: 'PATCH',
        body: { receipt_sent_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      });
    }
    payment.receipt_sent_at = paid.sent ? new Date().toISOString() : payment.receipt_sent_at ?? null;
  }

  return { subscription, payment, duplicate: false, event: event || null };
}

function metadataOf(data) {
  const meta = data && typeof data.metadata === 'object' && data.metadata ? data.metadata : {};
  return typeof meta === 'string' ? {} : meta;
}

/** Handle one verified Paystack webhook event. Never network-unsafe: only reads/upserts its own rows. */
export async function handlePaystackEvent(env, event) {
  const type = event && typeof event.event === 'string' ? event.event : '';
  const data = event && typeof event.data === 'object' && event.data ? event.data : null;
  if (!type || !data) return { ok: false, reason: 'invalid_event' };
  if (type !== 'charge.success' && type !== 'charge.failed' && type !== 'invoice.payment_failed' && type !== 'subscription.not_renew') {
    return { ok: true, ignored: true };
  }
  const reference = typeof data.reference === 'string' ? data.reference : '';
  const meta = metadataOf(data);
  const payment = reference ? await findPayment(env, reference) : null;
  const userId = (typeof meta.user_id === 'string' && meta.user_id)
    || payment?.user_id
    || null;
  const plan = planFor(meta.plan)?.id || (payment && planFor(payment.plan)?.id) || null;

  if (type === 'charge.success') {
    if (!reference || !userId || !plan) return { ok: false, reason: 'missing_metadata' };
    const result = await recordSuccessfulPayment(env, {
      reference,
      userId,
      plan,
      amountKobo: data.amount,
      channel: data.channel || null,
      cardLast4: data.authorization && typeof data.authorization.last4 === 'string'
        ? data.authorization.last4
        : null,
      email: data.customer?.email || payment?.receipt_email || null,
      customerCode: data.customer?.customer_code || null,
      subscriptionCode: data.subscription_code || null,
      emailToken: data.authorization?.email_token || null,
      paidAt: data.paid_at || data.paidAt || new Date(),
      event: type,
    });
    return { ok: true, ...result };
  }

  if (type === 'charge.failed' || type === 'invoice.payment_failed' || type === 'subscription.not_renew') {
    if (!reference && !userId) return { ok: false, reason: 'missing_reference' };
    const subscription = await markPaymentFailed(env, { reference, userId, plan });
    return { ok: true, subscription };
  }

  return { ok: true, ignored: true };
}

export function webhookSignatureHeader(request) {
  const headers = request?.headers;
  if (!headers) return '';
  return headers.get?.('x-paystack-signature') ?? headers.get?.('X-Paystack-Signature') ?? '';
}

/** Read a JSON body from a Pages Function request. Returns null on bad JSON. */
export async function readJson(request) {
  try {
    const text = await request.text();
    if (!text) return {};
    const value = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}
