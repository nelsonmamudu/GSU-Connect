import React from 'react';

export interface CardProps {
  /** 4 | 5 | 6 | 10 — matches the app's existing paddings. */
  padding?: 4 | 5 | 6 | 10;
  className?: string;
  /** Press affordance + stronger hairline on hover. Final cards never float on hover. */
  interactive?: boolean;
  children: React.ReactNode;
}

const paddings: Record<NonNullable<CardProps['padding']>, string> = {
  4: 'p-4',
  5: 'p-5',
  6: 'p-6',
  10: 'p-10',
};

/** Final §5 Card: 22px radius, solid surface, 0.5px hairline, no drop shadow. */
export function Card({ padding = 5, className = '', interactive, children }: CardProps) {
  return (
    <div
      className={`gx-card glass-card ${
        interactive ? 'gx-press cursor-pointer transition-colors hover:border-line-strong' : ''
      } ${paddings[padding]} ${className}`}
    >
      {children}
    </div>
  );
}
