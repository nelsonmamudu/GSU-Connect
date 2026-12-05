// Reading the persisted engagement tables.
//
// lib/engagement.ts can derive a points total and a streak from rows the app
// already holds, and that derivation stays: it is what makes the profile screen
// render something true before any of this has loaded, and it still names the
// badges a student has not earned yet.
//
// What it cannot do is remember. A derived streak has no idea someone opened the
// app on a day they posted nothing, it cannot hold a freeze across a missed day,
// and a badge disappears when the notice that earned it is deleted. The tables
// added in 20261241 fix that, and this module reads them.
//
// Everything here is best-effort, the same way lib/mediaAssets.ts is: if the
// migration has not run, if the request fails, or if the person is signed out,
// the caller keeps the derived numbers rather than showing zero. A failed read
// must never look like a lost streak.

import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import { REASON_LABELS } from './engagement';
import { shapeBoard } from './leaderboard';
import type { BoardRow, Leaderboard } from './leaderboard';
import type { BadgeFamily, EngagementSnapshot, PointReason, PointsBreakdown } from './engagement';

export interface EngagementState {
  snapshot: EngagementSnapshot | null;
  /** True once a read has finished, successfully or not. */
  settled: boolean;
}

interface LedgerRow {
  reason: string;
  points: number;
}

/* ------------------------------------------------------------------- cache */

let cached: EngagementSnapshot | null = null;
let cachedFor: string | null = null;
let loading: Promise<void> | null = null;
let tablesMissing = false;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

/** Drop the cache, e.g. on sign-out, so the next person never sees these numbers. */
export function forgetEngagement(): void {
  cached = null;
  cachedFor = null;
  loading = null;
  boardCache = null;
  boardFor = null;
  emit();
}

/**
 * Group ledger rows back into the shape the card renders.
 *
 * Rows arrive newest first but the order does not matter: they are summed per
 * reason, and a reason with no rows does not get an entry. That is why the list
 * shows "Days visited · 3 × 10" only after there are days to show.
 */
function groupAwards(rows: LedgerRow[]): PointsBreakdown['awards'] {
  const byReason = new Map<PointReason, { count: number; total: number }>();

  for (const row of rows) {
    const reason = row.reason as PointReason;
    if (!(reason in REASON_LABELS)) continue;
    const entry = byReason.get(reason) ?? { count: 0, total: 0 };
    entry.count += 1;
    entry.total += row.points;
    byReason.set(reason, entry);
  }

  return [...byReason.entries()]
    .map(([reason, { count, total }]) => ({
      reason,
      label: REASON_LABELS[reason].label,
      count,
      // With an uneven ledger (a correction, a milestone, a freeze) the average
      // is meaningless, so `each` reports the first award's worth and the total
      // is the real sum. Streak and moderation rows are the ones this happens to.
      each: count > 0 ? Math.round(total / count) : REASON_LABELS[reason].each,
      total,
    }))
    .sort((a, b) => b.total - a.total);
}

function dayKeyFromIso(value: string): string | null {
  // The database stores a `date`, so it already arrives as YYYY-MM-DD. Parsing it
  // with `new Date` would shift it by the viewer's timezone, which is exactly the
  // bug record_campus_activity() is written to avoid.
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value);
  return match ? match[1] : null;
}

