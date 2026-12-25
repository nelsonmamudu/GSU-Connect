import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHmac } from 'node:crypto';
import {
  CHECKIN_CODE_ALPHABET,
  CHECKIN_CODE_LENGTH,
  CHECKIN_CODE_STEP_SECONDS,
  checkinCodeFromBytes,
  checkinCountLine,
  checkinFlagNote,
  checkinSecondsLeft,
  checkinStepForTime,
  checkinWindowEndsAtMs,
  deriveCheckinCode,
  friendlyCheckinSubmitError,
  isCheckinBackendUnavailableError,
  normalizeCheckinCode,
} from '../src/lib/classCheckinHelpers';
import {
  checkinDeviceId,
  hasAnsweredLocationPrompt,
  locationStateForError,
  readCheckinLocation,
  rememberLocationPrompt,
} from '../src/lib/checkinLocation';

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

test('CampusView draws the tile from a real session and asks for location only on Check in', () => {
  const campus = read('src/components/CampusView.tsx');
  const app = read('src/App.tsx');
  const tabBar = read('src/components/shell/TabBar.tsx');

  assert.match(app, /gsu:open-checkin/);
  assert.match(tabBar, /action: 'checkin'/);
  assert.match(campus, /window\.addEventListener\('gsu:open-checkin'/);
  assert.match(campus, /listActiveClassCheckinSessions/);
  assert.match(campus, /openClassCheckinSession/);
  assert.match(campus, /submitClassCheckin\(\{/);
  assert.match(campus, /fetchClassCheckinRoster/);
  assert.match(campus, /closeClassCheckinSession/);
  assert.match(campus, /isCheckinBackendUnavailableError/);

  // The sessionStorage mock and the "not official attendance" copy are gone.
  assert.doesNotMatch(campus, /gsu_class_checkins_/);
  assert.doesNotMatch(campus, /sessionStorage/);
  assert.doesNotMatch(campus, /not official|personal check-in|Personal check-in/i);
  assert.doesNotMatch(campus, /Saved on this device|Marked on this device/);
  assert.match(campus, /CHECKIN_CORRECTION_COPY/);
  assert.match(read('src/lib/classCheckinHelpers.ts'), /Your lecturer can correct this record\./);

  // The tile is drawn from the student's own live session, and the pin says the
  // lecturer gave the room a position while the code icon says they did not.
  assert.match(campus, /const studentSession = useMemo\(\(\) => \{/);
  assert.match(campus, /studentSession\?\.uses_location \? <MapPin/);
  assert.match(campus, /Check-in opens when your lecturer starts it/);

  // Location is asked for on the sheet, once, and only after the student agrees:
  // the card comes first, the system dialog follows, and it is never on mount.
  assert.match(campus, /CHECKIN_LOCATION_PROMPT/);
  assert.match(campus, /hasAnsweredLocationPrompt\('?|hasAnsweredLocationPrompt\(/);
  assert.match(campus, /void takeLocationFix\(currentUser\.uid\)/);
  assert.match(campus, /onClick=\{declineLocation\}/);
  assert.doesNotMatch(campus, /getCurrentPosition/);
  const location = read('src/lib/checkinLocation.ts');
  assert.match(location, /getCurrentPosition/);
  assert.match(
    read('src/lib/classCheckinHelpers.ts'),
    /GSU-Connect uses your location only while you check in to a class\. It never tracks you in the background\./,
  );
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

test('friendlyCheckinSubmitError speaks the design\'s words for each refusal', () => {
  assert.equal(
    friendlyCheckinSubmitError(new Error('That code has changed')),
    'That code has changed. Look at the board for the new one.',
  );
  assert.equal(
    friendlyCheckinSubmitError({ message: 'That code is not the one on the board.' }),
    'That code has changed. Look at the board for the new one.',
  );
  assert.equal(
    friendlyCheckinSubmitError(new Error('This session has closed')),
    'This check-in has ended. Ask your lecturer to open a new one.',
  );
  assert.equal(
    friendlyCheckinSubmitError(new Error('Check-in has not opened yet')),
    'Check-in opens ten minutes before the class starts.',
  );
  assert.equal(
    friendlyCheckinSubmitError(new Error('This check-in session is for another department')),
    'This check-in is not for your class.',
  );
  assert.match(friendlyCheckinSubmitError(new Error('Class check-in is disabled')), /switched off/);
  assert.equal(friendlyCheckinSubmitError(null), '');
});

test('the count line and the flag note come from server numbers, never a local tally', () => {
  assert.equal(checkinCountLine(24, 64), '24 of 64 here');
  assert.equal(checkinCountLine(1, 1), '1 of 1 here');
  assert.equal(checkinCountLine(7, 0), '7 here');
  assert.equal(checkinCountLine(7, null), '7 here');
  assert.equal(checkinCountLine(Number.NaN, 10), '0 of 10 here');

  assert.match(checkinFlagNote('location_off') ?? '', /still counts/);
  assert.match(checkinFlagNote('far_from_room') ?? '', /flagged for the lecturer to review/);
  assert.equal(checkinFlagNote(null), null);
});

test('location state, device id and the pre-prompt memory work without any storage', () => {
  // A denied prompt, a device without GPS and a timeout are all just states.
  assert.equal(locationStateForError({ code: 1 }), 'denied');
  assert.equal(locationStateForError({ code: 2 }), 'unavailable');
  assert.equal(locationStateForError({ code: 3 }), 'unavailable');
  assert.equal(locationStateForError(null), 'unavailable');

  // No storage at all: the card shows again, the device id is still stable
  // enough for one session, and nothing throws.
  assert.equal(hasAnsweredLocationPrompt('u1', null), false);
  assert.doesNotThrow(() => rememberLocationPrompt('u1', null));
  assert.match(checkinDeviceId(null), /^[0-9a-f-]{8,}|^dev-/);

  const store = new Map<string, string>();
  const memory = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
  assert.equal(hasAnsweredLocationPrompt('u1', memory), false);
  rememberLocationPrompt('u1', memory);
  assert.equal(hasAnsweredLocationPrompt('u1', memory), true);
  assert.equal(hasAnsweredLocationPrompt('u2', memory), false);
  const first = checkinDeviceId(memory);
  assert.equal(checkinDeviceId(memory), first);
});

test('a location failure never rejects, and a missing geolocation is a state', async () => {
  const denied = await readCheckinLocation({
    getCurrentPosition: (_ok, fail) => fail({ code: 1 }),
  });
  assert.equal(denied.state, 'denied');
  assert.equal(denied.lat, null);

  const missing = await readCheckinLocation(null);
  assert.equal(missing.state, 'unavailable');

  const ok = await readCheckinLocation({
    getCurrentPosition: (success) => success({ coords: { latitude: 11.15, longitude: 7.42, accuracy: 12 } }),
  });
  assert.deepEqual(ok, { state: 'granted', lat: 11.15, lng: 7.42, accuracyM: 12 });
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

test('20261335 keeps only the current 20 second slice valid', () => {
  const sql = read('supabase/migrations/20261335_class_checkin_verified.sql');

  // Derivation is HMAC-SHA256 over the 20 second step, mapped into the alphabet,
  // exactly as the client mirrors it.
  assert.match(sql, /'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'/);
  assert.match(sql, /extensions\.hmac\(v_step::text, v_session\.code_secret, 'sha256'\)/);
  assert.match(sql, /get_byte\(v_digest, v_i\) % length\(v_alphabet\)/);

  const submitFn = sql.slice(
    sql.indexOf('create or replace function public.submit_class_checkin'),
    sql.indexOf('create or replace function public.amend_class_checkin_record'),
  );
  // The current slice is the only accepted code. The previous slice is computed
  // only so the refusal can say "that code has changed", and the old one-step
  // grace loop is gone.
  assert.match(submitFn, /only it/i);
  assert.match(submitFn, /That code has changed/);
  assert.doesNotMatch(submitFn, /for v_offset in/);
  assert.doesNotMatch(submitFn, /has just expired/);
  // One record per student per session, and the first one is returned again.
  assert.match(submitFn, /already_checked_in', true/);
  assert.match(submitFn, /'duplicate_device'/);
});

test('20261335 refuses class reps, other departments and other levels, and logs admin action', () => {
  const sql = read('supabase/migrations/20261335_class_checkin_verified.sql');
  const openFn = sql.slice(
    sql.indexOf('create or replace function public.open_class_checkin_session'),
    sql.indexOf('create or replace function public.close_class_checkin_session'),
  );
  assert.match(openFn, /role in \('class_rep', 'student', 'alumni'\)/);
  assert.match(openFn, /Only the lecturer of this class can open check-in/);
  assert.match(openFn, /on_behalf_of_lecturer/);

  const submitFn = sql.slice(
    sql.indexOf('create or replace function public.submit_class_checkin'),
    sql.indexOf('create or replace function public.amend_class_checkin_record'),
  );
  assert.match(submitFn, /another department/);
  assert.match(submitFn, /another level/);

  // Every administrative action is written down.
  for (const action of ['opened', 'closed', 'amended', 'flagged', 'duplicate_device']) {
    assert.match(sql, new RegExp(`'${action}'`));
  }
  // No table is readable by a client, and nothing is granted to public.
  assert.match(sql, /revoke all on public\.class_checkin_events from public, anon, authenticated/);
  assert.doesNotMatch(sql, /grant [a-z ]* on public\.class_checkin_\w+ to anon/);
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

  // Student device: typed code only, six boxes, the design's words, the rolling
  // countdown and auto-submit on the last character.
  assert.match(campus, /Enter the code on the board/);
  assert.match(campus, /It changes every 20 seconds/);
  assert.match(campus, /Code changes in \{checkinSecondsLeft\(nowMs\)\}s/);
  assert.match(campus, /normalizeCheckinCode\(value\)\.slice\(0, CHECKIN_CODE_LENGTH\)/);
  assert.match(campus, /next\.length === CHECKIN_CODE_LENGTH && !checkinSubmitting/);
  assert.match(campus, /friendlyCheckinSubmitError\(err\)/);
  assert.doesNotMatch(campus, /deriveCheckinCode\(checkin/);

  // The service types carry the rotation fields without exposing a secret on
  // the student-facing active session type.
  assert.match(service, /code_secret: string \| null/);
  assert.match(service, /server_now_ms: number/);
  const activeType = service.slice(
    service.indexOf('export interface ActiveClassCheckinSession'),
    service.indexOf('export interface OpenedCheckinSession'),
  );
  assert.doesNotMatch(activeType, /code_secret/);
});
