// The capability matrix: one place that says what each role may do and how wide
// its reach is. The server copy of this table is generated from here by
// scripts/emit-capability-seed.mjs and enforced by public.has_capability(), so
// the app and the database cannot drift: tests/capability-seed.test.ts fails as
// soon as the migration's generated block stops matching this file.
//
// A grant never changes a stored role. It adds a bundle of capabilities for a
// window and a scope, which is how a lecturer moderates for one semester or an
// office clerk answers the bursary desk without becoming an admin.

/** How wide a holder's reach is. `self` means their own account only. */
export type ScopeTier = 'self' | 'level' | 'department' | 'faculty' | 'institution' | 'global';

/** The admin-panel section a capability is filed under. */
export type CapabilityGrouping =
  | 'access'
  | 'notice'
  | 'academics'
  | 'community'
  | 'account';

export interface CapabilityDefinition {
  /** Dotted id, e.g. `notice.publish.department`. Stored as `capabilities.id`. */
  id: string;
  grouping: CapabilityGrouping;
  label: string;
}

export interface RoleDefinition {
  role: string;
  label: string;
  /** The widest scope this role can ever hold. */
  scopeTier: ScopeTier;
  /** Grant-only roles are never stored on a profile; they only arrive as grants. */
  grantOnly: boolean;
  summary: string;
}

export const CAPABILITIES = [
  { id: 'admin.panel.access', grouping: 'access', label: 'Open the admin panel' },
  { id: 'roles.view', grouping: 'access', label: 'Read the capability matrix' },
  { id: 'users.approve.student', grouping: 'access', label: 'Approve students and alumni' },
  { id: 'users.approve.staff', grouping: 'access', label: 'Approve staff' },
  { id: 'users.assign_role', grouping: 'access', label: 'Assign roles' },
  { id: 'users.suspend', grouping: 'access', label: 'Suspend an account' },
  { id: 'users.verify.class', grouping: 'access', label: 'Verify own class' },
  { id: 'insights.view', grouping: 'access', label: 'See management insights' },
  { id: 'notice.publish.global', grouping: 'notice', label: 'Publish campus-wide notices' },
  { id: 'notice.publish.faculty', grouping: 'notice', label: 'Publish faculty notices' },
  { id: 'notice.publish.department', grouping: 'notice', label: 'Publish department notices' },
  { id: 'notice.publish.level', grouping: 'notice', label: 'Publish class notices' },
  { id: 'notice.review', grouping: 'notice', label: 'Review notice submissions' },
  { id: 'notice.acknowledge.stats', grouping: 'notice', label: 'Read acknowledge rates' },
  { id: 'timetable.edit', grouping: 'academics', label: 'Edit the timetable' },
  { id: 'materials.publish', grouping: 'academics', label: 'Publish study materials' },
  { id: 'materials.review', grouping: 'academics', label: 'Review materials' },
  { id: 'gpa.export', grouping: 'academics', label: 'Export results' },
  { id: 'radar.update', grouping: 'community', label: 'Update class radar' },
  { id: 'gist.post', grouping: 'community', label: 'Post to Gist' },
  { id: 'gist.moderate', grouping: 'community', label: 'Moderate Gist' },
  { id: 'chat.create.group', grouping: 'community', label: 'Create a group chat' },
  { id: 'chat.moderate', grouping: 'community', label: 'Moderate chats' },
  { id: 'reports.review', grouping: 'community', label: 'Work the report queue' },
  { id: 'page.publish', grouping: 'community', label: 'Publish to a page' },
  { id: 'desk.answer', grouping: 'community', label: 'Answer the service desk' },
  { id: 'market.list', grouping: 'community', label: 'List in the marketplace' },
  { id: 'account.export', grouping: 'account', label: 'Export own data' },
  { id: 'account.delete', grouping: 'account', label: 'Delete own account' },
] as const satisfies readonly CapabilityDefinition[];

export type CapabilityId = (typeof CAPABILITIES)[number]['id'];

