import React, { useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  BookOpen,
  Bookmark,
  Camera,
  FileText,
  Flame,
  Lock,
  Megaphone,
  PenLine,
  QrCode,
  RotateCcw,
  Share2,
  Sparkles,
  Star,
  Trophy,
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
import { GlassSegmented, GlassSheet } from './ui/Glass';
import { SectionTitle } from './ui/SectionTitle';
import { IconTile, type IconTileTone } from './ui/IconTile';
import { ListGroup, ListRow } from './ui/ListGroup';
import { SkeletonRows } from './ui/DataState';
import { StateBlock } from './ui/StateBlock';
import { Button } from './ui/Button';
import { UserAvatar } from './UserAvatar';
import { avatarGradientClass } from '../lib/avatarGradient';
import { LeaderboardCard } from './LeaderboardCard';
import { RotatingConnectCard } from './ConnectCard';
import { EditProfileSheet } from './EditProfileSheet';
import { AvatarPickerDialog } from './AvatarPickerDialog';
import { ShareSheet } from './ShareSheet';
import type { Badge, BadgeFamily, PointsBreakdown, StreakState } from '../lib/engagement';
import type { BoardState } from '../lib/campusEngagement';

export type { AppTheme };

/** What each badge family means, shown under the badge detail. */
const BADGE_FAMILY_COPY: Record<BadgeFamily, string> = {
  academic: 'Academic badges follow study contributions — the materials and answers that help your cohort pass.',
  social: 'Social badges follow activity on Pulse, where the campus talks to itself.',
  consistency: 'Consistency badges follow streaks: showing up on consecutive days, early or late.',
  service: 'Service badges are for the people who keep the campus informed — notices and class reps.',
};

const FAMILY_BADGE: Record<BadgeFamily, { icon: typeof BookOpen; tone: IconTileTone }> = {
  academic: { icon: BookOpen, tone: 'blue' },
  social: { icon: Users, tone: 'green' },
  consistency: { icon: Flame, tone: 'orange' },
  service: { icon: Megaphone, tone: 'purple' },
};

interface ProfileViewProps {
  currentUser: AppUser;
  /** Deprecated on Profile (moved to Settings); kept optional for older callers. */
  theme?: AppTheme;
  onToggleTheme?: () => void;
  onOpenAdminPanel?: () => void;
  stats?: { connections?: number };
  engagement?: React.ReactNode;
  engagementData?: { streak: StreakState; points: PointsBreakdown; badges: Badge[] };
  leaderboard?: BoardState;
  filesSharedCount?: number;
  confessions?: CampusConfession[];
  chats?: ChatThread[];
  onOpenPost?: (postId: string) => void;
  onComposePost?: () => void;
  onAddMoment?: () => void;
  onOpenStudyPartners?: () => void;
  onProfileUpdated?: () => void;
}

/**
 * Final §7.15 My profile: 120px avatar + camera, name + blue seal, role · dept ·
 * level, serif bio, Edit profile / Share, 3 stat tiles, inline green+gold Member
 * card hero (tap → locked 3D-flip `My connect card` sheet), Badges rail, and an
 * inline Posts / Moments / Saved segmented feed. Settings lives on its own push.
 */
export const ProfileView: React.FC<ProfileViewProps> = ({
  currentUser,
  engagement,
  engagementData,
  leaderboard,
  filesSharedCount = 0,
  confessions = [],
  chats = [],
  onOpenPost,
  onComposePost,
  onAddMoment,
  onOpenStudyPartners,
  onProfileUpdated,
  stats,
}) => {
  const isFounder = useIsCurrentUserFounder(Boolean(currentUser.uid));
  const [profileSheet, setProfileSheet] = useState<'card' | 'league' | 'highlights' | null>(null);
  /** Badge open in the detail sheet; its evidence lives only here, never in a tooltip. */
  const [openBadgeId, setOpenBadgeId] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [savedBannerText, setSavedBannerText] = useState<string | null>(null);
  const savedTimerRef = useRef<number | null>(null);

  const [myPosts, setMyPosts] = useState<CampusConfession[]>([]);
  const [myMoments, setMyMoments] = useState<Moment[]>([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState<string | null>(null);
  const [activityNonce, setActivityNonce] = useState(0);
  const [meTab, setMeTab] = useState<'posts' | 'moments' | 'saved'>('posts');
  const [savedVersion, setSavedVersion] = useState(0);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const sync = () => setSavedVersion((v) => v + 1);
    window.addEventListener('gsu:post-engagement', sync);
    return () => window.removeEventListener('gsu:post-engagement', sync);
  }, []);

  useEffect(() => {
    let alive = true;
    setActivityLoading(true);
    setActivityError(null);
    void Promise.all([fetchMyConfessions(), fetchMoments()])
      .then(([posts, moments]) => {
        if (!alive) return;
        setMyPosts(posts);
        setMyMoments(moments.filter((m) => m.authorId === currentUser.uid));
      })
      .catch((err) => {
        if (!alive) return;
        setActivityError(
          err instanceof Error ? err.message : 'Could not load your recent activity.',
        );
      })
      .finally(() => {
        if (alive) setActivityLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [currentUser.uid, activityNonce]);

  const showSavedToast = (message = 'Profile updated.') => {
    setSavedBannerText(message);
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => setSavedBannerText(null), 4000);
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
    } catch {
      // Dismissed share sheet — nothing to report.
    }
  };

  const connections = stats?.connections ?? 0;
  const streakDays = engagementData?.streak.current ?? 0;
  const deptPoints = engagementData?.points.total ?? 0;
  const allBadges = engagementData?.badges ?? [];
  const unlockedBadges = allBadges.filter((b) => b.unlocked);
  // The badge closest to unlocking, not merely the first in definition order:
  // telling someone with an 8-day streak to "post your first Gist" reads as a
  // bug. Definition order is the stable tie-break.
  const nextBadge = allBadges
    .filter((b) => !b.unlocked)
    .sort((a, b) => (b.progress ?? 0) - (a.progress ?? 0))[0];
  const openBadge = allBadges.find((b) => b.id === openBadgeId) ?? null;
  const compactPoints =
    deptPoints >= 1000 ? `${(deptPoints / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(deptPoints);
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

  const highlights: { icon: typeof BadgeCheck; label: string }[] = [
    ...(currentUser.status === 'approved' ? [{ icon: BadgeCheck, label: 'Verified member' }] : []),
    ...(isAdminUser(currentUser) || isFounder ? [{ icon: BadgeCheck, label: 'Campus moderator' }] : []),
    ...(currentUser.studyCourses?.length ? [{ icon: BookOpen, label: 'Study partner' }] : []),
    ...(namedPosts.length >= 5 ? [{ icon: Sparkles, label: 'Top contributor' }] : []),
    ...(connections > 0 ? [{ icon: Users, label: `${connections} connections` }] : []),
  ];

  return (
    <div data-shell-screen="profile" className="mx-auto w-full max-w-[720px] space-y-6">
      {/* Final §7.15 hero: plain 120px avatar + glass camera badge, blue seal, 2 actions */}
      <section aria-label="Your profile" className="px-1 pb-1 pt-1 text-center">
        <div className="relative inline-block">
          <UserAvatar
            name={currentUser.fullName}
            photoURL={currentUser.photoURL}
            avatarId={currentUser.avatarId}
            size="2xl"
            className="!h-[120px] !w-[120px] !text-[42px]"
            fallbackClassName={avatarGradientClass(currentUser.uid || currentUser.fullName)}
          />
          <button
            type="button"
            onClick={openEditProfile}
            aria-label="Change photo"
            className="gx-press-sm absolute -bottom-1 -right-1 grid h-11 w-11 place-items-center rounded-full"
          >
            <span className="glass grid h-9 w-9 place-items-center rounded-full text-ink">
              <Camera className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
          <h1 className="font-display text-[28px] font-bold leading-tight tracking-[-0.02em] text-ink">
            {currentUser.fullName}
          </h1>
          {currentUser.status === 'approved' && (
            <BadgeCheck className="h-[22px] w-[22px] shrink-0 text-[#0a84ff]" aria-label="Verified member" />
          )}
        </div>

        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2">
          <RoleBadge role={currentUser.role} showStudent founder={isFounder} />
          <span className="text-[15px] text-ink-2">
            {[currentUser.department, levelLabel].filter(Boolean).join(' · ')}
          </span>
        </div>

        {currentUser.studyBio ? (
          <p className="mx-auto mt-3 max-w-[36ch] text-[17px] leading-snug text-ink-2">
            “{currentUser.studyBio}”
          </p>
        ) : (
          <button
            type="button"
            onClick={openEditProfile}
            className="mx-auto mt-1 flex min-h-[44px] items-center rounded-full px-3 text-[16px] text-ink-3 hover:text-ink"
          >
            Add a short bio…
          </button>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <Button size="md" onClick={openEditProfile}>
            <PenLine className="h-4 w-4" aria-hidden="true" />
            Edit profile
          </Button>
          <Button size="md" variant="gray" onClick={() => setShareOpen(true)}>
            <Share2 className="h-4 w-4" aria-hidden="true" />
            Share
          </Button>
        </div>

        {savedBannerText && (
          <p
            role="status"
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1.5 text-[13px] font-semibold text-brand-ink"
          >
            {savedBannerText}
          </p>
        )}
      </section>

      {/* Final §7.15 stat tiles: centred 22px hairline cards + 28px solid icon tiles */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: 'Day streak', value: String(streakDays), icon: Flame, tone: 'orange' as const },
          { label: 'Files shared', value: String(filesSharedCount), icon: FileText, tone: 'blue' as const },
          { label: 'Dept points', value: compactPoints, icon: Star, tone: 'gold' as const },
        ].map(({ label, value, icon, tone }) => (
          <div
            key={label}
            className="flex flex-col items-center rounded-[22px] bg-surface px-1.5 py-3 text-center ring-[0.5px] ring-line"
          >
            <IconTile icon={icon} tone={tone} size="sm" className="!h-7 !w-7 [&_svg]:!h-[15px] [&_svg]:!w-[15px]" />
            <p className="mt-1.5 font-display text-[20px] font-bold leading-none text-ink tabular-nums">
              {value}
            </p>
            <p className="mt-1 truncate text-[12px] text-ink-2">{label}</p>
          </div>
        ))}
      </div>

      {/* Final §7.15 inline Member card hero → opens locked 3D-flip My connect card sheet */}
      <section aria-label="Member card">
        <SectionTitle action="My card" onAction={openConnectCard}>
          Member card
        </SectionTitle>
        <button
          type="button"
          onClick={openConnectCard}
          aria-label="Open My connect card"
          className="gx-press relative block w-full overflow-hidden rounded-[28px] p-5 text-left text-white shadow-[0_18px_36px_rgba(11,61,46,0.3)]"
          style={{ background: 'linear-gradient(150deg, #12694A, var(--brand-deep) 70%)' }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-[96px] -right-[56px] h-[164px] w-[164px] rounded-full opacity-90"
            style={{
              background: 'radial-gradient(circle at 35% 30%, #FFD766, var(--gold) 55%, #E0A000)',
            }}
          />
          <span className="relative z-[1] block">
            <span className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium uppercase tracking-[0.1em] text-white/85">
                GSU Connect · Member
              </span>
              <QrCode className="h-5 w-5 text-white/85" aria-hidden="true" />
            </span>
            <span className="mt-4 flex items-center gap-3 pr-[56px]">
              <UserAvatar
                name={currentUser.fullName}
                photoURL={currentUser.photoURL}
                avatarId={currentUser.avatarId}
                size="chat"
                className="!h-[52px] !w-[52px] shrink-0 ring-2 ring-white/25"
                fallbackClassName="bg-white/15 text-white"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[20px] font-bold leading-tight">
                  {currentUser.fullName}
                </span>
                <span className="mt-0.5 block truncate text-[13px] text-white/80">
                  {[currentUser.department, levelLabel].filter(Boolean).join(' · ')}
                </span>
              </span>
            </span>
            <span className="mt-4 block font-mono text-[15px] tracking-[0.14em] text-white/90">
              {currentUser.idNumber}
            </span>
          </span>
        </button>
        <p className="mt-1.5 px-1 text-[12px] text-ink-3">
          Tap to flip &amp; share · not an official GSU ID.
        </p>
      </section>

      {/* Final §7.15 Badges rail: 56px solid tiles, locked = dim + lock glyph */}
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
                <button
                  key={badge.id}
                  type="button"
                  onClick={() => {
                    haptic('light');
                    setOpenBadgeId(badge.id);
                  }}
                  aria-label={`${badge.name}: ${badge.unlocked ? 'unlocked' : `locked · ${pct}% · ${badge.evidence}`}. Open details`}
                  className={`gx-press flex min-h-[44px] w-[104px] shrink-0 flex-col items-center rounded-[22px] bg-surface p-3 text-center ring-[0.5px] ring-line ${
                    badge.unlocked ? '' : 'opacity-85'
                  }`}
                >
                  <IconTile
                    icon={badge.unlocked ? (isVerified ? BadgeCheck : meta.icon) : Lock}
                    tone={badge.unlocked ? (isVerified ? 'gold' : meta.tone) : 'gray'}
                    size="lg"
                    className="!h-12 !w-12 !rounded-full [&_svg]:!h-[22px] [&_svg]:!w-[22px]"
                  />
                  <span className="mt-2 line-clamp-2 w-full text-[12.5px] font-semibold leading-tight text-ink">
                    {badge.name}
                  </span>
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={pct}
                    aria-label={`${badge.name} progress`}
                    className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-fill"
                  >
                    <div
                      className={`h-full rounded-full transition-[width] duration-300 ${
                        badge.unlocked ? 'bg-brand-fill' : 'bg-gold-fill'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
          {nextBadge && (
            <p className="mt-1 px-1 text-[12.5px] leading-snug text-ink-3">
              <span className="font-semibold text-ink-2">Closest:</span>{' '}
              {nextBadge.name} — {nextBadge.evidence}.
              {typeof nextBadge.progress === 'number' && nextBadge.progress > 0
                ? ` ${nextBadge.progress}% there.`
                : ''}
            </p>
          )}
        </section>
      )}

      {/* Final §7.15 inline Posts / Moments / Saved segmented */}
      <section aria-label="Your activity" className="space-y-3">
        <GlassSegmented
          label="Profile sections"
          items={[
            { key: 'posts', label: 'Posts' },
            { key: 'moments', label: 'Moments' },
            { key: 'saved', label: 'Saved' },
          ]}
          value={meTab}
          onChange={(next) => {
            haptic('selection');
            setMeTab(next);
          }}
        />

        {meTab === 'posts' &&
          (activityLoading && namedPosts.length === 0 ? (
            <SkeletonRows label="Loading your posts…" rows={3} className="-mx-4" />
          ) : activityError && namedPosts.length === 0 ? (
            <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
              <StateBlock
                kind="error"
                title="Could not load posts"
                body={activityError}
                actionLabel="Try again"
                onAction={() => setActivityNonce((n) => n + 1)}
              />
            </div>
          ) : namedPosts.length > 0 ? (
            <div className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line">
              {namedPosts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => onOpenPost?.(post.id)}
                  className="block w-full border-b border-line/70 px-4 py-3.5 text-left last:border-b-0 hover:bg-sunken/40"
                >
                  <span className="flex items-center justify-between gap-2 text-[12px] text-ink-2">
                    <span className="font-semibold text-brand">{post.category}</span>
                    <span className="tabular-nums">{formatShortTime(post.createdAt)}</span>
                  </span>
                  {post.poll?.question && (
                    <span className="mt-1 block text-[15px] font-bold text-ink">{post.poll.question}</span>
                  )}
                  {post.text && (
                    <span className="mt-1 line-clamp-3 block whitespace-pre-wrap break-words text-[15px] leading-snug text-ink">
                      {post.text}
                    </span>
                  )}
                  {post.status !== 'approved' && (
                    <span className="mt-1.5 inline-block rounded-full bg-warn-bg px-2 py-0.5 text-[12px] font-semibold text-warn">
                      {post.status === 'hidden' ? 'Under review' : post.status}
                    </span>
                  )}
                </button>
              ))}
            </div>
          ) : (
            <StateBlock
              kind="empty"
              icon={PenLine}
              title="No posts yet"
              body="Share a question, a photo or a study tip."
              actionLabel={onComposePost ? 'Write a post' : undefined}
              onAction={onComposePost}
            />
          ))}

        {meTab === 'moments' &&
          (activityLoading && myMoments.length === 0 ? (
            <SkeletonRows label="Loading your moments…" rows={2} variant="cards" className="-mx-4" />
          ) : activityError && myMoments.length === 0 ? (
            <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
              <StateBlock
                kind="error"
                title="Could not load moments"
                body={activityError}
                actionLabel="Try again"
                onAction={() => setActivityNonce((n) => n + 1)}
              />
            </div>
          ) : myMoments.length > 0 ? (
            <div className="grid grid-cols-3 gap-2">
              {myMoments.map((moment) => (
                <div
                  key={moment.id}
                  className="relative aspect-[3/4] overflow-hidden rounded-[18px] bg-sunken ring-[0.5px] ring-line"
                >
                  {moment.posterUrl ? (
                    <img src={moment.posterUrl} alt="Your moment" loading="lazy" className="h-full w-full object-cover" />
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
              kind="empty"
              icon={Camera}
              title="No moments"
              body="Moments vanish after 24 hours. Share what you're up to."
              actionLabel={onAddMoment ? 'Add a moment' : undefined}
              onAction={onAddMoment}
            />
          ))}

        {meTab === 'saved' &&
          (savedPosts.length > 0 ? (
            <ListGroup plain>
              {savedPosts.map((post) => (
                <ListRow
                  key={post.id}
                  wrap
                  leading={
                    <UserAvatar
                      name={post.authorName || 'GSU Student'}
                      size="md"
                      fallbackClassName={avatarGradientClass(post.authorName || post.id)}
                    />
                  }
                  title={post.poll?.question || post.text}
                  subtitle={`${post.authorName || 'GSU Student'} · ${formatShortTime(post.createdAt)}`}
                  chevron
                  onClick={onOpenPost ? () => onOpenPost(post.id) : undefined}
                />
              ))}
            </ListGroup>
          ) : (
            <StateBlock
              kind="empty"
              icon={Bookmark}
              title="Nothing saved"
              body="Tap the bookmark on any post to keep it here."
            />
          ))}
      </section>

      {/* Campus & study doors: study profile, department league, highlights */}
      <section aria-label="Campus and study">
        <SectionTitle>Campus &amp; study</SectionTitle>
        <ListGroup>
          {onOpenStudyPartners && (
            <ListRow
              icon={BookOpen}
              tone="blue"
              title="Study profile & partners"
              subtitle={
                [
                  currentUser.studyCourses?.length
                    ? `${currentUser.studyCourses.length} ${currentUser.studyCourses.length === 1 ? 'course' : 'courses'}`
                    : null,
                  currentUser.studySpot || null,
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Add courses to find study partners'
              }
              wrap
              chevron
              onClick={onOpenStudyPartners}
            />
          )}
          {leaderboard && (
            <ListRow
              icon={Trophy}
              tone="gold"
              title="Department league"
              subtitle="Weekly cohort points & standing"
              wrap
              chevron
              onClick={() => setProfileSheet('league')}
            />
          )}
          <ListRow
            icon={Users}
            tone="green"
            title="Connections & highlights"
            value={String(connections)}
            chevron
            onClick={() => setProfileSheet('highlights')}
          />
        </ListGroup>
        {engagementData && engagementData.points.awards.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 px-1 text-[12px] text-ink-3">
            {engagementData.points.awards.map((award) => (
              <span key={award.reason}>
                {award.label} <span className="font-bold tabular-nums text-ink-2">+{award.total}</span>
              </span>
            ))}
          </div>
        )}
      </section>

      {!engagementData && engagement ? <div>{engagement}</div> : null}

      {/* LOCKED SIGNATURE: inline Member card or My card opens the rotating connect
          card in a sheet (docs/product-invariants.md). Never remove the 3D flip. */}
      <GlassSheet
        open={profileSheet === 'card'}
        onClose={() => setProfileSheet(null)}
        title="My connect card"
        subtitle="Tap to flip · share to connect."
        footer={
          <Button className="w-full" onClick={() => void handleShareCard()}>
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
              {cardFlipped ? 'Back · Scan mark' : 'Front · Your details'}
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
        open={profileSheet === 'league'}
        onClose={() => setProfileSheet(null)}
        title="Department league"
        subtitle="Points come from posting, earning upvotes and publishing notices. Resets every Monday."
      >
        {/* The board is one card. Asking for a 90dvh sheet put a short card at
            the top of a near-empty screen, so this sheet hugs its content. */}
        {leaderboard && <LeaderboardCard state={leaderboard} />}
      </GlassSheet>

      <GlassSheet
        open={profileSheet === 'highlights'}
        onClose={() => setProfileSheet(null)}
        title="Connections & highlights"
        subtitle={
          connections === 0
            ? 'No connections across your chats yet'
            : `${connections.toLocaleString('en-GB')} ${connections === 1 ? 'connection' : 'connections'} across your chats`
        }
      >
        <ListGroup>
          {highlights.map((item) => (
            <ListRow key={item.label} icon={item.icon} tone="gold" title={item.label} />
          ))}
        </ListGroup>
      </GlassSheet>

      {/* Badge detail. The evidence line used to exist only inside a `title`
          tooltip, which a thumb can never read; a locked badge now explains
          exactly what unlocks it and how far along the reader is. */}
      <GlassSheet
        open={Boolean(openBadge)}
        onClose={() => setOpenBadgeId(null)}
        title="Badge"
      >
        {openBadge && (
          <div className="space-y-4 pb-2">
            <div className="flex flex-col items-center text-center">
              <IconTile
                icon={
                  openBadge.unlocked
                    ? openBadge.id.includes('verif')
                      ? BadgeCheck
                      : FAMILY_BADGE[openBadge.family].icon
                    : Lock
                }
                tone={openBadge.unlocked ? FAMILY_BADGE[openBadge.family].tone : 'gray'}
                size="xl"
                className={openBadge.unlocked ? '' : 'opacity-80'}
              />
              <p className="mt-3 text-[19px] font-bold leading-tight text-ink">{openBadge.name}</p>
              <span
                className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold uppercase tracking-[0.06em] ${
                  openBadge.unlocked
                    ? 'bg-brand-subtle text-brand-strong'
                    : 'bg-fill text-ink-2'
                }`}
              >
                {openBadge.unlocked ? 'Unlocked' : 'Locked'}
              </span>
            </div>

            <div className="rounded-[16px] border border-line bg-surface p-3.5">
              <p className="text-[12px] font-extrabold uppercase tracking-[0.08em] text-ink-muted">
                {openBadge.unlocked ? 'How you earned it' : 'How to unlock it'}
              </p>
              <p className="mt-1 text-[14px] font-medium leading-snug text-ink">
                {openBadge.evidence}
              </p>

              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between text-[12px] font-semibold text-ink-muted">
                  <span>Progress</span>
                  <span className="tabular-nums">
                    {openBadge.unlocked ? '100' : openBadge.progress ?? 0}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={openBadge.unlocked ? 100 : openBadge.progress ?? 0}
                  aria-label={`${openBadge.name} progress`}
                  className="h-2 w-full overflow-hidden rounded-full bg-fill"
                >
                  <div
                    className={`h-full rounded-full ${
                      openBadge.unlocked ? 'bg-brand-fill' : 'bg-gold-fill'
                    }`}
                    style={{ width: `${openBadge.unlocked ? 100 : openBadge.progress ?? 0}%` }}
                  />
                </div>
              </div>
            </div>

            <p className="text-[12px] leading-snug text-ink-muted">
              {BADGE_FAMILY_COPY[openBadge.family]}
            </p>
          </div>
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
