import React from 'react';
import { normalizeUserRole, roleLabel, UserRole } from '../types';

interface RoleBadgeProps {
  role: UserRole | string;
  showStudent?: boolean;
  inverted?: boolean;
  /** Optional server-derived owner signal retained as a fail-safe for stale rows. */
  founder?: boolean;
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({
  role,
  showStudent = false,
  inverted = false,
  founder = false,
}) => {
  const canonicalRole = founder ? 'founder' : normalizeUserRole(role) || 'student';
  if (canonicalRole === 'student' && !showStudent) return null;

  const tone =
    canonicalRole === 'founder'
      ? inverted
        ? 'text-warn-line bg-white/15 ring-1 ring-warn-line/40'
        : 'text-warn bg-warn-line/80 dark:bg-warn-bg/70 ring-1 ring-warn/30'
      : inverted
        ? 'text-success-line bg-white/15'
        : canonicalRole === 'faculty_admin'
          ? 'text-brand bg-brand-subtle/80 dark:bg-brand-subtle/80'
          : canonicalRole === 'lecturer'
            ? 'text-warn bg-warn-line/80 dark:bg-warn-bg/70'
            : canonicalRole === 'dept_admin' || canonicalRole === 'class_rep'
              ? 'text-success bg-success-line/80 dark:bg-success-bg/70'
              : 'text-ink-body bg-sunken dark:text-ink-soft';

  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[12px] font-semibold tracking-tight whitespace-nowrap shrink-0 ${tone}`}
    >
      {roleLabel(canonicalRole)}
    </span>
  );
};
