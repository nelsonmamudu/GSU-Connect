export function isCheckinBackendUnavailableError(err: unknown): boolean {
  const code = (err as { code?: string })?.code ?? '';
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    code === 'PGRST202' ||
    code === '42883' ||
    /could not find the function/i.test(msg) ||
    /does not exist/i.test(msg)
  );
}

export const CHECKIN_CODE_STEP_SECONDS = 20;
export const CHECKIN_CODE_LENGTH = 6;
/**
 * No lookalike characters: no I, O, 0 or 1. The length is 32, which divides
 * 256, so mapping a digest byte with modulo 32 stays even.
 * This must match the SQL in 20261317_fix_class_checkin_roster.sql.
 */
export const CHECKIN_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function checkinStepForTime(epochMs: number): number {
  return Math.floor(epochMs / 1000 / CHECKIN_CODE_STEP_SECONDS);
}

export function checkinWindowEndsAtMs(step: number): number {
  return (step + 1) * CHECKIN_CODE_STEP_SECONDS * 1000;
}

export function checkinSecondsLeft(epochMs: number): number {
  const step = checkinStepForTime(epochMs);
  const left = Math.ceil((checkinWindowEndsAtMs(step) - epochMs) / 1000);
  return Math.min(CHECKIN_CODE_STEP_SECONDS, Math.max(0, left));
}

export function checkinCodeFromBytes(bytes: ArrayLike<number>): string {
  let code = '';
  for (let i = 0; i < CHECKIN_CODE_LENGTH; i += 1) {
    const byte = bytes[i] ?? 0;
    code += CHECKIN_CODE_ALPHABET[byte % CHECKIN_CODE_ALPHABET.length];
  }
  return code;
}

export function normalizeCheckinCode(value: string): string {
  return value.toUpperCase().replace(/[\s-]/g, '');
}

/**
 * Derive the code for one 20 second step on the lecturer device.
 * This mirrors the SQL exactly: HMAC-SHA256 with the session secret text as
 * the key and the step number as the message, then the first six digest
 * bytes mapped into the alphabet. Only the session creator ever receives
 * the secret. A student device never calls this with a secret.
 */
export async function deriveCheckinCode(secret: string, step: number): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error('Code derivation is not available on this device.');
  const encoder = new TextEncoder();
  const key = await subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await subtle.sign('HMAC', key, encoder.encode(String(step)));
  return checkinCodeFromBytes(new Uint8Array(signature));
}

/** The design's words for a wrong or rotated code, used in both cases. */
export const CHECKIN_CODE_CHANGED_COPY = 'That code has changed. Look at the board for the new one.';

/** The one line the sheet keeps at the foot, replacing "not official attendance". */
export const CHECKIN_CORRECTION_COPY = 'Your lecturer can correct this record.';

/** The location pre-prompt. Shown as a card before the system dialog, once. */
export const CHECKIN_LOCATION_PROMPT =
  'GSU-Connect uses your location only while you check in to a class. It never tracks you in the background.';

/**
 * "Checked in · 24 of 64 here".
 *
 * Both numbers come from the server: `attendee_count` is the session's records
 * and `expected_count` the approved students of that department and level. A
 * missing class size drops the second half rather than inventing one.
 */
export function checkinCountLine(attendeeCount: number, expectedCount: number | null | undefined): string {
  const here = Math.max(0, Math.floor(attendeeCount) || 0);
  const expected = typeof expectedCount === 'number' && expectedCount > 0 ? Math.floor(expectedCount) : null;
  return expected === null ? `${here} here` : `${here} of ${expected} here`;
}

/** What the check-in card says about the location flag. Never a refusal. */
export function checkinFlagNote(flag: 'location_off' | 'far_from_room' | null | undefined): string | null {
  if (flag === 'location_off') return 'Location is off. Your check-in still counts.';
  if (flag === 'far_from_room') return 'Your check-in was recorded but flagged for the lecturer to review.';
  return null;
}

export function friendlyCheckinSubmitError(err: unknown): string {
  const prop = (err as { message?: unknown } | null)?.message;
  const msg =
    err instanceof Error
      ? err.message
      : typeof prop === 'string' && prop
        ? prop
        : err == null
          ? ''
          : String(err);
  if (/has changed|just expired|not the one on the board/i.test(msg)) return CHECKIN_CODE_CHANGED_COPY;
  if (/session has closed|check-in window has closed/i.test(msg)) {
    return 'This check-in has ended. Ask your lecturer to open a new one.';
  }
  if (/has not opened yet|opens ten minutes before/i.test(msg)) {
    return 'Check-in opens ten minutes before the class starts.';
  }
  if (/another department|another level|not for your class/i.test(msg)) {
    return 'This check-in is not for your class.';
  }
  if (/only the lecturer of this class can open check-in/i.test(msg)) {
    return 'Only the lecturer of this class can open check-in.';
  }
  if (/disabled/i.test(msg)) return 'Class check-in is switched off right now.';
  return msg;
}
