import React from 'react';
import { Crown, Users } from 'lucide-react';
import { boardSubtitle, isBoardWorthShowing, rankLabel } from '../lib/leaderboard';
import type { Leaderboard, LeaderboardEntry } from '../lib/leaderboard';
import type { BoardState } from '../lib/campusEngagement';
import { DataSaverImg } from './DataSaverImg';

interface LeaderboardCardProps {
  state: BoardState;
}

/** A row's initial, for students with no photo. Never a generated face. */
function initial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '?';
}

const Avatar: React.FC<{ entry: LeaderboardEntry }> = ({ entry }) => {
  if (entry.photoUrl) {
    return (
      <DataSaverImg
        src={entry.photoUrl}
        displayWidth={64}
        alt=""
        className="h-8 w-8 shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-subtle text-[12px] font-extrabold text-brand-strong"
    >
      {initial(entry.name)}
    </span>
  );
};

const Row: React.FC<{ entry: LeaderboardEntry }> = ({ entry }) => (
  <li
    className={[
      'flex items-center gap-2.5 rounded-[14px] px-2 py-1.5',
      entry.isMe ? 'bg-brand-subtle' : '',
      entry.isOwnRowOutside ? 'mt-1.5 border-t border-dashed border-line pt-2.5' : '',
    ]
      .filter(Boolean)
      .join(' ')}
  >
    <span
      className={[
        'w-7 shrink-0 text-center font-mono text-[12px] font-bold tabular-nums',
        entry.rank === 1 ? 'text-accent-deep' : 'text-ink-muted',
      ].join(' ')}
      aria-label={entry.rank === null ? 'Not ranked yet' : `Rank ${entry.rank}`}
    >
      {rankLabel(entry.rank)}
    </span>
    <Avatar entry={entry} />
    <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">
      {entry.name}
      {entry.isMe && <span className="ml-1 text-[12px] font-bold text-brand">You</span>}
    </span>
    <span className="shrink-0 font-mono text-[12.5px] font-bold tabular-nums text-ink">
      {entry.points}
    </span>
  </li>
);

/**
 * The weekly cohort leaderboard on Me.
 *
 * Three states, kept visibly apart:
 *
 *   * `loading` — a quiet placeholder, not a zero;
 *   * `unavailable` — says the board could not be read, and does not pretend the
 *     cohort is empty;
 *   * `ready` — the top three and, if the reader is outside them, their own row.
 *
 * It renders nothing at all when the board is not worth showing (an empty
 * cohort, or a cohort of one). That is the same rule as the rest of the card: no
 * trophy where no field was won.
 */
export const LeaderboardCard: React.FC<LeaderboardCardProps> = ({ state }) => {
  if (state.status === 'loading') {
    return (
      <div className="rounded-[18px] border border-line bg-surface p-3.5">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-[0.08em] text-ink-muted">
          <Users className="h-3 w-3" aria-hidden="true" />
          Your cohort this week
        </p>
        <p className="mt-1.5 text-[12px] font-medium text-ink-muted">Working out the standings…</p>
      </div>
    );
  }

  if (state.status === 'unavailable' || !state.board) {
    return (
      <div className="rounded-[18px] border border-line bg-surface p-3.5">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-[0.08em] text-ink-muted">
          <Users className="h-3 w-3" aria-hidden="true" />
          Your cohort this week
        </p>
        <p className="mt-1.5 text-[12px] font-medium text-ink-muted">
          The standings could not be loaded. Your streak is unaffected.
        </p>
      </div>
    );
  }

  const board: Leaderboard = state.board;
  const show = isBoardWorthShowing(board);

  const ranked = board.entries.filter((entry) => entry.rank !== null);
  const unrankedMe = board.entries.find((entry) => entry.isMe && entry.rank === null) ?? null;

  return (
    <div className="rounded-[18px] border border-line bg-surface p-3.5">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-[0.08em] text-ink-muted">
          <Users className="h-3 w-3" aria-hidden="true" />
          Your cohort this week
        </p>
        {show && board.meInTopThree && (
          <span className="inline-flex items-center gap-1 rounded-full bg-accent-subtle px-2 py-0.5 text-[12px] font-extrabold text-accent-deep">
            <Crown className="h-3 w-3" aria-hidden="true" />
            Top three
          </span>
        )}
      </div>

      <p className="mb-2 text-[12px] font-medium leading-snug text-ink-muted">
        {boardSubtitle(board)}
      </p>

      {show ? (
        <ul className="space-y-0.5">
          {ranked.map((entry) => (
            <Row key={entry.userId} entry={entry} />
          ))}
          {unrankedMe && <Row key={unrankedMe.userId} entry={unrankedMe} />}
        </ul>
      ) : (
        <p className="text-[12px] font-medium leading-snug text-ink-muted">
          {board.empty
            ? 'When someone in your department and level earns points, they will show up here. Points reset every Monday.'
            : 'You are the only person in your cohort so far. Once others join, the standings appear here.'}
        </p>
      )}

      {/* The rule is only worth restating when there is a board to read it against;
          on an empty or solo board the paragraph above already said all of it. */}
      {show && (
        <p className="mt-2.5 border-t border-line pt-2 text-[12px] font-medium leading-snug text-ink-muted">
          Top three plus you. Only your department and level, and only this week&apos;s points.
        </p>
      )}
    </div>
  );
};
