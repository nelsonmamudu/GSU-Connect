import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  pendingReminderCopy,
  pendingReminderEmailHandler,
  reviewDecisionHtml,
} from '../supabase/functions/review-decision-email/handler';

const TARGET = '11111111-1111-4111-8111-111111111111';
const EVENT = '22222222-2222-4222-8222-222222222222';
const TOKEN = 'reviewer-user-jwt';

function harness(overrides = {}) {
  const calls = { prepared: [], completed: [], delivered: [] };
  const handler = pendingReminderEmailHandler({
    authenticate: async token => token === TOKEN,
    prepare: async (token, target) => {
      calls.prepared.push({ token, target });
      return {
        data: [{ event_key: EVENT, recovery_email: 'amina.recovery@example.com', first_name: 'Amina Bello' }],
        error: null,
      };
    },
    complete: async (token, target, key, outcome) => {
      calls.completed.push({ token, target, key, outcome });
      return { data: outcome === 'sent' ? '2026-12-24T10:00:00.000Z' : null, error: null };
    },
    deliver: async mail => {
      calls.delivered.push(mail);
      return { ok: true, status: 201 };
    },
    ...overrides,
  });
  const post = (body = { target: TARGET }, token = TOKEN) =>
    handler(new Request('https://worker.example', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: JSON.stringify(body),
    }));
  return { handler, post, calls };
}

test('reminder copy names the applicant and reuses the shared HTML shell', () => {
  const copy = pendingReminderCopy('Amina');
  assert.equal(copy.subject, 'Reminder: finish your GSU Connect sign-up');
  assert.match(copy.text, /^Hi Amina, your GSU Connect sign-up is still waiting for review\./);
  assert.match(copy.text, /support@gsuconnect\.com/);
  assert.match(copy.text, /not an official GSU service/);
  const html = reviewDecisionHtml(copy.text);
  assert.match(html, /prefers-color-scheme:\s*dark/);
  assert.equal((html.match(/Open GSU Connect/g) ?? []).length, 1);
});

test('reminder endpoint is POST-only, needs a caller token, a valid target and a verified caller', async () => {
  const { handler, post, calls } = harness();
  assert.equal((await handler(new Request('https://worker.example'))).status, 405);
  assert.equal((await post({ target: TARGET }, '')).status, 401);
  assert.equal((await post({ target: 'not-a-uuid' })).status, 400);
  const badToken = await post({ target: TARGET }, 'wrong-token');
  assert.equal(badToken.status, 401);
  assert.equal(calls.prepared.length, 0);
  assert.equal(calls.delivered.length, 0);
});

test('successful reminder sends through Brevo once with the reservation idempotency key and records sent', async () => {
  const { post, calls } = harness();
  const res = await post();
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, sent_at: '2026-12-24T10:00:00.000Z' });
  assert.deepEqual(calls.prepared, [{ token: TOKEN, target: TARGET }]);
  assert.equal(calls.delivered.length, 1);
  const mail = calls.delivered[0];
  assert.equal(mail.to, 'amina.recovery@example.com');
  assert.equal(mail.idempotencyKey, EVENT);
  assert.equal(mail.subject, 'Reminder: finish your GSU Connect sign-up');
  assert.match(mail.textContent, /^Hi Amina,/);
  assert.equal(mail.htmlContent, reviewDecisionHtml(mail.textContent));
  assert.deepEqual(calls.completed, [{ token: TOKEN, target: TARGET, key: EVENT, outcome: 'sent' }]);
});

test('server-side refusal messages map to plain-language failures and send nothing', async () => {
  const cases = [
    ['Active approved session required', 403, 'Your session is not active. Sign in again.'],
    ['You cannot review this applicant', 403, 'You cannot review this applicant.'],
    ['That applicant is no longer pending', 409, 'That applicant is no longer pending.'],
    ['Already reminded in the last 20 hours', 429, 'Already reminded in the last 20 hours.'],
    ['A reminder is already being sent. Wait a moment and try again.', 429, 'A reminder is already being sent. Wait a moment and try again.'],
    ['No recovery email on file', 422, 'No recovery email on file.'],
  ];
  for (const [message, status, error] of cases) {
    const { post, calls } = harness({
      prepare: async () => ({ data: null, error: { message } }),
    });
    const res = await post();
    assert.equal(res.status, status, message);
    assert.deepEqual(await res.json(), { error }, message);
    assert.equal(calls.delivered.length, 0, message);
    assert.equal(calls.completed.length, 0, message);
  }
});

test('missing or unusable recovery email releases the reservation and reports not delivered', async () => {
  for (const recovery_email of [null, '', 'not-an-email']) {
    const { post, calls } = harness({
      prepare: async () => ({
        data: [{ event_key: EVENT, recovery_email, first_name: 'Amina' }],
        error: null,
      }),
    });
    const res = await post();
    assert.equal(res.status, 422);
    assert.deepEqual(await res.json(), { error: 'No recovery email on file.' });
    assert.equal(calls.delivered.length, 0);
    assert.deepEqual(calls.completed, [{ token: TOKEN, target: TARGET, key: EVENT, outcome: 'failed' }]);
  }
});

test('provider failure releases the reservation and never reports sent', async () => {
  for (const deliver of [
    async () => ({ ok: false, status: 503 }),
    async () => { throw new Error('network down'); },
  ]) {
    const { post, calls } = harness({ deliver });
    const res = await post();
    assert.equal(res.status, 502);
    assert.deepEqual(await res.json(), { error: 'The email provider did not accept the message. Try again later.' });
    assert.deepEqual(calls.completed, [{ token: TOKEN, target: TARGET, key: EVENT, outcome: 'failed' }]);
  }
});

test('edge index keeps the worker bearer path, Brevo request shape and the caller-JWT path', () => {
  const source = readFileSync(new URL('../supabase/functions/review-decision-email/index.ts', import.meta.url), 'utf8');
  assert.match(source, /headers:\s*\{ idempotencyKey: mail\.idempotencyKey \}/);
  assert.match(source, /sender:\s*\{ email: sender, name: 'GSU Connect' \}/);
  assert.match(source, /prepare_pending_reminder/);
  assert.match(source, /complete_pending_reminder/);
  assert.match(source, /Authorization: `Bearer \$\{token\}`/);
  assert.match(source, /auth\/v1\/user/);
  assert.doesNotMatch(source, /jsr:/);
});
