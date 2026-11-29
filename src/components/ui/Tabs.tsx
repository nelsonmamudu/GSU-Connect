import React from 'react';
import { motion } from 'motion/react';
import { focusRing } from './styles';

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
 * Segmented control on a frosted track. The selected pill is one element that
 * morphs between positions rather than two fading backgrounds, so switching
 * reads as one object sliding — the same continuity a physical control has.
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
  const layoutGroup = React.useId();
  return (
    <div className={`w-full ${className}`}>
      <div
        role="tablist"
        aria-label={label}
        className="glass-field flex flex-wrap items-center gap-1 rounded-2xl p-1"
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
              onClick={() => onChange(tab.key)}
              className={`relative min-h-[44px] shrink-0 cursor-pointer rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap ${focusRing} ${
                active ? 'text-ink' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={`tab-pill-${layoutGroup}`}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-xl bg-surface/85 shadow-resting"
                  transition={{ type: 'spring', bounce: 0, duration: 0.32 }}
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
