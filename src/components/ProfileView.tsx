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
  Settings,
  Sparkles,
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
import { useToast, type ToastTone } from './system/Toast';
import type { Badge, BadgeFamily, PointsBreakdown, StreakState } from '../lib/engagement';
import type { BoardState } from '../lib/campusEngagement';

export type { AppTheme };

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
  onOpenReview?: () => void;
  onOpenSettings?: () => void;
  onOpenLibrary?: () => void;
  canReview?: boolean;
  canAccessAdmin?: boolean;
  reviewCount?: number;
  stats?: { connections?: number };
  engagement?: React.ReactNode;
  engagementData?: { streak: StreakState; points: PointsBreakdown; badges: Badge[] };
  leaderboard?: BoardState;
  filesSharedCount?: number;
  filesDownloadedCount?: number;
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
const ProfileViewBody: React.FC<ProfileViewProps> = ({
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
  filesDownloadedCount = 0,
  onOpenSettings,
  onOpenLibrary,
  onOpenReview,
  onOpenAdminPanel,
  canReview = false,
  canAccessAdmin = false,
  reviewCount = 0,
}) => {
  const isFounder = useIsCurrentUserFounder(Boolean(currentUser.uid));
  const [profileSheet, setProfileSheet] = useState<'card' | 'league' | 'highlights' | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [cardFlipped, setCardFlipped] = useState(false);
  const toast = useToast();
  const live = useRef(true);
  const shareLock = useRef(false);
  const [sharingCard, setSharingCard] = useState(false);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);

  const [myPosts, setMyPosts] = useState<CampusConfession[]>([]);
  const [myMoments, setMyMoments] = useState<Moment[]>([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState<string | null>(null);
  const [momentsError, setMomentsError] = useState<string | null>(null);
  const [activityNonce, setActivityNonce] = useState(0);
  const [meTab, setMeTab] = useState<'posts' | 'moments' | 'saved'>('posts');
  const [savedVersion, setSavedVersion] = useState(0);
  const activityRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const sync = () => setSavedVersion((v) => v + 1);
    window.addEventListener('gsu:post-engagement', sync);
    return () => window.removeEventListener('gsu:post-engagement', sync);
  }, []);

  useEffect(() => {
    let alive = true;
    setActivityLoading(true);
    setActivityError(null); setMomentsError(null);
    setMyPosts([]);
    setMyMoments([]);
    void Promise.allSettled([fetchMyConfessions(), fetchMoments()])
      .then(([posts, moments]) => {
        if (!alive) return;
        if (posts.status === 'fulfilled') setMyPosts(posts.value);
        if (moments.status === 'fulfilled') setMyMoments(moments.value.filter((m) => m.authorId === currentUser.uid));
        if (posts.status === 'rejected') setActivityError('Your posts could not be loaded. Try again.');
        if (moments.status === 'rejected') setMomentsError('Your moments could not be loaded. Try again.');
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
  const nextBadge = allBadges.find((b) => !b.unlocked);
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
          <Button size="sm" variant="gray" onClick={() => setShareOpen(true)}><Share2 className="h-4 w-4" aria-hidden="true" />Share</Button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-2" aria-label="Profile statistics">
        {[
          { label: 'Posts', value: String(namedPosts.length) },
          { label: 'Connections', value: String(connections) },
          { label: 'Files', value: String(filesSharedCount) },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-[20px] bg-surface px-2 py-3 text-center ring-[0.5px] ring-line">
            <p className="font-display text-[21px] font-bold leading-none text-ink tabular-nums">{value}</p>
            <p className="mt-1.5 text-[12px] text-ink-2">{label}</p>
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
          style={{ background: 'linear-gradient(150deg, #0F6248, var(--brand-deep) 70%)' }}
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
                <span className="block break-words text-[20px] font-bold leading-tight">
                  {currentUser.fullName}
                </span>
                <span className="mt-0.5 block text-[13px] break-words text-white/90">
                  {[currentUser.department, levelLabel].filter(Boolean).join(' · ')}
                </span>
              </span>
            </span>
            <span className="mt-4 block pr-[56px] font-mono text-[15px] tracking-[0.14em] text-white/90">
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
          {nextBadge && (
            <p className="mt-1 px-1 text-[12.5px] leading-snug text-ink-3">
              <span className="font-semibold text-ink-2">Next:</span> {nextBadge.evidence}.
            </p>
          )}
        </section>
      )}

      <section aria-label="Yours">
        <SectionTitle>Yours</SectionTitle>
        <ListGroup>
          <ListRow icon={PenLine} tone="green" title="Posts" value={String(namedPosts.length)} chevron onClick={() => { setMeTab('posts'); activityRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} />
          <ListRow icon={Bookmark} tone="purple" title="Saved" value={String(savedPosts.length)} chevron onClick={() => { setMeTab('saved'); activityRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} />
          <ListRow icon={Camera} tone="orange" title="My Moments" value={String(myMoments.length)} chevron onClick={() => { setMeTab('moments'); activityRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} />
          <ListRow icon={FileText} tone="blue" title="My files" subtitle={`${filesSharedCount} uploads · ${filesDownloadedCount} downloads`} wrap chevron onClick={onOpenLibrary} />
          <ListRow icon={Flame} tone="orange" title="Study streak" subtitle={`${streakDays} ${streakDays === 1 ? 'day' : 'days'} · longest ${engagementData?.streak.longest ?? 0}`} value={engagementData?.streak.activeToday ? 'Today' : undefined} wrap />
        </ListGroup>
      </section>

      {/* Final §7.15 inline Posts / Moments / Saved segmented */}
      <section ref={activityRef} aria-label="Your activity" className="space-y-3 scroll-mt-20">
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

        {/* The panel holds the empty-state height while posts load, so the
            row that finishes last never changes the page height under the
            reader (the old skeleton was 130px shorter than the result). */}
        {meTab === 'posts' && (
          <div className="min-h-[305px]">
            {activityLoading && namedPosts.length === 0 ? (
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
            )}
          </div>
        )}

        {meTab === 'moments' && (
          <div className="min-h-[326px]">
            {activityLoading && myMoments.length === 0 ? (
              <SkeletonRows label="Loading your moments…" rows={2} variant="cards" className="-mx-4" />
            ) : momentsError && myMoments.length === 0 ? (
              <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
                <StateBlock
                  kind="error"
                  title="Could not load moments"
                  body={momentsError}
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
            )}
          </div>
        )}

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
        <ListGroup>
          <ListRow icon={Settings} tone="gray" title="Settings" subtitle="Account, privacy and app preferences" chevron onClick={onOpenSettings} />
        </ListGroup>
      )}

      {!engagementData && engagement ? <div>{engagement}</div> : null}

      {/* LOCKED SIGNATURE: inline Member card or My card opens the rotating connect
          card in a sheet (docs/product-invariants.md). Never remove the 3D flip. */}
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
        open={profileSheet === 'league'}
        onClose={() => setProfileSheet(null)}
        title="Department league"
        subtitle="Points come from posting, earning upvotes and publishing notices. Resets every Monday."
        size="tall"
      >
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
