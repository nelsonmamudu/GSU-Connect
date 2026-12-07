// Self-update for the installed Android app.
//
// The APK ships its own copy of the web build, so a new deploy on the server is
// invisible to a phone until a new APK is installed. Nothing in the Play Store
// arrangement applies yet: the APK is handed out directly, so the app has to
// notice a newer release itself and offer to install it.
//
// The releases are published by `.github/workflows/android-apk-release.yml` on
// this repository, tagged `android-v<versionName>`. GitHub's release API answers
// cross-origin and needs no key — and that is also its weakness: the keyless
// quota is 60 requests an hour per *address*, not per phone, so a campus NAT or
// a carrier's CGNAT is one address for everybody behind it. The app therefore
// makes one request per launch at most, keeps six hours between answered
// requests, and treats a 403 or 429 as "not this launch" rather than an error.
// Nothing here is ever shown to the student except a newer version.
import { useCallback, useEffect, useState } from 'react';
import { isNativeShell } from './platform';

const RELEASES_URL = 'https://api.github.com/repos/nelsonmamudu/GSU-Connect/releases?per_page=30';
const TAG_PREFIX = 'android-v';

/**
 * Where the six-hour throttle is stored.
 *
 * `localStorage` inside the app's WebView, one key, whose value is the Unix
 * epoch in milliseconds (`String(Date.now())`) of the last check GitHub
 * *answered*. It survives a restart because that storage is the app's own data
 * directory, and it dies with that data on a reinstall or "Clear storage" —
 * which costs exactly one extra request.
 */
export const CHECK_STORAGE_KEY = 'gsu-connect:apk-check';

/** Six hours between answered checks: a released APK is rare. */
export const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

export interface ApkUpdate {
  version: string;
  url: string;
  sizeBytes: number;
}

type ReleaseAsset = { name?: string; browser_download_url?: string; size?: number };
type Release = {
  tag_name?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: ReleaseAsset[];
};

function versionParts(text: string): number[] | null {
  const cleaned = text.trim().replace(/^v/i, '');
  if (!/^\d+(\.\d+)*$/.test(cleaned)) return null;
  return cleaned.split('.').map((part) => Number.parseInt(part, 10));
}

/** True when `published` is a strictly newer version than `installed`. */
export function isNewerVersion(published: string, installed: string): boolean {
  const next = versionParts(published);
  const current = versionParts(installed);
  if (!next || !current) return false;
  const length = Math.max(next.length, current.length);
  for (let i = 0; i < length; i += 1) {
    const left = next[i] ?? 0;
    const right = current[i] ?? 0;
    if (left > right) return true;
    if (left < right) return false;
  }
  return false;
}

export type ThrottleStore = Pick<Storage, 'getItem' | 'setItem'>;

/** `localStorage`, or null where it is absent (Node) or blocked (private mode). */
function throttleStore(): ThrottleStore | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** True when a check GitHub answered is less than six hours old. */
export function recentlyChecked(store: ThrottleStore | null, now: number): boolean {
  if (!store) return false;
  try {
    const stamp = Number(store.getItem(CHECK_STORAGE_KEY) || 0);
    return Number.isFinite(stamp) && stamp > 0 && now - stamp < CHECK_INTERVAL_MS;
  } catch {
    return false;
  }
}

/** Starts the six hours. Called only once GitHub has answered. */
export function markChecked(store: ThrottleStore | null, now: number): void {
  if (!store) return;
  try {
    store.setItem(CHECK_STORAGE_KEY, String(now));
  } catch {
    // Storage full or blocked: the in-memory guard for this launch still holds.
  }
}

/**
 * What one call to the releases API produced.
 *
 * `rate-limited` is a first-class answer, not an error. GitHub reports a spent
 * quota as 403 or 429 and the only useful response is to stop asking: the
 * address, not this phone, has used the hour's requests, so retrying in the same
 * launch cannot succeed — and the student must never be told about it.
 */
export type ApkCheckResult =
  | { status: 'update'; update: ApkUpdate }
  | { status: 'current' }
  | { status: 'rate-limited' }
  | { status: 'unavailable' };

