import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FileText, WifiOff, X } from 'lucide-react';
import { topModal, useDialogFocus } from '../lib/dialogFocus';
import { useBodyScrollLock } from '../lib/scrollLock';
import { BACK_PRIORITY, useAndroidBack } from '../lib/backButton';
import { OverlayPortal } from './ui/OverlayPortal';
import {
  dataUrlToBlob,
  decodeDataUrlText,
  downloadDataUrl,
  getFilePreviewKind,
} from '../utils/fileHelpers';

export interface PreviewFileTarget {
  fileName: string;
  mimeType?: string;
  dataUrl: string;
  subtitle?: string;
  /** True when opened from the on-device offline library (no network needed). */
  offline?: boolean;
}

interface FilePreviewModalProps {
  file: PreviewFileTarget | null;
  onClose: () => void;
  onDownload?: () => Promise<void> | void;
}

export const FilePreviewModal: React.FC<FilePreviewModalProps> = ({
  file,
  onClose,
  onDownload,
}) => {
  const [pdfObjectUrl, setPdfObjectUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(Boolean(file), dialogRef);
  useBodyScrollLock(Boolean(file));
  useAndroidBack(Boolean(file), useCallback(() => { onClose(); return true; }, [onClose]), BACK_PRIORITY.overlay);
  const kind = file ? getFilePreviewKind(file.mimeType, file.fileName, file.dataUrl) : null;

  useEffect(() => {
    if (!file) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && topModal() === dialogRef.current) { e.preventDefault(); onClose(); }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [file, onClose]);

  useEffect(() => {
    setPdfObjectUrl(null);
    setTextContent(null);
    setPreviewError(null);
    setDownloadError(null);
    if (!file) return;

    let active = true;
    let createdUrl: string | null = null;

    if (kind === 'pdf') {
      dataUrlToBlob(file.dataUrl)
        .then((blob) => {
          const pdfBlob =
            blob.type === 'application/pdf'
              ? blob
              : new Blob([blob], { type: 'application/pdf' });
          createdUrl = URL.createObjectURL(pdfBlob);
          if (active) {
            setPdfObjectUrl(createdUrl);
          } else {
            URL.revokeObjectURL(createdUrl);
          }
        })
        .catch(() => {
          if (active) {
            setPreviewError('Browser could not open inline PDF preview. Please download to view.');
          }
        });
    } else if (kind === 'text') {
      if (file.dataUrl.startsWith('data:')) {
        try {
          const decoded = decodeDataUrlText(file.dataUrl);
          setTextContent(decoded);
        } catch {
          setPreviewError('Could not decode text file for preview. Please download to view.');
        }
      } else {
        fetch(file.dataUrl)
          .then((res) => {
            if (!res.ok) throw new Error('Failed to load file');
            return res.text();
          })
          .then((txt) => {
            if (active) setTextContent(txt);
          })
          .catch(() => {
            if (active) {
              setPreviewError('Could not load text file for preview. Please download to view.');
            }
          });
      }
    }

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [file, kind]);

  if (!file) return null;

  const handleDownloadClick = async () => {
    if (downloading) return;
    setDownloading(true);
    setDownloadError(null);
    try {
      if (onDownload) {
        await onDownload();
      } else {
        await downloadDataUrl(file.dataUrl, file.fileName);
      }
    } catch (error) {
      setDownloadError(
        error instanceof Error ? error.message : 'Could not save this file to your device.',
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <OverlayPortal>
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${file.fileName}`}
      onClick={onClose}
      className="fixed inset-0 z-[80] bg-black/75 flex flex-col items-center justify-center p-3 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90dvh] rounded-[28px] border border-line bg-surface shadow-overlay flex flex-col overflow-hidden"
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-line/80 dark:border-line flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-[14px] bg-brand-soft text-brand-ink flex items-center justify-center shrink-0">
              <FileText className="w-[18px] h-[18px]" />
            </div>
            <div className="min-w-0">
              <h3 className="break-words text-sm font-bold text-ink">
                {file.fileName}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                {file.subtitle && (
                  <p className="text-[12px] text-ink-muted truncate">
                    {file.subtitle}
                  </p>
                )}
                {file.offline && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[12px] font-bold text-brand-ink">
                    <WifiOff className="h-3 w-3" aria-hidden="true" />
                    Available offline
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadClick}
              className="gx-press min-h-[44px] px-4 rounded-full bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{downloading ? 'Saving...' : 'Download'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="gx-press h-11 w-11 rounded-full bg-sunken text-ink-2 hover:text-ink flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {downloadError && (
          <p role="alert" className="border-b border-danger-line bg-danger-bg px-4 py-2 text-[12px] font-semibold text-danger">
            {downloadError}
          </p>
        )}

        <div className="flex-1 min-h-[280px] overflow-auto bg-sunken dark:bg-canvas p-3 sm:p-5 flex items-center justify-center">
          {previewError ? (
            <div className="text-center space-y-2 max-w-sm">
              <p className="text-[12px] text-ink-body dark:text-ink-soft">{previewError}</p>
            </div>
          ) : kind === 'image' ? (
            <img
              src={file.dataUrl}
              alt={file.fileName}
              onError={() => setPreviewError('Could not load this image. Please download to view.')}
              className="max-h-[72dvh] w-auto rounded-2xl object-contain shadow-overlay"
            />
          ) : kind === 'pdf' ? (
            pdfObjectUrl ? (
              <iframe
                src={pdfObjectUrl}
                title={file.fileName}
                className="w-full h-[70dvh] rounded-[20px] border border-line bg-surface"
              />
            ) : (
              <p className="text-[12px] text-ink-muted">Loading PDF preview...</p>
            )
          ) : kind === 'text' ? (
            <pre className="w-full h-full max-h-[70dvh] overflow-auto p-4 rounded-[20px] border border-line bg-surface text-[12px] font-mono text-ink dark:text-ink-soft whitespace-pre-wrap break-words leading-relaxed self-start">
              {textContent ?? 'Loading text preview...'}
            </pre>
          ) : (
            <div className="text-center space-y-2 max-w-sm">
              <FileText className="w-10 h-10 text-ink-muted mx-auto" />
              <p className="text-sm font-semibold text-ink">
                Inline preview unavailable for this file type
              </p>
              <p className="text-[12px] text-ink-muted">
                Tap Download above to open it on your device.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
    </OverlayPortal>
  );
};
