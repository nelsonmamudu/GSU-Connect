import React from 'react';

export interface CardProps {
  /** 4 | 5 | 6 | 10 — matches the app's existing paddings. */
  padding?: 4 | 5 | 6 | 10;
  className?: string;
  /** Adds the hover lift. Use on cards that are themselves clickable. */
  interactive?: boolean;
  children: React.ReactNode;
}

const paddings: Record<NonNullable<CardProps['padding']>, string> = {
  4: 'p-4',
  5: 'p-5',
  6: 'p-6',
  10: 'p-10',
};

export function Card({ padding = 5, className = '', interactive, children }: CardProps) {
  return (
    <div
      className={`glass-card ${interactive ? 'glass-lift' : ''} ${paddings[padding]} ${className}`}
    >
      {children}
    </div>
  );
}
