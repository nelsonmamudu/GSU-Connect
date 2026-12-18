/**
 * The landing page's "already signed in" shortcut.
 *
 * Supabase keeps its session in localStorage under a key like
 * `sb-<project-ref>-auth-token`. When one of those keys holds an access
 * token, a desktop visitor belongs inside the app, not on the front door,
 * so the landing page replaces the location with /?app=web — the proxy's
 * desktop-only door into the web app.
 *
 * Phones never take this shortcut: they keep the landing page and its
 * install routes (Android gets the APK, iPhone gets Add to Home Screen).
 * The installed iPhone app, which starts at /?app=pwa, must never be
 * bounced out of its own start URL either.
 */

/** The slice of Storage the check needs, so tests can pass a fake. */
export interface StorageLike {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
}

/** The hosts where the landing page may open the app — same rule as proxy.js. */
export function isAppHost(hostname: string): boolean {
  return hostname === 'gsuconnect.com' || hostname.endsWith('.vercel.app');
}

/** localStorage, or null when it is unavailable (private mode, blocked storage). */
export function browserStorage(): StorageLike | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/**
 * True when any `sb-*-auth-token` entry parses to a JSON session carrying an
 * access token. A corrupt entry is treated as signed out, and the scan keeps
 * going: one broken value must not hide a valid session.
 */
export function hasSupabaseSession(storage: StorageLike | null | undefined): boolean {
  if (!storage) return false;
  let keys: string[];
  try {
    keys = [];
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (key) keys.push(key);
    }
  } catch {
    return false; // storage blocked: treat as signed out
  }
  for (const key of keys) {
    if (!key.startsWith('sb-') || !key.endsWith('-auth-token')) continue;
    try {
      const raw = storage.getItem(key);
      if (!raw) continue;
      const value: unknown = JSON.parse(raw);
      if (
        typeof value === 'object' &&
        value !== null &&
        'access_token' in value &&
        typeof (value as { access_token: unknown }).access_token === 'string' &&
        (value as { access_token: string }).access_token !== ''
      ) {
        return true;
      }
    } catch {
      // not JSON, not a session — keep looking
    }
  }
  return false;
}

export interface OpenAppCheck {
  hostname: string;
  /** Android/iPhone browsers (the proxy's phone test) keep the landing page. */
  phone: boolean;
  /** The installed iPhone app at /?app=pwa must never be redirected. */
  installedIphone: boolean;
  storage: StorageLike | null | undefined;
}

/**
 * A signed-in desktop visitor skips the front door and opens the app;
 * everything else — signed out, phone, foreign host, installed iPhone app —
 * stays on the landing page.
 */
export function shouldOpenApp({ hostname, phone, installedIphone, storage }: OpenAppCheck): boolean {
  if (phone || installedIphone) return false;
  if (!isAppHost(hostname)) return false;
  return hasSupabaseSession(storage);
}
