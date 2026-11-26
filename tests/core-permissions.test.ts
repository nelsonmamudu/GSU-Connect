import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  canSubmitNotice,
  getScopedPublishMode,
  noticeScopeTiers,
} from '../src/config/permissions';
import { usesB2MediaStorage } from '../src/lib/mediaStorage';
import { formatCompactLevelLabel } from '../src/types';

const approved = {
  status: 'approved',
  faculty: 'Science',
  department: 'Computer Science',
  level: '200',
};

test('notice composer is hidden from students, alumni and unapproved accounts', () => {
  assert.equal(canSubmitNotice({ ...approved, role: 'student' }), false);
  assert.equal(canSubmitNotice({ ...approved, role: 'alumni' }), false);
  assert.equal(canSubmitNotice({ ...approved, role: 'lecturer', status: 'pending' }), false);
  assert.deepEqual(noticeScopeTiers({ ...approved, role: 'student' }), []);
});

test('notice composer offers the exact tiers for every database role', () => {
  // App roles are deliberately lossy (`founder` and `faculty_admin` both become
  // `admin`), so the exact dbRole must win when it is available.
  assert.deepEqual(
    noticeScopeTiers({ ...approved, role: 'admin', dbRole: 'founder' }),
    ['global', 'faculty', 'department', 'level']
  );
  assert.deepEqual(
    noticeScopeTiers({ ...approved, role: 'admin', dbRole: 'faculty_admin' }),
    ['faculty', 'department', 'level']
  );
  assert.deepEqual(
    noticeScopeTiers({ ...approved, role: 'deptHelper', dbRole: 'dept_admin' }),
    ['department', 'level']
  );
  assert.deepEqual(
    noticeScopeTiers({ ...approved, role: 'lecturer', dbRole: 'lecturer' }),
    ['department', 'level']
  );
  assert.deepEqual(
    noticeScopeTiers({ ...approved, role: 'classRep', dbRole: 'class_rep' }),
    ['level']
  );
});

test('founder tiers publish instantly even though the legacy app role is admin', () => {
  const founder = { ...approved, role: 'admin', dbRole: 'founder' };
  for (const tier of ['global', 'faculty', 'department', 'level'] as const) {
    assert.equal(
      getScopedPublishMode(founder, tier, {
        scopeTier: tier,
        targetFaculty: approved.faculty,
        targetDepartment: approved.department,
        targetLevel: approved.level,
      }),
      'instant',
      tier
    );
  }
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

test('avatars avoid browser-to-B2 PUTs while other CDN media remains routed', () => {
  assert.equal(usesB2MediaStorage('avatars'), false);
  assert.equal(usesB2MediaStorage('chat-media'), true);
  assert.equal(usesB2MediaStorage('resources'), true);
  assert.equal(usesB2MediaStorage('notice-attachments'), false);
});

test('profile and notice uploads use native-safe Supabase buckets', () => {
  const service = readFileSync(new URL('../src/services/supabaseService.ts', import.meta.url), 'utf8');
  assert.match(service, /uploadToStorageBucket\('avatars'/);
  assert.match(service, /uploadToStorageBucket\('notice-attachments'/);
  assert.match(service, /getPublicStorageUrl\('notice-attachments'/);
});

test('campus named-post label does not append L to a graduation cohort', () => {
  assert.equal(formatCompactLevelLabel('Class of 2026'), 'Class of 2026');
  assert.equal(formatCompactLevelLabel('200'), '200L');

  const campus = readFileSync(new URL('../src/components/ConfessionsView.tsx', import.meta.url), 'utf8');
  assert.match(campus, /hasFounderAccess && isAnonymous/);
});
