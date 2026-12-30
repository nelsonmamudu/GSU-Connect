import React, { useLayoutEffect, useRef, useState } from 'react';
import { useDialogFocus } from '../../lib/dialogFocus';
import { OverlayPortal } from './OverlayPortal';
import { useSheetOpen } from './Glass';

interface Props {
  open: boolean;
  label: string;
  anchor: HTMLElement | null;
  children: React.ReactNode;
  /** Reference message menus dim/blur; row menus leave the background clear. */
  dim?: boolean;
  onClose: () => void;
}

interface MenuPosition {
  left: number;
  top: number;
  maxHeight: number;
  originX: number;
  originY: number;
}

/** Original A's floating context surface, with modal keyboard/Back semantics.
 * Large text and short landscape viewports scroll the menu, not the page. */
export function AnchoredActions({open, label, anchor, children, dim = true, onClose}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<MenuPosition>({left:12, top:70, maxHeight:720, originX:125, originY:0});
  useSheetOpen(open, onClose, ref);
  useDialogFocus(open, ref);
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const dialog = ref.current;
      if (!dialog) return;
      const viewport = window.visualViewport;
      const width = viewport?.width ?? window.innerWidth;
      const height = viewport?.height ?? window.innerHeight;
      const originX = viewport?.offsetLeft ?? 0;
      const originY = viewport?.offsetTop ?? 0;
      const source = anchor?.isConnected ? anchor.getBoundingClientRect() : null;
      // Layout size, not getBoundingClientRect: the menu scales up from 70%, so
      // a rect taken here is too small and the full-size menu runs off-screen.
      const boxWidth = dialog.offsetWidth;
      const boxHeight = dialog.offsetHeight;
      const sent = Boolean(anchor?.classList.contains('gx-bubble-me'));
      const gutterX = Math.max(4, Math.min(12, (width - boxWidth) / 2));
      const preferredLeft = source ? (!dim || sent ? source.right - originX - boxWidth : source.left - originX) : 12;
      const left = Math.max(gutterX, Math.min(width - boxWidth - gutterX, preferredLeft));

      const edge = 12;
      const gap = 8;
      const naturalHeight = Math.max(boxHeight, dialog.scrollHeight);
      let top = edge;
      let maxHeight = Math.max(44, height - edge * 2);

      if (source) {
        const belowTop = source.bottom - originY + gap;
        const aboveBottom = source.top - originY - gap;
        const roomBelow = height - belowTop - edge;
        const roomAbove = aboveBottom - edge;
        if (naturalHeight <= roomBelow) {
          top = belowTop;
          maxHeight = Math.max(44, roomBelow);
        } else if (naturalHeight <= roomAbove) {
          top = aboveBottom - naturalHeight;
          maxHeight = Math.max(44, roomAbove);
        } else if (roomAbove > roomBelow) {
          maxHeight = Math.max(44, roomAbove);
          top = aboveBottom - Math.min(naturalHeight, maxHeight);
        } else {
          maxHeight = Math.max(44, roomBelow);
          top = belowTop;
        }
      }

      const visibleHeight = Math.min(naturalHeight, maxHeight);
      const maxTop = Math.max(edge, height - edge - visibleHeight);
      top = Math.max(edge, Math.min(maxTop, top));
      maxHeight = Math.max(44, Math.min(maxHeight, height - edge - top));

      const originXInMenu = source ? Math.max(0, Math.min(boxWidth, source.left + source.width / 2 - (originX + left))) : boxWidth / 2;
      const originYInMenu = source ? Math.max(0, Math.min(boxHeight, source.top + source.height / 2 - (originY + top))) : 0;
      setPosition({left:originX + left, top:originY + top, maxHeight, originX:originXInMenu, originY:originYInMenu});
    };
    place();
    const observer = new ResizeObserver(place);
    if (ref.current) observer.observe(ref.current);
    window.addEventListener('resize', place);
    window.visualViewport?.addEventListener('resize', place);
    window.visualViewport?.addEventListener('scroll', place);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', place);
      window.visualViewport?.removeEventListener('resize', place);
      window.visualViewport?.removeEventListener('scroll', place);
    };
  }, [open, anchor, dim]);
  if (!open) return null;
  return <OverlayPortal>
    <div className={`fixed inset-0 z-[120] ${dim ? 'glass-dark gx-context-scrim' : ''}`}>
      <div className="absolute inset-0" aria-hidden="true" onClick={onClose} />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}
        data-context-menu="true"
        className={`gx-menu-pop no-scrollbar fixed flex ${dim ? 'w-[320px] max-w-[calc(100vw-8px)]' : 'w-[250px] max-w-[calc(100vw-24px)]'} max-h-[calc(100dvh-24px)] flex-col gap-2 overflow-y-auto overflow-x-hidden overscroll-contain rounded-[20px] outline-none`}
        style={{left:position.left, top:position.top, maxHeight:position.maxHeight, transformOrigin:`${position.originX}px ${position.originY}px`}}>
        {children}
      </div>
    </div>
  </OverlayPortal>;
}
