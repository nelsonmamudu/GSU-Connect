import React, { useEffect, useState } from 'react';
import { MapPin, Pencil, Timer, X } from 'lucide-react';
import { ChatThread, formatShortTime, RADAR_STATUS_LABELS, ROLE_LABELS } from '../types';

interface LiveRadarBannerProps {
  chat: ChatThread;
  canBroadcastRadar: boolean;
  radarSaving: boolean;
  onEdit: () => void;
  onClear: () => Promise<void> | void;
}

function formatCountdownText(
  isoLocal: string,
  nowTime: number
): { label: string; expired: boolean } | null {
  if (!isoLocal) return null;
  const targetMs = new Date(isoLocal).getTime();
  if (!Number.isFinite(targetMs)) return null;
  const diff = targetMs - nowTime;
  if (diff <= 0) return { label: 'Exam / session time reached', expired: true };
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (days > 0) return { label: `${days}d ${hours}h ${mins}m ${secs}s`, expired: false };
  if (hours > 0) return { label: `${hours}h ${mins}m ${secs}s`, expired: false };
  return { label: `${mins}m ${secs}s`, expired: false };
}

export const LiveRadarBanner: React.FC<LiveRadarBannerProps> = React.memo(
  ({ chat, canBroadcastRadar, radarSaving, onEdit, onClear }) => {
    const [nowMs, setNowMs] = useState(() => Date.now());
    const [confirmingClear, setConfirmingClear] = useState(false);

    useEffect(() => {
      setConfirmingClear(false);
    }, [chat.id, chat.radarStatus]);

    useEffect(() => {
      if (!chat.radarExamAt) return;
      setNowMs(Date.now());
      const timer = window.setInterval(() => {
        setNowMs(Date.now());
      }, 1000);
      return () => window.clearInterval(timer);
    }, [chat.radarExamAt]);

    if (chat.type === 'dm' || !chat.radarStatus) return null;

    const status = chat.radarStatus;
    const countdown = chat.radarExamAt ? formatCountdownText(chat.radarExamAt, nowMs) : null;

    // Blueprint §08: compact radar chip / card under the thread header, ink-on-tint.
    const toneClass =
      status === 'class_cancelled'
        ? 'border-coral/25 bg-coral-soft text-coral-ink'
        : status === 'venue_changed'
          ? 'border-gold/30 bg-gold-soft text-gold-ink'
          : status === 'exam_countdown'
            ? 'border-sky/25 bg-sky-soft text-sky-ink'
            : 'border-brand/25 bg-brand-soft text-brand-ink';

    const badgeClass =
      status === 'class_cancelled'
        ? 'bg-coral-fill text-white'
        : status === 'venue_changed'
          ? 'bg-gold text-on-gold'
          : status === 'exam_countdown'
            ? 'bg-sky-fill text-white'
            : 'bg-brand text-on-brand';

    return (
      <div className="shrink-0 px-3 pt-2 sm:px-5">
        <div
          role="status"
          className={`rounded-[20px] border px-3.5 py-3 ${toneClass}`}
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold leading-none ${badgeClass}`}
                >
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" aria-hidden="true" />
                  <span>{RADAR_STATUS_LABELS[status]}</span>
                </span>
                {chat.radarCourseCode && (
                  <span className="rounded-full border border-current/15 bg-surface/70 px-2 py-0.5 font-mono text-[12px] font-bold">
                    {chat.radarCourseCode}
                  </span>
                )}
                {chat.radarVenue && (
                  <span className="inline-flex min-w-0 items-center gap-1 text-[13px] font-semibold text-ink">
                    <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{chat.radarVenue}</span>
                  </span>
                )}
              </div>

              {chat.radarNote && (
                <p className="text-[13px] leading-snug text-ink-2">{chat.radarNote}</p>
              )}

              {(chat.radarExamTitle || countdown) && (
                <div className="flex flex-wrap items-center gap-2 text-[13px]">
                  <span className="inline-flex items-center gap-1 font-semibold text-ink">
                    <Timer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{chat.radarExamTitle || 'Upcoming Exam'}</span>
                  </span>
                  {countdown && (
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[12px] font-bold tabular-nums ${
                        countdown.expired
                          ? 'bg-coral-fill text-white'
                          : 'bg-ink text-bg'
                      }`}
                    >
                      {countdown.label}
                    </span>
                  )}
                </div>
              )}

              <p className="text-[12px] text-ink-2">
                By{' '}
                <span className="font-semibold text-ink">
                  {chat.radarUpdatedByName || 'Moderator'}
                </span>
                {chat.radarUpdatedByRole ? ` (${ROLE_LABELS[chat.radarUpdatedByRole]})` : ''}
                {chat.radarUpdatedAt ? ` · ${formatShortTime(chat.radarUpdatedAt)}` : ''}
              </p>
            </div>

            {canBroadcastRadar && (
              <div className="-mr-1.5 -mt-1 flex shrink-0 items-center gap-1">
                {confirmingClear ? (
                  <>
                    <button
                      type="button"
                      disabled={radarSaving}
                      onClick={async () => {
                        await onClear();
                        setConfirmingClear(false);
                      }}
                      className="min-h-[44px] rounded-full bg-coral-fill px-3.5 text-[13px] font-bold text-white disabled:opacity-60"
                    >
                      {radarSaving ? 'Clearing…' : 'Clear'}
                    </button>
                    <button
                      type="button"
                      disabled={radarSaving}
                      onClick={() => setConfirmingClear(false)}
                      className="min-h-[44px] rounded-full border border-line bg-surface px-3.5 text-[13px] font-semibold text-ink"
                    >
                      Keep
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={onEdit}
                      aria-label="Update live class radar"
                      className="grid h-11 w-11 place-items-center rounded-full bg-surface/80 text-ink ring-1 ring-line"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={radarSaving}
                      onClick={() => setConfirmingClear(true)}
                      aria-label="Clear active radar"
                      className="grid h-11 w-11 place-items-center rounded-full text-ink-2 hover:bg-surface/80"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
);
