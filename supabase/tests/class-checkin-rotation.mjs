// Class check-in rotation, grace window, wrong code, and roster shape.
// Isolated PGlite database: synthetic profiles plus the real 20261316 and
// 20261317 migrations. Does not contact Supabase.
//
// PGlite has no pgcrypto, so extensions.hmac/gen_random_bytes are stubbed
// exactly the way supabase/tests/chain/shell.sql stubs them. The JS mirror
// below reproduces that stub, so this file proves the SQL step logic (turn,
// grace, expired, future rejected, roster shape). The real HMAC-SHA256
// equivalence between SQL and TypeScript is proved in
// tests/class-checkin.test.ts against node:crypto.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const db = new PGlite();
const sql = (s) => db.exec(s);
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const lecturer = id(1);
const otherLecturer = id(2);
const studentCurrent = id(11);
const studentGrace = id(12);
const studentExpired = id(13);
const studentWrong = id(14);

const asObj = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
async function oneJson(query) {
  const { rows } = await db.query(query);
  return asObj(rows[0].result);
}
async function act(uid) {
  await sql(
    `reset role; set role authenticated; set request.jwt.claims='${JSON.stringify({ sub: uid, role: 'authenticated' })}'`,
  );
}
const stepNow = () => Math.floor(Date.now() / 1000 / 20);
function stubCode(secret, step) {
  const hex = createHash('md5').update(`${secret}:${step}`).digest('hex');
  const bytes = Buffer.from(hex, 'hex');
  let code = '';
  for (let i = 0; i < 6; i += 1) code += ALPHABET[bytes[i] % ALPHABET.length];
  return code;
}

// Start near the beginning of a fresh 20 second window so the step reads
// below cannot race the turn. The grace assertions still hold if one turns.
{
  const into = Date.now() % 20000;
  if (into > 12000) await new Promise((r) => setTimeout(r, 20000 - into + 300));
}

await sql(`
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create function auth.jwt() returns jsonb language sql stable
    as $$select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb)$$;
  create function auth.uid() returns uuid language sql stable
    as $$select nullif(auth.jwt() ->> 'sub', '')::uuid$$;
  create schema extensions;
  grant usage on schema auth, extensions, public to anon, authenticated, service_role;
  create function extensions.gen_random_bytes(n integer) returns bytea
    language sql volatile as $$ select decode(repeat('a5', n), 'hex') $$;
  create function extensions.hmac(t text, key text, algo text) returns bytea
    language sql immutable as $$ select decode(md5(key || ':' || t), 'hex') $$;
  grant execute on all functions in schema extensions to public;
  create table public.profiles (
    id uuid primary key,
    full_name text not null,
    role text not null default 'student',
    status text not null default 'approved',
    department text,
    level text,
    matric_no text,
    staff_id text,
    email text not null
  );
`);

const people = [
  [lecturer, 'Dr Lecturer', 'lecturer', 'CS', '200', null, 'STAFF-0001'],
  [otherLecturer, 'Dr Other', 'lecturer', 'CS', '200', null, 'STAFF-0002'],
  [studentCurrent, 'Current Student', 'student', 'CS', '200', 'GSU/2024/001', null],
  [studentGrace, 'Grace Student', 'student', 'CS', '200', null, 'STAFF-0042'],
  [studentExpired, 'Expired Student', 'student', 'CS', '200', '', 'STAFF-EMPTY-MATRIC'],
  [studentWrong, 'Wrong Student', 'student', 'CS', '200', 'GSU/2024/014', null],
];
for (const [uid, name, role, dept, level, matric, staff] of people) {
  await sql(
    `insert into public.profiles (id, full_name, role, status, department, level, matric_no, staff_id, email)
     values ('${uid}', '${name}', '${role}', 'approved', '${dept}', '${level}',
       ${matric === null ? 'null' : `'${matric}'`}, ${staff === null ? 'null' : `'${staff}'`}, '${uid}@example.invalid')`,
  );
}

