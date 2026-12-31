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
  | 'rides_errands'
  | 'voice_calls'
  | 'anonymous_comments'
  | 'anonymous_chat'
  | 'sponsored_posts'
  | 'partner_portal'
  | 'gsu_plus'
  | 'paid_tickets'
  | 'live_rooms'
  | 'wrapped'
  | 'campus_clash'
  | 'daily_drop'
  | 'streaks_points'
  | 'stickers'
  | 'spotlight'
  | 'creator_tips'
  | 'security_captcha_enabled';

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
    screens: ['moments-viewer', 'moment-reply', 'moment-menu', 'moments-mine', 'moment-mine-play',
      'moment-noviewers', 'moment-reply-sent', 'moment-video', 'moments-history', 'moment-states',
      'notice-story', 'notice-react'],
  },
  confessions: {
    label: 'Anonymous posts',
    description: 'The anonymous campus feed, and posting into it.',
    defaultEnabled: true,
    atLaunch: true,
    enforcement: 'trigger',
    tables: ['confessions'],
    screens: ['pulse-feed', 'pulse-detail', 'pulse-compose', 'gists-mine', 'gist-menu-other', 'gist-menu-own',
      'gist-delete-confirm', 'gist-attach', 'gist-media-feed', 'gist-react', 'gist-under18', 'anon-staff-view',
      'gist-blocked', 'gist-sent', 'anon-near-you', 'anon-states', 'anon-off', 'anon-search', 'pulse-explainer',
      'pulse-trending', 'pulse-hidden', 'pulse-voice'],
  },
  class_checkin: {
    label: 'Class check-in',
    description: 'Lecturers and class reps opening a session, and students checking in.',
    defaultEnabled: true,
    atLaunch: true,
    enforcement: 'trigger',
    tables: ['class_checkin_records'],
    screens: ['checkin-student', 'checkin-states', 'checkin-why', 'attendance-mine', 'lect-class-pick',
      'roster-flagged', 'attendance-export', 'checkin-success', 'checkin-wrong', 'checkin-gps',
      'checkin-lecturer-start', 'checkin-lecturer-code', 'checkin-end-confirm', 'checkin-roster',
      'checkin-projector', 'checkin-summary'],
  },
  marketplace: {
    label: 'Market',
    description: 'Buying and selling between students.',
    defaultEnabled: true,
    atLaunch: true,
    enforcement: 'not-built',
    screens: ['market-home', 'market-search', 'market-category', 'market-nothing', 'market-loading',
      'market-sell', 'market-waiting', 'market-live', 'market-refused', 'market-mine', 'market-edit',
      'market-sold-sheet', 'market-remove-confirm', 'market-boost', 'seller-page', 'market-report-item',
      'market-saved', 'market-cant-18', 'market-cant-unverified'],
    beforeTurningOn: 'Tables and RLS for listings and offers, moderation queue, and the seller checks.',
  },
  rides_errands: {
    label: 'Rides & Errands',
    description: 'Finding people going the same way out of GSU and splitting the fare.',
    defaultEnabled: true,
    atLaunch: true,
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
    /* Row 089 built the student side, so this is no longer 'not-built': the deal tile (design
       p.89) and the deal page (p.626) exist and read real rows. What keeps the switch honest is
       that `public.deal_code` opens with `perform phase1_private.require_feature('sponsored_posts')`
       (20261349), so a dark switch is refused by the database and not only hidden by the client.
       `report_deal` is the deliberate exception: a deal a student saw stays reportable when the
       switch goes dark. */
    enforcement: 'rpc',
    tables: ['deals', 'deal_claims', 'deal_reports'],
    screens: ['post-cards', 'deal-detail', 'home-sponsored', 'sponsor-home', 'sponsor-why'],
    beforeTurningOn: 'Partner accounts, billing, and the “Why am I seeing this?” path. The student half (p.89 tile, p.626 page) is built; the p.95 big card and the sponsor portal are not.',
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
    description: 'The paid tier: profile themes, frames, card styles, stickers, badges and 2 streak shields a month.',
    defaultEnabled: true,
    atLaunch: true,
    enforcement: 'trigger',
    tables: ['gsu_plus_subscriptions', 'gsu_plus_payments'],
    screens: ['plus-pay', 'plus-paid', 'plus-failed', 'plus-manage', 'plus-cancel', 'plus-sheet'],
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
  campus_clash: {
    label: 'Campus Clash',
    description: 'The weekly campus vote, its hot-take poll, the photo contest and the leaderboard. Later.',
    defaultEnabled: false,
    atLaunch: false,
    enforcement: 'not-built',
    screens: ['clash-hub', 'clash-voted', 'clash-hot-take', 'clash-leaderboard', 'clash-photo', 'contest-entry'],
    beforeTurningOn: 'A weekly cycle somebody owns, the vote-count rules, and a moderation path for the photo contest.',
  },
  daily_drop: {
    label: 'Daily Drop',
    description: 'One puzzle and one hot take a day, with your friends’ results. Later.',
    defaultEnabled: false,
    atLaunch: false,
    enforcement: 'not-built',
    screens: ['drop-intro', 'drop-play', 'drop-result', 'drop-states', 'drop-types', 'friends-drop'],
    beforeTurningOn: 'A question bank, a scheduler, and a decision on what a missed day means.',
  },
  streaks_points: {
    label: 'Streaks, points and badges',
    description: 'Streaks with shields, points, badges and the pictures you share outside the app. Later.',
    defaultEnabled: false,
    atLaunch: false,
    enforcement: 'not-built',
    screens: ['streak-detail', 'streak-lost', 'streak-milestones', 'streak-milestone', 'points-page', 'badge-page',
      'share-pictures'],
    beforeTurningOn: 'A points ledger that cannot be gamed, and a rule for when a streak is lost.',
  },
  stickers: {
    label: 'Sticker packs',
    description: 'Sticker packs in chats and comments. Later.',
    defaultEnabled: false,
    atLaunch: false,
    enforcement: 'not-built',
    screens: ['sticker-packs', 'sticker-pack-detail'],
    beforeTurningOn: 'Artwork, licensing, and a size budget for the app bundle.',
  },
  spotlight: {
    label: 'Student of the week',
    description: 'The Spotlight nomination and the winner card. Later.',
    defaultEnabled: false,
    atLaunch: false,
    enforcement: 'not-built',
    screens: ['spotlight', 'spotlight-nominate'],
    beforeTurningOn: 'A nomination rule, consent from the winner, and a way to withdraw.',
  },
  creator_tips: {
    label: 'Tips for creators',
    description: 'Sending money to a student who made a Clip. Later.',
    defaultEnabled: false,
    atLaunch: false,
    enforcement: 'not-built',
    screens: ['tip-sheet', 'tip-sent', 'tip-failed'],
    beforeTurningOn: 'Payments, age checks, and a refund path for a failed tip.',
  },
  security_captcha_enabled: {
    label: 'Quick check on sign-in',
    description: 'The slide puzzle before signing in. Off at launch.',
    defaultEnabled: false,
    atLaunch: false,
    enforcement: 'not-built',
    screens: ['human-check'],
    beforeTurningOn: 'The check provider keys set on the server, and the slide puzzle tested on Android and iPhone before students see it.',
  },
}

export const FEATURE_KEYS = Object.keys(FEATURES).filter((k) => FEATURES[k as FeatureKey]) as FeatureKey[];

export function isFeatureKey(value: string): value is FeatureKey {
  return Object.prototype.hasOwnProperty.call(FEATURES, value) && Boolean(FEATURES[value as FeatureKey]);
}

export function featureDefault(key: FeatureKey): boolean {
  return FEATURES[key].defaultEnabled;
}

/** Features waiting behind a switch at launch. The written list is docs/feature-switches.md. */
export const DARK_AT_LAUNCH: FeatureKey[] = FEATURE_KEYS.filter((k) => !FEATURES[k].atLaunch);
