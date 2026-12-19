import React, { useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  BookOpen,
  Bookmark,
  Camera,
  ChevronRight,
  FileText,
  Flame,
  Lock,
  Megaphone,
  PenLine,
  RotateCcw,
  Share2,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';
import { fetchMoments, fetchMyConfessions } from '../services/supabaseService';
import {
  formatCompactLevelLabel,
  formatShortTime,
  isAdminUser,
  type AppTheme,
  type AppUser,
  type CampusConfession,
  type ChatThread,
  type Moment,
} from '../types';
import { readSavedPostIds } from '../lib/postEngagement';
import { WEB_APP_ORIGIN } from '../lib/platform';
import { haptic } from '../lib/haptics';
import { RoleBadge } from './RoleBadge';
import { useIsCurrentUserFounder } from '../hooks/useFounder';
import { GlassSheet, usePrefersReducedMotion } from './ui/Glass';
import { SectionTitle } from './ui/SectionTitle';
import { IconTile, type IconTileTone } from './ui/IconTile';
import { ListGroup, ListRow } from './ui/ListGroup';
import { StateBlock } from './ui/StateBlock';
import { Button } from './ui/Button';
import { UserAvatar } from './UserAvatar';
import { avatarGradientClass } from '../lib/avatarGradient';
import { RotatingConnectCard } from './ConnectCard';
import { EditProfileSheet } from './EditProfileSheet';
import { AvatarPickerDialog } from './AvatarPickerDialog';
import { ShareSheet } from './ShareSheet';
import { useToast, type ToastTone } from './system/Toast';
import type { Badge, BadgeFamily, PointsBreakdown, StreakState } from '../lib/engagement';

export type { AppTheme };

const FAMILY_BADGE: Record<BadgeFamily, { icon: typeof BookOpen; tone: IconTileTone }> = {
  academic: { icon: BookOpen, tone: 'blue' },
  social: { icon: Users, tone: 'green' },
  consistency: { icon: Flame, tone: 'orange' },
  service: { icon: Megaphone, tone: 'purple' },
};

/** The gold disc tucked behind the member card's bottom-right corner. */
const MEMBER_CARD_GOLD: React.CSSProperties = {
  background: 'radial-gradient(circle at 35% 30%, #FFD766, var(--gold) 55%, #E0A000)',
};

/**
 * Zip `memberCard` front: GSU Connect icon + title, white Verified pill
 * (approved accounts), name, matric in mono, department · level, the
 * bottom-left MEMBER cap and the shine sweep across the credential.
 */
function MemberCardFaceFront({ user }: { user: AppUser }) {
  const identity = [user.department, formatCompactLevelLabel(user.level, user.is_alumni)]
    .filter(Boolean)
    .join(' · ');
  return (
    <div
      className="relative h-full overflow-hidden rounded-[28px] p-5 text-left text-white shadow-[0_18px_36px_rgba(11,61,46,0.3)]"
      style={{ background: 'linear-gradient(150deg, #0F6248, var(--brand-deep) 70%)' }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[96px] -right-[56px] h-[164px] w-[164px] rounded-full opacity-90"
        style={MEMBER_CARD_GOLD}
      />
      {/* The zip's gloss pass: one light band sweeping the card face. */}
      <span
        aria-hidden="true"
        className="gx-card-shine pointer-events-none absolute inset-y-0 left-0 w-36 bg-gradient-to-r from-transparent via-white/25 to-transparent"
      />
      <div className="relative z-[1] flex h-full flex-col">
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2">
            <img
              src="/icon.png"
              alt=""
              className="h-[22px] w-[22px] shrink-0 rounded-[6px] ring-1 ring-white/30"
            />
            <span className="truncate text-[11.5px] font-bold uppercase tracking-[0.14em] text-white/90">
              GSU Connect · Member
            </span>
          </span>
          {user.status === 'approved' && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2 py-[3px] text-[11px] font-bold text-[#0b6b4f]">
              <BadgeCheck className="h-3 w-3" aria-hidden="true" />
              Verified
            </span>
          )}
        </div>
        <div className="mt-4 min-w-0 pr-[64px]">
          <p className="truncate text-[21px] font-bold leading-tight tracking-[-0.01em]">
            {user.fullName}
          </p>
          <p className="mt-1 truncate font-mono text-[14.5px] font-semibold tracking-[0.12em] text-white/90">
            {user.idNumber}
          </p>
          {identity && <p className="mt-1 truncate text-[13px] text-white/90">{identity}</p>}
        </div>
        <div className="mt-auto pt-3">
          <span className="inline-flex rounded-full border border-white/30 bg-white/10 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.22em] text-white/90">
            MEMBER
          </span>
        </div>
      </div>
    </div>
  );
}

/** Zip `memberCard` back: QR mark, "Scan to connect" and the one-tap line. */
function MemberCardFaceBack({ user }: { user: AppUser }) {
  // Deterministic decorative member mark from the user's ID (not a live QR credential).
  const seed = [...`${user.uid}:${user.idNumber}`].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return (
    <div
      className="relative h-full overflow-hidden rounded-[28px] p-5 text-white shadow-[0_18px_36px_rgba(11,61,46,0.3)]"
      style={{ background: 'linear-gradient(150deg, #0F6248, var(--brand-deep) 70%)' }}
    >
      <div className="relative z-[1] flex h-full flex-col items-center justify-center text-center">
        <div
          aria-hidden="true"
          className="grid h-[92px] w-[92px] shrink-0 grid-cols-6 gap-[3px] rounded-xl bg-white p-2 ring-1 ring-white/25"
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
        <p className="mt-3 text-[17px] font-bold">Scan to connect</p>
        <p className="mt-1 max-w-[30ch] text-[12.5px] leading-snug text-white/85">
          Anyone with GSU Connect can add you in one tap.
        </p>
      </div>
    </div>
  );
}

interface ProfileViewProps {
  currentUser: AppUser;
  /** Deprecated on Profile (moved to Settings); kept optional for older callers. */
  theme?: AppTheme;
  onToggleTheme?: () => void;
  onOpenAdminPanel?: () => void;
  onOpenReview?: () => void;
  onAddMoment?: () => void;
  onOpenSettings?: () => void;
  onOpenSaved?: () => void;
  onOpenLibrary?: () => void;
  canReview?: boolean;
  canAccessAdmin?: boolean;
  reviewCount?: number;
  stats?: { connections?: number };
  engagementData?: { streak: StreakState; points: PointsBreakdown; badges: Badge[] };
  filesSharedCount?: number;
  filesDownloadedCount?: number;
  confessions?: CampusConfession[];
  chats?: ChatThread[];
  onOpenPost?: (postId: string) => void;
  onOpenStudyPartners?: () => void;
  onProfileUpdated?: () => void;
}

/**
 * Compact Me profile: identity, member card, real stats, badge progress and Yours actions.
 */
const ProfileViewBody: React.FC<ProfileViewProps> = ({
  currentUser,
  engagementData,
  filesSharedCount = 0,
  confessions = [],
  chats = [],
  onOpenPost,
  onAddMoment,
  onOpenStudyPartners,
  onProfileUpdated,
  stats,
  filesDownloadedCount = 0,
  onOpenSettings,
  onOpenSaved,
  onOpenLibrary,
  onOpenReview,
  onOpenAdminPanel,
  canReview = false,
  canAccessAdmin = false,
  reviewCount = 0,
}) => {
  const isFounder = useIsCurrentUserFounder(Boolean(currentUser.uid));
  const [profileSheet, setProfileSheet] = useState<'card' | 'posts' | 'moments' | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [heroFlipped, setHeroFlipped] = useState(false);
  const reduceMotion = usePrefersReducedMotion();
  const toast = useToast();
  const live = useRef(true);
  const shareLock = useRef(false);
  const [sharingCard, setSharingCard] = useState(false);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);

  const [myPosts, setMyPosts] = useState<CampusConfession[]>([]);
  const [myMoments, setMyMoments] = useState<Moment[]>([]);
  const [savedVersion, setSavedVersion] = useState(0);

  useEffect(() => {
    const sync = () => setSavedVersion((v) => v + 1);
    window.addEventListener('gsu:post-engagement', sync);
    return () => window.removeEventListener('gsu:post-engagement', sync);
  }, []);

  useEffect(() => {
    let alive = true;
    setMyPosts([]);
    setMyMoments([]);
    void Promise.allSettled([fetchMyConfessions(), fetchMoments()])
      .then(([posts, moments]) => {
        if (!alive) return;
        if (posts.status === 'fulfilled') setMyPosts(posts.value);
        if (moments.status === 'fulfilled') setMyMoments(moments.value.filter((m) => m.authorId === currentUser.uid));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [currentUser.uid]);

  const showSavedToast = (message = 'Profile updated.', tone: ToastTone = 'success') => {
    if (!live.current) return;
    toast.show(message, tone);
  };

  const openEditProfile = () => {
    haptic('light');
    setEditOpen(true);
  };

  const openConnectCard = () => {
    haptic('light');
    setCardFlipped(false);
    setProfileSheet('card');
  };

  const handleShareCard = async () => {
    if (shareLock.current) return;
    shareLock.current = true;
    setSharingCard(true);
    haptic('light');
    const url = `${WEB_APP_ORIGIN}/`;
    const memberLine = [
      currentUser.department,
      formatCompactLevelLabel(currentUser.level, currentUser.is_alumni),
    ]
      .filter(Boolean)
      .join(' · ');
    const text = `${currentUser.fullName}${memberLine ? ` · ${memberLine}` : ''} (${currentUser.idNumber}) — connect with me on GSU Connect`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${currentUser.fullName} · GSU Connect card`, text, url });
      } else {
        await navigator.clipboard.writeText(`${text} — ${url}`);
        showSavedToast('Connect card copied to share.');
      }
    } catch (err) {
      if (!(err instanceof Error && err.name === 'AbortError')) showSavedToast('Could not share your card. Please try again.', 'danger');
    } finally {
      shareLock.current = false;
      if (live.current) setSharingCard(false);
    }
  };

  const connections = stats?.connections ?? 0;
  const streakDays = engagementData?.streak.current ?? 0;
  const allBadges = engagementData?.badges ?? [];
  const unlockedBadges = allBadges.filter((b) => b.unlocked);
  const levelLabel = formatCompactLevelLabel(currentUser.level, currentUser.is_alumni);

  // Named posts only: whispers never attach to a member's public profile.
  const namedPosts = myPosts.filter((p) => p.postAs !== 'anonymous' && p.category !== 'Confession');
  const savedIds = readSavedPostIds(currentUser.uid);
  void savedVersion;
  const savedPosts = [...confessions, ...namedPosts].filter(
    (post, index, arr) =>
      savedIds.has(post.id) &&
      post.status === 'approved' &&
      arr.findIndex((p) => p.id === post.id) === index
  );


  return (
    <div data-shell-screen="profile" className="mx-auto w-full max-w-[720px] space-y-6">
      <section aria-label="Your profile" className="px-1 pt-1 text-center">
        <div className="mx-auto grid h-[104px] w-[104px] place-items-center rounded-full bg-brand/10 ring-1 ring-brand/20">
          <UserAvatar
            name={currentUser.fullName}
            photoURL={currentUser.photoURL}
            avatarId={currentUser.avatarId}
            size="2xl"
            className="!h-[92px] !w-[92px] !text-[34px] ring-2 ring-brand/35"
            fallbackClassName={avatarGradientClass(currentUser.uid || currentUser.fullName)}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
          <h1 className="font-display text-[24px] font-bold leading-tight tracking-[-0.02em] text-ink">
            {currentUser.fullName}
          </h1>
          {currentUser.status === 'approved' && <BadgeCheck className="h-5 w-5 text-[#0a84ff]" aria-label="Verified member" />}
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
          <RoleBadge role={currentUser.role} showStudent founder={isFounder} />
          <span className="text-[14px] text-ink-2">{[currentUser.department, levelLabel].filter(Boolean).join(' · ')}</span>
        </div>
        {currentUser.studyBio ? (
          <p className="mx-auto mt-2 max-w-[38ch] text-[14px] leading-snug text-ink-2">“{currentUser.studyBio}”</p>
        ) : (
          <button type="button" onClick={openEditProfile} className="mt-2 min-h-[44px] rounded-full px-3 text-[13px] text-ink-3 hover:text-ink">Add a short bio…</button>
        )}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <Button size="sm" variant="secondary" onClick={openEditProfile}><PenLine className="h-4 w-4" aria-hidden="true" />Edit profile</Button>
        </div>
      </section>

      <section aria-label="Member card">
        {/* Tapping the card flips it in place (zip memberCard); the sheet below
            stays reachable from the "Open connect card" action. */}
        <button
          type="button"
          onClick={() => {
            haptic('light');
            setHeroFlipped(f => !f);
          }}
          aria-label="Member card, tap to flip"
          aria-pressed={heroFlipped}
          className="gx-press relative block w-full rounded-[28px] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-focus [perspective:1000px]"
        >
          {reduceMotion ? (
            heroFlipped ? (
              <MemberCardFaceBack user={currentUser} />
            ) : (
              <MemberCardFaceFront user={currentUser} />
            )
          ) : (
            <div
              className={`relative h-[216px] transition-transform duration-[var(--d-spring)] [transform-style:preserve-3d] [transition-timing-function:var(--spring)] ${
                heroFlipped ? '[transform:rotateY(180deg)]' : ''
              }`}
            >
              <div className="absolute inset-0 [backface-visibility:hidden]">
                <MemberCardFaceFront user={currentUser} />
              </div>
              <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <MemberCardFaceBack user={currentUser} />
              </div>
            </div>
          )}
        </button>
        <p className="mt-1.5 px-1 text-[12px] text-ink-3">Tap to flip &amp; share · not an official GSU ID.</p>
        <div className="mt-1 flex justify-center">
          <Button size="sm" variant="ghost" onClick={() => setShareOpen(true)}>
            <Share2 className="h-4 w-4" aria-hidden="true" />
            Share
          </Button>
        </div>
      </section>

      <div className="pad flex justify-center px-4" style={{ margin: '2px 0 4px' }}>
        <button
          type="button"
          onClick={openConnectCard}
          className="gx-press flex h-11 items-center justify-center gap-1.5 rounded-full px-4 text-[14px] font-semibold text-brand"
        >
          Open connect card
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2" aria-label="Profile statistics">
        {[
          { label: 'Posts', value: String(namedPosts.length) },
          { label: 'Connections', value: String(connections) },
          { label: 'Files', value: String(filesSharedCount) },
        ].map(({ label, value }) => {
          const contents = (
            <>
              <p className="font-display text-[21px] font-bold leading-none text-ink tabular-nums">{value}</p>
              <p className="mt-1.5 text-[12px] text-ink-2">{label}</p>
            </>
          );
          const className = 'rounded-[20px] bg-surface px-2 py-3 text-center ring-[0.5px] ring-line';
          return label === 'Posts' ? (
            <button key={label} type="button" aria-label={`View ${value} posts`} onClick={() => setProfileSheet('posts')} className={`${className} gx-press min-h-[44px]`}>
              {contents}
            </button>
          ) : (
            <div key={label} className={className}>{contents}</div>
          );
        })}
      </div>

      {/* Circular progress for each available badge. */}
      {allBadges.length > 0 && (
        <section aria-label="Badges">
          <SectionTitle action={`${unlockedBadges.length} of ${allBadges.length}`}>
            Badges
          </SectionTitle>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
            {allBadges.map((badge) => {
              const meta = FAMILY_BADGE[badge.family];
              const isVerified = badge.id.includes('verif');
              const pct = badge.unlocked ? 100 : badge.progress ?? 0;
              return (
                <div
                  key={badge.id}
                  title={`${badge.name} — ${badge.evidence}`}
                  aria-label={`${badge.name}: ${badge.unlocked ? 'unlocked' : `locked · ${pct}% · ${badge.evidence}`}`}
                  className={`flex w-[104px] shrink-0 flex-col items-center rounded-[22px] bg-surface p-3 text-center ring-[0.5px] ring-line ${
                    badge.unlocked ? '' : 'opacity-85'
                  }`}
                >
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={pct}
                    aria-label={`${badge.name} progress`}
                    className="relative grid h-[60px] w-[60px] place-items-center"
                  >
                    <svg viewBox="0 0 52 52" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
                      <circle cx="26" cy="26" r="22" fill="none" stroke="currentColor" strokeWidth="3.5" className="text-fill" />
                      <circle
                        cx="26" cy="26" r="22" fill="none" stroke="currentColor" strokeWidth="3.5"
                        strokeDasharray="138.23" strokeDashoffset={138.23 * (1 - pct / 100)}
                        strokeLinecap="round" className={`transition-[stroke-dashoffset] duration-300 ${badge.unlocked ? 'text-brand-fill' : 'text-gold-fill'}`}
                      />
                    </svg>
                    <IconTile
                      icon={badge.unlocked ? (isVerified ? BadgeCheck : meta.icon) : Lock}
                      tone={badge.unlocked ? (isVerified ? 'gold' : meta.tone) : 'gray'}
                      size="md"
                      className="!h-10 !w-10 !rounded-full [&_svg]:!h-5 [&_svg]:!w-5"
                    />
                  </div>
                  <span className="mt-2 line-clamp-2 w-full text-[12.5px] font-semibold leading-tight text-ink">
                    {badge.name}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section aria-label="Yours">
        <SectionTitle>Yours</SectionTitle>
        <ListGroup>
          <ListRow icon={Bookmark} tone="purple" title="Saved" value={String(savedPosts.length)} chevron onClick={onOpenSaved} />
          <ListRow icon={Camera} tone="orange" title="My Moments" value={String(myMoments.length)} chevron onClick={() => setProfileSheet('moments')} />
          <ListRow icon={FileText} tone="blue" title="My files" subtitle={`${filesSharedCount} uploads · ${filesDownloadedCount} downloads`} wrap chevron onClick={onOpenLibrary} />
          <ListRow icon={Flame} tone="orange" title="Study streak" subtitle={`${streakDays} ${streakDays === 1 ? 'day' : 'days'}`} wrap />
        </ListGroup>
      </section>

      {(canReview || canAccessAdmin) && (
        <section aria-label="Staff tools">
          <SectionTitle>Staff tools</SectionTitle>
          <ListGroup>
            {canReview && onOpenReview && <ListRow icon={BadgeCheck} tone="gold" title="Verification queue" subtitle="Review pending member applications" value={reviewCount > 0 ? String(reviewCount) : undefined} wrap chevron onClick={onOpenReview} />}
            {canAccessAdmin && onOpenAdminPanel && <ListRow icon={Lock} tone="purple" title="Admin workspace" subtitle="Reports, roles, groups & departments" wrap chevron onClick={onOpenAdminPanel} />}
          </ListGroup>
        </section>
      )}
      {onOpenSettings && (
        <div style={{ marginTop: 16 }}>
          <ListGroup>
            <ListRow
              leading={<span className="grid h-10 w-10 shrink-0 place-items-center"><Settings className="h-[22px] w-[22px] text-[#8E8E93]" aria-hidden="true" /></span>}
              title="Settings"
              chevron
              onClick={onOpenSettings}
            />
          </ListGroup>
        </div>
      )}

      {/* The connect-card flip and sharing remain available from the member card. */}
      <GlassSheet
        open={profileSheet === 'card'}
        onClose={() => { if (!shareLock.current) setProfileSheet(null); }}
        title="My connect card"
        subtitle="Tap to flip · share to connect."
        footer={
          <Button className="w-full" loading={sharingCard} onClick={() => void handleShareCard()}>
            <Share2 className="h-4 w-4" aria-hidden="true" />
            Share card
          </Button>
        }
      >
        <div className="space-y-4 pt-1">
          <RotatingConnectCard
            user={currentUser}
            flipped={cardFlipped}
            onFlip={() => setCardFlipped((f) => !f)}
          />
          <div className="flex items-center justify-between gap-3">
            <p className="text-[13px] font-medium text-ink-2" aria-live="polite">
              {cardFlipped ? 'Back · Member mark' : 'Front · Your details'}
            </p>
            <Button
              size="sm"
              variant="gray"
              onClick={() => {
                haptic('light');
                setCardFlipped((f) => !f);
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Flip card
            </Button>
          </div>
        </div>
      </GlassSheet>

      <GlassSheet
        open={profileSheet === 'posts'}
        onClose={() => setProfileSheet(null)}
        title="Posts"
        subtitle={`${namedPosts.length} ${namedPosts.length === 1 ? 'post' : 'posts'}`}
        size="tall"
      >
        {namedPosts.length > 0 ? (
          <ListGroup plain>
            {namedPosts.map((post) => (
              <ListRow
                key={post.id}
                wrap
                title={post.poll?.question || post.text}
                subtitle={`${post.category} · ${formatShortTime(post.createdAt)}`}
                chevron
                onClick={onOpenPost ? () => { setProfileSheet(null); onOpenPost(post.id); } : undefined}
              />
            ))}
          </ListGroup>
        ) : (
          <StateBlock icon={PenLine} title="No posts to show" body="Posts you share will be collected here." />
        )}
      </GlassSheet>

      <GlassSheet
        open={profileSheet === 'moments'}
        onClose={() => setProfileSheet(null)}
        title="My Moments"
        subtitle={`${myMoments.length} ${myMoments.length === 1 ? 'moment' : 'moments'}`}
        size="tall"
      >
        {myMoments.length > 0 ? (
          <div className="grid grid-cols-3 gap-2">
            {myMoments.map((moment) => (
              <div key={moment.id} className="relative aspect-[3/4] overflow-hidden rounded-[18px] bg-sunken ring-[0.5px] ring-line">
                {moment.posterUrl ? (
                  <img src={moment.posterUrl} alt="Your moment" loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full w-full place-items-center text-ink-3"><Camera className="h-6 w-6" aria-hidden="true" /></div>
                )}
                <span className="absolute bottom-1.5 right-1.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[11px] font-bold text-white tabular-nums">{moment.durationSeconds}s</span>
              </div>
            ))}
          </div>
        ) : (
          <StateBlock icon={Camera} title="No moments yet" body="Moments vanish after 24 hours. Share what you're up to." actionLabel={onAddMoment ? 'Add a moment' : undefined} onAction={onAddMoment} />
        )}
      </GlassSheet>


      <EditProfileSheet
        open={editOpen}
        onClose={() => setEditOpen(false)}
        currentUser={currentUser}
        onProfileUpdated={onProfileUpdated}
        onSaved={showSavedToast}
        onChangePhoto={() => setAvatarOpen(true)}
        onOpenStudyPartners={onOpenStudyPartners}
      />
      <AvatarPickerDialog
        open={avatarOpen}
        onClose={() => setAvatarOpen(false)}
        currentUser={currentUser}
        isAdmin={isAdminUser(currentUser) || isFounder}
        onProfileUpdated={onProfileUpdated}
        onSaved={showSavedToast}
      />
      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        currentUser={currentUser}
        shareText={`${currentUser.fullName} · ${currentUser.department} on GSU Connect`}
        shareUrl={`${WEB_APP_ORIGIN}/`}
        chats={chats}
        onToast={showSavedToast}
      />
    </div>
  );
};

export const ProfileView: React.FC<ProfileViewProps> = props => <ProfileViewBody key={props.currentUser.uid} {...props} />;
