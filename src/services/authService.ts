import {ClientCooldownError} from '../utils/cooldownError';
import {passwordError, validateGraduate} from '../utils/entryRules';
import {proofTypes} from '../utils/proof';
import {withTimeout} from '../utils/timeout';
import {RESET_IDENTIFIER_KEY, SIGNUP_DRAFT_KEY} from '../utils/signupDraft';
import {reportEntryIssue} from './entryFeedback';
import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { isNativeShell } from '../lib/platform';
import { startLocalPushTeardown, teardownPushForSignOut } from '../lib/pushState';
import {
  AcademicLevel,
  AccountType,
  AppUser,
  idToInternalEmail,
  MAX_ID_CARD_BYTES,
  normalizeIdNumber,
  RequestedRole,
  toAppTimestamp,
} from '../types';

export interface SignUpInput {
  captchaToken?: string;
  fullName: string;
  idNumber: string;
  accountType: AccountType;
  department: string;
  level: AcademicLevel;
  password: string;
  recoveryEmail: string;
  phone?: string;
  idCardFile?: File | null;
  staffPath?: 'email'|'id'|'document'|'vouch';
  inviteToken?: string;
  /** Optional class invite code from a class rep or admin. */
  inviteCode?: string;
  isGraduate?: boolean;
  graduationClassYear?: number;
  /** Required with terms: the person is 16 or older (checked from dateOfBirth). */
  ageConfirmed?: boolean;
  /** Required: ISO date of birth (YYYY-MM-DD); the person must be at least 16. */
  dateOfBirth: string;
  /** Required: the person accepted the Terms of Use and Privacy Policy. */
  termsAccepted?: boolean;
  /** Version of the policy pair they accepted, from app_settings.policy_version. */
  policyVersion?: string;
}

/** Copy shown while the server-side consent check is not yet enforced. */
export const CONSENT_REQUIRED_MESSAGE =
  'Please confirm you are 16 or older and accept the Terms of Use and Privacy Policy.';

/** Minimum age to join. */
export const MIN_SIGNUP_AGE = 16;
export const INVITE_CODE_INVALID_MESSAGE = 'This invite code is invalid or has already been used up.';
export const INVITE_CODE_FORMAT_MESSAGE = 'Enter the 8-character invite code from your class rep.';
export const INVITE_CODE_PATTERN = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/;
export const UNDER_SIXTEEN_MESSAGE = 'You must be 16 or older to join.';
export const INVALID_DOB_MESSAGE = 'Enter a valid date of birth.';

/** Build an ISO date (YYYY-MM-DD) from day/month/year parts, or null if invalid. */
export function dateOfBirthFromParts(day: string, month: string, year: string): string | null {
  const d = day.trim();
  const m = month.trim();
  const y = year.trim();
  if (!/^\d{1,2}$/.test(d) || !/^\d{1,2}$/.test(m) || !/^\d{4}$/.test(y)) return null;
  const dn = Number(d);
  const mn = Number(m);
  const yn = Number(y);
  if (yn < 1900 || yn > 9999) return null;
  const probe = new Date(Date.UTC(yn, mn - 1, dn));
  if (
    probe.getUTCFullYear() !== yn ||
    probe.getUTCMonth() !== mn - 1 ||
    probe.getUTCDate() !== dn
  ) return null;
  if (probe.getTime() > Date.now()) return null;
  return `${String(yn).padStart(4, '0')}-${String(mn).padStart(2, '0')}-${String(dn).padStart(2, '0')}`;
}

/** Age in whole years on today's date (UTC), or null for a malformed date. */
export function ageFromDateOfBirth(iso: string, now = new Date()): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((iso || '').trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (
    probe.getUTCFullYear() !== y ||
    probe.getUTCMonth() !== m - 1 ||
    probe.getUTCDate() !== d
  ) return null;
  let age = now.getUTCFullYear() - y;
  const nowMonth = now.getUTCMonth() + 1;
  const nowDay = now.getUTCDate();
  if (nowMonth < m || (nowMonth === m && nowDay < d)) age -= 1;
  return age;
}

/** Current policy version sent at sign-up until the server supplies app_settings.policy_version. */
export const SIGNUP_POLICY_FALLBACK_VERSION = '2026-12-24';

