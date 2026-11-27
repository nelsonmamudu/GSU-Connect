import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  reviewDecisionCopy,
  reviewDecisionEmailHandler,
  reviewDecisionHtml,
} from '../supabase/functions/review-decision-email/handler';

const approvedText = "Hi Amina, good news: your GSU Connect account has been approved. Open the app and sign in with your matric number to join your class groups and read official notices. For your privacy, the verification document you uploaded is scheduled for deletion within 24 hours. Questions? Write to support@gsuconnect.com. — GSU Connect. Independent and student-built; not an official GSU service.";
const rejectedText = "Hi Musa, a reviewer couldn’t approve your registration yet. Open the app to see the reason and send replacement proof. You can also correct your department and level, then resubmit. Think this is a mistake? Write to support@gsuconnect.com. — GSU Connect. Independent and student-built; not an official GSU service.";
const workerToken = 'review-worker-test-token-1234567890';

function job(overrides = {}) {
  return {
    job_id: 1,
    event_key: '11111111-1111-4111-8111-111111111111',
    decision: 'approved',
    recovery_email: 'saved@example.com',
    first_name: 'Amina',
    login_label: 'matric number',
    attempt_no: 1,
    ...overrides,
  };
}

function harness(jobs, delivery = { ok: true, status: 201 }, completion = {}) {
  const delivered = [];
  const completed = [];
  const handler = reviewDecisionEmailHandler({
    workerToken,
    claim: async limit => {
      assert.equal(limit, 25);
      return { data: jobs, error: null };
    },
    complete: async (jobId, outcome, failureCode) => {
      completed.push({ jobId, outcome, failureCode });
      const data = completion[outcome] ?? (outcome === 'failed' ? 'retry' : outcome);
      return { data, error: null };
    },
    deliver: async mail => {
      delivered.push(mail);
      return delivery;
    },
  });
  const post = () => handler(new Request('https://worker.example', {
    method: 'POST',
    headers: { Authorization: `Bearer ${workerToken}` },
    body: '{}',
  }));
  return { handler, post, delivered, completed };
}

test('decision copy is exact, contains no review reason, and HTML has one green app button plus dark-mode support', () => {
  assert.deepEqual(reviewDecisionCopy('approved', 'Amina', 'matric number'), {
    subject: 'You’re approved on GSU Connect',
    text: approvedText,
  });
  assert.deepEqual(reviewDecisionCopy('rejected', 'Musa', 'staff ID'), {
    subject: 'An update on your GSU Connect registration',
    text: rejectedText,
  });
  const html = reviewDecisionHtml(rejectedText);
  assert.match(html, /prefers-color-scheme:\s*dark/);
  assert.match(html, /href="https:\/\/gsuconnect\.com"/);
  assert.equal((html.match(/Open GSU Connect/g) ?? []).length, 1);
  assert.doesNotMatch(html, /rejection_reason|id_card_path|document path|reviewer name/i);
});

test('approved and rejected jobs send to only the saved recovery inbox and complete once', async () => {
  const { post, delivered, completed } = harness([
    job(),
    job({
      job_id: 2,
      event_key: '22222222-2222-4222-8222-222222222222',
      decision: 'rejected',
      recovery_email: 'other@example.com',
      first_name: 'Musa Other Names',
      login_label: 'staff ID',
    }),
  ]);
  const res = await post();
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { processed: 2, sent: 2, skipped: 0, retryScheduled: 0, failed: 0 });
  assert.deepEqual(delivered.map(mail => mail.to), ['saved@example.com', 'other@example.com']);
  assert.deepEqual(delivered.map(mail => mail.idempotencyKey), [
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
  ]);
  assert.equal(delivered[0].textContent, approvedText);
  assert.equal(delivered[1].textContent, rejectedText);
  assert.deepEqual(completed, [
    { jobId: 1, outcome: 'sent', failureCode: undefined },
    { jobId: 2, outcome: 'sent', failureCode: undefined },
  ]);
});

test('missing recovery email skips silently and is counted without calling the provider', async () => {
  const { post, delivered, completed } = harness([job({ recovery_email: null })]);
  const res = await post();
  assert.deepEqual(await res.json(), { processed: 1, sent: 0, skipped: 1, retryScheduled: 0, failed: 0 });
  assert.equal(delivered.length, 0);
  assert.deepEqual(completed, [{ jobId: 1, outcome: 'skipped', failureCode: undefined }]);
});

test('provider failure records a generic retry/final failure and never returns or logs an address', async t => {
  const logs = [];
  t.mock.method(console, 'error', value => logs.push(String(value)));
  const retry = harness([job()], { ok: false, status: 503 });
  const retryRes = await retry.post();
  assert.deepEqual(await retryRes.json(), { processed: 1, sent: 0, skipped: 0, retryScheduled: 1, failed: 0 });
  assert.deepEqual(retry.completed, [{ jobId: 1, outcome: 'failed', failureCode: 'provider_5xx' }]);

  const terminal = harness([job({ attempt_no: 4 })], { ok: false, status: 429 }, { failed: 'failed' });
  const terminalRes = await terminal.post();
  const terminalBody = await terminalRes.json();
  assert.deepEqual(terminalBody, { processed: 1, sent: 0, skipped: 0, retryScheduled: 0, failed: 1 });
  assert.deepEqual(terminal.completed, [{ jobId: 1, outcome: 'failed', failureCode: 'provider_429' }]);
  assert.doesNotMatch(JSON.stringify(terminalBody), /@/);
  assert.doesNotMatch(logs.join('\n'), /saved@example\.com/);
});

test('worker is POST-only, bearer-protected, and the provider request carries the stable idempotency key', async () => {
  const { handler } = harness([]);
  assert.equal((await handler(new Request('https://worker.example'))).status, 405);
  assert.equal((await handler(new Request('https://worker.example', { method: 'POST' }))).status, 401);
  const source = readFileSync(new URL('../supabase/functions/review-decision-email/index.ts', import.meta.url), 'utf8');
  assert.match(source, /headers:\s*\{ idempotencyKey: mail\.idempotencyKey \}/);
  assert.match(source, /body\.code === 'duplicate_parameter'/);
  assert.match(source, /rest\/v1\/rpc\/\$\{name\}/);
  assert.match(source, /Authorization: `Bearer \$\{serviceKey\}`/);
  assert.doesNotMatch(source, /jsr:/, 'deployment must not require runtime module resolution');
  assert.doesNotMatch(source, /console\.(?:log|error)\([^\n]*(?:mail\.to|recovery_email)/);
});
