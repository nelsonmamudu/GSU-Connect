import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { fetchCrashReports, type CrashReport } from '../services/diagnostics';
import { SectionTitle } from './ui/SectionTitle';
import { requestErrorText } from '../lib/requestError';

const KIND_STYLE: Record<string, string> = {
  render: 'bg-danger-bg text-danger',
  error: 'bg-warn-bg text-warn',
  rejection: 'bg-info-bg text-info',
};

function timeLabel(iso: string): string {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return '';
  const minutes = Math.floor((Date.now() - then) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(then).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/**
 * Crash reports, newest first, for the founder.
 *
 * Every row is what the app sent when something broke: what happened, where, on
 * which build. Nothing identifies the student — the reporter never sends an
 * account id — so this reads as a list of bugs rather than a list of people.
 */
export const CrashLogPanel: React.FC = () => {
  const [reports, setReports] = useState<CrashReport[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      setReports(await fetchCrashReports(50));
    } catch (err) {
      setError(requestErrorText(err, 'Could not load crash reports.'));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <SectionTitle>Crash reports</SectionTitle>
          <p className="mt-0.5 text-[12px] leading-snug text-ink-muted">
            What broke, where, and on which build. Reports hold no account identifiers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={busy}
          className="gx-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-[13px] font-semibold text-ink-2 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'gx-spin' : ''}`} />
          {busy ? 'Loading' : 'Refresh'}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-danger-line bg-danger-bg px-3 py-2.5 text-[13px] text-danger"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {reports === null && !error && (
        <div className="space-y-2" aria-hidden="true">
          {[0, 1, 2].map((n) => (
            <div key={n} className="h-16 gx-shimmer rounded-[20px] bg-sunken" />
          ))}
        </div>
      )}

      {reports !== null && reports.length === 0 && (
        <div className="rounded-[28px] border border-line bg-surface px-5 py-8 text-center">
          <p className="text-[14px] font-semibold text-ink">Nothing has crashed</p>
          <p className="mt-1 text-[12px] text-ink-muted">
            When the app hits an error it will appear here within a few seconds of the next refresh.
          </p>
        </div>
      )}

      {reports !== null && reports.length > 0 && (
        <ul className="space-y-2">
          {reports.map((report) => {
            const open = openId === report.id;
            return (
              <li key={report.id} className="overflow-hidden rounded-[28px] border border-line bg-surface">
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : report.id)}
                  aria-expanded={open}
                  className="flex w-full items-start gap-2.5 px-4 py-3 text-left"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[12px] font-bold uppercase tracking-wide ${
                          KIND_STYLE[report.kind || ''] || 'bg-sunken text-ink-muted'
                        }`}
                      >
                        {report.kind || 'error'}
                      </span>
                      <span className="text-[12px] text-ink-muted">{timeLabel(report.createdAt)}</span>
                      {report.route && (
                        <span className="truncate text-[12px] font-mono text-ink-muted">
                          {report.route}
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block break-words text-[13px] font-semibold text-ink">
                      {report.message}
                    </span>
                    <span className="mt-0.5 block text-[12px] text-ink-muted">
                      build {report.release || 'unknown'}
                    </span>
                  </span>
                  {open ? (
                    <ChevronUp className="mt-1 h-4 w-4 shrink-0 text-ink-muted" />
                  ) : (
                    <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-ink-muted" />
                  )}
                </button>
                {open && (
                  <div className="space-y-2 border-t border-line bg-sunken px-4 py-3">
                    <p className="gx-label">Stack</p>
                    <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-surface p-2.5 text-[12px] leading-relaxed text-ink-soft">
                      {report.stack || 'No stack was recorded for this report.'}
                    </pre>
                    {report.userAgent && (
                      <>
                        <p className="gx-label">Device</p>
                        <p className="break-words text-[12px] text-ink-muted">{report.userAgent}</p>
                      </>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
