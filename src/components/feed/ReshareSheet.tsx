import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  DsChevronRight as ChevronRight,
  DsPen as PenLine,
  DsRepeat as Repeat2,
  DsReply as Undo,
  DsUpload as Share,
} from '../system/icons';

/* Reshare sheet — The Door Book chapters/04-home.md, P#092 `reshare-sheet`
 * (EXTEND, design p.92 / atlas `reshare-sheet`), built against the real panel PNG.
 *
 * GEOMETRY MEASURED OFF comparison/design-vs-app/home/design/reshare-sheet.png (780 x 1688
 * px = 390 x 844 design px, one design px = one CSS px; the mock's screen occupies x
 * 10..389.5, so every inset below is quoted relative to the screen's left edge):
 *
 *   sheet top          y 506, full-bleed
 *   grabber            centred pill, y 513..520  -> ~36 x 5
 *   icon tile          x 50..79.5, row 1 y 539..568.5 -> 30 x 30, corner ~9, inset 30
 *   label              x 93.5, y 536.5..548.5 (12 px cap) -> 17 px semibold
 *   detail             x 93,   y 561..573     (12 px cap) -> 14 px, grey
 *   tile -> label gap  13
 *   rows               62 tall (dividers at y 584 and y 646), row 4 has none above it
 *   dividers           x 34..375.5 -> inset 24, not full-bleed
 *   chevron            x 352..357.5, y 610.5..621 -> 32 in from the right edge
 *   tile colours       #00875a green, #007aff blue, #5856d6 indigo, #86868b grey
 *                      (dark panel: #2bd68c, #1d8dff, #d1d0ff glyph, #9c9ca3)
 *
 * Three of those four colours are already the app's own tokens — `--brand`, `--sky`,
 * `--indigo` — so the tiles are painted from the theme rather than from literals, and the
 * dark panel's greens come out of the same variable. The grey has no token, so it is one
 * literal, kept across themes (the dark panel lifts it to #9c9ca3; one grey for both
 * themes is the difference this row accepts).
 *
 * WHAT THE BOOK ADDS ON TOP OF THE PANEL (chapters/04-home.md, P#092):
 *   * Reshare → toast "Reshared to your profile", and the count on the card goes up by one.
 *   * "Already reshared → the first row becomes 'Undo reshare'." The panel draws Reshare
 *     and Undo as four rows at once and annotates the fourth "Only shows if you reshared
 *     this"; a running app cannot print an annotation about a row it has decided to show,
 *     so this sheet has three rows whose FIRST one flips between the two, and the detail
 *     line says what the tap does. Stated as a difference in the row note.
 *   * "Share to…" is a destination (P#079 `share-sheet`), "Add your own words" is P#093.
 *
 * COST: ZERO BYTES OF CSS. The stylesheet is at its 42.0 KB cap with 4 bytes of room, so
 * every class below was checked against the built sheet before it was written, and the
 * measured numbers that no shipped utility expresses (inset 30, tile 30, radius 9, gap 13,
 * row 62, divider inset 24) are inline styles, which cost the stylesheet nothing.
 */

export interface ReshareSheetProps {
  open: boolean;
  /** How many reshares of this post the reader can see. Printed by the card, not the
   *  sheet: the panel draws no count, and P#092 puts it on the post. */
  reshareCount: number;
  /** The reader's own reshare of this post, if they have one — from the server, so a
   *  reshare made on another phone is reflected here too. */
  mineId: string | null;
  onClose: () => void;
  /** Reshare as it is: writes a real post carrying the original's id. */
  onReshare: () => void;
  /** Open the composer with the original embedded (P#093). */
  onQuote: () => void;
  /** Open the destinations sheet (P#079). */
  onSend: () => void;
  /** Remove the reader's own reshare. */
  onUndo: () => void;
  /** True while a write is in flight, so a row cannot be pressed twice. */
  busy?: boolean;
}

