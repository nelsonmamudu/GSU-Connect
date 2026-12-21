import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHmac } from 'node:crypto';
import {
  CHECKIN_CODE_ALPHABET,
  CHECKIN_CODE_LENGTH,
  CHECKIN_CODE_STEP_SECONDS,
  checkinCodeFromBytes,
  checkinSecondsLeft,
  checkinStepForTime,
  checkinWindowEndsAtMs,
  deriveCheckinCode,
  friendlyCheckinSubmitError,
  isCheckinBackendUnavailableError,
  normalizeCheckinCode,
} from '../src/lib/classCheckinHelpers';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('isCheckinBackendUnavailableError detects missing PostgREST/Postgres RPC errors only', () => {
  assert.equal(isCheckinBackendUnavailableError({ code: 'PGRST202', message: 'Not found' }), true);
  assert.equal(isCheckinBackendUnavailableError({ code: '42883', message: 'undefined_function' }), true);
  assert.equal(isCheckinBackendUnavailableError(new Error('Could not find the function public.list_active_class_checkin_sessions')), true);
  assert.equal(isCheckinBackendUnavailableError(new Error('relation "public.class_checkin_sessions" does not exist')), true);
  assert.equal(isCheckinBackendUnavailableError(new Error('Incorrect check-in code')), false);
  assert.equal(isCheckinBackendUnavailableError(null), false);
});

test('Class check-in migration keeps code_secret private and enforces role/approval guards', () => {
  const sql = read('supabase/migrations/20261316_class_checkins.sql');
  assert.match(sql, /alter table public\.class_checkin_sessions enable row level security;/);
  assert.match(sql, /alter table public\.class_checkin_records enable row level security;/);
  assert.match(sql, /revoke all on public\.class_checkin_sessions, public\.class_checkin_records from public, anon, authenticated;/);

  for (const fn of [
    'open_class_checkin_session',
    'close_class_checkin_session',
    'list_active_class_checkin_sessions',
    'submit_class_checkin',
    'fetch_class_checkin_roster',
  ]) {
    assert.match(sql, new RegExp(`create or replace function public\\.${fn}\\(`));
  }

  assert.match(
    sql,
    /grant execute on function[\s\S]*open_class_checkin_session[\s\S]*close_class_checkin_session[\s\S]*list_active_class_checkin_sessions[\s\S]*submit_class_checkin[\s\S]*fetch_class_checkin_roster[\s\S]*to authenticated;/,
  );
  assert.match(sql, /'lecturer', 'class_rep', 'dept_admin', 'faculty_admin', 'founder'/);
  assert.match(sql, /set search_path = ''/);
  // list_active_class_checkin_sessions returns active sessions for students without leaking code_secret.
  const listFn = sql.slice(
    sql.indexOf('create or replace function public.list_active_class_checkin_sessions'),
    sql.indexOf('create or replace function public.submit_class_checkin'),
  );
  assert.doesNotMatch(listFn, /code_secret/);
});

test('function-grants manifest includes all 5 class check-in RPCs for authenticated only', () => {
  const manifest = JSON.parse(read('supabase/access/function-grants.json')) as {
    functions: Array<{ signature: string; anon: boolean; authenticated: boolean; serviceRole: boolean }>;
  };
  for (const name of [
    'open_class_checkin_session(',
    'close_class_checkin_session(',
    'list_active_class_checkin_sessions(',
    'submit_class_checkin(',
    'fetch_class_checkin_roster(',
  ]) {
    const entry = manifest.functions.find((f) => f.signature.startsWith(name));
    assert.ok(entry, `manifest must declare ${name}`);
    assert.equal(entry.anon, false);
    assert.equal(entry.authenticated, true);
    assert.equal(entry.serviceRole, false);
  }
});

