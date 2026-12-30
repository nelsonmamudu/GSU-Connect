import React from 'react';
import { Tag } from 'lucide-react';
import type { Deal } from '../../types';

/* Row 089 · the deal tile of the p.89 card family (The Door Book, design p.89, atlas 336).

   The panel's own rule for this family is written on the plate: "Everything that isn't a plain
   post is still one card family: rounded, one icon tile, one action … deals always say
   Sponsored." The geometry comes from the atlas source rather than from eyeballing the PNG — the
   renderer draws this row as one component with five calls, so every number below is the design's
   literal value: a 52 x 52 icon tile at radius 16 carrying a 26 px glyph, a card at radius 22 with
   12 px of padding and a 1 px separator ring, 12 px between tile and text, a 16 px semibold title,
   a 13 px secondary line, and a 32 px pill at 14 px semibold. 52 + 12 + 12 is the 76 px card the
   plate measures, and the 88 px pitch is that 76 plus the design's 12 px bottom margin.

   One button, not two. The panel wraps the WHOLE row in a single tap target that goes to
   `deal-detail`, and draws the pill inside it. Nested buttons are invalid markup and would give
   one row two answers to one tap, so the pill here is painted, not clickable: the accessible name
   carries the action's verb, and `check:targets` gets a 76 px target instead of a 32 px one.

   The tone is the design's iOS orange #ff9500, not the app's brand green, and it is a hue and not a
   meaning: five tiles in this family each carry their own (crimson, amber, orange, green, blue) and
   the deal is the orange one. What IS meaning is the word 'Sponsored', and it is the first thing on
   the secondary line — the panel's rule for deals, and the reason this tile can never be styled as
   an ordinary post.

   Dark at launch, and correctly so. `sponsored_posts` is off (src/config/features.ts), and this
   component is only mounted when it is on; the server refuses the code behind the same switch
   (20261349's `deal_code` opens with `require_feature`). When the switch is dark the feed renders
   no tile at all — not an empty shell, not a greyed placeholder. */

export const DEAL_TILE_TONE = '#ff9500';

const PostDeal: React.FC<{ deal: Deal; onOpen: (deal: Deal) => void }> = ({ deal, onOpen }) => (
  <div className="mt-3" data-testid="post-deal">
    <button
      type="button"
      onClick={() => onOpen(deal)}
      aria-label={`Get the deal: ${deal.title} from ${deal.partner}`}
      className="gx-press flex w-full items-center gap-3 text-left"
      style={{
        padding: 12,
        borderRadius: 22,
        background: 'var(--card, #fff)',
        boxShadow: 'inset 0 0 0 1px var(--line, rgba(60,60,67,0.16))',
      }}
    >
      <span
        aria-hidden="true"
        className="grid shrink-0 place-items-center"
        style={{ width: 52, height: 52, borderRadius: 16, background: DEAL_TILE_TONE, color: '#fff' }}
        data-testid="deal-tile"
      >
        <Tag className="h-[26px] w-[26px]" strokeWidth={2.2} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] font-semibold leading-tight text-ink">{deal.title}</span>
        <span className="mt-0.5 block truncate text-[13px] leading-tight text-ink-2">
          Sponsored · {deal.partner}
        </span>
      </span>
      {/* Drawn, not interactive: the card is the button. */}
      <span
        aria-hidden="true"
        className="inline-flex shrink-0 items-center rounded-full px-4 text-[14px] font-semibold"
        style={{ height: 32, background: 'var(--brand-soft, rgba(0,135,90,0.12))', color: 'var(--brand)' }}
        data-testid="deal-action"
      >
        Get
      </span>
    </button>
  </div>
);

export default PostDeal;
