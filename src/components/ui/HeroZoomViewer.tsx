import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { BACK_PRIORITY, useAndroidBack } from '../../lib/backButton';
import { topModal, useDialogFocus } from '../../lib/dialogFocus';
import { haptic } from '../../lib/haptics';
import { REDUCE_FADE_MS, SPRING_DEFAULT } from '../../lib/motion';
import { useBodyScrollLock } from '../../lib/scrollLock';
import { saveFileToDevice } from '../../lib/saveFile';
import { OverlayPortal } from './OverlayPortal';
import { usePrefersReducedMotion } from './Glass';

export interface HeroZoomTarget {
  src: string;
  alt: string;
  caption?: string;
  fileName?: string;
  /** Optional bounding rect of the tapped thumbnail/avatar for hero-zoom origin. */
  originRect?: DOMRect | null;
  /** Render circular crop when zooming an avatar without a photo. */
  circular?: boolean;
}

interface HeroZoomViewerProps {
  target: HeroZoomTarget | null;
  onClose: () => void;
}

export const HeroZoomViewer: React.FC<HeroZoomViewerProps> = ({ target, onClose }) => {
  const reduce = usePrefersReducedMotion();
  const dialogRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLImageElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startY: number; lastY: number; lastAt: number; velocity: number } | null>(null);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);

  const open = Boolean(target);
  useDialogFocus(open, dialogRef);
  useBodyScrollLock(open);
  useAndroidBack(open, useCallback(() => { onClose(); return true; }, [onClose]), BACK_PRIORITY.overlay);

  useEffect(() => {
    if (!open) return;
    setDragY(0);
    setDragging(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && topModal() === dialogRef.current) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useLayoutEffect(() => {
    if (!target) return;
    const img = mediaRef.current;
    const scrim = scrimRef.current;
    if (!img) return;
    const animations: Animation[] = [];
    if (reduce) {
      animations.push(
        img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: REDUCE_FADE_MS, easing: 'ease-out', fill: 'none' }),
      );
      if (scrim) {
        animations.push(
          scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: REDUCE_FADE_MS, easing: 'ease-out', fill: 'none' }),
        );
      }
    } else if (target.originRect && target.originRect.width > 0) {
      const box = img.getBoundingClientRect();
      const destW = Math.max(1, box.width || window.innerWidth * 0.85);
      const destH = Math.max(1, box.height || window.innerWidth * 0.85);
      const origin = target.originRect;
      const dx = origin.left + origin.width / 2 - (box.left + destW / 2);
      const dy = origin.top + origin.height / 2 - (box.top + destH / 2);
      const sx = Math.max(0.15, Math.min(1, origin.width / destW));
      const sy = Math.max(0.15, Math.min(1, origin.height / destH));
      const scale = Math.min(sx, sy);
      animations.push(
        img.animate(
          [
            { transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`, opacity: 0.7 },
            { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
          ],
          { duration: 540, easing: SPRING_DEFAULT, fill: 'none' },
        ),
      );
      if (scrim) {
        animations.push(scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out', fill: 'none' }));
      }
    } else {
      animations.push(
        img.animate(
          [{ transform: 'scale(0.88)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
          { duration: 460, easing: SPRING_DEFAULT, fill: 'none' },
        ),
      );
      if (scrim) {
        animations.push(scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out', fill: 'none' }));
      }
    }
    return () => animations.forEach((a) => a.cancel());
  }, [target, reduce]);

  if (!target) return null;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (e.target instanceof Element && e.target.closest('button, a')) return;
    dragRef.current = { startY: e.clientY, lastY: e.clientY, lastAt: performance.now(), velocity: 0 };
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state) return;
    const now = performance.now();
    const dt = now - state.lastAt;
    if (dt > 0) state.velocity = state.velocity * 0.6 + ((e.clientY - state.lastY) / dt) * 0.4;
    state.lastY = e.clientY;
    state.lastAt = now;
    setDragY(e.clientY - state.startY);
  };

  const onPointerUp = () => {
    const state = dragRef.current;
    dragRef.current = null;
    setDragging(false);
    if (!state) return;
    if (Math.abs(dragY) > 96 || Math.abs(state.velocity) > 0.65) {
      haptic('light');
      onClose();
      return;
    }
    setDragY(0);
  };

  const backdropOpacity = Math.max(0.18, 1 - Math.abs(dragY) / 360);

  return (
    <OverlayPortal>
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={target.alt || 'Photo viewer'}
        className="fixed inset-0 z-[130] flex flex-col items-center justify-center outline-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{ touchAction: 'none' }}
      >
        <div
          ref={scrimRef}
          aria-hidden="true"
          onClick={onClose}
          className="absolute inset-0 bg-black/92"
          style={{ opacity: backdropOpacity, transition: dragging ? 'none' : 'opacity 220ms ease-out' }}
        />

        <div className="relative z-10 flex w-full items-center justify-between px-4 pt-[max(12px,env(safe-area-inset-top,0px))]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close viewer"
            className="glass-dark gx-press grid h-11 w-11 place-items-center rounded-full text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          {target.fileName && (
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                if (saving) return;
                setSaving(true);
                try {
                  await saveFileToDevice({ dataUrl: target.src, fileName: target.fileName || 'photo.jpg' });
                } finally {
                  setSaving(false);
                }
              }}
              aria-label="Save photo"
              className="glass-dark gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold text-white"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{saving ? 'Saving…' : 'Save'}</span>
            </button>
          )}
        </div>

        <div className="relative z-10 flex min-h-0 flex-1 w-full items-center justify-center p-4">
          <img
            ref={mediaRef}
            src={target.src}
            alt={target.alt}
            onClick={(e) => e.stopPropagation()}
            className={`max-h-[78dvh] max-w-full object-contain shadow-overlay ${
              target.circular ? 'h-64 w-64 rounded-full object-cover' : 'rounded-[20px]'
            }`}
            style={{
              transform: `translate3d(0, ${dragY}px, 0) scale(${Math.max(0.84, 1 - Math.abs(dragY) / 1400)})`,
              transition: dragging ? 'none' : reduce ? 'none' : `transform 540ms ${SPRING_DEFAULT}`,
            }}
          />
        </div>

        {target.caption && (
          <p className="relative z-10 max-w-md px-5 pb-[max(20px,env(safe-area-inset-bottom,0px))] text-center text-[14px] text-white/90">
            {target.caption}
          </p>
        )}
      </div>
    </OverlayPortal>
  );
};
