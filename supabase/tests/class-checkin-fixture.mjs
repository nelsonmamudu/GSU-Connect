// Shared setup for the class check-in database tests.
//
// The two test files (rotation and rules) both need the same thing: a replayed
// chain, a handful of approved accounts with the canonical roles, and a way to
// call the RPCs as one of those accounts. Keeping it here means the fixtures
// cannot drift apart, and neither test invents a row the app could not produce.
import { replayChain } from './chain/run-chain.mjs';

export const DEPT = 'Computer Science';
export const OTHER_DEPT = 'Mass Communication';

export const ids = {
  lecturer: '11111111-1111-4111-8111-111111111111',
  otherLecturer: '11111111-1111-4111-8111-111111111112',
  classRep: '11111111-1111-4111-8111-111111111113',
  student: '11111111-1111-4111-8111-111111111114',
  otherDept: '11111111-1111-4111-8111-111111111115',
  otherLevel: '11111111-1111-4111-8111-111111111116',
  hod: '11111111-1111-4111-8111-111111111117',
};

const people = [
  [ids.lecturer, 'Dr. Abdullahi', 'lecturer', DEPT, null],
  [ids.otherLecturer, 'Dr. Bello', 'lecturer', DEPT, null],
  [ids.classRep, 'Hauwa Sani', 'class_rep', DEPT, '300'],
  [ids.student, 'Amina Bello', 'student', DEPT, '300'],
  [ids.otherDept, 'Sani Musa', 'student', OTHER_DEPT, '300'],
  [ids.otherLevel, 'Zainab Aliyu', 'student', DEPT, '200'],
  [ids.hod, 'Prof. Idris', 'dept_admin', DEPT, null],
];

/** A replayed chain plus the fixture accounts, ready to call RPCs against. */
export async function classCheckinWorld() {
  const { db } = await replayChain();

  // The replay rig stops at 20261201 for the snapshot's sake and therefore
  // carries the legacy role vocabulary. The product ships the seven canonical
  // roles from 20261125_clean_role_scope_hierarchy_v3, so install that
  // constraint here; the roles below are then the ones the product has.
  await db.exec('alter table public.profiles drop constraint if exists profiles_role_check');
  await db.exec(`
    alter table public.profiles add constraint profiles_role_check
      check (role in ('founder','faculty_admin','lecturer','dept_admin','class_rep','student','alumni'))
  `);

  // Fixtures, not product paths: inserted with the replication role in replica
  // mode so the signup and approval triggers — which police real users and have
  // their own tests — do not have to be talked through for each row. Status is
  // 'approved' because every RPC under test requires an approved account.
  await db.exec('set session_replication_role = replica');
  for (const [id, name, role, dept, level] of people) {
    await db.exec(`insert into auth.users (id, email) values ('${id}', '${id}@gsu.edu.ng') on conflict (id) do nothing`);
    await db.exec(`
      insert into public.profiles (id, full_name, role, status, department, level, matric_no, staff_id, email)
      values ('${id}', '${name}', '${role}', 'approved', '${dept}', ${level ? `'${level}'` : 'null'},
              ${level ? `'GSU/2024/${id.slice(-3)}'` : 'null'}, ${level ? 'null' : `'STAFF-${id.slice(-3)}'`},
              '${id}@gsu.edu.ng')
      on conflict (id) do update set role = excluded.role, status = 'approved',
        department = excluded.department, level = excluded.level
    `);
  }
  // Which lecturer teaches which course. Only these courses may be opened by the
  // lecturer; MTH 201 is deliberately left unassigned so the tests can show that
  // an unassigned course can only be opened by an admin or HOD.
  const assigned = [
    ['CSC 301', '300', ids.lecturer],
    ['CSC 205', '300', ids.lecturer],
    ['CSC 401', '300', ids.lecturer],
  ];
  for (const [course, level, lecturer] of assigned) {
    await db.exec(`
      insert into public.course_lecturers (department, level, course_code, lecturer_id, assigned_by)
      values ('${DEPT}', '${level}', '${course}', '${lecturer}', '${ids.hod}')
      on conflict do nothing
    `);
  }

  await db.exec('set session_replication_role = origin');

  return { db, ...ids };
}

/** Act as a signed-in user for the statements that follow. */
export async function asUser(db, uid) {
  await db.exec(
    `select set_config('request.jwt.claims', '${JSON.stringify({ sub: uid, role: 'authenticated' })}', false)`,
  );
}

/**
 * Run a statement as the client role.
 *
 * Commits on success, because the calls that matter here write and a rolled-back
 * session would be invisible to the next assertion; rolls back on error so the
 * connection stays usable after an expected refusal.
 */
export async function asClient(db, sql) {
  await db.exec('begin');
  await db.exec('set local role authenticated');
  try {
    const result = await db.query(sql);
    await db.exec('commit');
    return { rows: result.rows };
  } catch (error) {
    await db.exec('rollback');
    return { error: String(error.message || error) };
  }
}

/** Call a JSON-returning RPC as the current client role. */
export async function callJson(db, fn, args) {
  const attempt = await asClient(db, `select ${fn}(${args}) as payload`);
  if (attempt.error) return attempt;
  const payload = attempt.rows[0].payload;
  return { payload: typeof payload === 'string' ? JSON.parse(payload) : payload };
}

/** The code the server would show for a given secret and slice, as the shell stubs HMAC. */
export const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
