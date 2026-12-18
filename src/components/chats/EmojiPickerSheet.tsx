import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { haptic } from '../../lib/haptics';
import { EMOJI_MANIFEST, EMOJI_URL_BY_KEY } from '../../lib/emojiManifest';
import { GlassSheet } from '../ui/Glass';
import { NotoEmoji } from './NotoEmoji';

interface EmojiPickerSheetProps {
  open: boolean;
  onClose: () => void;
  onSelect: (emoji: string) => void;
}

/** Curated, accessible emoji grid. The manifest, first frames and lazy animation live in this chunk. */
const EmojiPickerSheet: React.FC<EmojiPickerSheetProps> = ({ open, onClose, onSelect }) => {
  const [query, setQuery] = useState('');
  const entries = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return Object.entries(EMOJI_MANIFEST).filter(([, item]) =>
      !normalized || `${item.label} ${item.tags.join(' ')}`.toLowerCase().includes(normalized),
    );
  }, [query]);

  return (
    <GlassSheet
      open={open}
      onClose={onClose}
      title="Choose a reaction"
      subtitle="Pick an icon to react to this message."
      size="tall"
    >
      <div className="mb-3 flex h-11 items-center gap-2 rounded-full bg-sunken px-3 ring-1 ring-line">
        <Search className="h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          aria-label="Search reactions"
          placeholder="Search reactions"
          className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-ink-3"
        />
      </div>
      <div className="grid grid-cols-5 justify-items-center gap-1" role="group" aria-label="Available reactions">
        {entries.map(([emoji, item]) => (
          <button
            key={emoji}
            type="button"
            aria-label={item.label}
            title={item.label}
            onClick={() => {
              haptic('light');
              onSelect(emoji);
            }}
            className="gx-press grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-sunken focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
          >
            <NotoEmoji
              emoji={emoji}
              staticSrc={EMOJI_URL_BY_KEY[emoji]}
              mode="loop"
              active={open}
              className="h-8 w-8"
            />
          </button>
        ))}
        {entries.length === 0 && <p className="col-span-5 py-8 text-center text-[14px] text-ink-2">No reactions found.</p>}
      </div>
    </GlassSheet>
  );
};

export default EmojiPickerSheet;
