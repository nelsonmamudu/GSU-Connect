// Haptics (Final Blueprint §3.6).
//
// light: tab change, like, chip, toggle · medium: send, check-in success ·
// success: approve/submit · warning: destructive alert · selection: picker
// scroll / segmented thumb / drag threshold. Never on scroll.
//
// `@capacitor/haptics` is dynamically imported ONLY inside the native shell, so
// a browser session never downloads it and SSR/unit tests never touch it.

export type HapticStyle = 'light' | 'medium' | 'selection' | 'success' | 'warning';

type HapticsModule = typeof import('@capacitor/haptics');

const HAPTICS_KEY = 'gsu_haptics_enabled_v1';

export function isHapticsEnabled(): boolean {
  try {
    return window.localStorage.getItem(HAPTICS_KEY) !== '0';
  } catch {
    return true;
  }
}

export function setHapticsEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(HAPTICS_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent('gsu:haptics-changed'));
}

let modulePromise: Promise<HapticsModule | null> | null = null;
let lastTickAt = 0;

function isNativeShell(): boolean {
  const bridge = (globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return typeof bridge?.isNativePlatform === 'function' && bridge.isNativePlatform();
}

function loadHaptics(): Promise<HapticsModule | null> {
  if (!isNativeShell()) return Promise.resolve(null);
  if (!modulePromise) {
    modulePromise = import('@capacitor/haptics').catch(() => null);
  }
  return modulePromise;
}

/**
 * Fire-and-forget haptic feedback. Coalesces rapid light/selection ticks within
 * 45ms so scrubbing across chips never turns into a buzz.
 */
export function haptic(style: HapticStyle = 'light'): void {
  if (!isHapticsEnabled()) return;
  const now = Date.now();
  if ((style === 'light' || style === 'selection') && now - lastTickAt < 45) return;
  lastTickAt = now;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gsu:haptic', { detail: style }));
  }
  if (!isNativeShell()) return;

  void loadHaptics().then((mod) => {
    if (!mod) return;
    const { Haptics, ImpactStyle, NotificationType } = mod;
    if (style === 'selection') {
      void Haptics.selectionChanged().catch(() => undefined);
      return;
    }
    if (style === 'success' || style === 'warning') {
      void Haptics.notification({
        type: style === 'success' ? NotificationType.Success : NotificationType.Warning,
      }).catch(() => undefined);
      return;
    }
    void Haptics.impact({
      style: style === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light,
    }).catch(() => undefined);
  });
}
