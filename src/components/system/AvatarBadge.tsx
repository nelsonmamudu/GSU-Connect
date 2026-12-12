import React from 'react';
import { UserAvatar } from '../UserAvatar';

/**
 * Avatar with an optional badge or presence dot.
 *
 * The prototype's list rows lead with a 40–44px round avatar and put the state
 * at its trailing edge: a red count for unread, a green dot for "on campus".
 * The badge is positioned outside the circle, so the avatar size never changes
 * when a count appears.
 */
export interface AvatarBadgeProps {
  name: string;
  photoURL?: string | null;
  avatarId?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** A real count. Renders nothing at 0. */
  count?: number;
  /** A real presence signal, never decoration. */
  dot?: boolean;
  dotTone?: 'brand' | 'danger' | 'teal';
  /** Accessible description for the badge/dot. */
  badgeLabel?: string;
  className?: string;
}

const sizePx: Record<NonNullable<AvatarBadgeProps['size']>, number> = {
  sm: 32,
  md: 44,
  lg: 56,
  xl: 72,
};

const dotToneClass: Record<NonNullable<AvatarBadgeProps['dotTone']>, string> = {
  brand: 'bg-brand',
  danger: 'bg-[#ff3b30]',
  teal: 'bg-ds-teal',
};

export function AvatarBadge({
  name,
  photoURL,
  avatarId,
  size = 'md',
  count = 0,
  dot = false,
  dotTone = 'brand',
  badgeLabel,
  className = '',
}: AvatarBadgeProps) {
  const px = sizePx[size];
  return (
    <span className={`relative inline-flex shrink-0 ${className}`} style={{ width: px, height: px }}>
      <UserAvatar
        name={name}
        photoURL={photoURL ?? undefined}
        avatarId={avatarId ?? undefined}
        size={size}
        roundedClass="rounded-full"
        fallbackClassName="bg-ds-mint-strong text-ds-mint-ink"
      />
      {count > 0 && (
        <span
          aria-label={badgeLabel ?? `${count} unread`}
          className="ds-badge absolute -right-1.5 -top-1.5"
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
      {count === 0 && dot && (
        <span
          aria-label={badgeLabel ?? 'Active'}
          className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-surface ${dotToneClass[dotTone]}`}
        />
      )}
    </span>
  );
}
