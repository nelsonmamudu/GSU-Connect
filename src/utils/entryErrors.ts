import {graduateError} from './entryRules';
import { ClientCooldownError } from './cooldownError';

// Only exact, application-owned copy may pass through; never append backend detail.
const allowed = new Set(['The security check didn’t finish. Please try again.',
  "An account with this Matric Number / Staff ID already exists. Try signing in instead.",
  "Attach proof of staff status or choose email or vouching.",
  "Attach your selected proof of staff status, or choose email or vouching.",
  "Choose a JPEG, PNG, WebP or PDF.",
  "Choose a nonempty JPEG, PNG, WebP or PDF.",
  "Choose a nonempty proof image or PDF.",
  "Choose a staff ID photo.",
  "Choose a staff verification method.",
  "Could not attach proof. Please try again.",
  "Could not prepare a legible photo under 1 MB. Choose a smaller photo or PDF.",
  "Could not send the reset email. Please check your connection and try again.",
  "Department or office must be at least 2 characters.",
  "Full name must be at least 2 characters.",
  "Identifier is too long.",
  "Matric number or Staff ID must have at least 3 alphanumeric characters.",
  "PDF exceeds the 3 MB limit. Choose a smaller PDF.",
  "Password is incorrect.",
  "Password must be at least 8 characters.",
  "Password must include at least one letter.",
  "Password must include at least one number.",
  "That password is too common. Choose something less guessable.",
  "Password cannot be your name.",
  "Password cannot be your ID number.",
  "Password cannot be your phone number.",
  "Password cannot be your email address.",
  "Please confirm you are 16 or older and accept the Terms of Use and Privacy Policy.",
  "Confirm that you are 16 or older to create an account",
  "You must be 16 or older to join.",
  "Enter a valid date of birth.",
  "Enter the 8-character invite code from your class rep.",
  "This invite code is invalid or has already been used up.",
  "We couldn't complete registration with those details. Check your entries or contact support.",
  "Security check failed, refresh and try again.",
  "Photo is too large",
  "Please enter a valid Matric Number, Staff ID or email.",
  "Please enter a valid email address.",
  "Please enter a valid email address. Password reset links are sent there.",
  "Please enter a valid matric number or staff ID.",
  "Please enter a valid phone number (e.g. 0803 123 4567).",
  "Enter your Matric Number, Staff ID or email.",
  "Please enter your current password.",
  "Please select or enter your department (at least 2 characters).",
  "Please select or enter your department or office (at least 2 characters).",
  "Please select your department",
  "Please select your department or office",
  "Please select your level",
  "Registration did not return a user account. Please try again.",
  "Sign in to upload verification proof.",
  "Too many password reset requests. Please wait a few minutes and try again.",
  "Storage rejected the upload. Please try again, and contact support if it keeps failing.",
  "The upload could not reach storage. Check your connection and try again.",
  "This file is larger than the limit for this upload.",
  "This file type is not allowed here.",
  "Upload failed. Please try again.",
  "Media uploads are temporarily disabled until storage is connected",
  "Your session expired. Sign in again to upload this file.",
  "Verification file exceeds the 3 MB limit. Please choose a smaller file.",
  "Verification file exceeds the 3 MB limit. Please pick a smaller image.",
]);
/**
 * Exact-match allowlist. The graduate message is configuration-dependent, so it
 * is compared against the currently configured year rather than frozen into the
 * set at module load.
 */
export function isAllowedEntryError(msg: string): boolean {
  return allowed.has(msg) || msg === graduateError();
}

export function friendlyEntryError(err: unknown, fallback: string): string {
  const msg = err instanceof Error ? err.message : '';
  return isAllowedEntryError(msg) ? msg : fallback;
}

export { ClientCooldownError };

export function formatAuthError(err: unknown): string {
  if (err instanceof ClientCooldownError) return `Please wait about ${err.seconds} second${err.seconds === 1 ? '' : 's'} before trying again.`;
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (/captcha|turnstile|security check/.test(lower)) {
    return 'The security check didn’t finish. Please try again.';
  }
  if (/invalid graduation year|graduation year is required|graduate status/.test(lower)) return graduateError();
  if (lower.includes('confirm that you are 16 or older')) return 'Confirm that you are 16 or older to create an account';
  if (lower.includes('16 or older')) return 'You must be 16 or older to join.';
  if (lower.includes('valid date of birth')) return 'Enter a valid date of birth.';
  if (lower.includes('already registered') || lower.includes('already exists') || lower.includes('duplicate')) {
    return 'An account with this Matric Number / Staff ID already exists. Try signing in instead.';
  }
  if (lower.includes('invalid email') || lower.includes('unable to validate email')) {
    return 'Please enter a valid email address or Matric Number / Staff ID.';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect Matric Number, Staff ID, or password.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email address via the verification link in your inbox before signing in.';
  }
  if (lower.includes('password should be at least') || lower.includes('weak')) {
    return 'Password must be at least 8 characters.';
  }
  if (lower.includes('please wait') && (lower.includes('second') || lower.includes('minute'))) {
    return 'Please wait before trying again.';
  }
  if (lower.includes('rate limit') || lower.includes('too many')) {
    return 'Too many attempts. Try again in a few minutes.';
  }
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('network request failed') ||
    lower.includes('load failed')
  ) {
    return 'Network error. Please check your internet connection and try again.';
  }
  return friendlyEntryError(err, 'Unable to complete this request. Please try again.');
}
