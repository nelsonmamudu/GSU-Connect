import React from 'react';
import type { TextCardStyle } from '../../types';

/* Row 088 · the big-type colour text post (The Door Book, design p.88).
 *
 * The second of the panel's two looks, and the one with the clearest rule attached:
 * "Posts made in Create show their own look: … a big-type colour card for text. No photo box
 * is wasted." So the card does three things at once — it carries no media, it sets the words
 * large, and it paints itself. The style is the post's, stored in `confessions.text_style`
 * (20261348) at the moment the student wrote it, never derived from the reader's accent: two
 * students looking at the same post must see the same colour card, and a card that followed
 * `gsu_accent` would be a reader preference masquerading as an author's choice.
 *
 * The whole card is the door. The panel's one interaction for this look is "Colour card → Post
 * detail", so this is the same `openPostDetail` button the ordinary feed body already is, with
 * the type and the background swapped for the card's. Nothing inside it is separately tappable:
 * a text card with a link in it is a text card with two answers to one tap.
 */

/* Gradients live here, not in the migration: 20261348 stores a NAME, so retuning a colour is a
   component edit and a capture, not a schema change.

   The hues are the panel's, measured off design p.88. Two things the plate had to prove before
   these six lines could stay: that the type is white against the card's OWN lightest stretch, and
   that the measurement is not lying. The first version of the sampler swept the card for its
   brightest chromatic pixel and read 2.09:1 — but the brightest chromatic pixels on any card are
   the anti-aliased shoulders of white letters, which are pale tints of the card, not the card.
   With the rows that carry type excluded (contrast.py), the panel's own field tops out at
   rgb(246,50,102), L=0.228, so its white statement is 3.77:1 — legal for type this size, and the
   same arithmetic on the stop below (the lightest point of the gradient, #f0344f, L=0.215) is
   3.96:1. Amber, green and blue are pulled one notch darker than a first reading of the panel
   would have given, because their light ends are the ones a screen shows as a glow. */
export const TEXT_CARD_GRADIENTS: Record<TextCardStyle, string> = {
  violet: 'linear-gradient(135deg, #5b53e0 0%, #a02ec4 52%, #f0344f 100%)',
  rose: 'linear-gradient(135deg, #c4356a 0%, #e0563b 100%)',
  amber: 'linear-gradient(135deg, #a35a10 0%, #c05a24 100%)',
  green: 'linear-gradient(135deg, #0c5c3f 0%, #0f9d6b 100%)',
  blue: 'linear-gradient(135deg, #1f41b8 0%, #2b87c8 100%)',
  ink: 'linear-gradient(135deg, #121b17 0%, #39463f 100%)',
};

export interface PostTextCardProps {
  style: TextCardStyle;
  text: string;
  /** The card's own accessible name, e.g. `Open post by Zainab Aliyu`. */
  label: string;
  onOpen: () => void;
}

export const PostTextCard: React.FC<PostTextCardProps> = ({ style, text, label, onOpen }) => (
  <button
    type="button"
    onClick={onOpen}
    aria-label={label}
    data-testid="post-text-card"
    className="hit-44 flex w-full whitespace-pre-wrap break-words text-left"
    style={{
      marginTop: 10,
      padding: '34px 24px',
      borderRadius: 24,
      background: TEXT_CARD_GRADIENTS[style] || TEXT_CARD_GRADIENTS.violet,
      color: '#fff',
      alignItems: 'center',
      /* The panel's statement measures 30 px in a heavy weight with a 33.7 px pitch at 375 —
         8vw is that, and it narrows to 25.6 px at 320 instead of overflowing. */
      fontSize: 'clamp(26px, 8vw, 34px)',
      lineHeight: 1.12,
      fontWeight: 800,
      letterSpacing: '-0.02em',
      /* 258 px is the card the panel draws: three lines of type held in the middle of a tall
         field of colour, with roughly equal space above and below the words. */
      minHeight: 258,
    }}
  >
    <span className="block">{text}</span>
  </button>
);
