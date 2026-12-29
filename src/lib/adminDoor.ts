/**
 * Chapter 19 · «Admin & Management Console» — screen ids, the chapter's own stack
 * and the `?admin19=<id>` door. Kept small and free of CSS so the eager shell can
 * read the door without paying for the chapter's injected stylesheet.
 * `adminMotion.ts` re-exports all of it beside the chapter's motion pack.
 */

/** The 56 Chapter 19 screens, in Book row order (569–624). */
export const ADMIN19_SCREEN_IDS = [
  'admin-dashboard',
  'admin-users',
  'admin-user-detail',
  'admin-user-actions',
  'admin-grant-access',
  'admin-scoped',
  'admin-dept-open',
  'admin-roles',
  'admin-approvals',
  'admin-signups',
  'admin-signup-filter',
  'admin-signup-remind',
  'admin-approval-detail',
  'admin-reject-reasons',
  'admin-proof-open',
  'admin-report-open',
  'admin-anon-second',
  'admin-appeal-open',
  'admin-file-review',
  'admin-flags',
  'admin-flag-confirm',
  'admin-partners',
  'admin-ad-review',
  'admin-library',
  'admin-content',
  'studio-compose',
  'admin-partner-tabs',
  'admin-web',
  'support-open',
  'admin-anon-reveal',
  'admin-appeals',
  'admin-departments',
  'admin-groups',
  'admin-group-open',
  'admin-invites',
  'admin-support',
  'admin-health',
  'admin-security',
  'admin-twostep-signin',
  'admin-moderation',
  'admin-comments',
  'admin-comment-open',
  'admin-audit',
  'admin-audit-detail',
  'admin-data-requests',
  'admin-keywords',
  'admin-campaigns',
  'admin-schools',
  'mgmt-insights',
  'mgmt-attendance',
  'mgmt-channel',
  'mgmt-channel-sent',
  'mgmt-broadcast',
  'mod-home',
  'lect-questions',
  'office-home',
] as const;

export type Admin19ScreenId = (typeof ADMIN19_SCREEN_IDS)[number];

/** Screens that sit on the bottom bar in their Book frames (`hasBar`). */
export const ADMIN19_TAB_SCREENS: ReadonlySet<Admin19ScreenId> = new Set<Admin19ScreenId>([
  'admin-dashboard',
  'admin-users',
  'admin-user-detail',
  'admin-roles',
  'admin-approvals',
  'admin-signups',
  'admin-flags',
  'admin-partners',
  'admin-library',
  'admin-content',
  'admin-appeals',
  'admin-departments',
  'admin-groups',
  'admin-group-open',
  'admin-invites',
  'admin-support',
  'admin-health',
  'admin-security',
  'admin-moderation',
  'admin-comments',
  'admin-comment-open',
  'admin-audit',
  'mgmt-insights',
  'mgmt-attendance',
  'mgmt-broadcast',
  'mod-home',
  'lect-questions',
  'office-home',
]);

/** The six Still (safety) rows from the chapter's motion table: opacity only, 180 ms. */
export const ADMIN19_STILL_SCREENS: ReadonlySet<Admin19ScreenId> = new Set<Admin19ScreenId>([
  'admin-user-actions',
  'admin-report-open',
  'admin-appeal-open',
  'admin-appeals',
  'admin-keywords',
  'mgmt-broadcast',
]);

/** The screen back returns to when the stack is empty (from the Book's entry / inbound). */
export const ADMIN19_PARENT: Record<Admin19ScreenId, Admin19ScreenId | null> = {
  'admin-dashboard': null,
  'admin-users': 'admin-dashboard',
  'admin-user-detail': 'admin-users',
  'admin-user-actions': 'admin-user-detail',
  'admin-grant-access': 'admin-roles',
  'admin-scoped': 'admin-dashboard',
  'admin-dept-open': 'admin-departments',
  'admin-roles': 'admin-dashboard',
  'admin-approvals': 'admin-dashboard',
  'admin-signups': 'admin-dashboard',
  'admin-signup-filter': 'admin-signups',
  'admin-signup-remind': 'admin-signups',
  'admin-approval-detail': 'admin-approvals',
  'admin-reject-reasons': 'admin-approval-detail',
  'admin-proof-open': 'admin-approval-detail',
  'admin-report-open': 'admin-group-open',
  'admin-anon-second': 'admin-anon-reveal',
  'admin-appeal-open': 'admin-appeals',
  'admin-file-review': 'admin-library',
  'admin-flags': 'admin-dashboard',
  'admin-flag-confirm': 'admin-flags',
  'admin-partners': 'admin-dashboard',
  'admin-ad-review': 'admin-partners',
  'admin-library': 'admin-dashboard',
  'admin-content': 'admin-dashboard',
  'studio-compose': 'admin-content',
  'admin-partner-tabs': 'admin-ad-review',
  'admin-web': 'admin-dashboard',
  'support-open': 'admin-support',
  'admin-anon-reveal': 'admin-dashboard',
  'admin-appeals': 'admin-dashboard',
  'admin-departments': 'admin-dashboard',
  'admin-groups': 'admin-dashboard',
  'admin-group-open': 'admin-groups',
  'admin-invites': 'admin-dashboard',
  'admin-support': 'admin-dashboard',
  'admin-health': 'admin-dashboard',
  'admin-security': 'admin-dashboard',
  'admin-twostep-signin': 'admin-security',
  'admin-moderation': 'admin-dashboard',
  'admin-comments': 'admin-dashboard',
  'admin-comment-open': 'admin-comments',
  'admin-audit': 'admin-dashboard',
  'admin-audit-detail': 'admin-dashboard',
  'admin-data-requests': 'admin-dashboard',
  'admin-keywords': 'admin-dashboard',
  'admin-campaigns': 'admin-dashboard',
  'admin-schools': 'admin-dashboard',
  'mgmt-insights': 'admin-dashboard',
  'mgmt-attendance': 'mgmt-insights',
  'mgmt-channel': 'mgmt-insights',
  'mgmt-channel-sent': 'mgmt-channel',
  'mgmt-broadcast': 'admin-dashboard',
  'mod-home': 'admin-dashboard',
  'lect-questions': 'admin-dashboard',
  'office-home': 'admin-dashboard',
};

export function isAdmin19ScreenId(value: unknown): value is Admin19ScreenId {
  return typeof value === 'string' && (ADMIN19_SCREEN_IDS as readonly string[]).includes(value);
}

/** `?admin19=<id>` — the door a capture (or a link) uses to open one Chapter 19 screen. */
export function readAdmin19Door(search?: string): Admin19ScreenId | null {
  if (typeof window === 'undefined') return null;
  const raw = (search ?? window.location.search).replace(/^\?/, '');
  const params = new URLSearchParams(raw);
  const id = params.get('admin19');
  return isAdmin19ScreenId(id) ? id : null;
}
