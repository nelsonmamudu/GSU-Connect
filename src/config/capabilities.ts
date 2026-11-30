// The capability model: twelve roles, one matrix, one source of truth.
//
// Blueprint rule: nothing in the app should ask `role === 'lecturer'`. It asks
// `can('notice.publish.department', scope)`. Roles are just bundles of
// capabilities, and a grant can add one bundle to a person without changing
// their stored role (a lecturer who moderates, an office clerk who answers the
// bursary desk).
//
// This module is the UI's copy of the model. The database still decides: RLS
// and public.can_*() remain authoritative, so a stale client cannot grant what
// the server would refuse.

import { normalizeUserRole, type UserRole } from '../types';

/** How wide a role's authority reaches. Ordered narrow → wide. */
export type ScopeTier = 'self' | 'level' | 'department' | 'faculty' | 'institution' | 'global';

export const SCOPE_ORDER: readonly ScopeTier[] = [
  'self',
  'level',
  'department',
  'faculty',
  'institution',
  'global',
];

export const SCOPE_LABELS: Record<ScopeTier, string> = {
  self: 'Own account',
  level: 'Own class',
  department: 'Own department',
  faculty: 'Own faculty',
  institution: 'Whole institution',
  global: 'Every campus',
};

/** Every capability the app knows how to check, grouped by the job it serves. */
export const CAPABILITY_GROUPS = [
  { id: 'access', label: 'Access' },
  { id: 'notice', label: 'Notices' },
  { id: 'academics', label: 'Academics' },
  { id: 'community', label: 'Community' },
  { id: 'account', label: 'Account' },
] as const;

export type CapabilityGroup = (typeof CAPABILITY_GROUPS)[number]['id'];

export const CAPABILITIES = [
  { id: 'admin.panel.access', group: 'access', label: 'Open the admin panel', hint: 'See the queues and settings behind the app' },
  { id: 'roles.view', group: 'access', label: 'Read the capability matrix', hint: 'See what every role can do' },
  { id: 'users.approve.student', group: 'access', label: 'Approve students and alumni', hint: 'Clear identity checks in scope' },
  { id: 'users.approve.staff', group: 'access', label: 'Approve staff', hint: 'Admit lecturers and admins' },
  { id: 'users.assign_role', group: 'access', label: 'Assign roles', hint: 'Never above their own level' },
  { id: 'users.suspend', group: 'access', label: 'Suspend an account', hint: 'Block access without deleting data' },
  { id: 'users.verify.class', group: 'access', label: 'Verify own class', hint: 'Confirm classmates for the roster' },
  { id: 'insights.view', group: 'access', label: 'See management insights', hint: 'Read rates, growth and queue health' },

  { id: 'notice.publish.global', group: 'notice', label: 'Publish campus-wide notices', hint: 'Every approved account sees it' },
  { id: 'notice.publish.faculty', group: 'notice', label: 'Publish faculty notices', hint: 'Scoped to one faculty' },
  { id: 'notice.publish.department', group: 'notice', label: 'Publish department notices', hint: 'Scoped to one department' },
  { id: 'notice.publish.level', group: 'notice', label: 'Publish class notices', hint: 'Scoped to one level' },
  { id: 'notice.review', group: 'notice', label: 'Review notice submissions', hint: 'Approve or return queued notices' },
  { id: 'notice.acknowledge.stats', group: 'notice', label: 'Read acknowledge rates', hint: 'Who has seen a notice, by cohort' },

  { id: 'timetable.edit', group: 'academics', label: 'Edit the timetable', hint: 'Change rooms, times and venues' },
  { id: 'materials.publish', group: 'academics', label: 'Publish study materials', hint: 'Past questions, slides, handouts' },
  { id: 'materials.review', group: 'academics', label: 'Review materials', hint: 'Approve uploads before they go live' },
  { id: 'gpa.export', group: 'academics', label: 'Export results', hint: 'Download a GPA record' },

  { id: 'radar.update', group: 'community', label: 'Update class radar', hint: 'Mark a lecture moved or cancelled' },
  { id: 'gist.post', group: 'community', label: 'Post to Gist', hint: 'Anonymous to students, attributable to moderators' },
  { id: 'gist.moderate', group: 'community', label: 'Moderate Gist', hint: 'Hide posts and apply the strike ladder' },
  { id: 'chat.create.group', group: 'community', label: 'Create a group chat', hint: 'Class, department or invited' },
  { id: 'chat.moderate', group: 'community', label: 'Moderate chats', hint: 'Remove messages and mute members' },
  { id: 'reports.review', group: 'community', label: 'Work the report queue', hint: 'Hide first, then decide' },
  { id: 'page.publish', group: 'community', label: 'Publish to a page', hint: 'Office, unit or society page' },
  { id: 'desk.answer', group: 'community', label: 'Answer the service desk', hint: 'Reply to tickets from students' },
  { id: 'market.list', group: 'community', label: 'List in the marketplace', hint: 'Post an item for sale' },

  { id: 'account.export', group: 'account', label: 'Export own data', hint: 'Download everything the account holds' },
  { id: 'account.delete', group: 'account', label: 'Delete own account', hint: 'Leave and remove the profile' },
] as const;

