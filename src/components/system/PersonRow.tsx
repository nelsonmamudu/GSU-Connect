import React from 'react';
import { ChevronRight } from 'lucide-react';
import { haptic } from '../../lib/haptics';
import { focusRing } from '../ui/styles';
import { AvatarBadge } from './AvatarBadge';

/**
 * The prototype's person row: round avatar, a bold name and one muted detail
 * line, then a trailing time and an optional badge.
 *
 * It is a row, not a card. Rows share one hairline inside `.ds-group`, and each
 * keeps a 56px height so a list scans as a rhythm.
 */
export interface PersonRowProps {
  name: string;
  /** One muted line: course and level, or the last message. */
  detail?: React.ReactNode;
  photoURL?: string | null;
  avatarId?: string | null;
  /** "6h", "3:49 PM". */
  time?: string;
  /** Real unread count. */
  count?: number;
  /** A real presence dot. */
  online?: boolean;
  /** Right-hand slot instead of time/count (chevron, switch, value). */
  trailing?: React.ReactNode;
  onClick?: () => void;
  /** Accessible name when the visible row is ambiguous. */
  label?: string;
  className?: string;
  children?: React.ReactNode;
}

export function PersonRow({
  name,
  detail,
  photoURL,
  avatarId,
  time,
  count = 0,
  online = false,
  trailing,
  onClick,
  label,
  className = '',
  children,
}: PersonRowProps) {
  const body = (
    <>
      <AvatarBadge name={name} photoURL={photoURL} avatarId={avatarId} count={count} dot={online} />
      <span className="min-w-0 flex-1">
        <span className="ds-row-title block truncate">{name}</span>
        {detail && <span className="ds-row-meta block truncate">{detail}</span>}
        {children}
      </span>
      {trailing ?? (
        <span className="flex shrink-0 flex-col items-end gap-1.5">
          {time && <span className="ds-row-time">{time}</span>}
          {count > 0 && (
            <span className="ds-badge" aria-label={`${count} unread`}>
              {count > 99 ? '99+' : count}
            </span>
          )}
        </span>
      )}
      {onClick && !trailing && (
        <ChevronRight className="h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={() => {
          haptic('light');
          onClick();
        }}
        aria-label={label ?? name}
        className={`ds-row gx-press min-h-[44px] cursor-pointer ${focusRing} ${className}`}
      >
        {body}
      </button>
    );
  }

  return <div className={`ds-row ${className}`}>{body}</div>;
}
