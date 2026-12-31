import test from 'node:test';
import assert from 'node:assert/strict';
import {
  paystackSignature,
  periodFor,
  renewalPeriod,
  verifyPaystackSignature,
} from '../functions/_lib/plus.js';
import { onRequest as webhook } from '../functions/api/plus/webhook.js';

// Fake keys only. No network, no real Paystack account, no real charge.
const FAKE_SECRET = 'sk_test_fake_gsu_plus_secret';

test('Paystack signature accepts the exact body and rejects every change', () => {
  const body = JSON.stringify({ event: 'charge.success', data: { reference: 'ref-1', amount: 50000 } });
  const signature = paystackSignature(FAKE_SECRET, body);
  assert.match(signature, /^[a-f0-9]{128}$/);
  assert.equal(verifyPaystackSignature(FAKE_SECRET, body, signature), true);
  assert.equal(verifyPaystackSignature(FAKE_SECRET, `${body} `, signature), false, 'changed body must fail');
  assert.equal(verifyPaystackSignature('sk_test_other', body, signature), false, 'wrong secret must fail');
  assert.equal(verifyPaystackSignature(FAKE_SECRET, body, `${signature.slice(0, -2)}00`), false, 'bad digest must fail');
  assert.equal(verifyPaystackSignature(FAKE_SECRET, body, 'not-a-signature'), false);
  assert.equal(verifyPaystackSignature(FAKE_SECRET, body, ''), false);
  assert.equal(verifyPaystackSignature('', body, signature), false, 'missing secret must fail');
});

test('webhook refuses a missing or invalid signature before touching the database', async () => {
  const env = { PAYSTACK_SECRET_KEY: FAKE_SECRET };
  const body = JSON.stringify({ event: 'charge.success', data: { reference: 'ref-1' } });

  const noHeader = await webhook({
    request: new Request('https://gsuconnect.com/api/plus/webhook', { method: 'POST', body }),
    env,
  });
  assert.equal(noHeader.status, 401);

  const badHeader = await webhook({
    request: new Request('https://gsuconnect.com/api/plus/webhook', {
      method: 'POST',
      body,
      headers: { 'x-paystack-signature': paystackSignature('sk_test_wrong', body) },
    }),
    env,
  });
  assert.equal(badHeader.status, 401);
});

test('webhook accepts a valid signature over the raw body', async () => {
  const env = { PAYSTACK_SECRET_KEY: FAKE_SECRET };
  const body = JSON.stringify({ event: 'subscription.create', data: { reference: 'ref-1' } });
  const response = await webhook({
    request: new Request('https://gsuconnect.com/api/plus/webhook', {
      method: 'POST',
      body,
      headers: { 'x-paystack-signature': paystackSignature(FAKE_SECRET, body) },
    }),
    env,
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { received: true });
});

test('webhook rejects non-POST methods', async () => {
  const response = await webhook({
    request: new Request('https://gsuconnect.com/api/plus/webhook', { method: 'GET' }),
    env: { PAYSTACK_SECRET_KEY: FAKE_SECRET },
  });
  assert.equal(response.status, 405);
});

test('server periods match the client rule: same date next month or year', () => {
  const start = new Date('2026-12-21T12:00:00.000Z');
  assert.equal(periodFor('monthly', start).end.toISOString(), '2027-01-21T12:00:00.000Z');
  assert.equal(periodFor('yearly', start).end.toISOString(), '2027-12-21T12:00:00.000Z');
  assert.equal(periodFor('monthly', new Date('2026-01-31T09:00:00.000Z')).end.toISOString(), '2026-02-28T09:00:00.000Z');
  assert.equal(
    renewalPeriod('monthly', new Date('2027-01-21T12:00:00.000Z'), new Date('2027-01-20T12:00:00.000Z')).end.toISOString(),
    '2027-02-21T12:00:00.000Z',
  );
});
