// Central permission matrix for the seven-role hierarchy in Supabase.
//
// The server remains authoritative: public.can_manage_user(),
// public.can_assign_role() and RLS enforce these rules in the database. This
// module only decides what the UI may offer, so a stale client cannot grant a
// capability the database would refuse.
//
// `usePermissions(profile)` describes the actor's capability level. Pass an
// optional `target` to scope those flags to a specific user (faculty,
// department, level or graduation year). Legacy app-role names are accepted so
// existing callers keep working while the schema rolls out.

import { useMemo } from 'react';
import { normalizeUserRole, type UserRole } from '../types';
import {
  ROLES,
  actorScope,
  capabilitiesFor,
  capabilitiesForActor,
  can as roleCan,
  isCapabilityRole,
  type Capability,
  type CapabilityRole,
  type ScopeTier as CapabilityScope,
} from './capabilities';

export type CanonicalRole = UserRole;

export interface PermissionProfile {
  role?: string | null;
  /** Exact Supabase role when the app role is a legacy alias such as `admin`. */
  dbRole?: string | null;
  /** Extra capability grants, e.g. a lecturer who also moderates. */
  grants?: readonly string[] | null;
  status?: string | null;
  faculty?: string | null;
  department?: string | null;
  level?: string | null;
  grad_year?: number | string | null;
  is_alumni?: boolean | null;
}

export type ScopeTier = 'global' | 'faculty' | 'department' | 'level';

export interface ScopedItem {
  scopeTier?: string | null;
  targetFaculty?: string | null;
  targetDepartment?: string | null;
  targetLevel?: string | null;
  /** Legacy notice mapping, accepted for older rows. */
  audienceKind?: string | null;
  audienceValue?: string | null;
  authorId?: string | null;
  authorFaculty?: string | null;
  authorDepartment?: string | null;
}

export interface Permissions {
  /** The capabilities behind these flags, for screens that explain access. */
  capabilities: Capability[];
  /** Widest reach the actor holds, grants included. */
  scope: CapabilityScope;
  canApproveStudentsAndAlumni: boolean;
  canApproveStaff: boolean;
  canAssignRoles: boolean;
  canPostGlobalNotice: boolean;
  canPostFacultyNotice: boolean;
  canPostDeptNotice: boolean;
  canEditTimetable: boolean;
  canModerateCampus: boolean;
  canAccessAdminPanel: boolean;
  /** Class reps get the verification queue only, never role assignment. */
  canAccessVerificationQueue: boolean;
  isAlumni: boolean;
}

export function normalizeRole(raw?: string | null): CanonicalRole | null {
  return normalizeUserRole(raw);
}

function sameScope(a?: string | null, b?: string | null): boolean {
  const left = (a || '').trim().toLowerCase();
  const right = (b || '').trim().toLowerCase();
  return Boolean(left && right && left === right);
}

function profileRole(profile?: PermissionProfile | null): CanonicalRole | null {
  return normalizeRole(profile?.dbRole || profile?.role);
}

