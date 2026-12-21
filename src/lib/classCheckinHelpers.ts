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
  if (/just expired/i.test(msg)) {
    return 'That code has just expired. Type the new code shown on screen and try again.';
  }
  if (/incorrect check-in code/i.test(msg)) {
    return 'That code is not correct. Type the new code shown on screen and try again.';
  }
  return msg;
}
