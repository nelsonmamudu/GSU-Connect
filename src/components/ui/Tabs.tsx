import React from 'react';
import { focusRing } from './styles';
import { haptic } from '../../lib/haptics';

export interface TabItem<T extends string> {
  key: T;
  label: string;
  count?: number;
  /** Renders a small icon before the label. */
  icon?: React.ComponentType<{ className?: string }>;
}

export interface TabsProps<T extends string> {
  tabs: TabItem<T>[];
  value: T;
  onChange: (key: T) => void;
  label?: string;
  className?: string;
}

/**
 * Segmented control on a soft track. The selected pill fades in where the tab
 * actually is, which keeps the selected section unmistakable without a
 * layout animation library on the entry path.
 *
 * The row wraps on narrow screens so every section stays reachable without a
 * hidden horizontal scroll, and counts are tabular so a changing number does
 * not make the label jitter.
 */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
  className = '',
}: TabsProps<T>) {
  return (
    <div className={`w-full ${className}`}>
      <div
        role="tablist"
        aria-label={label}
        className="flex flex-wrap items-center gap-0.5 rounded-[14px] bg-fill p-[3px]"
      >
        {tabs.map((tab) => {
          const active = tab.key === value;
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => { haptic('selection'); onChange(tab.key); }}
              className={`relative min-h-[44px] shrink-0 cursor-pointer rounded-[11px] px-4 text-[13px] whitespace-nowrap ${focusRing} ${
                active ? 'font-semibold text-ink' : 'font-medium text-ink-2 hover:text-ink'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="gx-pill-in absolute inset-0 rounded-[11px] bg-surface shadow-[0_2px_6px_rgba(0,0,0,0.12),0_0_0_0.5px_rgba(0,0,0,0.04)] dark:bg-[#3a413e]"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                {Icon && <Icon className="w-3.5 h-3.5" />}
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="tabular-nums">{tab.count}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