function computePermissions(profile?: PermissionProfile | null, target?: PermissionProfile | null): Permissions {
  const role = profileRole(profile);
  const approved = (profile?.status || '').trim().toLowerCase() === 'approved';
  const active = Boolean(role && approved);

  const facultyMatch = !target || sameScope(profile?.faculty, target?.faculty);
  const departmentMatch = !target || sameScope(profile?.department, target?.department);
  const levelMatch =
    !target ||
    sameScope(profile?.level, target?.level) ||
    (profile?.grad_year != null &&
      target?.grad_year != null &&
      String(profile.grad_year) === String(target.grad_year));

  const classRepScoped = role === 'class_rep' && departmentMatch && levelMatch;
  const targetRole = target ? profileRole(target) : null;

  const isAlumni =
    role === 'alumni' ||
    Boolean(profile?.is_alumni) ||
    (profile?.grad_year != null && /class of/i.test(profile?.level || ''));

  const founder = active && role === 'founder';
  const facultyAdmin = active && role === 'faculty_admin' && facultyMatch;
  const deptAdmin = active && role === 'dept_admin' && departmentMatch;
  const lecturer = active && role === 'lecturer' && departmentMatch;

  // Every flag below is a named capability, checked against the role bundle in
  // config/capabilities.ts. The scope expressions stay here because only the
  // actor and target are known at call time.
  const capabilityRole = (role && role in ROLES ? role : null) as CapabilityRole | null;
  // Grant-only roles add capabilities on top of the stored role for a window.
  const grantRoles = (profile?.grants || []).filter(isCapabilityRole);
  const grantedCapabilities = new Set<Capability>(
    grantRoles.flatMap((granted) => [...capabilitiesFor(granted)])
  );
  const granted = (capability: Capability) => active && grantedCapabilities.has(capability);
  const has = (capability: Capability) =>
    active &&
    ((Boolean(capabilityRole) && roleCan(capabilityRole as CapabilityRole, capability)) ||
      grantedCapabilities.has(capability));

  const canApproveStudentsAndAlumni =
    has('users.approve.student') &&
    (founder || facultyAdmin || deptAdmin || granted('users.approve.student'));
  const canApproveStaff =
    has('users.approve.staff') && (founder || facultyAdmin || granted('users.approve.staff'));

  let canAssignRoles = false;
  if (founder) {
    canAssignRoles = !target || targetRole !== null;
  } else if (facultyAdmin) {
    canAssignRoles =
      !targetRole ||
      ['lecturer', 'dept_admin', 'class_rep', 'student', 'alumni'].includes(targetRole);
  } else if (deptAdmin) {
    canAssignRoles =
      !targetRole || ['class_rep', 'student', 'alumni'].includes(targetRole);
  }

  const postGlobalNotice = has('notice.publish.global');
  const postFacultyNotice = has('notice.publish.faculty');
  const postDeptNotice = has('notice.publish.department');
  const canEditTimetable =
    has('timetable.edit') && (role !== 'class_rep' || classRepScoped);
  const canModerateCampus =
    (has('gist.moderate') || has('chat.moderate')) &&
    (role !== 'class_rep' || classRepScoped) &&
    (role !== 'dept_admin' ? true : departmentMatch) &&
    (role !== 'faculty_admin' ? true : facultyMatch);

  return {
    capabilities: capabilitiesForActor({ role, status: profile?.status, grants: profile?.grants }),
    scope: actorScope({ role, status: profile?.status, grants: profile?.grants }),
    canApproveStudentsAndAlumni,
    canApproveStaff,
    canAssignRoles,
    canPostGlobalNotice: postGlobalNotice,
    canPostFacultyNotice:
      postFacultyNotice && (founder || facultyAdmin || granted('notice.publish.faculty')),
    canPostDeptNotice:
      postDeptNotice &&
      (founder || facultyAdmin || deptAdmin || lecturer || granted('notice.publish.department')),
    canEditTimetable,
    canModerateCampus,
    canAccessAdminPanel:
      has('admin.panel.access') && (founder || facultyAdmin || deptAdmin || granted('admin.panel.access')),
    canAccessVerificationQueue: has('users.verify.class'),
    isAlumni,
  };
}

const TIER_BY_LEGACY_KIND: Record<string, ScopeTier> = {
  school: 'global',
  global: 'global',
  university: 'global',
  faculty: 'faculty',
  department: 'department',
  level: 'level',
};

function scopedTier(item?: ScopedItem | null): ScopeTier {
  const raw = (item?.scopeTier || item?.audienceKind || 'department').trim().toLowerCase();
  return TIER_BY_LEGACY_KIND[raw] || 'department';
}

function scopedValue(
  explicit: string | null | undefined,
  legacy: string | null | undefined,
  own: string | null | undefined
): string {
  return (explicit || legacy || own || '').trim().toLowerCase();
}

