import { useApkUpdate } from '../lib/nativeUpdate';

/**
 * "A newer APK is out."
 *
 * Only ever appears inside the installed Android app, and only when a release
 * tagged `android-v*` is newer than the running one. It sits as a card above the
 * bottom tab bar rather than a strip across the top: the app's own header is the
 * first thing a student sees, and an overlay there covered it.
 *
 * When the phone has not allowed installs from this app, the card becomes a
 * one-screen explanation instead of a one-liner: the settings page is already
 * open behind it, and the label says what to look for. The button then says
 * "Install", because the next tap retries rather than restarting the download.
 */
export function NativeUpdateBanner() {
  const { update, state, message, needsPermission, install, dismiss } = useApkUpdate();
  if (!update) return null;

  const working = state === 'working';
  const errored = state === 'error';
  const size = update.sizeBytes ? ` · ${Math.round(update.sizeBytes / (1024 * 1024))} MB` : '';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] px-3 pb-[calc(env(safe-area-inset-bottom,0px)+5.75rem)]">
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto mx-auto max-w-xl rounded-[28px] border border-line bg-surface px-3.5 py-2.5 text-ink shadow-[0_14px_30px_-14px_rgba(0,0,0,0.5)]"
      >
        {needsPermission ? (
          <div className="flex flex-col gap-1">
            <span className="text-[13px] font-bold leading-snug">Allow installs from GSU Connect</span>
            <span className="text-[12px] leading-snug text-ink-muted">
              Android needs your permission before it will install an app that did not come from
              Google Play. The settings screen is open now: turn on{' '}
              <strong className="font-semibold text-ink">&ldquo;Allow from this source&rdquo;</strong>,
              then come back and tap <strong className="font-semibold text-ink">Install</strong>.
            </span>
          </div>
        ) : (
          <span className="text-[13px] font-semibold leading-snug">
            {message ?? `Version ${update.version} is ready${size}.`}
          </span>
        )}
        <div className="mt-2 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={install}
            disabled={working}
            className="min-h-[44px] shrink-0 rounded-full bg-brand px-3.5 text-[12px] font-bold text-on-brand disabled:opacity-60"
          >
            {working ? 'Working…' : needsPermission ? 'Install' : errored ? 'Try again' : 'Update'}
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="min-h-[44px] shrink-0 px-3 text-[13px] font-semibold text-ink-muted underline"
          >
            Later
          </button>
        </div>
      </div>
    </div>
  );
}