/** Whether the signed-in user has accepted the current policy version. */
export async function hasAcceptedCurrentPolicy(): Promise<boolean> {
  const { data, error } = await withTimeout(supabase.rpc('has_accepted_current_policy'));
  if (error) {
    // The web app deploys on merge but migrations are applied by hand. Until
    // 20261320 runs there is nowhere to record an acceptance, so do not hold
    // everyone at an error screen.
    if (error.code === 'PGRST202' || error.code === '42883') return true;
    throw new Error(error.message);
  }
  return data === true;
}

/** Records the signed-in approved user's own acceptance of the current policy. */
export async function acceptCurrentPolicy(userId: string, policyVersion: string): Promise<void> {
  const uid = (userId || '').trim();
  const version = (policyVersion || '').trim();
  if (!uid) throw new Error('Please sign in again to accept the policy.');
  if (!version) throw new Error('Unable to load the current policy. Please refresh and try again.');
  const { error } = await withTimeout(
    supabase.rpc('accept_current_policy', {
      p_user_id: uid,
      p_policy_version: version,
    }),
  );
  if (error) throw new Error(error.message);
}

/**
 * Maps an auth-server sign-up failure to app copy. Duplicate phone or recovery
 * email must not reveal that the value belongs to an existing account, so those
 * two share one neutral sentence; a duplicate matric/staff ID keeps its plain
 * message because the person needs to know to sign in instead (rate limited).
 */
function signUpErrorMessage(raw: string): string {
  const lower = raw.toLowerCase();
  if (/already registered|already exists|duplicate/.test(lower)) {
    if (/matric|staff|id number|id_number/.test(lower)) {
      return 'An account with this Matric Number / Staff ID already exists. Try signing in instead.';
    }
    return "We couldn't complete registration with those details. Check your entries or contact support.";
  }
  if (/phone|email/.test(lower) && /(taken|in use|used|exists)/.test(lower)) {
    return "We couldn't complete registration with those details. Check your entries or contact support.";
  }
  if (/invite code/.test(lower)) {
    return INVITE_CODE_INVALID_MESSAGE;
  }
  return '';
}

export type SupabaseAuthUser = User;

interface ThrottleConfig {
  minIntervalMs: number;
  maxAttempts: number;
  windowMs: number;
}

const MEMORY_THROTTLE = new Map<string, number[]>();

