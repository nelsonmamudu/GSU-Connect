import { createServerClient } from '@supabase/ssr';
import { eq } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { db, memberships, roleAssignments, units, users } from '@/db';
import type { AppRole } from '@/db/schema';
import {
  buildUnitParentMap,
  type PermissionContext,
  type PermissionUser,
  type ScopedRoleAssignment,
  type SpaceMembershipInfo,
} from '@/lib/permissions';

export interface ReadySession {
  status: 'ready';
  authUserId: string;
  email: string | null;
  /** Drizzle `users.id` — the profile row, not the Supabase auth id. */
  userId: string;
  fullName: string;
  permissionUser: PermissionUser;
  context: PermissionContext;
  activeRoles: AppRole[];
}

export type SessionState =
  | { status: 'unauthenticated'; reason: string }
  | {
      status: 'profile_required';
      authUserId: string;
      email: string | null;
    }
  | ReadySession;

export function isSupabaseAuthConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

async function createSupabaseAuthClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) return null;

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot write cookies; middleware / route handlers
          // perform the refresh. Reading the session still works.
        }
      },
    },
  });
}

/**
 * Resolves the Supabase session (cookie based, App Router compatible) and loads
 * the matching GSU Connect profile with its scoped roles and memberships.
 *
 * Memoised per request so several helpers in one route share a single lookup.
 * Returns `unauthenticated` rather than throwing so callers can serve the
 * preview-mode fallback contract.
 */
export const getSessionState = cache(async (): Promise<SessionState> => {
  if (!isSupabaseAuthConfigured()) {
    return {
      status: 'unauthenticated',
      reason: 'Supabase Auth is not configured for this environment.',
    };
  }

  const supabase = await createSupabaseAuthClient();
  if (!supabase) {
    return {
      status: 'unauthenticated',
      reason: 'Supabase Auth is not configured for this environment.',
    };
  }

  const {
    data: { user: authUser },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !authUser) {
    return { status: 'unauthenticated', reason: 'No active Supabase session.' };
  }

  const [profile] = await db
    .select()
    .from(users)
    .where(eq(users.authUserId, authUser.id))
    .limit(1);

  if (!profile) {
    return {
      status: 'profile_required',
      authUserId: authUser.id,
      email: authUser.email ?? null,
    };
  }

  const [assignmentRows, membershipRows, unitRows] = await Promise.all([
    db.select().from(roleAssignments).where(eq(roleAssignments.userId, profile.id)),
    db.select().from(memberships).where(eq(memberships.userId, profile.id)),
    db.select({ id: units.id, parentId: units.parentId }).from(units),
  ]);

  const scopedAssignments: ScopedRoleAssignment[] = assignmentRows.map((row) => ({
    id: row.id,
    role: row.role,
    scopeUnitId: row.scopeUnitId,
    scopeSpaceId: row.scopeSpaceId,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
  }));

  const spaceMemberships: SpaceMembershipInfo[] = membershipRows.map((row) => ({
    spaceId: row.spaceId,
    roleInSpace: row.roleInSpace,
  }));

  const permissionUser: PermissionUser = {
    id: profile.id,
    kind: profile.kind,
    status: profile.status,
    departmentId: profile.departmentId,
    level: profile.level,
  };

  return {
    status: 'ready',
    authUserId: authUser.id,
    email: authUser.email ?? null,
    userId: profile.id,
    fullName: profile.fullName,
    permissionUser,
    activeRoles: scopedAssignments.map((assignment) => assignment.role),
    context: {
      user: permissionUser,
      roleAssignments: scopedAssignments,
      memberships: spaceMemberships,
      unitParents: buildUnitParentMap(unitRows),
    },
  };
});