export type Capability = (typeof CAPABILITIES)[number]['id'];

export const CAPABILITY_LABELS: Record<Capability, string> = Object.fromEntries(
  CAPABILITIES.map((c) => [c.id, c.label])
) as Record<Capability, string>;

const ALL_CAPABILITIES: readonly Capability[] = CAPABILITIES.map((c) => c.id);

/* ------------------------------------------------------------------ */
/* The twelve roles                                                    */
/* ------------------------------------------------------------------ */

export const CAPABILITY_ROLES = [
  'founder',
  'institution_admin',
  'faculty_admin',
  'dept_admin',
  'lecturer',
  'class_rep',
  'student',
  'alumni',
  'moderator',
  'office_staff',
  'org_lead',
  'applicant',
] as const;

export type CapabilityRole = (typeof CAPABILITY_ROLES)[number];

export interface RoleCard {
  id: CapabilityRole;
  label: string;
  /** One line a student would understand. */
  summary: string;
  scope: ScopeTier;
  /** Comes from a grant rather than the stored role, so one person can hold it. */
  grantOnly: boolean;
  /** Stored role this maps to, or null for a pure grant / account state. */
  dbRole: UserRole | null;
  capabilities: readonly Capability[];
}

const COMMUNITY_BASELINE: readonly Capability[] = [
  'gist.post',
  'chat.create.group',
  'account.export',
  'account.delete',
];

const PUBLISHING_STAFF: readonly Capability[] = [
  ...COMMUNITY_BASELINE,
  'notice.publish.department',
  'notice.publish.level',
  'notice.review',
  'notice.acknowledge.stats',
  'timetable.edit',
  'materials.publish',
  'materials.review',
  // Scoped moderation of their own department space.
  'gist.moderate',
  'chat.moderate',
];

