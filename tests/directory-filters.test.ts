import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIRECTORY_ROLE_FILTERS, matchesDirectoryRole } from '../src/lib/directoryFilters';
import { USER_ROLES } from '../src/types';

test('directory roles use the source labels without conflating lecturers and admins', () => {
  assert.deepEqual(DIRECTORY_ROLE_FILTERS.map(option => option.label), ['Everyone', 'Students', 'Lecturers', 'Class reps', 'Admins']);
  for (const role of USER_ROLES) {
    assert.equal(matchesDirectoryRole({role}, 'All'), true);
    assert.equal(matchesDirectoryRole({role}, 'lecturer'), role === 'lecturer');
    assert.equal(matchesDirectoryRole({role}, 'student'), role === 'student');
    assert.equal(matchesDirectoryRole({role}, 'class_rep'), role === 'class_rep');
    assert.equal(matchesDirectoryRole({role}, 'admins'), ['founder','faculty_admin','dept_admin'].includes(role));
  }
  assert.equal(matchesDirectoryRole({role:'student'}, 'invented'), false);
});
