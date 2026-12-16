// Self-update for the installed Android app.
//
// The APK ships its own copy of the web build, so a new deploy on the server is
// invisible to a phone until a new APK is installed. Nothing in the Play Store
// arrangement applies yet: the APK is handed out directly, so the app has to
// notice a newer release itself and offer to install it.
//
// The releases are published by `.github/workflows/android-apk-release.yml` on
// this repository, tagged `android-v<versionName>`. The app asks for the newest
// one through a small manifest the workflow publishes as a release asset
// (`android-update.json`): a release download is not a release API call, so it
// does not use GitHub's keyless quota of 60 requests an hour per *address* —
// the quota a campus NAT or a carrier's CGNAT would otherwise spend for
// everybody behind it. The releases API is only the fallback, for releases
// published before the workflow wrote a manifest. Either way the app makes one
// check per launch at most, keeps six hours between answered requests, and
// treats a 403 or 429 as "not this launch" rather than an error. Nothing here
// is ever shown to the student except a newer version.
import { useCallback, useEffect, useState } from 'react';
import { isNativeShell } from './platform';

const RELEASES_URL = 'https://api.github.com/repos/nelsonmamudu/GSU-Connect/releases?per_page=30';
/**
 * The update manifest, published as a release asset by
 * `.github/workflows/android-apk-release.yml` on the same `android-v` tag.
 *
 * A release download is not a release API call: it does not use the keyless
 * 60/hour quota, so a campus NAT no longer spends it. The app reads this
 * first and only falls back to the API when the manifest is missing (a
 * release published before the workflow wrote one) or unusable.
 */
export const MANIFEST_URL =
  'https://github.com/nelsonmamudu/GSU-Connect/releases/latest/download/android-update.json';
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
  /**
   * The SHA-256 the release notes publish for this APK (`release.body`), lower
   * case, or null when the release does not state one. `downloadAndInstall`
   * refuses an APK whose digest does not match, so a release published before
   * the notes carried a checksum is offered but cannot install itself.
   */
  sha256: string | null;
}

type ReleaseAsset = { name?: string; browser_download_url?: string; size?: number };
type Release = {
  tag_name?: string;
  draft?: boolean;
  prerelease?: boolean;
  body?: string;
  assets?: ReleaseAsset[];
};

/**
 * The checksum the release notes print, or null.
 *
 * `android-apk-release.yml` writes exactly one such line into the notes:
 *
 *   SHA-256 (both APK names, same file): <64 hex>
 *
 * It is the only checksum in a release body, so this takes the first match
 * rather than trying to associate a line with an asset name. Matching is
 * deliberately narrow: a bare 64-hex string elsewhere in the notes must not be
 * mistaken for the APK's digest.
 */
export function publishedSha256(body: string | undefined): string | null {
  if (typeof body !== 'string') return null;
  // Same line only ([^\n]), and the digest must stand alone: the lookarounds
  // stop "SHA-256: aaaa…" from matching a 64-character slice of a longer run of
  // hex. Searching the line rather than the whole body is what makes
  // "SHA-256 (both APK names, same file): …" work — "both" contains hex
  // letters, so a [^0-9a-f] gap cannot span it.
  const match = /SHA-256[^\n]*?(?<![0-9a-fA-F])([0-9a-fA-F]{64})(?![0-9a-fA-F])/i.exec(body);
  return match ? match[1].toLowerCase() : null;
}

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

/**
 * The manifest's fields, as written by the release workflow. Only the four
 * that map to `ApkUpdate` are read here; `versionCode`, `minVersion`, `notes`
 * and `publishedAt` are for humans and future checks.
 */
type ApkManifest = {
  version?: unknown;
  url?: unknown;
  sizeBytes?: unknown;
  sha256?: unknown;
};

/**
 * A manifest body as an `ApkUpdate`, or null when it cannot be trusted.
 *
 * The bar is the same as the API path's: a version that parses and a download
 * URL. A checksum is read when one is stated (and normalised to lower case);
 * without one the update is offered but `downloadAndInstall` refuses it, so a
 * manifest that omits it fails closed rather than installing unverified. A
 * manifest that fails the bar is not an update at all — the caller falls back
 * to the releases API, so a malformed file never becomes a broken install.
 */
