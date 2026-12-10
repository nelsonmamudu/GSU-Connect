import type { Timestamp } from '../types';

/**
 * Server-backed Pulse polls (Blueprint §07, migration 20261244).
 *
 * Polls live on `confessions.poll_question` / `poll_options` with one vote per
 * approved student in `public.poll_votes`, cast through `vote_on_post_poll`.
 * Voter identities stay private to each voter; clients receive per-option
 * tallies and their own choice.
 */

export const POLL_MAX_QUESTION = 160;
export const POLL_MAX_OPTION = 60;
export const POLL_MIN_OPTIONS = 2;
export const POLL_MAX_OPTIONS = 4;
export const POLL_DURATION_MS = 72 * 60 * 60 * 1000;

export interface PostPoll {
  question: string;
  options: string[];
  /** Per-option server vote counts (same length as `options`). */
  counts: number[];
  totalVotes: number;
  /** Index this student voted for, or null when they have not voted. */
  myVote: number | null;
  endsAt?: Timestamp | null;
}

export interface PollDraft {
  question: string;
  options: string[];
}

export function validatePollDraft(question: string, rawOptions: string[]): {
  draft: PollDraft | null;
  error: string | null;
} {
  const q = question.trim();
  if (!q) return { draft: null, error: 'Add a question for your poll.' };
  if (q.length > POLL_MAX_QUESTION) {
    return { draft: null, error: `Keep the question under ${POLL_MAX_QUESTION} characters.` };
  }
  const options = rawOptions.map((o) => o.trim()).filter(Boolean);
  if (options.length < POLL_MIN_OPTIONS) {
    return { draft: null, error: 'A poll needs a question and at least two options.' };
  }
  if (options.length > POLL_MAX_OPTIONS) {
    return { draft: null, error: `A poll can have at most ${POLL_MAX_OPTIONS} options.` };
  }
  if (options.some((o) => o.length > POLL_MAX_OPTION)) {
    return { draft: null, error: `Keep each option under ${POLL_MAX_OPTION} characters.` };
  }
  if (new Set(options.map((o) => o.toLowerCase())).size !== options.length) {
    return { draft: null, error: 'Each poll option needs to be different.' };
  }
  return { draft: { question: q, options }, error: null };
}

export function timestampToMs(ts?: Timestamp | null): number | null {
  if (!ts) return null;
  const ms = ts.toMillis?.();
  return typeof ms === 'number' && Number.isFinite(ms) ? ms : null;
}

export function isPollClosed(poll: Pick<PostPoll, 'endsAt'>, nowMs = Date.now()): boolean {
  const end = timestampToMs(poll.endsAt);
  return end !== null && end <= nowMs;
}

/** Results are shown once the reader has voted or once voting has closed. */
export function shouldShowPollResults(
  poll: Pick<PostPoll, 'myVote' | 'endsAt'>,
  nowMs = Date.now(),
): boolean {
  return poll.myVote !== null || isPollClosed(poll, nowMs);
}

/**
 * Caption and poll question are two fields, and posters routinely fill both with
 * nearly the same sentence ("Where should we hold revision?" / "Revision venue
 * for ENV 201?"). Rendering both printed the question twice in a row, so treat
 * them as one line when the wording carries no new information.
 */
export function samePollWording(
  caption: string | null | undefined,
  question: string | null | undefined,
): boolean {
  const words = (value: string | null | undefined) =>
    (value || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .split(' ')
      .filter((word) => word.length > 2);
  const a = words(question);
  if (a.length === 0) return true;
  const b = new Set(words(caption));
  if (b.size === 0) return false;
  const shared = a.filter((word) => b.has(word)).length;
  return shared / a.length >= 0.6;
}

export function formatPollTimeLeft(
  endsAt?: Timestamp | null,
  nowMs = Date.now(),
): string {
  const end = timestampToMs(endsAt);
  if (end === null) return '';
  const remaining = end - nowMs;
  if (remaining <= 0) return 'Final results';
  const minutes = Math.ceil(remaining / 60_000);
  if (minutes < 60) return `${minutes}m left`;
  const hours = Math.ceil(minutes / 60);
  if (hours < 48) return `${hours}h left`;
  return `${Math.ceil(hours / 24)}d left`;
}

export interface PollTallyRow {
  option_index?: number | string | null;
  vote_count?: number | string | null;
}

export function buildPollTallies(
  rows: PollTallyRow[] | null | undefined,
  optionCount: number,
): number[] {
  const counts = Array.from({ length: Math.max(0, optionCount) }, () => 0);
  for (const row of rows ?? []) {
    const idx = Number(row.option_index);
    const count = Number(row.vote_count);
    if (Number.isInteger(idx) && idx >= 0 && idx < counts.length && Number.isFinite(count)) {
      counts[idx] = Math.max(0, count);
    }
  }
  return counts;
}

export function buildPostPoll(input: {
  question: string;
  options: string[];
  endsAt?: Timestamp | null;
  tallies?: PollTallyRow[] | null;
  myVote?: number | null;
}): PostPoll | null {
  const options = input.options.filter((o) => typeof o === 'string');
  const question = input.question.trim();
  if (!question || options.length < POLL_MIN_OPTIONS) return null;
  const counts = buildPollTallies(input.tallies, options.length);
  const myVote =
    typeof input.myVote === 'number' &&
    Number.isInteger(input.myVote) &&
    input.myVote >= 0 &&
    input.myVote < options.length
      ? input.myVote
      : null;
  return {
    question,
    options,
    counts,
    totalVotes: counts.reduce((sum, n) => sum + n, 0),
    myVote,
    endsAt: input.endsAt ?? null,
  };
}

/* -------------------------------------------------------------------------- */
/* Legacy [[poll]] posts (written before 20261244)                             */
/* -------------------------------------------------------------------------- */

const POLL_MARKER = '[[poll]]';

export function parseLegacyPoll(text: string): { poll: { q: string; o: string[] }; caption: string } | null {
  if (!text.startsWith(POLL_MARKER)) return null;
  const rest = text.slice(POLL_MARKER.length);
  const newline = rest.indexOf('\n');
  const json = newline === -1 ? rest : rest.slice(0, newline);
  try {
    const parsed = JSON.parse(json) as { q?: unknown; o?: unknown };
    if (!parsed || typeof parsed.q !== 'string' || !Array.isArray(parsed.o)) return null;
    return {
      poll: { q: parsed.q, o: parsed.o.filter((o): o is string => typeof o === 'string') },
      caption: newline === -1 ? '' : rest.slice(newline + 1),
    };
  } catch {
    return null;
  }
}
