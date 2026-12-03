// Self-update for the installed Android app.
//
// The APK ships its own copy of the web build, so a new deploy on the server is
// invisible to a phone until a new APK is installed. Nothing in the Play Store
// arrangement applies yet: the APK is handed out directly, so the app has to
// notice a newer release itself and offer to install it.
//
// The releases are published by `.github/workflows/android-apk-release.yml` on
// this repository, tagged `android-v<versionName>`. GitHub's release API answers
// cross-origin, needs no key, and is the only thing here that has to be true:
// if the request fails, nothing is shown and the app carries on.
import { useCallback, useEffect, useState } from 'react';
import { isNativeShell } from './platform';

const RELEASES_URL = 'https://api.github.com/repos/nelsonmamudu/GSU-Connect/releases?per_page=30';
const TAG_PREFIX = 'android-v';
const CHECK_KEY = 'gsu-connect:apk-check';
// One check per launch at most, and no more than every six hours: a released APK
// is rare, and the API is rate-limited per address, not per phone.
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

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

/** The newest published APK release that is newer than `installed`, if any. */
export async function findApkUpdate(installed: string): Promise<ApkUpdate | null> {
  const response = await fetch(RELEASES_URL, {
    headers: { Accept: 'application/vnd.github+json' },
    cache: 'no-store',
  });
  if (!response.ok) return null;
  const releases = (await response.json()) as Release[];
  if (!Array.isArray(releases)) return null;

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
  return best;
}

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

let checkedThisLaunch = false;

function recentlyChecked(): boolean {
  try {
    const stamp = Number(window.localStorage.getItem(CHECK_KEY) || 0);
    return Number.isFinite(stamp) && Date.now() - stamp < CHECK_INTERVAL_MS;
  } catch {
    return false;
  }
}

function markChecked(): void {
  try {
    window.localStorage.setItem(CHECK_KEY, String(Date.now()));
  } catch {
    // Private mode with storage disabled: the in-memory guard still applies.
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
    if (!isNativeShell() || checkedThisLaunch || recentlyChecked()) return;
    checkedThisLaunch = true;
    markChecked();
    let alive = true;
    void (async () => {
      const installed = await installedVersion();
      if (!installed) return;
      const found = await findApkUpdate(installed).catch(() => null);
      if (alive && found) setUpdate(found);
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
