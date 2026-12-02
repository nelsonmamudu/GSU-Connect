import React from 'react';
import { BellOff, Zap } from 'lucide-react';

interface FocusModeBarProps {
  active: boolean;
  sessionTitle: string | null;
  endsAtLabel: string | null;
  simulating: boolean;
  canSimulate: boolean;
  onToggleSimulation: () => void;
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
}) => {
  if (active) {
    return (
      <div
        role="status"
        className="mx-3 mb-2 flex items-center justify-between gap-3 rounded-2xl border border-brand/25 bg-brand-subtle/70 px-3.5 py-2 dark:bg-brand-subtle/30"
      >
        <p className="flex min-w-0 items-center gap-2 text-[12px] font-semibold text-brand">
          <BellOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            Focus mode
            {sessionTitle ? ` · ${sessionTitle}` : ''}
            {endsAtLabel ? ` until ${endsAtLabel}` : ''}
          </span>
        </p>
        {simulating && (
          <button
            type="button"
            onClick={onToggleSimulation}
            className="shrink-0 rounded-full border border-brand/40 px-2.5 py-1 text-[12px] font-bold uppercase tracking-wide text-brand hover:bg-brand hover:text-on-brand transition-colors cursor-pointer"
          >
            Stop simulating
          </button>
        )}
      </div>
    );
  }

  // The simulator is a development affordance. It stays hidden in a shipped
  // build so students never see a control that fakes a class being in session,
  // while a simulation already switched on can still be stopped.
  if (!canSimulate || !import.meta.env.DEV) return null;

  return (
    <div className="mx-3 mb-2">
      <button
        type="button"
        onClick={onToggleSimulation}
        title="Preview Focus Mode without waiting for a class"
        className="inline-flex items-center gap-1.5 rounded-full border border-line/80 bg-surface/70 px-3 py-1.5 text-[12px] font-semibold text-ink-soft transition-colors hover:border-brand hover:text-brand cursor-pointer"
      >
        <Zap className="h-3.5 w-3.5" aria-hidden="true" />
        Simulate: class in session
      </button>
    </div>
  );
};