export function parseApkManifest(body: unknown): ApkUpdate | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const manifest = body as ApkManifest;
  if (typeof manifest.version !== 'string' || !versionParts(manifest.version)) return null;
  if (typeof manifest.url !== 'string' || !manifest.url.startsWith('https://')) return null;
  const sha256 =
    typeof manifest.sha256 === 'string' && /^[0-9a-fA-F]{64}$/.test(manifest.sha256)
      ? manifest.sha256.toLowerCase()
      : null;
  const sizeBytes =
    typeof manifest.sizeBytes === 'number' &&
    Number.isFinite(manifest.sizeBytes) &&
    manifest.sizeBytes >= 0
      ? manifest.sizeBytes
      : 0;
  return { version: manifest.version, url: manifest.url, sizeBytes, sha256 };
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
 * One GET to the update manifest: the published APK, if it is newer than
 * `installed`. Returns null when the manifest cannot be used — offline, a
 * 404 from an older release, or a body that does not parse — so the caller
 * falls back to the releases API. Never throws.
 */
async function checkManifestForApkUpdate(
  installed: string,
  request: typeof fetch
): Promise<ApkCheckResult | null> {
  let response: Response;
  try {
    response = await request(MANIFEST_URL, { cache: 'no-store' });
  } catch {
    return null;
  }
  if (!response.ok) return null;
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return null;
  }
  const update = parseApkManifest(body);
  if (!update) return null;
  if (!isNewerVersion(update.version, installed)) return { status: 'current' };
  return { status: 'update', update };
}

/**
 * The newest published APK that is newer than `installed`, if any: the update
 * manifest first, and the releases API only when the manifest is missing or
 * unusable (a release published before the workflow wrote one). Never throws;
 * every failure is a status.
 */
