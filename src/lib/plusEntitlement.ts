/**
 * GSU Plus plans and the one entitlement rule the whole app reads.
 *
 * Prices never change here by accident: 500 naira a month or 4,500 naira a
 * year. Both plans include 2 streak shields each month. The plan renews on the
 * same date each month (or year). A failed payment adds a 5-day grace period.
 * Cancelling keeps Plus until the end of the paid month. Pausing stops the next
 * payment and also keeps Plus until the end of the current period.
 */
export type PlusPlan = 'monthly' | 'yearly';
export type PlusStatus = 'active' | 'grace' | 'cancelled' | 'paused';

export interface PlusSubscription {
  id: string;
  user_id: string;
  plan: PlusPlan;
  status: PlusStatus;
  paystack_reference: string | null;
  paystack_customer_code?: string | null;
  paystack_subscription_code?: string | null;
  payment_method?: string | null;
  card_last4?: string | null;
  current_period_start: string;
  current_period_end: string;
  grace_until: string | null;
  cancelled_at?: string | null;
  pause_ends_at?: string | null;
  reminder_sent_at?: string | null;
  streak_shields_granted: number;
  created_at?: string;
  updated_at?: string;
}

export interface PlusPayment {
  id: string;
  user_id: string;
  paystack_reference: string;
  plan: PlusPlan;
  amount_kobo: number;
  currency: string;
  status: 'pending' | 'success' | 'failed';
  channel: string | null;
  card_last4: string | null;
  receipt_email: string | null;
  receipt_sent_at: string | null;
  paid_at: string | null;
  created_at: string;
}

export const PLUS_PLANS: Record<PlusPlan, { amountKobo: number; amountNaira: number; label: string; shortLabel: string; months: number }> = {
  monthly: { amountKobo: 50000, amountNaira: 500, label: '₦500 / month', shortLabel: '₦500', months: 1 },
  yearly: { amountKobo: 450000, amountNaira: 4500, label: '₦4,500 / year', shortLabel: '₦4,500', months: 12 },
};

export const PLUS_GRACE_DAYS = 5;
export const PLUS_SHIELDS_PER_MONTH = 2;
export const PLUS_REMINDER_DAYS = 3;

export function isPlusPlan(value: unknown): value is PlusPlan {
  return value === 'monthly' || value === 'yearly';
}

/** Add calendar months, keeping the same day where that day exists. */
export function addMonthsSameDate(value: Date | string, months: number): Date {
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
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

/** The end of a paid period that starts now: same date next month or year. */
export function periodEndFor(plan: PlusPlan, start: Date | string = new Date()): Date {
  return addMonthsSameDate(start, PLUS_PLANS[plan].months);
}

export interface PlusEntitlement {
  isPlus: boolean;
  status: PlusStatus | 'free';
  inGrace: boolean;
  graceDaysLeft: number;
  plan: PlusPlan | null;
  endsAt: string | null;
  isCancelled: boolean;
  isPaused: boolean;
  shieldsGranted: number;
  shieldsAvailable: number;
}

const FREE: PlusEntitlement = {
  isPlus: false,
  status: 'free',
  inGrace: false,
  graceDaysLeft: 0,
  plan: null,
  endsAt: null,
  isCancelled: false,
  isPaused: false,
  shieldsGranted: 0,
  shieldsAvailable: 0,
};

function validDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function wholeDaysBetween(from: Date, to: Date): number {
  return Math.max(0, Math.ceil((to.getTime() - from.getTime()) / 86_400_000));
}

/**
 * The only check for "does this student have Plus right now".
 *
 * active: Plus until current_period_end.
 * grace: Plus until grace_until (5 days after the failed renewal).
 * cancelled: Plus until current_period_end. No new charge.
 * paused: Plus until current_period_end. No payment next month.
 */
export function resolvePlusEntitlement(
  subscription: PlusSubscription | null | undefined,
  now: Date = new Date(),
): PlusEntitlement {
  if (!subscription) return FREE;
  const end = validDate(subscription.current_period_end);
  if (!end) return FREE;
  const graceEnd = validDate(subscription.grace_until) ?? new Date(end.getTime() + PLUS_GRACE_DAYS * 86_400_000);
  const status = subscription.status;
  let isPlus = false;
  let inGrace = false;

  if (status === 'active' || status === 'cancelled' || status === 'paused') {
    isPlus = now.getTime() < end.getTime();
  } else if (status === 'grace') {
    inGrace = now.getTime() < graceEnd.getTime();
    isPlus = inGrace;
  }

  const granted = isPlus
    ? Math.min(PLUS_SHIELDS_PER_MONTH, Math.max(0, Number(subscription.streak_shields_granted) || 0))
    : 0;

  return {
    isPlus,
    status: isPlus ? status : 'free',
    inGrace,
    graceDaysLeft: inGrace ? wholeDaysBetween(now, graceEnd) : 0,
    plan: isPlus ? subscription.plan : null,
    endsAt: isPlus ? end.toISOString() : null,
    isCancelled: isPlus && status === 'cancelled',
    isPaused: isPlus && status === 'paused',
    shieldsGranted: granted,
    shieldsAvailable: granted,
  };
}

/** Plus gets 2 free streak shields each month; free accounts get none. */
export function monthlyShields(isPlus: boolean): number {
  return isPlus ? PLUS_SHIELDS_PER_MONTH : 0;
}

/** Text for the next renewal date, e.g. "21 Jan". */
export function formatPlusDate(value: string | Date | null | undefined): string {
  const date = value instanceof Date ? value : validDate(value);
  if (!date) return '';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

/** Text for a receipt row, e.g. "21 Jan 2027". */
export function formatPlusLongDate(value: string | Date | null | undefined): string {
  const date = value instanceof Date ? value : validDate(value);
  if (!date) return '';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function formatNaira(kobo: number): string {
  return `₦${Math.round(kobo / 100).toLocaleString('en-NG')}`;
}
