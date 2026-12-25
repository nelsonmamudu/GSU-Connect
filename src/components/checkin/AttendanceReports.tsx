import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, BellRing, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { GlassSheet } from '../ui/Glass';
import { OverlayPortal } from '../ui/OverlayPortal';
import { ListGroup, ListRow } from '../ui/ListGroup';
import { StateBlock } from '../ui/StateBlock';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { UserAvatar } from '../UserAvatar';
import { focusRing } from '../ui/styles';
import { haptic } from '../../lib/haptics';
import { requestErrorText } from '../../lib/requestError';
import { saveFileToDevice } from '../../lib/saveFile';
import { formatClassDate } from '../../lib/attendance';
import { classListCsv, csvFileName, reportCsv } from '../../lib/attendanceCsv';
import {
  fetchClassCheckinBoard,
  fetchCourseAttendanceReport,
  fetchMyCheckinReports,
  isCheckinBackendUnavailableError,
  notifyCheckinAbsentees,
  type CheckinReportRow,
  type CourseAttendanceReport,
} from '../../services/classCheckinService';

/**
 * 386 and 395 — what the lecturer keeps after the class.
 *
 * Both screens read only what the session already recorded, and the one write is
 * the warning: a message to the students who were not there, sent only when the
 * lecturer taps it and confirms.
 */

const WATCH_PERCENTAGE = 75;

function csvBlob(body: string): Blob {
  return new Blob([body], { type: 'text/csv;charset=utf-8' });
}