for (const file of ['20261316_class_checkins.sql', '20261317_fix_class_checkin_roster.sql']) {
  await sql(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
}

// A short legacy secret no longer fits the column after 20261317.
await sql('reset role');
await assert.rejects(
  sql(
    `insert into public.class_checkin_sessions (created_by, department, course_code, code_secret, expires_at)
     values ('${lecturer}', 'CS', 'CSC 205', 'ABC123', now() + interval '1 hour')`,
  ),
  /code_secret_check|violates check constraint/,
);

// Open as the lecturer. The response code is the current rotating code.
await act(lecturer);
const opened = await oneJson(
  `select public.open_class_checkin_session('CSC 205', 'Intro', 'Hall B', '200', 60) as result`,
);
const sessionId = opened.id;
const secret = opened.code_secret;
assert.equal(typeof secret, 'string', 'creator receives the session secret from open');
assert.equal(secret.length, 64);
assert.equal(opened.code_step_seconds, 20);
assert.match(opened.code, /^[A-HJ-NP-Z2-9]{6}$/);
assert.notEqual(opened.code, secret);
assert.equal(opened.code, stubCode(secret, opened.code_step), 'open returns the current step code');
assert.ok(Math.abs(opened.server_now_ms - Date.now()) < 5000, 'server_now_ms anchors the client clock');

// Current step code is accepted.
await act(studentCurrent);
const currentResult = await oneJson(
  `select public.submit_class_checkin('${sessionId}', '${opened.code}') as result`,
);
assert.equal(currentResult.session_id, sessionId);

// One step back is accepted (grace for a code read just before the turn).
await act(studentGrace);
const graceCode = stubCode(secret, stepNow() - 1);
const graceResult = await oneJson(
  `select public.submit_class_checkin('${sessionId}', '${graceCode}') as result`,
);
assert.equal(graceResult.session_id, sessionId, 'previous step code must be accepted');

// Two steps back is reported as just expired, through the typed (lowercase,
// spaced) form a student might actually enter.
const expiredCode = stubCode(secret, stepNow() - 2);
await act(studentExpired);
await assert.rejects(
  sql(`select public.submit_class_checkin('${sessionId}', '${expiredCode.toLowerCase()}') as result`),
  /just expired/i,
);

// A future step code is rejected, and so is a plain wrong code.
await act(studentWrong);
const futureCode = stubCode(secret, stepNow() + 1);
const knownCodes = new Set([opened.code, graceCode, expiredCode, futureCode]);
assert.notEqual(futureCode, graceCode);
await assert.rejects(
  sql(`select public.submit_class_checkin('${sessionId}', '${futureCode}') as result`),
  /Incorrect check-in code/,
);
const wrongCode = ['ZZZZZZ', 'QQQQQQ', 'XXXXXX'].find((c) => !knownCodes.has(c));
await assert.rejects(
  sql(`select public.submit_class_checkin('${sessionId}', '${wrongCode}') as result`),
  /Incorrect check-in code/,
);

// A directly recorded attendee (empty matric_no) exercises the staff fallback.
await sql('reset role');
await sql(`insert into public.class_checkin_records (session_id, student_id) values ('${sessionId}', '${studentExpired}')`);

// Roster as the creator: same JSON shape, id_number from matric_no or staff_id.
await act(lecturer);
const roster = await oneJson(`select public.fetch_class_checkin_roster('${sessionId}') as result`);
assert.deepEqual(Object.keys(roster).sort(), ['attendees', 'session']);
assert.equal(roster.session.code_secret, secret, 'creator receives the secret from the roster');
assert.equal(roster.session.code, stubCode(secret, roster.session.code_step));
assert.notEqual(roster.session.code, secret);
assert.equal(roster.attendees.length, 3);
const byStudent = new Map(roster.attendees.map((row) => [row.student_id, row]));
for (const row of roster.attendees) {
  assert.deepEqual(Object.keys(row).sort(), ['checked_in_at', 'full_name', 'id_number', 'level', 'student_id']);
}
assert.equal(byStudent.get(studentCurrent).id_number, 'GSU/2024/001');
assert.equal(byStudent.get(studentGrace).id_number, 'STAFF-0042', 'staff_id fills id_number when matric_no is null');
assert.equal(
  byStudent.get(studentExpired).id_number,
  'STAFF-EMPTY-MATRIC',
  'staff_id fills id_number when matric_no is empty',
);

// Roster as another lecturer in the department: current code yes, secret no.
await act(otherLecturer);
const roster2 = await oneJson(`select public.fetch_class_checkin_roster('${sessionId}') as result`);
assert.equal(roster2.session.code_secret, null, 'non-creator roster viewers get no secret');
assert.match(roster2.session.code, /^[A-HJ-NP-Z2-9]{6}$/);

// Student-facing list leaks neither a code nor the secret.
await act(studentCurrent);
const list = await oneJson(`select public.list_active_class_checkin_sessions() as result`);
assert.ok(Array.isArray(list) && list.length >= 1);
for (const row of list) {
  assert.doesNotMatch(JSON.stringify(row), new RegExp(secret));
  assert.equal('code' in row, false);
  assert.equal('code_secret' in row, false);
}

// Anon cannot execute the RPCs at all.
await sql(`reset role; set role anon; set request.jwt.claims='{"role":"anon"}'`);
await assert.rejects(
  sql(`select public.submit_class_checkin('${sessionId}', '${opened.code}') as result`),
  /permission denied/i,
);

await sql('reset role');
console.log(
  'class check-in rotation checks passed: current accepted, previous step accepted (grace), ' +
    'two steps back reported just expired, future and wrong codes rejected, ' +
    'roster id_number from matric_no/staff_id with the same JSON shape, ' +
    'secret creator-only, student list leaks nothing, anon denied.',
);
await db.close();
