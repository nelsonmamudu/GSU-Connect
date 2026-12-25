import React, { Suspense, useEffect, useState } from 'react';
import { lazyChunk } from '../../lib/lazyChunk';
import { Bell, ChevronLeft } from 'lucide-react';
import type { AppUser } from '../../types';
import { UserAvatar } from '../UserAvatar';
import { BrandMark } from '../system/BrandMark';
import { haptic } from '../../lib/haptics';
import { focusRing } from '../ui/styles';
import { GlassBend } from '../system/GlassBend';

// Lazy so push registration + the notifications service stay out of the
// signed-out first load; loads alongside the signed-in shell.
const NotificationBell = lazyChunk(() =>
  import('../NotificationCentre').then((m) => ({ default: m.NotificationBell })),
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
  online = true,
  size = 'md',
  onClick,
}: {
  user: AppUser;
  active?: boolean;
  online?: boolean;
  /** The design's Home bar uses the 32px avatar; pushed bars keep 40px. */
  size?: 'sm' | 'md';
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
      className={`gx-press relative grid h-11 w-11 shrink-0 place-items-center rounded-full transition-shadow ${focusRing} ${
        active ? 'ring-2 ring-brand ring-offset-2 ring-offset-bg' : ''
      }`}
    >
      <UserAvatar
        name={user.fullName}
        photoURL={user.photoURL}
        avatarId={user.avatarId}
        size={size}
        roundedClass="rounded-full"
        online={online}
        fallbackClassName="bg-brand-fill text-on-brand"
      />
    </button>
  );
}

interface ScreenHeaderProps {
  title: string;
  /** 15px medium sans eyebrow above the Large Title (Pulse greeting, Campus date). */
  eyebrow?: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Root tabs only: the single contextual action inside `[contextual][bell]`. */
  contextual?: React.ReactNode;
  /** Pushed screens: trailing action (no bell/avatar on pushes, Final §4.1). */
  actions?: React.ReactNode;
  user: AppUser;
  onOpenProfile: () => void;
  hideAvatar?: boolean;
  showBell?: boolean;
  onOpenNotifications?: () => void;
  onOpenLink?: (link: string | null) => void;
  onBack?: () => void;
  backLabel?: string;
  /** Frozen push/pop snapshots set false so only the live bar exposes data-shell-back. */
  shellBackAttr?: boolean;
  /**
   * `large` (default): transparent bar over a 34px Large Title; past 30px of
   * scroll the glass bar + centred 17px title fade in (Final §4.1).
   * `compact`: fixed glass bar from the start (Profile, Admin, detail screens).
   * `brand`: Home only — the design's header. Avatar on the left, the wordmark in
   * the middle, then the contextual action and the bell on the right, and no
   * Large Title underneath: the feed starts straight after the tab row.
   */
  variant?: 'large' | 'compact' | 'brand';
  /** Wide content column (Chats split view / Admin) instead of 720pt. */
  wide?: boolean;
  /**
   * Pushed bar with the bare green chevron the design draws on 383 — no glass
   * circle behind it. Only My attendance asks for this.
   */
  plainBack?: boolean;
}

/**
 * Final §4 navigation bar + Large Title.
 *
 * Root tabs put `[contextual][bell]` in ONE glass capsule beside the 40px
 * avatar. Pushed screens lead with a 42px chevron-only glass circle in `--brand`
 * and drop the bell/avatar. The sticky bar MUST stay a sibling before the
 * `<header>` block so it pins to the viewport rather than its parent's box.
 */
