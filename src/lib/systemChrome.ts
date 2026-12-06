import { isNativeShell } from './platform';

type SystemChromeBridge = {
  sync?: (options: { dark: boolean }) => Promise<void>;
};

/**
 * Sync Android's edge-to-edge status/navigation strips with the resolved theme.
 * Reads Capacitor's already-injected global bridge so browsers pay zero bytes
 * and no extra @capacitor/* package is pulled into the entry bundle.
 */
export function syncSystemChrome(dark: boolean): void {
  if (!isNativeShell()) return;
  const plugins = (globalThis as { Capacitor?: { Plugins?: Record<string, SystemChromeBridge> } })
    .Capacitor?.Plugins;
  const chrome = plugins?.SystemChrome;
  if (typeof chrome?.sync !== 'function') return;
  void chrome.sync({ dark }).catch(() => {
    // Older APK without the plugin: leave system bars as the OS drew them.
  });
}
