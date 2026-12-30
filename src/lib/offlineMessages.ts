// Plain-language copy for network failures. Raw exceptions such as
// "TypeError: Failed to fetch" are internal detail and must never reach a
// student-facing error message.

import { OFFLINE_MESSAGE } from './requestError';

export const OFFLINE_SEND_MESSAGE =
  'You are offline. Your message was not sent. Try again when you have signal.';

export const OFFLINE_WORKSPACE_MESSAGE =
  'You are offline. Connect to the internet to refresh.';

const NETWORK_FAILURE_PATTERN =
  /failed to fetch|networkerror|network request failed|load failed|fetch failed|typeerror: failed to fetch/i;

/** True when a rejected request looks like a lost connection rather than a server reply. */
export function isNetworkFailure(error: unknown): boolean {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : '';
  return NETWORK_FAILURE_PATTERN.test(message);
}

/** Friendly text for a failed message send. Keeps real server messages intact. */
export function friendlySendError(
  error: unknown,
  fallback = 'Message could not be sent.',
): string {
  if (
    (typeof navigator !== 'undefined' && navigator.onLine === false) ||
    isNetworkFailure(error)
  ) {
    return OFFLINE_SEND_MESSAGE;
  }
  return error instanceof Error && error.message ? error.message : fallback;
}

/** Replace raw fetch exceptions inside workspace error strings. */
export function friendlyWorkspaceError(message: string | null | undefined): string | null {
  if (!message) return null;
  if (isNetworkFailure(message)) return OFFLINE_MESSAGE;
  return message;
}