export async function checkForApkUpdate(
  installed: string,
  request: typeof fetch = fetch
): Promise<ApkCheckResult> {
  // The manifest first: it is a release download, not an API call, so it
  // costs no keyless quota. Only when it is missing or unusable does the
  // releases API below get asked — the path older releases still need.
  const fromManifest = await checkManifestForApkUpdate(installed, request);
  if (fromManifest) return fromManifest;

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
      sha256: publishedSha256(release.body),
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

/** What the Install screen should say, and what the next tap should do. */
export type InstallState =
  | 'opened-installer'
  | 'needs-permission'
  | 'downloading'
  | 'downloaded'
  | 'rejected';

export type InstallOutcome =
  | { state: 'opened-installer' }
  /**
   * Android would not show the install prompt because this app is not allowed
   * to install unknown apps. The settings screen has already been opened; the
   * next tap retries with the permission the user just granted.
   */
  | { state: 'needs-permission' }
  /** The APK is downloaded and verified; the install prompt can be retried. */
  | { state: 'downloaded' }
  /**
   * The APK was refused: its package name is not this app's, or its SHA-256 is
   * not the one the release published. Nothing was handed to the installer.
   * `message` is written for the student, not the log.
   */
  | { state: 'rejected'; message: string };

/** The APK's package name must be this app's, or Android is installing a stranger. */
export const EXPECTED_PACKAGE = 'com.gsuconnect.app';

const PERMISSION_MESSAGE =
  'GSU Connect needs permission to install updates. Turn on "Allow from this source", then come back and tap Install.';

/** Files in the app cache, where the FileProvider can hand them to Android. */
const UPDATE_FOLDER = 'apk-updates';

function updateFileName(update: ApkUpdate): string {
  return `${UPDATE_FOLDER}/gsu-connect-${update.version}.apk`;
}


/** The package name inside an APK, read from the binary AndroidManifest.xml. */
export interface ApkIdentity {
  packageName: string;
  sha256: string;
}

export type ApkVerification =
  | { ok: true }
  | { ok: false; message: string };

/**
 * Refuses an APK that is not this app, or not the file the release published.
 *
 * Two independent checks, because they catch different attacks. The package
 * name catches an APK that would replace a different application (or be
 * refused by Android with a confusing message). The SHA-256 catches a correct
 * package with altered contents: a swapped asset, a truncated download, or a
 * mirror that served something else. Only the checksum the release notes print
 * is accepted, so a release without one fails closed rather than installing
 * unverified.
 */
export function verifyApk(
  update: ApkUpdate,
  identity: ApkIdentity,
  expectedPackage: string = EXPECTED_PACKAGE
): ApkVerification {
  if (identity.packageName !== expectedPackage) {
    return {
      ok: false,
      message: `The update is for a different app (${identity.packageName || 'unknown'}), so it was not installed.`,
    };
  }
  if (!update.sha256) {
    return {
      ok: false,
      message: 'This release does not publish a checksum, so the update could not be verified. Install it from the download page instead.',
    };
  }
  if (identity.sha256.toLowerCase() !== update.sha256.toLowerCase()) {
    return {
      ok: false,
      message: 'The downloaded update did not match its published checksum, so it was not installed. Try again.',
    };
  }
  return { ok: true };
}

export interface InstallDeps {
  /** Opens the install-permission screen for this app. */
  openInstallSettings: () => Promise<void>;
  /** Android's canRequestPackageInstalls(), through the plugin. */
  canInstall: () => Promise<boolean>;
  /** Downloads the APK into the app cache; returns its path. */
  download: (url: string, path: string) => Promise<string>;
  /** The app's own package name, or null when it cannot be read. */
  installedPackage: () => Promise<string | null>;
  /** The APK's package name and SHA-256, from the file on disk. */
  inspect: (path: string) => Promise<ApkIdentity>;
  /** Hands the file to Android's package installer. */
  install: (options: { uri: string }) => Promise<void>;
}

/** The real Capacitor wiring, kept out of the logic so tests can drive it. */
async function nativeDeps(): Promise<InstallDeps | null> {
  const [{ Capacitor, registerPlugin }, { Filesystem, Directory }, { APK_INSPECTOR_PLUGIN }] =
    await Promise.all([
      import('@capacitor/core'),
      import('@capacitor/filesystem'),
      import('./apkInspector'),
    ]);

  if (
    !Capacitor.isPluginAvailable('AppUpdater') ||
    !Capacitor.isPluginAvailable(APK_INSPECTOR_PLUGIN)
  ) {
    return null;
  }

  type UpdaterPlugin = {
    install: (options: { uri: string }) => Promise<void>;
    canInstall: () => Promise<{ allowed: boolean }>;
    openInstallSettings: () => Promise<void>;
  };
  type InspectorPlugin = {
    inspect: (options: { uri: string }) => Promise<{ packageName: string; sha256: string }>;
  };

  const updater = registerPlugin<UpdaterPlugin>('AppUpdater');
  const inspector = registerPlugin<InspectorPlugin>(APK_INSPECTOR_PLUGIN);

  return {
    openInstallSettings: async () => {
      await updater.openInstallSettings();
    },
    canInstall: async () => {
      const result = await updater.canInstall();
      return Boolean(result?.allowed);
    },
    download: async (url, path) => {
      try {
        await Filesystem.mkdir({ path: UPDATE_FOLDER, directory: Directory.Cache, recursive: true });
      } catch {
        // Already there, or the platform creates it on write.
      }
      const downloaded = await Filesystem.downloadFile({
        url,
        path,
        directory: Directory.Cache,
      });
      const uri = downloaded?.path;
      if (!uri) throw new Error('The update did not download.');
      return uri;
    },
    installedPackage: async () => EXPECTED_PACKAGE,
    inspect: async (path) => {
      const result = await inspector.inspect({ uri: path });
      return { packageName: result.packageName, sha256: result.sha256 };
    },
    install: async (options) => {
      await updater.install({ uri: options.uri });
    },
  };
}

/**
 * The install flow, in one place and free of Capacitor so every branch is
 * testable.
 *
 * Order matters. The permission is checked *before* the download: a phone that
 * has not allowed installs would otherwise spend 10 MB of the student's data
 * only to be told it cannot install. The APK is inspected on disk before it is
 * offered to Android, and a refusal never opens a browser.
 */
export async function installUpdate(
  update: ApkUpdate,
  deps: InstallDeps
): Promise<InstallOutcome> {
  // 1. Permission first, so a refusal costs no data.
  let allowed = false;
  try {
    allowed = await deps.canInstall();
  } catch {
    // The plugin could not answer. Let Android be the judge at install time
    // (step 4) rather than blocking an install that might work.
    allowed = true;
  }
  if (!allowed) {
    await deps.openInstallSettings().catch(() => undefined);
    return { state: 'needs-permission' };
  }

  // 2. Download.
  let uri: string;
  try {
    uri = await deps.download(update.url, updateFileName(update));
  } catch {
    return {
      state: 'rejected',
      message: 'The update could not be downloaded. Check your connection and try again.',
    };
  }

  // 3. Verify before anything is handed to Android.
  let identity: ApkIdentity;
  try {
    identity = await deps.inspect(uri);
  } catch {
    return {
      state: 'rejected',
      message: 'The downloaded update could not be checked, so it was not installed. Try again.',
    };
  }
  let installedPackage: string | null = null;
  try {
    installedPackage = await deps.installedPackage();
  } catch {
    installedPackage = null;
  }
  const verdict = verifyApk(
    update,
    identity,
    installedPackage || EXPECTED_PACKAGE
  );
  if (!verdict.ok) return { state: 'rejected', message: verdict.message };

  // 4. Hand it over.
  try {
    await deps.install({ uri });
    return { state: 'opened-installer' };
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === 'ALLOW_UNKNOWN_SOURCES') {
      // The permission was revoked between step 1 and step 4, or Android's own
      // check disagreed. Open the settings screen and say so; the file is
      // already verified and stays in the cache for the retry.
      await deps.openInstallSettings().catch(() => undefined);
      return { state: 'needs-permission' };
    }
    return {
      state: 'rejected',
      message: 'Android did not open the install screen. Try again, or install from the download page.',
    };
  }
}

