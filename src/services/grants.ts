// Capability grants: reading your own, listing live ones, handing one out and
// taking one back.
//
// Everything here relies on migration 20261220_capability_grants.sql. When that
// table is missing the calls fail with a PostgREST "schema cache" error, which
// grantsError() turns into a line a human can act on.

import { supabase } from '../lib/supabase';

export interface RoleGrantRow {
  id: string;
  user_id: string;
  role: string;
  scope_tier: string;
  scope_value: string | null;
  granted_at: string;
  expires_at: string | null;
  revoked_at: string | null;
  granted_by: string | null;
  reason: string | null;
  revoke_reason: string | null;
}

export interface GrantInput {
  userId: string;
  role: string;
  scopeTier: string;
  scopeValue: string | null;
  expiresAt: string | null;
  reason: string | null;
}

/** The fixed safety reasons a lookup must cite, in human words. */
export const SAFETY_REASON_LABELS: Record<string, string> = {
  credible_threat: 'Credible threat',
  harassment_or_doxxing: 'Harassment or doxxing',
  minor_safety: 'Minor safety',
  other_serious_safety: 'Other serious safety',
};

const MISSING_MIGRATION =
  'Grants are not switched on for this database yet. Apply migration 20261220_capability_grants.sql, then try again.';

function isMissingRelation(message: string): boolean {
  return /schema cache|does not exist|relation .* does not exist|function .* not found/i.test(message);
}

function messageOf(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) return String(error.message);
  return '';
}

export function grantsError(error: unknown): string {
  const message = messageOf(error);
  if (!message) return 'That did not go through. Try again.';
  if (isMissingRelation(message)) return MISSING_MIGRATION;
  if (/cannot grant a role to yourself/i.test(message)) return 'You cannot grant a role to yourself.';
  if (/wider than your own/i.test(message)) return 'That scope is wider than your own. Pick a narrower one.';
  if (/grant-only roles/i.test(message)) return 'Only grant-only roles can be handed out. Use Roles & Users for stored roles.';
  if (/Expiry must be in the future/i.test(message)) return 'Choose an expiry in the future.';
  if (/permission denied|not authorized/i.test(message)) return 'Your account cannot hand out grants.';
  if (/No such account/i.test(message)) return 'That account could not be found.';
  if (/already revoked|not found/i.test(message)) return 'That grant was already revoked.';
  return message;
}

/** Roles this account actually holds right now, expiry applied. */
export async function fetchMyGrantRoles(userId: string): Promise<string[]> {
  if (!userId) return [];
  const { data, error } = await supabase
    .from('role_grants')
    .select('role, expires_at, revoked_at')
    .eq('user_id', userId)
    .is('revoked_at', null);
  if (error) return [];

  const now = Date.now();
  const live = (data || [])
    .filter((row: { expires_at: string | null }) => !row.expires_at || new Date(row.expires_at).getTime() > now)
    .map((row: { role: string }) => row.role);
  return Array.from(new Set(live));
}

/** Live grants across the institution, newest first. */
export async function fetchActiveGrants(): Promise<RoleGrantRow[]> {
  const { data, error } = await supabase
    .from('role_grants')
    .select(
      'id, user_id, role, scope_tier, scope_value, granted_at, expires_at, revoked_at, granted_by, reason, revoke_reason'
    )
    .is('revoked_at', null)
    .order('granted_at', { ascending: false })
    .limit(100);
  if (error) throw error;

  const now = Date.now();
  return ((data || []) as RoleGrantRow[]).filter(
    (row) => !row.expires_at || new Date(row.expires_at).getTime() > now
  );
}

export async function grantRole(input: GrantInput): Promise<void> {
  const { error } = await supabase.rpc('grant_role', {
    p_user: input.userId,
    p_role: input.role,
    p_scope_tier: input.scopeTier,
    p_scope_value: input.scopeValue,
    p_expires_at: input.expiresAt,
    p_reason: input.reason,
  });
  if (error) throw error;
}

export interface UnmaskLogRow {
  id: number;
  confession_id: string;
  reviewer_id: string;
  reviewer_name: string;
  reviewer_role: string;
  reviewer_department: string;
  reason: string;
  accessed_at: string;
}

/** Who identified an anonymous Gist author, when, and for which safety reason. */
export async function fetchUnmaskLog(limit = 50): Promise<UnmaskLogRow[]> {
  const { data, error } = await supabase.rpc('gist_unmask_log', { p_limit: limit });
  if (error) throw error;
  return (data || []) as UnmaskLogRow[];
}

export async function revokeRoleGrant(id: string, reason: string | null): Promise<void> {
  const { error } = await supabase.rpc('revoke_role_grant', {
    p_id: id,
    p_reason: reason,
  });
  if (error) throw error;
}
