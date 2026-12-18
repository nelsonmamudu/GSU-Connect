import { useEffect, useState, useSyncExternalStore } from 'react';
import { SITE } from './config';

export type Platform = 'android' | 'ios' | 'desktop';

export function detectPlatform(): Platform {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  // iPadOS 13+ pretends to be a Mac but has a touch screen.
  if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return 'ios';
  return 'desktop';
}

/** Instagram / Facebook / TikTok browsers cannot "Add to Home Screen". */
export function isIosInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /FBAN|FBAV|Instagram|Snapchat|musical_ly|TikTok|Twitter|LinkedInApp|WhatsApp/i.test(navigator.userAgent);
}

export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function usePlatform() {
  const [platform, setPlatform] = useState<Platform>('desktop');
  useEffect(() => setPlatform(detectPlatform()), []);
  return [platform, setPlatform] as const;
}

export function useMediaQuery(query: string, initial = false) {
  const [match, setMatch] = useState(initial);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setMatch(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [query]);
  return match;
}

/* ---------- Live APK info from GitHub releases (silent fallback) ---------- */

export interface ApkInfo {
  version: string;
  sizeMb: number;
  live: boolean;
}

const APK_CACHE = 'gsu-landing:apk';

export function useApkInfo(): ApkInfo {
  const [info, setInfo] = useState<ApkInfo>({
    version: SITE.fallback.version,
    sizeMb: SITE.fallback.sizeMb,
    live: false,
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const cached = sessionStorage.getItem(APK_CACHE);
        if (cached) {
          if (!cancelled) setInfo(JSON.parse(cached));
          return;
        }
        const res = await fetch(SITE.releasesApi, { headers: { Accept: 'application/vnd.github+json' } });
        if (!res.ok) return; // 403/429 = rate limited; keep the fallback quietly
        const list = (await res.json()) as Array<{
          tag_name?: string;
          draft?: boolean;
          prerelease?: boolean;
          assets?: Array<{ name: string; size: number }>;
        }>;
        const rel = list.find((r) => r.tag_name?.startsWith('android-v') && !r.draft && !r.prerelease);
        if (!rel?.tag_name) return;
        const asset =
          rel.assets?.find((a) => a.name === 'gsu-connect.apk') ?? rel.assets?.find((a) => a.name.endsWith('.apk'));
        const next: ApkInfo = {
          version: rel.tag_name.replace('android-v', ''),
          sizeMb: asset ? Math.max(1, Math.round(asset.size / 1048576)) : SITE.fallback.sizeMb,
          live: true,
        };
        sessionStorage.setItem(APK_CACHE, JSON.stringify(next));
        if (!cancelled) setInfo(next);
      } catch {
        /* offline or blocked: fallback stays */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return info;
}

/* ---------- Chromium "Install app" prompt (desktop Chrome/Edge, Android Chrome) ---------- */

interface BIPEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BIPEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BIPEvent;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    emit();
  });
}

export function useInstallPrompt() {
  const event = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => deferred,
    () => null,
  );
  return {
    canInstall: !!event,
    install: async () => {
      if (!deferred) return;
      await deferred.prompt();
      await deferred.userChoice;
      deferred = null;
      emit();
    },
  };
}

/** Real device check, not the tab the visitor picked. Phones never get the web app link. */
export function isPhoneDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPod/i.test(navigator.userAgent);
}

/** Hydration-safe device signal: server and first client render both start false. */
export function usePhoneDevice(): boolean {
  const [phone, setPhone] = useState(false);
  useEffect(() => setPhone(isPhoneDevice()), []);
  return phone;
}

/** Hydration-safe in-app browser signal for install instructions. */
export function useInAppBrowser(): boolean {
  const [inApp, setInApp] = useState(false);
  useEffect(() => setInApp(isIosInAppBrowser()), []);
  return inApp;
}

export function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