function readThrottleTimestamps(bucket: string, windowMs: number, nowMs: number): number[] {
  const cutoff = nowMs - windowMs;
  let list = MEMORY_THROTTLE.get(bucket);
  if (!list) {
    try {
      const raw = localStorage.getItem(`gsu_throttle_${bucket}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          list = parsed.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }
  return (list ?? []).filter((ts) => ts > cutoff);
}

function writeThrottleTimestamps(bucket: string, timestamps: number[]): void {
  MEMORY_THROTTLE.set(bucket, timestamps);
  try {
    localStorage.setItem(`gsu_throttle_${bucket}`, JSON.stringify(timestamps));
  } catch {
    // Ignore storage quota errors
  }
}

function assertClientThrottle(bucket: string, cfg: ThrottleConfig): void {
  const nowMs = Date.now();
  const recent = readThrottleTimestamps(bucket, cfg.windowMs, nowMs);
  const lastMs = recent[recent.length - 1] ?? 0;

  const nextAllowed = Math.max(
    lastMs + cfg.minIntervalMs,
    recent.length >= cfg.maxAttempts ? recent[0] + cfg.windowMs : 0,
  );
  if (nextAllowed > nowMs) throw new ClientCooldownError(Math.ceil((nextAllowed - nowMs) / 1000));

  recent.push(nowMs);
  writeThrottleTimestamps(bucket, recent);
}

function clearClientThrottle(bucket: string): void {
  MEMORY_THROTTLE.delete(bucket);
  try {
    localStorage.removeItem(`gsu_throttle_${bucket}`);
  } catch {
    // Ignore storage errors
  }
}

export function clearCachedWorkspaceStorage(): void {  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (
        k &&
        (k.startsWith('gsu_cached_profile_') || k.startsWith('gsu_cached_chats_'))
      ) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      localStorage.removeItem(k);
    }
  } catch {
    // Ignore storage errors
  }
}

function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function toTitleCaseName(raw: string): string {
  return raw
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

// Always use an opaque path with a MIME-derived extension, not a personal filename.
export async function uploadIdCardFile(uid: string, file: File, kind?:'email'|'id'|'document'|'vouch', onAttach?: () => void): Promise<string> {
  if (!uid) throw new Error('Sign in to upload verification proof.');
  if (!file || file.size < 1) {
    throw new Error('Choose a nonempty proof image or PDF.');
  }
  if (file.size > MAX_ID_CARD_BYTES) {
    throw new Error('Verification file exceeds the 3 MB limit. Please choose a smaller file.');
  }
  if (!proofTypes.includes(file.type)) throw new Error('Choose a JPEG, PNG, WebP or PDF.');

  if(kind==='id' && !file.type.startsWith('image/'))throw new Error('Choose a staff ID photo.');
  const safeName = `${kind==='id'?'staff-id':kind==='document'?'employment':'verification'}.${file.type==='application/pdf' ? 'pdf' : file.type.split('/')[1]}`;
  const storagePath = `${uid}/${crypto.randomUUID()}_${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from('id-cards')
    .upload(storagePath, file, {
      contentType: file.type || 'image/jpeg',
      upsert: false,
    });
  if (uploadError) {
    throw new Error('Upload failed. Please try again.');
  }

  onAttach?.();
  const { error: updateError } = await supabase.rpc('attach_own_proof', { p_path: storagePath });

  if (updateError) {
    throw new Error('Could not attach proof. Please try again.');
  }

  window.dispatchEvent(new CustomEvent('entry-uploaded',{detail:uid}));
  return storagePath;
}

/**
 * Raised by the database rate limiter (phase1_private.hit_rate_limit).
 * It must never be shown as "account not found" or "ID available".
 */
export const RATE_LIMIT_MESSAGE = 'Too many attempts. Try again in a few minutes.';

function isRateLimitedError(
  error: { message?: string | null; code?: string | null } | null | undefined
): boolean {
  if (!error) return false;
  return /RATE_LIMITED/i.test(error.message || '');
}

/**
 * Resolves a Matric Number, Staff ID or email via the
 * `resolve_login` RPC (returns only the minimal internal auth email).
 */
/* Whether the last lookup found an account. Sign-in needs that second half to
   say which of the two things is wrong — the ID or the password — in plain
   words, instead of the server's one combined "invalid credentials" line. It is
   read immediately after the await below, so nothing else can observe it. */
let loginIdKnown = false;

export async function resolveLoginEmail(rawIdentifier: string): Promise<string> {
  const trimmed = rawIdentifier.trim();
  const isEmailInput = trimmed.includes('@');

  if (trimmed.length > 120) {
    throw new Error('Identifier is too long.');
  }
  if (isEmailInput) {
    const emailLower = trimmed.toLowerCase();
    if (emailLower.length < 5 || !emailLower.includes('.')) {
      throw new Error('Please enter a valid email address.');
    }
  } else if (normalizeIdNumber(trimmed).length < 3) {
    throw new Error('Please enter a valid matric number or staff ID.');
  }

  assertClientThrottle('login', {
    minIntervalMs: 1000,
    maxAttempts: 5,
    windowMs: 120_000,
  });

  let resolved: string | null = null;
  let rpcError: { message?: string | null; code?: string | null } | null = null;
  try {
    // A stalled lookup must not hold the sign-in button forever.
    const { data, error } = await withTimeout(
      supabase.rpc('resolve_login', {
        identifier: trimmed,
      }),
    );
    resolved = typeof data === 'string' ? data : null;
    rpcError = error;
  } catch {
    // Fall back below if RPC does not return a mapped email.
  }

  // Throttled lookups surface as themselves, not as an unknown account.
  if (isRateLimitedError(rpcError)) {
    throw new Error(RATE_LIMIT_MESSAGE);
  }
  if (resolved && resolved.includes('@')) {
    loginIdKnown = true;
    return resolved.trim().toLowerCase();
  }

  // IDs retain their deterministic pre-RPC fallback. Email must never be sent
  // directly to Auth: only resolve_login may map a verified recovery address.
  // A fixed unreachable address makes unknown and unverified email fail through
  // the same Auth error path as a wrong password without probing that address.
  loginIdKnown = false;
  return isEmailInput ? 'unresolved-login@gsuconnect.invalid' : idToInternalEmail(trimmed);
}

/**
 * Checks whether a Matric Number / Staff ID is already registered using
 * the public RPC `identifier_available(lookup_type, value)`.
 */
export async function checkIdentifierExists(
  idNumber: string,
  accountType?: AccountType
): Promise<boolean> {
  const clean = idNumber.trim();
  const normalized = normalizeIdNumber(clean);
  if (normalized.length < 3 || clean.length > 120) return false;

  assertClientThrottle('signup_check', {
    minIntervalMs: 1000,
    maxAttempts: 5,
    windowMs: 120_000,
  });

  const lookupTypes: ('matric' | 'staff_id')[] =
    accountType === 'staff'
      ? ['staff_id']
      : accountType === 'student'
        ? ['matric']
        : ['matric', 'staff_id'];

  for (const lookupType of lookupTypes) {
    try {
      const { data, error } = await supabase.rpc('identifier_available', {
        lookup_type: lookupType,
        value: clean,
      });
      // A throttled check must never be reported as "ID available".
      if (isRateLimitedError(error)) {
        throw new Error(RATE_LIMIT_MESSAGE);
      }
      if (!error && typeof data === 'boolean') {
        if (!data) return true;
      }
    } catch (err) {
      if (err instanceof Error && err.message === RATE_LIMIT_MESSAGE) throw err;
      // Try next lookup type
    }
  }

  return false;
}

export async function signUpUser(input: SignUpInput): Promise<AppUser> {
  const fullName = clampStr(toTitleCaseName(input.fullName), 100);
  const idNumber = clampStr(input.idNumber, 40);
  const idNumberNormalized = normalizeIdNumber(idNumber).slice(0, 40);
  const department = clampStr(input.department, 80);
  const level: AcademicLevel = input.accountType === 'staff' ? 'Staff' : input.level;
  const cleanRecoveryEmail = clampStr((input.recoveryEmail || '').toLowerCase(), 120);
  const cleanPhone = clampStr((input.phone || '').trim(), 20);
  const cleanInviteCode = (input.inviteCode || '').trim().toUpperCase();

  if (fullName.length < 2) {
    throw new Error('Full name must be at least 2 characters.');
  }
  if (idNumberNormalized.length < 3) {
    throw new Error('Matric number or Staff ID must have at least 3 alphanumeric characters.');
  }
  if (department.length < 2) {
    throw new Error('Department or office must be at least 2 characters.');
  }
  const weakPassword = passwordError(input.password, {
    name: fullName,
    idNumber,
    email: cleanRecoveryEmail,
    phone: cleanPhone,
  });
  if (weakPassword) throw new Error(weakPassword);
  if (input.ageConfirmed !== true || input.termsAccepted !== true) {
    throw new Error(CONSENT_REQUIRED_MESSAGE);
  }
  if (cleanInviteCode && !INVITE_CODE_PATTERN.test(cleanInviteCode)) {
    throw new Error(INVITE_CODE_FORMAT_MESSAGE);
  }
  const dateOfBirth = (input.dateOfBirth || '').trim();
  const age = ageFromDateOfBirth(dateOfBirth);
  if (age === null) throw new Error(INVALID_DOB_MESSAGE);
  if (age < MIN_SIGNUP_AGE) throw new Error(UNDER_SIXTEEN_MESSAGE);
  const policyVersion = (input.policyVersion || '').trim();
  if (!policyVersion) throw new Error('Unable to load the current policy. Please refresh and try again.');
  if (
    cleanRecoveryEmail.length < 5 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanRecoveryEmail)
  ) {
    throw new Error(
      'Please enter a valid email address. Password reset links are sent there.'
    );
  }
  if (cleanPhone) {
    const phoneDigits = cleanPhone.replace(/\D/g, '');
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      throw new Error('Please enter a valid phone number (e.g. 0803 123 4567).');
    }
  }
  if(input.accountType==='staff') {
    // Proof is optional for every account type: step 3 promises it can be skipped
    // and added later from the status screen, so a missing file never blocks
    // account creation (it only changes what the pending screen asks for).
    if(!input.staffPath || !['id','document','vouch','email'].includes(input.staffPath))throw new Error('Choose a staff verification method.');
    if(input.staffPath==='id' && input.idCardFile && !input.idCardFile.type.startsWith('image/'))throw new Error('Choose a staff ID photo.');
  }
  if (input.idCardFile && input.idCardFile.size > MAX_ID_CARD_BYTES) {
    throw new Error('Verification file exceeds the 3 MB limit. Please pick a smaller image.');
  }

  const isGraduate = input.accountType === 'student' && Boolean(input.isGraduate);
  const graduationClassYear = input.graduationClassYear;
  validateGraduate(input.accountType, input.level, Boolean(input.isGraduate), graduationClassYear);

  const alreadyExists = await checkIdentifierExists(idNumber, input.accountType);
  if (alreadyExists) {
    throw new Error(
      'An account with this Matric Number / Staff ID already exists. Try signing in instead.'
    );
  }

  const authEmail = idToInternalEmail(idNumber);
  const requestedRole: RequestedRole = input.accountType === 'staff' ? 'lecturer' : 'student';

  const signupMetadata: Record<string, unknown> = {
    full_name: fullName,
    matric_no: input.accountType === 'student' ? idNumber : null,
    staff_id: input.accountType === 'staff' ? idNumber : null,
    id_number: idNumber,
    id_number_normalized: idNumberNormalized,
    account_type: input.accountType,
    department,
    level,
    requested_role: requestedRole,
    staff_proof_route: input.staffPath,
    ...(input.inviteToken && input.accountType === 'student' ? {entry_invite: input.inviteToken} : {}),
    ...(cleanInviteCode && input.accountType === 'student' ? {invite_code: cleanInviteCode} : {}),
    recovery_email: cleanRecoveryEmail,
    phone: cleanPhone || null,
    // Written to phase1_private.signup_consent by handle_new_user(). Sent now so
    // the account carries the flags even before the enforcement migration runs.
    age_confirmed: true,
    terms_accepted: true,
    policy_version: policyVersion,
    date_of_birth: dateOfBirth,
  };

  if (isGraduate && graduationClassYear !== undefined) {
    signupMetadata.is_graduate = true;
    signupMetadata.graduation_class_year = graduationClassYear;
  }

  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email: authEmail,
    password: input.password,
    options: {
      captchaToken: input.captchaToken,
      emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
      data: signupMetadata,
    },
  });

  if (signUpError) {
    const mapped = signUpErrorMessage(signUpError.message);
    if (!mapped && cleanInviteCode && /database error|saving new user/i.test(signUpError.message)) {
      throw new Error(INVITE_CODE_INVALID_MESSAGE);
    }
    throw new Error(mapped || signUpError.message);
  }
  const authUser = signUpData.user;
  if (!authUser) {
    throw new Error('Registration did not return a user account. Please try again.');
  }

  const uid = authUser.id;
  let uploadedIdCardPath: string | undefined;

  if (input.idCardFile && signUpData.session) {
    uploadedIdCardPath = await uploadIdCardFile(uid, input.idCardFile, input.staffPath).catch((err) => {
      reportEntryIssue(uid, `Account created. Proof not submitted: ${err instanceof Error && err.message === 'Could not attach proof. Please try again.' ? 'Could not attach proof.' : 'Upload failed.'} Upload again below.`);
      return undefined;
    });
  }

  if(input.idCardFile && !signUpData.session)reportEntryIssue(uid,'Sign in and upload your proof to finish verification.');
  const nowIso = new Date().toISOString();
  return {
    uid,
    fullName,
    idNumber,
    idNumberNormalized,
    accountType: input.accountType,
    department,
    level,
    role: input.accountType === 'staff' ? 'lecturer' : 'student',
    requestedRole,
    email: '',
    status: 'pending',
    idCardPath: uploadedIdCardPath,
    blockedUsers: [],
    createdAt: toAppTimestamp(nowIso),
    updatedAt: toAppTimestamp(nowIso),
    lastSeen: toAppTimestamp(nowIso),
  };
}

