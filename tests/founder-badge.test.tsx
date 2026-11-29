// Local-only checks for canonical role labels. No live RPC or profile data is used.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RoleBadge } from '../src/components/RoleBadge';
import {
  appRoleToDbRole,
  dbRoleToAppRole,
  roleLabel,
  ROLE_LABELS,
  USER_ROLES,
} from '../src/types';

test('canonical roles retain exact database identity and labels', () => {
  assert.equal(dbRoleToAppRole('founder'), 'founder');
  assert.equal(dbRoleToAppRole('faculty_admin'), 'faculty_admin');
  assert.equal(dbRoleToAppRole('dept_admin'), 'dept_admin');
  assert.equal(dbRoleToAppRole('class_rep'), 'class_rep');
  assert.equal(dbRoleToAppRole('lecturer'), 'lecturer');
  assert.equal(dbRoleToAppRole('student'), 'student');
  assert.equal(dbRoleToAppRole('alumni'), 'alumni');

  // Legacy values remain readable, but all new writes use canonical DB values.
  assert.equal(dbRoleToAppRole('admin'), 'faculty_admin');
  assert.equal(dbRoleToAppRole('deptHelper'), 'dept_admin');
  assert.equal(dbRoleToAppRole('classRep'), 'class_rep');
  assert.equal(appRoleToDbRole('founder'), 'founder');
  assert.equal(appRoleToDbRole('faculty_admin'), 'faculty_admin');

  assert.deepEqual(Object.keys(ROLE_LABELS), [...USER_ROLES]);
  assert.equal(roleLabel('founder'), 'Founder');
  assert.equal(roleLabel('faculty_admin'), 'Faculty Admin');
  assert.equal(roleLabel('dept_admin'), 'Department Admin');
});

test('founder badge renders from the canonical role without an admin alias', () => {
  const founder = renderToStaticMarkup(<RoleBadge role="founder" />);
  assert.match(founder, />Founder</);
  assert.doesNotMatch(founder, />Admin</);

  const facultyAdmin = renderToStaticMarkup(<RoleBadge role="faculty_admin" />);
  assert.match(facultyAdmin, />Faculty Admin</);

  const departmentAdmin = renderToStaticMarkup(<RoleBadge role="dept_admin" />);
  assert.match(departmentAdmin, />Department Admin</);
});

test('author metadata preserves canonical roles and prefers live profiles', () => {
  const service = readFileSync(
    new URL('../src/services/supabaseService.ts', import.meta.url),
    'utf8'
  );
  assert.match(service, /role: dbRoleToAppRole\(row\.role\)/);
  assert.match(service, /author_role: appRoleToDbRole\(author\.dbRole \|\| author\.role\)/);
  assert.match(service, /senderRole: sender\?\.role \|\| dbRoleToAppRole\(meta\?\.senderRole\)/);
  assert.match(service, /senderRole: appRoleToDbRole\(sender\.dbRole \|\| sender\.role\)/);
  assert.match(
    service,
    /resolvedRole = author\?\.role \|\| dbRoleToAppRole\(row\.author_role \|\| 'faculty_admin'\)/
  );
});

test('server founder checks remain available as a fail-closed identity fallback', () => {
  const service = readFileSync(new URL('../src/services/founder.ts', import.meta.url), 'utf8');
  assert.match(service, /rpc\('founder_account'\)/);
  assert.match(service, /rpc\('elevated_workspace_access'\)/);
  assert.match(service, /if \(error\) return null/);
  const sql = readFileSync(
    new URL('../supabase/migrations/20261121191043_founder_badge.sql', import.meta.url),
    'utf8'
  );
  assert.match(sql, /revoke all on function public\.founder_account\(\) from public, anon, authenticated/);
  assert.match(sql, /grant execute on function public\.founder_account\(\) to authenticated/);
  assert.doesNotMatch(sql, /insert into phase1_private\.app_owner/i);
});
