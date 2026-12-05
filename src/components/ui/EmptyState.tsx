import React from 'react';
import { StateBlock } from './StateBlock';

export interface EmptyStateProps {
  icon?: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  title: string;
  body?: string;
  className?: string;
  /** Opt into a 22px hairline card; Final empty states sit directly on canvas. */
  framed?: boolean;
  /** The single next action for this empty state. */
  children?: React.ReactNode;
}

/**
 * Final §5 Empty state: 76px tintBg icon tile · Title 3 · one sentence · one
 * action. Backwards-compatible with existing `<EmptyState>` call sites while
 * dropping v2's heavy nested panel box unless `framed` is requested.
 */
export function EmptyState({
  icon,
  title,
  body,
  className = '',
  framed = false,
  children,
}: EmptyStateProps) {
  return (
    <StateBlock
      kind="empty"
      icon={icon}
      title={title}
      body={body}
      className={`${framed ? 'gx-card p-6 sm:p-8' : ''} ${className}`}
    >
      {children}
    </StateBlock>
  );
}