/**
 * Verifies the signed-in user's current password against Supabase Auth.
 * Used before sensitive account changes (password change, recovery email
 * change, account deletion). Throws an Error with a user-friendly message
 * when verification fails.
 */
export async function verifyOwnPassword(
  currentPassword: string,
  action = 'continuing', captchaToken?: string
): Promise<void> {
  if (!currentPassword) {
    throw new Error('Please enter your current password.');
  }
  const { data: userData, error: userErr } = await withTimeout(supabase.auth.getUser());
  if (userErr || !userData.user?.email) {
    throw new Error(`Please sign in again before ${action}.`);
  }
  if (userData.user.email) {
    const { error: verifyErr } = await withTimeout(
      supabase.auth.signInWithPassword({
        email: userData.user.email,
        password: currentPassword, options:{captchaToken},
      }),
    );
    if (verifyErr) {
      throw new Error('Password is incorrect.');
    }
  }
}

export async function signInUser(identifier: string, password: string, captchaToken?: string): Promise<void> {
  const authEmail = await resolveLoginEmail(identifier);
  const known = loginIdKnown;
  const { error } = await withTimeout(
    supabase.auth.signInWithPassword({
      email: authEmail,
      password, options:{captchaToken},
    }),
  );

  if (error) {
    // `loginKind` lets the sign-in screen say which half was wrong without
    // printing anything the server wrote.
    const failure = new Error(error.message) as Error & { loginKind?: 'id' | 'password' };
    if (/invalid login credentials|invalid email or password/i.test(error.message)) failure.loginKind = known ? 'password' : 'id';
    throw failure;
  }
  clearClientThrottle('login');
}

