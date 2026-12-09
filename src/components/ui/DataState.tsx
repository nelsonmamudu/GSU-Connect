import { WifiOff } from 'lucide-react';

/**
 * Final §5 / §8 shared data states so every tab renders loading, empty, error
 * and offline with the same geometry and one clear next action.
 */

export function SkeletonRows({
  label = 'Loading…',
  rows = 3,
  variant = 'rows',
  className = '',
}: {
  label?: string;
  rows?: number;
  /** `feed` matches full-bleed Pulse posts; `rows` grouped lists; `cards` tiles. */
  variant?: 'feed' | 'rows' | 'cards';
  className?: string;
}) {
  return (
    <div role="status" aria-label={label} aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {variant === 'cards' ? (
        <div className="grid grid-cols-2 gap-3 px-4 py-2" aria-hidden="true">
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="rounded-[22px] bg-surface p-4 shadow-[0_0_0_0.5px_var(--line)]">
              <div className="gx-skel h-[38px] w-[38px] rounded-[11px]" />
              <div className="gx-skel mt-4 h-3.5 w-3/5" />
              <div className="gx-skel mt-2 h-3 w-4/5" />
            </div>
          ))}
        </div>
      ) : variant === 'feed' ? (
        <div className="border-y border-line bg-surface" aria-hidden="true">
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="border-b border-line px-4 py-4 last:border-b-0">
              <div className="flex items-center gap-3">
                <div className="gx-skel h-11 w-11 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="gx-skel h-3.5 w-2/5" />
                  <div className="gx-skel h-3 w-1/4" />
                </div>
              </div>
              <div className="gx-skel mt-3.5 h-3.5 w-11/12" />
              <div className="gx-skel mt-2 h-3.5 w-3/4" />
              {i === 0 && <div className="gx-skel mt-3 aspect-[4/3] w-full rounded-[18px]" />}
            </div>
          ))}
        </div>
      ) : (
        <div className="gx-list-group mx-4 my-2" aria-hidden="true">
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="gx-list-row">
              <div className="gx-skel h-[30px] w-[30px] shrink-0 rounded-[8px]" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="gx-skel h-3.5 w-2/5" />
                <div className="gx-skel h-3 w-3/5" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Final §5 offline banner: floating glass capsule above the tab bar (above the
 * bottom edge on wide layouts). The sr-only tail keeps queued-send guidance.
 */
export function OfflinePill({ className = '' }: { className?: string }) {
  return (
    <div
      role="status"
      className={`pointer-events-none fixed inset-x-0 bottom-[104px] z-40 flex justify-center px-4 min-[1000px]:bottom-6 min-[1000px]:left-[240px] ${className}`}
    >
      <div className="glass pointer-events-auto inline-flex min-h-[36px] max-w-full items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-gold-ink">
        <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="truncate">You&apos;re offline · showing saved content</span>
        {/* The two spans sit on one line, so the visible full stop belongs to
            this sentence rather than a leading ". " in the hidden one. */}
        <span aria-hidden="true">.</span>
        <span className="sr-only">Messages will send when you reconnect.</span>
      </div>
    </div>
  );
}
