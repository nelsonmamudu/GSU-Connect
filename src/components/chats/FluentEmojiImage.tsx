import React, { useEffect, useState } from 'react';
import { REACTION_EMOJI_URLS } from '../../lib/reactionEmojiAssets';

interface FluentEmojiImageProps {
  emoji: string;
  label?: string;
  className?: string;
}

/** Quick reactions resolve immediately; the curated catalog is fetched only for other stored keys. */
export const FluentEmojiImage: React.FC<FluentEmojiImageProps> = ({ emoji, label = '', className = '' }) => {
  const [src, setSrc] = useState(() => REACTION_EMOJI_URLS[emoji] ?? '');

  useEffect(() => {
    const quickUrl = REACTION_EMOJI_URLS[emoji];
    if (quickUrl) {
      setSrc(quickUrl);
      return;
    }
    let current = true;
    setSrc('');
    void import('../../lib/emojiManifest').then(({ EMOJI_URL_BY_KEY }) => {
      if (current) setSrc(EMOJI_URL_BY_KEY[emoji] ?? '');
    }).catch(() => undefined);
    return () => { current = false; };
  }, [emoji]);

  return src ? <img src={src} alt={label} aria-hidden={label ? undefined : true} className={className} /> : null;
};