/**
 * Requests a password reset for a Matric Number, Staff ID, or email. The
 * `password-reset` edge function resolves the account, looks up
 * the recovery email on file, and sends a reset link there. It always
 * returns success so the form cannot be used to probe for registered
 * accounts.
 */
export async function requestPasswordReset(identifier: string, captchaToken?: string): Promise<void> {
  if (/[\x00-\x1F\x7F]/.test(identifier)) {
    throw new Error('Please enter a valid Matric Number, Staff ID or email.');
  }
  const trimmed = identifier.trim();
  if (trimmed.length < 3 || trimmed.length > 120) {
    throw new Error('Enter your Matric Number, Staff ID or email.');
  }
  if (trimmed.includes('@')) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      throw new Error('Please enter a valid email address.');
    }
  } else if (normalizeIdNumber(trimmed).length < 3) {
    throw new Error('Enter your Matric Number, Staff ID or email.');
  }

  assertClientThrottle('password_reset', {
    minIntervalMs: 2000,
    maxAttempts: 3,
    windowMs: 120_000,
  });

  const { error } = await withTimeout(
    supabase.functions.invoke('password-reset', {
      // `platform` only chooses between the website and the app's own callback for
      // the emailed link; both are fixed URLs the server already knows.
      body: { identifier: trimmed, captchaToken, platform: isNativeShell() ? 'native' : 'web' },
    }),
  );
  if (error) {
    const status = (error as { context?: { status?: number } })?.context?.status;
    const code = await functionsErrorCode(error);
    // The function checks Turnstile before it looks at any account, so this is
    // the only thing a failed security check can return.
    if (code === 'captcha_failed') {
      throw new Error('Security check failed, refresh and try again.');
    }
    if (status === 429) {
      throw new Error(RATE_LIMIT_MESSAGE);
    }
    throw new Error('Could not send the reset email. Please check your connection and try again.');
  }
}

