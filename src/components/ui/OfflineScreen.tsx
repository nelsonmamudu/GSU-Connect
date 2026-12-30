import { useEffect, useRef } from 'react';
import { WifiOff, X } from 'lucide-react';
import { BACK_PRIORITY, pushBackHandler } from '../../lib/backButton';

/**
 * Stands in for a screen whose code was never downloaded and cannot be now.
 *
 * `inline` sits in the page under the shell's own header and tab bar. `cover`
 * replaces a full-screen or bottom sheet, so it brings its own way out.
 *
 * It has to ship in the first download, so it is plain markup in the look of
 * `StateBlock`; importing that or `Glass` would add 5 KB there.
 */
export function OfflineScreen({ layout, onClose }: { layout: 'inline' | 'cover'; onClose?: () => void }) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const cover = layout === 'cover';
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!cover) return;
    const opener = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus({ preventScroll: true });
    const close = () => {
      onCloseRef.current?.();
      return true;
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);
    const unregisterBack = pushBackHandler(close, BACK_PRIORITY.overlay);
    return () => {
      document.removeEventListener('keydown', onKey);
      unregisterBack();
      opener?.focus?.({ preventScroll: true });
    };
  }, [cover]);

  const message = (
    <div role="alert" className="px-8 py-12 text-center">
      <span className="mx-auto mb-3.5 grid h-[76px] w-[76px] place-items-center rounded-[26px] bg-tint-bg text-brand">
        <WifiOff className="h-8 w-8" aria-hidden="true" />
      </span>
      <h3 className="font-display text-[20px] font-bold leading-snug text-ink">This screen isn’t on your phone yet</h3>
      <p className="mx-auto mt-1.5 max-w-[36ch] text-[15px] leading-[1.4] text-ink-2">
        There’s no connection to download it. It opens by itself when you’re back online.
      </p>
    </div>
  );
  if (!cover) return <div className="pt-[max(72px,env(safe-area-inset-top))]">{message}</div>;
  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="No connection"
      tabIndex={-1}
      className="fixed inset-0 z-[80] flex flex-col bg-bg px-4 pt-[max(12px,env(safe-area-inset-top,0px))] outline-none"
    >
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="gx-press grid h-11 w-11 shrink-0 place-items-center self-end rounded-full bg-fill text-ink"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
      <div className="grid flex-1 place-items-center">{message}</div>
    </div>
  );
}