/**
 * Downloads the APK to the app cache and hands it to Android's installer.
 *
 * A cache file is deliberate: the package never needs to outlive the install,
 * and it is inside the directory the app's FileProvider already exposes. There
 * is no browser fallback: opening Chrome downloaded the file but installed
 * nothing, which is exactly what a student reported on 1.0.6.
 */
export async function downloadAndInstall(
  update: ApkUpdate,
  overrides: Partial<InstallDeps> = {}
): Promise<InstallOutcome> {
  const deps = await nativeDeps();
  if (!deps) {
    return {
      state: 'rejected',
      message: 'This version of the app cannot install updates. Install the new version from the download page.',
    };
  }
  return installUpdate(update, { ...deps, ...overrides });
}

export type ApkUpdateState = 'idle' | 'working' | 'error' | 'needs-permission';

/** What the banner shows for each outcome, and whether it is an error. */
export function outcomeMessage(outcome: InstallOutcome): {
  state: ApkUpdateState;
  message: string;
} {
  switch (outcome.state) {
    case 'opened-installer':
      return { state: 'idle', message: 'Finish the install in the Android prompt.' };
    case 'needs-permission':
      return {
        state: 'needs-permission',
        // The settings screen is already open behind this message. Saying which
        // switch to flip is the difference between a shrug and a fixed phone.
        message:
          'Turn on "Allow from this source" for GSU Connect, then come back and tap Install.',
      };
    case 'downloaded':
      return { state: 'idle', message: 'Tap Install to finish.' };
    case 'rejected':
      return { state: 'error', message: outcome.message };
  }
}

export function useApkUpdate(): {
  update: ApkUpdate | null;
  state: ApkUpdateState;
  message: string | null;
  /** True when the last tap was refused for the install permission. */
  needsPermission: boolean;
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
        const shown = outcomeMessage(outcome);
        setState(shown.state);
        setMessage(shown.message);
      })
      .catch(() => {
        // installUpdate never throws; this is the last-resort net for a bug in
        // the wiring. It still does not open a browser.
        setState('error');
        setMessage('The update could not be installed. Try again from the download page.');
      });
  }, [update, state]);

  return {
    update: dismissed ? null : update,
    state,
    message,
    needsPermission: state === 'needs-permission',
    install,
    dismiss: () => setDismissed(true),
  };
}
