import type {
  AppRole,
  Membership,
  Post,
  RoleAssignment,
  Space,
  SpaceMemberRole,
  User,
  UserKind,
  UserStatus,
} from '../db/schema';

export type PermissionAction =
  | 'unit:manage'
  | 'user:import'
  | 'user:verify'
  | 'role:assign'
  | 'audit:read'
  | 'space:create'
  | 'space:manage'
  | 'membership:approve'
  | 'post:create'
  | 'post:pin'
  | 'post:delete'
  | 'notice:publish'
  | 'notice:publish_campus'
  | 'notice:acknowledge'
  | 'report:create'
  | 'report:review';

export type UnitParentLookup =
  | ReadonlyMap<string, string | null>
  | Readonly<Record<string, string | null>>;

export interface PermissionUser {
  id: string;
  kind: UserKind;
  status: UserStatus;
  departmentId: string | null;
  level: number | null;
}

export type ScopedRoleAssignment = Pick<
  RoleAssignment,
  'id' | 'role' | 'scopeUnitId' | 'scopeSpaceId' | 'startsAt' | 'endsAt'
>;

export type SpaceMembershipInfo = Pick<Membership, 'spaceId' | 'roleInSpace'>;

export interface PermissionContext {
  user: PermissionUser;
  roleAssignments: ReadonlyArray<ScopedRoleAssignment>;
  memberships?: ReadonlyArray<SpaceMembershipInfo>;
  unitParents?: UnitParentLookup;
  now?: Date;
}

export interface PermissionTarget {
  unitId?: string | null;
  space?: Pick<
    Space,
    'id' | 'kind' | 'unitId' | 'visibility' | 'postingPolicy'
  > | null;
  spaceId?: string | null;
  post?: Pick<Post, 'id' | 'spaceId' | 'authorId' | 'type'> | null;
  targetUser?: Pick<User, 'id' | 'departmentId' | 'kind'> | null;
  assignRole?: AppRole;
  campusWide?: boolean;
}

export interface PermissionDecision {
  allowed: boolean;
  reason: string;
  matchedRoleAssignmentId?: string;
  matchedRole?: AppRole;
}

export function buildUnitParentMap(
  rows: ReadonlyArray<{ id: string; parentId: string | null }>
): Map<string, string | null> {
  const map = new Map<string, string | null>();
  for (const row of rows) {
    map.set(row.id, row.parentId);
  }
  return map;
}

function getParentUnitId(
  lookup: UnitParentLookup | undefined,
  unitId: string
): string | null | undefined {
  if (!lookup) return undefined;
  if (lookup instanceof Map) {
    return lookup.get(unitId);
  }
  return (lookup as Readonly<Record<string, string | null>>)[unitId];
}

export function isUnitInSubtree(
  unitParents: UnitParentLookup | undefined,
  scopeUnitId: string | null | undefined,
  targetUnitId: string | null | undefined
): boolean {
  if (!scopeUnitId || !targetUnitId) return false;
  if (scopeUnitId === targetUnitId) return true;
  if (!unitParents) return false;

  const visited = new Set<string>([targetUnitId]);
  let current: string | null | undefined = getParentUnitId(
    unitParents,
    targetUnitId
  );

  while (current) {
    if (current === scopeUnitId) return true;
    if (visited.has(current)) break;
    visited.add(current);
    current = getParentUnitId(unitParents, current);
  }

  return false;
}

export function isAssignmentActive(
  assignment: Pick<ScopedRoleAssignment, 'startsAt' | 'endsAt'>,
  now: Date
): boolean {
  if (assignment.startsAt > now) return false;
  if (assignment.endsAt && assignment.endsAt <= now) return false;
  return true;
}

function resolveTargetSpaceId(target?: PermissionTarget): string | null {
  return target?.space?.id ?? target?.post?.spaceId ?? target?.spaceId ?? null;
}

function resolveTargetUnitId(target?: PermissionTarget): string | null {
  return (
    target?.unitId ??
    target?.space?.unitId ??
    target?.targetUser?.departmentId ??
    null
  );
}

function getSpaceMemberRole(
  ctx: PermissionContext,
  spaceId: string | null
): SpaceMemberRole | null {
  if (!spaceId || !ctx.memberships) return null;
  const found = ctx.memberships.find((m) => m.spaceId === spaceId);
  return found?.roleInSpace ?? null;
}

