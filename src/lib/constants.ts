// Shared product constants.
//
// Support mailboxes are referenced from several screens (sign-in, legal copy,
// profile, status gate). Keep the address in one place so a future change is a
// single edit instead of a hunt across components.

/** Human-readable support address shown in the UI. */
export const SUPPORT_EMAIL = 'support@gsuconnect.com';

/** `mailto:` target for support links. */
export const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}`;

/**
 * The counselling unit's phone number, for the "Call campus counselling" row on
 * the help card that a self-harm report opens (design p.81).
 *
 * ⚠ PLACEHOLDER — 08000000000 is not a GSU number and nobody answers it. The
 * atlas names the hours (Mon–Fri, 8 AM – 6 PM) but never a number, so this
 * string exists to stand in for the real line while the row is built and
 * captured; it must be replaced with the published counselling number before
 * launch. It is one edit in one place for exactly that reason.
 *
 * `tel:` needs the bare digits, so the value is stored bare and the UI may
 * format it for display separately.
 */
export const CAMPUS_COUNSELLING_LINE: string = '08000000000';
