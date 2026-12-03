import { useApkUpdate } from '../lib/nativeUpdate';

/**
 * "A newer APK is out."
 *
 * Only ever appears inside the installed Android app, and only when a release
 * tagged `android-v*` is newer than the running one. It sits as a card above the
 * bottom tab bar rather than a strip across the top: the app's own header is the
 * first thing a student sees, and an overlay there covered it.
 */
export function NativeUpdateBanner() {
  const { update, state, message, install, dismiss } = useApkUpdate();
  if (!update) return null;

  const working = state === 'working';
  const size = update.sizeBytes ? ` · ${Math.round(update.sizeBytes / (1024 * 1024))} MB` : '';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] px-3 pb-[calc(env(safe-area-inset-bottom,0px)+5.75rem)]">
      <div
        role="status"
        className="pointer-events-auto mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-line-strong bg-surface px-3.5 py-2.5 text-ink shadow-[0_14px_30px_-14px_rgba(0,0,0,0.5)]"
      >
        <span className="min-w-0 flex-1 text-[13px] font-semibold leading-snug">
          {message ?? `Version ${update.version} is ready${size}.`}
        </span>
        <button
          type="button"
          onClick={install}
          disabled={working}
          className="min-h-[36px] shrink-0 rounded-full bg-brand px-3.5 text-[12px] font-bold text-on-brand disabled:opacity-60"
        >
          {working ? 'Working…' : 'Update'}
        </button>
        <button
          type="button"
          onClick={dismiss}
          className="min-h-[36px] shrink-0 px-1 text-[12px] font-semibold text-ink-muted underline"
        >
          Later
        </button>
      </div>
    </div>
  );
}
