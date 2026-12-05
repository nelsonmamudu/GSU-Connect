import React from 'react';
import { BellOff, Timer, Zap } from 'lucide-react';

/**
 * Focus-mode simulation is a QA affordance. It is available in a dev server and
 * to a build that opts in with `VITE_DEMO_TOOLS=true`, and is otherwise absent
 * from the bundle's rendered output.
 */
const DEV_TOOLS =
  import.meta.env.DEV || import.meta.env.VITE_DEMO_TOOLS === 'true';

interface FocusModeBarProps {
  active: boolean;
  sessionTitle: string | null;
  endsAtLabel: string | null;
  simulating: boolean;
  canSimulate: boolean;
  onToggleSimulation: () => void;
  onOpenFocusRoom?: () => void;
}

/**
 * Class-time Focus Mode.
 *
 * While a timetable entry is in session the app says so in one quiet line, and
 * the simulation toggle reproduces it out of hours — the same affordance the
 * Campfire prototype ships as "Simulate: class in session".
 */
export const FocusModeBar: React.FC<FocusModeBarProps> = ({
  active,
  sessionTitle,
  endsAtLabel,
  simulating,
  canSimulate,
  onToggleSimulation,
  onOpenFocusRoom,
}) => {
  if (active) {
    return (
      <div
        role="status"
        className="mx-3 mb-2 flex items-center justify-between gap-3 rounded-[20px] border border-brand/25 bg-brand-subtle/70 px-3.5 py-2 dark:bg-brand-subtle/30"
      >
        <p className="flex min-w-0 items-center gap-2 text-[12px] font-semibold text-brand">
          <BellOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            Focus mode
            {sessionTitle ? ` · ${sessionTitle}` : ''}
            {endsAtLabel ? ` until ${endsAtLabel}` : ''}
          </span>
        </p>
        <div className="-my-1.5 flex shrink-0 items-center gap-1.5">
          {onOpenFocusRoom && (
            <button
              type="button"
              onClick={onOpenFocusRoom}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand px-3.5 text-[12px] font-bold text-on-brand transition-colors hover:bg-brand-strong cursor-pointer"
            >
              <Timer className="h-3.5 w-3.5" aria-hidden="true" />
              25:00
            </button>
          )}
          {simulating && (
            <button
              type="button"
              onClick={onToggleSimulation}
              className="inline-flex min-h-[44px] shrink-0 items-center rounded-full border border-brand/40 px-3.5 text-[12px] font-bold text-brand-ink hover:bg-brand hover:text-on-brand transition-colors cursor-pointer"
            >
              Stop simulating
            </button>
          )}
        </div>
      </div>
    );
  }

  // The simulator is a development affordance, not part of the product. It is
  // compiled out of a shipped build and additionally gated on a demo flag, so
  // students never see a control that fakes a class being in session. A
  // simulation that is already running can always be stopped (above).
  if (!canSimulate || !DEV_TOOLS) return null;

  return (
    <div className="mx-3 mb-2 flex justify-end md:mx-0">
      <button
        type="button"
        onClick={onToggleSimulation}
        title="Preview Focus Mode without waiting for a class"
        className="group inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-[12px] font-bold uppercase tracking-[0.07em] text-ink-muted shadow-resting transition-colors hover:border-line-strong hover:text-ink-soft cursor-pointer"
      >
        <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full rounded-full bg-accent/60 group-hover:bg-accent" />
        </span>
        <span className="leading-none">Simulate class</span>
        <Zap className="h-3 w-3 shrink-0 opacity-60" aria-hidden="true" />
      </button>
    </div>
  );
};
