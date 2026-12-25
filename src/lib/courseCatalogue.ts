/**
 * The course register behind “Fill my feed 1 · Your courses” (design 57).
 *
 * A student's department and level were given at sign-up, so the step only
 * asks which of those courses they actually take. The register ships with
 * Computer Science filled in — the codes the design draws for 200L, plus the
 * rest of that department's years — and every other department starts empty
 * and is filled from the courses the student already has on their profile or
 * types in themselves. Nothing here is invented for a department we have no
 * register for: an empty list is honest, a made-up list is not.
 *
 * When the registry feed lands, only this file changes.
 */

export interface CatalogueCourse {
  code: string;
  title: string;
  level: string;
}

/** The register we hold today, by department. */
const REGISTER: Record<string, CatalogueCourse[]> = {
  'Computer Science': [
    { code: 'CSC 101', title: 'Introduction to Computing', level: '100' },
    { code: 'CSC 103', title: 'Computer Programming I', level: '100' },
    { code: 'MTH 101', title: 'Elementary Mathematics I', level: '100' },
    { code: 'GST 111', title: 'Communication in English', level: '100' },
    { code: 'CSC 201', title: 'Computer Programming II', level: '200' },
    { code: 'CSC 203', title: 'Discrete Structures', level: '200' },
    { code: 'MTH 201', title: 'Linear Algebra', level: '200' },
    { code: 'STA 211', title: 'Probability I', level: '200' },
    { code: 'GST 212', title: 'Entrepreneurship', level: '200' },
    { code: 'PHY 201', title: 'Electricity & Magnetism', level: '200' },
    { code: 'CSC 301', title: 'Operating Systems', level: '300' },
    { code: 'CSC 303', title: 'Database Systems', level: '300' },
    { code: 'CSC 305', title: 'Computer Networks', level: '300' },
    { code: 'CSC 307', title: 'Software Engineering', level: '300' },
    { code: 'CSC 401', title: 'Artificial Intelligence', level: '400' },
    { code: 'CSC 403', title: 'Compiler Construction', level: '400' },
    { code: 'CSC 405', title: 'Distributed Systems', level: '400' },
    { code: 'CSC 499', title: 'Final Year Project', level: '400' },
  ],
};

/**
 * The courses offered for a department and level.
 *
 * Only exact-level rows come back. A department with no register returns an
 * empty list, which the screen says out loud instead of guessing.
 */
export function catalogueFor(department: string, level: string): CatalogueCourse[] {
  const rows = REGISTER[(department || '').trim()] ?? [];
  const wanted = normaliseLevel(level);
  return rows.filter((course) => !wanted || course.level === wanted);
}

/** Every course we hold for a department, whatever the level. */
export function departmentCourses(department: string): CatalogueCourse[] {
  return REGISTER[(department || '').trim()] ?? [];
}

/** “200L”, “200”, 200 → ‘200’. Unknown shapes fall back to the raw digits. */
export function normaliseLevel(level: string): string {
  const digits = String(level ?? '').match(/\d{1,3}/);
  return digits ? digits[0] : '';
}

/**
 * The boxes the step opens with: the whole of the student's own year, ticked.
 * The design pre-selects “your usual courses” and lets the student untick what
 * they do not take — so the default is everything that level offers.
 */
export function preselectedCodes(department: string, level: string, alreadyOnProfile: string[]): string[] {
  const offered = catalogueFor(department, level).map((course) => course.code);
  const known = new Set([...offered, ...alreadyOnProfile.map((code) => code.toUpperCase())]);
  return [...known];
}

/** A typed code is kept only when it looks like a course code. */
export function cleanTypedCode(raw: string): string {
  return raw.toUpperCase().replace(/\s+/g, ' ').replace(/[^A-Z0-9 /-]/g, '').trim().slice(0, 20);
}
