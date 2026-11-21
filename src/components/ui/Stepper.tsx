import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { focusRing } from './styles';

export interface StepperStep {
  key: string | number;
  label: string;
}

export interface StepperProps {
  steps: StepperStep[];
  current: string | number;
  /** Called when a completed step is tapped to go back to it. */
  onSelect?: (key: string | number) => void;
  label?: string;
  className?: string;
}

export function Stepper({ steps, current, onSelect, label, className = '' }: StepperProps) {
  const currentIndex = steps.findIndex((s) => s.key === current);
  return (
    <div className={className}>
      <ol className="flex items-center gap-2" aria-label={label}>
        {steps.map((step, i) => {
          const done = i < currentIndex;
          const active = i === currentIndex;
          return (
            <React.Fragment key={step.key}>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    if (done && onSelect) onSelect(step.key);
                  }}
                  disabled={!done}
                  aria-current={active ? 'step' : undefined}
                  className={`flex items-center gap-2 rounded-lg px-1.5 py-1 min-h-[44px] transition-colors ${focusRing} ${
                    done ? 'cursor-pointer' : 'cursor-default'
                  }`}
                >
                  <span
                    className={`w-[22px] h-[22px] rounded-full flex items-center justify-center text-[11px] font-bold tabular-nums border shrink-0 ${
                      done
                        ? 'bg-brand border-brand text-on-brand'
                        : active
                          ? 'border-brand text-brand'
                          : 'border-line text-ink-muted'
                    }`}
                  >
                    {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : i + 1}
                  </span>
                  <span
                    className={`text-[13px] font-semibold whitespace-nowrap ${
                      active
                        ? 'text-ink'
                        : done
                          ? 'text-brand'
                          : 'text-ink-muted'
                    }`}
                  >
                    {step.label}
                  </span>
                </button>
              </li>
              {i < steps.length - 1 && (
                <li className="h-px flex-1 bg-line" aria-hidden="true" />
              )}
            </React.Fragment>
          );
        })}
      </ol>
    </div>
  );
}
