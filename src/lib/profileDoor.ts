/**
 * Chapter 15 · «Profile & Identity» — screen ids, tab-bar rows and the `?profile15=<id>` door.
 * CSS-free so the eager shell reads the door only.
 */

export const PROFILE15_SCREEN_IDS = [
  'profile-me',
  'profile-clips',
  'profile-moments-tab',
  'profile-photo-sheet',
  'profile-about',
  'edit-profile-more',
  'person-menu',
  'connect-states',
  'connections-rest',
  'profile-roles',
  'profile-missing',
  'saved-collections',
  'profile-other',
  'profile-private',
  'profile-edit',
  'profile-badges',
  'profile-themes',
  'theme-preview',
  'profile-frames',
  'plus-sheet',
  'plus-pay',
  'plus-paid',
  'plus-failed',
  'plus-manage',
  'plus-cancel',
  'profile-followers',
  'profile-qr',
  'profile-qr-back',
  'connect-card-reset',
  'connect-reset-confirm',
  'card-scanned',
  'card-styles',
  'card-wallet',
  'profile-lecturer',
  'profile-saved',
  'profile-requests',
] as const;

export type Profile15ScreenId = (typeof PROFILE15_SCREEN_IDS)[number];

/** Rows that sit on the real Home tab bar (the frames' `hasBar`). */
export const PROFILE15_TAB_SCREENS: ReadonlySet<Profile15ScreenId> = new Set<Profile15ScreenId>([
  'profile-me',
  'profile-clips',
  'profile-moments-tab',
  'connect-states',
  'profile-other',
  'profile-badges',
  'profile-lecturer',
  'profile-saved',
  'profile-requests',
]);

/** Chapter 15 has no static rows; every row runs the Standard-tier page motion. */
export const PROFILE15_STATIC_SCREENS: ReadonlySet<Profile15ScreenId> = new Set<Profile15ScreenId>();

/** Where back goes when the chapter's own stack is empty. */
export const PROFILE15_PARENT: Record<Profile15ScreenId, Profile15ScreenId | null> = {
  'profile-me': null,
  'profile-clips': 'profile-me',
  'profile-moments-tab': 'profile-me',
  'profile-photo-sheet': 'profile-me',
  'profile-about': 'profile-me',
  'edit-profile-more': 'profile-edit',
  'person-menu': 'profile-other',
  'connect-states': 'profile-other',
  'connections-rest': 'profile-followers',
  'profile-roles': null,
  'profile-missing': null,
  'saved-collections': 'profile-saved',
  'profile-other': null,
  'profile-private': 'profile-other',
  'profile-edit': 'profile-me',
  'profile-badges': 'profile-me',
  'profile-themes': 'profile-edit',
  'theme-preview': 'profile-themes',
  'profile-frames': 'profile-themes',
  'plus-sheet': 'profile-themes',
  'plus-pay': 'plus-sheet',
  'plus-paid': 'plus-pay',
  'plus-failed': 'plus-manage',
  'plus-manage': 'profile-themes',
  'plus-cancel': 'plus-manage',
  'profile-followers': 'profile-me',
  'profile-qr': 'profile-me',
  'profile-qr-back': 'profile-qr',
  'connect-card-reset': 'profile-qr-back',
  'connect-reset-confirm': 'connect-card-reset',
  'card-scanned': 'profile-qr',
  'card-styles': 'profile-qr',
  'card-wallet': 'profile-qr',
  'profile-lecturer': null,
  'profile-saved': 'profile-me',
  'profile-requests': 'connections-rest',
};

export function isProfile15ScreenId(value: unknown): value is Profile15ScreenId {
  return typeof value === 'string' && (PROFILE15_SCREEN_IDS as readonly string[]).includes(value);
}

/** `?profile15=<id>` — the door a capture (or a link) uses to open one Chapter 15 screen. */
export function readProfile15Door(search?: string): Profile15ScreenId | null {
  if (typeof window === 'undefined') return null;
  const raw = (search ?? window.location.search).replace(/^\?/, '');
  const params = new URLSearchParams(raw);
  const id = params.get('profile15');
  return isProfile15ScreenId(id) ? id : null;
}
