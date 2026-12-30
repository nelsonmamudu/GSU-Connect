/**
 * Chapter 17 · «Settings & Safety» — screen ids, Still rows and the `?settings17=<id>`
 * door. CSS-free so the eager shell reads the door only.
 */

export const SETTINGS17_SCREEN_IDS = [
  'settings-home',
  'settings-account',
  'settings-devices',
  'twostep-setup',
  'data-saver-choices',
  'download-data-states',
  'settings-privacy',
  'settings-applock',
  'settings-anon-feed',
  'settings-notifs',
  'settings-notifs-chats',
  'settings-quiet',
  'settings-appearance',
  'settings-visual',
  'settings-data',
  'settings-blocked',
  'settings-muted',
  'settings-download-data',
  'settings-safety',
  'moderation-how',
  'my-reports',
  'my-strikes',
  'appeal-write',
  'verify-request',
  'account-correct',
  'settings-mistakes',
  'get-help',
  'settings-help',
  'help-rest',
  'settings-about',
  'terms-page',
  'signout-alert',
  'delete-account',
  'delete-account-rest',
  'delete-scheduled',
  'settings-sheet-lang',
  'settings-password',
  'settings-verify',
  'chat-notifs-one',
] as const;

export type Settings17ScreenId = (typeof SETTINGS17_SCREEN_IDS)[number];

export const SETTINGS17_TAB_SCREENS: ReadonlySet<Settings17ScreenId> = new Set<Settings17ScreenId>();

/** Rows the chapter's motion table marks Still: fades only. */
export const SETTINGS17_STILL_SCREENS: ReadonlySet<Settings17ScreenId> = new Set<Settings17ScreenId>([
  'settings-privacy',
  'settings-blocked',
  'settings-safety',
  'moderation-how',
  'my-reports',
  'my-strikes',
  'appeal-write',
  'settings-mistakes',
  'help-rest',
  'terms-page',
  'delete-account',
  'delete-account-rest',
  'delete-scheduled',
]);

/** Where back goes when the chapter's own stack is empty. */
export const SETTINGS17_PARENT: Record<Settings17ScreenId, Settings17ScreenId | null> = {
  'settings-home': null,
  'settings-account': 'settings-home',
  'settings-devices': 'settings-account',
  'twostep-setup': 'settings-account',
  'data-saver-choices': 'settings-data',
  'download-data-states': 'settings-download-data',
  'settings-privacy': 'settings-home',
  'settings-applock': 'settings-privacy',
  'settings-anon-feed': 'settings-privacy',
  'settings-notifs': 'settings-home',
  'settings-notifs-chats': 'settings-notifs',
  'settings-quiet': 'settings-notifs',
  'settings-appearance': 'settings-home',
  'settings-visual': 'settings-appearance',
  'settings-data': 'settings-home',
  'settings-blocked': 'settings-privacy',
  'settings-muted': 'settings-privacy',
  'settings-download-data': 'settings-account',
  'settings-safety': 'settings-home',
  'moderation-how': 'settings-safety',
  'my-reports': 'settings-safety',
  'my-strikes': 'moderation-how',
  'appeal-write': 'my-strikes',
  'verify-request': 'settings-verify',
  'account-correct': 'settings-account',
  'settings-mistakes': 'settings-home',
  'get-help': 'settings-safety',
  'settings-help': 'settings-home',
  'help-rest': 'settings-help',
  'settings-about': 'settings-home',
  'terms-page': 'settings-about',
  'signout-alert': 'settings-home',
  'delete-account': 'settings-account',
  'delete-account-rest': 'delete-account',
  'delete-scheduled': 'delete-account-rest',
  'settings-sheet-lang': 'settings-home',
  'settings-password': 'settings-account',
  'settings-verify': 'settings-home',
  'chat-notifs-one': 'settings-notifs-chats',
};

export function isSettings17ScreenId(value: unknown): value is Settings17ScreenId {
  return typeof value === 'string' && (SETTINGS17_SCREEN_IDS as readonly string[]).includes(value);
}

/** `?settings17=<id>` — the door a capture (or a link) uses to open one Chapter 17 screen. */
export function readSettings17Door(search?: string): Settings17ScreenId | null {
  if (typeof window === 'undefined') return null;
  const raw = (search ?? window.location.search).replace(/^\?/, '');
  const params = new URLSearchParams(raw);
  const id = params.get('settings17');
  return isSettings17ScreenId(id) ? id : null;
}
