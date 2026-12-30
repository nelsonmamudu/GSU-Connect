// The two CSVs a lecturer can keep: one class's list, and one course's report.
//
// Kept out of the screens so the bytes can be tested without a browser: the
// file is what leaves the app, and a comma in a name must never break a row.

export interface ClassListCsvRow {
  full_name: string;
  id_number: string;
  level: string;
  status: string;
  checked_in_at: string | null;
  flag: string | null;
  distance_m: number | null;
}

export interface CourseReportCsvInput {
  sessions: Array<{
    session_id: string;
    session_date: string;
    present: number;
    late: number;
    absent: number;
    expected: number;
    percentage: number;
  }>;
}

/** A CSV cell, quoted only when it has to be. */
export function csvCell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function classListCsv(rows: ClassListCsvRow[]): string {
  const header = ['Name', 'Matric number', 'Level', 'Mark', 'Checked in', 'Flag', 'Distance (m)'];
  const lines = rows.map((row) =>
    [
      csvCell(row.full_name),
      csvCell(row.id_number),
      csvCell(row.level),
      csvCell(row.status),
      csvCell(row.checked_in_at ? new Date(row.checked_in_at).toISOString() : ''),
      csvCell(row.flag ?? ''),
      csvCell(row.distance_m ?? ''),
    ].join(','),
  );
  return [header.join(','), ...lines].join('\r\n');
}

export function reportCsv(report: CourseReportCsvInput): string {
  const header = ['Session', 'Date', 'Present', 'Late', 'Absent', 'Class size', 'Percentage'];
  const lines = report.sessions.map((row) =>
    [
      csvCell(row.session_id),
      csvCell(row.session_date),
      csvCell(row.present),
      csvCell(row.late),
      csvCell(row.absent),
      csvCell(row.expected),
      csvCell(row.percentage),
    ].join(','),
  );
  return [header.join(','), ...lines].join('\r\n');
}

/** `class-list-CSC-301-2026-12-17.csv` — readable on the phone's share sheet. */
export function csvFileName(prefix: string, courseCode: string, date?: string): string {
  const code = courseCode.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'class';
  return [prefix, code, date].filter(Boolean).join('-') + '.csv';
}
