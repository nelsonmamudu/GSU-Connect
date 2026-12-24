/**
 * Every feature that can be switched off, in one place.
 *
 * The rule for this release: nothing is deleted. A feature that is not part of
 * the first release is built in full and shipped dark, behind a switch here.
 * Turning it on is a flag change, not a branch, a revert or a second build.
 *
 * The key is the contract between four things, and all four must agree:
 *
 *   1. this registry (what the app knows about),
 *   2. `public.feature_flags` (the live value, set by an admin),
 *   3. `phase1_private.enforce_feature_flag()` triggers and
 *      `phase1_private.require_feature()` inside RPCs (the server refusing),
 *   4. `docs/feature-switches.md` (the written list, so nobody assumes a
 *      feature works because there is a picture of it).
 *
 * `tests/feature-switches.test.ts` fails if the migration and this file drift.
 *
 * How to read `enforcement`:
 *   'trigger'  the table behind the feature has a guard trigger, so a write
 *              fails while the switch is off, whoever writes it.
 *   'rpc'      a function calls phase1_private.require_feature() itself.
 *   'not-built' the feature has no tables yet. The switch is already here so
 *              the build lands behind it rather than being added afterwards.
 */
export type FeatureKey =
  | 'moments'
  | 'confessions'
  | 'class_checkin'
  | 'marketplace'
  | 'rides'
  | 'voice_calls'
  | 'anonymous_comments'
  | 'anonymous_chat'
  | 'sponsored_posts'
  | 'partner_portal'
  | 'gsu_plus'
  | 'paid_tickets'
  | 'live_rooms'
  | 'wrapped';

export type Enforcement = 'trigger' | 'rpc' | 'not-built';

export interface FeatureDef {
  /** What the switch is called in the admin list. */
  label: string;
  /** One sentence for the admin screen and the docs. */
  description: string;
  /** The value used until the server answers, and the value for a new install. */
  defaultEnabled: boolean;
  /** Whether this is on at launch or waiting for its switch. */
  atLaunch: boolean;
  enforcement: Enforcement;
  /** Tables whose writes are refused while the switch is off. */
  tables?: string[];
  /** Design screens this switch controls, by screen name. */
  screens?: string[];
  /** What must be true before it is switched on. */
  beforeTurningOn?: string;
}

