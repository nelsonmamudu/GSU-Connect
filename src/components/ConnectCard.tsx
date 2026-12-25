import React, { useEffect, useState } from 'react';
import { BadgeCheck, Rotate3d } from 'lucide-react';
import { formatCompactLevelLabel, type AppUser } from '../types';
import { haptic } from '../lib/haptics';
import { usePrefersReducedMotion } from './ui/Glass';
import { UserAvatar } from './UserAvatar';

/**
 * Connect Card (Part 4 + Part 1 motion):
 * - Emerald glass gradient front & back (no QR / scan mark / dot matrix).
 * - Full name wraps cleanly (never cut off).
 * - Flips with 700ms soft spring (`--spring-soft`), instant under Reduce Motion.
 * - Single 900ms `.gx-card-shine-sweep` on flip only (not infinite).
 */

const CARD_BG: React.CSSProperties = {
  background: 'linear-gradient(150deg, #0F6248, #064d38 70%)',
};

const GOLD_DISC: React.CSSProperties = {
  background: 'radial-gradient(circle at 35% 30%, #FFD766, var(--gold) 55%, #E0A000)',
};

export function ConnectCardFront({
  user,
  shineKey = 0,
}: {
  user: AppUser;
  shineKey?: number;
}) {
  const identity = [
    user.department || user.faculty || 'Gombe State University',
    formatCompactLevelLabel(user.level, user.is_alumni) || 'Member',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div
      className="relative min-h-[232px] overflow-hidden rounded-[28px] p-5 text-left text-white shadow-card"
      style={CARD_BG}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[92px] -right-[52px] h-[160px] w-[160px] rounded-full opacity-90"
        style={GOLD_DISC}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-14 -right-6 h-24 w-24 rounded-full border border-white/20"
      />
      {shineKey > 0 && (
        <span
          key={shineKey}
          aria-hidden="true"
          className="gx-card-shine gx-card-shine-sweep pointer-events-none absolute inset-y-0 left-0 w-36 bg-gradient-to-r from-transparent via-white/25 to-transparent"
        />
      )}

      <div className="relative z-[1] flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2">
          <img
            src="/icon-tile.png"
            alt=""
            className="h-[22px] w-[22px] shrink-0 rounded-[6px] ring-1 ring-white/30"
          />
          <span className="truncate text-[11px] font-bold uppercase tracking-[0.12em] text-white/90">
            GSU Connect · Member
          </span>
        </span>
        {user.status === 'approved' ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2 py-[3px] text-[11px] font-bold text-[#0b6b4f]">
            <BadgeCheck className="h-3 w-3" aria-hidden="true" />
            Verified
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-white/90">
            <Rotate3d className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>

      <div className="relative z-[1] mt-4 flex items-center gap-3 pr-8">
        <UserAvatar
          name={user.fullName}
          photoURL={user.photoURL}
          avatarId={user.avatarId}
          size="xl"
          roundedClass="rounded-full"
          fallbackClassName="bg-white/15 text-white"
          className="shrink-0 ring-2 ring-white/30 max-[359px]:!h-12 max-[359px]:!w-12"
        />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 break-words font-display text-[19px] font-bold leading-[1.2] tracking-[-0.02em] min-[360px]:text-[20px]">
            {user.fullName}
          </p>
          <p className="mt-1 font-mono text-[13.5px] font-semibold tracking-[0.10em] text-white/90">
            {user.idNumber}
          </p>
        </div>
      </div>

      <div className="relative z-[1] mt-4 flex items-end justify-between gap-3">
        <p className="min-w-0 flex-1 text-[12.5px] leading-snug text-white/90 min-[360px]:text-[13px]">
          {identity}
        </p>
        <span className="inline-flex shrink-0 rounded-full border border-white/30 bg-white/10 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.2em] text-white/90">
          MEMBER
        </span>
      </div>
    </div>
  );
}

export function ConnectCardBack({
  user,
  shineKey = 0,
}: {
  user: AppUser;
  shineKey?: number;
}) {
  const memberKind =
    user.accountType === 'staff' ? 'Staff member' : user.is_alumni ? 'Graduate' : 'Student';

  return (
    <div
      className="relative flex min-h-[232px] flex-col justify-between overflow-hidden rounded-[28px] p-5 text-left text-white shadow-card"
      style={CARD_BG}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-14 h-40 w-40 rounded-full bg-white/10 blur-xl"
      />
      {shineKey > 0 && (
        <span
          key={shineKey}
          aria-hidden="true"
          className="gx-card-shine gx-card-shine-sweep pointer-events-none absolute inset-y-0 left-0 w-36 bg-gradient-to-r from-transparent via-white/25 to-transparent"
        />
      )}

      <div className="relative z-[1] flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/85">
          GSU Connect · Card
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white">
          {user.status === 'approved' && <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />}
          {user.status === 'approved' ? `Verified ${memberKind}` : memberKind}
        </span>
      </div>

      <div className="relative z-[1] my-auto py-3">
        <p className="font-display text-[22px] font-bold leading-tight tracking-[-0.02em]">
          Share to connect
        </p>
        <p className="mt-1.5 max-w-[34ch] text-[13.5px] leading-snug text-white/90">
          Anyone with GSU Connect can open your profile and message you from this card link.
        </p>
      </div>

      <p className="relative z-[1] text-[11.5px] leading-snug text-white/75">
        Not an official GSU ID. Independent student-built community.
      </p>
    </div>
  );
}

interface RotatingConnectCardProps {
  user: AppUser;
  flipped: boolean;
  onFlip: () => void;
}

export function RotatingConnectCard({ user, flipped, onFlip }: RotatingConnectCardProps) {
  const reduceMotion = usePrefersReducedMotion();
  const [shineKey, setShineKey] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    setShineKey((k) => k + 1);
  }, [flipped, reduceMotion]);

  return (
    <button
      type="button"
      data-connect-card="rotating"
      onClick={() => {
        haptic('light');
        onFlip();
      }}
      aria-pressed={flipped}
      aria-label={flipped ? 'Show front of connect card' : 'Flip connect card'}
      className="block w-full rounded-[28px] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 [perspective:1000px]"
    >
      {reduceMotion ? (
        flipped ? (
          <ConnectCardBack user={user} />
        ) : (
          <ConnectCardFront user={user} />
        )
      ) : (
        <div
          className={`relative min-h-[232px] transition-transform duration-[700ms] [transform-style:preserve-3d] [transition-timing-function:var(--spring-soft)] ${
            flipped ? '[transform:rotateY(180deg)]' : ''
          }`}
        >
          <div className="relative [backface-visibility:hidden]">
            <ConnectCardFront user={user} shineKey={!flipped ? shineKey : 0} />
          </div>
          <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <ConnectCardBack user={user} shineKey={flipped ? shineKey : 0} />
          </div>
        </div>
      )}
    </button>
  );
}
