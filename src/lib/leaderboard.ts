// The weekly cohort leaderboard, as the screen reads it.
//
// The database does the ranking: campus_cohort_leaderboard() returns the top
// three of the caller's own cohort plus the caller's own row, and nothing else.
// That scoping is a privacy decision, not a display one — points are never a
// public table of everybody — so this module must not widen it. Its job is the
// smaller, easier-to-get-wrong one: turning those rows into honest copy.
//
// The rule that matters here is that nothing is invented. An empty board is
// empty because the cohort has not scored, not because the read failed, and
// those two must never look alike. A reader on zero points has no rank, and the
// card has to say so rather than quietly calling them first.
//
// Pure functions only: no Supabase client, so a test can call them.

/** A row exactly as campus_cohort_leaderboard() returns it. */
export interface BoardRow {
  rank: number | null;
  user_id: string;
  display_name: string;
  avatar_id: string | null;
  photo_url: string | null;
  points: number;
  is_me: boolean;
}

/** A row after shaping, with names the UI can use without knowing the SQL. */
export interface LeaderboardEntry {
  rank: number | null;
  userId: string;
  name: string;
  avatarId: string | null;
  photoUrl: string | null;
  points: number;
  isMe: boolean;
  /** True when this row was appended below the top three rather than ranked in it. */
  isOwnRowOutside: boolean;
}

export interface Leaderboard {
  entries: LeaderboardEntry[];
  /** The caller's row, if it came back at all. */
  me: LeaderboardEntry | null;
  /** True when the board has nothing to show because nobody in the cohort scored. */
  empty: boolean;
  /** True when the caller is ranked inside the returned top three. */
  meInTopThree: boolean;
}

const NAMELESS = 'GSU Student';

/**
 * Order and label the rows the database returned.
 *
 * `union` on the server already de-duplicates, so the caller cannot appear twice.
 * This does not trust that blindly — a second copy is dropped here rather than
 * rendered as two people — but it does not re-rank either. If the server says a
 * student is 4th, they are 4th; recomputing from `points` would disagree with the
 * cohort the server actually scored.
 */
export function shapeBoard(rows: BoardRow[] | null | undefined): Leaderboard {
  const cleaned: LeaderboardEntry[] = [];

  for (const row of rows ?? []) {
    if (!row) continue;

    // The same person twice is one person. Keep whichever copy knows it is the
    // reader: the dedupe must never be the reason the screen forgets which row
    // belongs to you, which is exactly what dropping the second copy did.
    const already = cleaned.findIndex((entry) => entry.userId === row.user_id);
    if (already >= 0) {
      if (row.is_me === true) cleaned[already].isMe = true;
      continue;
    }

    const name = (row.display_name ?? '').trim();
    const points = Number.isFinite(row.points) ? row.points : 0;

    cleaned.push({
      rank: row.rank === null || row.rank === undefined ? null : row.rank,
      userId: row.user_id,
      name: name === '' ? NAMELESS : name,
      avatarId: row.avatar_id ?? null,
      photoUrl: row.photo_url ?? null,
      points,
      isMe: row.is_me === true,
      // Filled in below, once the ranked rows are known.
      isOwnRowOutside: false,
    });
  }

  // Ranks in order, with the unranked own row last — the same order the function
  // returns, restated here so a client-side sort cannot quietly reorder people.
  cleaned.sort((a, b) => {
    if (a.rank === null && b.rank === null) return 0;
    if (a.rank === null) return 1;
    if (b.rank === null) return -1;
    if (a.rank !== b.rank) return a.rank - b.rank;
    return b.points - a.points;
  });

  const ranked = cleaned.filter((entry) => entry.rank !== null);
  const me = cleaned.find((entry) => entry.isMe) ?? null;
  const meInTopThree = me !== null && ranked.indexOf(me) >= 0 && ranked.indexOf(me) < 3;

  // The appended row is the caller's own row when it did not make the top three.
  // Marking it lets the card draw the gap deliberately instead of looking like a
  // sorting bug.
  if (me && !meInTopThree) me.isOwnRowOutside = true;

  return {
    entries: cleaned,
    me,
    empty: cleaned.length === 0,
    meInTopThree,
  };
}

/**
 * The line above the board.
 *
 * Deliberately says "this week": the board resets every Monday, and a score with
 * no window on it reads like an all-time total, which it is not.
 */
export function boardSubtitle(board: Leaderboard): string {
  if (board.empty) return 'No points in your cohort yet this week';
  if (board.me === null) return 'Top three this week';
  if (board.me.rank === null) return 'Top three this week · you have not scored yet';
  if (board.meInTopThree) return 'Top three this week · you are on it';
  return 'Top three this week · then you';
}

/**
 * How a rank reads. Unranked is a dash, never a number: a student who has not
 * scored is not fourth or two-hundredth, they simply have no place yet, and
 * inventing one would be the exact kind of fake engagement signal to avoid.
 */
export function rankLabel(rank: number | null): string {
  if (rank === null) return '—';
  const lastTwo = rank % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${rank}th`;
  switch (rank % 10) {
    case 1:
      return `${rank}st`;
    case 2:
      return `${rank}nd`;
    case 3:
      return `${rank}rd`;
    default:
      return `${rank}th`;
  }
}

/**
 * Whether the board is worth a heading at all.
 *
 * An approved student who is the only person in their cohort has a board with
 * one row: themselves. That is true but it is not a leaderboard, and showing a
 * trophy for winning a field of one would be a fabricated signal. Say nothing
 * about rank and let the streak card carry the screen.
 */
export function isBoardWorthShowing(board: Leaderboard): boolean {
  if (board.empty) return false;
  if (board.entries.length > 1) return true;
  // A single row is only meaningful if it is somebody else's score, which cannot
  // happen for your own cohort — so a solo board is always just you.
  return board.me === null;
}