export const FEATURES: Record<FeatureKey, FeatureDef> = {
  moments: {
    label: 'Moments',
    description: '24-hour photo and video Moments, and the rings on Home.',
    defaultEnabled: true,
    atLaunch: true,
    enforcement: 'trigger',
    tables: ['moments'],
  },
  confessions: {
    label: 'Anonymous posts',
    description: 'The anonymous campus feed, and posting into it.',
    defaultEnabled: true,
    atLaunch: true,
    enforcement: 'trigger',
    tables: ['confessions'],
  },
  class_checkin: {
    label: 'Class check-in',
    description: 'Lecturers and class reps opening a session, and students checking in.',
    defaultEnabled: true,
    atLaunch: true,
    enforcement: 'trigger',
    tables: ['class_checkin_records'],
  },
  marketplace: {
    label: 'Market',
    description: 'Buying and selling between students. Hidden at launch.',
    defaultEnabled: false,
    atLaunch: false,
    enforcement: 'not-built',
    screens: ['market-home', 'market-search', 'market-category', 'market-nothing', 'market-loading',
      'market-sell', 'market-waiting', 'market-live', 'market-refused', 'market-mine', 'market-edit',
      'market-sold-sheet', 'market-remove-confirm', 'market-boost', 'seller-page', 'market-report-item',
      'market-saved', 'market-cant-18', 'market-cant-unverified'],
    beforeTurningOn: 'Tables and RLS for listings and offers, moderation queue, and the seller checks.',
  },
  rides: {
    label: 'Ride share',
    description: 'Finding people going the same way out of GSU and splitting the fare. Hidden at launch.',
    defaultEnabled: false,
    atLaunch: false,
    enforcement: 'not-built',
    screens: ['rides-home', 'rides-where', 'rides-nobody', 'rides-accepted', 'rides-arrived', 'rides-pay',
      'rides-rate', 'rides-inbox', 'rides-chat', 'rides-split', 'rides-safety', 'rides-empty', 'rides-tracking'],
    beforeTurningOn: 'Trip tables, the safety screens, and no payment in the app for this phase.',
  },
  voice_calls: {
    label: 'Voice calls',
    description: 'One-to-one calls inside a chat. Hidden at launch.',
    defaultEnabled: false,
    atLaunch: false,
    enforcement: 'not-built',
    screens: ['call-incoming', 'call-list', 'video-call'],
    beforeTurningOn: 'Signalling, call records, and the privacy copy for recording-free calls.',
  },
  anonymous_comments: {
    label: 'Anonymous comments',
    description: 'Comments on anonymous posts. Hidden at launch.',
    defaultEnabled: false,
    atLaunch: false,
    enforcement: 'rpc',
    screens: ['anon-comments-off', 'anon-comment-menu'],
    beforeTurningOn: 'The moderation queue must handle anonymous comment reports first.',
  },
  anonymous_chat: {
    label: 'Anonymous chat',
    description: 'Starting a one-to-one chat without names. Later.',
    defaultEnabled: false,
    atLaunch: false,
    enforcement: 'not-built',
    screens: ['anon-chat-start', 'anon-chat-thread'],
    beforeTurningOn: 'A decision on identity reveal after abuse, and a report path that works without names.',
  },
  sponsored_posts: {
    label: 'Sponsored posts',
    description: 'Deals from local partners inside the feed. Hidden at launch.',
    defaultEnabled: false,
    atLaunch: false,
    enforcement: 'not-built',
    screens: ['home-sponsored', 'sponsor-home', 'sponsor-why'],
    beforeTurningOn: 'Partner accounts, billing, and the “Why am I seeing this?” path.',
  },
  partner_portal: {
    label: 'Partner portal',
    description: 'The full portal a business uses to build, pay for and read a deal. Hidden at launch.',
    defaultEnabled: false,
    atLaunch: false,
    enforcement: 'not-built',
    screens: ['sponsor-home', 'sponsor-pay', 'business-billing', 'admin-partners', 'admin-ad-review'],
    beforeTurningOn: 'A payment partner, invoices, and the admin review queue.',
  },
  gsu_plus: {
    label: 'GSU Connect Plus',
    description: 'A paid tier. Later.',
    defaultEnabled: false,
    atLaunch: false,
    enforcement: 'not-built',
    screens: ['plus-pay', 'plus-paid', 'plus-failed', 'plus-manage', 'plus-cancel', 'plus-sheet'],
    beforeTurningOn: 'A paying product, store rules for digital goods, and a refund path.',
  },
  paid_tickets: {
    label: 'Paid event tickets',
    description: 'Selling tickets to events. Later.',
    defaultEnabled: false,
    atLaunch: false,
    enforcement: 'not-built',
    screens: ['ticket-pay', 'ticket-pay-failed', 'ticket-refund', 'tickets-mine', 'ticket-used', 'event-cancelled'],
    beforeTurningOn: 'Payments, refunds, and who carries the loss when an event is cancelled.',
  },
  live_rooms: {
    label: 'Live rooms',
    description: 'Audio rooms students can join. Later.',
    defaultEnabled: false,
    atLaunch: false,
    enforcement: 'not-built',
    screens: ['live-list', 'live-start', 'live-host', 'live-speak-allowed', 'live-ended', 'live-minibar', 'live-menu'],
    beforeTurningOn: 'Live audio infrastructure, recording policy and host moderation tools.',
  },
  wrapped: {
    label: 'GSU Wrapped',
    description: 'The end-of-year summary. Later.',
    defaultEnabled: false,
    atLaunch: false,
    enforcement: 'not-built',
    screens: ['wrapped-1', 'wrapped-not-ready'],
    beforeTurningOn: 'A year of data, and a decision on what is shareable outside the app.',
  },
};

export const FEATURE_KEYS = Object.keys(FEATURES).filter((k) => FEATURES[k as FeatureKey]) as FeatureKey[];

export function isFeatureKey(value: string): value is FeatureKey {
  return Object.prototype.hasOwnProperty.call(FEATURES, value) && Boolean(FEATURES[value as FeatureKey]);
}

export function featureDefault(key: FeatureKey): boolean {
  return FEATURES[key].defaultEnabled;
}

/** Features waiting behind a switch at launch. The written list is docs/feature-switches.md. */
export const DARK_AT_LAUNCH: FeatureKey[] = FEATURE_KEYS.filter((k) => !FEATURES[k].atLaunch);
