import { GpaCourseEntry, GSU_GRADE_POINTS, GsuGradeLetter } from '../types';

export interface StoredGpaState {
  courses: GpaCourseEntry[];
  priorUnits: string;
  priorCgpa: string;
  targetCgpa: number;
  upcomingUnits: string;
}

export const EMPTY_GPA_STATE: StoredGpaState = {
  courses: [],
  priorUnits: '',
  priorCgpa: '',
  targetCgpa: 4.5,
  upcomingUnits: '',
};

function isLegacySeededDemo(parsed: Partial<StoredGpaState>): boolean {
  if (!Array.isArray(parsed.courses) || parsed.courses.length !== 4) return false;
  const sig = parsed.courses.map((c) => `${c.id}:${c.code}:${c.units}:${c.grade}`).join('|');
  return (
    sig === 'c1:GST 101:2:A|c2:Course 2:3:B|c3:Course 3:3:A|c4:Course 4:2:B' &&
    (parsed.priorUnits === '0' || parsed.priorUnits === '') &&
    (parsed.priorCgpa === '0' || parsed.priorCgpa === '')
  );
}

function readCourses(raw: unknown): GpaCourseEntry[] {
  if (!Array.isArray(raw)) return [];
  const rows: GpaCourseEntry[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const row = entry as Record<string, unknown>;
    const grade = typeof row.grade === 'string' ? row.grade.toUpperCase() : '';
    if (!(grade in GSU_GRADE_POINTS)) continue;
    rows.push({
      id: typeof row.id === 'string' && row.id ? row.id : `course-${rows.length + 1}`,
      code: typeof row.code === 'string' ? row.code : '',
      units: Number.isFinite(Number(row.units)) ? Math.max(0, Math.min(12, Number(row.units))) : 0,
      grade: grade as GsuGradeLetter,
    });
  }
  return rows;
}

/** Accepts whatever storage returned (local or account) and returns a safe state. */
export function normalizeGpaState(raw: unknown): StoredGpaState {
  if (!raw || typeof raw !== 'object') return EMPTY_GPA_STATE;
  const parsed = raw as Partial<StoredGpaState>;
  if (isLegacySeededDemo(parsed)) return EMPTY_GPA_STATE;

  return {
    courses: readCourses(parsed.courses),
    priorUnits:
      typeof parsed.priorUnits === 'string' && parsed.priorUnits !== '0' ? parsed.priorUnits : '',
    priorCgpa:
      typeof parsed.priorCgpa === 'string' && parsed.priorCgpa !== '0' ? parsed.priorCgpa : '',
    targetCgpa:
      typeof parsed.targetCgpa === 'number' && Number.isFinite(parsed.targetCgpa) && parsed.targetCgpa >= 1 && parsed.targetCgpa <= 5
        ? Math.round(parsed.targetCgpa * 10) / 10
        : 4.5,
    upcomingUnits: typeof parsed.upcomingUnits === 'string' ? parsed.upcomingUnits : '',
  };
}

export function isGpaStateEmpty(state: StoredGpaState): boolean {
  return (
    state.courses.length === 0 &&
    !state.priorUnits.trim() &&
    !state.priorCgpa.trim() &&
    !state.upcomingUnits.trim()
  );
}