export const ROLES = [
  {
    role: 'founder',
    label: 'Founder',
    scopeTier: 'global',
    grantOnly: false,
    summary: 'Owns the platform: every queue, every scope, every setting.',
  },
  {
    role: 'institution_admin',
    label: 'Institution admin',
    scopeTier: 'institution',
    grantOnly: true,
    summary: 'Runs one institution end to end, including staff approvals.',
  },
  {
    role: 'faculty_admin',
    label: 'Faculty admin',
    scopeTier: 'faculty',
    grantOnly: false,
    summary: 'Approves people and publishes inside one faculty.',
  },
  {
    role: 'dept_admin',
    label: 'Department admin',
    scopeTier: 'department',
    grantOnly: false,
    summary: 'Runs a department: approvals, timetable and notices.',
  },
  {
    role: 'lecturer',
    label: 'Lecturer',
    scopeTier: 'department',
    grantOnly: false,
    summary: 'Teaches: publishes materials and moves the timetable.',
  },
  {
    role: 'class_rep',
    label: 'Class rep',
    scopeTier: 'level',
    grantOnly: false,
    summary: 'Speaks for one class and verifies its members.',
  },
  {
    role: 'student',
    label: 'Student',
    scopeTier: 'self',
    grantOnly: false,
    summary: 'Reads, talks and posts to Gist. Nothing official.',
  },
  {
    role: 'alumni',
    label: 'Alumni',
    scopeTier: 'self',
    grantOnly: false,
    summary: 'Keeps the community and the alumni lane, no campus authority.',
  },
  {
    role: 'moderator',
    label: 'Moderator',
    scopeTier: 'faculty',
    grantOnly: true,
    summary: 'Trust and safety: works reports, hides harm, never edits roles.',
  },
  {
    role: 'office_staff',
    label: 'Office / unit staff',
    scopeTier: 'department',
    grantOnly: true,
    summary: 'Answers the desk and speaks for one office page.',
  },
  {
    role: 'org_lead',
    label: 'Society lead',
    scopeTier: 'department',
    grantOnly: true,
    summary: 'Runs a society page and its group chat.',
  },
  {
    role: 'applicant',
    label: 'Applicant',
    scopeTier: 'self',
    grantOnly: false,
    summary: 'Signed up but not approved yet: can read, cannot post.',
  },
] as const satisfies readonly RoleDefinition[];

export type CapabilityRole = (typeof ROLES)[number]['role'];

