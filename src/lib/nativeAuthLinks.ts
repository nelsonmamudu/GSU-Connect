import { supabase } from './supabase';
import { isNativeAuthCallback } from './nativeAuthUrl';

/** Scheme and path registered for the installed app; see AndroidManifest.xml. */
export const NATIVE_AUTH_SCHEME = 'gsuconnect';
export const NATIVE_AUTH_CALLBACK = `${NATIVE_AUTH_SCHEME}://auth/callback`;

/**
 * Email links come back as gsuconnect://auth/callback#access_token=...&refresh_token=...
 * The WebView's own address stays https://localhost, so Supabase cannot read the
 * tokens out of a URL by itself. Android hands us the link instead, and we pass
 * the tokens on so the person lands in the app already signed in.
 */
export async function handleNativeAuthLink(rawUrl: string): Promise<void> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return;
  }
  if (url.protocol !== `${NATIVE_AUTH_SCHEME}:`) return;

  // gsuconnect://auth/recovery#recovery-confirm=<token> is the recovery-inbox
  // link. It carries no session, only a token, so it is handed to the same
  // sessionStorage key RecoveryEmailConfirm reads from the web link.
  if (url.host === 'auth' && url.pathname.replace(/\/+$/, '') === '/recovery') {
    const token = new URLSearchParams(url.hash.replace(/^#/, '')).get('recovery-confirm') || '';
    if (!/^[a-f0-9]{64}$/.test(token)) return;
    try {
      sessionStorage.setItem('gsu_recovery_confirm', token);
    } catch {
      return;
    }
    window.dispatchEvent(new Event('gsu:recovery-email'));
    return;
  }

  // Only the registered callback may install a session. Other links using
  // this scheme (including recovery links) must never be treated as callbacks.
  if (!isNativeAuthCallback(url, NATIVE_AUTH_SCHEME)) return;

  const params = new URLSearchParams(url.hash.replace(/^#/, '') || url.search);
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  if (!accessToken || !refreshToken) return;

  const { error } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  if (error) throw error;

  if (params.get('type') === 'recovery') {
    window.dispatchEvent(new CustomEvent('gsu:password-recovery'));
  }
}