/**
 * Starts verification of a NEW recovery inbox. Re-checks the current password
 * (fresh Turnstile token expected from the caller), then asks the
 * `recovery-email` function to send a single-use link to the new address.
 * The old verified inbox stays active until the new one confirms.
 */
export async function requestRecoveryEmailVerification(
  newEmail: string,
  currentPassword: string,
  captchaToken?: string
): Promise<void> {
  const clean = newEmail.trim().toLowerCase();
  if (clean.length > 254 || !/^[a-z0-9][a-z0-9._+-]*@[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/.test(clean)) {
    throw new Error('Please enter a valid email address.');
  }
  await verifyOwnPassword(currentPassword, 'verifying a recovery email', captchaToken);
  const { error } = await supabase.functions.invoke('recovery-email', {
    body: { action: 'send', email: clean, captchaToken, platform: isNativeShell() ? 'native' : 'web' },
  });
  if (error) {
    const status = (error as { context?: { status?: number } })?.context?.status;
    if (status === 429) {
      throw new Error('Too many verification requests. Please wait a few minutes and try again.');
    }
    if (status === 403 && (await functionsErrorCode(error)) === 'reauth_required') {
      throw reauthRequiredError();
    }
    throw new Error('Could not send the verification email. Please check your connection and try again.');
  }
}

/**
 * Caller-scoped recovery status from the server (SECURITY DEFINER RPC,
 * auth.uid() only). The raw address is never returned — `maskedEmail` is
 * masked server-side, and is null until this account verifies an inbox.
 * Throws on transport/permission error; callers should treat that as
 * "unknown" and fail closed (render nothing / no nudge).
 */
export async function fetchMyRecoveryStatus(): Promise<{ verified: boolean; maskedEmail: string | null }> {
  const { data, error } = await supabase.rpc('my_recovery_status');
  if (error) {
    throw new Error(error.message);
  }
  const raw = (data ?? {}) as { verified?: unknown; masked_email?: unknown };
  return {
    verified: raw.verified === true,
    maskedEmail: typeof raw.masked_email === 'string' ? raw.masked_email : null,
  };
}

/** Machine-readable re-auth signal: the edge function requires a fresh sign-in. */
export function reauthRequiredError(): Error {
  const err = new Error('Sign in again to change your verified recovery address.');
  (err as { code?: string }).code = 'reauth_required';
  return err;
}
export function isReauthRequired(err: unknown): boolean {
  return Boolean(err) && typeof err === 'object' && (err as { code?: unknown }).code === 'reauth_required';
}
/** Best-effort extraction of the machine code from a functions.invoke error body. */
export async function functionsErrorCode(error: unknown): Promise<string | undefined> {
  try {
    const ctx = (error as { context?: unknown })?.context;
    if (ctx && typeof (ctx as { json?: unknown }).json === 'function') {
      const body = await (ctx as { json: () => Promise<unknown> }).json() as { code?: unknown };
      return typeof body?.code === 'string' ? body.code : undefined;
    }
  } catch {
    // non-JSON or unreadable body — treat as no code
  }
  return undefined;
}

/**
 * Clears everything this device holds about a signed-in identity: the Supabase
 * session key, cached profile/status rows, the sign-up draft and the cached
 * workspace lists. Non-auth preferences (theme, read receipts) are left alone.
 * Called on sign-out and whenever a session refresh fails, so a half-dead
 * session can never re-enter the app.
 */
export function clearAuthLocalState(): void {
  const authKey = /^sb-.*-auth-token/;
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (
        authKey.test(k) ||
        k.startsWith('gsu_cached_profile_') ||
        k.startsWith('gsu_cached_chats_') ||
        // Search history is account data. It used to live in one device-wide
        // key that survived sign-out, so the next student on a shared phone
        // inherited the previous one's searches.
        k.startsWith('gsu_search_recent_') ||
        k === 'gsu_search_recent_v1' ||
        k === SIGNUP_DRAFT_KEY ||
        k === 'gsu_throttle_login' ||
        k === 'gsu_throttle_signup_check' ||
        k === 'gsu_throttle_password_reset'
      ) {
        keys.push(k);
      }
    }
    for (const k of keys) localStorage.removeItem(k);
  } catch {
    // ignore
  }
  try {
    // Drafts and local class check-ins are private account data on shared
    // devices. Keep appearance preferences, but drop these on sign-out.
    const draftKeys: string[] = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const key = sessionStorage.key(i);
      if (key?.startsWith('gsu_chat_draft:') || key?.startsWith('gsu_group_draft:') || key?.startsWith('gsu_class_checkins_')) draftKeys.push(key);
    }
    for (const key of draftKeys) sessionStorage.removeItem(key);
    for (const k of [SIGNUP_DRAFT_KEY, RESET_IDENTIFIER_KEY, 'gsu_signup_recovery']) {
      sessionStorage.removeItem(k);
      localStorage.removeItem(k);
    }
  } catch {
    // ignore
  }
}