function matchesUnitOrSpaceScope(
  ctx: PermissionContext,
  assignment: ScopedRoleAssignment,
  target?: PermissionTarget
): boolean {
  const targetSpaceId = resolveTargetSpaceId(target);
  const targetUnitId = resolveTargetUnitId(target);

  if (assignment.scopeSpaceId) {
    return targetSpaceId !== null && assignment.scopeSpaceId === targetSpaceId;
  }

  if (assignment.scopeUnitId) {
    return isUnitInSubtree(ctx.unitParents, assignment.scopeUnitId, targetUnitId);
  }

  return false;
}

const DEAN_ASSIGNABLE_ROLES: ReadonlySet<AppRole> = new Set([
  'hod',
  'lecturer',
  'course_rep',
  'club_exec',
  'moderator',
  'student',
]);

const HOD_ASSIGNABLE_ROLES: ReadonlySet<AppRole> = new Set([
  'lecturer',
  'course_rep',
  'club_exec',
  'moderator',
  'student',
]);

function allow(
  reason: string,
  assignment?: ScopedRoleAssignment
): PermissionDecision {
  return {
    allowed: true,
    reason,
    matchedRoleAssignmentId: assignment?.id,
    matchedRole: assignment?.role,
  };
}

function deny(reason: string): PermissionDecision {
  return {
    allowed: false,
    reason,
  };
}