const TILE = { width: 30, height: 30, borderRadius: 9, display: 'grid', placeItems: 'center', flex: '0 0 auto' } as const;
const ROW = { minHeight: 62, paddingLeft: 30, paddingRight: 24, gap: 13 } as const;

function Row({
  glyph,
  tint,
  label,
  detail,
  chevron,
  divider,
  testid,
  disabled,
  onPress,
}: {
  glyph: React.ReactNode;
  tint: string;
  label: string;
  detail?: string;
  chevron?: boolean;
  divider?: boolean;
  testid: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <button
      type="button"
      data-testid={testid}
      data-action-id={testid}
      disabled={disabled}
      onClick={onPress}
      className="relative flex w-full items-center text-left hover:bg-sunken disabled:opacity-50"
      style={ROW}
    >
      <span aria-hidden="true" style={{ ...TILE, background: tint, color: '#fff' }}>
        {glyph}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px] font-semibold leading-[1.2] text-ink">{label}</span>
        {detail ? (
          <span className="block truncate text-[14px] leading-[1.25] text-ink-2">{detail}</span>
        ) : null}
      </span>
      {chevron ? (
        <ChevronRight className="h-[18px] w-[18px] shrink-0 text-ink-3" aria-hidden="true" />
      ) : null}
      {divider ? (
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-0 right-0"
          style={{ height: 1, margin: '0 24px', background: 'var(--line)' }}
        />
      ) : null}
    </button>
  );
}

export default function ReshareSheet({
  open,
  mineId,
  onClose,
  onReshare,
  onQuote,
  onSend,
  onUndo,
  busy = false,
}: ReshareSheetProps) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  /* Portaled to <body>, like every full-screen overlay in the app. The feed's own
     container carries a transform (the pull-to-refresh offset), and a transform makes a
     `position: fixed` descendant measure from THAT box instead of the viewport — so an
     in-place sheet sat 1,800 px below the screen and every row in it was unclickable.
     The two inline `zIndex` values exist because `.scrim` arrives with `z-index: 50` from
     the stylesheet, above the sheet's own auto stacking, and so swallowed every tap. */
  return createPortal(
    <div data-testid="reshare-sheet" className="fixed inset-0 z-[70] flex flex-col justify-end">
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="scrim absolute inset-0 w-full border-0"
        style={{ zIndex: 0 }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Reshare this post"
        className="glass-sheet relative w-full overflow-hidden"
        /* A bottom sheet that ends flush with the device edge puts its last row under the
           home indicator; the inset is 0 on a desktop viewport and whatever the phone
           needs on a phone. */
        style={{ zIndex: 10, paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}
      >
        <span
          aria-hidden="true"
          className="mx-auto block h-1 w-9 rounded-full"
          style={{ margin: '12px auto 6px', background: 'var(--fill-2)' }}
        />
        {mineId ? (
          <Row
            glyph={<Undo className="h-[17px] w-[17px]" strokeWidth={2.1} />}
            tint="#8e8e93"
            label="Undo reshare"
            detail="Removes it from your profile"
            testid="reshare-undo"
            divider
            disabled={busy}
            onPress={onUndo}
          />
        ) : (
          <Row
            glyph={<Repeat2 className="h-[17px] w-[17px]" strokeWidth={2.1} />}
            tint="var(--brand)"
            label="Reshare"
            detail="Shows on your profile and to your connections"
            testid="reshare-go"
            divider
            disabled={busy}
            onPress={onReshare}
          />
        )}
        <Row
          glyph={<PenLine className="h-[17px] w-[17px]" strokeWidth={2.1} />}
          tint="var(--sky)"
          label="Add your own words"
          detail="Quote this post"
          chevron
          divider
          testid="reshare-quote"
          disabled={busy}
          onPress={onQuote}
        />
        <Row
          glyph={<Share className="h-[17px] w-[17px]" strokeWidth={2.1} />}
          tint="var(--indigo)"
          label="Share to..."
          chevron
          testid="reshare-send"
          disabled={busy}
          onPress={onSend}
        />
      </div>
    </div>,
    document.body
  );
}
