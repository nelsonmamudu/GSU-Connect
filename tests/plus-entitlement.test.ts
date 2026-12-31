import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLUS_GRACE_DAYS,
  PLUS_PLANS,
  PLUS_SHIELDS_PER_MONTH,
  addMonthsSameDate,
  formatPlusDate,
  monthlyShields,
  periodEndFor,
  resolvePlusEntitlement,
  type PlusSubscription,
} from '../src/lib/plusEntitlement';

const NOW = new Date('2026-12-21T12:00:00.000Z');

function sub(overrides: Partial<PlusSubscription> = {}): PlusSubscription {
  return {
    id: 'sub-1',
    user_id: 'user-1',
    plan: 'monthly',
    status: 'active',
    paystack_reference: 'ref-1',
    current_period_start: '2026-12-21T12:00:00.000Z',
    current_period_end: '2027-01-21T12:00:00.000Z',
    grace_until: null,
    streak_shields_granted: 2,
    ...overrides,
  };
}

test('prices are fixed: 500 naira a month, 4,500 naira a year, in kobo', () => {
  assert.equal(PLUS_PLANS.monthly.amountKobo, 50000);
  assert.equal(PLUS_PLANS.monthly.amountNaira, 500);
  assert.equal(PLUS_PLANS.monthly.label, '₦500 / month');
  assert.equal(PLUS_PLANS.yearly.amountKobo, 450000);
  assert.equal(PLUS_PLANS.yearly.amountNaira, 4500);
  assert.equal(PLUS_PLANS.yearly.label, '₦4,500 / year');
  assert.equal(PLUS_SHIELDS_PER_MONTH, 2);
  assert.equal(PLUS_GRACE_DAYS, 5);
});

test('a free account has no Plus and no shields', () => {
  const entitle = resolvePlusEntitlement(null, NOW);
  assert.equal(entitle.isPlus, false);
  assert.equal(entitle.status, 'free');
  assert.equal(entitle.shieldsAvailable, 0);
  assert.equal(monthlyShields(false), 0);
  assert.equal(monthlyShields(true), 2);
});

test('an active plan has Plus, 2 shields and ends on the stored date', () => {
  const entitle = resolvePlusEntitlement(sub(), NOW);
  assert.equal(entitle.isPlus, true);
  assert.equal(entitle.status, 'active');
  assert.equal(entitle.plan, 'monthly');
  assert.equal(entitle.endsAt, '2027-01-21T12:00:00.000Z');
  assert.equal(entitle.shieldsAvailable, 2);
});

test('a grace plan keeps Plus for 5 days after a failed renewal', () => {
  const graceUntil = new Date(NOW.getTime() + 5 * 86_400_000).toISOString();
  const inside = resolvePlusEntitlement(
    sub({ status: 'grace', current_period_end: '2026-12-20T12:00:00.000Z', grace_until: graceUntil }),
    NOW,
  );
  assert.equal(inside.isPlus, true);
  assert.equal(inside.inGrace, true);
  assert.equal(inside.graceDaysLeft, 5);
  assert.equal(inside.shieldsAvailable, 2);
  const after = resolvePlusEntitlement(
    sub({ status: 'grace', current_period_end: '2026-12-20T12:00:00.000Z', grace_until: graceUntil }),
    new Date(NOW.getTime() + 6 * 86_400_000),
  );
  assert.equal(after.isPlus, false);
  assert.equal(after.status, 'free');
});

test('cancelling keeps Plus until the end of the paid month', () => {
  const before = resolvePlusEntitlement(sub({ status: 'cancelled', cancelled_at: NOW.toISOString() }), NOW);
  assert.equal(before.isPlus, true);
  assert.equal(before.isCancelled, true);
  assert.equal(before.endsAt, '2027-01-21T12:00:00.000Z');
  const after = resolvePlusEntitlement(
    sub({ status: 'cancelled', cancelled_at: NOW.toISOString() }),
    new Date('2027-01-22T12:00:00.000Z'),
  );
  assert.equal(after.isPlus, false);
});

test('pausing keeps Plus until the current period ends and then stops', () => {
  const before = resolvePlusEntitlement(sub({ status: 'paused' }), NOW);
  assert.equal(before.isPlus, true);
  assert.equal(before.isPaused, true);
  const after = resolvePlusEntitlement(sub({ status: 'paused' }), new Date('2027-01-22T12:00:00.000Z'));
  assert.equal(after.isPlus, false);
});

test('renewal keeps the same date next month and next year', () => {
  const jan31 = new Date('2026-01-31T09:00:00.000Z');
  assert.equal(addMonthsSameDate(jan31, 1).toISOString(), '2026-02-28T09:00:00.000Z');
  assert.equal(addMonthsSameDate(new Date('2026-12-21T12:00:00.000Z'), 1).toISOString(), '2027-01-21T12:00:00.000Z');
  assert.equal(periodEndFor('monthly', NOW).toISOString(), '2027-01-21T12:00:00.000Z');
  assert.equal(periodEndFor('yearly', NOW).toISOString(), '2027-12-21T12:00:00.000Z');
  assert.equal(formatPlusDate('2027-01-21T12:00:00.000Z'), '21 Jan');
});