export function authorizeAction(
  ctx: PermissionContext,
  action: PermissionAction,
  target: PermissionTarget = {}
): PermissionDecision {
  if (ctx.user.status === 'suspended') {
    return deny('Suspended accounts cannot perform actions.');
  }

  const now = ctx.now ?? new Date();
  const activeAssignments = ctx.roleAssignments.filter((r) =>
    isAssignmentActive(r, now)
  );

  // 1. Founder: unconditional access across all actions and targets.
  const founderAssignment = activeAssignments.find((r) => r.role === 'founder');
  if (founderAssignment) {
    return allow('Founder role grants full access.', founderAssignment);
  }

  if (ctx.user.status !== 'verified') {
    if (action === 'notice:acknowledge' || action === 'report:create') {
      return allow(
        'Verified or pending users may acknowledge notices and file reports.'
      );
    }
    return deny('Account must be verified to perform this action.');
  }

  const targetSpaceId = resolveTargetSpaceId(target);
  const targetUnitId = resolveTargetUnitId(target);
  const spaceMemberRole = getSpaceMemberRole(ctx, targetSpaceId);

  if (action === 'notice:acknowledge' || action === 'report:create') {
    return allow('Verified user is permitted to perform this action.');
  }

  if (action === 'post:delete' && target.post?.authorId === ctx.user.id) {
    return allow('Authors may delete their own posts.');
  }

  // 2. ICT Admin: registry, imports, verification, space admin, non-founder role grants.
  const ictAdminAssignment = activeAssignments.find(
    (r) => r.role === 'ict_admin'
  );
  if (ictAdminAssignment) {
    if (
      action === 'unit:manage' ||
      action === 'user:import' ||
      action === 'user:verify' ||
      action === 'audit:read' ||
      action === 'space:create' ||
      action === 'space:manage' ||
      action === 'membership:approve'
    ) {
      return allow(
        'ICT Admin handles registry, imports, verification, and space administration.',
        ictAdminAssignment
      );
    }

    if (action === 'role:assign') {
      if (target.assignRole === 'founder') {
        return deny('Only a founder may assign the founder role.');
      }
      return allow(
        'ICT Admin may assign non-founder roles.',
        ictAdminAssignment
      );
    }
  }

  // 3. Management: campus-wide notices and official campus posts.
  const managementAssignment = activeAssignments.find(
    (r) => r.role === 'management'
  );
  if (managementAssignment) {
    if (
      action === 'notice:publish_campus' ||
      action === 'notice:publish' ||
      action === 'post:create' ||
      action === 'post:pin' ||
      action === 'space:create' ||
      action === 'space:manage' ||
      action === 'audit:read'
    ) {
      return allow(
        'University Management is authorized for campus-wide notices and official spaces.',
        managementAssignment
      );
    }
  }

  // 4. Dean & HOD: act within their `scopeUnitId` and descendant units.
  for (const assignment of activeAssignments) {
    if (assignment.role !== 'dean' && assignment.role !== 'hod') continue;
    if (!assignment.scopeUnitId) continue;
    if (action === 'notice:publish_campus' || target.campusWide) continue;

    const inUnitScope =
      targetUnitId !== null &&
      isUnitInSubtree(ctx.unitParents, assignment.scopeUnitId, targetUnitId);

    if (!inUnitScope) continue;

    if (
      action === 'notice:publish' ||
      action === 'post:create' ||
      action === 'post:pin' ||
      action === 'post:delete' ||
      action === 'space:create' ||
      action === 'space:manage' ||
      action === 'membership:approve' ||
      action === 'user:verify' ||
      action === 'report:review'
    ) {
      return allow(
        `${assignment.role.toUpperCase()} authorized within scoped unit tree.`,
        assignment
      );
    }

    if (action === 'role:assign' && target.assignRole) {
      const allowedSet =
        assignment.role === 'dean' ? DEAN_ASSIGNABLE_ROLES : HOD_ASSIGNABLE_ROLES;
      if (allowedSet.has(target.assignRole)) {
        return allow(
          `${assignment.role.toUpperCase()} authorized to assign ${target.assignRole} within unit tree.`,
          assignment
        );
      }
    }
  }

  // 5. Lecturer: scoped unit/course posting and academic notices.
  for (const assignment of activeAssignments) {
    if (assignment.role !== 'lecturer') continue;

    const inScope = matchesUnitOrSpaceScope(ctx, assignment, target);
    if (!inScope) continue;

    if (action === 'post:create') {
      return allow(
        'Lecturer authorized to post within scoped unit or course space.',
        assignment
      );
    }

    if (
      action === 'notice:publish' &&
      !target.campusWide &&
      (target.space?.kind === 'course' ||
        target.space?.kind === 'dept' ||
        target.space?.kind === 'cohort')
    ) {
      return allow(
        'Lecturer authorized to publish scoped academic notice.',
        assignment
      );
    }

    if (
      action === 'post:pin' &&
      assignment.scopeSpaceId &&
      assignment.scopeSpaceId === targetSpaceId
    ) {
      return allow('Lecturer authorized to pin posts in assigned space.', assignment);
    }
  }

  // 6. Course Rep: posts & pins in assigned cohort space.
  for (const assignment of activeAssignments) {
    if (assignment.role !== 'course_rep') continue;
    if (!assignment.scopeSpaceId || assignment.scopeSpaceId !== targetSpaceId) {
      continue;
    }

    if (
      action === 'post:create' ||
      action === 'post:pin' ||
      action === 'membership:approve'
    ) {
      return allow(
        'Course Rep authorized within assigned cohort space.',
        assignment
      );
    }
  }

  // 7. Club Exec & space owner/exec memberships.
  for (const assignment of activeAssignments) {
    if (assignment.role !== 'club_exec') continue;
    if (!assignment.scopeSpaceId || assignment.scopeSpaceId !== targetSpaceId) {
      continue;
    }

    if (
      action === 'post:create' ||
      action === 'post:pin' ||
      action === 'post:delete' ||
      action === 'space:manage' ||
      action === 'membership:approve'
    ) {
      return allow('Club Exec authorized within assigned space.', assignment);
    }
  }

  if (
    spaceMemberRole &&
    (spaceMemberRole === 'owner' || spaceMemberRole === 'exec') &&
    (action === 'post:create' ||
      action === 'post:pin' ||
      action === 'post:delete' ||
      action === 'membership:approve' ||
      (spaceMemberRole === 'owner' && action === 'space:manage'))
  ) {
    return allow(`Space ${spaceMemberRole} authorized in this space.`);
  }

  // 8. Moderator: scoped or global moderation.
  for (const assignment of activeAssignments) {
    if (assignment.role !== 'moderator') continue;

    const isGlobalModerator =
      !assignment.scopeUnitId && !assignment.scopeSpaceId;
    const inScope =
      isGlobalModerator || matchesUnitOrSpaceScope(ctx, assignment, target);

    if (!inScope) continue;

    if (
      action === 'report:review' ||
      action === 'post:delete' ||
      action === 'post:pin'
    ) {
      return allow('Moderator authorized within scope.', assignment);
    }
  }

  // 9. Standard member posting in `'members'` policy spaces.
  if (
    action === 'post:create' &&
    target.space?.postingPolicy === 'members' &&
    spaceMemberRole !== null
  ) {
    return allow('Active space member allowed under members posting policy.');
  }

  return deny(`User lacks sufficient scoped permissions for action "${action}".`);
}

export function canPerformAction(
  ctx: PermissionContext,
  action: PermissionAction,
  target: PermissionTarget = {}
): boolean {
  return authorizeAction(ctx, action, target).allowed;
}
