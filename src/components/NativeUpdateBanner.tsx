import { useApkUpdate } from '../lib/nativeUpdate';

/**
 * "A newer APK is out."
 *
 * Only ever appears inside the installed Android app, and only when a release
 * tagged `android-v*` is newer than the running one. Rendered above the app so
 * it does not depend on any screen being open.
 */
export function NativeUpdateBanner() {
  const { update, state, message, install, dismiss } = useApkUpdate();
  if (!update) return null;

  const working = state === 'working';
  const size = update.sizeBytes ? ` · ${Math.round(update.sizeBytes / (1024 * 1024))} MB` : '';

  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-[60] border-b border-success-line/70 bg-brand-subtle px-3 pb-2 pt-[calc(env(safe-area-inset-top)+0.5rem)] text-brand dark:bg-brand-subtle/40 dark:border-success-line"
    >
      <div className="mx-auto flex max-w-xl items-center gap-2">
        <span className="min-w-0 flex-1 text-xs font-medium">
          {message ?? `GSU Connect ${update.version} is available${size}.`}
        </span>
        <button
          type="button"
          onClick={install}
          disabled={working}
          className="min-h-[32px] shrink-0 rounded-full bg-brand px-3 text-[12px] font-bold text-on-brand disabled:opacity-60"
        >
          {working ? 'Working…' : 'Update'}
        </button>
        <button
          type="button"
          onClick={dismiss}
          className="min-h-[32px] shrink-0 text-[12px] font-semibold text-brand/80 underline"
        >
          Later
        </button>
      </div>
    </div>
  );
}
