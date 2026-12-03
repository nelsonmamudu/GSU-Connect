/**
 * The little that the web push path and the installed-app path must agree on.
 *
 * Kept apart from both so `push.ts` can stay browser-only and the Capacitor
 * plugin can stay in a chunk that a browser never downloads.
 */
export type PushState = 'unsupported' | 'not_configured' | 'default' | 'granted' | 'denied';

/** One place for the stored token, whichever platform minted it. */
export const PUSH_TOKEN_KEY = 'gsu:push-token';

// Android has no synchronous permission call, so the plugin's last answer is
// cached here and read by `currentPushState()`.
let nativeState: PushState = 'default';

export const getNativePushState = (): PushState => nativeState;

export const setNativePushState = (state: PushState): void => {
  nativeState = state;
};
