import React, {useEffect, useRef} from 'react';
import {topModal, useDialogFocus} from '../../lib/dialogFocus';
import {useAndroidBack} from '../../lib/backButton';
import {useBodyScrollLock} from '../../lib/scrollLock';
import { Radio, Timer, X } from 'lucide-react';
import {
  type ChatThread,
  RADAR_STATUS_LABELS,
  type RadarStatusType,
} from '../../types';

function toLocalDateTimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export interface LiveRadarModalProps {
  activeChat: ChatThread;
  displayTitle: string;
  radarStatusDraft: RadarStatusType;
  onStatusChange: (status: RadarStatusType) => void;
  radarCourseDraft: string;
  onCourseChange: (course: string) => void;
  radarVenueDraft: string;
  onVenueChange: (venue: string) => void;
  radarNoteDraft: string;
  onNoteChange: (note: string) => void;
  radarExamTitleDraft: string;
  onExamTitleChange: (title: string) => void;
  radarExamAtDraft: string;
  onExamAtChange: (at: string) => void;
  radarFormError: string | null;
  radarSaving: boolean;
  onSave: (e: React.FormEvent) => void;
  onClear: () => void;
  onClose: () => void;
}

export const LiveRadarModal: React.FC<LiveRadarModalProps> = ({
  activeChat,
  displayTitle,
  radarStatusDraft,
  onStatusChange,
  radarCourseDraft,
  onCourseChange,
  radarVenueDraft,
  onVenueChange,
  radarNoteDraft,
  onNoteChange,
  radarExamTitleDraft,
  onExamTitleChange,
  radarExamAtDraft,
  onExamAtChange,
  radarFormError,
  radarSaving,
  onSave,
  onClear,
  onClose,
}) => {
  const dialog = useRef<HTMLDivElement>(null);
  useDialogFocus(true, dialog);
  useBodyScrollLock(true);
  useAndroidBack(true, () => { if (!radarSaving) onClose(); });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && topModal() === dialog.current) {
        event.preventDefault(); event.stopImmediatePropagation(); if (!radarSaving) onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [radarSaving, onClose]);
  return (
    <div
      ref={dialog}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Broadcast live class radar and exam countdown"
      onClick={() => !radarSaving && onClose()}
      className="scrim flex items-end justify-center p-0 sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="gx-sheet-enter max-h-[92dvh] w-full space-y-4 overflow-y-auto rounded-t-[40px] border border-line bg-surface p-5 shadow-overlay sm:max-w-lg sm:rounded-[32px] sm:p-6"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-subtle text-brand dark:bg-brand-subtle/70">
              <Radio className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-ink">
                Live Class Radar &amp; Exam Countdown
              </h3>
              <p className="truncate text-xs text-ink-muted">
                Broadcast instant status to {displayTitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={radarSaving}
            onClick={onClose}
            aria-label="Close live radar modal"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-sunken"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {radarFormError && (
          <div role="alert" className="rounded-xl border border-danger-line bg-danger-bg px-3 py-2 text-xs text-danger dark:border-danger/70 dark:bg-danger-bg/60">
            {radarFormError}
          </div>
        )}

        <form onSubmit={onSave} className="space-y-3.5">
          <fieldset disabled={radarSaving} className="min-w-0 space-y-4 border-0 p-0"><legend className="sr-only">Live radar details</legend>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-ink-soft">
              Quick Status Preset
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(Object.keys(RADAR_STATUS_LABELS) as RadarStatusType[]).map((key) => {
                const selected = radarStatusDraft === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onStatusChange(key)}
                    className={`min-h-[48px] rounded-[18px] border px-3.5 text-left text-[14px] font-semibold transition-colors ${
                      selected
                        ? 'chip-selected border-transparent'
                        : 'border-line bg-surface text-ink-2 hover:text-ink'
                    }`}
                  >
                    {RADAR_STATUS_LABELS[key]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="radarCourseInput"
                className="mb-1 block text-xs font-semibold text-ink-soft"
              >
                Course Code (optional)
              </label>
              <input
                id="radarCourseInput"
                type="text"
                maxLength={24}
                value={radarCourseDraft}
                onChange={(e) => onCourseChange(e.target.value)}
                placeholder="e.g., CSC 301"
                className="glass-field min-h-[44px] w-full rounded-xl border border-line px-3 text-sm text-ink focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="radarVenueInput"
                className="mb-1 block text-xs font-semibold text-ink-soft"
              >
                Venue / Hall
              </label>
              <input
                id="radarVenueInput"
                type="text"
                maxLength={100}
                value={radarVenueDraft}
                onChange={(e) => onVenueChange(e.target.value)}
                placeholder="e.g., Science Complex Twin Hall"
                className="glass-field min-h-[44px] w-full rounded-xl border border-line px-3 text-sm text-ink focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              'Science Complex Twin Hall',
              'SLT Hall',
              'ETF Lecture Theatre',
              'New Lecture Theatre',
              'Main Library',
            ].map((presetVenue) => (
              <button
                key={presetVenue}
                type="button"
                onClick={() => onVenueChange(presetVenue)}
                className={`min-h-[44px] rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
                  radarVenueDraft === presetVenue
                    ? 'chip-selected border-transparent'
                    : 'border-line bg-surface text-ink-2'
                }`}
              >
                {presetVenue}
              </button>
            ))}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="radarNoteInput" className="text-xs font-semibold text-ink-soft">
                Short Update Note (optional)
              </label>
              <span className="font-mono text-[12px] tabular-nums text-ink-muted">
                {radarNoteDraft.length} / 200
              </span>
            </div>
            <input
              id="radarNoteInput"
              type="text"
              maxLength={200}
              value={radarNoteDraft}
              onChange={(e) => onNoteChange(e.target.value)}
              placeholder="e.g., Dr. Bello just arrived — attendance sheet moving now"
              className="glass-field min-h-[44px] w-full rounded-xl border border-line px-3 text-sm text-ink focus:border-brand focus:outline-none"
            />
          </div>

          <div className="space-y-2.5 rounded-2xl border border-line/70 bg-sunken p-3.5 dark:border-line">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-ink dark:text-ink-soft">
                <Timer className="h-4 w-4 text-info" />
                <span>Exam / Test Countdown Timer (optional)</span>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date(Date.now() + 2 * 3_600_000);
                    onExamAtChange(toLocalDateTimeInputValue(d));
                  }}
                  className="min-h-[44px] rounded-full border border-line bg-surface px-3.5 text-[13px] font-semibold text-ink hover:border-focus"
                >
                  +2 Hours
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date();
                    d.setDate(d.getDate() + 1);
                    d.setHours(9, 0, 0, 0);
                    onExamAtChange(toLocalDateTimeInputValue(d));
                  }}
                  className="min-h-[44px] rounded-full border border-line bg-surface px-3.5 text-[13px] font-semibold text-ink hover:border-focus"
                >
                  Tomorrow 9 AM
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date();
                    d.setDate(d.getDate() + 7);
                    d.setHours(9, 0, 0, 0);
                    onExamAtChange(toLocalDateTimeInputValue(d));
                  }}
                  className="min-h-[44px] rounded-full border border-line bg-surface px-3.5 text-[13px] font-semibold text-ink hover:border-focus"
                >
                  +7 Days
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                maxLength={120}
                value={radarExamTitleDraft}
                onChange={(e) => onExamTitleChange(e.target.value)}
                placeholder="e.g., CHM 201 Midterm Exam"
                aria-label="Exam or test title"
                className="min-h-[44px] w-full rounded-[16px] border border-line bg-surface px-3.5 text-[14px] text-ink focus:border-focus focus:outline-none"
              />
              <input
                type="datetime-local"
                value={radarExamAtDraft}
                onChange={(e) => onExamAtChange(e.target.value)}
                aria-label="Exam date and time"
                className="min-h-[44px] w-full rounded-[16px] border border-line bg-surface px-3.5 text-[14px] text-ink focus:border-focus focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {activeChat.radarStatus && (
              <button
                type="button"
                disabled={radarSaving}
                onClick={onClear}
                className="min-h-[44px] rounded-full border border-coral/30 bg-coral-soft px-4 text-[14px] font-semibold text-coral-ink"
              >
                Clear Radar
              </button>
            )}
            <button
              type="button"
              disabled={radarSaving}
              onClick={onClose}
              className="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-line text-sm font-semibold text-ink-soft hover:bg-sunken"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={radarSaving}
              className="min-h-[44px] flex-1 cursor-pointer rounded-xl bg-brand text-sm font-semibold text-on-brand hover:bg-brand-strong disabled:opacity-60"
            >
              {radarSaving ? 'Broadcasting...' : 'Broadcast Radar'}
            </button>
          </div>

          </fieldset>
        </form>
      </div>
    </div>
  );
};
