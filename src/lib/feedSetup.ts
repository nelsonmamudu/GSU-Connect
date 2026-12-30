/**
 * What “Fill my feed” remembers (design 57–61), and the one thing Chapter 04
 * reads back: the people this student connected with.
 *
 * Two stores, on purpose:
 *
 *   • courses  → the profile (`profiles.study_courses`), because the Study
 *                Library already keeps the student's courses there and a second
 *                copy would drift.
 *   • the rest → this phone (`localStorage`). There is no interests column, no
 *                hostel column and no follow graph in the schema yet, so the
 *                honest place for them is the device. The PDF rows say so, and
 *                the Connections tab filters the live feed by this local set
 *                rather than pretending a server query exists.
 */

const KEY = 'gsu:feed-setup';
export const FEED_SETUP_VERSION = 1;

export interface FeedSetup {
  done: boolean;
  /** ISO time the flow was finished or skipped. */
  at: string;
  /** Course codes the student kept; mirrored into profiles.study_courses. */
  courses: string[];
  /** Interest ids, from INTERESTS below. */
  interests: string[];
  /** Hostel id, or '' when the student skipped it. */
  hostel: string;
  /** uids of the people this student connected with. */
  connections: string[];
}

const EMPTY: FeedSetup = {
  done: false,
  at: '',
  courses: [],
  interests: [],
  hostel: '',
  connections: [],
};

/** The twelve interest bubbles the design draws, in its order. */
export const INTERESTS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'football', label: 'Football' },
  { id: 'music', label: 'Music' },
  { id: 'memes', label: 'Memes' },
  { id: 'tech', label: 'Tech' },
  { id: 'study', label: 'Study' },
  { id: 'movies', label: 'Movies' },
  { id: 'fashion', label: 'Fashion' },
  { id: 'food', label: 'Food' },
  { id: 'faith', label: 'Faith' },
  { id: 'business', label: 'Business' },
  { id: 'gaming', label: 'Gaming' },
  { id: 'debate', label: 'Debate' },
];

/** The design's four hostel chips. `off` is “Off campus”. */
export const HOSTELS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'a', label: 'Hostel A' },
  { id: 'b', label: 'Hostel B' },
  { id: 'c', label: 'Hostel C' },
  { id: 'off', label: 'Off campus' },
];

function canStore(): boolean {
  try {
    return typeof window !== 'undefined' && !!window.localStorage;
  } catch {
    return false;
  }
}

export function readFeedSetup(): FeedSetup {
  if (!canStore()) return { ...EMPTY };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { ...EMPTY };
    const parsed = JSON.parse(raw) as Partial<FeedSetup> | null;
    if (!parsed || typeof parsed !== 'object') return { ...EMPTY };
    return {
      done: parsed.done === true,
      at: typeof parsed.at === 'string' ? parsed.at : '',
      courses: Array.isArray(parsed.courses) ? parsed.courses.filter((c) => typeof c === 'string') : [],
      interests: Array.isArray(parsed.interests) ? parsed.interests.filter((c) => typeof c === 'string') : [],
      hostel: typeof parsed.hostel === 'string' ? parsed.hostel : '',
      connections: Array.isArray(parsed.connections)
        ? parsed.connections.filter((c) => typeof c === 'string')
        : [],
    };
  } catch {
    return { ...EMPTY };
  }
}

export function writeFeedSetup(patch: Partial<FeedSetup>): FeedSetup {
  const next = { ...readFeedSetup(), ...patch };
  if (!canStore()) return next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode: the flow simply asks again next time */
  }
  return next;
}

/** Finish (or skip past) the flow: it never asks again on this phone. */
export function markFeedSetupDone(patch: Partial<FeedSetup> = {}): FeedSetup {
  return writeFeedSetup({ ...patch, done: true, at: new Date().toISOString() });
}

/** Reopen the flow from Settings without wiping what it already knows. */
export function reopenFeedSetup(): FeedSetup {
  return writeFeedSetup({ done: false });
}

/**
 * Does this open need the flow?
 *
 * `?setup=…` forces it — `?setup=1` from Settings, or `?setup=<step>` to open a
 * later screen — and it never runs for a student who finished or skipped it.
 */
export function needsFeedSetup(search = typeof location !== 'undefined' ? location.search : ''): boolean {
  if (/[?&]setup=/.test(search)) return true;
  return !readFeedSetup().done;
}

/** Every screen the fill-my-feed family can open on. */
export const FEED_SETUP_STEPS = [
  'courses',
  'interests',
  'follow',
  'notifs',
  'done',
  'perm-push',
  'perm-camera',
  'perm-photos',
  'perm-location',
  'add-to-home',
  'push-off',
  'denied',
] as const;

export type FeedSetupStep = (typeof FEED_SETUP_STEPS)[number];

/**
 * `?setup=<step>` opens the flow on that screen.
 *
 * The doors that use it are real ones: Settings → Fill my feed (fresh start),
 * Settings → Add to home screen, and the notification row that explains how to
 * switch alerts back on. `?setup=1` alone starts at the first step.
 */
/**
 * Which permission a `?setup=denied&kind=…` door should show. The screen is the
 * one real state — the permission that was actually refused — so each refusal
 * has its own URL rather than one card listing all three (design 68's card is a
 * reference sheet, not a screen).
 */
export function refusedKind(search = typeof location !== 'undefined' ? location.search : ''): 'mic' | 'photos' | 'location' {
  const match = /[?&]kind=(mic|photos|location)/.exec(search);
  return match ? (match[1] as 'mic' | 'photos' | 'location') : 'mic';
}

export function feedSetupEntry(
  search = typeof location !== 'undefined' ? location.search : ''
): FeedSetupStep | undefined {
  const match = /[?&]setup=([a-z-]+)/.exec(search);
  if (!match) return undefined;
  return (FEED_SETUP_STEPS as readonly string[]).includes(match[1])
    ? (match[1] as FeedSetupStep)
    : undefined;
}

/** The people this student connected with — Chapter 04's Connections tab. */
export function connectedUids(): string[] {
  return readFeedSetup().connections;
}
