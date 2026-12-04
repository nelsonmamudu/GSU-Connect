import React from 'react';
import { BookOpen, Flame, HandHeart, Sparkles, Trophy } from 'lucide-react';
import type { Badge, BadgeFamily, PointsBreakdown, StreakState } from '../lib/engagement';

interface StreakCardProps {
  streak: StreakState;
  points: PointsBreakdown;
  badges: Badge[];
}

const FAMILY: Record<BadgeFamily, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  academic: { label: 'Academic', icon: BookOpen },
  social: { label: 'Social', icon: Sparkles },
  consistency: { label: 'Consistency', icon: Flame },
  service: { label: 'Service', icon: HandHeart },
};

/**
 * Streak, points and badges on Me.
 *
 * Everything here is derived from rows that exist (see lib/engagement.ts), so
 * the card states its rule rather than hiding one: a streak is "a day you
 * opened GSU Connect or posted", and every badge names the act that earned it.
 * Locked badges are shown dimmed with their requirement, which is what makes
 * the shelf a to-do list instead of a trophy case.
 */
export const StreakCard: React.FC<StreakCardProps> = ({ streak, points, badges }) => {
  const unlocked = badges.filter((badge) => badge.unlocked);
  const locked = badges.filter((badge) => !badge.unlocked);
  const nextBadge = locked[0];
  const days = streak.current;

  return (
    <section aria-label="Your engagement" className="space-y-2.5">
      {/* The prototype's dark "Scholar" card: yellow badge, points, flame and
          one progress bar. Every figure is still a derived count, not a score. */}
      <div className="rounded-3xl bg-[#131d17] p-4 text-white dark:bg-[#1b2a21]">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent font-display text-xl font-extrabold text-on-accent">
            {unlocked.length}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="font-display text-lg font-bold">Scholar</p>
            <p className="mt-0.5 text-xs text-white/60">
              {points.total} {points.total === 1 ? 'point' : 'points'} · {unlocked.length} of{' '}
              {badges.length} badges
            </p>
          </div>
          <p className="flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-sm font-bold tabular-nums">
            <Flame className="h-4 w-4 text-[#ff7066]" aria-hidden="true" fill="currentColor" />
            {days}
          </p>
        </div>
        <div
          role="progressbar"
          aria-label="Badges unlocked"
          aria-valuemin={0}
          aria-valuemax={badges.length}
          aria-valuenow={unlocked.length}
          className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#2fd687] to-[#ffd23f]"
            style={{ width: `${badges.length ? Math.round((unlocked.length / badges.length) * 100) : 0}%` }}
          />
        </div>
        <p className="mt-2 text-[11.5px] font-medium leading-snug text-white/60">
          {days === 0
            ? 'Open the app or post to start your streak.'
            : streak.activeToday
              ? 'Counted today. See you tomorrow.'
              : 'Open the app or post to count today.'}
        </p>
      </div>

      {/* Points: only awards the schema can prove, each with its count. */}
      {points.awards.length > 0 && (
        <div className="rounded-[18px] border border-line bg-surface p-3.5">
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.08em] text-ink-muted">
            <Trophy className="h-3 w-3" aria-hidden="true" />
            How your points were earned
          </p>
          <ul className="space-y-1.5">
            {points.awards.map((award) => (
              <li key={award.reason} className="flex items-baseline justify-between gap-2 text-[12.5px]">
                <span className="min-w-0 truncate font-medium text-ink-body">
                  {award.label} · {award.count} × {award.each}
                </span>
                <span className="shrink-0 font-mono font-bold tabular-nums text-ink">
                  +{award.total}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Badges: unlocked in colour, locked dimmed with their requirement. */}
      <div className="rounded-[18px] border border-line bg-surface p-3.5">
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-ink-muted">
            Badges
          </p>
          <p className="text-[11px] font-semibold text-ink-muted">
            {unlocked.length} of {badges.length}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {unlocked.map((badge) => {
            const Icon = FAMILY[badge.family].icon;
            return (
              <span
                key={badge.id}
                title={`${badge.name} — ${badge.evidence}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-subtle px-2.5 py-1 text-[11.5px] font-bold text-brand-strong"
              >
                <Icon className="h-3 w-3" aria-hidden="true" />
                {badge.name}
              </span>
            );
          })}
          {locked.slice(0, 3).map((badge) => {
            const Icon = FAMILY[badge.family].icon;
            return (
              <span
                key={badge.id}
                title={`Locked — ${badge.evidence}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-sunken px-2.5 py-1 text-[11.5px] font-semibold text-ink-muted"
              >
                <Icon className="h-3 w-3" aria-hidden="true" />
                {badge.name}
              </span>
            );
          })}
        </div>

        {nextBadge && (
          <p className="mt-2.5 border-t border-line pt-2 text-[11.5px] font-medium leading-snug text-ink-muted">
            <span className="font-bold text-ink-soft">Next:</span> {nextBadge.evidence.toLowerCase()}.
          </p>
        )}
      </div>
    </section>
  );
};
