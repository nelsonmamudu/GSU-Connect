/**
 * Chapter 14 · «Marketplace, Ride Share & Events» — screen ids, tab-bar rows and the
 * `?market14=<id>` door. CSS-free so the eager shell reads the door only.
 */

export const MARKET14_SCREEN_IDS = [
  'market-home',
  'market-search',
  'market-category',
  'market-nothing',
  'market-loading',
  'market-listing',
  'seller-page',
  'market-report-item',
  'market-saved',
  'market-sell',
  'market-waiting',
  'market-live',
  'market-refused',
  'market-mine',
  'market-edit',
  'market-sold-sheet',
  'market-remove-confirm',
  'market-boost',
  'market-cant-18',
  'market-cant-unverified',
  'rides-home',
  'rides-where',
  'rides-nobody',
  'rides-accepted',
  'rides-arrived',
  'rides-pay',
  'rides-offer',
  'rides-published',
  'rides-inbox',
  'rides-request',
  'rides-requested',
  'rides-tracking',
  'rides-chat',
  'rides-split',
  'rides-safety',
  'rides-leave',
  'rides-rate',
  'rides-empty',
  'events-home',
  'event-detail',
  'event-going',
  'event-ticket',
  'ticket-pay',
  'ticket-pay-failed',
  'ticket-refund',
  'tickets-mine',
  'ticket-used',
  'event-cancelled',
  'event-owner',
  'event-guests',
  'event-scan',
  'event-edit',
  'event-cancel-confirm',
  'event-create',
] as const;

export type Market14ScreenId = (typeof MARKET14_SCREEN_IDS)[number];

/** Rows that sit on the real Home tab bar (the frames' `hasBar`). */
export const MARKET14_TAB_SCREENS: ReadonlySet<Market14ScreenId> = new Set<Market14ScreenId>([
  'market-home',
  'market-category',
  'market-loading',
  'market-saved',
  'market-mine',
  'rides-home',
  'rides-inbox',
  'rides-tracking',
  'rides-empty',
  'events-home',
  'tickets-mine',
]);

/** Chapter 14 has no static rows; every row runs the Standard-tier page motion. */
export const MARKET14_STATIC_SCREENS: ReadonlySet<Market14ScreenId> = new Set<Market14ScreenId>();

/** Where back goes when the chapter's own stack is empty. */
export const MARKET14_PARENT: Record<Market14ScreenId, Market14ScreenId | null> = {
  'market-home': null,
  'market-search': 'market-home',
  'market-category': 'market-home',
  'market-nothing': 'market-home',
  'market-loading': 'market-home',
  'market-listing': 'market-home',
  'seller-page': 'market-listing',
  'market-report-item': 'market-listing',
  'market-saved': 'market-home',
  'market-sell': 'market-home',
  'market-waiting': 'market-sell',
  'market-live': 'market-sell',
  'market-refused': 'market-waiting',
  'market-mine': 'market-home',
  'market-edit': 'market-mine',
  'market-sold-sheet': 'market-edit',
  'market-remove-confirm': 'market-edit',
  'market-boost': 'market-edit',
  'market-cant-18': 'market-home',
  'market-cant-unverified': 'market-home',
  'rides-home': null,
  'rides-where': 'rides-home',
  'rides-nobody': 'rides-where',
  'rides-accepted': 'rides-tracking',
  'rides-arrived': 'rides-tracking',
  'rides-pay': 'rides-arrived',
  'rides-offer': 'rides-home',
  'rides-published': 'rides-offer',
  'rides-inbox': 'rides-home',
  'rides-request': 'rides-home',
  'rides-requested': 'rides-request',
  'rides-tracking': 'rides-home',
  'rides-chat': 'rides-tracking',
  'rides-split': 'rides-tracking',
  'rides-safety': 'rides-tracking',
  'rides-leave': 'rides-tracking',
  'rides-rate': 'rides-arrived',
  'rides-empty': 'rides-home',
  'events-home': null,
  'event-detail': 'events-home',
  'event-going': 'event-detail',
  'event-ticket': 'event-detail',
  'ticket-pay': 'event-detail',
  'ticket-pay-failed': 'ticket-pay',
  'ticket-refund': 'tickets-mine',
  'tickets-mine': 'events-home',
  'ticket-used': 'tickets-mine',
  'event-cancelled': 'tickets-mine',
  'event-owner': 'event-detail',
  'event-guests': 'event-owner',
  'event-scan': 'event-owner',
  'event-edit': 'event-owner',
  'event-cancel-confirm': 'event-owner',
  'event-create': 'events-home',
};

export function isMarket14ScreenId(value: unknown): value is Market14ScreenId {
  return typeof value === 'string' && (MARKET14_SCREEN_IDS as readonly string[]).includes(value);
}

/** `?market14=<id>` — the door a capture (or a link) uses to open one Chapter 14 screen. */
export function readMarket14Door(search?: string): Market14ScreenId | null {
  if (typeof window === 'undefined') return null;
  const raw = (search ?? window.location.search).replace(/^\?/, '');
  const params = new URLSearchParams(raw);
  const id = params.get('market14');
  return isMarket14ScreenId(id) ? id : null;
}