export const ROLES: Record<CapabilityRole, RoleCard> = {
  founder: {
    id: 'founder',
    label: 'Founder',
    summary: 'Owns the platform: every queue, every scope, every setting.',
    scope: 'global',
    grantOnly: false,
    dbRole: 'founder',
    capabilities: ALL_CAPABILITIES,
  },
  institution_admin: {
    id: 'institution_admin',
    label: 'Institution admin',
    summary: 'Runs one institution end to end, including staff approvals.',
    scope: 'institution',
    grantOnly: true,
    dbRole: null,
    // Everything except platform-wide notices: that stays with the founder, so
    // one campus cannot speak for the others.
    capabilities: ALL_CAPABILITIES.filter((c) => c !== 'notice.publish.global'),
  },
  faculty_admin: {
    id: 'faculty_admin',
    label: 'Faculty admin',
    summary: 'Approves people and publishes inside one faculty.',
    scope: 'faculty',
    grantOnly: false,
    dbRole: 'faculty_admin',
    capabilities: [
      ...PUBLISHING_STAFF,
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
  },
  dept_admin: {
    id: 'dept_admin',
    label: 'Department admin',
    summary: 'Runs a department: approvals, timetable and notices.',
    scope: 'department',
    grantOnly: false,
    dbRole: 'dept_admin',
    capabilities: [
      ...PUBLISHING_STAFF,
      'admin.panel.access',
      'roles.view',
      'insights.view',
      'users.approve.student',
      'users.assign_role',
      'users.suspend',
      'reports.review',
      'page.publish',
    ],
  },
  lecturer: {
    id: 'lecturer',
    label: 'Lecturer',
    summary: 'Teaches: publishes materials and moves the timetable.',
    scope: 'department',
    grantOnly: false,
    dbRole: 'lecturer',
    capabilities: PUBLISHING_STAFF,
  },
  class_rep: {
    id: 'class_rep',
    label: 'Class rep',
    summary: 'Speaks for one class and verifies its members.',
    scope: 'level',
    grantOnly: false,
    dbRole: 'class_rep',
    capabilities: [
      ...COMMUNITY_BASELINE,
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
  },
  student: {
    id: 'student',
    label: 'Student',
    summary: 'Reads, talks and posts to Gist. Nothing official.',
    scope: 'self',
    grantOnly: false,
    dbRole: 'student',
    capabilities: [...COMMUNITY_BASELINE, 'market.list', 'gpa.export'],
  },
  alumni: {
    id: 'alumni',
    label: 'Alumni',
    summary: 'Keeps the community and the alumni lane, no campus authority.',
    scope: 'self',
    grantOnly: false,
    dbRole: 'alumni',
    capabilities: [...COMMUNITY_BASELINE, 'market.list', 'gpa.export'],
  },
  moderator: {
    id: 'moderator',
    label: 'Moderator',
    summary: 'Trust and safety: works reports, hides harm, never edits roles.',
    scope: 'faculty',
    grantOnly: true,
    dbRole: null,
    capabilities: [
      ...COMMUNITY_BASELINE,
      'reports.review',
      'gist.moderate',
      'chat.moderate',
      'notice.review',
    ],
  },
  office_staff: {
    id: 'office_staff',
    label: 'Office / unit staff',
    summary: 'Answers the desk and speaks for one office page.',
    scope: 'department',
    grantOnly: true,
    dbRole: null,
    capabilities: [
      ...COMMUNITY_BASELINE,
      'page.publish',
      'desk.answer',
      'notice.publish.department',
      'notice.acknowledge.stats',
    ],
  },
  org_lead: {
    id: 'org_lead',
    label: 'Society lead',
    summary: 'Runs a society page and its group chat.',
    scope: 'department',
    grantOnly: true,
    dbRole: null,
    capabilities: [...COMMUNITY_BASELINE, 'page.publish', 'market.list'],
  },
  applicant: {
    id: 'applicant',
    label: 'Applicant',
    summary: 'Signed up but not approved yet: can read, cannot post.',
    scope: 'self',
    grantOnly: false,
    dbRole: null,
    capabilities: [],
  },
};

/* ------------------------------------------------------------------ */
/* Lookups                                                             */
/* ------------------------------------------------------------------ */

export function isCapabilityRole(value?: string | null): value is CapabilityRole {
  return Boolean(value && (CAPABILITY_ROLES as readonly string[]).includes(value));
}

/** Capabilities a role carries before any grant. */
export function capabilitiesFor(role: CapabilityRole): readonly Capability[] {
  return ROLES[role].capabilities;
}

/** True when a role lists the same capability twice; the SQL seed would drop it. */
export function roleHasDuplicateCapabilities(role: CapabilityRole): boolean {
  return new Set(ROLES[role].capabilities).size !== ROLES[role].capabilities.length;
}

export function can(role: CapabilityRole, capability: Capability): boolean {
  return ROLES[role].capabilities.includes(capability);
}

/**
 * Roles a person actually holds: their stored role plus any extra grants.
 * `applicant` wins while the account is unapproved, because the trust backbone
 * must not leak publishing rights to a pending sign-up.
 */
export interface CapabilityActor {
  role?: string | null;
  status?: string | null;
  grants?: readonly string[] | null;
}

export function rolesForActor(actor?: CapabilityActor | null): CapabilityRole[] {
  const status = (actor?.status || '').trim().toLowerCase();
  if (status && status !== 'approved') return ['applicant'];

  const stored = normalizeUserRole(actor?.role) as CapabilityRole | null;
  const roles: CapabilityRole[] = stored && isCapabilityRole(stored) ? [stored] : ['student'];

  for (const grant of actor?.grants || []) {
    const key = (grant || '').trim().toLowerCase();
    if (isCapabilityRole(key) && !roles.includes(key)) roles.push(key);
  }
  return roles;
}

/** Union of every capability the actor holds, grants included. */
export function capabilitiesForActor(actor?: CapabilityActor | null): Capability[] {
  const held = new Set<Capability>();
  for (const role of rolesForActor(actor)) {
    for (const capability of capabilitiesFor(role)) held.add(capability);
  }
  return ALL_CAPABILITIES.filter((capability) => held.has(capability));
}

export function actorCan(actor: CapabilityActor | null | undefined, capability: Capability): boolean {
  return capabilitiesForActor(actor).includes(capability);
}

/** The widest scope the actor's roles reach, used to explain the model in UI. */
export function actorScope(actor?: CapabilityActor | null): ScopeTier {
  const roles = rolesForActor(actor);
  return roles.reduce<ScopeTier>(
    (widest, role) =>
      SCOPE_ORDER.indexOf(ROLES[role].scope) > SCOPE_ORDER.indexOf(widest) ? ROLES[role].scope : widest,
    'self'
  );
}

/** Human summary for a set of capabilities, e.g. "Notice · Academics · Moderation". */
export function capabilitySummary(capabilities: readonly Capability[]): string {
  if (!capabilities.length) return 'Read only';
  return CAPABILITY_GROUPS.filter((group) =>
    capabilities.some((capability) => CAPABILITIES.find((c) => c.id === capability)?.group === group.id)
  )
    .map((group) => group.label)
    .join(' · ');
}
