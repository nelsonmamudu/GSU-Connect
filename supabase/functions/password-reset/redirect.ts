/** Accept only a configured HTTPS origin, not a pattern, credential or redirect path. */
export function resetOrigin(appUrl?: string, allowed?: string): string | null {
  function origin(value: string) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password && url.href === url.origin + '/' ? url.origin : null;
    } catch { return null; }
  }
  const target = origin(appUrl || '');
  return target && allowed?.split(',').some(s => origin(s.trim()) === target) ? target + '/' : null;
}

/**
 * The installed app's callback, matching the intent filter in AndroidManifest.xml
 * (`scheme="gsuconnect" host="auth"`) and NATIVE_AUTH_CALLBACK in the app.
 *
 * It is a constant, never assembled from the request: a caller cannot use it to
 * redirect a reset anywhere else.
 */
export const NATIVE_AUTH_REDIRECT = 'gsuconnect://auth/callback';

/**
 * Where a reset link may return to.
 *
 * A browser gets one of the configured https origins. The installed app asks for
 * its own scheme explicitly and is sent the one registered callback above. Any
 * other value is a configuration error and returns null.
 */
export function resetRedirect(target?: string, allowed?: string): string | null {
  const https = resetOrigin(target, allowed);
  if (https) return https;
  if ((target || '').trim() === NATIVE_AUTH_REDIRECT) return NATIVE_AUTH_REDIRECT;
  return null;
}
