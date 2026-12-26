import React, { useState } from 'react';

/**
 * One emoji, drawn with the Noto Emoji art.
 *
 * Art: googlefonts/noto-emoji `2D/svg`, pinned at 3f09871afd5de7289104b2feb6192f5c196af32a,
 * served from `/noto-emoji/`. Every file is named after its codepoints, so the
 * URL is derived from the stored Unicode key — nothing is bundled per emoji, and
 * the pack's 3,750 files never enter the JavaScript bundle.
 *
 * A key with no Noto file (a flag, a key outside the pack) renders nothing but
 * the `alt` text, which is the glyph itself — so a reaction row never collapses
 * to a hole.
 *
 * `animated` is where the Noto Emoji Animation pack will go: a manifest entry
 * with an `a` path is drawn instead of the static frame, switched on by the host
 * (gsu_plus, off at launch). No animated file is bundled, no switch flipped.
 */
const BASE = `${import.meta.env.BASE_URL}noto-emoji/`;

/** `emoji_u1f44d_1f3fd.svg` for 👍🏽; FE0F is dropped, as Noto does. */
function notoFile(key: string): string {
  const parts: string[] = [];
  for (const char of key) {
    const code = char.codePointAt(0) ?? 0;
    if (code === 0xfe0f) continue;
    if (code === 0x200d || code > 0x20) parts.push(code.toString(16).padStart(4, '0'));
  }
  return parts.length ? `emoji_u${parts.join('_')}.svg` : '';
}

export interface NotoEmojiProps {
  /** The Unicode key, exactly as stored in the database. */
  emoji: string;
  /** The accessible name. Omit for decoration. */
  label?: string;
  /** Size classes; the glyph fallback inherits them. */
  className?: string;
  /**
   * A path on the Noto Emoji Animation pack (`lib/notoEmojiIndex` entries carry
   * one as `a`). When set, it is drawn instead of the static frame. Nothing is
   * bundled for it today and the host decides when it is allowed (gsu_plus).
   */
  animated?: string;
}

export const NotoEmoji: React.FC<NotoEmojiProps> = ({
  emoji,
  label,
  className = 'h-5 w-5',
  animated,
}) => {
  const [failed, setFailed] = useState(false);
  const file = animated || notoFile(emoji);
  // A key the pack has no art for (a flag, an animated frame not shipped yet)
  // keeps the glyph itself rather than a broken image.
  const glyph = !file || failed;
  return (
    <span className={`block shrink-0 ${className}`} role={glyph ? 'img' : undefined} aria-label={glyph ? label || emoji : undefined}>
      {glyph ? (
        <span className="grid h-full w-full place-items-center text-[0.85em] leading-none">
          {emoji}
        </span>
      ) : (
        <img src={BASE + file} alt={label || emoji} className="h-full w-full" onError={() => setFailed(true)} />
      )}
    </span>
  );
};