function itemScope(item?: ScopedItem | null) {
  const tier = scopedTier(item);
  return {
    tier,
    faculty: scopedValue(item?.targetFaculty, tier === 'faculty' ? item?.audienceValue : null, item?.authorFaculty),
    department: scopedValue(
      item?.targetDepartment,
      tier === 'department' || tier === 'level' ? item?.audienceValue : null,
      item?.authorDepartment
    ),
    level: scopedValue(item?.targetLevel, tier === 'level' ? item?.audienceValue : null, null),
  };
}

/**
 * Mirrors public.scoped_publish_instant(): instant publish vs approval queue.
 * An optional item supplies the target faculty/department/level; without it the
 * profile's own scope is used, which is enough to describe the role's tier.
 */
export function getScopedPublishMode(
  profile?: PermissionProfile | null,
  targetTier?: string | null,
  item?: ScopedItem | null
): 'instant' | 'queue' {
  const role = profileRole(profile);
  if (!role || (profile?.status || '').trim().toLowerCase() !== 'approved') return 'queue';
  const scope = itemScope(item);
  const tier = (targetTier || scope.tier).trim().toLowerCase() as ScopeTier;
  const faculty = scope.faculty || (profile?.faculty || '').trim().toLowerCase();
  const department = scope.department || (profile?.department || '').trim().toLowerCase();
  const level = scope.level || (profile?.level || '').trim().toLowerCase();

  switch (role) {
    case 'founder':
      return 'instant';
    case 'faculty_admin':
      return ['faculty', 'department', 'level'].includes(tier) &&
        Boolean(faculty) && faculty === (profile?.faculty || '').trim().toLowerCase()
        ? 'instant'
        : 'queue';
    case 'dept_admin':
    case 'lecturer':
      return ['department', 'level'].includes(tier) &&
        Boolean(department) && department === (profile?.department || '').trim().toLowerCase()
        ? 'instant'
        : 'queue';
    case 'class_rep':
      return tier === 'level' &&
        Boolean(department) && department === (profile?.department || '').trim().toLowerCase() &&
        Boolean(level) && level === (profile?.level || '').trim().toLowerCase()
        ? 'instant'
        : 'queue';
    default:
      return 'queue';
  }
}

/** Mirrors public.can_review_scoped_item() for notices and materials alike. */
export function canReviewScopedItem(
  profile?: PermissionProfile | null,
  item?: ScopedItem | null
): boolean {
  if (!item) return false;
  return getScopedPublishMode(profile, scopedTier(item), item) === 'instant';
}

/**
 * Notice tiers the composer may offer to this role. This intentionally omits
 * students/alumni and never offers a tier broader than the role can publish.
 * The founder flag remains only as a compatibility fallback for stale clients;
 * canonical AppUser roles preserve `founder` directly.
 */
export function noticeScopeTiers(
  profile?: PermissionProfile | null,
  isFounder = false
): ScopeTier[] {
  if (!profile || (profile.status || '').trim().toLowerCase() !== 'approved') return [];
  if (isFounder || profileRole(profile) === 'founder') {
    return ['global', 'faculty', 'department', 'level'];
  }
  switch (profileRole(profile)) {
    case 'faculty_admin':
      return ['faculty', 'department', 'level'];
    case 'dept_admin':
    case 'lecturer':
      return ['department', 'level'];
    case 'class_rep':
      return ['level'];
    default:
      return [];
  }
}

export function canSubmitNotice(
  profile?: PermissionProfile | null,
  isFounder = false
): boolean {
  return noticeScopeTiers(profile, isFounder).length > 0;
}

/** Capability flags for an actor, optionally scoped to a target profile. */
export function usePermissions(
  profile?: PermissionProfile | null,
  target?: PermissionProfile | null
): Permissions {
  return useMemo(
    () => computePermissions(profile, target),
    [
      profile?.role,
      profile?.dbRole,
      profile?.status,
      profile?.faculty,
      profile?.department,
      profile?.level,
      profile?.grad_year,
      profile?.is_alumni,
      profile?.grants?.join('|'),
      target?.role,
      target?.dbRole,
      target?.status,
      target?.faculty,
      target?.department,
      target?.level,
      target?.grad_year,
      target?.is_alumni,
    ]
  );
}

export { computePermissions };