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

test('notice composer offers the exact tiers for every canonical role', () => {
  assert.deepEqual(
    noticeScopeTiers({ ...approved, role: 'founder', dbRole: 'founder' }),
    ['global', 'faculty', 'department', 'level']
  );
  assert.deepEqual(
    noticeScopeTiers({ ...approved, role: 'faculty_admin', dbRole: 'faculty_admin' }),
    ['faculty', 'department', 'level']
  );
  assert.deepEqual(
    noticeScopeTiers({ ...approved, role: 'dept_admin', dbRole: 'dept_admin' }),
    ['department', 'level']
  );
  assert.deepEqual(
    noticeScopeTiers({ ...approved, role: 'lecturer', dbRole: 'lecturer' }),
    ['department', 'level']
  );
  assert.deepEqual(
    noticeScopeTiers({ ...approved, role: 'class_rep', dbRole: 'class_rep' }),
    ['level']
  );
});

test('founder tiers publish instantly with the canonical founder role', () => {
  const founder = { ...approved, role: 'founder', dbRole: 'founder' };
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

test('avatars, chat media and resources route through B2 while notice attachments stay on Supabase', () => {
  assert.equal(usesB2MediaStorage('avatars'), true);
  assert.equal(usesB2MediaStorage('chat-media'), true);
  assert.equal(usesB2MediaStorage('resources'), true);
  assert.equal(usesB2MediaStorage('notice-attachments'), false);
});

test('profile and notice uploads route through their storage helpers', () => {
  const service = readFileSync(new URL('../src/services/supabaseService.ts', import.meta.url), 'utf8');
  assert.match(service, /uploadToStorageBucket\(\s*'avatars'/);
  assert.match(service, /uploadToStorageBucket\('notice-attachments'/);
  // Notice attachments are private: both stored object paths and legacy public
  // URLs resolve through noticeAttachmentUrlForDisplay to a short-lived signed
  // link, never a public bucket URL.
  assert.match(service, /export async function noticeAttachmentUrlForDisplay/);
  assert.match(service, /extractPublicUrlObjectPath\(value, 'notice-attachments'\)/);
  assert.match(service, /signPrivateObject\('notice-attachments', objectPath\)/);
  assert.doesNotMatch(service, /getPublicStorageUrl\('notice-attachments'/);
});

test('campus named-post label does not append L to a graduation cohort', () => {
  assert.equal(formatCompactLevelLabel('Class of 2026'), 'Class of 2026');
  assert.equal(formatCompactLevelLabel('200'), '200L');

  const campus = readFileSync(new URL('../src/components/ConfessionsView.tsx', import.meta.url), 'utf8');
  // The author label stays behind privileged access, now expressed as a capability
  // (founder, admin panel or gist.moderate) rather than a role-name comparison.
  assert.match(campus, /canUnmaskAuthor && isAnonymous/);
});
