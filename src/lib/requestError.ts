export const OFFLINE_MESSAGE = 'You appear to be offline. Check your connection and try again.';

/** What Chrome, Firefox and Safari each say when a request never left the phone. */
const NEVER_SENT = /failed to fetch|networkerror|network request failed|load failed/i;

/** True when a request failed for want of a connection, not because the server refused it. */
export function isConnectionError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  return NEVER_SENT.test(raw);
}

/**
 * The sentence to show for a failed action.
 *
 * Server refusals already carry a readable message and are passed on. A dropped
 * connection arrives as the browser's own "TypeError: Failed to fetch", which
 * is never shown.
 */
export function requestErrorText(error: unknown, fallback: string): string {
  if (isConnectionError(error)) return OFFLINE_MESSAGE;
  return (error instanceof Error && error.message) || fallback;
}
