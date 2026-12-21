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

/** Original A's floating context surface, with modal keyboard/Back semantics.
 * Large text and short landscape viewports scroll the menu, not the page. */
export function AnchoredActions({open, label, anchor, children, dim = true, onClose}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({left:12, top:70, originX:125, originY:0});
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
      const box = dialog.getBoundingClientRect();
      // The pop animation scales the dialog on mount. Measure its layout box so
      // placement is not clamped against the smaller transformed rect.
      const boxWidth = dialog.offsetWidth || box.width;
      const boxHeight = dialog.offsetHeight || box.height;
      const sent = Boolean(anchor?.classList.contains('gx-bubble-me'));
      const preferredLeft = source ? (!dim || sent ? source.right - originX - boxWidth : source.left - originX) : 12;
      const left = Math.max(12, Math.min(width - boxWidth - 12, preferredLeft));
      const preferredTop = source ? dim ? source.top - originY - 30
        : source.bottom - originY + 8 + boxHeight <= height - 30 ? source.bottom - originY + 8
          : Math.max(70, source.top - originY - boxHeight - 8) : 70;
      const top = Math.max(12, Math.min(height - boxHeight - 12, preferredTop));
      const originXInMenu = source ? Math.max(0, Math.min(boxWidth, source.left + source.width / 2 - (originX + left))) : boxWidth / 2;
      const originYInMenu = source ? Math.max(0, Math.min(boxHeight, source.top + source.height / 2 - (originY + top))) : 0;
      setPosition({left:originX + left, top:originY + top, originX:originXInMenu, originY:originYInMenu});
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
        className={`gx-menu-pop fixed flex ${dim ? 'w-[288px]' : 'w-[250px]'} max-w-[calc(100vw-24px)] max-h-[calc(100dvh-24px)] flex-col gap-2 overflow-y-auto overscroll-contain rounded-[20px] outline-none`}
        style={{left:position.left, top:position.top, transformOrigin:`${position.originX}px ${position.originY}px`}}>
        {children}
      </div>
    </div>
  </OverlayPortal>;
}