/**
 * One GET to the releases API: the newest published APK release that is newer
 * than `installed`, if any. Never throws; every failure is a status.
 */
export async function checkForApkUpdate(
  installed: string,
  request: typeof fetch = fetch
): Promise<ApkCheckResult> {
  let response: Response;
  try {
    response = await request(RELEASES_URL, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
    });
  } catch {
    // Offline, DNS, TLS, a captive portal: not an answer, so not a throttle.
    return { status: 'unavailable' };
  }

  // 403 and 429 are both how GitHub says "rate limit": the primary 60/hour for
  // an unauthenticated address, or a secondary one for bursts. Either way the
  // answer is the same, and it is not this phone's fault.
  if (response.status === 403 || response.status === 429) return { status: 'rate-limited' };
  if (!response.ok) return { status: 'unavailable' };

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { status: 'unavailable' };
  }
  if (!Array.isArray(body)) return { status: 'unavailable' };
  const releases = body as Release[];

  let best: ApkUpdate | null = null;
  for (const release of releases) {
    if (!release || release.draft || release.prerelease) continue;
    const tag = typeof release.tag_name === 'string' ? release.tag_name : '';
    if (!tag.startsWith(TAG_PREFIX)) continue;
    const version = tag.slice(TAG_PREFIX.length);
    if (!isNewerVersion(version, installed)) continue;
    const asset = (release.assets || []).find(
      (item) => typeof item.browser_download_url === 'string' && /\.apk$/i.test(item.name || '')
    );
    if (!asset?.browser_download_url) continue;
    const candidate: ApkUpdate = {
      version,
      url: asset.browser_download_url,
      sizeBytes: typeof asset.size === 'number' ? asset.size : 0,
    };
    if (!best || isNewerVersion(candidate.version, best.version)) best = candidate;
  }

  return best ? { status: 'update', update: best } : { status: 'current' };
}

export type LaunchCheckStatus = 'update' | 'current' | 'rate-limited' | 'unavailable' | 'skipped';

export interface LaunchCheck {
  /** The newer release, when `status` is `update`. */
  update: ApkUpdate | null;
  /**
   * `skipped` means no request was made at all: this launch already asked, or
   * the six hours have not passed. It is not a failure and shows nothing.
   */
  status: LaunchCheckStatus;
}

export interface UpdateCheckerOptions {
  /** Injected in tests; defaults to the global fetch. */
  request?: typeof fetch;
  /** `null` disables the six-hour throttle; `undefined` reads localStorage. */
  store?: ThrottleStore | null;
  /** Injected clock in tests; defaults to `Date.now`. */
  now?: () => number;
}

export interface UpdateChecker {
  check(installed: string | null): Promise<LaunchCheck>;
}

const SKIPPED: LaunchCheck = { update: null, status: 'skipped' };

/**
 * One launch's single check, with its two in-memory guards.
 *
 * `checkedThisLaunch` allows at most one request per launch (a remount must not
 * ask twice) and `rateLimitedThisLaunch` stops a second one after GitHub has
 * already said no. Neither is persisted: they live as long as the WebView, which
 * is exactly one launch. Backing off to the next launch is what a 403/429 buys.
 *
 * The six-hour stamp is written only when GitHub *answered*. A phone with no
 * network, a 5xx, or a rate limit must not cost the next launch its turn: that
 * was the old order (stamp, then request), and one request made while the bus
 * Wi-Fi was down could hide an update for six hours.
 */
export function createUpdateChecker(options: UpdateCheckerOptions = {}): UpdateChecker {
  const request = options.request ?? fetch;
  const now = options.now ?? Date.now;
  const fixedStore = options.store;
  let checkedThisLaunch = false;
  let rateLimitedThisLaunch = false;

  return {
    async check(installed) {
      const store = fixedStore === undefined ? throttleStore() : fixedStore;
      // The persisted window first: it is the cheap one and the one that
      // survives a restart.
      if (recentlyChecked(store, now())) return SKIPPED;
      if (checkedThisLaunch || rateLimitedThisLaunch) return SKIPPED;
      // No version to compare against: no request, and no stamp, so the next
      // launch tries again.
      if (!installed) return { update: null, status: 'unavailable' };

      checkedThisLaunch = true;
      const result = await checkForApkUpdate(installed, request);

      if (result.status === 'rate-limited') {
        rateLimitedThisLaunch = true;
        return { update: null, status: 'rate-limited' };
      }
      if (result.status === 'unavailable') return { update: null, status: 'unavailable' };

      markChecked(store, now());
      return {
        update: result.status === 'update' ? result.update : null,
        status: result.status,
      };
    },
  };
}

