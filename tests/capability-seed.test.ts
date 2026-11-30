// The database catalog and the app matrix must be one list. This test renders
// the seed block from src/config/capabilities.ts and compares it with what is
// committed in the migration, so a row added in one place and not the other
// fails here instead of in production. Local only: no database, no network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CAPABILITIES,
  ROLES,
  ROLE_CAPABILITIES,
  GRANT_ONLY_ROLES,
  CATALOG_ONLY_ROLES,
  capabilitiesForRole,
  roleGrantsCapability,
  roleScopeTier,
} from '../src/config/capabilities';
import {
  MIGRATION_PATH,
  renderSeedBlock,
  replaceSeedBlock,
  matrixPairs,
} from '../scripts/emit-capability-seed.mjs';

const migration = readFileSync(MIGRATION_PATH, 'utf8');

test('the migration carries the block this matrix generates', () => {
  assert.equal(
    replaceSeedBlock(migration),
    migration,
    'capability seed block is stale: run npm run emit:capability-seed'
  );
});

test('the generated block is what sits between the markers', () => {
  const start = migration.indexOf('-- BEGIN GENERATED MATRIX');
  const end = migration.indexOf('-- END GENERATED MATRIX');
  assert.ok(start > 0 && end > start);
  assert.equal(migration.slice(start, end + '-- END GENERATED MATRIX'.length), renderSeedBlock());
});

test('the matrix is internally consistent', () => {
  const roleNames = ROLES.map((role) => role.role);
  assert.equal(new Set(roleNames).size, roleNames.length, 'duplicate role in ROLES');

  const capabilityIds = CAPABILITIES.map((capability) => capability.id);
  assert.equal(new Set(capabilityIds).size, capabilityIds.length, 'duplicate capability id');
  // Every role names itself once, and every listed capability exists.
  for (const role of ROLES) {
    const held = ROLE_CAPABILITIES[role.role];
    assert.ok(Array.isArray(held), `no matrix row for ${role.role}`);
    assert.equal(new Set(held).size, held.length, `${role.role} lists a capability twice`);
    for (const capability of held) {
      assert.ok(capabilityIds.includes(capability), `${role.role} holds unknown ${capability}`);
    }
  }

  // The pair list is exactly the matrix, with no row repeated.
  const pairs = matrixPairs();
  const keys = pairs.map((pair) => `${pair.role}/${pair.capability}`);
  assert.equal(new Set(keys).size, keys.length, 'duplicate matrix pair');
  assert.equal(
    pairs.length,
    Object.values(ROLE_CAPABILITIES).reduce((sum, held) => sum + held.length, 0)
  );
});

test('stored roles keep the app-role vocabulary, and grant-only roles are separate', () => {
  // profiles.role is constrained to these seven; a capability role outside the
  // list must be grant-only, or it could never be stored.
  const storedRoles = [
    'founder',
    'faculty_admin',
    'lecturer',
    'dept_admin',
    'class_rep',
    'student',
    'alumni',
  ];
  // profiles.role's CHECK constraint is the seven names below; every one must
  // exist in the catalog or effective_roles() would silently return nothing.
  const roleNames: string[] = ROLES.map((role) => role.role);
  for (const role of storedRoles) {
    assert.ok(roleNames.includes(role), `${role} missing from ROLES`);
  }
  for (const role of ROLES) {
    if (storedRoles.includes(role.role)) {
      assert.equal(role.grantOnly, false, `${role.role} is stored, so it cannot be grant-only`);
      continue;
    }
    // Anything else is either handed out as a grant or purely descriptive.
    assert.ok(
      role.grantOnly || CATALOG_ONLY_ROLES.includes(role.role),
      `${role.role} is neither storable, grantable, nor catalog-only`
    );
  }
  assert.deepEqual([...CATALOG_ONLY_ROLES], ['applicant']);
  assert.deepEqual([...GRANT_ONLY_ROLES].sort(), [
    'institution_admin',
    'moderator',
    'office_staff',
    'org_lead',
  ]);
});

test('the helpers answer the way the server does', () => {
  assert.equal(roleGrantsCapability('founder', 'notice.publish.global'), true);
  assert.equal(roleGrantsCapability('student', 'notice.publish.global'), false);
  assert.equal(roleGrantsCapability(' STUDENT ', 'GIST.POST'), true, 'case and padding are ignored');
  assert.equal(roleGrantsCapability(null, 'gist.post'), false);
  assert.equal(roleGrantsCapability('student', ''), false);

  assert.deepEqual(capabilitiesForRole('moderator'), [...ROLE_CAPABILITIES.moderator]);
  assert.deepEqual(capabilitiesForRole('not-a-role'), []);

  assert.equal(roleScopeTier('founder'), 'global');
  assert.equal(roleScopeTier('faculty_admin'), 'faculty');
  assert.equal(roleScopeTier('moderator'), 'faculty');
  assert.equal(roleScopeTier('unknown'), 'self');
});
