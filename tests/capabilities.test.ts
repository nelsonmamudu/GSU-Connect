import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAPABILITIES,
  CAPABILITY_ROLES,
  ROLES,
  actorCan,
  capabilitiesForActor,
  can,
  roleHasDuplicateCapabilities,
  rolesForActor,
} from '../src/config/capabilities';
import { computePermissions } from '../src/config/permissions';

const approved = { status: 'approved', faculty: 'Science', department: 'Computer Science', level: '200' };

test('the matrix has twelve roles and a known capability for every entry', () => {
  assert.equal(CAPABILITY_ROLES.length, 12);
  assert.equal(new Set(CAPABILITY_ROLES).size, 12);
  const known = new Set(CAPABILITIES.map((entry) => entry.id));
  for (const role of CAPABILITY_ROLES) {
    assert.equal(ROLES[role].id, role);
    for (const capability of ROLES[role].capabilities) {
      assert.ok(known.has(capability), `${role} claims unknown ${capability}`);
    }
  }
});

test('no role lists the same capability twice', () => {
  // role_capabilities is keyed by (role, capability): a duplicate would vanish
  // on apply, leaving the database one row short of what the app promises.
  for (const role of CAPABILITY_ROLES) {
    assert.equal(roleHasDuplicateCapabilities(role), false, role);
  }
});

test('only the founder can publish campus-wide and no role is above the founder', () => {
  const global = CAPABILITY_ROLES.filter((role) => can(role, 'notice.publish.global'));
  assert.deepEqual(global, ['founder']);
  for (const role of CAPABILITY_ROLES) {
    for (const capability of ROLES[role].capabilities) {
      assert.ok(ROLES.founder.capabilities.includes(capability), `${role} holds ${capability} without founder`);
    }
  }
});

test('grant-only roles cannot be reached by a stored role value', () => {
  for (const role of CAPABILITY_ROLES.filter((entry) => ROLES[entry].grantOnly)) {
    assert.deepEqual(rolesForActor({ ...approved, role }), ['student']);
  }
  assert.deepEqual(rolesForActor({ ...approved, role: 'lecturer', grants: ['moderator'] }).sort(), [
    'lecturer',
    'moderator',
  ]);
});

test('an unapproved account holds nothing, whatever its stored role', () => {
  assert.deepEqual(rolesForActor({ ...approved, role: 'founder', status: 'pending' }), ['applicant']);
  assert.deepEqual(capabilitiesForActor({ ...approved, role: 'founder', status: 'pending' }), []);
  assert.equal(actorCan({ ...approved, status: 'rejected' }, 'gist.post'), false);
});

test('students, alumni and applicants cannot publish notices', () => {
  for (const role of ['student', 'alumni', 'applicant'] as const) {
    assert.equal(can(role, 'notice.publish.level'), false, role);
    assert.equal(can(role, 'notice.publish.department'), false, role);
    assert.equal(can(role, 'notice.publish.faculty'), false, role);
  }
});

test('a popular class rep still cannot reach beyond their class', () => {
  const rep = computePermissions({ ...approved, role: 'class_rep' });
  assert.equal(rep.canPostGlobalNotice, false);
  assert.equal(rep.canPostFacultyNotice, false);
  assert.equal(rep.canPostDeptNotice, false);
  assert.equal(rep.canAccessAdminPanel, false);
  assert.equal(rep.canAccessVerificationQueue, true);

  const otherLevel = computePermissions({ ...approved, role: 'class_rep' }, { ...approved, level: '300' });
  assert.equal(otherLevel.canEditTimetable, false);
  assert.equal(otherLevel.canModerateCampus, false);
});

test('every permission flag agrees with the capability it is named after', () => {
  const cases = [
    { role: 'founder', cap: 'notice.publish.global', flag: 'canPostGlobalNotice' },
    { role: 'faculty_admin', cap: 'notice.publish.faculty', flag: 'canPostFacultyNotice' },
    { role: 'dept_admin', cap: 'notice.publish.department', flag: 'canPostDeptNotice' },
    { role: 'lecturer', cap: 'timetable.edit', flag: 'canEditTimetable' },
    { role: 'dept_admin', cap: 'gist.moderate', flag: 'canModerateCampus' },
    { role: 'faculty_admin', cap: 'admin.panel.access', flag: 'canAccessAdminPanel' },
    { role: 'class_rep', cap: 'users.verify.class', flag: 'canAccessVerificationQueue' },
    { role: 'faculty_admin', cap: 'users.approve.staff', flag: 'canApproveStaff' },
  ] as const;

  for (const entry of cases) {
    const permissions = computePermissions({ ...approved, role: entry.role });
    assert.equal(
      permissions[entry.flag],
      can(entry.role, entry.cap),
      `${entry.role}.${entry.flag}`
    );
  }
});

test('a granted moderator can moderate through the flags, and nothing more', () => {
  const plain = computePermissions({ ...approved, role: 'student' });
  assert.equal(plain.canModerateCampus, false);
  assert.equal(plain.canAccessAdminPanel, false);

  const moderator = computePermissions({ ...approved, role: 'student', grants: ['moderator'] });
  assert.equal(moderator.canModerateCampus, true);
  assert.equal(moderator.canAccessAdminPanel, false);
  assert.equal(moderator.canPostDeptNotice, false);
  assert.equal(moderator.canAssignRoles, false);
  assert.equal(moderator.scope, 'faculty');
});

test('a granted office clerk can publish for the desk but not run the panel', () => {
  const clerk = computePermissions({ ...approved, role: 'student', grants: ['office_staff'] });
  assert.equal(clerk.canPostDeptNotice, true);
  assert.equal(clerk.canPostFacultyNotice, false);
  assert.equal(clerk.canAccessAdminPanel, false);

  const institution = computePermissions({ ...approved, role: 'student', grants: ['institution_admin'] });
  assert.equal(institution.canAccessAdminPanel, true);
  assert.equal(institution.canApproveStaff, true);
  assert.equal(institution.canPostGlobalNotice, false);
});

test('an unapproved account is not widened by a grant', () => {
  const pending = computePermissions({ ...approved, role: 'student', status: 'pending', grants: ['moderator'] });
  assert.equal(pending.canModerateCampus, false);
  assert.deepEqual(pending.capabilities, []);
});

test('the capability list reaches the screens through usePermissions', () => {
  const student = computePermissions({ ...approved, role: 'student' });
  assert.equal(student.scope, 'self');
  assert.ok(student.capabilities.includes('gist.post'));
  assert.equal(student.capabilities.includes('notice.publish.level'), false);

  const moderator = computePermissions({ ...approved, role: 'student', grants: ['moderator'] });
  assert.ok(moderator.capabilities.includes('reports.review'));
  assert.equal(moderator.canAccessAdminPanel, false);
});
