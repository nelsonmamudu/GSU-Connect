import React from 'react';
import { normalizeUserRole, roleLabel, UserRole } from '../types';

interface RoleBadgeProps {
  role: UserRole | string;
  showStudent?: boolean;
  inverted?: boolean;
  compact?: boolean;
  /** Optional server-derived owner signal retained as a fail-safe for stale rows. */
  founder?: boolean;
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({
  role,
  showStudent = false,
  inverted = false,
  compact = false,
  founder = false,
}) => {
  const canonicalRole = founder ? 'founder' : normalizeUserRole(role) || 'student';
  if (canonicalRole === 'student' && !showStudent) return null;

  // Blueprint §05 / RolePill: every role pill is an ink-on-soft pair that
  // passes WCAG AA in both themes — Green class reps, Sky lecturers,
  // Gold founder & admins, Pink alumni.
  const tone = inverted
    ? 'bg-white/20 text-white ring-1 ring-white/25'
    : canonicalRole === 'founder' ||
        canonicalRole === 'faculty_admin' ||
        canonicalRole === 'dept_admin'
      ? 'bg-gold-soft text-gold-ink'
      : canonicalRole === 'lecturer'
        ? 'bg-sky-soft text-sky-ink'
        : canonicalRole === 'class_rep'
          ? 'bg-tint-bg text-brand'
          : canonicalRole === 'alumni'
            ? 'bg-pink-soft text-pink-ink'
            : 'bg-tint-bg text-brand';

  // Final §5 Role chip: 7px radius tint chip (11–12px semibold).
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap ${compact ? 'rounded-[7px] px-1.5 py-0.5 text-[11px]' : 'rounded-full px-2 py-[3px] text-[12px]'} font-semibold leading-none ${tone}`}
    >
      {compact && canonicalRole === 'dept_admin' ? 'Dept Admin' : roleLabel(canonicalRole)}
    </span>
  );
};