/** One checker for the app's lifetime: one WebView is one launch. */
const updateChecker = createUpdateChecker();

async function installedVersion(): Promise<string | null> {
  try {
    const { App } = await import('@capacitor/app');
    const info = await App.getInfo();
    return info.version || info.build || null;
  } catch {
    return null;
  }
}

export type InstallOutcome = 'opened-installer' | 'opened-settings' | 'opened-browser';

/**
 * Downloads the APK to the app cache and hands it to Android's installer.
 *
 * A cache file is deliberate: the package never needs to outlive the install,
 * and it is inside the directory the app's FileProvider already exposes. If the
 * phone has not allowed installs from this app, Android's settings screen opens
 * and the next tap installs.
 */
export async function downloadAndInstall(update: ApkUpdate): Promise<InstallOutcome> {
  const [{ Filesystem, Directory }, { Capacitor, registerPlugin }] = await Promise.all([
    import('@capacitor/filesystem'),
    import('@capacitor/core'),
  ]);

  if (!Capacitor.isPluginAvailable('AppUpdater')) {
    window.open(update.url, '_blank');
    return 'opened-browser';
  }

  const folder = 'apk-updates';
  try {
    await Filesystem.mkdir({ path: folder, directory: Directory.Cache, recursive: true });
  } catch {
    // Already there, or the platform creates it on write.
  }

  const downloaded = await Filesystem.downloadFile({
    url: update.url,
    path: `${folder}/gsu-connect-${update.version}.apk`,
    directory: Directory.Cache,
  });

  // Android reports this as a file:// URI; the plugin accepts either form.
  const uri = downloaded?.path;
  if (!uri) throw new Error('The update did not download.');

  const AppUpdater = registerPlugin<{ install: (options: { uri: string }) => Promise<void> }>(
    'AppUpdater'
  );
  try {
    await AppUpdater.install({ uri });
    return 'opened-installer';
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === 'ALLOW_UNKNOWN_SOURCES') return 'opened-settings';
    window.open(update.url, '_blank');
    return 'opened-browser';
  }
}

export type ApkUpdateState = 'idle' | 'working' | 'error';

export function useApkUpdate(): {
  update: ApkUpdate | null;
  state: ApkUpdateState;
  message: string | null;
  install: () => void;
  dismiss: () => void;
} {
  const [update, setUpdate] = useState<ApkUpdate | null>(null);
  const [state, setState] = useState<ApkUpdateState>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!isNativeShell()) return;
    let alive = true;
    void (async () => {
      const installed = await installedVersion();
      const result = await updateChecker.check(installed);
      if (alive && result.update) setUpdate(result.update);
      // Nothing else is set from here. A rate limit, an offline phone or a
      // GitHub outage is not the student's problem: it produces no banner, no
      // message and no error, and the next launch tries again.
    })();
    return () => {
      alive = false;
    };
  }, []);

  const install = useCallback(() => {
    if (!update || state === 'working') return;
    setState('working');
    setMessage('Downloading the update…');
    void downloadAndInstall(update)
      .then((outcome) => {
        setState('idle');
        setMessage(
          outcome === 'opened-settings'
            ? 'Allow installs from GSU Connect, then tap Update again.'
            : outcome === 'opened-browser'
              ? 'Opening the download in your browser.'
              : 'Finish the install in the Android prompt.'
        );
      })
      .catch(() => {
        setState('error');
        setMessage('The update could not be downloaded. Check your connection and try again.');
      });
  }, [update, state]);

  return {
    update: dismissed ? null : update,
    state,
    message,
    install,
    dismiss: () => setDismissed(true),
  };
}
