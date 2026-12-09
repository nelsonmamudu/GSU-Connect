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
  /**
   * One scrolling row of pills instead of a grid. Use it when there are more
   * sections than a grid can hold without the track reading as a table.
   */
  scroll?: boolean;
}

/**
 * Segmented control on a soft track. The selected pill fades in where the tab
 * actually is, which keeps the selected section unmistakable without a
 * layout animation library on the entry path.
 *
 * Every section stays reachable without a hidden horizontal scroll, and the
 * tabs sit on an even grid so the last row does not end in a ragged half-row
 * of pills. Counts are tabular so a changing number does not make the label
 * jitter.
 */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
  className = '',
  scroll = false,
}: TabsProps<T>) {
  if (scroll) {
    return (
      <div className={`no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 pb-0.5 ${className}`}>
        <div role="tablist" aria-label={label} className="flex gap-2">
          {tabs.map((tab) => {
            const active = tab.key === value;
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  haptic('light');
                  onChange(tab.key);
                }}
                className={`gx-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[13.5px] font-semibold ${focusRing} ${
                  active ? 'chip-selected' : 'bg-surface text-ink-2 ring-1 ring-line'
                }`}
              >
                {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="shrink-0 tabular-nums opacity-70">{tab.count}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full ${className}`}>
      <div
        role="tablist"
        aria-label={label}
        className="grid grid-cols-2 gap-0.5 rounded-[14px] bg-fill p-[3px] md:grid-cols-4"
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
              onClick={() => { haptic('light'); onChange(tab.key); }}
              className={`relative flex min-h-[44px] w-full min-w-0 items-center justify-center cursor-pointer rounded-[11px] px-2.5 py-1.5 text-center text-[13px] leading-tight ${focusRing} ${
                active ? 'font-semibold text-ink' : 'font-medium text-ink-2 hover:text-ink'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="gx-pill-in absolute inset-0 rounded-[11px] bg-surface shadow-[0_2px_6px_rgba(0,0,0,0.12),0_0_0_0.5px_rgba(0,0,0,0.04)] dark:bg-[#3a413e]"
                />
              )}
              <span className="relative z-10 inline-flex min-w-0 items-center justify-center gap-1.5">
                {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
                <span className="line-clamp-2 break-words">{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="shrink-0 tabular-nums">{tab.count}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