// Order matters only for the generated SQL: roles, capabilities and each role's
// capabilities keep this order, so regenerating the seed block is a clean diff
// instead of a reshuffle.
export const ROLE_CAPABILITIES: Readonly<Record<CapabilityRole, readonly CapabilityId[]>> = {
  founder: [
    'admin.panel.access',
    'roles.view',
    'users.approve.student',
    'users.approve.staff',
    'users.assign_role',
    'users.suspend',
    'users.verify.class',
    'insights.view',
    'notice.publish.global',
    'notice.publish.faculty',
    'notice.publish.department',
    'notice.publish.level',
    'notice.review',
    'notice.acknowledge.stats',
    'timetable.edit',
    'materials.publish',
    'materials.review',
    'gpa.export',
    'radar.update',
    'gist.post',
    'gist.moderate',
    'chat.create.group',
    'chat.moderate',
    'reports.review',
    'page.publish',
    'desk.answer',
    'market.list',
    'account.export',
    'account.delete',
  ],
  institution_admin: [
    'admin.panel.access',
    'roles.view',
    'users.approve.student',
    'users.approve.staff',
    'users.assign_role',
    'users.suspend',
    'users.verify.class',
    'insights.view',
    'notice.publish.faculty',
    'notice.publish.department',
    'notice.publish.level',
    'notice.review',
    'notice.acknowledge.stats',
    'timetable.edit',
    'materials.publish',
    'materials.review',
    'gpa.export',
    'radar.update',
    'gist.post',
    'gist.moderate',
    'chat.create.group',
    'chat.moderate',
    'reports.review',
    'page.publish',
    'desk.answer',
    'market.list',
    'account.export',
    'account.delete',
  ],
  faculty_admin: [
    'gist.post',
    'chat.create.group',
    'account.export',
    'account.delete',
    'notice.publish.department',
    'notice.publish.level',
    'notice.review',
    'notice.acknowledge.stats',
    'timetable.edit',
    'materials.publish',
    'materials.review',
    'gist.moderate',
    'chat.moderate',
    'admin.panel.access',
    'roles.view',
    'insights.view',
    'users.approve.student',
    'users.approve.staff',
    'users.assign_role',
    'users.suspend',
    'notice.publish.faculty',
    'reports.review',
    'page.publish',
  ],
  dept_admin: [
    'gist.post',
    'chat.create.group',
    'account.export',
    'account.delete',
    'notice.publish.department',
    'notice.publish.level',
    'notice.review',
    'notice.acknowledge.stats',
    'timetable.edit',
    'materials.publish',
    'materials.review',
    'gist.moderate',
    'chat.moderate',
    'admin.panel.access',
    'roles.view',
    'insights.view',
    'users.approve.student',
    'users.assign_role',
    'users.suspend',
    'reports.review',
    'page.publish',
  ],
  lecturer: [
    'gist.post',
    'chat.create.group',
    'account.export',
    'account.delete',
    'notice.publish.department',
    'notice.publish.level',
    'notice.review',
    'notice.acknowledge.stats',
    'timetable.edit',
    'materials.publish',
    'materials.review',
    'gist.moderate',
    'chat.moderate',
  ],
  class_rep: [
    'gist.post',
    'chat.create.group',
    'account.export',
    'account.delete',
    'notice.publish.level',
    'notice.review',
    'notice.acknowledge.stats',
    'timetable.edit',
    'materials.publish',
    'users.verify.class',
    'radar.update',
    'market.list',
    'gist.moderate',
    'chat.moderate',
  ],
  student: [
    'gist.post',
    'chat.create.group',
    'account.export',
    'account.delete',
    'market.list',
    'gpa.export',
  ],
  alumni: [
    'gist.post',
    'chat.create.group',
    'account.export',
    'account.delete',
    'market.list',
    'gpa.export',
  ],
  moderator: [
    'gist.post',
    'chat.create.group',
    'account.export',
    'account.delete',
    'reports.review',
    'gist.moderate',
    'chat.moderate',
    'notice.review',
  ],
  office_staff: [
    'gist.post',
    'chat.create.group',
    'account.export',
    'account.delete',
    'page.publish',
    'desk.answer',
    'notice.publish.department',
    'notice.acknowledge.stats',
  ],
  org_lead: [
    'gist.post',
    'chat.create.group',
    'account.export',
    'account.delete',
    'page.publish',
    'market.list',
  ],
  applicant: [],
};

/** Roles that exist only as a grant; the database refuses them as a stored role. */
export const GRANT_ONLY_ROLES: readonly CapabilityRole[] = ROLES.filter((entry) => entry.grantOnly).map(
  (entry) => entry.role
);

/** Roles that exist only to describe a state: `applicant` is a pending signup,
 *  never stored on a profile and never granted. effective_roles() returns
 *  nothing for an unapproved account, so this row carries no authority. */
export const CATALOG_ONLY_ROLES: readonly CapabilityRole[] = ['applicant'];

/** Capability ids a stored role holds, before any grant. */
export function capabilitiesForRole(role: string | null | undefined): readonly CapabilityId[] {
  const key = (role || '').trim().toLowerCase();
  return (ROLE_CAPABILITIES as Record<string, readonly CapabilityId[]>)[key] ?? [];
}

/** Does a stored role hold this capability? Scope and grants are not considered. */
export function roleGrantsCapability(
  role: string | null | undefined,
  capability: string | null | undefined
): boolean {
  const wanted = (capability || '').trim().toLowerCase();
  if (!wanted) return false;
  return capabilitiesForRole(role).includes(wanted as CapabilityId);
}

/** The widest scope a role can hold. Unknown roles resolve to `self`. */
export function roleScopeTier(role: string | null | undefined): ScopeTier {
  const key = (role || '').trim().toLowerCase();
  return ROLES.find((entry) => entry.role === key)?.scopeTier ?? 'self';
}
