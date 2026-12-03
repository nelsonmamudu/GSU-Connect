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
      {/* Streak: amber-to-coral wash, the one place the two role colours meet. */}
      <div className="relative overflow-hidden rounded-[22px] border border-accent-line bg-accent-subtle p-4">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-coral/10"
        />
        <div className="relative flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-coral/15 text-coral">
            <Flame className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-accent-deep">
              Streak
            </p>
            <p className="font-display text-[22px] font-extrabold leading-tight tracking-[-0.03em] text-ink">
              {days === 0
                ? streak.longest > 0
                  ? `Best run: ${streak.longest} ${streak.longest === 1 ? 'day' : 'days'}`
                  : 'Start a streak today'
                : `${days} ${days === 1 ? 'day' : 'days'} in a row`}
            </p>
            <p className="mt-0.5 text-[11.5px] font-medium leading-snug text-ink-muted">
              {streak.activeToday
                ? 'Counted today. See you tomorrow.'
                : 'Open the app or post to count today.'}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.06em] text-ink-muted">
              Points
            </p>
            <p className="font-mono text-[17px] font-bold tabular-nums text-ink">{points.total}</p>
          </div>
        </div>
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