export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  eyebrow,
  subtitle,
  contextual,
  actions,
  user,
  onOpenProfile,
  hideAvatar = false,
  showBell = false,
  onOpenNotifications,
  onOpenLink: _onOpenLink,
  onBack,
  backLabel = 'Back',
  shellBackAttr = true,
  variant = 'large',
  wide = false,
  plainBack = false,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const isBrand = variant === 'brand';
  const isCompact = variant === 'compact' || isBrand;

  useEffect(() => {
    if (isCompact) return;
    let raf = 0;
    let pendingTarget: EventTarget | null = null;
    const update = () => {
      raf = 0;
      const target = pendingTarget;
      const top = target instanceof HTMLElement && target !== document.documentElement && target !== document.body
        ? target.scrollTop
        : window.scrollY;
      setCollapsed(top > 30);
    };
    const onScroll = (event: Event) => {
      pendingTarget = event.target;
      if (!raf) raf = requestAnimationFrame(update);
    };
    setCollapsed(window.scrollY > 30);
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      document.removeEventListener('scroll', onScroll, true);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [isCompact, title]);

  const barSolid = isCompact || collapsed;
  const colWidth = wide ? 'max-w-6xl' : 'max-w-[720px]';
  const showCapsule = !onBack && (Boolean(contextual) || showBell);

  return (
    <>
              <div
          className={`sticky top-0 z-30 ${
            // Root tabs keep the capsule off the top edge where there is no
            // status-bar inset (a browser tab). Pushed bars stay flush.
            onBack || isBrand
              ? 'pt-[env(safe-area-inset-top,0px)]'
              : 'pt-[max(10px,env(safe-area-inset-top))]'
          } transition-[background-color,box-shadow] duration-200 ${
            isBrand ? 'bg-bar' : barSolid ? 'glass-bar' : 'bg-transparent'
          }`}
          style={
            isBrand
              ? ({ backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)' } as React.CSSProperties)
              : undefined
          }
        >
          {barSolid && !isBrand ? <GlassBend /> : null}
          {isBrand ? (
            /* Design `HomeHeader`: 48px bar, 32px avatar, the mark + wordmark
               centred by justify-between, then two 34px fill chips. */
            <div className={`relative mx-auto flex h-12 w-full items-center justify-between px-4 ${colWidth}`}>
              <AvatarButton user={user} onClick={onOpenProfile} online={false} size="sm" />
              <div className="flex min-w-0 items-center gap-1.5 text-[19px] font-bold tracking-[-0.03em] text-ink">
                <BrandMark size={22} />
                <span className="truncate">GSU Connect</span>
              </div>
              <div className="flex shrink-0 items-center gap-2.5">
                {contextual}
                {showBell &&
                  (onOpenNotifications ? (
                    <Suspense
                      fallback={
                        <span aria-hidden="true" className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-fill text-ink">
                          <Bell className="h-[17px] w-[17px]" strokeWidth={2.2} />
                        </span>
                      }
                    >
                      <NotificationBell uid={user.uid} onOpen={onOpenNotifications} variant="chip" />
                    </Suspense>
                  ) : null)}
              </div>
            </div>
          ) : (
          <div
          className={`relative mx-auto flex h-[44px] w-full items-center justify-between gap-2 px-[14px] ${colWidth}`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            {onBack ? (
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  onBack();
                }}
                aria-label={backLabel}
                data-shell-back={shellBackAttr ? 'true' : undefined}
                className={`gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full ${focusRing} ${
                  /* 383: the design sets the bare chevron at the page's 16px
                     padding; this shell pads the page, so pull the control back. */
                  plainBack ? '-ml-[25px]' : ''
                }`}
              >
                {plainBack ? (
                  /* 383: the design's bare chevron, 28px at 2.6, no circle. */
                  <ChevronLeft className="-ml-2 h-7 w-7 text-brand" strokeWidth={2.6} aria-hidden="true" />
                ) : (
                  <span className="glass grid h-[42px] w-[42px] place-items-center rounded-full text-brand">
                    {/* Zip parity: chrome back chevron at 2.4 stroke. */}
                    <ChevronLeft className="h-[22px] w-[22px]" strokeWidth={2.4} aria-hidden="true" />
                  </span>
                )}
              </button>
            ) : null}
            {/* Root tabs left-align the collapsed title into the empty leading
                slot so it can never run underneath the [contextual][bell] capsule. */}
            {!onBack && (
              <span
                title={title}
                aria-label={barSolid ? title : undefined}
                aria-hidden={!barSolid}
                className={`min-w-0 gx-navtitle break-words pl-1 font-display text-[22px] font-bold leading-tight tracking-[-0.01em] text-ink transition-[opacity,transform] duration-200 ease-out ${
                  barSolid ? 'translate-y-0 opacity-100' : 'translate-y-1.5 opacity-0'
                }`}
              >
                {title}
              </span>
            )}
          </div>

          {/* Pushed nav title: centred when no trailing action; flows after Back
              when an action occupies the right edge (Share, Mark all read, +). */}
          {onBack && (
            <div
              aria-hidden={!barSolid}
              className={`pointer-events-none absolute inset-y-0 flex min-w-0 flex-col justify-center transition-[opacity,transform] duration-200 ease-out ${
                actions
                  ? 'left-[62px] right-3 items-start text-left'
                  : 'inset-x-[68px] items-center text-center'
              } ${barSolid ? 'translate-y-0 opacity-100' : 'translate-y-1.5 opacity-0'}`}
            >
              <span
                role={isCompact ? 'heading' : undefined}
                aria-level={isCompact ? 1 : undefined}
                title={title}
                aria-label={barSolid ? title : undefined}
                className="pointer-events-auto gx-navtitle max-w-full break-words text-[17px] font-semibold leading-[1.15] text-ink"
              >
                {title}
              </span>
            </div>
          )}

          <div className="ml-auto flex shrink-0 items-center gap-1">
            {onBack ? (
              actions
            ) : (
              <>
                {showCapsule && (
                  <div className="glass ds-header-capsule shrink-0">
                    {contextual}
                    {contextual && showBell && onOpenNotifications && (
                      <span aria-hidden="true" className="h-5 w-[0.5px] shrink-0 bg-line-strong" />
                    )}
                    {showBell &&
                      (onOpenNotifications ? (
                        <Suspense
                          fallback={
                            <span
                              aria-hidden="true"
                              className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink"
                            >
                              <Bell className="h-[22px] w-[22px]" strokeWidth={2.4} />
                            </span>
                          }
                        >
                          <NotificationBell uid={user.uid} onOpen={onOpenNotifications} />
                        </Suspense>
                      ) : null)}
                  </div>
                )}
                {!hideAvatar && <AvatarButton user={user} onClick={onOpenProfile} />}
              </>
            )}
          </div>
        </div>
          )}
      </div>

      {!isCompact && (
        <header className={`relative z-20 mx-auto w-full px-5 pb-4 pt-2 ${colWidth}`}>
          {eyebrow && <div className="ds-body mb-0.5">{eyebrow}</div>}
          <h1 className="ds-display">{title}</h1>
          {subtitle && <p className="ds-subtitle mt-1">{subtitle}</p>}
        </header>
      )}
    </>
  );
};
