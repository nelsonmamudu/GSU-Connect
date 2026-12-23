import type { AppUser } from '../types';

/** Prototype-facing labels; these group display roles, never grant access. */
export const DIRECTORY_ROLE_FILTERS = [
  { value: 'All', label: 'Everyone' },
  { value: 'student', label: 'Students' },
  { value: 'lecturer', label: 'Lecturers' },
  { value: 'class_rep', label: 'Class reps' },
  { value: 'admins', label: 'Admins' },
] as const;

export function matchesDirectoryRole(user: Pick<AppUser, 'role'>, filter: string): boolean {
  if (filter === 'All') return true;
  if (filter === 'admins') return ['founder', 'faculty_admin', 'dept_admin'].includes(user.role);
  return user.role === filter;
}