/** 386: the lecturer's past sessions. */
export function AttendanceReportsSheet({
  open,
  onClose,
  onOpenReport,
}: {
  open: boolean;
  onClose: () => void;
  onOpenReport: (row: CheckinReportRow) => void;
}) {
  const [rows, setRows] = useState<CheckinReportRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [warningFor, setWarningFor] = useState<CheckinReportRow | null>(null);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    try {
      const next = await fetchMyCheckinReports();
      setRows(next);
      setError(null);
    } catch (err) {
      setRows(isCheckinBackendUnavailableError(err) ? [] : null);
      if (!isCheckinBackendUnavailableError(err)) {
        setError(requestErrorText(err, 'Could not load your reports.'));
      }
    }
  }, []);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  const download = async (row: CheckinReportRow) => {
    setBusy(row.session_id);
    try {
      const board = await fetchClassCheckinBoard(row.session_id);
      const all = [
        ...board.present,
        ...board.flagged,
        ...board.absent.map((student) => ({
          full_name: student.full_name,
          id_number: student.id_number,
          level: student.level,
          status: 'absent',
          checked_in_at: null,
          flag: null,
          distance_m: null,
        })),
      ];
      await saveFileToDevice({
        fileName: csvFileName('class-list', row.course_code, row.session_date),
        blob: csvBlob(classListCsv(all)),
      });
      setNotice('Class list saved.');
    } catch (err) {
      setError(requestErrorText(err, 'The class list could not be prepared.'));
    } finally {
      setBusy(null);
    }
  };

  const sendWarning = async () => {
    if (!warningFor) return;
    const target = warningFor;
    setBusy(target.session_id);
    try {
      const result = await notifyCheckinAbsentees(target.session_id, message.trim());
      haptic('success');
      setWarningFor(null);
      setMessage('');
      setNotice(
        result.sent === 0
          ? 'Everyone was in that class — nothing to send.'
          : `Warning sent to ${result.sent} ${result.sent === 1 ? 'student' : 'students'}.`,
      );
    } catch (err) {
      setError(requestErrorText(err, 'The warning could not be sent.'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <GlassSheet
      open={open}
      onClose={onClose}
      title="Attendance reports"
      size="tall"
      bare
      footer={
        rows && rows.length > 0 ? (
          <Button
            variant="gray"
            full
            loading={busy === rows[0].session_id}
            onClick={() => void download(rows[0])}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download class list
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to start attendance"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-brand"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <h2 className="min-w-0 flex-1 truncate text-center text-[17px] font-semibold leading-tight text-ink">
            Attendance reports
          </h2>
          <span aria-hidden="true" className="h-11 w-11 shrink-0" />
        </div>

        {error && (
          <p role="alert" className="rounded-[14px] bg-danger-bg px-3.5 py-2.5 text-[13px] font-medium text-danger">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="rounded-[14px] bg-brand-soft px-3.5 py-2.5 text-[13px] font-medium text-brand">
            {notice}
          </p>
        )}

        {rows === null && !error && <StateBlock icon={Download} title="Loading your reports…" />}

        {rows && rows.length === 0 && (
          <StateBlock
            icon={Download}
            title="No past sessions yet"
            body="A class appears here once its check-in window has opened and closed."
          />
        )}

        {rows && rows.length > 0 && (
          <>
            <h3 className="px-1 text-[13px] font-semibold text-ink-2">Past sessions</h3>
            <ListGroup plain>
              {rows.map((row) => (
                <ListRow
                  key={row.session_id}
                  title={formatClassDate(row.session_date)}
                  // Non-breaking spaces keep each count next to its word, so at 320
                  // the line breaks before "18 absent" instead of orphaning it.
                  subtitle={`${row.course_code} · ${row.present}\u00a0present, ${row.late}\u00a0late, ${row.absent}\u00a0absent`}
                  wrap
                  chevron
                  onClick={() => {
                    haptic('light');
                    onOpenReport(row);
                  }}
                />
              ))}
            </ListGroup>

            <div className="rounded-[18px] bg-fill p-4">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-3">This session</h3>
              {(() => {
                const latest = rows[0];
                return (
                  <div className="mt-1.5 space-y-2.5">
                    <p className="text-[15px] font-medium text-ink">
                      {latest.course_code} · {formatClassDate(latest.session_date)}
                    </p>
                    <button
                      type="button"
                      disabled={latest.absent === 0}
                      onClick={() => {
                        haptic('light');
                        setMessage(`You missed ${latest.course_code}. Come and see me after the next class.`);
                        setWarningFor(latest);
                      }}
                      className={`hit-44 inline-flex items-center gap-1.5 rounded-full bg-tint-bg px-3.5 py-1.5 text-[13px] font-semibold text-brand disabled:opacity-50 ${focusRing}`}
                    >
                      <BellRing className="h-[15px] w-[15px]" aria-hidden="true" />
                      Send a warning
                    </button>
                    <p className="text-[12px] text-ink-2">
                      {latest.absent === 0
                        ? 'Everyone was in this class, so there is nobody to warn.'
                        : `${latest.absent} ${latest.absent === 1 ? 'student was' : 'students were'} absent.`}
                    </p>
                  </div>
                );
              })()}
            </div>
          </>
        )}
      </div>

      {warningFor && (
        <OverlayPortal>
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setWarningFor(null);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="checkin-warning-title"
            className="glass-strong w-full max-w-[360px] rounded-[26px] p-5 text-ink"
          >
            <h3 id="checkin-warning-title" className="text-[19px] font-semibold">
              Send this warning?
            </h3>
            <p className="mt-1 text-[13px] text-ink-2">
              To the {warningFor.absent} {warningFor.absent === 1 ? 'student' : 'students'} with no record on{' '}
              {warningFor.course_code} · {formatClassDate(warningFor.session_date)}.
            </p>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value.slice(0, 280))}
              rows={3}
              aria-label="Warning message"
              className="mt-3 w-full rounded-[14px] bg-fill px-3.5 py-2.5 text-[15px] text-ink focus:outline-none focus:ring-2 focus:ring-focus"
            />
            <p className="mt-1 text-right text-[12px] text-ink-3">{message.length}/280</p>
            <div className="mt-3 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
              <Button variant="gray" onClick={() => setWarningFor(null)}>
                Keep it
              </Button>
              <Button
                loading={busy === warningFor.session_id}
                disabled={message.trim().length < 3}
                onClick={() => void sendWarning()}
              >
                Send now
              </Button>
            </div>
          </div>
        </div>
        </OverlayPortal>
      )}
    </GlassSheet>
  );
}

/** 395: one course, its sessions, and who needs help. */
export function CourseReportSheet({
  open,
  onClose,
  sessionId,
}: {
  open: boolean;
  onClose: () => void;
  sessionId: string | null;
}) {
  const [report, setReport] = useState<CourseAttendanceReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!sessionId) return;
    try {
      const next = await fetchCourseAttendanceReport(sessionId);
      setReport(next);
      setError(null);
    } catch (err) {
      setReport(null);
      setError(requestErrorText(err, 'Could not load this report.'));
    }
  }, [sessionId]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  const exportCsv = async () => {
    if (!report || busy) return;
    setBusy(true);
    try {
      await saveFileToDevice({
        fileName: csvFileName('attendance', report.course_code),
        blob: csvBlob(reportCsv(report)),
      });
    } catch (err) {
      setError(requestErrorText(err, 'The report could not be prepared.'));
    } finally {
      setBusy(false);
    }
  };

  const peak = report ? Math.max(1, ...report.sessions.map((row) => row.percentage)) : 1;

  return (
    <GlassSheet open={open} onClose={onClose} title="Attendance report" size="tall" bare>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to attendance reports"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-brand"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <h2 className="min-w-0 flex-1 truncate text-center text-[17px] font-semibold leading-tight text-ink">
            Attendance report
          </h2>
          <button
            type="button"
            aria-label="Export this report as a CSV"
            aria-busy={busy || undefined}
            disabled={busy || !report}
            onClick={() => void exportCsv()}
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-full bg-fill text-ink disabled:opacity-50 ${focusRing}`}
          >
            <Download className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>

        {error && (
          <p role="alert" className="rounded-[14px] bg-danger-bg px-3.5 py-2.5 text-[13px] font-medium text-danger">
            {error}
          </p>
        )}

        {!report && !error && <StateBlock icon={Download} title="Building the report…" />}

        {report && (
          <>
            <div className="rounded-[24px] bg-fill p-4">
              <p className="text-[13px] font-semibold text-ink-2">
                {report.course_code} · {report.session_count} {report.session_count === 1 ? 'session' : 'sessions'}
              </p>
              <p className="mt-1 flex items-end gap-1 text-[42px] font-bold leading-none text-ink tabular-nums">
                {report.average_percentage}
                <span className="pb-1 text-[20px] font-semibold text-ink-2">% avg</span>
              </p>

              {/* Bars run oldest to newest and shade light to dark, so the newest
                  class reads without a caption. Heights stay the real percentages. */}
              <div className="mt-4 flex h-[90px] items-end gap-2" role="img" aria-label={`Attendance for the last ${report.sessions.length} sessions, oldest first`}>
                {report.sessions.map((row, index) => (
                  <div key={row.session_id} className="flex h-full flex-1 items-end">
                    <div
                      className="w-full rounded-t-[8px] bg-brand-fill"
                      style={{
                        height: `${Math.max(6, (row.percentage / peak) * 100)}%`,
                        opacity:
                          report.sessions.length === 1
                            ? 1
                            : 0.4 + (index / (report.sessions.length - 1)) * 0.6,
                      }}
                      title={`${formatClassDate(row.session_date)} · ${row.percentage}%`}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2 px-1 text-[13px] font-semibold text-ink-2">Needs attention</h3>
              {report.needs_attention.length === 0 ? (
                <p className="rounded-[18px] bg-fill px-4 py-3 text-[13px] text-ink-2">
                  Everyone is at {WATCH_PERCENTAGE} percent or better.
                </p>
              ) : (
                <ListGroup plain>
                  {report.needs_attention.map((student) => (
                    <ListRow
                      key={student.student_id}
                      leading={<UserAvatar name={student.full_name} size="md" />}
                      title={student.full_name}
                      subtitle={`${student.attended} of ${student.total} · ${student.percentage}%`}
                      trailing={
                        <Badge tone={student.percentage < 60 ? 'danger' : 'warn'}>
                          {student.percentage < 60 ? 'Low' : 'Watch'}
                        </Badge>
                      }
                    />
                  ))}
                </ListGroup>
              )}
            </div>
          </>
        )}
      </div>
    </GlassSheet>
  );
}

/** The two report screens as one step the lecturer flow can mount. */
export function AttendanceReportsFlow({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [row, setRow] = useState<CheckinReportRow | null>(null);

  useEffect(() => {
    if (!open) setRow(null);
  }, [open]);

  return (
    <>
      <AttendanceReportsSheet
        open={open && !row}
        onClose={onClose}
        onOpenReport={(next) => setRow(next)}
      />
      <CourseReportSheet open={open && Boolean(row)} onClose={() => setRow(null)} sessionId={row?.session_id ?? null} />
      {!open && null}
    </>
  );
}

export default AttendanceReportsFlow;