function todayKey(): string {
  const now = new Date();
  const month = `${now.getMonth() + 1}`.padStart(2, '0');
  const day = `${now.getDate()}`.padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/* -------------------------------------------------------------------- load */

async function load(uid: string): Promise<void> {
  if (tablesMissing) return;

  const [ledger, streak, badges, days] = await Promise.all([
    supabase.from('campus_points').select('reason,points').eq('user_id', uid),
    supabase.from('campus_streaks').select('current_days,longest_days,freezes_left,last_active_on').eq('user_id', uid).maybeSingle(),
    supabase.from('campus_badges').select('badge_id,family').eq('user_id', uid),
    supabase.from('campus_daily_activity').select('day').eq('user_id', uid).order('day', { ascending: false }).limit(400),
  ]);

  // 42P01 is "relation does not exist": the migration has not run on this
  // project yet. 42501 is "permission denied": the tables exist but the read
  // grant is missing. Both mean the same thing to the caller.
  const fatal = [ledger.error, streak.error, badges.error, days.error].find(
    (error) => error && (error.code === '42P01' || error.code === '42501' || /does not exist|permission denied/i.test(error.message || '')),
  );
  if (fatal) {
    tablesMissing = true;
    return;
  }

  // Any other error is transient: leave the derived numbers alone and try again
  // on the next mount rather than poisoning the cache as "no tables".
  if (ledger.error || streak.error || badges.error || days.error) return;

  const rows = (ledger.data ?? []) as LedgerRow[];
  const streakRow = streak.data as
    | { current_days: number; longest_days: number; freezes_left: number; last_active_on: string | null }
    | null;

  const activeDays = ((days.data ?? []) as Array<{ day: string }>)
    .map((row) => dayKeyFromIso(row.day))
    .filter((key): key is string => Boolean(key));

  const lastActive = streakRow?.last_active_on ? dayKeyFromIso(streakRow.last_active_on) : null;

  cached = {
    points: rows.reduce((sum, row) => sum + row.points, 0),
    awards: groupAwards(rows),
    streak: streakRow
      ? {
          current: streakRow.current_days,
          longest: streakRow.longest_days,
          freezes: streakRow.freezes_left,
          activeToday: lastActive === todayKey(),
        }
      : null,
    badges: ((badges.data ?? []) as Array<{ badge_id: string; family: string }>).map((row) => ({
      id: row.badge_id,
      family: row.family as BadgeFamily,
    })),
    activeDays,
  };
  cachedFor = uid;
  emit();
}

/* ------------------------------------------------------------------- clock */

/**
 * Count today, once, and refresh the streak.
 *
 * `record_campus_activity` takes the *local* day from the caller, which is why
 * this sends `todayKey()` rather than letting the server use its own date: a
 * student in Kano is not on the same calendar day as the database's UTC clock
 * for part of every evening. The function is idempotent per day, so calling it on
 * every mount is safe and a reload does not inflate the run.
 */
async function markToday(uid: string): Promise<void> {
  if (tablesMissing) return;
  try {
    await supabase.rpc('record_campus_activity', { p_day: todayKey(), p_counted_by: 'visit' });
  } catch {
    // Best-effort. A failed clock-in is not worth a broken screen, and the next
    // mount tries again.
    return;
  }
  // Re-read so the streak the card shows is the one that was just written.
  await load(uid);
}

/**
 * Count a finished Focus Room session toward today's streak.
 *
 * Uses the same idempotent `record_campus_activity` RPC as daily visits with
 * `p_counted_by: 'focus'`, then re-reads the snapshot so the header flame,
 * StreakCard and leaderboard refresh without a reload. Returns `false` when
 * offline, signed out, or the engagement migration has not run, so the caller
 * never claims a sync that did not happen.
 */
export async function recordFocusSessionComplete(uid: string): Promise<{
  synced: boolean;
  snapshot: EngagementSnapshot | null;
}> {
  if (!uid || tablesMissing) return { synced: false, snapshot: null };
  try {
    const { error } = await supabase.rpc('record_campus_activity', {
      p_day: todayKey(),
      p_counted_by: 'focus',
    });
    if (error) {
      if (
        error.code === '42883' ||
        error.code === 'PGRST202' ||
        error.code === '42501' ||
        /does not exist|permission denied/i.test(error.message || '')
      ) {
        tablesMissing = true;
      }
      return { synced: false, snapshot: null };
    }
  } catch {
    return { synced: false, snapshot: null };
  }
  await load(uid);
  return {
    synced: cachedFor === uid && cached !== null,
    snapshot: cachedFor === uid ? cached : null,
  };
}

/* -------------------------------------------------------------------- hook */

/**
 * The persisted engagement for a signed-in person.
 *
 * Returns `settled: false` until the first read completes, so the caller can
 * keep showing the derived numbers for that first frame instead of flashing a
 * zero. On sign-out everything is cleared, not just replaced.
 */
export function useEngagement(uid: string | null): EngagementState {
  const [state, setState] = useState<EngagementState>(() =>
    uid && cachedFor === uid ? { snapshot: cached, settled: true } : { snapshot: null, settled: false },
  );

  const sync = useCallback(() => {
    if (!uid) {
      setState({ snapshot: null, settled: true });
      return;
    }
    setState({ snapshot: cachedFor === uid ? cached : null, settled: true });
  }, [uid]);

  useEffect(() => {
    if (!uid) {
      forgetEngagement();
      setState({ snapshot: null, settled: true });
      return;
    }

    if (cachedFor === uid) {
      setState({ snapshot: cached, settled: true });
    }

    let active = true;
    listeners.add(sync);

    const run = async () => {
      if (loading) {
        await loading;
        if (active) sync();
        return;
      }
      loading = markToday(uid).finally(() => {
        loading = null;
      });
      await loading;
      if (active) sync();
    };

    void run();

    return () => {
      active = false;
      listeners.delete(sync);
    };
  }, [uid, sync]);

  return state;
}


/* -------------------------------------------------------------- leaderboard */

/**
 * Where the weekly cohort board stands.
 *
 * `status` is deliberately three-valued. A read that has not happened yet, a
 * read that failed, and a board with no scores are three different facts, and
 * only the last one means "nobody has scored". Collapsing a failure into an
 * empty board would show a student a blank ranking on a flaky connection and
 * imply their cohort did nothing all week.
 */
export type BoardStatus = 'loading' | 'ready' | 'unavailable';

export interface BoardState {
  status: BoardStatus;
  board: Leaderboard | null;
}

// Keyed by uid so signing out cannot leak the previous person's board, and
// reset by forgetEngagement() alongside the rest of the cache.
let boardCache: BoardState | null = null;
let boardFor: string | null = null;

/**
 * Read the board once per sign-in.
 *
 * The function is stable `security definer` and returns only the rows the caller
 * is allowed to see, so there is no filtering to do here — and nothing to widen.
 */
async function loadBoard(uid: string): Promise<BoardState> {
  try {
    const { data, error } = await supabase.rpc('campus_cohort_leaderboard');
    if (error) {
      // 42883 / PGRST202: the migration has not run on this project yet. That is
      // the same situation as the tables being absent, not an error to show.
      if (error.code === '42883' || error.code === 'PGRST202' || /does not exist/i.test(error.message || '')) {
        return { status: 'unavailable', board: null };
      }
      return { status: 'unavailable', board: null };
    }
    return { status: 'ready', board: shapeBoard((data ?? []) as BoardRow[]) };
  } catch {
    return { status: 'unavailable', board: null };
  }
}

/**
 * The board for a signed-in person, kept in step with the rest of engagement.
 *
 * Refreshed when the engagement snapshot changes, because scoring and the board
 * move together: a student who just earned a day's points should not have to
 * reload to see where that put them.
 */
export function useLeaderboard(uid: string | null, refreshKey?: unknown): BoardState {
  const [state, setState] = useState<BoardState>(() =>
    boardFor === uid && boardCache ? boardCache : { status: 'loading', board: null },
  );

  useEffect(() => {
    if (!uid) {
      setState({ status: 'loading', board: null });
      return;
    }

    let active = true;
    setState((previous) => (previous.status === 'ready' ? previous : { status: 'loading', board: null }));

    void loadBoard(uid).then((next) => {
      if (!active) return;
      boardCache = next;
      boardFor = uid;
      setState(next);
    });

    return () => {
      active = false;
    };
  }, [uid, refreshKey]);

  return state;
}
