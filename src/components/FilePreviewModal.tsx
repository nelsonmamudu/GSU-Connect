import React, { useEffect, useState } from 'react';
import { Download, FileText, WifiOff, X } from 'lucide-react';
import { formatFileSize } from '../types';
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

  const kind = file ? getFilePreviewKind(file.mimeType, file.fileName, file.dataUrl) : null;

  // Data URLs carry their byte length in base64: 4 chars ≈ 3 bytes minus padding.
  const sizeLabel = (() => {
    if (!file) return null;
    const comma = file.dataUrl.indexOf(',');
    if (!file.dataUrl.startsWith('data:') || comma < 0) return null;
    const body = file.dataUrl.slice(comma + 1);
    if (!/;base64/i.test(file.dataUrl.slice(0, comma))) return formatFileSize(body.length);
    const padding = body.endsWith('==') ? 2 : body.endsWith('=') ? 1 : 0;
    return formatFileSize(Math.max(0, Math.floor((body.length * 3) / 4) - padding));
  })();

  const typeLabel = (() => {
    if (!file) return null;
    const fromName = file.fileName.includes('.') ? file.fileName.split('.').pop() : '';
    if (fromName) return fromName.toUpperCase();
    return file.mimeType?.split('/').pop()?.toUpperCase() || null;
  })();

  useEffect(() => {
    if (!file) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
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
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${file.fileName}`}
      onClick={onClose}
      className="fixed inset-0 z-[80] flex flex-col items-center justify-end bg-black/75 sm:justify-center sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-4xl flex-col overflow-hidden rounded-t-[28px] border border-line bg-surface pb-[env(safe-area-inset-bottom)] shadow-overlay max-h-[92dvh] sm:max-h-[90dvh] sm:rounded-[28px] sm:pb-0"
      >
        <div aria-hidden="true" className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-ink-3/40 sm:hidden" />
        <div className="px-4 sm:px-5 py-3.5 border-b border-line/80 dark:border-line flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-[14px] bg-brand-soft text-brand-ink flex items-center justify-center shrink-0">
              <FileText className="w-[18px] h-[18px]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-ink truncate">
                {file.fileName}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] text-ink-muted">
                  {[typeLabel, sizeLabel, file.subtitle].filter(Boolean).map((part, index) => (
                    <span key={`${part}-${index}`} className="inline-flex items-center gap-1.5">
                      {index > 0 && <span aria-hidden="true">·</span>}
                      <span className="truncate">{part}</span>
                    </span>
                  ))}
                </p>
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
            <div className="max-w-sm space-y-3 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-[18px] bg-surface text-ink-muted ring-[0.5px] ring-line">
                <FileText className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="text-[14px] font-bold text-ink">No inline preview</p>
              <p className="text-[13px] leading-snug text-ink-muted">{previewError}</p>
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownloadClick}
                className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand px-5 text-[13px] font-bold text-on-brand disabled:opacity-60"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {downloading ? 'Saving…' : 'Download to view'}
              </button>
            </div>
          ) : kind === 'image' ? (
            <img
              src={file.dataUrl}
              alt={file.fileName}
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
            <div className="max-w-sm space-y-3 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-[18px] bg-surface text-ink-muted ring-[0.5px] ring-line">
                <FileText className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="text-[14px] font-bold text-ink">
                {typeLabel ? `${typeLabel} files open on your device` : 'This file opens on your device'}
              </p>
              <p className="text-[13px] leading-snug text-ink-muted">
                This type has no inline preview. Save it and open it in an app that reads it.
              </p>
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownloadClick}
                className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand px-5 text-[13px] font-bold text-on-brand disabled:opacity-60"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {downloading ? 'Saving…' : 'Download'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
    </OverlayPortal>
  );
};
