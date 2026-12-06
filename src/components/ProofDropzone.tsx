import React, { useEffect, useRef, useState } from 'react';
import { Camera, IdCard, Upload, X } from 'lucide-react';
import { formatFileSize } from '../types';
import { Button } from './ui/Button';

interface ProofDropzoneProps {
  /** Currently selected file. The parent owns validation and upload. */
  file: File | null;
  onFile: (file: File | null) => void;
  /** Accepted MIME types, e.g. ['image/*', 'application/pdf']. */
  accept: string[];
  error?: string;
  disabled?: boolean;
  title: string;
  /** Shows "(Required)" when true, "(Optional now — you can upload later)" when false. */
  required?: boolean;
  /** Extra helper line under the picker (e.g. OCR status). */
  note?: string;
  chooseLabel?: string;
  onCancel?: () => void;
  /** `hero` turns the picker into the one big card on the signup proof step. */
  variant?: 'default' | 'hero';
}

/**
 * Shared proof picker: click, drag & drop, or paste. Shows a thumbnail for
 * images and a chip for PDFs. Used by the signup step and the pending screen.
 */
export function ProofDropzone({
  file,
  onFile,
  accept,
  error,
  disabled,
  title,
  required,
  note,
  chooseLabel = 'Choose file',
  onCancel,
  variant = 'default',
}: ProofDropzoneProps) {
  const [dragOver, setDragOver] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (file && file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setPreviewUrl(null);
    return;
  }, [file]);

  const pick = () => {
    if (!disabled) inputRef.current?.click();
  };

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    e.target.value = '';
    if (selected) onFile(selected);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (disabled) return;
    const selected = e.dataTransfer.files?.[0];
    if (selected) onFile(selected);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    if (disabled) return;
    const selected = e.clipboardData?.files?.[0];
    if (selected) {
      e.preventDefault();
      onFile(selected);
    }
  };

  const remove = (e: React.MouseEvent) => {
    e.stopPropagation();
    onFile(null);
  };

  const acceptHint = accept.includes('application/pdf')
    ? 'JPEG, PNG, WebP or PDF, up to 3 MB'
    : 'JPEG, PNG or WebP, up to 3 MB';
  const [coarsePointer] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches,
  );

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onPaste={handlePaste}
      className="space-y-3 text-left"
    >
      {variant !== 'hero' && (
        <div className="flex items-start gap-2">
          <IdCard className="w-4 h-4 text-brand shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-ink leading-snug">{title}</p>
            {required !== undefined && (
              <p className="text-[12px] text-ink-muted mt-0.5">
                {required ? 'Required' : 'Optional now — you can add it later'}
              </p>
            )}
          </div>
        </div>
      )}

      <input
        ref={(node) => {
          inputRef.current = node;
          if (node) {
            // The `cancel` event isn't exposed by React's typing; attach it natively.
            (node as HTMLInputElement & { oncancel?: (() => void) | null }).oncancel = onCancel ?? null;
          }
        }}
        type="file"
        accept={accept.join(',')}
        onChange={handleInput}
        className="hidden"
      />
      {/* Same handler, camera first: the phone opens its camera app, desktop
          browsers never see this input because the button is hidden there. */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleInput}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
      />

      {file ? (
        <div className="flex items-start gap-3">
          {file.type.startsWith('image/') && previewUrl ? (
            <img
              src={previewUrl}
              alt="Preview of selected proof"
              className="h-24 w-24 rounded-xl border border-line object-cover shrink-0"
            />
          ) : (
            <div className={`h-24 w-24 rounded-xl border border-line/80 flex flex-col items-center justify-center gap-1 shrink-0 ${
              variant === 'hero' ? 'bg-surface' : 'glass-card'
            }`}>
              <IdCard className="w-6 h-6 text-ink-muted" />
              <span className="text-xs font-semibold text-ink-muted">PDF</span>
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="text-[13px] font-semibold text-ink break-all leading-snug">
              {file.name} ({formatFileSize(file.size)})
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={remove}
              className="text-danger hover:bg-danger-bg hover:bg-danger-bg/40 hover:text-danger hover:text-danger px-2"
            >
              <X className="w-3.5 h-3.5" />
              <span>Remove</span>
            </Button>
          </div>
        </div>
      ) : variant === 'hero' ? (
        /* One card, one target: the whole panel is the file input, so a thumb
           does not have to find a small button inside it. */
        <div className={`rounded-2xl border border-dashed transition-colors ${
            dragOver
              ? 'border-brand bg-brand-subtle/70'
              : 'border-line-strong/80 bg-surface'
          }`}>
          <button
            type="button"
            id="proof-upload"
            onClick={pick}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'proof-error' : undefined}
            className="flex min-h-[196px] w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl px-4 py-8 text-center transition-colors hover:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-subtle/80 text-brand ring-1 ring-brand/20">
              <Upload className="h-5 w-5" />
            </span>
            <span className="space-y-1">
              <span className="block text-[15px] font-semibold text-ink">{chooseLabel || 'Choose photo or PDF'}</span>
              <span className="block text-[12px] text-ink-muted">{acceptHint}</span>
            </span>
            <span className="text-[12px] leading-relaxed text-ink-muted">
              {coarsePointer
                ? 'Tap to choose from your phone. Redact unrelated details.'
                : 'Tap to browse, or drop a file here. Redact unrelated details.'}
            </span>
          </button>
        </div>
      ) : (
        <div className={`flex flex-col items-center gap-2 rounded-xl border border-dashed px-3 py-5 text-center transition-colors ${
            dragOver
              ? 'border-brand bg-brand-subtle'
              : 'border-line-strong bg-sunken/60'
          }`}>
          <Upload className="w-5 h-5 text-ink-muted" />
          <p className="text-[13px] text-ink-muted leading-relaxed">
            Drag &amp; drop, paste, or pick a file
          </p>
          <Button
            type="button"
            id="proof-upload"
            variant="outline"
            size="sm"
            onClick={pick}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'proof-error' : undefined}
            className="hover:border-brand"
          >
            {chooseLabel}
          </Button>
          <p className="text-[12px] text-ink-muted leading-relaxed">
            {acceptHint}. Redact unrelated details.
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          if (!disabled) cameraRef.current?.click();
        }}
        disabled={disabled}
        className="camera-only min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 text-[13px] font-semibold text-ink hover:bg-sunken disabled:opacity-60 cursor-pointer"
      >
        <Camera className="w-4 h-4 text-brand" />
        Take photo
      </button>

      {note && (
        // OCR progress is spoken, not just seen: a polite region announces each
        // stage without interrupting the person mid-sentence.
        <p role="status" aria-live="polite" className="text-[13px] text-ink-muted leading-relaxed">
          {note}
        </p>
      )}
      {error && (
        <p id="proof-error" className="text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
