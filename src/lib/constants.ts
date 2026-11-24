// Shared product constants.
//
// Support mailboxes are referenced from several screens (sign-in, legal copy,
// profile, status gate). Keep the address in one place so a future change is a
// single edit instead of a hunt across components.

/** Human-readable support address shown in the UI. */
export const SUPPORT_EMAIL = 'support@gsuconnect.com';

/** `mailto:` target for support links. */
export const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}`;
