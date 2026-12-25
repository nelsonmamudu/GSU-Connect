import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { topModal, useDialogFocus } from '../../lib/dialogFocus';
import { Download, Volume2, X } from 'lucide-react';
import { type ChatMessage, REPORT_REASONS, REPORT_REASON_LABELS, type ReportReason } from '../../types';
import { getSignedChatFileUrl } from '../../services/supabaseService';
import { downloadDataUrl } from '../../utils/fileHelpers';
import { haptic } from '../../lib/haptics';
import { REDUCE_FADE_MS, SPRING_DEFAULT } from '../../lib/motion';
import { shouldReduceMotion } from '../../lib/motionPref';
import { GlassSheet } from '../ui/Glass';
import { OverlayPortal } from '../ui/OverlayPortal';
import { VoiceNotePlayer } from '../VoiceNotePlayer';
import { SignedChatImage } from './chatMedia';
import { requestErrorText } from '../../lib/requestError';

export interface ActiveViewOncePayload {
  kind: 'image' | 'voice';
  senderName: string;
  mediaData?: string;
  audioData?: string;
  durationSec?: number;
}

export interface LightboxImagePayload {
  src: string;
  fileName: string;
  caption?: string;
  originRect?: DOMRect | null;
}

export interface ReportMessageSheetProps {
  reportingMessage: ChatMessage;
  messageSnippet: string;
  reportReason: ReportReason;
  onReasonChange: (reason: ReportReason) => void;
  reportDetails: string;
  onDetailsChange: (details: string) => void;
  submittingReport: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const ReportMessageSheet: React.FC<ReportMessageSheetProps> = ({
  reportingMessage,
  messageSnippet,
  reportReason,
  onReasonChange,
  reportDetails,
  onDetailsChange,
  submittingReport,
  onSubmit,
  onClose,
}) => {
  return (
    <GlassSheet
      open={Boolean(reportingMessage)}
      onClose={onClose}
      title="Report message"
      subtitle="Sent privately to the campus moderation team"
      footer={
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] flex-1 rounded-full border border-line bg-surface text-[15px] font-semibold text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="report-message-form"
            disabled={submittingReport}
            className="min-h-[48px] flex-1 rounded-full bg-coral-fill text-[15px] font-bold text-white disabled:opacity-60"
          >
            {submittingReport ? 'Submitting…' : 'Submit report'}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="rounded-[20px] border border-line bg-sunken p-3.5">
          <p className="text-[13px] font-bold text-ink">{reportingMessage.senderName}</p>
          <p className="mt-1 line-clamp-3 break-words text-[14px] text-ink-2">
            {messageSnippet}
          </p>
        </div>

        <form id="report-message-form" onSubmit={onSubmit} className="space-y-4">
          <fieldset>
            <legend className="mb-2 text-[14px] font-bold text-ink">Reason</legend>
            <div className="flex flex-wrap gap-2">
              {REPORT_REASONS.map((reason) => {
                const selected = reportReason === reason;
                return (
                  <button
                    key={reason}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      haptic('selection');
                      onReasonChange(reason);
                    }}
                    aria-label={REPORT_REASON_LABELS[reason]}
                    className={`inline-flex min-h-[44px] items-center rounded-full px-4 text-[14px] font-semibold ${
                      selected
                        ? 'chip-selected'
                        : 'border border-line bg-surface text-ink-2'
                    }`}
                  >
                    {REPORT_REASON_LABELS[reason]}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="reportDetails"
              className="mb-1.5 block text-[14px] font-bold text-ink"
            >
              Additional details{' '}
              <span className="font-normal text-ink-3">(optional)</span>
            </label>
            <textarea
              id="reportDetails"
              rows={3}
              maxLength={500}
              value={reportDetails}
              onChange={(e) => onDetailsChange(e.target.value)}
              placeholder="Provide context for the moderation team…"
              className="w-full rounded-[20px] border border-line bg-surface p-3.5 text-[15px] text-ink placeholder:text-ink-3 focus:border-focus focus:outline-none"
            />
          </div>
        </form>
      </div>
    </GlassSheet>
  );
};

export interface ViewOnceMediaModalProps {
  payload: ActiveViewOncePayload;
  onClose: () => void;
}

export const ViewOnceMediaModal: React.FC<ViewOnceMediaModalProps> = ({
  payload,
  onClose,
}) => {
  return (
    <OverlayPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="View-once media"
        className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-black/95 p-4 text-white sm:p-6"
      >
        <div className="flex w-full max-w-xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-brand text-xs font-bold text-success">
              1
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{payload.senderName}</p>
              <p className="truncate text-[12px] text-ink-muted">
                {payload.kind === 'voice'
                  ? 'View-once voice message'
                  : 'View-once photo'}{' '}
                · Hidden after opening. This is not a guarantee that the media is erased from the server, and it cannot prevent screenshots or recording.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close view-once media"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex w-full max-w-xl flex-1 items-center justify-center py-6">
          {payload.kind === 'image' && payload.mediaData ? (
            <SignedChatImage
              src={payload.mediaData}
              alt="View-once photo"
              className="max-h-[72dvh] w-auto select-none rounded-2xl object-contain shadow-overlay"
            />
          ) : payload.kind === 'voice' && payload.audioData ? (
            <div className="w-full max-w-md space-y-4 rounded-[28px] border border-white/10 bg-[#141a17] p-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-success">
                <Volume2 className="h-4 w-4" />
                <span>Listen once before closing</span>
              </div>
              <VoiceNotePlayer
                src={payload.audioData}
                durationSec={payload.durationSec}
                inverted={true}
              />
            </div>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] cursor-pointer rounded-full bg-white/15 px-6 text-sm font-semibold text-white hover:bg-white/25"
        >
          Done
        </button>
      </div>
    </OverlayPortal>
  );
};

export interface ImageLightboxModalProps {
  image: LightboxImagePayload;
  onClose: () => void;
  onDownloadError: (message: string) => void;
}

export const ImageLightboxModal: React.FC<ImageLightboxModalProps> = ({
  image,
  onClose,
  onDownloadError,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [dragY, setDragY] = useState(0);
  const dragStartRef = useRef<{ pointerId: number; y: number } | null>(null);
  useDialogFocus(true, dialogRef);

  useLayoutEffect(() => {
    const backdrop = dialogRef.current;
    const stage = stageRef.current;
    if (!backdrop || !stage) return;
    const reduce = shouldReduceMotion();
    if (reduce) {
      backdrop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: REDUCE_FADE_MS, easing: 'ease-out', fill: 'none' });
      return;
    }
    backdrop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out', fill: 'none' });
    const rect = image.originRect;
    if (rect && rect.width > 8 && rect.height > 8) {
      const target = stage.getBoundingClientRect();
      const dx = rect.left + rect.width / 2 - (target.left + target.width / 2);
      const dy = rect.top + rect.height / 2 - (target.top + target.height / 2);
      const sx = Math.max(0.18, Math.min(0.95, rect.width / Math.max(1, target.width)));
      const sy = Math.max(0.18, Math.min(0.95, rect.height / Math.max(1, target.height)));
      stage.animate(
        [
          { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`, opacity: 0.7 },
          { transform: 'translate3d(0, 0, 0) scale(1, 1)', opacity: 1 },
        ],
        { duration: 540, easing: SPRING_DEFAULT, fill: 'none' },
      );
    } else {
      stage.animate(
        [
          { transform: 'scale(0.9)', opacity: 0 },
          { transform: 'scale(1)', opacity: 1 },
        ],
        { duration: 540, easing: SPRING_DEFAULT, fill: 'none' },
      );
    }
  }, [image.src, image.originRect]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && topModal() === dialogRef.current) {
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const bgOpacity = Math.max(0.25, 0.9 - Math.min(260, Math.abs(dragY)) / 360);

  return (
    <OverlayPortal>
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Image preview"
      onClick={onClose}
      style={{ backgroundColor: `rgba(0, 0, 0, ${bgOpacity})` }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4"
    >
      <div
        ref={stageRef}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => {
          if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return;
          dragStartRef.current = { pointerId: e.pointerId, y: e.clientY };
        }}
        onPointerMove={(e) => {
          const drag = dragStartRef.current;
          if (!drag || drag.pointerId !== e.pointerId) return;
          const dy = e.clientY - drag.y;
          if (dy > 0) setDragY(dy);
        }}
        onPointerUp={(e) => {
          const drag = dragStartRef.current;
          if (!drag || drag.pointerId !== e.pointerId) return;
          dragStartRef.current = null;
          if (dragY > 96) {
            setDragY(0);
            onClose();
          } else {
            setDragY(0);
          }
        }}
        onPointerCancel={() => {
          dragStartRef.current = null;
          setDragY(0);
        }}
        style={dragY > 0 ? { transform: `translate3d(0, ${dragY}px, 0) scale(${Math.max(0.86, 1 - dragY / 900)})`, transition: 'none' } : { transition: 'transform 420ms var(--spring-soft)' }}
        className="flex w-full max-w-2xl touch-none flex-col items-center gap-3"
      >
        <div className="flex w-full items-center justify-between text-white">
          <span className="truncate font-mono text-xs">{image.fileName}</span>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                try {
                  const url = await getSignedChatFileUrl(image.src);
                  await downloadDataUrl(url, image.fileName);
                } catch (err) {
                  onDownloadError(
                    requestErrorText(err, 'Unable to download image.'),
                  );
                }
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white/15 px-4 text-[13px] font-semibold text-white hover:bg-white/25"
            >
              <Download className="h-4 w-4" />
              <span>Download</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close image preview"
              className="grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <SignedChatImage
          src={image.src}
          alt={image.fileName}
          className="max-h-[78dvh] w-auto rounded-2xl object-contain shadow-overlay"
        />
        {image.caption && (
          <p className="max-w-lg text-center text-[14px] text-white/80">
            {image.caption}
          </p>
        )}
      </div>
    </div>
    </OverlayPortal>
  );
};
