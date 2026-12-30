import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { haptic } from '../../lib/haptics';
import { loadNotoIndex, searchNotoEmoji, type NotoEmojiEntry } from '../../lib/notoEmojiIndex';
import { NotoEmoji } from '../ui/NotoEmoji';
import { GlassSheet } from '../ui/Glass';

interface EmojiPickerSheetProps {
  open: boolean;
  onClose: () => void;
  onSelect: (emoji: string) => void;
}

/**
 * The whole Noto pack, one grid.
 *
 * The pack's emoji are not in the bundle: this sheet loads the manifest shards
 * when it first opens (`loadNotoIndex`, lazily import()ed by Vite) and each tile
 * asks for its own SVG by URL. Search runs over CLDR labels and tags, so
 * "thumbs" finds 👍🏽 as well as 👍.
 */
const EmojiPickerSheet: React.FC<EmojiPickerSheetProps> = ({ open, onClose, onSelect }) => {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState<Map<string, NotoEmojiEntry> | null>(null);

  useEffect(() => {
    if (!open || index) return;
    let live = true;
    void loadNotoIndex().then((loaded) => {
      if (live) setIndex(loaded);
    });
    return () => {
      live = false;
    };
  }, [open, index]);

  const shown = useMemo(() => {
    if (!index) return null;
    return searchNotoEmoji(index, query, query.trim() ? 240 : 120);
  }, [index, query]);

  return (
    <GlassSheet
      open={open}
      onClose={onClose}
      title="Choose a reaction"
      subtitle="Every emoji in the Noto pack."
      size="tall"
      topLayer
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
        {shown?.map((item) => (
          <button
            key={item.k}
            type="button"
            aria-label={item.n}
            title={item.n}
            onClick={() => {
              haptic('light');
              onSelect(item.k);
            }}
            className="gx-press grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-sunken focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
          >
            <NotoEmoji emoji={item.k} className="h-8 w-8" />
          </button>
        ))}
        {shown === null && (
          <div className="col-span-5 py-8 text-center" role="status" aria-label="Loading emoji">
            <span className="text-[13px] text-ink-2">Loading emoji…</span>
          </div>
        )}
        {shown?.length === 0 && <p className="col-span-5 py-8 text-center text-[14px] text-ink-2">No emoji found.</p>}
      </div>
    </GlassSheet>
  );
};

export default EmojiPickerSheet;
