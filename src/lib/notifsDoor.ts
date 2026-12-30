/**
 * Chapter 16 · «Notifications & Widgets» — screen ids, tab-bar rows, static reference
 * rows and the `?notifs16=<id>` door. CSS-free so the eager shell reads the door only.
 */

export const NOTIFS16_SCREEN_IDS = [
  'notifs',
  'notif-types',
  'notif-rows-more',
  'notif-filters',
  'vouch-request',
  'notifs-empty',
  'lockscreen',
  'lockscreen-actions',
  'lock-snoozed',
  'widget',
  'widget-more',
  'widget-gallery',
] as const;

export type Notifs16ScreenId = (typeof NOTIFS16_SCREEN_IDS)[number];

/** Rows that sit on the real Home tab bar (the frames' `hasBar`). */
export const NOTIFS16_TAB_SCREENS: ReadonlySet<Notifs16ScreenId> = new Set<Notifs16ScreenId>([
  'notifs',
  'notif-types',
  'notif-rows-more',
  'notif-filters',
  'notifs-empty',
]);

/** Lock-screen and widget frames: static reference art, no enter animation. */
export const NOTIFS16_STATIC_SCREENS: ReadonlySet<Notifs16ScreenId> = new Set<Notifs16ScreenId>([
  'lockscreen',
  'lockscreen-actions',
  'lock-snoozed',
  'widget',
  'widget-more',
  'widget-gallery',
]);

/** Where back goes when the chapter's own stack is empty. */
export const NOTIFS16_PARENT: Record<Notifs16ScreenId, Notifs16ScreenId | null> = {
  'notifs': null,
  'notif-types': 'notifs',
  'notif-rows-more': 'notifs',
  'notif-filters': null,
  'vouch-request': 'notif-rows-more',
  'notifs-empty': null,
  'lockscreen': null,
  'lockscreen-actions': 'lockscreen',
  'lock-snoozed': 'lockscreen',
  'widget': null,
  'widget-more': 'widget',
  'widget-gallery': null,
};

export function isNotifs16ScreenId(value: unknown): value is Notifs16ScreenId {
  return typeof value === 'string' && (NOTIFS16_SCREEN_IDS as readonly string[]).includes(value);
}

/** `?notifs16=<id>` — the door a capture (or a link) uses to open one Chapter 16 screen. */
export function readNotifs16Door(search?: string): Notifs16ScreenId | null {
  if (typeof window === 'undefined') return null;
  const raw = (search ?? window.location.search).replace(/^\?/, '');
  const params = new URLSearchParams(raw);
  const id = params.get('notifs16');
  return isNotifs16ScreenId(id) ? id : null;
}