/**
 * Ends a completed password reset the way amendment C asks: revoke the other
 * devices first (that needs the current token), then sign this device out and
 * drop every local trace. The caller then shows the sign-in screen.
 *
 * `othersRevoked` reports whether the server actually accepted the revocation,
 * so the sign-in notice can admit it when other devices may still be signed in.
 * This device is always signed out, whatever happens above.
 */
export async function completePasswordChange(): Promise<{ othersRevoked: boolean }> {
  let othersRevoked = false;
  try {
    // Must happen first: a local sign-out drops the token this call needs.
    const { error } = await withTimeout(supabase.auth.signOut({ scope: 'others' }));
    othersRevoked = !error;
  } catch {
    // Best effort; the password has already changed either way.
  }
  try {
    await signOutUser('local');
  } catch {
    // ignore: local keys are cleared inside signOutUser
  }
  return { othersRevoked };
}

/* Whether the last sign-out came from this app's own Sign out button. Only the
   difference matters: a session that ends any other way gets the "please sign in
   again" card instead of a silent drop to Welcome. */
let signOutWasAsked = false;

export function takeSignOutWasAsked(): boolean {
  const asked = signOutWasAsked;
  signOutWasAsked = false;
  return asked;
}

export async function signOutUser(scope: 'local' | 'global' = 'global'): Promise<void> {
  // The offline library is a large IndexedDB module only sign-out needs.
  const { clearOfflineLibrary, isOfflineLibrarySupported } = await import('../lib/offlineLibrary');
  signOutWasAsked = true;
  // Capture the owner before sign-out removes the session. Do not let a failed
  // identity read prevent remote revocation or local auth cleanup.
  let ownerId: string | undefined;
  let cleanupError: unknown;
  if (isOfflineLibrarySupported()) {
    try {
      const { data, error } = await withTimeout(supabase.auth.getSession(), 3000);
      if (error) throw error;
      ownerId = data.session?.user.id;
    } catch (error) {
      cleanupError = error;
    }
  }
  await teardownPushForSignOut();
  try {
    const { error } = await supabase.auth.signOut({ scope });
    if (error) throw new Error(error.message);
  } finally {
    try {
      if (ownerId) await clearOfflineLibrary(ownerId);
    } catch (error) {
      cleanupError = error;
    } finally {
      clearCachedWorkspaceStorage();
      clearAuthLocalState();
    }
  }
  if (cleanupError) throw new Error('Signed out, but offline library cleanup could not be completed.');
}

