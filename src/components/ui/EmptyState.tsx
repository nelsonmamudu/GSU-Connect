import React from 'react';

export interface EmptyStateProps {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  body?: string;
  className?: string;
  /** The single next action for this empty state. */
  children?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, body, className = '', children }: EmptyStateProps) {
  return (
    <div className={`glass-panel p-6 text-center space-y-2 sm:p-8 ${className}`}>
      {Icon && (
        <span className="mx-auto mb-1 grid h-14 w-14 place-items-center rounded-2xl bg-brand-subtle/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] dark:shadow-none">
          <Icon className="w-7 h-7 text-brand" />
        </span>
      )}
      <h3 className="text-base font-bold text-ink">{title}</h3>
      {body && (
        <p className="text-sm text-ink-muted leading-relaxed max-w-[46ch] mx-auto">
          {body}
        </p>
      )}
      {children && <div className="pt-3 flex flex-col items-center">{children}</div>}
    </div>
  );
}
