/**
 * Chapter 18 · «System States» — screen ids, tab-bar set, Still rows and the
 * `?state18=<id>` door. CSS-free so the eager shell reads the door only.
 */

export const STATE18_SCREEN_IDS = [
  'state-offline',
  'state-error',
  'state-slow',
  'state-maintenance',
  'state-update',
  'state-blocked',
  'state-ratelimit',
  'state-camera-denied',
  'state-404',
  'state-toasts',
  'state-empty-saved',
  'state-skeleton-chat',
  'lib-loading',
  'lib-errors',
  'lib-forms',
  'lib-confirms',
  'lib-toasts',
  'update-progress',
  'feature-off',
  'lib-layouts',
  'outside-emails',
  'outside-website',
  'outside-safety-icons',
] as const;

export type State18ScreenId = (typeof STATE18_SCREEN_IDS)[number];

export const STATE18_TAB_SCREENS: ReadonlySet<State18ScreenId> = new Set<State18ScreenId>([
  'state-slow',
  'state-skeleton-chat',
]);

/** Rows the chapter's motion table marks Still (safety): opacity only, 180 ms. */
export const STATE18_STILL_SCREENS: ReadonlySet<State18ScreenId> = new Set<State18ScreenId>([
  'state-blocked',
  'outside-website',
  'outside-safety-icons',
]);

/** Where back goes when the chapter's own stack is empty. */
export const STATE18_PARENT: Record<State18ScreenId, State18ScreenId | null> = {
  'state-offline': null,
  'state-error': null,
  'state-slow': null,
  'state-maintenance': null,
  'state-update': null,
  'state-blocked': null,
  'state-ratelimit': null,
  'state-camera-denied': null,
  'state-404': null,
  'state-toasts': null,
  'state-empty-saved': null,
  'state-skeleton-chat': null,
  'lib-loading': null,
  'lib-errors': null,
  'lib-forms': null,
  'lib-confirms': null,
  'lib-toasts': null,
  'update-progress': null,
  'feature-off': null,
  'lib-layouts': null,
  'outside-emails': null,
  'outside-website': null,
  'outside-safety-icons': null,
};

export function isState18ScreenId(value: unknown): value is State18ScreenId {
  return typeof value === 'string' && (STATE18_SCREEN_IDS as readonly string[]).includes(value);
}

/** `?state18=<id>` — the door a capture (or a link) uses to open one Chapter 18 screen. */
export function readState18Door(search?: string): State18ScreenId | null {
  if (typeof window === 'undefined') return null;
  const raw = (search ?? window.location.search).replace(/^\?/, '');
  const params = new URLSearchParams(raw);
  const id = params.get('state18');
  return isState18ScreenId(id) ? id : null;
}
