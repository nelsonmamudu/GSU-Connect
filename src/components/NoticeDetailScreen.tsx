import React, { useEffect, useRef } from 'react';
import { ChevronLeft } from 'lucide-react';
import './notices.css';
import { OverlayPortal } from './ui/OverlayPortal';
import { topModal, useDialogFocus } from '../lib/dialogFocus';
import { useAndroidBack } from '../lib/backButton';
import { useBodyScrollLock } from '../lib/scrollLock';

/** Full-height reading destination; the board stays mounted to retain search,
 * filter, scroll and its connected focus opener. No synthetic history entry. */
export function NoticeDetailScreen({
  onBack,
  title,
  actions,
  children,
}: {
  onBack: () => void;
  title: string;
  actions: React.ReactNode;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(true, ref);
  useBodyScrollLock(true);
  useAndroidBack(true, () => { onBack(); return true; });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && topModal() === ref.current) {
        event.preventDefault();
        event.stopImmediatePropagation();
        onBack();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onBack]);
  return <OverlayPortal>
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Notice detail" className="notice-detail-screen">
      <div className="notice-detail-frame">
        <header className="notice-detail-header glass-bar">
          <button type="button" onClick={onBack} aria-label="Back to notice board" className="notice-header-back hit-44"><ChevronLeft strokeWidth={2.4} aria-hidden="true" /></button>
          <h2>{title}</h2>
          {actions}
        </header>
        {children}
      </div>
    </div>
  </OverlayPortal>;
}
