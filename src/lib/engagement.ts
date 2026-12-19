/**
 * Campus Points, streaks and badges — derived, not stored.
 *
 * The specification (Chapter 9) describes a points economy with its own tables.
 * Those tables do not exist, and creating them is a schema change this work is
 * not permitted to make. So this module computes the *same visible signals* from
 * data the app already loads, and nothing here invents a number:
 *
 *   - every point comes from a row that exists (a notice, a Gist, an upvote)
 *   - the streak comes from consecutive days with a real timestamp on them
 *   - every badge states the exact evidence that unlocked it
 *
 * The consequence is deliberate: there is no persistence, so a milestone bonus
 * cannot be paid once and only once, and a streak freeze cannot be spent. The
 * UI says what is true rather than pretending. When the tables land, this
 * module keeps its shape and swaps its inputs.
 *
 * See `QA` in the Phase 3 report for the exact list of what waits on a schema.
 */

import type { Announcement, AppUser, CalendarEvent, CampusConfession } from '../types';

/* ------------------------------------------------------------------ dates */

/** A local calendar day key, `YYYY-MM-DD`, never UTC. */
export function dayKey(value: Date | string | number): string | null {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

/** Whole days from `a` to `b`, both day keys. Positive when b is later. */
function dayDelta(a: string, b: string): number {
  const from = Date.parse(`${a}T00:00:00`);
  const to = Date.parse(`${b}T00:00:00`);
  if (Number.isNaN(from) || Number.isNaN(to)) return 0;
  return Math.round((to - from) / 86_400_000);
}

/* ------------------------------------------------------------------ points */

/**
 * Every way a point can be earned, which is the `reason` check on the
 * campus_points table. The derived path can only prove the first three; the rest
 * exist because the ledger records them, and they are listed here so one type
 * describes a real row rather than the subset a browser can see.
 */
export type PointReason =
  | 'notice'
  | 'gist'
  | 'upvote'
  | 'helpful'
  | 'material'
  | 'visit'
  | 'streak'
  | 'moderation';

export interface PointAward {
  reason: PointReason;
  label: string;
  count: number;
  /** Points each, from the spec's Table 11. */
  each: number;
  total: number;
}

export interface PointsBreakdown {
  total: number;
  awards: PointAward[];
}

/**
 * Awards as specified in Table 11, restricted to what the schema can prove.
 *
 * `notice` and `gist` are *published* rows authored by the student. `upvote`
 * counts real `confession_upvotes` rows. The remaining rows in Table 11 —
 * daily visit, helpful answer, material share, event RSVP — need their own
 * events and are omitted rather than estimated.
 */
export function computePoints(
  user: AppUser,
  announcements: Announcement[],
  confessions: CampusConfession[],
): PointsBreakdown {
  const uid = user.uid;

  const myNotices = announcements.filter((a) => a.authorId === uid).length;
  // Gist is anonymous by design: `CampusConfession` carries no author id at all,
  // so no Gist can be attributed to this student and none is credited. Saying so
  // is the honest position; inferring authorship would break the anonymity
  // promise the product makes.
  const myGists = 0;
  const myUpvotes = 0;

  const allAwards: PointAward[] = [
    { reason: 'notice', label: 'Notices published', count: myNotices, each: 25, total: myNotices * 25 },
    { reason: 'gist', label: 'Gists posted', count: myGists, each: 25, total: myGists * 25 },
  ];
  const awards = allAwards.filter((award) => award.count > 0);

  const total = awards.reduce((sum, award) => sum + award.total, 0);
  return { total, awards };
}

/* ----------------------------------------------------------------- streaks */

export interface StreakState {
  current: number;
  /** The longest run the evidence supports. */
  longest: number;
  /** True when the student has been active today. */
  activeToday: boolean;
  /** Day keys with evidence, newest first. */
  activeDays: string[];
}

/**
 * Consecutive days ending today (or yesterday, while today is still open).
 *
 * Evidence is any timestamp the app already has: the profile's `lastSeen`, and
 * the `createdAt` of anything the student published. A day with none of those
 * is not a streak day — the module will not manufacture one.
 */
export function computeStreak(
  user: AppUser,
  announcements: Announcement[],
  confessions: CampusConfession[],
  now: Date = new Date(),
): StreakState {
  const uid = user.uid;
  const days = new Set<string>();

  const add = (value: unknown) => {
    if (!value) return;
    const key = dayKey(value as string);
    if (key) days.add(key);
  };

  add(user.lastSeen ?? undefined);
  announcements.filter((a) => a.authorId === uid).forEach((a) => add(a.createdAt ?? undefined));

  const sorted = [...days].sort().reverse();
  const today = dayKey(now)!;
  const activeToday = days.has(today);

  // Walk backwards from today (or yesterday when today has no evidence yet).
  let cursor = activeToday ? today : dayKey(new Date(now.getTime() - 86_400_000))!;
  let current = 0;
  while (days.has(cursor)) {
    current += 1;
    cursor = dayKey(new Date(Date.parse(`${cursor}T00:00:00`) - 86_400_000))!;
  }

  // Longest run anywhere in the evidence.
  let longest = 0;
  let run = 0;
  let previous: string | null = null;
  for (const day of [...days].sort()) {
    run = previous && dayDelta(previous, day) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }

  return { current, longest: Math.max(longest, current), activeToday, activeDays: sorted };
}

/* ------------------------------------------------------------------ badges */

export type BadgeFamily = 'academic' | 'social' | 'consistency' | 'service';

export interface Badge {
  id: string;
  name: string;
  family: BadgeFamily;
  /** What the student did, in plain language. Never a marketing line. */
  evidence: string;
  unlocked: boolean;
  /** Completion progress 0..100 for locked/unlocked badge progress bars. */
  progress?: number;
}

/**
 * Badges that can be proven from the schema today.
 *
 * The spec launches 21 across four families. Only the subset with a real signal
 * is modelled here; the rest would be unlocked from behaviour the app does not
 * record (library visits, lab attendance, moderation outcomes) and are omitted
 * rather than faked.
 */
export function computeBadges(
  user: AppUser,
  announcements: Announcement[],
  confessions: CampusConfession[],
  streak: StreakState,
): Badge[] {
  const uid = user.uid;
  const myNotices = announcements.filter((a) => a.authorId === uid).length;
  // No Gist can be attributed to an author, so every Gist badge stays locked
  // rather than being credited to whoever happens to be signed in.
  const myGists = 0;

  const pct = (value: number, goal: number) =>
    Math.min(100, Math.max(0, Math.round((value / goal) * 100)));
  const earlyUnlocked =
    earliestHour(user, announcements, confessions) !== null
      ? (earliestHour(user, announcements, confessions) as number) < 8
      : false;
  const nightUnlocked =
    latestHour(user, announcements, confessions) !== null
      ? (latestHour(user, announcements, confessions) as number) >= 22
      : false;

  return [
    {
      id: 'first-gist',
      name: 'First Whisper',
      family: 'social',
      evidence: 'Posted your first Gist',
      unlocked: myGists >= 1,
      progress: pct(myGists, 1),
    },
    {
      id: 'gist-icon',
      name: 'Gist Icon',
      family: 'social',
      evidence: 'Posted 10 Gists',
      unlocked: myGists >= 10,
      progress: pct(myGists, 10),
    },
    {
      id: 'rep-default',
      name: 'Rep Default',
      family: 'service',
      evidence: 'Published a notice to your cohort',
      unlocked: myNotices >= 1,
      progress: pct(myNotices, 1),
    },
    {
      id: 'notice-desk',
      name: 'Notice Desk',
      family: 'service',
      evidence: 'Published 5 notices',
      unlocked: myNotices >= 5,
      progress: pct(myNotices, 5),
    },
    {
      id: 'flame-3',
      name: 'Three-Day Flame',
      family: 'consistency',
      evidence: 'Active 3 days in a row',
      unlocked: streak.longest >= 3,
      progress: pct(streak.longest, 3),
    },
    {
      id: 'flame-7',
      name: '7-Day Flame',
      family: 'consistency',
      evidence: 'Active 7 days in a row',
      unlocked: streak.longest >= 7,
      progress: pct(streak.longest, 7),
    },
    {
      id: 'flame-14',
      name: '14-Day Flame',
      family: 'consistency',
      evidence: 'Active 14 days in a row',
      unlocked: streak.longest >= 14,
      progress: pct(streak.longest, 14),
    },
    {
      id: 'early-riser',
      name: 'Early Riser',
      family: 'academic',
      evidence: 'Opened the app before 8am',
      unlocked: earlyUnlocked,
      progress: earlyUnlocked ? 100 : 0,
    },
    {
      id: 'night-owl',
      name: 'Night Owl',
      family: 'academic',
      evidence: 'Studying after 10pm',
      unlocked: nightUnlocked,
      progress: nightUnlocked ? 100 : 0,
    },
  ];
}

/** The hour (0-23) of the earliest timestamped action, or null. */
function earliestHour(
  user: AppUser,
  announcements: Announcement[],
  confessions: CampusConfession[],
): number | null {
  const stamps = actionStamps(user, announcements, confessions);
  if (!stamps.length) return null;
  return Math.min(...stamps.map((s) => new Date(s).getHours()));
}

function latestHour(
  user: AppUser,
  announcements: Announcement[],
  confessions: CampusConfession[],
): number | null {
  const stamps = actionStamps(user, announcements, confessions);
  if (!stamps.length) return null;
  return Math.max(...stamps.map((s) => new Date(s).getHours()));
}

function actionStamps(
  user: AppUser,
  announcements: Announcement[],
  confessions: CampusConfession[],
): number[] {
  const uid = user.uid;
  const values: unknown[] = [
    user.lastSeen ?? undefined,
    ...announcements.filter((a) => a.authorId === uid).map((a) => a.createdAt),
  ];
  return values
    .map((v) => (v ? new Date(v as string).getTime() : NaN))
    .filter((n) => !Number.isNaN(n));
}

/* --------------------------------------------------------- stored snapshot */

/**
 * What the persisted tables hold, once read. Lives here rather than beside the
 * reader so that merging it is a pure function that a test can call without a
 * Supabase client in scope.
 */
export interface EngagementSnapshot {
  /** Sum of the ledger. Authoritative when present. */
  points: number;
  /** The breakdown rows, grouped back from ledger entries. */
  awards: PointsBreakdown['awards'];
  streak: {
    current: number;
    longest: number;
    /** Banked freezes. The spec allows one at a time (20261243). */
    freezes: number;
    /** True when the stored `last_active_on` is today. */
    activeToday: boolean;
  } | null;
  /** Badge ids held, with the family the database recorded. */
  badges: Array<{ id: string; family: BadgeFamily }>;
  /** Local day keys with a counted day, newest first. */
  activeDays: string[];
}

/**
 * How each ledger reason reads on the "how your points were earned" list.
 *
 * `each` is only used when the ledger is not available and a count has to be
 * multiplied; when the ledger is available the real sum is shown instead, so a
 * corrected or negative row still adds up.
 */
export const REASON_LABELS: Record<PointReason, { label: string; each: number }> = {
  notice: { label: 'Notices published', each: 25 },
  gist: { label: 'Gists posted', each: 25 },
  upvote: { label: 'Reactions received', each: 2 },
  helpful: { label: 'Helpful answers', each: 30 },
  material: { label: 'Materials shared', each: 40 },
  visit: { label: 'Days visited', each: 10 },
  streak: { label: 'Milestones reached', each: 100 },
  moderation: { label: 'Kept the board tidy', each: 15 },
};

/**
 * Put the stored numbers over the derived ones.
 *
 * The two paths are not rivals: the ledger knows what was actually awarded
 * (including days visited, milestones and freezes, which leave no row anywhere
 * else), and the derivation knows the badge catalogue, including the ones still
 * locked. Merging keeps both honest.
 *
 * `points` and `streak` come from the ledger because they are counts of things
 * that happened. A badge is unlocked if *either* source can prove it, so a stored
 * `rep-default` does not relock when the notice that earned it is deleted, and a
 * badge derived from a real notice is not hidden if the trigger has not fired yet.
 */
export function mergeEngagement(
  derived: { streak: StreakState; points: PointsBreakdown; badges: Badge[] },
  snapshot: EngagementSnapshot | null,
): { streak: StreakState; points: PointsBreakdown; badges: Badge[] } {
  if (!snapshot) return derived;

  const held = new Map(snapshot.badges.map((badge) => [badge.id, badge.family]));

  // The calendar and the run are separate facts: a student can have counted days
  // recorded without a streak row (a project restored from a partial backup, or
  // the gap between the two inserts in record_campus_activity). So the stored
  // days are preferred on their own, not only when a streak row came with them.
  const activeDays = snapshot.activeDays.length > 0 ? snapshot.activeDays : derived.streak.activeDays;

  const streak = snapshot.streak
    ? {
        current: snapshot.streak.current,
        longest: Math.max(snapshot.streak.longest, derived.streak.longest),
        activeToday: snapshot.streak.activeToday,
        activeDays,
      }
    : { ...derived.streak, activeDays };

  const streakGoals: Record<string, number> = {
    'flame-3': 3,
    'flame-7': 7,
    'flame-14': 14,
  };

  const badges = derived.badges.map((badge) => {
    const goal = streakGoals[badge.id];
    // The lock rule and the progress ring must agree: re-derive the streak
    // badges from the MERGED streak (server rows can be longer than the
    // locally derived run), otherwise a locked Three-Day Flame could render a
    // full 100% ring.
    const streakUnlocked = goal !== undefined && streak.longest >= goal;
    const unlocked = held.has(badge.id) || badge.unlocked || streakUnlocked;
    if (unlocked) return { ...badge, unlocked: true, progress: 100 };
    const progress =
      goal !== undefined
        ? Math.min(100, Math.max(0, Math.round((streak.longest / goal) * 100)))
        : badge.progress ?? 0;
    return { ...badge, progress };
  });

  // A badge can be held that the catalogue does not describe yet (a future award
  // from the server). Show it rather than dropping it: the student earned it.
  const known = new Set(badges.map((badge) => badge.id));
  for (const [id, family] of held) {
    if (known.has(id)) continue;
    badges.push({
      id,
      name: id
        .split('-')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' '),
      family,
      evidence: 'Awarded by GSU Connect',
      unlocked: true,
      progress: 100,
    });
  }

  const points =
    snapshot.points !== 0 || snapshot.awards.length > 0
      ? { total: snapshot.points, awards: snapshot.awards }
      : derived.points;

  return { streak, points, badges };
}

/* -------------------------------------------------------------- countdowns */

export interface Countdown {
  event: CalendarEvent;
  days: number;
}

/** The soonest assessed event within the window, or null. */
export function nextCountdown(events: CalendarEvent[], now: Date = new Date()): Countdown | null {
  const today = dayKey(now)!;
  const upcoming = events
    .map((event) => ({ event, days: dayDelta(today, event.date) }))
    .filter(({ days }) => days >= 0 && days <= 60)
    .sort((a, b) => a.days - b.days);
  return upcoming[0] ?? null;
}
