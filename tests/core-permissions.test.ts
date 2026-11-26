import test from 'node:test';
import assert from 'node:assert/strict';
import { canSubmitNotice, noticeScopeTiers } from '../src/config/permissions';

const approved = { status: 'approved', faculty: 'Science', department: 'Computer Science', level: '200' };

test('notice composer is hidden from students, alumni and unapproved accounts', () => {
  assert.equal(canSubmitNotice({ ...approved, role: 'student' }), false);
  assert.equal(canSubmitNotice({ ...approved, role: 'alumni' }), false);
  assert.equal(canSubmitNotice({ ...approved, role: 'lecturer', status: 'pending' }), false);
  assert.deepEqual(noticeScopeTiers({ ...approved, role: 'student' }), []);
});

test('notice composer only offers tiers covered by each posting role', () => {
  assert.deepEqual(noticeScopeTiers({ ...approved, role: 'classRep' }), ['level']);
  assert.deepEqual(noticeScopeTiers({ ...approved, role: 'lecturer' }), ['department', 'level']);
  assert.deepEqual(noticeScopeTiers({ ...approved, role: 'deptHelper' }), ['department', 'level']);
  assert.deepEqual(noticeScopeTiers({ ...approved, role: 'admin' }), ['faculty', 'department', 'level']);
});

test('founder override is the only legacy admin UI allowed a global notice', () => {
  const legacyAdmin = { ...approved, role: 'admin' };
  assert.equal(noticeScopeTiers(legacyAdmin).includes('global'), false);
  assert.deepEqual(noticeScopeTiers(legacyAdmin, true), [
    'global',
    'faculty',
    'department',
    'level',
  ]);
});
