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
 * The counselling unit's phone number, for the "Get help now" card on the
 * self-harm branch of the report sheet (design p.81).
 *
 * Deliberately empty: the atlas names the hours (Mon–Fri, 8 AM – 6 PM) but no
 * number, and an emergency line is not something to invent. Until the unit
 * publishes one and it is set here, the card shows the hours and drops the call
 * button rather than dialling a number that may not answer.
 */
export const CAMPUS_COUNSELLING_LINE: string = '';
