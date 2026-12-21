import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isCheckinBackendUnavailableError } from '../src/lib/classCheckinHelpers';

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