test('CampusView and App wire gsu:open-checkin, student code entry, and lecturer/rep roster', () => {
  const campus = read('src/components/CampusView.tsx');
  const app = read('src/App.tsx');
  const tabBar = read('src/components/shell/TabBar.tsx');

  assert.match(app, /gsu:open-checkin/);
  assert.match(tabBar, /action: 'checkin'/);
  assert.match(campus, /window\.addEventListener\('gsu:open-checkin'/);
  assert.match(campus, /listActiveClassCheckinSessions/);
  assert.match(campus, /openClassCheckinSession/);
  assert.match(campus, /submitClassCheckin/);
  assert.match(campus, /fetchClassCheckinRoster/);
  assert.match(campus, /closeClassCheckinSession/);
  assert.match(campus, /isCheckinBackendUnavailableError/);
  assert.match(campus, /Saved on this device for this session\./);
});

test('rotating code steps turn every 20 seconds and the countdown stays inside the window', () => {
  assert.equal(CHECKIN_CODE_STEP_SECONDS, 20);
  assert.equal(CHECKIN_CODE_LENGTH, 6);
  assert.equal(checkinStepForTime(0), 0);
  assert.equal(checkinStepForTime(19_999), 0);
  assert.equal(checkinStepForTime(20_000), 1);
  assert.equal(checkinStepForTime(39_999), 1);
  assert.equal(checkinStepForTime(40_000), 2);
  assert.equal(checkinWindowEndsAtMs(0), 20_000);
  assert.equal(checkinWindowEndsAtMs(1), 40_000);
  assert.equal(checkinSecondsLeft(1_000), 19);
  assert.equal(checkinSecondsLeft(19_999), 1);
  assert.equal(checkinSecondsLeft(20_000), 20);
});

test('code alphabet has no lookalike characters', () => {
  assert.equal(CHECKIN_CODE_ALPHABET.length, 32);
  assert.equal(new Set(CHECKIN_CODE_ALPHABET).size, 32);
  assert.doesNotMatch(CHECKIN_CODE_ALPHABET, /[IO01]/);
});

test('checkinCodeFromBytes maps digest bytes into the alphabet with modulo 32', () => {
  // 0 -> A, 1 -> B, 31 -> 9, 32 wraps to A, 255 wraps to 9, 64 wraps to A.
  assert.equal(checkinCodeFromBytes([0, 1, 31, 32, 255, 64]), 'AB9A9A');
  assert.equal(checkinCodeFromBytes([]), 'AAAAAA');
});

test('deriveCheckinCode matches HMAC-SHA256(secret, step) byte for byte', async () => {
  const secret = 'test-secret-text-for-hmac-derivation';
  const expected = (step: number) => {
    const digest = createHmac('sha256', secret).update(String(step)).digest();
    let code = '';
    for (let i = 0; i < CHECKIN_CODE_LENGTH; i += 1) {
      code += CHECKIN_CODE_ALPHABET[digest[i] % CHECKIN_CODE_ALPHABET.length];
    }
    return code;
  };
  const stepA = 87_654_321;
  const stepB = stepA + 1;
  assert.equal(await deriveCheckinCode(secret, stepA), expected(stepA));
  assert.equal(await deriveCheckinCode(secret, stepB), expected(stepB));
  assert.notEqual(expected(stepA), expected(stepB));
});

test('normalizeCheckinCode trims, removes spaces and hyphens, and uppercases', () => {
  assert.equal(normalizeCheckinCode(' ab-c 12 '), 'ABC12');
  assert.equal(normalizeCheckinCode('xyz789'), 'XYZ789');
});

test('friendlyCheckinSubmitError gives clear copy for a just expired code', () => {
  assert.match(
    friendlyCheckinSubmitError(new Error('That code has just expired. Enter the new code shown on screen.')),
    /just expired/,
  );
  assert.match(
    friendlyCheckinSubmitError({ message: 'Incorrect check-in code' }),
    /not correct/,
  );
  assert.equal(
    friendlyCheckinSubmitError(new Error('This check-in session is for another level')),
    'This check-in session is for another level',
  );
  assert.equal(friendlyCheckinSubmitError(null), '');
});

test('20261317 fixes the roster id_number from matric_no or staff_id and keeps the JSON shape', () => {
  const sql = read('supabase/migrations/20261317_fix_class_checkin_roster.sql');

  // The bug: profiles has no id_number column.
  assert.doesNotMatch(sql, /\bp\.id_number\b/);
  assert.match(sql, /'id_number', coalesce\(/);
  assert.match(sql, /nullif\(btrim\(coalesce\(p\.matric_no, ''\)\), ''\)/);
  assert.match(sql, /nullif\(btrim\(coalesce\(p\.staff_id, ''\)\), ''\)/);

  const rosterFn = sql.slice(sql.indexOf('create or replace function public.fetch_class_checkin_roster'));
  for (const key of ['student_id', 'full_name', 'id_number', 'level', 'checked_in_at', 'session', 'attendees']) {
    assert.match(rosterFn, new RegExp(`'${key}'`), `roster JSON must keep ${key}`);
  }

  // The roster session code is the current rotating code, never the secret.
  assert.doesNotMatch(rosterFn, /'code', v_session\.code_secret/);
  // Only the creator receives the secret from the roster.
  assert.match(rosterFn, /'code_secret', case when v_session\.created_by = v_uid then v_session\.code_secret end/);
});

test('20261317 rotates codes on the server with a one step grace window', () => {
  const sql = read('supabase/migrations/20261317_fix_class_checkin_roster.sql');

  // A real per-session secret replaces the old fixed code.
  assert.match(sql, /drop constraint if exists class_checkin_sessions_code_secret_check/);
  assert.match(sql, /set code_secret = encode\(extensions\.gen_random_bytes\(32\), 'hex'\)/);
  assert.match(sql, /where char_length\(code_secret\) < 32/);
  assert.match(sql, /add constraint class_checkin_sessions_code_secret_check\s+check \(char_length\(code_secret\) between 32 and 64\)/);

  // Derivation is HMAC-SHA256 over the 20 second step, mapped into the alphabet.
  assert.match(sql, /'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'/);
  assert.match(sql, /extensions\.hmac\(v_step::text, v_secret, 'sha256'\)/);
  assert.match(sql, /extensions\.hmac\(\(v_step - v_offset\)::text, v_session\.code_secret, 'sha256'\)/);
  assert.match(sql, /get_byte\(v_digest, v_i\) % length\(v_alphabet\)/);

  const submitFn = sql.slice(
    sql.indexOf('create or replace function public.submit_class_checkin'),
    sql.indexOf('create or replace function public.fetch_class_checkin_roster'),
  );
  // Current step and one step back are accepted. One step back from that is
  // reported as just expired. Future steps are never computed here.
  assert.match(submitFn, /for v_offset in 0\.\.2 loop/);
  assert.match(submitFn, /v_clean <> v_current and v_clean <> v_previous/);
  assert.match(submitFn, /That code has just expired\. Enter the new code shown on screen\./);
  assert.match(submitFn, /Incorrect check-in code/);
  assert.doesNotMatch(submitFn, /v_step \+ v_offset/);
});

test('20261317 keeps all five RPCs authenticated only with security definer and empty search_path', () => {
  const sql = read('supabase/migrations/20261317_fix_class_checkin_roster.sql');
  for (const fn of ['open_class_checkin_session', 'submit_class_checkin', 'fetch_class_checkin_roster']) {
    assert.match(sql, new RegExp(`create or replace function public\\.${fn}\\(`));
  }
  assert.match(
    sql,
    /revoke all on function[\s\S]*open_class_checkin_session[\s\S]*close_class_checkin_session[\s\S]*list_active_class_checkin_sessions[\s\S]*submit_class_checkin[\s\S]*fetch_class_checkin_roster[\s\S]*from public, anon;/,
  );
  assert.match(
    sql,
    /grant execute on function[\s\S]*open_class_checkin_session[\s\S]*close_class_checkin_session[\s\S]*list_active_class_checkin_sessions[\s\S]*submit_class_checkin[\s\S]*fetch_class_checkin_roster[\s\S]*to authenticated;/,
  );
  assert.doesNotMatch(sql, /grant execute[\s\S]*to anon/);
  // Every recreated function is security definer with the locked search path.
  const definerCount = (sql.match(/security definer\s+set search_path = ''/g) ?? []).length;
  assert.equal(definerCount, 3);
});

test('lecturer screen derives the rotating code locally and student screen keeps typed entry', () => {
  const campus = read('src/components/CampusView.tsx');
  const css = read('src/components/campus.css');
  const service = read('src/services/classCheckinService.ts');

  // Lecturer device: local derivation from the creator secret, countdown ring
  // and number, motion in place, instant swap under reduced motion.
  assert.match(campus, /deriveCheckinCode\(hostSessionSecret, hostStep\)/);
  assert.match(campus, /New code in \{hostSecondsLeft\} seconds/);
  assert.match(campus, /stroke: 'var\(--brand-fill\)'/);
  assert.match(campus, /strokeDashoffset/);
  assert.match(campus, /reduceMotion \? undefined : 'checkin-code-enter'/);
  assert.match(campus, /server_now_ms/);
  assert.match(css, /\.checkin-code-enter \{[^}]*animation: checkin-code-in/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[^}]*\.checkin-code-enter \{[^}]*animation: none;/s);

  // Student device: typed code only, 6 characters, plain rotation hint, and
  // the expired code copy comes from the friendly error helper.
  assert.match(campus, /Enter 6-character code from your lecturer/);
  assert.match(campus, /The code changes every 20 seconds\./);
  assert.match(campus, /normalizeCheckinCode\(e\.target\.value\)\.slice\(0, CHECKIN_CODE_LENGTH\)/);
  assert.match(campus, /friendlyCheckinSubmitError\(err\)/);
  assert.doesNotMatch(campus, /deriveCheckinCode\(checkin/);

  // The service types carry the rotation fields without exposing a secret on
  // the student-facing active session type.
  assert.match(service, /code_secret\?: string \| null/);
  assert.match(service, /server_now_ms\?: number/);
  const activeType = service.slice(
    service.indexOf('export interface ActiveClassCheckinSession'),
    service.indexOf('export interface OpenedCheckinSession'),
  );
  assert.doesNotMatch(activeType, /code_secret/);
});
