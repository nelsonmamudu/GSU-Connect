import React from 'react';
import { BadgeCheck, Rotate3d } from 'lucide-react';
import { formatCompactLevelLabel, type AppUser } from '../types';
import { haptic } from '../lib/haptics';
import { usePrefersReducedMotion } from './ui/Glass';
import { UserAvatar } from './UserAvatar';

/**
 * LOCKED PRODUCT SIGNATURE (see docs/product-invariants.md):
 * The rotating connect card must survive every redesign of Profile / You.
 * It lives behind the hero's "My card" button inside the "My connect card"
 * sheet — never flattened into a static inline block on the Profile scroll —
 * and always rotates front <-> back in 3D on tap (instant swap under reduced
 * motion), with both identity and member-mark faces kept intact.
 */

const DOT_TEXTURE: React.CSSProperties = {
  backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.16) 1px, transparent 1px)',
  backgroundSize: '14px 14px',
};

export function ConnectCardFront({ user }: { user: AppUser }) {
  return (
    <div className="relative h-[232px] overflow-hidden rounded-[28px] bg-[#064d38] p-5 text-left text-white shadow-card">
      <span aria-hidden="true" className="pointer-events-none absolute inset-0" style={DOT_TEXTURE} />
      {/* Decorative Harmattan gold stays tucked into the bottom-right corner,
          behind no text so every label on the deep green keeps AAA contrast. */}
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 -right-20 h-36 w-36 rounded-full bg-gold/90" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-14 -right-6 h-24 w-24 rounded-full border border-white/20" />

      <div className="relative flex items-center justify-between gap-2">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.10em] text-white/90 min-[360px]:text-[11.5px] min-[360px]:tracking-[0.14em]">
          GSU Connect · Member card
        </p>
        <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-white/90">
          <Rotate3d className="h-4 w-4" aria-hidden="true" />
          <span className="max-[359px]:sr-only">Tap to flip</span>
        </span>
      </div>

      <div className="relative mt-5 flex items-center gap-3">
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
          <div className="flex items-center gap-1.5">
            <p className="truncate font-display text-[18px] font-bold leading-tight tracking-[-0.02em] min-[360px]:text-[21px]">
              {user.fullName}
            </p>
            {user.status === 'approved' && (
              <BadgeCheck className="h-5 w-5 shrink-0 text-white" aria-label="Verified member" />
            )}
          </div>
          <p className="mt-1 text-[12.5px] leading-snug text-white/90 min-[360px]:text-[13.5px]">
            <span className="block truncate">{user.department || user.faculty || 'Gombe State University'}</span>
            <span className="text-white/90">
              {formatCompactLevelLabel(user.level, user.is_alumni) || 'Member'}
            </span>
          </p>
        </div>
      </div>

      <p className="relative mt-5 font-mono text-[14.5px] font-semibold tracking-[0.10em] text-white/90">
        {user.idNumber}
      </p>
    </div>
  );
}

export function ConnectCardBack({ user }: { user: AppUser }) {
  // Deterministic decorative member mark from the user's ID (not a live QR credential).
  const seed = [...`${user.uid}:${user.idNumber}`].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const memberKind =
    user.accountType === 'staff' ? 'staff member' : user.is_alumni ? 'graduate' : 'student';

  return (
    <div className="relative flex h-[232px] flex-col overflow-hidden rounded-[28px] bg-[#064d38] p-3.5 shadow-card">
      <span aria-hidden="true" className="pointer-events-none absolute inset-0" style={DOT_TEXTURE} />
      <div className="relative flex flex-1 items-center gap-3 rounded-[20px] bg-white px-3.5 py-3 text-left sm:gap-4 sm:px-4">
        <div
          className="grid h-[84px] w-[84px] shrink-0 grid-cols-6 gap-[3px] rounded-xl bg-white p-1.5 ring-1 ring-[#14181b]/10 sm:h-[96px] sm:w-[96px]"
          aria-hidden="true"
        >
          {Array.from({ length: 36 }, (_, i) => (
            <span
              key={i}
              className={`rounded-[2px] ${
                ((seed >>> (i % 24)) + i * 7 + (i % 5)) % 3 === 0 ? 'bg-[#14181b]' : 'bg-[#14181b]/10'
              }`}
            />
          ))}
        </div>
        <div className="min-w-0">
          <p className="font-display text-[16.5px] font-extrabold leading-tight tracking-[-0.02em] text-[#14181b] sm:text-[18px]">
            Share to connect.
          </p>
          <p className="mt-1.5 text-[13px] font-semibold leading-snug text-[#14181b] min-[360px]:text-[13.5px]">
            {user.status === 'approved' ? `Verified ${memberKind}` : memberKind}{' '}
            {user.status === 'approved' && (
              <BadgeCheck className="inline-block h-4 w-4 align-[-2px] text-[#0b6b4f]" aria-hidden="true" />
            )}
          </p>
          <p className="mt-0.5 text-[12.5px] text-[#3d454d]">GSU Connect</p>
        </div>
      </div>
      <p className="relative pt-2 text-center text-[11.5px] leading-snug text-white/90">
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
          className={`relative h-[232px] transition-transform duration-700 [transform-style:preserve-3d] [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${
            flipped ? '[transform:rotateY(180deg)]' : ''
          }`}
        >
          <div className="absolute inset-0 [backface-visibility:hidden]">
            <ConnectCardFront user={user} />
          </div>
          <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <ConnectCardBack user={user} />
          </div>
        </div>
      )}
    </button>
  );
}
