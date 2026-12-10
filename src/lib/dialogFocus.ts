import { useEffect, type RefObject } from 'react';

/** Modal stacking level, including a scrim ancestor around a dialog card. */
function modalLayer(node: HTMLElement): number {
  let layer = 0;
  for (let parent: HTMLElement | null = node; parent; parent = parent.parentElement) {
    layer = Math.max(layer, Number.parseInt(getComputedStyle(parent).zIndex, 10) || 0);
  }
  return layer;
}

/** Top visible layer; equal-level portaled sheets use their DOM stacking order. */
export function topModal(): HTMLElement | undefined {
  return Array.from(document.querySelectorAll<HTMLElement>('[aria-modal="true"]'))
    .filter((node) => node.getClientRects().length > 0 && node.dataset.sheetOpen !== 'false' && getComputedStyle(node).visibility !== 'hidden')
    .map((node) => ({ node, layer: modalLayer(node) }))
    .sort((a, b) => a.layer - b.layer)
    .at(-1)?.node;
}

// A sheet can replace another in the same React commit (New chat → New group).
// Carry its original opener across that commit, not its now-removed action row.
let pendingReturn: HTMLElement | null = null;

const FOCUSABLE = 'button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]';

/**
 * Focus the dialog, not an input (opening a sheet must not summon the phone
 * keyboard). Tab stays in the top modal; dismissal restores its connected
 * opener without stealing focus from a newly opened modal or destination.
 */
export function useDialogFocus(open: boolean, ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    if (!open) return;
    const activeAtOpen = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const opener = pendingReturn?.isConnected && (
      !activeAtOpen || activeAtOpen === document.body || activeAtOpen.closest('[data-sheet-open="false"]')
    ) ? pendingReturn : activeAtOpen;
    const frame = requestAnimationFrame(() => {
      const dialog = ref.current;
      if (dialog && topModal() === dialog && !dialog.contains(document.activeElement)) {
        dialog.focus({ preventScroll: true });
      }
    });
    const onKeyDown = (event: KeyboardEvent) => {
      const dialog = ref.current;
      if (event.key !== 'Tab' || !dialog || topModal() !== dialog) return;
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE))
        .filter((node) => node.tabIndex >= 0 && node.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden');
      const first = items[0];
      const last = items.at(-1);
      if (!first || !last) {
        event.preventDefault();
        dialog.focus({ preventScroll: true });
      } else if (event.shiftKey && (document.activeElement === first || !items.includes(document.activeElement as HTMLElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !items.includes(document.activeElement as HTMLElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    const dialog = ref.current;
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown);
      pendingReturn = opener;
      queueMicrotask(() => {
        if (pendingReturn === opener) pendingReturn = null;
        const active = document.activeElement;
        if (!opener?.isConnected || (active !== document.body && active !== null && !dialog?.contains(active))) return;
        const modal = topModal();
        if (!modal || modal.contains(opener)) opener.focus({ preventScroll: true });
      });
    };
  }, [open, ref]);
}
