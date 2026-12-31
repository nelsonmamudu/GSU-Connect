import React, { useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  BookOpen,
  Briefcase,
  Bookmark,
  Camera,
  IdCard,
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
import { GlassSheet } from './ui/Glass';
import { HeroZoomViewer } from './ui/HeroZoomViewer';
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
import { useFeature } from '../lib/featureFlags';

export type { AppTheme };

const FAMILY_BADGE: Record<BadgeFamily, { icon: typeof BookOpen; tone: IconTileTone }> = {
  academic: { icon: BookOpen, tone: 'blue' },
  social: { icon: Users, tone: 'green' },
  consistency: { icon: Flame, tone: 'orange' },
  service: { icon: Megaphone, tone: 'purple' },
};

interface ProfileViewProps {
  currentUser: AppUser;
  theme?: AppTheme;
  onToggleTheme?: () => void;
  onOpenAdminPanel?: () => void;
  onOpenRoleTools?: () => void;
  onOpenReview?: () => void;
  onAddMoment?: () => void;
  onOpenSettings?: () => void;
  onOpenPlus?: () => void;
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
 * Compact Me profile: identity, hero My card + Edit profile, real stats, badge progress and Yours actions.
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
  onOpenPlus,
  onOpenSaved,
  onOpenLibrary,
  onOpenReview,
  onOpenAdminPanel,
  onOpenRoleTools,
  canReview = false,
  canAccessAdmin = false,
  reviewCount = 0,
}) => {
  const momentsEnabled = useFeature('moments');
  const confessionsEnabled = useFeature('confessions');
  const plusEnabled = useFeature('gsu_plus');
  const isFounder = useIsCurrentUserFounder(Boolean(currentUser.uid));
  const [profileSheet, setProfileSheet] = useState<'card' | 'posts' | 'moments' | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [zoomAvatarRect, setZoomAvatarRect] = useState<DOMRect | null>(null);
  const [zoomAvatarOpen, setZoomAvatarOpen] = useState(false);
  const toast = useToast();
  const live = useRef(true);
  const shareLock = useRef(false);
  const [sharingCard, setSharingCard] = useState(false);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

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
    void Promise.allSettled([
      confessionsEnabled ? fetchMyConfessions() : Promise.resolve([]),
      momentsEnabled ? fetchMoments() : Promise.resolve([]),
    ])
      .then(([posts, moments]) => {
        if (!alive) return;
        if (posts.status === 'fulfilled') setMyPosts(posts.value);
        if (moments.status === 'fulfilled') {
          setMyMoments(moments.value.filter((m) => m.authorId === currentUser.uid));
        }
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [currentUser.uid, confessionsEnabled, momentsEnabled]);

  useEffect(() => {
    if (!momentsEnabled && profileSheet === 'moments') setProfileSheet(null);
  }, [momentsEnabled, profileSheet]);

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

  const profileShareUrl = `${WEB_APP_ORIGIN}/u/${currentUser.uid}`;

  const handleShareCard = async () => {
    if (shareLock.current) return;
    shareLock.current = true;
    setSharingCard(true);
    haptic('light');
    const memberLine = [
      currentUser.department,
      formatCompactLevelLabel(currentUser.level, currentUser.is_alumni),
    ]
      .filter(Boolean)
      .join(' · ');
    const text = `${currentUser.fullName}${memberLine ? ` · ${memberLine}` : ''} (${currentUser.idNumber}) · connect with me on GSU Connect`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${currentUser.fullName} · GSU Connect card`,
          text,
          url: profileShareUrl,
        });
      } else {
        await navigator.clipboard.writeText(`${text} · ${profileShareUrl}`);
        showSavedToast('Card link copied to share.');
      }
    } catch (err) {
      if (!(err instanceof Error && err.name === 'AbortError')) {
        showSavedToast('Could not share your card. Please try again.', 'danger');
      }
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

  /* What the profile lists as "your posts": the named ones, archived posts left
     out because this sheet is the public face of the account (row 97's Archive
     takes a post off the profile and out of the feed while My posts keeps it),
     and a pinned post leading the list — the only place a pin lands until the
     profile's pinned slot itself is built (row 101). `sort` is stable, so the
     rest keep the newest-first order the read returns. */
  const namedPosts = myPosts
    .filter(
      (p) =>
        p.postAs !== 'anonymous' &&
        p.category !== 'Confession' &&
        !p.archivedAt &&
        // A deleted post is not on your profile either — it waits in Recently
        // deleted (design p.99) and comes back only if you restore it.
        !p.deletedAt,
    )
    .sort((a, b) => Number(Boolean(b.pinnedAt)) - Number(Boolean(a.pinnedAt)));
  const savedIds = readSavedPostIds(currentUser.uid);
  void savedVersion;
  const savedPosts = [...confessions, ...namedPosts].filter(
    (post, index, arr) =>
      savedIds.has(post.id) &&
      post.status === 'approved' &&
      arr.findIndex((p) => p.id === post.id) === index,
  );

  return (
    <div data-shell-screen="profile" className="mx-auto w-full max-w-[720px] space-y-6">
      <section aria-label="Your profile" className="px-1 pt-1 text-center">
        <button
          type="button"
          onClick={(e) => {
            haptic('light');
            if (currentUser.photoURL) {
              setZoomAvatarRect(e.currentTarget.getBoundingClientRect());
              setZoomAvatarOpen(true);
            } else {
              setAvatarOpen(true);
            }
          }}
          aria-label={currentUser.photoURL ? 'View profile photo' : 'Choose profile avatar'}
          className="gx-press mx-auto grid h-[104px] w-[104px] place-items-center rounded-full bg-brand/10 ring-1 ring-brand/20"
        >
          <UserAvatar
            name={currentUser.fullName}
            photoURL={currentUser.photoURL}
            avatarId={currentUser.avatarId}
            size="2xl"
            className="!h-[92px] !w-[92px] !text-[34px] ring-2 ring-brand/35"
            fallbackClassName={avatarGradientClass(currentUser.uid || currentUser.fullName)}
          />
        </button>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
          <h1 className="font-display text-[24px] font-bold leading-tight tracking-[-0.02em] text-ink">
            {currentUser.fullName}
          </h1>
          {currentUser.status === 'approved' && (
            <BadgeCheck className="h-5 w-5 text-[#0a84ff]" aria-label="Verified member" />
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
          <RoleBadge role={currentUser.role} showStudent founder={isFounder} />
          <span className="text-[14px] text-ink-2">
            {[currentUser.department, levelLabel].filter(Boolean).join(' · ')}
          </span>
        </div>
        {currentUser.studyBio ? (
          <p className="mx-auto mt-2 max-w-[38ch] text-[14px] leading-snug text-ink-2">
            “{currentUser.studyBio}”
          </p>
        ) : (
          <button
            type="button"
            onClick={openEditProfile}
            className="mt-2 min-h-[44px] rounded-full px-3 text-[13px] text-ink-3 hover:text-ink"
          >
            Add a short bio…
          </button>
        )}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <Button size="sm" variant="secondary" onClick={openConnectCard}>
            <IdCard className="h-4 w-4" aria-hidden="true" />
            My card
          </Button>
          <Button size="sm" variant="secondary" onClick={openEditProfile}>
            <PenLine className="h-4 w-4" aria-hidden="true" />
            Edit profile
          </Button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-2" aria-label="Profile statistics">
        {[
          { label: 'Posts', value: String(namedPosts.length) },
          { label: 'Connections', value: String(connections) },
          { label: 'Files', value: String(filesSharedCount) },
        ].map(({ label, value }) => {
          const contents = (
            <>
              <p className="font-display text-[21px] font-bold leading-none text-ink tabular-nums">
                {value}
              </p>
              <p className="mt-1.5 text-[12px] text-ink-2">{label}</p>
            </>
          );
          const className = 'rounded-[20px] bg-surface px-2 py-3 text-center ring-[0.5px] ring-line';
          return label === 'Posts' ? (
            <button
              key={label}
              type="button"
              aria-label={`View ${value} posts`}
              onClick={() => setProfileSheet('posts')}
              className={`${className} gx-press min-h-[44px]`}
            >
              {contents}
            </button>
          ) : (
            <div key={label} className={className}>
              {contents}
            </div>
          );
        })}
      </div>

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
                  title={`${badge.name} · ${badge.evidence}`}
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
                    <svg
                      viewBox="0 0 52 52"
                      className="absolute inset-0 h-full w-full -rotate-90"
                      aria-hidden="true"
                    >
                      <circle
                        cx="26"
                        cy="26"
                        r="22"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3.5"
                        className="text-fill"
                      />
                      <circle
                        cx="26"
                        cy="26"
                        r="22"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3.5"
                        strokeDasharray="138.23"
                        strokeDashoffset={138.23 * (1 - pct / 100)}
                        strokeLinecap="round"
                        className={`transition-[stroke-dashoffset] duration-300 ${
                          badge.unlocked ? 'text-brand-fill' : 'text-gold-fill'
                        }`}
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
          <ListRow
            icon={Bookmark}
            tone="purple"
            title="Saved"
            value={String(savedPosts.length)}
            chevron
            onClick={onOpenSaved}
          />
          {momentsEnabled && (
            <ListRow
              icon={Camera}
              tone="orange"
              title="My Moments"
              value={String(myMoments.length)}
              chevron
              onClick={() => setProfileSheet('moments')}
            />
          )}
          <ListRow
            icon={FileText}
            tone="blue"
            title="My files"
            subtitle={`${filesSharedCount} uploads · ${filesDownloadedCount} downloads`}
            wrap
            chevron
            onClick={onOpenLibrary}
          />
          <ListRow
            icon={Flame}
            tone="orange"
            title="Study streak"
            subtitle={`${streakDays} ${streakDays === 1 ? 'day' : 'days'}`}
            wrap
          />
        </ListGroup>
      </section>

      {(canReview || canAccessAdmin || onOpenRoleTools) && (
        <section aria-label="Staff tools">
          <SectionTitle>Staff tools</SectionTitle>
          <ListGroup>
            {onOpenRoleTools && (
              <ListRow
                icon={Briefcase}
                tone="blue"
                title="Role tools"
                subtitle="Class rep, lecturer, office and staff tools"
                wrap
                chevron
                onClick={onOpenRoleTools}
              />
            )}
            {canReview && onOpenReview && (
              <ListRow
                icon={BadgeCheck}
                tone="gold"
                title="Verification queue"
                subtitle="Review pending member applications"
                value={reviewCount > 0 ? String(reviewCount) : undefined}
                wrap
                chevron
                onClick={onOpenReview}
              />
            )}
            {canAccessAdmin && onOpenAdminPanel && (
              <ListRow
                icon={Lock}
                tone="purple"
                title="Admin workspace"
                subtitle="Reports, roles, groups & departments"
                wrap
                chevron
                onClick={onOpenAdminPanel}
              />
            )}
          </ListGroup>
        </section>
      )}

      {plusEnabled && onOpenPlus && (
        <div className="pt-1">
          <ListGroup>
            <ListRow
              icon={Sparkles}
              tone="gold"
              title="GSU Connect Plus"
              subtitle="Themes, frames and 2 streak shields a month"
              wrap
              chevron
              onClick={onOpenPlus}
            />
          </ListGroup>
        </div>
      )}

      {onOpenSettings && (
        <div className="pt-1">
          <ListGroup>
            <ListRow
              leading={
                <span className="grid h-10 w-10 shrink-0 place-items-center">
                  <Settings className="h-[22px] w-[22px] text-[#8E8E93]" aria-hidden="true" />
                </span>
              }
              title="Settings"
              chevron
              onClick={onOpenSettings}
            />
          </ListGroup>
        </div>
      )}

      <GlassSheet
        open={profileSheet === 'card'}
        onClose={() => {
          if (!shareLock.current) setProfileSheet(null);
        }}
        title="My card"
        closePosition="left"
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
              {cardFlipped ? 'Back · Share' : 'Front · Your details'}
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
                subtitle={`${post.pinnedAt ? 'Pinned · ' : ''}${post.category} · ${formatShortTime(post.createdAt)}`}
                chevron
                onClick={
                  onOpenPost
                    ? () => {
                        setProfileSheet(null);
                        onOpenPost(post.id);
                      }
                    : undefined
                }
              />
            ))}
          </ListGroup>
        ) : (
          <StateBlock
            icon={PenLine}
            title="No posts to show"
            body="Posts you share will be collected here."
          />
        )}
      </GlassSheet>

      <GlassSheet
        open={momentsEnabled && profileSheet === 'moments'}
        onClose={() => setProfileSheet(null)}
        title="My Moments"
        subtitle={`${myMoments.length} ${myMoments.length === 1 ? 'moment' : 'moments'}`}
        size="tall"
      >
        {myMoments.length > 0 ? (
          <div className="grid grid-cols-3 gap-2">
            {myMoments.map((moment) => (
              <div
                key={moment.id}
                className="relative aspect-[3/4] overflow-hidden rounded-[18px] bg-sunken ring-[0.5px] ring-line"
              >
                {moment.posterUrl ? (
                  <img
                    src={moment.posterUrl}
                    alt="Your moment"
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center text-ink-3">
                    <Camera className="h-6 w-6" aria-hidden="true" />
                  </div>
                )}
                <span className="absolute bottom-1.5 right-1.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
                  {moment.durationSeconds}s
                </span>
              </div>
            ))}
          </div>
        ) : (
          <StateBlock
            icon={Camera}
            title="No moments yet"
            body="Moments vanish after 24 hours. Share what you're up to."
            actionLabel={onAddMoment ? 'Add a moment' : undefined}
            onAction={onAddMoment}
          />
        )}
      </GlassSheet>

      <HeroZoomViewer
        target={
          zoomAvatarOpen && currentUser.photoURL
            ? {
                src: currentUser.photoURL,
                alt: currentUser.fullName,
                caption: currentUser.fullName,
                originRect: zoomAvatarRect,
                circular: true,
              }
            : null
        }
        onClose={() => setZoomAvatarOpen(false)}
      />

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
        shareUrl={profileShareUrl}
        chats={chats}
        onToast={showSavedToast}
      />
    </div>
  );
};

export const ProfileView: React.FC<ProfileViewProps> = (props) => (
  <ProfileViewBody key={props.currentUser.uid} {...props} />
);
