// Haptics (Blueprint §12).
//
// Light tick on tab change, like, and send; medium on a successful upload;
// selection on segmented/chip changes. Never on scroll.
//
// `@capacitor/haptics` is dynamically imported ONLY inside the native shell, so
// a browser session never downloads it and SSR/unit tests never touch it.

export type HapticStyle = 'light' | 'medium' | 'selection' | 'success' | 'warning';

type HapticsModule = typeof import('@capacitor/haptics');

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
  if (!isNativeShell()) return;
  const now = Date.now();
  if ((style === 'light' || style === 'selection') && now - lastTickAt < 45) return;
  lastTickAt = now;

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