/** How long the first session read may take before the app shows Welcome. */
export const SESSION_STARTUP_TIMEOUT_MS = 8000;

/**
 * The first `getSession()` read resolves the splash screen. On a stalled
 * network it can hang forever, so it is raced against a deadline: a timeout
 * answers "signed out", which is the same clean state a failed read gives.
 */
function readInitialSession(): Promise<Session | null> {
  return new Promise((resolve) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = (session: Session | null) => {
      if (settled) return;
      settled = true;
      if (timer !== undefined) clearTimeout(timer);
      resolve(session);
    };
    timer = setTimeout(() => finish(null), SESSION_STARTUP_TIMEOUT_MS);
    supabase.auth
      .getSession()
      .then(({ data }) => finish(data.session ?? null))
      .catch(() => finish(null));
  });
}

export function subscribeToAuthState(
  callback: (event: AuthChangeEvent | 'INITIAL', session: Session | null, onPurpose?: boolean) => void
): () => void {
  let active = true;
  void readInitialSession().then((session) => {
    if (active) callback('INITIAL', session);
  });

  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    const onPurpose = event === 'SIGNED_OUT' ? takeSignOutWasAsked() : true;
    if (event === 'SIGNED_OUT') {
      clearCachedWorkspaceStorage();
      // The session may have ended elsewhere (revoked, expired, another tab):
      // delete the FCM token locally; no session is needed for that.
      startLocalPushTeardown();
    }
    if (active) callback(event, session, onPurpose);
  });

  return () => {
    active = false;
    data.subscription.unsubscribe();
  };
}
