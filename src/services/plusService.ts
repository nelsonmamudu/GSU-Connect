/**
 * Client calls for GSU Plus.
 *
 * Reads go straight to Supabase under the student's own RLS policy. Writes go
 * through the Pages Functions under /api/plus/ with the student's access token.
 * The Paystack secret key is never in this file or in the bundle.
 */
import { supabase } from '../lib/supabase';
import { apiUrl } from '../lib/platform';
import type { PlusPayment, PlusSubscription } from '../lib/plusEntitlement';

const CACHE_PREFIX = 'gsu_plus_cache_v1_';
const PLAN_KEY = 'gsu_plus_chosen_plan_v1';

export interface PlusSnapshot {
  subscription: PlusSubscription | null;
  offline: boolean;
  error: string | null;
}

function cacheKey(uid: string): string {
  return `${CACHE_PREFIX}${uid}`;
}

export function readCachedPlus(uid: string | null | undefined): PlusSubscription | null {
  if (!uid) return null;
  try {
    const raw = window.localStorage.getItem(cacheKey(uid));
    if (!raw) return null;
    const value = JSON.parse(raw);
    return value && typeof value === 'object' && typeof value.user_id === 'string'
      ? (value as PlusSubscription)
      : null;
  } catch {
    return null;
  }
}

export function writeCachedPlus(uid: string | null | undefined, subscription: PlusSubscription | null): void {
  if (!uid) return;
  try {
    if (subscription) window.localStorage.setItem(cacheKey(uid), JSON.stringify(subscription));
    else window.localStorage.removeItem(cacheKey(uid));
  } catch {
    // Private mode or full storage: the live read still works.
  }
}

export function clearCachedPlus(uid: string | null | undefined): void {
  writeCachedPlus(uid, null);
}

function isOfflineError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  const message = error instanceof Error ? error.message : String((error as { message?: string })?.message ?? '');
  return /failed to fetch|network|offline|timeout|load failed/i.test(message);
}

function errorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String((error as { message?: string })?.message ?? '');
  return message || 'Could not load your plan.';
}

export async function fetchMyPlus(uid: string): Promise<PlusSnapshot> {
  const { data, error } = await supabase
    .from('gsu_plus_subscriptions')
    .select('*')
    .eq('user_id', uid)
    .maybeSingle();
  if (error) {
    return {
      subscription: readCachedPlus(uid),
      offline: isOfflineError(error),
      error: errorMessage(error),
    };
  }
  const subscription = (data as PlusSubscription | null) ?? null;
  writeCachedPlus(uid, subscription);
  return { subscription, offline: false, error: null };
}

export async function fetchMyPlusPayments(uid: string): Promise<{ payments: PlusPayment[]; offline: boolean; error: string | null }> {
  const { data, error } = await supabase
    .from('gsu_plus_payments')
    .select('*')
    .eq('user_id', uid)
    .order('created_at', { ascending: false })
    .limit(24);
  if (error) {
    return { payments: [], offline: isOfflineError(error), error: errorMessage(error) };
  }
  return { payments: (data as PlusPayment[] | null) ?? [], offline: false, error: null };
}

export function getChosenPlan(): 'monthly' | 'yearly' {
  try {
    return window.sessionStorage.getItem(PLAN_KEY) === 'yearly' ? 'yearly' : 'monthly';
  } catch {
    return 'monthly';
  }
}

export function setChosenPlan(plan: 'monthly' | 'yearly'): void {
  try {
    window.sessionStorage.setItem(PLAN_KEY, plan);
  } catch {
    // No session storage: PlusPay still defaults to monthly.
  }
}

async function accessToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export class PlusApiError extends Error {
  status: number;
  offline: boolean;
  constructor(message: string, status: number, offline: boolean) {
    super(message);
    this.name = 'PlusApiError';
    this.status = status;
    this.offline = offline;
  }
}

async function plusApi<T>(path: string, body?: unknown): Promise<T> {
  const token = await accessToken();
  if (!token) throw new PlusApiError('Sign in to continue.', 401, false);
  let response: Response;
  try {
    response = await fetch(apiUrl(`/api/plus/${path}`), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body ?? {}),
    });
  } catch (error) {
    throw new PlusApiError(
      isOfflineError(error) ? 'You are offline. Check your connection and try again.' : 'Could not reach the server. Try again.',
      0,
      isOfflineError(error),
    );
  }
  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) {
    const message = data && typeof data === 'object' && typeof (data as { error?: unknown }).error === 'string'
      ? (data as { error: string }).error
      : 'Something went wrong. Try again.';
    throw new PlusApiError(message, response.status, false);
  }
  return data as T;
}

export interface PlusInitializeResult {
  reference: string;
  authorization_url: string;
  access_code: string | null;
  plan: 'monthly' | 'yearly';
  amount: number;
}

export function initializePlusCheckout(plan: 'monthly' | 'yearly'): Promise<PlusInitializeResult> {
  return plusApi<PlusInitializeResult>('initialize', { plan });
}

export interface PlusVerifyResult {
  status: 'success' | 'failed';
  reference: string;
  subscription?: PlusSubscription;
  payment?: PlusPayment;
  message?: string;
}

export function verifyPlusPayment(reference: string): Promise<PlusVerifyResult> {
  return plusApi<PlusVerifyResult>('verify', { reference });
}

export function updatePlusPlan(action: 'cancel' | 'pause' | 'resume'): Promise<{ status: string; subscription: PlusSubscription }> {
  return plusApi<{ status: string; subscription: PlusSubscription }>('cancel', { action });
}
