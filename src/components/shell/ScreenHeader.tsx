import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Bell, ChevronLeft } from 'lucide-react';
import type { AppUser } from '../../types';
import { UserAvatar } from '../UserAvatar';
import { haptic } from '../../lib/haptics';

// The inbox pulls in GlassSheet (vaul + gesture), push registration and the
// notifications service. None of that belongs in the signed-out first load:
// the shell header mounts after auth, so the chunk streams alongside Pulse.
const NotificationCentre = lazy(() =>
  import('../NotificationCentre').then((m) => ({ default: m.NotificationCentre })),
);

export function greetingForHour(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function AvatarButton({
  user,
  active,
  onClick,
}: {
  user: AppUser;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        haptic('light');
        onClick();
      }}
      aria-label={`Open your profile, ${user.fullName}`}
      aria-current={active ? 'page' : undefined}
      title="Your profile"
      className={`gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full transition-shadow ${
        active ? 'ring-2 ring-brand ring-offset-2 ring-offset-bg' : ''
      }`}
    >
      <UserAvatar
        name={user.fullName}
        photoURL={user.photoURL}
        avatarId={user.avatarId}
        size="md"
        roundedClass="rounded-full"
        fallbackClassName="bg-brand text-on-brand"
      />
    </button>
  );
}

interface ScreenHeaderProps {
  title: string;
  /** Serif italic greeting on Pulse, or week/semester line on Campus. */
  eyebrow?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  user: AppUser;
  onOpenProfile: () => void;
  /** Hide the avatar button on the Profile screen itself. */
  hideAvatar?: boolean;
  showBell?: boolean;
  onOpenLink: (link: string | null) => void;
  /** Pushed sub-view: renders a 44px back chevron instead of a large title. */
  onBack?: () => void;
  backLabel?: string;
}

/**
 * Large title (38 / 800 display, −0.04em) that collapses into a `.glass-bar`
 * once the page scrolls past 28px: the glass bar and hairline fade in and the
 * small title rises 6px over 300ms (Blueprint §12).
 *
 * Only turns on `.glass-bar` after scrolling, so an unscrolled top of screen
 * spends zero glass layers on the header.
 */
export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  eyebrow,
  subtitle,
  actions,
  user,
  onOpenProfile,
  hideAvatar = false,
  showBell = false,
  onOpenLink,
  onBack,
  backLabel = 'Back',
}) => {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    let raf = 0;
    const threshold = onBack ? 4 : 28;
    const update = () => {
      raf = 0;
      setCollapsed(window.scrollY > threshold);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [onBack, title]);

  const barSolid = collapsed;

  // The sticky bar MUST be a sibling of the large title <header> (not nested
  // inside it): an element can only stick within its parent's box, and the
  // parent flex column in App.tsx spans the full page height.
  return (
    <>
      <div
        className={`sticky top-0 z-30 pt-[env(safe-area-inset-top,0px)] transition-[background-color,box-shadow] duration-300 ${
          barSolid ? 'glass-bar' : 'bg-transparent'
        }`}
      >
        <div className="mx-auto flex min-h-[60px] w-full max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            {onBack && (
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  onBack();
                }}
                aria-label={backLabel}
                data-shell-back="true"
                className={`gx-press -ml-1 grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink ${
                  barSolid ? 'hover:bg-sunken' : 'glass'
                }`}
              >
                <ChevronLeft className="h-6 w-6" aria-hidden="true" />
              </button>
            )}
            <span
              aria-hidden={!onBack}
              className={`truncate font-display text-[19px] font-bold tracking-[-0.02em] text-ink transition-[opacity,transform] duration-300 ease-out ${
                barSolid ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-1.5 opacity-0'
              }`}
            >
              {title}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {actions}
            {showBell && (
              <Suspense
                fallback={
                  <span
                    aria-hidden="true"
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2"
                  >
                    <Bell className="h-5 w-5" />
                  </span>
                }
              >
                <NotificationCentre uid={user.uid} onOpenLink={onOpenLink} barSolid={barSolid} />
              </Suspense>
            )}
            {!hideAvatar && <AvatarButton user={user} onClick={onOpenProfile} />}
          </div>
        </div>
      </div>

      {!onBack && (
        <header className="relative z-20 mx-auto w-full max-w-6xl px-5 pb-4 pt-1 sm:px-6 lg:px-8">
          {eyebrow && (
            <div className="mb-1 font-serif text-[19px] font-medium italic leading-snug text-ink-2">
              {eyebrow}
            </div>
          )}
          <h1 className="font-display text-[38px] font-extrabold leading-[1.04] tracking-[-0.04em] text-ink">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 text-[15px] font-medium leading-snug text-ink-2">{subtitle}</p>
          )}
        </header>
      )}
    </>
  );
};
