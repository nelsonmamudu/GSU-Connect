import React, { useEffect, useState } from 'react';
import { getSignedChatFileUrl } from '../../services/supabaseService';

export function isDirectImageSrc(src: string): boolean {
  return src.startsWith('data:') || src.startsWith('blob:');
}

/**
 * The messages table stores reactions as one uid -> emoji map, the shape
 * `toggle_message_reaction` writes. Guard the render path anyway: a reaction
 * whose value is not a short string (a uid, an array, null) means the row is
 * malformed, and showing it would print a raw id inside the count pill.
 */
export function isReactionEmoji(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= 16 &&
    !value.includes(' ')
  );
}

/**
 * Reactions may arrive either as the documented uid -> emoji map or as an
 * emoji -> [uid] grouping. Normalise to a single map keyed by user id so the
 * current user can always be labelled "You" instead of their raw id.
 */
export function normaliseReactions(
  raw: Record<string, unknown> | null | undefined,
  currentUserUid: string,
): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [key, value] of Object.entries(raw)) {
    if (isReactionEmoji(value)) {
      out[key] = value;
      continue;
    }
    // Inverted legacy shape: key is the emoji, value lists who reacted.
    if (Array.isArray(value) && isReactionEmoji(key)) {
      for (const uid of value) {
        if (typeof uid === 'string' && uid) out[uid] = key;
      }
    }
  }
  // The signed-in user's own entry is authoritative for "You".
  if (
    currentUserUid &&
    out[currentUserUid] === undefined &&
    isReactionEmoji(raw[currentUserUid])
  ) {
    out[currentUserUid] = raw[currentUserUid] as string;
  }
  return out;
}

export const SignedChatImage: React.FC<
  React.ImgHTMLAttributes<HTMLImageElement> & { src: string }
> = ({ src, alt, ...rest }) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>(() =>
    isDirectImageSrc(src) ? src : '',
  );

  useEffect(() => {
    if (!src) {
      setResolvedSrc('');
      return;
    }
    if (isDirectImageSrc(src)) {
      setResolvedSrc(src);
      return;
    }
    let active = true;
    getSignedChatFileUrl(src)
      .then((signed) => {
        if (active) setResolvedSrc(signed);
      })
      .catch(() => {
        if (active) setResolvedSrc('');
      });
    return () => {
      active = false;
    };
  }, [src]);

  if (!resolvedSrc) {
    return (
      <div
        aria-label={alt || 'Loading image'}
        className={`${rest.className || ''} min-h-[120px] min-w-[160px] animate-pulse bg-sunken/70 dark:bg-sunken/80`}
      />
    );
  }

  return <img {...rest} src={resolvedSrc} alt={alt} />;
};
