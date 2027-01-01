import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, BellRing, ChevronLeft, ChevronRight, Download } from 'lucide-react';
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
import { LecturerReportsPage, LecturerSummaryPage } from './LecturerCheckinPages';
import { Back, NavBar, Screen } from './CheckinKit';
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

  /* 386's "One student" card names a real student near the threshold, so it
     reads the latest class's report the way the design does. */
  const [student, setStudent] = useState<{ name: string; line: string } | null>(null);
  useEffect(() => {
    const latestRow = rows?.[0];
    if (!open || !latestRow) return;
    let live = true;
    void fetchCourseAttendanceReport(latestRow.session_id)
      .then((report) => {
        if (!live) return;
        const first = report.needs_attention[0];
        setStudent(
          first
            ? { name: first.full_name, line: `${first.attended} of ${first.total} · ${first.percentage}%` }
            : null,
        );
      })
      .catch(() => {
        if (live) setStudent(null);
      });
    return () => {
      live = false;
    };
  }, [open, rows]);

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

  const latest = rows?.[0] ?? null;

  // A page, not a sheet: nothing is drawn until the flow asks for it.
  if (!open) return null;

  return (
    <>
      <LecturerReportsPage
        past={(rows ?? []).map((row) => ({
          sessionId: row.session_id,
          title: formatClassDate(row.session_date),
          sub:
            row.present + row.late === 0
              ? `${row.course_code} · nobody checked in yet`
              : `${row.course_code} · ${row.present + row.late} / ${row.expected}`,
        }))}
        student={student}
        onClose={onClose}
        onOpenSession={() => {
          if (!latest) return;
          haptic('light');
          onOpenReport(latest);
        }}
        onWarn={() => {
          if (!latest) return;
          haptic('light');
          setMessage(`You missed ${latest.course_code}. Come and see me after the next class.`);
          setWarningFor(latest);
        }}
        onShout={() => {
          if (!latest) return;
          haptic('light');
          setMessage(`Well done in ${latest.course_code}. Keep the attendance up.`);
          setWarningFor(latest);
        }}
        onDownload={() => {
          if (latest) void download(latest);
        }}
        downloadLabel={busy && latest && busy === latest.session_id ? 'Preparing CSV…' : 'Download class list'}
        notice={notice ?? error}
      />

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
                Send this message?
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
    </>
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

  if (!open) return null;

  if (!report) {
    return (
      <Screen tab>
        <NavBar left={<Back onClick={onClose} />} title="Attendance report" />
        <div className="ck-l2 mt-10 text-center text-[15px]">{error ?? 'Building the report…'}</div>
      </Screen>
    );
  }

  const peak = Math.max(1, ...report.sessions.map((row) => row.percentage));

  return (
    <LecturerSummaryPage
      courseCode={report.course_code}
      sessions={report.session_count}
      average={report.average_percentage}
      bars={report.sessions.map((row) => Math.max(6, Math.round((row.percentage / peak) * 100)))}
      attention={report.needs_attention.map((student) => ({
        name: student.full_name,
        sub: `${student.attended} of ${student.total} · ${student.percentage}%`,
        tone: student.percentage < 60 ? 'red' : 'gold',
        badge: student.percentage < 60 ? 'Low' : 'Watch',
      }))}
      closing={busy}
      onClose={onClose}
      onShare={() => void exportCsv()}
    />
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
