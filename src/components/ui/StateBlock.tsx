import React from 'react';
import { Sparkles, WifiOff } from 'lucide-react';
import { Button } from './Button';
import { IconTile } from './IconTile';

export interface StateBlockProps {
  kind?: 'empty' | 'error';
  icon?: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
  children?: React.ReactNode;
}

/** Final §5 Empty state: 76px tintBg 26px tile · Title 3 (20/700) · one sentence · one button. */
export function StateBlock({
  kind = 'empty',
  icon = kind === 'error' ? WifiOff : Sparkles,
  title,
  body,
  actionLabel,
  onAction,
  className = '',
  children,
}: StateBlockProps) {
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`px-8 py-12 text-center ${className}`}
    >
      <IconTile icon={icon} tone="soft" size="xl" className="mx-auto mb-3.5" />
      <h3 className="font-display text-[20px] font-bold leading-snug text-ink">{title}</h3>
      {body && (
        <p className="mx-auto mt-1.5 max-w-[36ch] text-[15px] leading-[1.4] text-ink-2">{body}</p>
      )}
      {(actionLabel && onAction) || children ? (
        <div className="mt-5 flex flex-col items-center gap-2">
          {actionLabel && onAction && (
            <Button size="md" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
          {children}
        </div>
      ) : null}
    </div>
  );
}
