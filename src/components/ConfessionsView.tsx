import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {AnonymousComments, AnonymousCommentReview} from './AnonymousComments';
import { DoubleTapHeart } from './feed/DoubleTapHeart';
import { PostVideo } from './feed/PostVideo';
import { PostVoice } from './feed/PostVoice';
import { PostTextCard } from './feed/PostTextCard';
import { useDoubleTap } from '../lib/useDoubleTap';
import { DataSaverImg } from './DataSaverImg';
import { HeroZoomViewer } from './ui/HeroZoomViewer';
import {listCommentCounts} from '../services/anonymousComments';
import { ArrowLeft, BarChart3, Ban, BellOff, Bookmark, Check, ChevronRight, Clock, Eye, EyeOff, Flag, Flame, Ghost, GraduationCap, HandHeart, Heart, LifeBuoy, ImagePlus, Link2, LockKeyhole, MessageCircle, MoreHorizontal, Phone, Plus, Repeat2, Send, Share2, ShieldCheck, Sparkles, ThumbsUp, Trash2, WifiOff, X } from 'lucide-react';
import {
  campusMediaUrlForDisplay,
  canEditConfession,
  createConfession,
  deleteConfession,
  editConfession,
  confessionEditMillisLeft,
  fetchCampusReports,
  fetchConfessionAuthor,
  fetchMyConfessions,
  createResharePost,
  fetchPostGallery,
  fetchReshareSummaries,
  undoResharePost,
  reportCampusPost,
  reviewCampusPost,
  setConfessionFlags,
  toggleBlockUser,
  uploadCampusMedia,
  voteOnPostPoll,
  type CampusReportRow,
  type ConfessionSafetyReason,
  type PostMediaItem,
  type ReshareSummary,
} from '../services/supabaseService';
import {
  AppUser,
  CampusConfession,
  ChatThread,
  CONFESSION_CATEGORIES,
  ConfessionCategory,
  PostAudience,
  formatShortTime,
  isAdminUser,
  toAppTimestamp,
} from '../types';
import {
  POLL_MAX_OPTIONS,
  POLL_MAX_OPTION,
  POLL_MAX_QUESTION,
  formatPollTimeLeft,
  parseLegacyPoll,
  samePollWording,
  shouldShowPollResults,
  validatePollDraft,
  type PostPoll,
} from '../lib/postPolls';
import { GlassSheet, useSheetOpen } from './ui/Glass';
import { OverlayPortal } from './ui/OverlayPortal';
import { useDialogFocus } from '../lib/dialogFocus';
import { AnchoredActions } from './ui/AnchoredActions';
import { Chip } from './ui/Chip';
import { SheetPicker } from './ui/SheetPicker';
import { WEB_APP_ORIGIN } from '../lib/platform';
import { ListGroup } from './ui/ListGroup';
import { IconTile } from './ui/IconTile';
import { PostActionsBar } from './feed/PostActionsBar';
import { enforceAnonSpacing } from '../lib/feedSpacing';
import { PostShareSheet } from './feed/PostShareSheet';
import ReshareSheet from './feed/ReshareSheet';
import { listPostReplyCounts } from '../services/campusPhase4';
import { SkeletonRows } from './ui/DataState';
import { DsArchive, DsBookmark, DsEyeOff, DsFlag, DsHeart, DsLock, DsMessage, DsMore, DsPen, DsPin, DsUpload } from './system/icons';
import { NotoEmoji } from './ui/NotoEmoji';
import { CAMPUS_COUNSELLING_LINE, SUPPORT_EMAIL } from '../lib/constants';
import { shouldReduceMotion } from '../lib/motionPref';

// emoji-allow: user-content — the six reactions students tap, in the design's order.
const POST_REACTIONS = ['👍', '❤️', '😂', '😮', '🙏', '🔥'];
import { RoleBadge } from './RoleBadge';
import { UserAvatar } from './UserAvatar';
import { avatarGradientClass } from '../lib/avatarGradient';
import { haptic } from '../lib/haptics';
import { isAuthorMuted, muteAuthor, muteKeyFor, readMutedAuthors, subscribeMutedAuthors, unmuteAuthor } from '../lib/postMute';
import { useFeedOrder } from '../lib/feedOrder';
import { expiredOutboxCounts, flushOutbox, isFlushing, outboxCounts, outboxIsFull, OUTBOX_MAX_ITEMS, queueLike, queuePost, readOutbox, subscribeOutbox, takeExpiredPostDraft } from '../lib/postOutbox';
import type { OutboxCounts } from '../lib/postOutbox';
import { formatCompactCount, readPostReactions, readSavedPostIds } from '../lib/postEngagement';
import {
  fetchPostReactionCounts,
  fetchRecentReactionTimes,
  serverSetPostReaction,
  serverToggleSavedPost,
} from '../services/postEngagementService';
import { HOT_WINDOW_MINUTES, hotChipLabel } from '../lib/hotPosts';
import { useHotPosts } from '../hooks/useHotPosts';
import { pluralise } from '../utils/pluralise';
import { featureEnabled } from '../lib/featureFlags';
import { usePermissions } from '../config/permissions';
import { useToast } from './system/Toast';
import {
  fetchUnmaskLog,
  SAFETY_REASON_LABELS,
  type UnmaskLogRow,
} from '../services/grants';
import { shortName } from '../lib/personName';
import { requestErrorText } from '../lib/requestError';

interface ConfessionsViewProps {
  currentUser: AppUser;
  confessions: CampusConfession[];
  /**
   * Apply a like/unlike to the feed's own list. `confessions` is owned by the
   * app shell, so a component-local patch never reached the card and the heart
   * flicked back to "unliked" after the server round trip.
   */
  onPostUpvoteChange?: (postId: string, upvoted: boolean, upvoteCount: number) => void;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  /** Initial shell hydration state for the main feed. */
  feedLoading?: boolean;
  feedError?: string | null;
  onRetryFeed?: () => void;
  /** Founder shares admin rights without the admin role string. */
  isFounder?: boolean;
  /**
   * Handed in by an entry point that means "write a Gist". The composer uses it
   * for its next open and then falls back to the Confession/anonymous defaults.
   */
  composeIntent?: {
    id: number;
    category: ConfessionCategory;
    postAs: 'anonymous' | 'named';
    /** Open directly with the poll builder expanded. */
    poll?: boolean;
  } | null;
  /**
   * Pulse room (§07): 'named' shows signed campus posts/polls, 'anonymous'
   * shows the Whispers room, and 'all' shows the mixed For you feed.
   */
  room?: 'all' | 'named' | 'anonymous';
  /** Exact server-stamped author_department === currentUser.department (My dept). */
  deptOnly?: boolean;
  /** Approved directory used to resolve a unique signed author role for Pulse. */
  approvedUsers?: AppUser[];
  /**
   * Connections tab: only signed posts by the people this phone connected with.
   *
   * The join is on `authorId` — migration 20261347 derives it from `named_author_id`
   * for every named post, which is the only kind this room shows. A card stamps the
   * name its author chose at publish time, and that can differ from the profile name
   * (the fixture's `v1` is Fatima Bello on the post, Fatima Abdullahi in the directory),
   * so a name-only join silently drops a connected author's own post. The name list
   * stays as the fallback for a payload without the derived column.
   */
  onlyAuthorNames?: string[];
  /** Connection uids from the outer Pulse shell — the same set the badge counts. */
  onlyAuthorIds?: string[];
  /** Outer Pulse segmented already scopes the room; hide legacy feed chrome. */
  hideScopeSwitcher?: boolean;
  onOpenOwnProfile?: () => void;
  /** Optional cards (Official / Event) woven into the stream (-1 = before post 0). */
  feedSlot?: (afterIndex: number) => React.ReactNode;
  /** Final §7.3: tapping a post body / reply count pushes Post detail + replies. */
  onOpenPost?: (postId: string) => void;
  /** Recent chats for the Final §4.3 Share sheet rail. */
  chats?: ChatThread[];
  /** Shell-held signed reply totals (shared with the pushed Post screen). */
  replyCounts?: Record<string, number>;
  onReplyCountsChange?: (patch: Record<string, number>) => void;
}

type ConfessionViewMode = 'feed' | 'reported' | 'mine';

const SELF_HARM_REASON = 'Self-harm or suicide';

const REPORT_REASONS = [
  SELF_HARM_REASON,
  'Harassment or bullying',
  'Hate or discrimination',
  'Impersonation',
  'Spam or scam',
  'Misinformation about notices',
  'Something else',
];

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
/** Only read for pre-20261244 `[[poll]]` rows; new polls vote on the server. */
const LEGACY_VOTE_KEY = 'gsu_feed_poll_votes';
/** The design's three anonymous reactions (`AnonCard`): flame, laugh, skull. */
// emoji-allow: user-content — the reaction chips students tap, not chrome.
const ANON_REACTIONS = ['🔥', '😂', '💀'] as const;

function readLegacyVotes(): Record<string, number> {
  try {
    const raw = localStorage.getItem(LEGACY_VOTE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function normalizeName(name?: string | null): string {
  return (name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Deterministic ghost tint per whisper so consecutive cards feel distinct. */
function whisperHue(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return hash % 360;
}

function whisperDaysLeft(post: CampusConfession): number | null {
  const ms = post.expiresAt?.toMillis?.();
  if (typeof ms !== 'number') return null;
  const days = Math.ceil((ms - Date.now()) / 86400000);
  return Math.max(0, Math.min(7, days));
}

const SHOUT_THEMES = [
  'from-[#0e5c40] via-[#147a52] to-[#1d9463]',
  'from-[#7a4a08] via-[#a3650d] to-[#c98314]',
  'from-[#173a63] via-[#1f5288] to-[#2b6aa8]',
];

/** Shrinks a chosen picture so uploads stay small and fast. */
async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) return file;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const maxSide = 1400;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob: Blob | null = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.82)
  );
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
}

/**
 * Design p.85: "Tap an option → bar fills and percentage counts up."
 *
 * The bar already fills on its own width transition; this is the number doing
 * the same thing over the pattern's 600 ms, easing out the way that transition does.
 * It has to be a leaf component: the percentages are rendered inside a list, so
 * the animation's state cannot live in the feed component. A realtime tally
 * update rolls from the number on screen to the new one rather than replaying
 * from zero, and either reduced-motion setting prints the settled number.
 */
/*
 * `skeleton` (docs/motion/02-pattern-library.md) — the row 73 recipe: "data arrives: skeleton
 * fades out 120 ms; rows enter: opacity 0 → 1, y 8 → 0, 220 ms, stagger 40 ms (row 9+ instant)".
 * The class is armed for one list only, on the frame where a loading feed becomes a loaded one,
 * and dropped again 560 ms later: scrolling back to the top or paging the feed must not replay
 * the entrance, which is the pattern's own "Do NOT". Nothing here changes geometry — an
 * animation on opacity and transform touches no box.
 */
function useFeedStagger(feedLoading: boolean) {
  const [stagger, setStagger] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (feedLoading) return;
    setStagger(true);
    const done = window.setTimeout(() => setStagger(false), 560);
    return () => window.clearTimeout(done);
  }, [feedLoading]);
  return stagger;
}

function PollPercentage({ value }: { value: number }) {
  const [shown, setShown] = useState(() => (shouldReduceMotion() ? value : 0));
  const from = useRef(0);
  useEffect(() => {
    if (shouldReduceMotion()) {
      from.current = value;
      setShown(value);
      return;
    }
    let raf = 0;
    const start = from.current;
    const t0 = performance.now();
    const step = (now: number) => {
      /* docs/motion/02-pattern-library.md · `poll`: "numbers count 0 → pct over 600 ms". The 700 ms
         this file used was neither the pattern's number nor inside the chapter's 480 ms tier; the
         600 the pack prints is above that tier, so it is kept as the pack's own value and logged
         as a pack-vs-tier conflict in comparison/design-vs-app/home/README.md rather than tuned. */
      const t = Math.min(1, (now - t0) / 600);
      const next = Math.round(start + (value - start) * (1 - Math.pow(1 - t, 3)));
      from.current = next;
      setShown(next);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span data-testid="poll-pct">{shown}</span>;
}

/* Rows 093 and 094 share one embed. It is the same box in both frames — the post being
 * carried, with the author who cannot be tagged out above it — and it says the same
 * sentence when that post is gone: "Post unavailable". Two copies of it would drift, and
 * the drifted copy is the one a reader sees after a deletion. */
const QuoteOriginalCard: React.FC<{
  original: CampusConfession | null;
  role: React.ComponentProps<typeof RoleBadge>['role'] | null;
  /** The composer clamps the original to four lines, because the words being typed there
   *  belong to the student. The feed card does not: P#094 draws the original untouched. */
  clamp?: boolean;
  /** The composer sits in a padded sheet; the card needs its own inset. */
  boxClass?: string;
  /* One id per frame, deliberately. When the card and the composer shared
     `quote-original`, a feed full of reshares made the composer's own test hook
     ambiguous and row 93's capture could no longer find the box it was sent to
     prove — a collision nobody sees until a second frame starts using the part. */
  testId?: string;
}> = ({ original, role, clamp = false, boxClass = '', testId = 'quote-original' }) => (
  <div
    data-testid={testId}
    className={`overflow-hidden rounded-[22px] bg-surface px-4 py-3.5 ring-[0.5px] ring-line${boxClass ? ` ${boxClass}` : ''}`}
  >
    {original ? (
      <>
        <div className="flex items-center gap-2.5">
          <UserAvatar
            name={original.authorName || 'GSU Student'}
            size="sm"
            roundedClass="rounded-full"
            fallbackClassName={avatarGradientClass(original.authorName || original.id)}
          />
          <p className="min-w-0 flex-1 truncate text-[15px] font-semibold leading-tight text-ink">
            {original.authorName || 'GSU Student'}
          </p>
          {/* The panel puts a verified mark beside the original's name; the app's equivalent
              is the same role badge the card itself wears, derived by the same function in
              the caller so the two can never disagree. */}
          {role && <RoleBadge role={role} showStudent compact />}
        </div>
        <p
          className={`mt-2 whitespace-pre-wrap break-words text-[15px] leading-snug text-ink${clamp ? ' line-clamp-4' : ''}`}
        >
          {original.text}
        </p>
      </>
    ) : (
      <p className="text-[15px] font-medium text-ink-2">Post unavailable</p>
    )}
  </div>
);

const ConfessionsViewBody: React.FC<ConfessionsViewProps> = ({
  currentUser,
  confessions,
  approvedUsers = [],
  onPostUpvoteChange,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  feedLoading = false,
  feedError = null,
  onRetryFeed,
  isFounder = false,
  composeIntent = null,
  room = 'all',
  onlyAuthorNames,
  onlyAuthorIds,
  deptOnly = false,
  hideScopeSwitcher = false,
  onOpenOwnProfile,
  feedSlot,
  onOpenPost,
  chats = [],
  replyCounts,
  onReplyCountsChange,
}) => {
    /* Row 73's recipe, armed once per loading→content change. */
  const stagger = useFeedStagger(feedLoading);

const approvedRolesByNameAndDept = useMemo(() => {
    const directory = new Map<string, AppUser[]>();
    for (const user of approvedUsers) {
      const key = `${user.fullName.trim().toLocaleLowerCase()}\u0000${(user.department || '').trim().toLocaleLowerCase()}`;
      directory.set(key, [...(directory.get(key) || []), user]);
    }
    return directory;
  }, [approvedUsers]);
  const hasFounderAccess =
    isFounder || currentUser.dbRole === 'founder' || currentUser.role === 'founder';
  // Unmasking an anonymous author is a trust-and-safety act, not a job title: the
  // founder, or anyone granted gist.moderate. Every lookup is logged server-side.
  const live = useRef(true);
  const submitLock = useRef(false);
  const actionLocks = useRef(new Set<string>());
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const permissions = usePermissions(currentUser);
  const canUnmaskAuthor = hasFounderAccess || permissions.capabilities.includes('gist.moderate');
  const isAdmin = isAdminUser(currentUser) || hasFounderAccess;
  // The reported queue is moderation work, so a granted moderator reaches it too.
  const canModerateGist = isAdmin || permissions.capabilities.includes('gist.moderate');
  const canReadUnmaskLog =
    canUnmaskAuthor || permissions.capabilities.includes('admin.panel.access');
  const composeIntentRef = useRef<ConfessionsViewProps['composeIntent']>(null);
  const intentMatchesRoom = useCallback(
    (intent: NonNullable<ConfessionsViewProps['composeIntent']>) =>
      room === 'all' ||
      (room === 'named' ? intent.postAs === 'named' : intent.postAs !== 'named'),
    [room],
  );
  useEffect(() => {
    if (composeIntent && intentMatchesRoom(composeIntent)) composeIntentRef.current = composeIntent;
  }, [composeIntent, intentMatchesRoom]);
  const [viewMode, setViewMode] = useState<ConfessionViewMode>('feed');
  const [searchQuery, setSearchQuery] = useState('');
  /* The Door Book's feed order (P#110): the chip on Home's tab strip and the one in
     this room's own header write the same per-device choice. Default Top. */
  const [sortBy, setSortBy] = useFeedOrder();
  const [activeCategory, setActiveCategory] = useState<'All' | ConfessionCategory>('All');

  const [createOpen, setCreateOpen] = useState(false);
  const [category, setCategory] = useState<ConfessionCategory>('Confession');
  const [text, setText] = useState('');
  const [postAs, setPostAs] = useState<'anonymous' | 'named'>('anonymous');
  /** Composer audience chips; the selection is persisted on the post. */
  const [audience, setAudience] = useState<PostAudience>('everyone');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [pollOpen, setPollOpen] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [pollError, setPollError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerNote, setBannerNote] = useState<string | null>(null);

  const [upvotingId, setUpvotingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  /* Row 97: the post whose owner setting is being written, so the three owner
     rows cannot be tapped twice while one is in flight. */
  const [flagsBusyId, setFlagsBusyId] = useState<string | null>(null);
  /** Row 97's Edit: the composer is open over this post instead of writing a new one. */
  const [editPostId, setEditPostId] = useState<string | null>(null);

  const [mySubmissions, setMySubmissions] = useState<CampusConfession[]>([]);
  const [loadingMine, setLoadingMine] = useState(false);
  const [revealedAuthors, setRevealedAuthors] = useState<Record<string, AppUser | null>>({});
  const [revealingAuthorId, setRevealingAuthorId] = useState<string | null>(null);
  const [revealReasons, setRevealReasons] = useState<Record<string, ConfessionSafetyReason | ''>>({});
  const [unmaskLog, setUnmaskLog] = useState<UnmaskLogRow[]>([]);
  const [commentsOpenId, setCommentsOpenId] = useState<string | null>(null);
  const [commentReviewOpen, setCommentReviewOpen] = useState(false);
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});
  const [localReplyCounts, setLocalReplyCounts] = useState<Record<string, number>>({});
  const [reports, setReports] = useState<CampusReportRow[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [reportTarget, setReportTarget] = useState<CampusConfession | null>(null);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportConfirm, setReportConfirm] = useState(false);
  /** Design p.81: self-harm opens help first, and the report waits behind it. */
  const [reportHelp, setReportHelp] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [removedIds, setRemovedIds] = useState<Set<string>>(() => new Set());
  const [reporting, setReporting] = useState(false);
  const [reportedIds, setReportedIds] = useState<Record<string, true>>({});
  /* Design p.82 'Report submitted': the sheet that closes the loop instead of a
     toast — what happens next, then the two follow-ups on the same person. It holds
     the reported post rather than a boolean because those follow-ups need it: Mute
     works on the name+department pair (`lib/postMute`) and Block needs the account
     key from 20261347, which a Whisper does not have. */
  const [reportDone, setReportDone] = useState<CampusConfession | null>(null);
  const [menuError, setMenuError] = useState<string | null>(null);
  /* Row 84 (design p.84 'Home · Offline'): the phone's own connection, so the offline
     banner is a state the app is really in rather than a frame it imitates, and the queue
     the banner promises. `outbox` mirrors lib/postOutbox; `outboxSent` is the tick the
     design's note asks for ("a clock glyph, then a tick on sync"). */
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
  const [outbox, setOutbox] = useState<OutboxCounts>({ posts: 0, likes: 0 });
  /* U-020: drafts the 24-hour limit took out of the queue. They were not sent and they
     were not thrown away — the banner below counts them and hands the words back. */
  const [outboxLost, setOutboxLost] = useState<OutboxCounts>({ posts: 0, likes: 0 });
  const [outboxSent, setOutboxSent] = useState<OutboxCounts | null>(null);
  const outboxTickTimer = useRef<number | null>(null);
  /** Both halves of the U-020 queue: what is waiting, and what the day limit retired. */
  const syncOutbox = useCallback((uid: string) => {
    setOutbox(outboxCounts(uid));
    setOutboxLost(expiredOutboxCounts(uid));
  }, []);

  /* Muted people, by what the card prints (lib/postMute). Read once and bumped
     by the store so the menu and the feed can never disagree. */
  const [mutedAuthors, setMutedAuthors] = useState<string[]>(() => readMutedAuthors());
  useEffect(() => subscribeMutedAuthors(() => setMutedAuthors(readMutedAuthors())), []);
  /* Blocked people (design p.83). `profiles.blocked_users` is the app's one block
     store — it is what 20261118's messaging gate reads in both directions, so a
     person blocked from the feed is blocked from messages by the same write, and
     Settings › Blocked people lists the same rows. Held locally and re-seated from
     props, so blocking from a card takes the post out of the feed without a reload
     and a block made on their profile still arrives. */
  const [blockedIds, setBlockedIds] = useState<string[]>(() => currentUser.blockedUsers ?? []);
  useEffect(() => { setBlockedIds(currentUser.blockedUsers ?? []); }, [currentUser.blockedUsers]);
  /** The post whose author is being blocked; the alert (p.83) is open while set. */
  const [blockTarget, setBlockTarget] = useState<CampusConfession | null>(null);
  const [blockingBusy, setBlockingBusy] = useState(false);
  const blockLock = useRef(false);
  const blockAlertRef = useRef<HTMLDivElement | null>(null);
  useSheetOpen(Boolean(blockTarget), () => setBlockTarget(null), blockAlertRef);
  useDialogFocus(Boolean(blockTarget), blockAlertRef);
  const [menuPost, setMenuPost] = useState<CampusConfession | null>(null);
  /** Zip long-press / right-click menu: the card it opened from (the anchor)
   *  plus the post, kept apart so closing never re-anchors mid-exit. */
  const [anchoredPost, setAnchoredPost] = useState<CampusConfession | null>(null);
  const [anchoredAnchor, setAnchoredAnchor] = useState<HTMLElement | null>(null);
  const [anchoredDeleteConfirm, setAnchoredDeleteConfirm] = useState(false);
  const [postReactions, setPostReactions] = useState<Record<string, string>>({});
  /** Reaction totals per post and emoji. Counts only, never who reacted. */
  const [reactionCounts, setReactionCounts] = useState<Record<string, Record<string, number>>>({});
  /** Reaction moments inside the HOT window, per post. Drives the HOT chip. */
  const [recentReactionTimes, setRecentReactionTimes] = useState<Record<string, number[]>>({});
  const postPressTimer = useRef<number | null>(null);
  const postPressStart = useRef<{ x: number; y: number } | null>(null);
  const postPressFired = useRef(false);
  /**
   * Posts the student asked not to see again, kept for this session.
   *
   * Deliberately local: "not interested" is a preference about *this* feed, not
   * something that should follow the account onto another device, and it must
   * be reversible. X, Threads and Instagram all hide the post immediately and
   * offer an undo, which is the shape here.
   */
  const [notInterestedIds, setNotInterestedIds] = useState<Set<string>>(() => new Set());
  const [undoNotInterestedId, setUndoNotInterestedId] = useState<string | null>(null);
  const [detailPostId, setDetailPostId] = useState<string | null>(null);
  const [zoomMedia, setZoomMedia] = useState<{ src: string; alt: string; originRect?: DOMRect | null } | null>(null);
  const [legacyVotes, setLegacyVotes] = useState<Record<string, number>>(() => readLegacyVotes());
  const [pollPatches, setPollPatches] = useState<Record<string, PostPoll>>({});
  const [votingPollKey, setVotingPollKey] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const detailPost = useMemo(
    () =>
      [...approvedPostsSafe(confessions), ...mySubmissions].find((p) => p.id === detailPostId) || null,
    [confessions, mySubmissions, detailPostId]
  );

  const loadMySubmissions = useCallback(async () => {
    setLoadingMine(true);
    try {
      const rows = await fetchMyConfessions();
      setMySubmissions(rows);
    } catch (err) {
      if (viewMode === 'mine') {
        setBannerError(requestErrorText(err, 'Unable to load your posts.'));
      }
    } finally {
      setLoadingMine(false);
    }
  }, [viewMode]);

  useEffect(() => {
    loadMySubmissions();
  }, [currentUser.uid, confessions.length]);

  useEffect(() => {
    if (viewMode === 'mine') loadMySubmissions();
    if (viewMode === 'reported' && canModerateGist) {
      setLoadingReports(true);
      fetchCampusReports()
        .then(setReports)
        .catch((err) =>
          setBannerError(requestErrorText(err, 'Unable to load reported posts.'))
        )
        .finally(() => setLoadingReports(false));
    }
  }, [viewMode, isAdmin, loadMySubmissions]);

  const approvedList = useMemo(
    () => confessions.filter((c) => c.status === 'approved'),
    [confessions]
  );

  // Reaction totals for the posts on screen. The server answers with counts
  // only, and only for posts this account may read, so the tray can show how
  // many people reacted without ever showing who.
  const approvedIdsKey = useMemo(() => approvedList.map((c) => c.id).join(','), [approvedList]);
  useEffect(() => {
    const ids = approvedIdsKey ? approvedIdsKey.split(',') : [];
    if (!ids.length) {
      setReactionCounts({});
      return;
    }
    let alive = true;
    fetchPostReactionCounts(ids)
      .then((rows) => {
        if (!alive) return;
        const next: Record<string, Record<string, number>> = {};
        for (const row of rows) {
          (next[row.postId] ??= {})[row.emoji] = row.count;
        }
        setReactionCounts(next);
      })
      .catch(() => undefined);
    return () => { alive = false; };
  }, [approvedIdsKey]);

  // When those reactions happened, for the same posts. A lifetime total cannot
  // tell a hot post from a merely popular one, so the chip reads velocity: the
  // window and the threshold both come from lib/hotPosts.
  useEffect(() => {
    const ids = approvedIdsKey ? approvedIdsKey.split(',') : [];
    if (!ids.length) {
      setRecentReactionTimes({});
      return;
    }
    let alive = true;
    fetchRecentReactionTimes(ids, HOT_WINDOW_MINUTES)
      .then((byPost) => { if (alive) setRecentReactionTimes(byPost); })
      .catch(() => undefined);
    return () => { alive = false; };
  }, [approvedIdsKey]);

  const hotPosts = useHotPosts(recentReactionTimes);

  /**
   * React to a post from the feed itself (the anonymous card's emoji chips).
   * Same optimistic-then-confirm path as the long-press tray: the account owns
   * one reaction per post, and the card only ever shows totals.
   */
  const reactToPost = useCallback(
    (postId: string, tapped: string) => {
      haptic('light');
      const prevMine = postReactions[postId] ?? null;
      const nextEmoji = prevMine === tapped ? null : tapped;
      setPostReactions((prev) => {
        const next = { ...prev };
        if (nextEmoji === null) delete next[postId];
        else next[postId] = nextEmoji;
        return next;
      });
      setReactionCounts((prev) => {
        const perPost = { ...(prev[postId] ?? {}) };
        if (prevMine && prevMine !== nextEmoji) {
          perPost[prevMine] = Math.max(0, (perPost[prevMine] ?? 0) - 1);
        }
        if (nextEmoji) perPost[nextEmoji] = (perPost[nextEmoji] ?? 0) + 1;
        return { ...prev, [postId]: perPost };
      });
      void (async () => {
        try {
          const confirmed = await serverSetPostReaction(currentUser.uid, postId, tapped);
          if (live.current) setPostReactions(confirmed);
          // A tap is velocity too: refresh this post's window so the chip can
          // appear — or go — on the reaction that changed it. A failed window
          // read must never undo a reaction that the server already saved, so
          // it is caught here rather than falling through to the revert below.
          try {
            const window = await fetchRecentReactionTimes([postId], HOT_WINDOW_MINUTES);
            if (!live.current) return;
            setRecentReactionTimes((prev) => {
              const next = { ...prev };
              const times = window[postId];
              if (times && times.length > 0) next[postId] = times;
              else delete next[postId];
              return next;
            });
          } catch {
            // No chip update; the saved reaction stands.
          }
        } catch {
          if (!live.current) return;
          setPostReactions((prev) => {
            const next = { ...prev };
            if (prevMine === null) delete next[postId];
            else next[postId] = prevMine;
            return next;
          });
          setReactionCounts((prev) => {
            const perPost = { ...(prev[postId] ?? {}) };
            if (prevMine && prevMine !== nextEmoji) {
              perPost[prevMine] = (perPost[prevMine] ?? 0) + 1;
            }
            if (nextEmoji) {
              perPost[nextEmoji] = Math.max(0, (perPost[nextEmoji] ?? 0) - 1);
            }
            return { ...prev, [postId]: perPost };
          });
          showToastNote('Could not save your reaction. Please try again.');
        }
      })();
    },
    [postReactions, currentUser.uid]
  );

  useEffect(() => {
    if (!featureEnabled('anonymous_comments')) return;
    const ids = approvedList.map((c) => c.id);
    if (!ids.length) {
      setCommentCounts({});
      return;
    }
    let alive = true;
    listCommentCounts(ids)
      .then((counts) => { if (alive) setCommentCounts(counts); })
      .catch(() => undefined);
    return () => { alive = false; };
  }, [approvedList, commentsOpenId]);

  const namedPostIdsKey = useMemo(
    () =>
      room === 'anonymous'
        ? ''
        : approvedList
            .filter((c) => c.postAs === 'named')
            .map((c) => c.id)
            .join(','),
    [approvedList, room],
  );

  // Signed replies on named posts load regardless of featureEnabled('anonymous_comments')
  // (which only gates anonymous whisper comments).
  useEffect(() => {
    if (!namedPostIdsKey) return;
    const ids = namedPostIdsKey.split(',');
    let alive = true;
    listPostReplyCounts(ids)
      .then((counts) => {
        if (!alive) return;
        if (onReplyCountsChange) onReplyCountsChange(counts);
        else setLocalReplyCounts((prev) => ({ ...prev, ...counts }));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [namedPostIdsKey, onReplyCountsChange]);

  const openPostDetail = useCallback(
    (postId: string) => {
      haptic('light');
      if (onOpenPost && hideScopeSwitcher) onOpenPost(postId);
      else setDetailPostId(postId);
    },
    [onOpenPost, hideScopeSwitcher],
  );

  const toast = useToast();
  const showToastNote = useCallback(
    (message: string) => {
      toast.show(message, /^Could not/i.test(message) ? 'danger' : 'success');
    },
    [toast],
  );

  const myPostIds = useMemo(
    () => new Set([...mySubmissions.map((p) => p.id)]),
    [mySubmissions]
  );

  /* Archived posts are yours and they are still on the server; they have simply
     stopped being feed material. My posts keeps them, because that list is the
     only way back to them until the Archived page (design p.100) exists. */
  const archivedIds = useMemo(
    () => new Set(mySubmissions.filter((p) => p.archivedAt).map((p) => p.id)),
    [mySubmissions]
  );

  const visiblePosts = useMemo(() => {
    const base =
      viewMode === 'mine'
        ? mySubmissions
        : viewMode === 'reported'
          ? approvedList.filter((c) => reports.some((r) => r.postId === c.id) || c.status === 'hidden')
          : approvedList;

    const q = searchQuery.trim().toLowerCase();
    let filtered = base.filter((c) => {
      if (removedIds.has(c.id)) return false;
      /* A deleted post is on no list but one. `my_confessions` still returns it,
         because Recently deleted needs it, and design p.98 is explicit that it
         "disappears from everyone's feed now" — so the filter runs in every view
         mode, including the author's own. */
      if (c.deletedAt) return false;
      if (viewMode !== 'mine' && archivedIds.has(c.id)) return false;
      /* A muted person's posts leave the discovery feed, not My posts or the
         reported queue — those are not the place being kept quiet. */
      if (viewMode !== 'mine' && viewMode !== 'reported' && isAuthorMuted(c.authorName, c.authorDepartment)) {
        return false;
      }
      /* A blocked person's post is gone, not demoted — that is the sentence on
         p.83's card. The reported queue keeps it, because a moderator blocking
         someone must not empty their own review list. */
      if (
        viewMode !== 'mine' &&
        viewMode !== 'reported' &&
        c.authorId &&
        blockedIds.includes(c.authorId)
      ) {
        return false;
      }
      // Hidden anywhere the student chose to stop seeing it, but still visible
      // under My posts and Reported — those are not the discovery feed.
      if (
        viewMode !== 'mine' &&
        viewMode !== 'reported' &&
        notInterestedIds.has(c.id)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        c.text.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        (c.poll?.question || '').toLowerCase().includes(q)
      );
    });

    // Audience (§07): a post addressed to My dept or My class is hidden from
    // everyone outside it. Your own posts always stay visible to you.
    const myDeptForAudience = (currentUser.department || '').trim().toLowerCase();
    filtered = filtered.filter((c) => {
      if (myPostIds.has(c.id) || !c.audience || c.audience === 'everyone') return true;
      // A post's store only knows its author's department, not their level, so
      // 'My class' narrows to the department — the same scope the product calls
      // a class — rather than pretending to a level filter the data cannot make.
      return (
        Boolean(myDeptForAudience) &&
        (c.authorDepartment || '').trim().toLowerCase() === myDeptForAudience
      );
    });

    // Pulse rooms (§07): signed feed vs the anonymous Whispers room.
    const myDept = (currentUser.department || '').trim();
    if (viewMode === 'feed' && room === 'named') {
      filtered = filtered.filter((c) => c.postAs === 'named');
      /* An author owns their post: the connection's uid is the key, and the name list
         only catches a post whose derived id is missing. Without this the Connections
         room is a name search, and a card published under a spelling the directory does
         not use disappears from the room its own author is in. */
      if ((onlyAuthorNames && onlyAuthorNames.length) || (onlyAuthorIds && onlyAuthorIds.length)) {
        const wanted = new Set((onlyAuthorNames || []).map((name) => name.trim().toLowerCase()));
        const wantedIds = new Set(onlyAuthorIds || []);
        filtered = filtered.filter(
          (c) =>
            myPostIds.has(c.id) ||
            (typeof c.authorId === 'string' && wantedIds.has(c.authorId)) ||
            wanted.has((c.authorName || '').trim().toLowerCase()),
        );
      }
      if (deptOnly) {
        filtered = filtered.filter(
          (c) =>
            myPostIds.has(c.id) ||
            (Boolean(myDept) &&
              (c.authorDepartment || '').trim().toLowerCase() === myDept.toLowerCase()),
        );
      } else if (myDept && sortBy === 'newest') {
        // For you: your department's voices first, then the rest of campus,
        // newest first inside each group. Server data is already created_at desc.
        const mine: CampusConfession[] = [];
        const rest: CampusConfession[] = [];
        for (const c of filtered) {
          if (
            myPostIds.has(c.id) ||
            (c.authorDepartment || '').trim().toLowerCase() === myDept.toLowerCase()
          ) {
            mine.push(c);
          } else {
            rest.push(c);
          }
        }
        filtered = [...mine, ...rest];
      }
    } else if (viewMode === 'feed' && room === 'anonymous') {
      filtered = filtered.filter((c) => c.postAs !== 'named');
      if (activeCategory !== 'All') {
        filtered = filtered.filter((c) => c.category === activeCategory);
      }
    }

    if (sortBy === 'top' && viewMode === 'feed') {
      const score = (c: CampusConfession) => (c.upvoteCount || 0) + 2 * (commentCounts[c.id] || 0);
      filtered = [...filtered].sort(
        (a, b) =>
          score(b) - score(a) ||
          (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
      );
    }
    // Design rule, applied last so it holds over the real rendered order:
    // For You carries at most one anonymous post in any six consecutive items
    // (and never in Connections). Re-applied on every render, so refreshes,
    // "top" sorting and new posts at the top all obey it.
    if (viewMode === 'feed' && room === 'all') {
      return enforceAnonSpacing(filtered, (c) => c.postAs !== 'named');
    }
    return filtered;
  }, [
    viewMode,
    mySubmissions,
    approvedList,
    searchQuery,
    sortBy,
    commentCounts,
    reports,
    room,
    onlyAuthorNames,
    onlyAuthorIds,
    deptOnly,
    currentUser.department,
    myPostIds,
    activeCategory,
    notInterestedIds,
    removedIds,
    archivedIds,
    blockedIds,
    /* The mute test below reads localStorage through `isAuthorMuted`, so the array is the
       only thing that tells this memo the store moved. Without it Mute updated the label
       and the toast and left both posts on screen — which is what row 82's probe caught:
       the feed only re-filtered once something unrelated happened to change a dep. */
    mutedAuthors,
  ]);

  // Once the refreshed feed reflects at least as many votes as a local patch,
  // drop the patch so realtime tallies from other voters keep flowing in.
  useEffect(() => {
    setPollPatches((prev) => {
      const keys = Object.keys(prev);
      if (keys.length === 0) return prev;
      const next = { ...prev };
      let changed = false;
      for (const post of [...confessions, ...mySubmissions]) {
        const patch = next[post.id];
        if (patch && post.poll && post.poll.totalVotes >= patch.totalVotes && post.poll.myVote !== null) {
          delete next[post.id];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [confessions, mySubmissions]);

  // Media is stored as a public URL when storage hardening is off and as an
  // object path when it is on; this maps each post to something an <img> can
  // load, signing once per post rather than on every render.
  const [postMedia, setPostMedia] = useState<Record<string, string>>({});
  useEffect(() => {
    let cancelled = false;
    const missing = visiblePosts.filter((p) => p.mediaUrl && !(p.id in postMedia));
    if (missing.length === 0) return;
    void Promise.all(
      missing.map(async (p) => [p.id, await campusMediaUrlForDisplay(p.mediaUrl)] as const)
    ).then((entries) => {
      if (cancelled) return;
      setPostMedia((prev) => {
        const next = { ...prev };
        for (const [id, url] of entries) next[id] = url;
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [visiblePosts, postMedia]);

  /* Rows 86, 87 and 88 (The Door Book, chapter 04): the attachments a post carries.
     `confession_media` (migration 20261345) holds one row per attachment in order, so a
     post with three photos has three objects, and the read is ONE request for the page of
     cards rather than a request per card — twenty cards on campus wifi is the difference.
     Only the display urls are kept here; the service returns the kind, duration and alt
     text the video and voice rows need. */
  const [gallery, setGallery] = useState<Record<string, PostMediaItem[]>>({});
  /* Which photo of a card's strip is in view. Held in state rather than read
     off the scroller at paint time, because the chip and the dots have to repaint as
     the student swipes and nothing else on the card changes. */
  const [galleryIndex, setGalleryIndex] = useState<Record<string, number>>({});
  const galleryWanted = useMemo(
    () => visiblePosts.map((p) => p.id).join('\u0000'),
    [visiblePosts],
  );
  useEffect(() => {
    const ids = galleryWanted ? galleryWanted.split('\u0000') : [];
    const missing = ids.filter((id) => !(id in gallery));
    if (missing.length === 0) return;
    let cancelled = false;
    void fetchPostGallery(missing)
      .then(async (map) => {
        if (cancelled) return;
        const entries = await Promise.all(
          Array.from(map.entries()).map(
            async ([id, items]) =>
              [
                id,
                await Promise.all(
                  items.map(async (item) => ({ ...item, url: await campusMediaUrlForDisplay(item.url) })),
                ),
              ] as const,
          ),
        );
        if (cancelled) return;
        setGallery((prev) => {
          const next = { ...prev };
          /* A post with no attachments still has to be recorded, or every scroll would ask
             the server about it again. */
          for (const id of missing) next[id] = (entries.find(([k]) => k === id)?.[1]) || [];
          return next;
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // `gallery` is read only to learn which ids were already asked about.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [galleryWanted]);

  /* "Add your own words" is row 93: the same composer the Create button opens, carrying the
     post being quoted. It is deliberately not a second composer — a forked one would have
     to re-learn the identity lock, the audience picker, the length ceilings, the offline
     queue and the media rules this one already enforces, and the book's own sentence is "a
     normal composer with the original post embedded below". `quoteTarget` is what makes it
     a quote instead of a new post: the submit path writes a reshare row carrying the
     original's id, and the embed below the words has no way to be taken out (P#093: "the
     original's author can't be tagged out"). */
  const [quoteTarget, setQuoteTarget] = useState<CampusConfession | null>(null);
  const resetComposer = () => {
    setText('');
    setQuoteTarget(null);
    setImageFile(null);
    setImagePreview(null);
    setPollOpen(false);
    setPollQuestion('');
    setPollOptions(['', '']);
    setPollError(null);
    setFormError(null);
    setAudience('everyone');
    setEditPostId(null);
  };

  const handlePickImage = (file: File | null) => {
    if (!file) {
      setImageFile(null);
      setImagePreview(null);
      return;
    }
    if (!file.type.startsWith('image/')) {
      setFormError('Only pictures can be attached to a post.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setFormError('That picture is too large. Pick one under 6 MB.');
      return;
    }
    setFormError(null);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLock.current) return;
    setFormError(null);
    setPollError(null);

    const bodyText = text.trim();
    let pollDraft: ReturnType<typeof validatePollDraft>['draft'] = null;
    if (pollOpen) {
      const checked = validatePollDraft(pollQuestion, pollOptions);
      if (!checked.draft) {
        setPollError(checked.error);
        return;
      }
      pollDraft = checked.draft;
    }
    if (!bodyText && !pollDraft) {
      setFormError('Write something first');
      return;
    }
    if (bodyText.length < 4 && !pollDraft) {
      setFormError('Write a little more before posting.');
      return;
    }
    if (bodyText.length > 800) {
      setFormError('Posts can be at most 800 characters.');
      return;
    }

    /* Design p.84: writing on dead wifi is what the queue exists for, so the post is
       accepted rather than refused. Two cases are NOT queued, and both say so instead of
       quietly losing something: an EDIT (the 24-hour window and the server's own guard make
       a replayed edit a different promise) and a post with a PICTURE (an upload cannot wait
       in localStorage, and a draft that arrives without its photo is worse than a clear
       refusal telling the student to drop the picture). */
    if (typeof navigator !== 'undefined' && navigator.onLine === false && !editPostId) {
      if (imageFile) {
        setFormError('You are offline. Your text can wait for the network; the picture cannot. Remove it to queue the post.');
        return;
      }
      if (outboxIsFull(currentUser.uid)) {
        setFormError(`Your queue holds ${OUTBOX_MAX_ITEMS} actions for a day, and it is full. Reconnect to send what is waiting before writing more.`);
        return;
      }
      if (queuePost(currentUser.uid, {
        category,
        text: bodyText,
        postAs,
        audience: postAs === 'named' ? audience : 'everyone',
        poll: pollDraft ? { question: pollDraft.question, options: pollDraft.options } : null,
        parentId: quoteTarget ? quoteTarget.id : null,
      })) {
        setCreateOpen(false);
        resetComposer();
        syncOutbox(currentUser.uid);
        toast.show('Saved on this phone. It sends when your connection is back.', 'success');
      } else {
        setFormError('Could not save your post on this phone. Try again when you are online.');
      }
      return;
    }

    submitLock.current = true;
    setSubmitting(true);
    try {
      if (editPostId) {
        /* Row 97: saving over an existing post. The picture and any poll are not
           part of an edit — the design says so, and a post other students have
           already read should not be able to change into a different one. */
        await editConfession(
          editPostId,
          category,
          bodyText,
          postAs === 'named' ? audience : 'everyone'
        );
        if (!live.current) return;
        setCreateOpen(false);
        resetComposer();
        toast.show('Changes saved.', 'success');
        loadMySubmissions();
        return;
      }
      let mediaUrl: string | null = null;
      // Signed posts only: an upload's address contains the author's account id.
      if (postAs === 'named' && imageFile) {
        const compressed = await compressImage(imageFile);
        mediaUrl = await uploadCampusMedia(compressed, 'image', currentUser.uid);
      }
      if (!live.current) return;
      /* Quoting goes down the reshare path, not the new-post one: the row that is written
         carries `parent_confession_id`, which is the only thing that makes row 94's card,
         the count and the "can't be tagged out" rule exist. The picture and the poll are
         not part of a quote — the frame the student is adding words to already has its own
         media, and a reshare that also carried a second photo would be a different post. */
      const quoted = quoteTarget;
      if (quoted) {
        await createResharePost(currentUser, quoted.id, bodyText, category, audience);
      } else {
        await createConfession(currentUser, category, bodyText, postAs, mediaUrl, pollDraft, audience);
      }
      if (!live.current) return;
      setCreateOpen(false);
      resetComposer();
      toast.show(
        quoted
          ? 'Reshared to your profile'
          : postAs === 'anonymous'
          ? 'Whisper posted. It leaves the feed after 7 days.'
          : pollDraft
            ? 'Poll is live. One vote per student, counted for everyone.'
            : 'Posted to Pulse with your name.',
        'success',
      );
      loadMySubmissions();
    } catch (err) {
      if (live.current) setFormError(requestErrorText(err, 'Could not publish post.'));
    } finally {
      submitLock.current = false;
      if (live.current) setSubmitting(false);
    }
  };

  /* Send whatever the outbox is holding, through the same service functions the online
     paths use, so a queued like and a live like cannot end up with different rules. */
  const flushQueue = useCallback(async () => {
    const uid = currentUser.uid;
    if (!uid || isFlushing(uid)) return;
    const waiting = outboxCounts(uid);
    if (!waiting.posts && !waiting.likes) return;
    const { sent, failed } = await flushOutbox(uid, {
      post: async (draft): Promise<unknown> => {
        const svc = await import('../services/supabaseService');
        /* A queued quote goes down the reshare path, so the post that finally reaches the
           server still carries the original it was written over. */
        if (draft.parentId) {
          return svc.createResharePost(
            currentUser,
            draft.parentId,
            draft.text,
            draft.category as ConfessionCategory,
            (draft.audience || 'everyone') as PostAudience,
          );
        }
        return svc.createConfession(
          currentUser,
          draft.category as ConfessionCategory,
          draft.text,
          draft.postAs,
          null,
          draft.poll ? { question: draft.poll.question, options: draft.poll.options } : null,
          (draft.audience || 'everyone') as PostAudience,
        );
      },
      like: (postId) => import('../services/supabaseService').then(({ toggleConfessionUpvote }) =>
        toggleConfessionUpvote(postId).then((res) => {
          if (live.current) onPostUpvoteChange?.(postId, res.upvoted, res.upvoteCount);
          return res;
        })),
    });
    if (!live.current) return;
    syncOutbox(uid);
    if (sent.posts || sent.likes) {
      setOutboxSent(sent);
      if (outboxTickTimer.current) window.clearTimeout(outboxTickTimer.current);
      outboxTickTimer.current = window.setTimeout(() => {
        outboxTickTimer.current = null;
        if (live.current) setOutboxSent(null);
      }, 6000);
    }
    if (failed) {
      // Still connected-but-broken: say so rather than leaving a silent clock.
      setBannerError('Some actions could not be sent yet. They stay queued on this phone.');
    }
  }, [currentUser, onPostUpvoteChange]);

  useEffect(() => {
    const up = () => { setOnline(true); void flushQueue(); };
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, [flushQueue]);

  useEffect(() => subscribeOutbox(() => syncOutbox(currentUser.uid)), [currentUser.uid, syncOutbox]);

  /* A queue left by an earlier session goes out as soon as the feed opens with a
     connection, not whenever the next 'online' event happens to fire. */
  useEffect(() => {
    if (online && readOutbox(currentUser.uid).length) void flushQueue();
    return () => {
      if (outboxTickTimer.current) window.clearTimeout(outboxTickTimer.current);
      outboxTickTimer.current = null;
    };
  }, [online, currentUser.uid, flushQueue]);

  /** Design p.84: an offline like is queued, not refused. Returns true when the tap was
   *  answered without a request, so the caller skips its network path. The card moves now
   *  and the intent waits — `lib/postOutbox` keeps one entry per post, because
   *  `toggle_confession_upvote` is a toggle and replaying a stack of taps would undo itself. */
  const queueOfflineLike = (post: CampusConfession): boolean => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      const wanted = !post.upvotedByMe;
      /* U-020 says a queue that is full must not swallow the tap. Cancelling a like that
         is already waiting is always allowed — that entry leaves the queue — but asking
         for a new one when the 50 actions are used up is refused out loud, and the card
         stays where it is rather than showing a like that will never be sent. */
      const already = readOutbox(currentUser.uid).some((it) => it.kind === 'like' && it.postId === post.id);
      if (!already && outboxIsFull(currentUser.uid)) {
        setBannerError(`Your queue holds ${OUTBOX_MAX_ITEMS} actions for a day, and it is full. Reconnect before liking more.`);
        syncOutbox(currentUser.uid);
        return true;
      }
      queueLike(currentUser.uid, post.id, wanted);
      onPostUpvoteChange?.(post.id, wanted, Math.max(0, post.upvoteCount + (wanted ? 1 : -1)));
      syncOutbox(currentUser.uid);
      haptic('light');
      return true;
    }
    return false;
  };

  /** U-020's other half: a draft the day limit retired is handed back, not lost. The
   *  banner's only action puts the words in the composer, where the student can send them
   *  for real. */
  const restoreExpiredDraft = () => {
    const draft = takeExpiredPostDraft(currentUser.uid);
    syncOutbox(currentUser.uid);
    if (!draft) return;
    haptic('light');
    resetComposer();
    setText(draft.text);
    setCategory(draft.category as ConfessionCategory);
    setPostAs(draft.postAs);
    setAudience((draft.audience || 'everyone') as PostAudience);
    if (draft.poll) {
      setPollOpen(true);
      setPollQuestion(draft.poll.question);
      setPollOptions(draft.poll.options);
    }
    setCreateOpen(true);
  };

  const handleReport = async () => {
    if (!reportTarget || actionLocks.current.has('report') || myPostIds.has(reportTarget.id)) return;
    actionLocks.current.add('report'); setReportError(null);
    setReporting(true);
    setBannerError(null);
    try {
      const sent = reportTarget;
      await reportCampusPost(sent.id, reportReason);
      if (!live.current) return;
      setReportedIds((prev) => ({ ...prev, [sent.id]: true }));
      setReportTarget(null);
      setReportConfirm(false);
      /* The 'Report sent. A moderator will look at it.' toast this used to show is
         the same sentence the design puts on a sheet, with the follow-ups beside it,
         so the sheet replaces it rather than stacking on top of it. */
      setReportDone(sent);
    } catch (err) {
      if (live.current) setReportError('Could not send report. Please try again.');
    } finally {
      actionLocks.current.delete('report');
      if (live.current) setReporting(false);
    }
  };

  const handleRevealAuthor = async (postId: string) => {
    const reason = revealReasons[postId];
    if (!canUnmaskAuthor || !reason || actionLocks.current.has('reveal')) return;
    actionLocks.current.add('reveal');
    setMenuError(null);
    setRevealingAuthorId(postId);
    try {
      const author = await fetchConfessionAuthor(postId, reason);
      if (!live.current) return;
      setRevealedAuthors((prev) => ({ ...prev, [postId]: author }));
    } catch (err) {
      if (!live.current) return;
      setMenuError('Could not look up author. Check your permission and try again.');
    } finally {
      actionLocks.current.delete('reveal');
      if (!live.current) return;
      setRevealingAuthorId(null);
    }
  };

  /**
   * Double-tap to like, the way Instagram, X and Threads behave.
   *
   * This hook lives here — once, at the top level — rather than inside the card
   * renderer. That renderer runs inside a `.map()` and returns early for whisper
   * and shoutout cards, so a hook in there would change the hook count between
   * posts and between renders. The card tells us which post was tapped and we
   * decide here whether that post may be liked.
   */
  // The post id travels on the tapped element itself (`data-double-tap-target`),
  // so nothing here depends on state having flushed between the two taps.
  const doubleTap = useDoubleTap({
    canFire: (postId) => {
      if (!postId) return false;
      // Look the post up in the same list the feed renders from, not in
      // `mySubmissions` — that only holds the viewer's own posts.
      const target = [...confessions, ...mySubmissions].find((p) => p.id === postId);
      if (!target || target.status !== 'approved' || target.upvotedByMe) return false;
      return !myPostIds.has(target.id);
    },
    onDoubleTap: (postId) => {
      if (!postId) return;
      const target = [...confessions, ...mySubmissions].find((p) => p.id === postId);
      if (!target) return;
      void handleUpvote(target);
    },
    /* One tap on a photo opens it, two taps like it — the way X does it. The
       viewer waits out the double-tap window, so the first tap of a pair no
       longer navigates and eats the gesture. */
    onSingleTap: (postId) => {
      if (!postId) return;
      /* Row 086: a card with a strip opens at the photo currently in view, not at the
         first one. The single-tap gesture belongs to whichever photo the student stopped on. */
      const photos = (gallery[postId] || []).filter((m) => m.kind === 'image');
      if (photos.length > 1) {
        const at = Math.min(photos.length - 1, galleryIndex[postId] ?? 0);
        setZoomMedia({
          src: photos[at].url,
          alt: photos[at].altText || 'Photo attached to this post',
          originRect: null,
        });
        return;
      }
      const src = postMedia[postId];
      if (!src) return;
      setZoomMedia({ src, alt: 'Photo attached to this post', originRect: null });
    },
  });

  const handleUpvote = async (post: CampusConfession) => {
    if (post.status !== 'approved' || actionLocks.current.has('like')) return;
    if (queueOfflineLike(post)) return;
    actionLocks.current.add('like');
    setBannerError(null);
    setUpvotingId(post.id);
    try {
      const { toggleConfessionUpvote } = await import('../services/supabaseService');
      const { upvoted, upvoteCount } = await toggleConfessionUpvote(post.id);
      if (!live.current) return;
      onPostUpvoteChange?.(post.id, upvoted, upvoteCount);
      setMySubmissions((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, upvotedByMe: upvoted, upvoteCount } : p))
      );
    } catch (err) {
      if (!live.current) return;
      setBannerError(requestErrorText(err, 'Could not update like.'));
    } finally {
      actionLocks.current.delete('like');
      if (!live.current) return;
      setUpvotingId(null);
    }
  };

  const handleReview = async (postId: string, decision: 'approve' | 'remove') => {
    if (!canModerateGist || actionLocks.current.has('review')) return;
    actionLocks.current.add('review');
    setBannerError(null);
    try {
      await reviewCampusPost(postId, decision);
      if (!live.current) return;
      setReports((prev) => prev.filter((r) => r.postId !== postId));
      toast.show(decision === 'approve' ? 'Post restored to Campus.' : 'Post removed from Campus.', 'success');
    } catch (err) {
      if (!live.current) return;
      setBannerError(requestErrorText(err, 'Could not review post.'));
    } finally { actionLocks.current.delete('review'); }
  };

  const handleDelete = async (postId: string) => {
    // Authors may delete their own posts (RLS allows it); admins may delete
    // any. The anchored long-press menu and the options sheet share this path.
    if ((!isAdmin && !myPostIds.has(postId)) || actionLocks.current.has('delete')) return;
    actionLocks.current.add('delete');
    setMenuError(null);
    setDeletingId(postId);
    try {
      await deleteConfession(postId);
      if (!live.current) return;
      /* The row is not gone, it is hidden: stamp the same flag the server set so
         Recently deleted can list it immediately instead of waiting for a re-read,
         and tell the student where it went — design p.98's own toast copy. */
      setRemovedIds(prev => new Set(prev).add(postId));
      setMySubmissions((prev) =>
        prev.map((item) =>
          item.id === postId ? { ...item, deletedAt: toAppTimestamp(new Date()) } : item,
        ),
      );
      showToastNote('Moved to Recently deleted');
      setConfirmDeleteId(null);
      setMenuPost(null);
      setAnchoredPost(null);
      setAnchoredAnchor(null);
      setAnchoredDeleteConfirm(false);
    } catch (err) {
      if (!live.current) return;
      setMenuError('Could not delete this post. It may be gone or you may not have permission.');
    } finally {
      actionLocks.current.delete('delete');
      if (!live.current) return;
      setDeletingId(null);
    }
  };

  const [shareTarget, setShareTarget] = useState<CampusConfession | null>(null);
  const handleShare = (post: CampusConfession) => {
    haptic('light');
    setShareTarget(post);
  };

  /* ---- Reshare (row 92, The Door Book P#092) --------------------------------
   * The two-arrow button on a card used to be a bookmark: `usePostEngagement`
   * kept a per-device "reposted" flag, printed a tick, and told nobody. The
   * frame's sheet asks how the post should reach *other people* — reshare it,
   * quote it, or send it somewhere — and the first two write a row into
   * `confessions` whose `parent_confession_id` points at the original.
   *
   * Counts come from one request for the whole feed (`fetchReshareSummaries`)
   * rather than one per card. `mine` is what decides whether the sheet's first
   * row says Reshare or Undo reshare, and it is a server answer, so a second
   * device sees the same thing.
   */
  const [reshares, setReshares] = useState<Map<string, ReshareSummary>>(new Map());
  const [reshareFor, setReshareFor] = useState<CampusConfession | null>(null);
  const [reshareBusy, setReshareBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const map = await fetchReshareSummaries(currentUser.uid);
        if (alive) setReshares(map);
      } catch {
        /* An unmigrated project, or an offline phone: no counts, and the sheet
           still offers its rows — the write says so out loud if it fails. */
      }
    })();
    return () => { alive = false; };
  }, [currentUser.uid, confessions.length, mySubmissions.length]);

  /* A whisper is not reshared. Publishing somebody else's anonymous post onto
     your own profile attributes it to you, which is the one thing the frame's
     "Shows on your profile and to your connections" promises — and PostShareSheet
     already refuses attributed reposts of whispers for the same reason. Anonymous
     cards keep the device-local mark instead; see the row note. */
  const canReshare = (post: CampusConfession) =>
    post.status === 'approved' && post.postAs !== 'anonymous' && !post.parentId;

  const openReshare = (post: CampusConfession) => {
    haptic('light');
    setReshareFor(post);
  };

  const reshareThis = async () => {
    const post = reshareFor;
    if (!post || reshareBusy) return;
    setReshareBusy(true);
    try {
      const { id } = await createResharePost(currentUser, post.id, '', post.category);
      if (!live.current) return;
      setReshares((prev) => {
        const next = new Map(prev);
        const cur = next.get(post.id) || { count: 0, mine: null };
        next.set(post.id, { count: cur.count + 1, mine: id });
        return next;
      });
      setReshareFor(null);
      showToastNote('Reshared to your profile');
    } catch (error) {
      if (live.current) {
        const reason = error instanceof Error ? error.message : String(error);
        showToastNote(
          /parent_confession_id|does not exist|column/i.test(reason)
            ? 'Resharing is not available on this server yet.'
            : 'Could not reshare. Please try again.'
        );
      }
    } finally {
      if (live.current) setReshareBusy(false);
    }
  };

  const undoReshareThis = async () => {
    const post = reshareFor;
    const mine = post ? reshares.get(post.id)?.mine : null;
    if (!post || !mine || reshareBusy) return;
    setReshareBusy(true);
    try {
      await undoResharePost(mine);
      if (!live.current) return;
      setReshares((prev) => {
        const next = new Map(prev);
        const cur = next.get(post.id) || { count: 0, mine: null };
        next.set(post.id, { count: Math.max(0, cur.count - 1), mine: null });
        return next;
      });
      setReshareFor(null);
      showToastNote('Reshare removed');
    } catch {
      if (live.current) showToastNote('Could not undo the reshare. Please try again.');
    } finally {
      if (live.current) setReshareBusy(false);
    }
  };

  const quoteThis = (post: CampusConfession) => {
    haptic('light');
    setReshareFor(null);
    resetComposer();
    setQuoteTarget(post);
    setPostAs('named');
    setCategory(post.category);
    setAudience(post.audience || 'everyone');
    setCreateOpen(true);
  };
  /* The quote lives in this list, or it is gone. A reshare stores only the parent's id, so
     an original that has been deleted, expired or filtered out of the read arrives as
     nothing — which is the state P#093 and P#094 both draw a sentence for. */
  const findOriginal = useCallback(
    (id: string) => [...confessions, ...mySubmissions].find((p) => p.id === id) || null,
    [confessions, mySubmissions]
  );

  /* ---- Owner settings on your own post (design p.97) -----------------------
   * Pin, archive and comments-off are three columns on the row, and the only
   * read that carries them is `my_confessions` — a reader is not told how your
   * own post is arranged. So the menu asks the server for the saved value and
   * re-reads it after a write: the tick a row shows is the row's own state, not
   * something this render remembered. */
  const ownerCopyOf = useCallback(
    (postId: string) => mySubmissions.find((p) => p.id === postId) || null,
    [mySubmissions]
  );

  /* Block, or undo it. One write to the profile array (services toggleBlockUser),
     which is also what stops a DM: 20261118's messaging gate reads the array on
     both sides, so the feed and the chats tab cannot disagree about who is blocked.
     The alert only ever calls this with shouldBlock = true; unblocking is a tap on
     the menu row, the same way Mute works. */
  const applyBlock = async (post: CampusConfession, shouldBlock: boolean) => {
    const id = post.authorId;
    if (!id || blockLock.current) return;
    blockLock.current = true;
    setBlockingBusy(true);
    try {
      const next = await toggleBlockUser(currentUser.uid, blockedIds, id, shouldBlock);
      if (!live.current) return;
      setBlockedIds(next);
      setBlockTarget(null);
      showToastNote(shouldBlock
        ? `Blocked ${post.authorName || 'them'}. Their posts are hidden and they cannot message you.`
        : `${post.authorName || 'They'} unblocked.`);
    } catch (error) {
      if (live.current) showToastNote(requestErrorText(error, 'Could not update the block. Please try again.'));
    } finally {
      blockLock.current = false;
      setBlockingBusy(false);
    }
  };

  const handleOwnerFlag = async (
    postId: string,
    flags: { pinned?: boolean; archived?: boolean; commentsLocked?: boolean },
    doneNote: string
  ) => {
    if (!myPostIds.has(postId) || actionLocks.current.has('flags')) return;
    actionLocks.current.add('flags');
    setMenuError(null);
    setFlagsBusyId(postId);
    try {
      await setConfessionFlags(postId, flags);
      if (!live.current) return;
      await loadMySubmissions();
      if (!live.current) return;
      setMenuPost(null);
      setConfirmDeleteId(null);
      showToastNote(doneNote);
    } catch (err) {
      if (live.current) {
        setMenuError(requestErrorText(err, 'Could not save that change on this post.'));
      }
    } finally {
      actionLocks.current.delete('flags');
      if (live.current) setFlagsBusyId(null);
    }
  };

  /* Row 98's confirm, in one function so the anchored long-press menu and the
   * options sheet cannot drift apart. The copy is design p.98's own, and it is
   * true now that the delete is soft: 20261343 stamps deleted_at, the read gate
   * hides the post from every reader, and Recently deleted holds it for 30 days
   * with a Restore (row 99). `Archive instead` sits beside Delete because the
   * frame draws it there — the gentler choice is offered at the moment of
   * decision, not buried under the fold.
   *
   * One deliberate difference: the atlas note says Delete goes "back to profile",
   * which is how the design's tap map describes landing on the Recently deleted
   * screen. Moving someone to their own profile because they deleted a post is not
   * a thing an app should do to them; this keeps the student where they were and
   * puts the destination in the toast instead. */
  const renderDeleteConfirm = (
    postId: string,
    onCancel: () => void,
    boxClass?: string,
  ) => (
    <div className={`space-y-2 ${boxClass ?? 'px-4 py-3'}`}>
      <p className="text-[14.5px] font-bold leading-tight text-ink">Delete this post?</p>
      <p className="text-[12.5px] leading-snug text-ink-2">
        It will be removed for everyone. You can restore it from Recently deleted for 30 days.
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={Boolean(deletingId) || Boolean(flagsBusyId)}
          onClick={() => void handleOwnerFlag(postId, { archived: true }, 'Archived instead of deleted')}
          className="gx-chip min-h-[44px] flex-1 text-xs font-semibold text-ink-soft"
        >
          Archive instead
        </button>
        <button
          type="button"
          disabled={deletingId === postId}
          onClick={() => void handleDelete(postId)}
          className="min-h-[44px] flex-1 rounded-full bg-danger text-xs font-semibold text-danger-on disabled:opacity-60"
        >
          {deletingId === postId ? 'Deleting…' : 'Delete'}
        </button>
      </div>
      <button
        type="button"
        disabled={Boolean(deletingId)}
        onClick={onCancel}
        className="gx-press min-h-[44px] w-full text-[13px] font-semibold text-ink-2"
      >
        Cancel
      </button>
    </div>
  );

  /* ---- Zip long-press / right-click post menu ------------------------------
   * A press that rests for ~430ms (or a right-click) on a feed card opens the
   * anchored glass menu; 9px of travel cancels the press so scrolling the feed
   * never trips it. Interactive descendants (the ··· button, likes, links)
   * keep their own taps — the gesture only claims plain card surface. */
  const closeAnchoredMenu = useCallback(() => {
    setAnchoredPost(null);
    setAnchoredAnchor(null);
    setAnchoredDeleteConfirm(false);
  }, []);

  const openAnchoredPostMenu = useCallback((card: Element) => {
    const postId = card.getAttribute('data-post-card');
    if (!postId) return;
    const post = [...confessions, ...mySubmissions].find((p) => p.id === postId);
    if (!post) return;
    haptic('selection');
    setPostReactions(readPostReactions(currentUser.uid));
    setAnchoredAnchor(card as HTMLElement);
    setAnchoredPost(post);
  }, [confessions, mySubmissions, currentUser.uid]);

  const clearPostPressTimer = () => {
    if (postPressTimer.current !== null) {
      window.clearTimeout(postPressTimer.current);
      postPressTimer.current = null;
    }
  };

  const postMenuTargetFrom = (target: EventTarget | null): Element | null => {
    const element = target instanceof Element ? target : null;
    if (!element) return null;
    if (element.closest('button, a, input, textarea, select, [role="button"], [role="menu"], [role="dialog"]')) return null;
    return element.closest('[data-post-card]');
  };

  const onFeedPointerDown = (event: React.PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const card = postMenuTargetFrom(event.target);
    if (!card) return;
    postPressStart.current = { x: event.clientX, y: event.clientY };
    postPressFired.current = false;
    clearPostPressTimer();
    postPressTimer.current = window.setTimeout(() => {
      postPressTimer.current = null;
      postPressFired.current = true;
      openAnchoredPostMenu(card);
    }, 430);
  };

  const onFeedPointerMove = (event: React.PointerEvent) => {
    const start = postPressStart.current;
    if (!start || postPressFired.current) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 9) {
      clearPostPressTimer();
    }
  };

  const endFeedPostPress = () => {
    if (!postPressFired.current) clearPostPressTimer();
    postPressStart.current = null;
  };

  const onFeedContextMenu = (event: React.MouseEvent) => {
    const card = postMenuTargetFrom(event.target);
    if (!card) return;
    event.preventDefault();
    openAnchoredPostMenu(card);
  };

  useEffect(
    () => () => {
      if (postPressTimer.current !== null) window.clearTimeout(postPressTimer.current);
    },
    []
  );

  const castLegacyVote = (postId: string, optionIndex: number) => {
    haptic('selection');
    setLegacyVotes((prev) => {
      const next = { ...prev, [postId]: optionIndex };
      try {
        localStorage.setItem(LEGACY_VOTE_KEY, JSON.stringify(next));
      } catch {
        // Legacy fallback only; keep it in memory when storage is unavailable.
      }
      return next;
    });
  };

  const handleVote = async (post: CampusConfession, poll: PostPoll, optionIndex: number) => {
    if (shouldShowPollResults(poll) || actionLocks.current.has('vote')) return;
    actionLocks.current.add('vote');
    /* Design p.85's note asks for a light tap on the vote; the app was firing the
       picker-selection texture, which on iOS is a different engine call. */
    haptic('light');
    setBannerError(null);
    setVotingPollKey(`${post.id}:${optionIndex}`);
    // Optimistic fill so the bar animates immediately; replaced by server tally.
    const optimisticCounts = poll.counts.map((n, i) => n + (i === optionIndex ? 1 : 0));
    setPollPatches((prev) => ({
      ...prev,
      [post.id]: {
        ...poll,
        counts: optimisticCounts,
        totalVotes: poll.totalVotes + 1,
        myVote: optionIndex,
      },
    }));
    try {
      const confirmed = await voteOnPostPoll(post, optionIndex);
      if (!live.current) return;
      setPollPatches((prev) => ({ ...prev, [post.id]: confirmed }));
      setMySubmissions((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, poll: confirmed } : p))
      );
    } catch (err) {
      if (!live.current) return;
      setPollPatches((prev) => {
        const next = { ...prev };
        delete next[post.id];
        return next;
      });
      setBannerError(requestErrorText(err, 'Could not record your vote.'));
    } finally {
      actionLocks.current.delete('vote');
      if (!live.current) return;
      setVotingPollKey(null);
    }
  };

  const reportCountFor = (postId: string) => reports.filter((r) => r.postId === postId).length;

  const renderPollBody = (post: CampusConfession, poll: PostPoll, caption: string) => {
    const showResults = shouldShowPollResults(poll);
    const total = poll.totalVotes;
    const top = Math.max(0, ...poll.counts);
    const timeLeft = formatPollTimeLeft(poll.endsAt);
    return (
      <div className="mt-3">
        {caption &&
          (onOpenPost && hideScopeSwitcher ? (
            <button
              type="button"
              onClick={() => openPostDetail(post.id)}
              aria-label={`Open post by ${post.authorName || 'GSU Student'}`}
              className="gx-post-body mb-2.5 block min-h-[44px] w-full whitespace-pre-wrap break-words text-left text-[15px] leading-[1.45] text-ink"
            >
              {caption}
            </button>
          ) : (
            <p className="gx-post-body mb-2.5 whitespace-pre-wrap break-words text-[15px] leading-[1.45] text-ink">
              {caption}
            </p>
          ))}
        {/* Skipped when the caption already asks the same thing, which would
            otherwise print the question twice. */}
        {samePollWording(caption, poll.question) ? null : onOpenPost && hideScopeSwitcher ? (
          <button
            type="button"
            onClick={() => openPostDetail(post.id)}
            aria-label={`Open poll: ${poll.question}`}
            className="block min-h-[44px] w-full text-left text-[15px] font-semibold leading-snug text-ink"
          >
            {poll.question}
          </button>
        ) : (
          <p className="text-[15px] font-semibold leading-snug text-ink">
            {poll.question}
          </p>
        )}
        <div className="mt-3 space-y-2">
          {poll.options.map((option, index) => {
            const votes = poll.counts[index] ?? 0;
            const pct = total > 0 ? Math.round((votes / total) * 100) : 0;
            const chosen = poll.myVote === index;
            const busy = votingPollKey === `${post.id}:${index}`;
            return (
              <button
                key={`${post.id}-opt-${index}`}
                type="button"
                disabled={showResults || Boolean(votingPollKey)}
                onClick={() => void handleVote(post, poll, index)}
                aria-pressed={chosen}
                aria-label={
                  showResults
                    ? `${option}: ${pct}% (${votes} ${votes === 1 ? 'vote' : 'votes'})${chosen ? ', your vote' : ''}`
                    : `Vote for ${option}`
                }
                className={`gx-press relative flex min-h-[44px] w-full items-center overflow-hidden rounded-[14px] px-3.5 text-left text-[15px] font-medium text-ink ${
                  showResults ? 'cursor-default bg-fill' : 'bg-fill hover:ring-1 hover:ring-brand/40'
                }`}
              >
                {showResults && (
                  <span
                    aria-hidden="true"
                    /* Old motion removed: `transition-[width] duration-700` on a hand-written cubic-bezier, which
     ran past the chapter's 480 ms ceiling and was not the pack's curve. The bar now grows on
     the pack's smooth spring over --hm-poll (480 ms), and the rule's twin jumps it to width. */
 className="hm-m-poll absolute inset-y-0 left-0 rounded-[14px] bg-tint-bg"
                    style={{
                      width: `${pct}%`,
                      /* The design's own two fills: the voted option in its soft green, every
                         other bar in the *stronger* neutral. The literal that was here painted
                         rgba(120,120,128,0.14) over a bg-fill track of rgba(120,120,128,0.12) —
                         the same grey at almost the same alpha, so the bar drew at the right
                         width and was invisible. --fill-2 is the app's token for this surface
                         and is what the design's `bg-fill2` asks for. */
                      background: chosen ? 'var(--tint-bg)' : 'var(--fill-2)',
                      boxShadow: chosen ? 'inset 0 0 0 1.5px var(--tint-2)' : 'none',
                    }}
                  />
                )}
                <span className={`relative flex-1 truncate pr-2 ${chosen ? 'font-bold' : 'font-medium'}`}>{option}</span>
                {showResults ? (
                  <span className="relative flex items-center gap-1 pl-2 font-semibold tabular-nums">
                    {chosen && <Check className="h-4 w-4 text-brand-strong" strokeWidth={3} aria-hidden="true" />}
                    {/* The accessible name and the pressed state carry the settled number; only the
                        printed digit rolls, so a screen reader is never read a frame of the count. */}
                    <PollPercentage value={pct} />%
                  </span>
                ) : (
                  busy && <span className="relative text-[12px] text-ink-muted">Voting…</span>
                )}
              </button>
            );
          })}
        </div>
        <p className="mt-2.5 px-1 text-[12px] text-ink-2 tabular-nums" aria-live="polite">
          {pluralise(total, 'vote', 'votes', 'No votes yet')}
          {timeLeft ? ` · ${timeLeft}` : ''}
          {showResults
            ? ` · ${poll.myVote !== null ? 'You voted' : 'Final results'}`
            : ' · Results show after you vote'}
        </p>
      </div>
    );
  };

/** The single place the app decides an author may wear a role badge: an approved role,
   *  named and deputed exactly once. `renderPost` and row 93's embedded original both read
   *  this, so a quote can never disagree with the card it is quoting. */
  const roleForPost = useCallback(
    (post: CampusConfession) => {
      const candidates = post.authorName && post.authorDepartment
        ? approvedRolesByNameAndDept.get(`${post.authorName.trim().toLocaleLowerCase()}\u0000${post.authorDepartment.trim().toLocaleLowerCase()}`) || []
        : [];
      return candidates.length === 1 ? candidates[0].role : null;
    },
    [approvedRolesByNameAndDept]
  );

  const renderPost = (post: CampusConfession, options: { detail?: boolean } = {}) => {
    const upvoteCount = post.upvoteCount || 0;
    const hasUpvoted = Boolean(post.upvotedByMe);
    const revealedAuthor = revealedAuthors[post.id];
    const authorChecked = Object.prototype.hasOwnProperty.call(revealedAuthors, post.id);
    const isAnonymous = post.postAs !== 'named';
    const isMine = myPostIds.has(post.id);
    const comments = isAnonymous
      ? commentCounts[post.id] || 0
      : replyCounts?.[post.id] ?? localReplyCounts[post.id] ?? 0;
    const serverPoll = pollPatches[post.id] ?? post.poll ?? null;
    const legacyPoll = !serverPoll ? parseLegacyPoll(post.text) : null;
    const isWhisperCard = isAnonymous && (hideScopeSwitcher || room === 'anonymous') && !options.detail;
    const isShoutout =
      !hideScopeSwitcher &&
      !post.parentId &&
      !isAnonymous &&
      post.category === 'Shoutout' &&
      !serverPoll &&
      !legacyPoll &&
      !postMedia[post.id] &&
      !(gallery[post.id] && gallery[post.id].length) &&
      !options.detail;
    const hue = whisperHue(post.id);
    const daysLeft = whisperDaysLeft(post);
    const deptLabel = post.authorDepartment || post.category;
    const authorRole = roleForPost(post);
    /* Row 094 · a reshare is a post that carries another. The parent id is all that makes
       it one, so the card asks the same question the composer does — is the original still
       in anything this reader can be given — and renders the same answer either way. */
    const carriedPost = post.parentId ? findOriginal(post.parentId) : null;

    /* Row 086 · several photos on one card (The Door Book, design p.86). The panel draws a
       strip with the next photo peeking past the right edge so the card admits it can be
       swiped, a dark chip on the current photo reading "1/3", and the dots under the strip
       with the reached one stretched into a brand pill. A tap opens the viewer at the photo
       that was tapped, which is the frame's other sentence. Only images join the strip: a
       video is row 87 and a voice note is row 88, and neither is a photo pretending to be
       one. One photo stays the ordinary card, untouched.
       Geometry is inline styles, for the reason every overlay in this chapter now has: the
       stylesheet is 4 bytes from its cap, and nothing here needs a rule. */
    /* Row 087: a video attachment is not a photo. It gets its own frame — a poster with a play
       button, in place, muted, with the autoplay rules decided in src/lib/postVideoPrefs.ts —
       and it comes first, because the panel's card leads with the moving thing. A post carrying
       both draws the clip and then the strip. */
    const galleryVideos = (gallery[post.id] || []).filter((item) => item.kind === 'video');
    const galleryClips = galleryVideos.slice(0, 1);
    const galleryAudios = (gallery[post.id] || []).filter((item) => item.kind === 'audio');
    const galleryPhotos = (gallery[post.id] || []).filter((item) => item.kind === 'image');
    /* Row 088: a voice note in the feed. Production guarantees one `confession_media` row per
       `media_url` (20261345 backfilled the old single-url posts), so the gallery is the source.
       The fallback covers a card whose url has no row yet — the note still plays, it just has no
       duration until the file does. */
    const voiceNotes = galleryAudios.length
      ? galleryAudios
      : postMedia[post.id] && post.mediaType === 'voice'
        ? [{ url: postMedia[post.id], kind: 'audio', posterUrl: null, durationSeconds: null, altText: null }]
        : [];
    const hasAttachment = Boolean(postMedia[post.id]) || gallery[post.id]?.length;
    // Row 088's second look: a text card paints only when there is nothing else to look at.
    const textCardStyle = post.textStyle && !hasAttachment && !legacyPoll ? post.textStyle : null;
    const renderGallery = () => {
      if (galleryPhotos.length < 2) return null;
      const index = Math.min(galleryPhotos.length - 1, galleryIndex[post.id] ?? 0);
      return (
        <div className="relative" data-testid="post-gallery">
          <div
            role="group"
            aria-label={`${galleryPhotos.length} photos, showing ${index + 1}`}
            onScroll={(event) => {
              const el = event.currentTarget;
              const step = el.scrollWidth / galleryPhotos.length;
              const next = Math.min(
                galleryPhotos.length - 1,
                Math.max(0, Math.round(el.scrollLeft / Math.max(1, step))),
              );
              setGalleryIndex((prev) => (prev[post.id] === next ? prev : { ...prev, [post.id]: next }));
            }}
            style={{
              display: 'flex',
              gap: 8,
              overflowX: 'auto',
              scrollSnapType: 'x mandatory',
              scrollbarWidth: 'none',
              paddingTop: 2,
            }}
          >
            {galleryPhotos.map((item, i) => (
              <button
                key={`${post.id}-${i}`}
                type="button"
                onClick={() =>
                  setZoomMedia({
                    src: item.url,
                    alt: item.altText || 'Photo attached to this post',
                    originRect: null,
                  })
                }
                aria-label={`Photo ${i + 1} of ${galleryPhotos.length}`}
                style={{
                  flex: '0 0 76%',
                  scrollSnapAlign: 'center',
                  display: 'block',
                  padding: 0,
                  border: 0,
                  background: 'transparent',
                  textAlign: 'left',
                }}
              >
                <DataSaverImg
                  src={item.url}
                  displayWidth={640}
                  alt={item.altText || 'Photo attached to this post'}
                  className="aspect-square w-full overflow-hidden rounded-[22px] object-cover"
                />
              </button>
            ))}
          </div>
          {/* The chip rides on the strip, not on a photo, so it stays put while the photos
              move under it — a badge that scrolls away tells you nothing about where you are. */}
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: 10,
              /* The strip shows the next photo past the right edge, which is the whole point
                 of it, so a chip pinned to the container would sit on THAT photo. The card
                 is 76% of the scroller wide, so this is the current photo's own corner. */
              right: 'calc(24% + 10px)',
              borderRadius: 999,
              padding: '3px 9px',
              background: 'rgba(0,0,0,0.55)',
              color: '#fff',
              fontSize: 12.5,
              fontWeight: 700,
              lineHeight: '16px',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {index + 1}/{galleryPhotos.length}
          </span>
          <div
            aria-hidden="true"
            style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 5, paddingTop: 9 }}
          >
            {galleryPhotos.map((item, i) => (
              <span
                key={`${post.id}-dot-${i}`}
                style={{
                  width: i === index ? 18 : 7,
                  height: 7,
                  borderRadius: 999,
                  background: i === index ? 'var(--brand)' : 'var(--line)',
                  transition: 'none',
                }}
              />
            ))}
          </div>
        </div>
      );
    };


    const menuButton = (
      <button
        type="button"
        onClick={() => { setMenuError(null); setMenuPost(post); }}
        aria-label="Options for this post"
        className={`gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full ${
          isWhisperCard || isShoutout ? 'text-white/75 hover:bg-white/10 hover:text-white' : 'text-ink-muted hover:bg-sunken hover:text-ink'
        }`}
      >
        <DsMore size={20} />
      </button>
    );

    /* The design's card, in the app's own parts. Three decisions the frame makes for us:
       the top line is PLAIN TEXT, because P#462 (the resharer's profile, which is where the
       book sends that tap) is not built yet, and a line that looks tappable and is not is
       worse than a quiet one; the resharer's own words come before the original, because a
       quote is the student speaking over somebody else's post, not after it; and the box is
       the same embed row 93 writes, unclamped, because "the original untouched" is this
       frame's sentence. When the original is gone or hidden it renders "Post unavailable"
       and the student's words stay — the app never keeps a frozen copy of a post its author
       took back. The menu button lives on the top line here, since this card has no author
       row of its own to hang it on. */
    const reshareBlock = (
      <>
        <div className="flex items-center gap-2 px-4 pt-3">
          <Repeat2 className="h-[14px] w-[14px] shrink-0 text-ink-3" strokeWidth={2.2} aria-hidden="true" />
          <p className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink-3">
            {post.authorName || 'GSU Student'} reshared
          </p>
          {menuButton}
        </div>
        {post.text && (
          <p className="whitespace-pre-wrap break-words px-4 pt-2 text-[16px] font-semibold leading-snug text-ink">
            {post.text}
          </p>
        )}
        <QuoteOriginalCard
          original={carriedPost}
          role={carriedPost ? roleForPost(carriedPost) : null}
          boxClass="mx-4 mb-1 mt-3"
        testId="reshare-original"
        />
      </>
    );

    const reportBadge =
      reportCountFor(post.id) > 0 ? (
        <span
          className={`ml-auto inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold ${
            isWhisperCard || isShoutout ? 'bg-white/15 text-white' : 'bg-warn-bg text-warn'
          }`}
        >
          <Flag className="h-3 w-3" aria-hidden="true" />
          {reportCountFor(post.id)}
        </span>
      ) : null;

    const moderationFooter = (
      <>
        {canUnmaskAuthor && isAnonymous && authorChecked && options.detail && (
          <div className="mx-4 mb-4 rounded-[14px] border border-line bg-sunken px-3 py-2 text-[12px] text-ink-soft">
            {revealedAuthor ? (
              <span>
                <span className="font-semibold">Author (audit):</span> {revealedAuthor.fullName} ·{' '}
                <span className="font-mono">{revealedAuthor.idNumber}</span> · {revealedAuthor.department}
              </span>
            ) : (
              <span>Author record is unavailable.</span>
            )}
          </div>
        )}

        {canReadUnmaskLog &&
          isAnonymous &&
          (viewMode === 'reported' || (options.detail && lookupsFor(post.id).length > 0)) && (
          <div className="mx-4 mb-3 rounded-[12px] border border-line bg-sunken px-3 py-2 text-[12px] leading-snug text-ink-soft">
            {lookupsFor(post.id).length > 0 ? (
              <span>
                <span className="font-semibold">Author already looked up:</span>{' '}
                {lookupsFor(post.id)
                  .map(
                    (row) =>
                      `${row.reviewer_name} · ${SAFETY_REASON_LABELS[row.reason] || row.reason} · ${new Date(
                        row.accessed_at
                      ).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`
                  )
                  .join(' · ')}
              </span>
            ) : (
              <span>No one has looked up this author yet.</span>
            )}
          </div>
        )}
      </>
    );

    const commentsBlock = (
      <>
        {featureEnabled('anonymous_comments') && !options.detail && post.status === 'approved' && comments > 0 && (
          <button
            type="button"
            onClick={() => setDetailPostId(post.id)}
            className={`flex min-h-[44px] w-full items-center px-4 text-left text-[13px] font-semibold ${
              isWhisperCard
                ? 'text-white/75 hover:text-white'
                : isShoutout
                  ? 'text-white/90 hover:text-white'
                  : 'border-t border-line/60 text-brand-strong'
            }`}
          >
            View {comments} {comments === 1 ? 'comment' : 'comments'}
          </button>
        )}
        {featureEnabled('anonymous_comments') && options.detail && post.status === 'approved' && (
          <div className="px-4 pb-4">
            <AnonymousComments postId={post.id} />
          </div>
        )}
      </>
    );

    if (isWhisperCard) {
      /* The design's AnonCard (`cards.tsx`): always deep indigo, no face and no
         name row, a mask watermark, three emoji reactions and a seven-day
         promise at the bottom. Reaction totals are the only numbers on it —
         strangers can see how many people reacted, never who. */
      const myReaction = postReactions[post.id] ?? null;
      const counts = reactionCounts[post.id] ?? {};
      const days = daysLeft;
      return (
        <div key={post.id} data-post-card={post.id} className="px-3 py-2.5">
          <article
            data-pulse-whisper={post.id}
            /* docs/motion/04-screen-motion/04-home.md · chapter rule: the anonymous card enters
               with Veil — blur 10 → 0 and opacity 0 → 1 over 360 ms, no bounce, no travel. The
               twin the pack prints for Reduce Motion is a 160 ms cross-fade with no blur, and it
               lives in homeMotion's CSS, so this class carries both. */
            className="hm-m-veil relative overflow-hidden rounded-[28px] text-white shadow-[0_18px_34px_-18px_rgba(60,40,160,0.75)]"
            style={{ background: 'linear-gradient(150deg,#14112f 0%,#271e6b 55%,#4b2fb8 100%)' }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-70"
              style={{
                backgroundImage: 'radial-gradient(rgba(255,255,255,0.10) 1px, transparent 1.2px)',
                backgroundSize: '14px 14px',
              }}
            />
            <Ghost
              className="pointer-events-none absolute -bottom-12 -right-12 h-[190px] w-[190px] rotate-[-14deg] text-white/[0.07]"
              strokeWidth={1}
              aria-hidden="true"
            />
            <div className="relative p-[18px]">
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1.5 rounded-full bg-white/[0.14] py-[5px] pl-2 pr-3 text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/90 ring-1 ring-white/15">
                  <Ghost className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                  Anonymous
                </span>
                <span className="ml-auto text-[12.5px] text-white/65">
                  {post.authorDepartment || post.category} · {formatShortTime(post.createdAt)}
                </span>
                {menuButton}
              </div>

              <button
                type="button"
                onClick={() => openPostDetail(post.id)}
                aria-label="Open this anonymous post"
                className="relative mt-4 block w-full text-left"
              >
                <span aria-hidden="true" className="absolute -left-1 -top-5 select-none text-[56px] font-black leading-none text-white/15">
                  “
                </span>
                <span className="relative block whitespace-pre-wrap break-words text-[18px] font-semibold leading-[1.28] tracking-[-0.02em]">
                  {post.text}
                </span>
              </button>

              {/* Row 088: an anonymous voice post is a Whisper here — the app has no signed card
                  for a post with no name — so the waveform band and its 'Voice masked' tag live on
                  the indigo card, in a tone that stays legible on it. */}
              {voiceNotes.map((note) => (
                <PostVoice
                  key={note.url}
                  src={note.url}
                  durationSeconds={note.durationSeconds}
                  tone="whisper"
                  masked
                  alt="Anonymous voice note attached to this whisper"
                />
              ))}

              {post.status === 'approved' ? (
                <div className="mt-5 flex items-center gap-2">
                  {hotPosts.has(post.id) && (
                    <span
                      role="img"
                      aria-label={hotChipLabel(hotPosts.get(post.id) ?? 0)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white ring-1 ring-white/45"
                    >
                      <Flame className="h-3 w-3" strokeWidth={2.6} aria-hidden="true" />
                      Hot
                    </span>
                  )}
                  {ANON_REACTIONS.map((emoji) => {
                    const count = counts[emoji] ?? 0;
                    const active = myReaction === emoji;
                    return (
                      <button
                        key={emoji}
                        type="button"
                        aria-pressed={active}
                        aria-label={count > 0 ? `React with ${emoji}, ${count} reactions` : `React with ${emoji}`}
                        onClick={() => reactToPost(post.id, emoji)}
                        className={`gx-press hit-44 flex h-8 items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold ring-1 transition-transform active:scale-95 ${
                          active ? 'bg-white/25 ring-white/40' : 'bg-white/[0.12] ring-white/10'
                        }`}
                      >
                        <NotoEmoji emoji={emoji} className="h-[18px] w-[18px]" />
                        {count > 0 ? <span className="tabular-nums">{formatCompactCount(count)}</span> : null}
                      </button>
                    );
                  })}
                  {featureEnabled('anonymous_comments') && (
                    <button
                      type="button"
                      onClick={() => openPostDetail(post.id)}
                      aria-label={comments > 0 ? `${comments} comments` : 'Comment on this post'}
                      className="gx-press hit-44 ml-auto flex min-h-[44px] items-center gap-1 text-[14px] font-semibold text-white/80"
                    >
                      <DsMessage size={20} />
                      {comments > 0 ? formatCompactCount(comments) : null}
                    </button>
                  )}
                </div>
              ) : (
                <p className="mt-4 text-[12px] text-white/70">
                  {post.status === 'hidden' ? 'Under moderator review' : 'Removed by a moderator'}
                </p>
              )}

              <div className="mt-3.5 flex items-center gap-1.5 border-t border-white/10 pt-3 text-[11.5px] text-white/55">
                <LockKeyhole className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                Hidden from students · disappears {days === null ? 'in 7 days' : days === 0 ? 'today' : `in ${days} ${days === 1 ? 'day' : 'days'}`}
              </div>
            </div>
          </article>
          {commentsBlock}
          {moderationFooter}
        </div>
      );
    }

    if (hideScopeSwitcher && !isAnonymous && room !== 'anonymous') {
      return (
        <article
          key={post.id}
          data-pulse-post={post.id}
          data-post-card={post.id}
          className="border-b border-line px-4 pb-3 pt-3"
        >
          {/* Row 094 · the reshared card. This is the variant the Home feed actually draws,
              which is why the same block has to appear here as well as on the My-posts card:
              building it once and hanging it on the wrong branch is how a row gets shipped
              that nobody can see. */}
          {post.parentId ? (
            reshareBlock
          ) : (
            <>
          <div className="flex items-start gap-3">
            <UserAvatar
              name={post.authorName || 'GSU Student'}
              size="md"
              roundedClass="rounded-full"
              fallbackClassName={avatarGradientClass(post.authorName || post.id)}
            />
            <div className="min-w-0 flex-1">
              {/* Design PostCard: 15px name, then a 13px `dept · time` line. */}
              <div className="flex min-w-0 items-center gap-1">
                <p className="min-w-0 truncate text-[15px] font-semibold leading-tight text-ink">
                  {post.authorName || 'GSU Student'}
                </p>
                {authorRole ? (
                  <RoleBadge role={authorRole} showStudent compact />
                ) : null}
                {post.status !== 'approved' && (
                  <span className="shrink-0 text-[11px] font-semibold text-warn">
                    {post.status === 'hidden' ? 'under review' : post.status}
                  </span>
                )}
                {hotPosts.has(post.id) && (
                  <span
                    role="img"
                    aria-label={hotChipLabel(hotPosts.get(post.id) ?? 0)}
                    className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-gold-soft px-2 py-[2px] text-[10px] font-bold uppercase tracking-[0.14em] text-gold-ink ring-1 ring-gold/30"
                  >
                    <Flame className="h-3 w-3" strokeWidth={2.6} aria-hidden="true" />
                    Hot
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-[13px] text-ink-2">
                <span className="text-ink/80">{deptLabel}</span> · {formatShortTime(post.createdAt)}
                {/* Both markers are author-only. The three flags live on
                    my_confessions, not on the public read (row 101), so a reader
                    finds the comments closed by trying to write; the author is
                    told here, and needs to be — an archived card is only reachable
                    again through My posts, so it has to look archived. */}
                {isMine && ownerCopyOf(post.id)?.commentsLocked && (
                  <span className="ml-1 font-semibold">· comments off</span>
                )}
                {isMine && ownerCopyOf(post.id)?.archivedAt && (
                  <span className="ml-1 font-semibold">· archived</span>
                )}
              </p>
            </div>
            {menuButton}
          </div>

          <div className="mt-2.5">
            {serverPoll ? (
              renderPollBody(post, serverPoll, post.text)
            ) : legacyPoll ? (
              <div className="space-y-2">
                <p className="text-[16px] font-semibold leading-snug text-ink">{legacyPoll.poll.q}</p>
                {legacyPoll.poll.o.map((option, index) => {
                  const selected = legacyVotes[post.id] === index;
                  return (
                    <button
                      key={`${post.id}-legacy-${index}`}
                      type="button"
                      onClick={() => castLegacyVote(post.id, index)}
                      aria-pressed={selected}
                      className={`gx-press flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[12px] px-3 text-left text-[15px] font-medium ${
                        selected ? 'bg-brand/20 text-ink' : 'bg-fill text-ink'
                      }`}
                    >
                      <span className="truncate">{option}</span>
                      {selected && <Check className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />}
                    </button>
                  );
                })}
                {legacyPoll.caption && (
                  <button
                    type="button"
                    onClick={() => openPostDetail(post.id)}
                    className="block min-h-[44px] w-full text-left text-[16px] leading-[1.38] text-ink"
                  >
                    {legacyPoll.caption}
                  </button>
                )}
              </div>
            ) : textCardStyle ? (
              <PostTextCard
                style={textCardStyle}
                text={post.text}
                label={`Open post by ${post.authorName || 'GSU Student'}`}
                onOpen={() => openPostDetail(post.id)}
              />
            ) : (
              <button
                type="button"
                onClick={() => openPostDetail(post.id)}
                aria-label={`Open post by ${post.authorName || 'GSU Student'}`}
                className="gx-post-body hit-44 block w-full whitespace-pre-wrap break-words text-left text-[16px] leading-[1.38] text-ink"
              >
                {post.text}
              </button>
            )}
            {voiceNotes.map((note) => (
              <PostVoice
                key={note.url}
                src={note.url}
                durationSeconds={note.durationSeconds}
                masked={isAnonymous}
                alt={`${post.authorName || 'A student'}'s voice note`}
              />
            ))}
          </div>

          {/* The photo is deliberately not a link. On Instagram, X and Threads a
              photo's single tap does nothing precisely so a double tap can like
              it; here it used to open the post, which navigated away on the
              first tap and made the double tap impossible to perform. The
              caption and the comment count still open the post. */}
          {galleryClips.map((clip) => (
            <PostVideo key={clip.url} src={clip.url} posterUrl={clip.posterUrl} durationSeconds={clip.durationSeconds} alt={clip.altText} />
          ))}
          {galleryPhotos.length > 1 ? (
            renderGallery()
          ) : postMedia[post.id] && post.mediaType !== 'voice' && (
            <div
              className="relative mt-2.5 overflow-hidden rounded-[22px]"
              ref={doubleTap.surfaceRef}
              onPointerOver={doubleTap.onSurfacePointerDown}
              onPointerDown={doubleTap.onSurfacePointerDown}
              data-double-tap-target={post.id}
            >
              <DataSaverImg
                src={postMedia[post.id]}
                displayWidth={640}
                alt="Photo attached to this post"
                className="aspect-[4/5] w-full object-cover"
              />
              <DoubleTapHeart
                visible={doubleTap.heartVisible}
                burstKey={doubleTap.burstKey}
                alreadyLiked={hasUpvoted}
              />
            </div>
          )}

            </>
          )}

          {post.status === 'approved' ? (
            <PostActionsBar
              uid={currentUser.uid}
              postId={post.id}
              replyCount={comments}
              likeCount={upvoteCount}
              liked={hasUpvoted}
              likeBusy={upvotingId === post.id}
              onToggleLike={() => void handleUpvote(post)}
              onOpenReplies={() => openPostDetail(post.id)}
              onShare={() => void handleShare(post)}
              onReshare={canReshare(post) ? () => openReshare(post) : undefined}
              reshareCount={reshares.get(post.id)?.count ?? 0}
              onToast={showToastNote}
              zipPulse
            />
          ) : (
            <p className="mt-2 flex min-h-[44px] items-center gap-1.5 text-[12px] text-ink-3">
              <ShieldCheck className="h-3.5 w-3.5 text-warn" aria-hidden="true" />
              {post.status === 'hidden'
                ? 'Hidden after reports until a moderator reviews it'
                : 'Removed by a moderator'}
            </p>
          )}
          {reportBadge}
          {moderationFooter}
        </article>
      );
    }

    if (isShoutout) {
      const firstName = shortName(post.authorName, 'a classmate');
      return (
        <article
          key={post.id}
          data-post-card={post.id}
          className={`relative overflow-hidden rounded-[28px] bg-gradient-to-br p-5 text-white shadow-card ${SHOUT_THEMES[hue % SHOUT_THEMES.length]}`}
        >
          <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/15" />
          <div className="relative flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2 text-[13px] font-semibold">
              <UserAvatar
                name={post.authorName || 'GSU Student'}
                size="xs"
                roundedClass="rounded-full"
                fallbackClassName="bg-white/25 text-white"
              />
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Shoutout from {firstName}</span>
            </span>
            {menuButton}
          </div>
          <p className="gx-post-body relative mt-3 whitespace-pre-wrap break-words font-display text-[22px] font-bold leading-[1.2] tracking-[-0.02em]">
            {post.text}
          </p>
          <div className="relative mt-4 flex items-center gap-2">
            {post.status === 'approved' && (
              <>
                <button
                  type="button"
                  disabled={upvotingId === post.id}
                  onClick={() => void handleUpvote(post)}
                  aria-pressed={hasUpvoted}
                  className={`gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold tabular-nums ${
                    hasUpvoted ? 'bg-white text-[#143024]' : 'bg-black/20 text-white hover:bg-black/30'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${hasUpvoted ? 'fill-current' : ''}`} aria-hidden="true" />
                  {upvoteCount > 0 ? upvoteCount : 'Cheer'}
                </button>
                {featureEnabled('anonymous_comments') && (
                  <button
                    type="button"
                    onClick={() => setDetailPostId(post.id)}
                    className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-black/20 px-4 text-[14px] font-semibold tabular-nums text-white hover:bg-black/30"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    {comments > 0 ? comments : 'Reply'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleShare(post)}
                  aria-label="Share shoutout"
                  className="gx-press grid h-11 w-11 place-items-center rounded-full text-white/90 hover:bg-black/20"
                >
                  <Send className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
              </>
            )}
            {reportBadge}
          </div>
          {commentsBlock}
          {moderationFooter}
        </article>
      );
    }

    return (
      <article
        key={post.id}
        data-post-card={post.id}
        className="relative overflow-hidden rounded-[22px] bg-surface shadow-[0_0_0_0.5px_var(--line)]"
      >
        <DoubleTapHeart
          visible={doubleTap.heartVisible}
          burstKey={doubleTap.burstKey}
          alreadyLiked={Boolean(post.upvotedByMe)}
        />
        {/* Row 094 · the design's reshared card: who reshared it on top, then the original
            untouched inside. The block is shared with the Pulse card below, because the
            Home feed renders that one and My posts renders this one, and a reshare has to
            look like a reshare wherever it appears. */}
        {post.parentId ? (
          reshareBlock
        ) : (
          <>
        <div className="flex items-center gap-3 px-4 pt-4">
          {isAnonymous ? (
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sunken text-ink-muted" aria-hidden="true">
              <EyeOff className="h-[18px] w-[18px]" />
            </span>
          ) : (
            <UserAvatar
                              name={post.authorName || 'GSU Student'}
                size="lg"
              roundedClass="rounded-full"
              fallbackClassName={avatarGradientClass(post.authorName || post.id)}
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate text-[15.5px] font-semibold leading-tight text-ink">
                {isAnonymous ? `Anonymous GSU Student${isMine ? ' (you)' : ''}` : post.authorName || 'GSU Student'}
              </p>
              {!isAnonymous && post.category !== 'Campus Gist' && (
                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[12px] font-semibold text-brand-ink">
                  {post.category}
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-[13px] text-ink-3">
              {isAnonymous ? post.category : deptLabel} · {formatShortTime(post.createdAt)}
              {post.status !== 'approved' && (
                <span className="ml-1 font-semibold text-warn">
                  · {post.status === 'hidden' ? 'under review' : post.status}
                </span>
              )}
              {/* The lock line, on the only card that is told about it. Readers
                  find comments closed when they try to write; the design shows
                  that line on every copy of the post, which needs the flag on the
                  public read — row 101. */}
              {isMine && ownerCopyOf(post.id)?.commentsLocked && (
                <span className="ml-1 font-semibold">· comments off</span>
              )}
              {/* Same reason as the lock line: the archive flag is on
                  my_confessions, not on the public read (row 101), so only the
                  author can be told. It matters here because My posts is the way
                  back — an archived card has to look archived. */}
              {isMine && ownerCopyOf(post.id)?.archivedAt && (
                <span className="ml-1 font-semibold">· archived</span>
              )}
            </p>
          </div>
          {menuButton}
        </div>

        <div className="px-4 pb-2">
          {serverPoll ? (
            renderPollBody(post, serverPoll, post.text)
          ) : legacyPoll ? (
            <div className="mt-3 space-y-2.5">
              <p className="font-display text-[19px] font-bold leading-snug tracking-[-0.02em] text-ink">
                {legacyPoll.poll.q}
              </p>
              <div className="space-y-1.5">
                {legacyPoll.poll.o.map((option, index) => {
                  const selected = legacyVotes[post.id] === index;
                  return (
                    <button
                      key={`${post.id}-legacy-${index}`}
                      type="button"
                      onClick={() => castLegacyVote(post.id, index)}
                      aria-pressed={selected}
                      className={`gx-press flex min-h-[44px] w-full items-center justify-between gap-2 rounded-2xl border px-4 text-left text-[14px] font-semibold ${
                        selected ? 'border-brand bg-brand-subtle text-brand-ink' : 'border-line bg-sunken text-ink-soft'
                      }`}
                    >
                      <span className="truncate">{option}</span>
                      {selected && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
              <p className="text-[12px] text-ink-muted">Earlier poll format · your choice is saved on this device.</p>
              {legacyPoll.caption && (
                <p className="gx-post-body whitespace-pre-wrap break-words text-[15px] leading-[1.45] text-ink">
                  {legacyPoll.caption}
                </p>
              )}
            </div>
          ) : (
            <p className="gx-post-body mt-3 whitespace-pre-wrap break-words text-[16px] leading-[1.45] text-ink">
              {post.text}
            </p>
          )}

          {isAnonymous && (
            <p className="mt-2 text-[12px] text-ink-muted">
              Anonymous to students. Authorized moderators can identify authors through a recorded serious-safety lookup.
            </p>
          )}
        </div>

        {/* Row 087 in the other card variant too. The Home feed draws the scope-switcher
            variant and this one is what the anonymous feed and My-posts draw, so a video post
            would otherwise show its poster in one list and nothing in the other. */}
        {galleryClips.map((clip) => (
          <PostVideo key={clip.url} src={clip.url} posterUrl={clip.posterUrl} durationSeconds={clip.durationSeconds} alt={clip.altText} />
        ))}

        {galleryPhotos.length > 1 ? (
          renderGallery()
        ) : postMedia[post.id] && post.mediaType !== 'voice' && (
          <div
            className="mt-1"
            ref={doubleTap.surfaceRef}
            onPointerOver={doubleTap.onSurfacePointerDown}
            onPointerDown={doubleTap.onSurfacePointerDown}
            data-double-tap-target={post.id}
          >
            <DataSaverImg
              src={postMedia[post.id]}
              displayWidth={640}
              alt="Attached to campus post"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        )}

          </>
        )}

        <div className="flex items-center gap-1 px-2 py-1.5">
          {post.status === 'approved' ? (
            <button
              type="button"
              disabled={upvotingId === post.id}
              onClick={() => void handleUpvote(post)}
              aria-pressed={hasUpvoted}
              aria-label={hasUpvoted ? 'Unlike post' : 'Like post'}
              className="gx-press inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold tabular-nums hover:bg-sunken"
            >
              {room === 'all' ? (
                <DsHeart size={22} filled={hasUpvoted} className={hasUpvoted ? 'text-brand' : 'text-ink-2'} />
              ) : (
                <DsHeart
                  size={22}
                  filled={hasUpvoted}
                  className={hasUpvoted ? 'text-coral' : 'text-ink-2'}
                />
              )}
              <span className={hasUpvoted ? 'text-coral-ink' : 'text-ink-2'}>
                {upvoteCount > 0 ? upvoteCount : 'Like'}
              </span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 text-[12px] text-ink-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-warn" aria-hidden="true" />
              {post.status === 'hidden' ? 'Hidden after reports until a moderator reviews it' : 'Removed by a moderator'}
            </span>
          )}

          {featureEnabled('anonymous_comments') && post.status === 'approved' && (
            <button
              type="button"
              onClick={() => setDetailPostId(post.id)}
              aria-label="Comments"
              className="gx-press inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold tabular-nums text-ink-2 hover:bg-sunken"
            >
              <DsMessage size={22} />
              {comments > 0 ? comments : 'Comment'}
            </button>
          )}

          {post.status === 'approved' && (
            <button
              type="button"
              onClick={() => void handleShare(post)}
              aria-label="Share post"
              className="gx-press grid h-11 w-11 place-items-center rounded-full text-ink-2 hover:bg-sunken"
            >
              <DsUpload size={21} />
            </button>
          )}

          {reportBadge}
        </div>

        {commentsBlock}
        {moderationFooter}
      </article>
    );
  };

  // One read answers "has anyone already identified this author?" for every card
  // in the reported queue, instead of a request per report.
  useEffect(() => {
    if (!canReadUnmaskLog) return;
    let active = true;
    fetchUnmaskLog(200)
      .then((rows) => {
        if (active) setUnmaskLog(rows);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [canReadUnmaskLog]);

  const lookupsFor = (postId: string) => unmaskLog.filter((row) => row.confession_id === postId);

  const openComposer = () => {
    haptic('light');
    resetComposer();
    const intent = composeIntentRef.current;
    composeIntentRef.current = null;
    if (intent) {
      setCategory(intent.category);
      setPostAs(intent.postAs);
      if (intent.poll && intent.postAs !== 'anonymous') setPollOpen(true);
    } else {
      // Whispers always composes anonymously; the Pulse (and combined-feed)
      // trigger promises "posted with your name", so never default it to anonymous.
      setPostAs(room === 'anonymous' ? 'anonymous' : 'named');
      if (room !== 'all') setCategory(room === 'named' ? 'Campus Gist' : 'Confession');
    }
    setCreateOpen(true);
  };

  /** Row 97's Edit: the same composer, holding the post's own words. */
  const openEditor = (post: CampusConfession) => {
    haptic('light');
    resetComposer();
    setEditPostId(post.id);
    setText(post.text);
    setCategory(post.category);
    setAudience(post.audience || 'everyone');
    setPostAs(post.postAs === 'anonymous' ? 'anonymous' : 'named');
    setCreateOpen(true);
  };

  const handledIntentIdRef = useRef(0);
  useEffect(() => {
    if (!composeIntent || composeIntent.id === handledIntentIdRef.current) return;
    if (!intentMatchesRoom(composeIntent)) return;
    handledIntentIdRef.current = composeIntent.id;
    openComposer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [composeIntent, intentMatchesRoom]);

  // Bug B fix: every composer label follows how the post will actually publish.
  // Pulse rooms lock the identity (For you / My dept = signed, Whispers =
  // anonymous), so Create → Whisper can never present named-post copy.
  const firstName = shortName(currentUser.fullName, 'you');
  /* The composer doubles as row 97's Edit sheet. Everything below follows
     `editPostId`, so one sheet renders both jobs and the labels never claim a
     new post while saving an old one. */
  const editing = Boolean(editPostId);
  const editingPost = editing
    ? [...confessions, ...mySubmissions].find((p) => p.id === editPostId) || null
    : null;
  const editHoursLeft = editingPost
    ? Math.max(0, Math.ceil(confessionEditMillisLeft(editingPost) / 3600000))
    : 0;
  const composerCopy =
    postAs === 'anonymous'
      ? {
          title: editing ? 'Edit whisper' : 'New whisper',
          subtitle:
            'Anonymous to students. Authorized moderators can identify authors through a recorded serious-safety lookup. Posts vanish from the feed after 7 days.',
          placeholder: 'Whisper something honest. No names, harassment, or personal details…',
          submit: editing ? 'Save' : 'Post',
        }
      : pollOpen
        ? {
            title: 'New poll',
            subtitle: 'One vote per student, counted on the server. Results appear after you vote.',
            placeholder: 'Add a caption or context for your poll (optional)…',
            submit: 'Post poll',
          }
        : {
            title: editing ? 'Edit post' : quoteTarget ? 'Reshare' : 'New post',
            subtitle: editing
              ? `Editing closes 24 hours after you posted — about ${editHoursLeft} to go on this one. The picture and any poll stay as they are.`
              : `Signed as ${currentUser.fullName} · ${currentUser.department || 'GSU'}. Stays on Pulse and on your profile.`,
            placeholder: "What's happening on campus?",
            submit: editing ? 'Save' : 'Post',
          };
  // An edit must be able to hold what the post already says, so the composer's
  // ceiling rises to the stored length instead of truncating the student's own
  // words the moment the sheet opens.
  const composerMaxLength = editing
    ? Math.max(postAs === 'anonymous' ? 200 : 280, editingPost?.text.length ?? 0)
    : postAs === 'anonymous' ? 200 : 280;

  const viewSegments: { key: ConfessionViewMode; label: string }[] = [
    { key: 'feed', label: 'Feed' },
    { key: 'mine', label: 'My posts' },
    ...(canModerateGist ? [{ key: 'reported' as ConfessionViewMode, label: 'Reported' }] : []),
  ];

  // The shell owns 16px content gutters. Only the named Pulse timeline bleeds
  // through them; official/event inserts remain inset and Whispers keep cards.
  const fullBleedFeed = hideScopeSwitcher && room !== 'anonymous';
  const renderFeedSlot = (index: number) => {
    const content = feedSlot?.(index);
    // The first slot sits right under the composer: use the parent space-y-3
    // only, not a second top gap. Later slots keep their full inset rhythm.
    if (!content) return null;
    if (!fullBleedFeed) return <div>{content}</div>;
    return <div className={index === -1 ? 'px-4 pb-3' : 'px-4 py-3'}>{content}</div>;
  };

  return (
    <div
      className={fullBleedFeed ? 'space-y-0' : 'space-y-3'}
      onPointerDown={onFeedPointerDown}
      onPointerMove={onFeedPointerMove}
      onPointerUp={endFeedPostPress}
      onPointerCancel={endFeedPostPress}
      onContextMenu={onFeedContextMenu}
    >
      {featureEnabled('anonymous_comments') && commentReviewOpen && canUnmaskAuthor && <AnonymousCommentReview />}

      {room === 'anonymous' && viewMode === 'feed' && hideScopeSwitcher && (
        <div className="flex items-center gap-3 rounded-[22px] bg-surface px-4 py-3 ring-[0.5px] ring-line">
          <IconTile icon={EyeOff} tone="dark" size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold leading-tight text-ink">
              Anonymous, but never unmoderated
            </p>
            <p className="mt-0.5 text-[13px] leading-snug text-ink-2">
              Whispers hide your name from students. Moderators can still act on abuse.
            </p>
          </div>
        </div>
      )}

      {/* Design p.84's offline banner, at the design's metrics (rounded-[14px], 14px
          semibold, a 17px WifiOff, the fill background) rather than the app's error-banner
          skin, because this one is a calm state and not an alarm. The sentence is the
          frame's, and all three clauses are now true: the list on screen is the one the
          app already fetched, a like tap is queued by `queueOfflineLike`, and the line
          under the first post counts what is waiting. */}
      {!online && viewMode === 'feed' && (
        <div
          role="status"
          data-testid="offline-banner"
          className="flex items-center gap-2 rounded-[14px] bg-fill px-3 py-2.5 text-[14px] font-semibold text-ink"
        >
          <WifiOff className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
          <span className="flex-1">You’re offline. Showing saved posts. Likes will send later.</span>
        </div>
      )}

      {outboxLost.posts > 0 && (
        <div
          role="status"
          data-testid="outbox-expired"
          className="flex items-center gap-2 rounded-[14px] bg-fill px-3 py-2.5 text-[14px] font-semibold text-ink"
        >
          <Clock className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
          <span className="flex-1">
            {outboxLost.posts === 1 ? '1 post waited a full day and was not sent.' : `${outboxLost.posts} posts waited a full day and were not sent.`}
          </span>
          <button
            type="button"
            onClick={restoreExpiredDraft}
            className="shrink-0 rounded-full bg-brand-fill px-3 py-1.5 text-[13px] font-bold text-on-brand"
          >
            Write it again
          </button>
        </div>
      )}

      {outboxLost.likes > 0 && (
        <div
          role="status"
          data-testid="outbox-expired-likes"
          className="flex items-center gap-2 px-1 py-1 text-[12px] font-medium text-ink-2"
        >
          <span>
            {outboxLost.likes === 1
              ? '1 like waited a day and was not sent.'
              : `${outboxLost.likes} likes waited a day and were not sent.`}
          </span>
        </div>
      )}

      {bannerNote && (
        <div className="flex items-center justify-between gap-2 rounded-[16px] border border-success-line bg-brand-subtle px-3.5 py-2.5 text-[13px] font-medium text-brand-ink">
          <span>{bannerNote}</span>
          <div className="flex shrink-0 items-center gap-1">
            {undoNotInterestedId && (
              <button
                type="button"
                onClick={() => {
                  const restoreId = undoNotInterestedId;
                  setNotInterestedIds((prev) => {
                    const next = new Set(prev);
                    next.delete(restoreId);
                    return next;
                  });
                  setUndoNotInterestedId(null);
                  setBannerNote(null);
                  haptic('light');
                }}
                className="min-h-[44px] rounded-full px-3 text-[13px] font-bold text-brand-strong underline-offset-2 hover:underline"
              >
                Undo
              </button>
            )}
            <button
              type="button"
              onClick={() => setBannerNote(null)}
              aria-label="Dismiss message"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {bannerError && (
        <div
          data-testid="banner-error"
          className="flex items-center justify-between gap-2 rounded-[16px] border border-danger-line bg-danger-bg px-4 py-3 text-[13px] text-danger"
        >
          <span>{bannerError}</span>
          <button
            type="button"
            onClick={() => setBannerError(null)}
            aria-label="Dismiss error"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {room === 'anonymous' && viewMode === 'feed' && !hideScopeSwitcher && (
        <div className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 pb-0.5" role="tablist" aria-label="Whisper categories">
          {(['All', ...CONFESSION_CATEGORIES] as const).map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  haptic('light');
                  setActiveCategory(cat);
                }}
                className={`gx-press inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-full px-4 text-[14px] font-semibold ${
                  active ? 'chip-selected' : 'bg-surface text-ink-2 ring-1 ring-line'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      {/* Pulse has no v1 search/density circles or Feed/My posts/Newest bars.
          Only surface a quiet utility row when outside the main feed, for
          moderators, or on the standalone Campus Gist route. */}
      {hideScopeSwitcher ? (
        viewMode !== 'feed' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('feed')}
              className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-fill px-3.5 text-[13px] font-semibold text-ink"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to feed
            </button>
            <span className="text-[13px] font-semibold text-ink-2">
              {viewMode === 'mine' ? 'Your posts' : viewMode === 'reported' ? 'Reported posts' : ''}
            </span>
          </div>
        )
      ) : (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {viewSegments.map((seg) => (
              <button
                key={seg.key}
                type="button"
                onClick={() => setViewMode(seg.key)}
                aria-pressed={viewMode === seg.key}
                className={`gx-press min-h-[44px] rounded-full px-4 text-[13px] font-semibold ${
                  viewMode === seg.key ? 'bg-ink text-bg' : 'gx-chip text-ink-soft'
                }`}
              >
                {seg.label}
              </button>
            ))}
            {viewMode === 'feed' && (
              <button
                type="button"
                onClick={() => setSortBy(sortBy === 'newest' ? 'top' : 'newest')}
                className="gx-chip gx-press ml-auto inline-flex min-h-[44px] items-center gap-1.5 px-3.5 text-[12px] font-semibold text-ink-soft"
              >
                <Flame className={`h-3.5 w-3.5 ${sortBy === 'top' ? 'text-warn' : ''}`} aria-hidden="true" />
                {sortBy === 'top' ? 'Top' : 'Newest'}
              </button>
            )}
            {featureEnabled('anonymous_comments') && isAdmin && hasFounderAccess && (
              <button
                type="button"
                onClick={() => setCommentReviewOpen((open) => !open)}
                aria-expanded={commentReviewOpen}
                aria-label={commentReviewOpen ? 'Close comment moderation' : 'Open comment moderation'}
                className="gx-chip gx-press inline-flex min-h-[44px] items-center px-3.5 text-[12px] font-semibold text-ink-soft"
              >
                {commentReviewOpen ? 'Close review' : 'Comments'}
              </button>
            )}
          </div>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search campus posts…"
            aria-label="Search campus posts"
            className="min-h-[44px] w-full rounded-full border border-line bg-surface px-4 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
          />
        </div>
      )}

      {(viewMode === 'mine' && loadingMine) || (viewMode === 'reported' && loadingReports) ? (
        <div className="rounded-[22px] bg-surface p-10 text-center text-sm text-ink-2 ring-[0.5px] ring-line">
          Loading…
        </div>
      ) : viewMode === 'feed' && feedLoading && visiblePosts.length === 0 ? (
        <SkeletonRows rows={2} variant="feed" />
      ) : viewMode === 'feed' && feedError && visiblePosts.length === 0 ? (
        <div role="alert" className="rounded-[24px] bg-surface p-6 text-center ring-[0.5px] ring-line">
          <h3 className="font-display text-[18px] font-bold text-ink">Could not load Pulse</h3>
          <p className="mx-auto mt-1.5 max-w-[34ch] break-words text-[14px] leading-relaxed text-ink-2">{feedError}</p>
          {onRetryFeed && (
            <button type="button" onClick={onRetryFeed} className="gx-press mt-3 min-h-[44px] rounded-full bg-brand-fill px-5 text-[15px] font-semibold text-on-brand">
              Try again
            </button>
          )}
        </div>
      ) : visiblePosts.length === 0 ? (
        (
          <div className="space-y-2 rounded-[24px] bg-surface p-8 text-center ring-[0.5px] ring-line">
            <Sparkles className="mx-auto h-8 w-8 text-brand" aria-hidden="true" />
            <h3 className="font-display text-[18px] font-bold text-ink">
              {viewMode === 'reported'
                ? 'No reported posts'
                : viewMode === 'mine'
                  ? 'You have not posted yet'
                  : searchQuery
                    ? 'Nothing matches that search'
                    : 'Campus is quiet'}
            </h3>
            <p className="mx-auto max-w-[34ch] text-[14px] leading-relaxed text-ink-2">
              {viewMode === 'reported'
                ? 'Reported posts will wait here for a moderator.'
                : viewMode === 'mine'
                  ? 'Posts and whispers you publish will appear here.'
                  : 'Be the first to share something with campus.'}
            </p>
            {viewMode === 'feed' && !searchQuery && <button type="button" onClick={openComposer} className="gx-press mt-3 min-h-[44px] rounded-full bg-brand-fill px-5 text-[15px] font-semibold text-on-brand">Write a post</button>}
          </div>
        )
      ) : null}
      {viewMode === 'feed' && feedSlot && visiblePosts.length === 0 && !feedLoading && !feedError && (
        <div className={fullBleedFeed ? '-mx-4' : 'space-y-3'}>
          {renderFeedSlot(-1)}
          {renderFeedSlot(0)}
          {renderFeedSlot(1)}
        </div>
      )}
      {/* My posts and Reported are lists too. The original gate returned null for
          both, which made the segments dead ends — the empty state could render,
          but the posts themselves never could, so "undo an archive" (row 97) and
          the moderation queue had nothing to act on. The Pulse inserts only belong
          to the discovery feed, hence the slot calls stay behind viewMode. */}
      {visiblePosts.length > 0 && (
        <div data-pulse-feed={fullBleedFeed ? 'rows' : undefined} className={`${stagger ? 'hm-m-stagger ' : ''}${fullBleedFeed ? '-mx-4' : 'space-y-3'}`}>
          {viewMode === 'feed' && renderFeedSlot(-1)}
          {visiblePosts.map((post, index) => (
            <React.Fragment key={post.id}>
              {renderPost(post)}
              {/* Design p.84's queued-actions line, under the first post exactly where the
                  frame puts it: a clock while it waits, then the tick the design's note asks
                  for, held six seconds after the send. It counts POSTS, as the frame words it
                  — queued likes are covered by the banner's own sentence, because inventing a
                  second line the design does not draw would be a different screen. */}
              {index === 0 && viewMode === 'feed' && (outbox.posts > 0 || (outboxSent && outboxSent.posts > 0)) && (
                <div
                  data-testid="outbox-line"
                  className="flex items-center gap-2 px-4 py-2 text-[13px] text-ink-2"
                >
                  {outbox.posts > 0 ? (
                    <>
                      <Clock className="h-[14px] w-[14px] shrink-0" aria-hidden="true" />
                      <span>{outbox.posts} {outbox.posts === 1 ? 'post' : 'posts'} waiting to send</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-[14px] w-[14px] shrink-0 text-brand" aria-hidden="true" />
                      <span>{outboxSent && outboxSent.posts === 1 ? 'Post sent' : `${outboxSent?.posts} posts sent`}</span>
                    </>
                  )}
                </div>
              )}
              {viewMode === 'feed' && renderFeedSlot(index)}
            </React.Fragment>
          ))}
          {viewMode === 'feed' && visiblePosts.length < 2 && renderFeedSlot(1)}
        </div>
      )}

      {viewMode === 'feed' && hasMore && onLoadMore && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            disabled={loadingMore}
            onClick={onLoadMore}
            className="gx-chip gx-press min-h-[44px] rounded-full px-5 text-[13px] font-semibold text-ink-2 disabled:opacity-60"
          >
            {loadingMore ? 'Loading more…' : 'Load older posts'}
          </button>
        </div>
      )}

      {viewMode === 'feed' && (
        <div className="pb-4 pt-3 text-center">
          {visiblePosts.length > 0 && !hasMore && !loadingMore && <p className="px-6 pb-1 text-[13px] text-ink-2">
            You're all caught up. Go to class. <GraduationCap className="inline h-4 w-4" aria-hidden="true" />
          </p>}
          {hideScopeSwitcher && (
            <div className="mt-1 flex flex-wrap items-center justify-center gap-1">
              <button
                type="button"
                onClick={() => setViewMode('mine')}
                className="gx-press inline-flex min-h-[44px] items-center rounded-full px-4 text-[13px] font-semibold text-ink-2 hover:text-ink"
              >
                See my posts
              </button>
              {canModerateGist && (
                <button
                  type="button"
                  onClick={() => setViewMode('reported')}
                  className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold text-ink-2 hover:text-ink"
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  Review reported
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Composer sheet for signed posts and anonymous whispers. */}
      <GlassSheet
        open={createOpen}
        onClose={() => !submitting && setCreateOpen(false)}
        title={composerCopy.title}
        size="tall"
        action={
          <button
            type="submit"
            form="campus-composer"
            disabled={submitting || (!text.trim() && !(pollOpen && postAs === 'named'))}
            className="gx-press inline-flex min-h-[44px] shrink-0 items-center rounded-full bg-brand-fill px-4 text-[14px] font-bold text-on-brand disabled:bg-fill disabled:text-ink-3"
          >
            {submitting ? (editing ? 'Saving…' : 'Posting…') : composerCopy.submit}
          </button>
        }
      >
        <form id="campus-composer" noValidate onSubmit={handleSubmit} className="space-y-3.5 pt-0.5">
          <fieldset disabled={submitting} className="min-w-0 space-y-3.5 border-0 p-0"><legend className="sr-only">Post content</legend>
          {postAs === 'anonymous' ? (
            <ListGroup plain>
              <div className="flex items-start gap-3 px-4 py-3">
                <IconTile icon={EyeOff} tone="dark" size="md" className="mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-bold text-ink">Your name is hidden from students</p>
                  <p className="mt-0.5 text-[13px] leading-snug text-ink-2">{composerCopy.subtitle}</p>
                </div>
              </div>
            </ListGroup>
          ) : (
            <div className="flex items-center gap-2.5 px-0.5">
              <UserAvatar
                name={currentUser.fullName}
                photoURL={currentUser.photoURL}
                avatarId={currentUser.avatarId}
                size="lg"
                fallbackClassName={avatarGradientClass(currentUser.uid || currentUser.fullName)}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[16px] font-bold text-ink">{firstName}</p>
                <p className="line-clamp-2 text-[13px] leading-snug text-ink-2">
                  {/* The database enforces who may read a narrowed post, but
                      'class' shares its department scope there, so say what is
                      actually true rather than promising campus-wide secrecy. */}
                  {audience === 'everyone'
                    ? `Posting to everyone at GSU · also in ${currentUser.department || 'your dept'}’s My dept`
                    : audience === 'dept'
                      ? `Posting to ${currentUser.department || 'your department'} only · other departments cannot read it`
                      : 'Posting to your class · shown first to your class, still readable in your department'}
                </p>
              </div>
              {/* A quote is published as the person who shared it — that is the whole of
                  P#094's "Ibrahim Musa reshared" line — so the way out of that identity is
                  taken away with it. Left in, "Whisper instead" would silently turn a quote
                  into a post that is no longer attributed to anybody, and the reshare path
                  ignores `postAs` entirely. P#093's own frame draws no such control. */}
              {room === 'all' && !editing && !quoteTarget && (
                <button
                  type="button"
                  aria-label="Switch to anonymous whisper"
                  onClick={() => {
                    setPostAs('anonymous');
                    setPollOpen(false);
                  }}
                  className="gx-chip gx-press inline-flex min-h-[44px] shrink-0 items-center gap-1 px-3 text-[12px] font-semibold text-ink-2"
                >
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  Whisper instead
                </button>
              )}
            </div>
          )}

          {/* Persist the selected audience as part of the signed post. */}
          {postAs === 'named' && (
            <div role="group" aria-label="Post audience" className="mt-3 flex flex-wrap gap-2">
              {(
                [
                  ['everyone', 'Everyone'],
                  ['dept', 'My dept'],
                  ['class', 'My class'],
                ] as const
              ).map(([value, label]) => {
                const on = audience === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      haptic('selection');
                      setAudience(value);
                    }}
                    className={`gx-press inline-flex min-h-[44px] items-center rounded-full px-3.5 text-[14px] font-semibold transition-colors ${
                      on ? 'bg-brand-fill text-on-brand shadow-sm' : 'bg-fill text-ink-2'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          {pollOpen && postAs === 'named' && (
            <div className="space-y-2.5">
              <ListGroup plain>
                <div className="space-y-2.5 px-3 py-3">
                  <input
                    type="text"
                    required
                    value={pollQuestion}
                    onChange={(e) => {
                      setPollQuestion(e.target.value);
                      setPollError(null);
                    }}
                    maxLength={POLL_MAX_QUESTION}
                    placeholder="Ask campus…"
                    aria-label="Poll question"
                    className="min-h-[44px] w-full rounded-[14px] bg-fill px-3.5 text-[15px] font-semibold text-ink placeholder:font-normal placeholder:text-ink-2 focus:outline-none focus:ring-2 focus:ring-brand/40"
                  />
                  {pollOptions.map((option, index) => (
                    <div key={index} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={option}
                        onChange={(e) => {
                          const next = [...pollOptions];
                          next[index] = e.target.value;
                          setPollOptions(next);
                          setPollError(null);
                        }}
                        maxLength={POLL_MAX_OPTION}
                        placeholder={
                          index === 0 ? 'Yes' : index === 1 ? 'No' : `Option ${index + 1} (optional)`
                        }
                        aria-label={`Poll option ${index + 1}`}
                        className="min-h-[44px] min-w-0 flex-1 rounded-[14px] bg-fill px-3.5 text-[15px] text-ink placeholder:text-ink-2 focus:outline-none focus:ring-2 focus:ring-brand/40"
                      />
                      {pollOptions.length > 2 && (
                        <button
                          type="button"
                          onClick={() => setPollOptions(pollOptions.filter((_, i) => i !== index))}
                          aria-label={`Remove option ${index + 1}`}
                          className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-fill hover:text-danger"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </ListGroup>
              {pollError && (
                <p role="alert" className="px-1 text-[13px] font-medium text-danger">
                  {pollError}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={pollOptions.length >= POLL_MAX_OPTIONS}
                  onClick={() => setPollOptions([...pollOptions, ''])}
                  className="inline-flex min-h-[44px] items-center text-[14px] font-semibold text-brand disabled:opacity-50"
                >
                  + Add option ({pollOptions.length}/{POLL_MAX_OPTIONS})
                </button>
                <span className="text-[13px] text-ink-2">3 days · one vote each</span>
              </div>
            </div>
          )}

          <div className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line">
            <textarea
              required={!pollOpen}
              minLength={pollOpen ? 0 : 4}
              maxLength={composerMaxLength}
              rows={pollOpen ? 2 : 5}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder={composerCopy.placeholder}
              aria-label={postAs === 'anonymous' ? 'Whisper text' : pollOpen ? 'Poll caption (optional)' : 'Post text'}
              className="w-full resize-none bg-transparent px-4 py-3.5 text-[16px] leading-relaxed text-ink placeholder:text-ink-3 focus:outline-none"
            />
          </div>
          <p
            className={`-mt-1.5 text-right text-[13px] tabular-nums ${
              composerMaxLength - text.length <= 0
                ? 'font-semibold text-danger'
                : composerMaxLength - text.length <= 20
                  ? 'font-semibold text-warn'
                  : 'text-ink-3'
            }`}
          >
            {text.length}/{composerMaxLength}
          </p>

          {/* Row 093 · the original embedded below the words. Design p.93 draws a card with
              a hairline edge, the author's face, their name and the post's own words. It is
              NOT removable: "the original's author can't be tagged out" is the frame's
              sentence, so unlike the picture below there is no way to take it back off it — a quote that could
              lose its source is just a post with extra steps. When the original is no longer
              in anything the reader can be given, the box says so in the frame's words
              instead of showing an empty shell. */}
          {quoteTarget && (() => {
            const original = findOriginal(quoteTarget.id);
            return (
              <QuoteOriginalCard
                original={original}
                role={original ? roleForPost(original) : null}
                clamp
              />
            );
          })()}

          {postAs === 'named' && imagePreview && (
            <div className="relative">
              <img
                src={imagePreview}
                alt="Selected"
                className="max-h-56 w-full rounded-[16px] object-cover ring-[0.5px] ring-line"
              />
              <button
                type="button"
                onClick={() => handlePickImage(null)}
                aria-label="Remove picture"
                className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full bg-black/60 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {postAs === 'named' && (
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handlePickImage(e.target.files?.[0] || null)}
            />
          )}
          {(postAs === 'named' || room === 'all') && (
            <div className="flex flex-wrap items-center gap-2">
              {/* Same reason for the picture and the poll: the submit path for a quote
                  writes words over a post and nothing else, so offering a photo here would
                  let a student attach one and then lose it. The original keeps its own
                  media — that is what "the original untouched" means in P#094. */}
              {postAs === 'named' && !editing && !quoteTarget && (
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  aria-label="Add a picture"
                  aria-pressed={Boolean(imagePreview)}
                  className={`gx-press inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[14px] font-semibold ${
                    imagePreview ? 'chip-selected' : 'bg-fill text-ink'
                  }`}
                >
                  <ImagePlus className="h-[18px] w-[18px]" aria-hidden="true" />
                  Photo
                </button>
              )}
              {postAs === 'named' && !editing && !quoteTarget && (
                <button
                  type="button"
                  onClick={() => {
                    haptic('light');
                    setPollOpen((open) => !open);
                  }}
                  aria-pressed={pollOpen}
                  aria-label={pollOpen ? 'Remove poll' : 'Add a live poll'}
                  className={`gx-press inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[14px] font-semibold ${
                    pollOpen ? 'chip-selected' : 'bg-fill text-ink'
                  }`}
                >
                  <BarChart3 className="h-[18px] w-[18px]" aria-hidden="true" />
                  Poll
                </button>
              )}
              {room === 'all' && postAs === 'anonymous' && !editing && (
                <button
                  type="button"
                  onClick={() => setPostAs('named')}
                  aria-label="Switch to named post"
                  className="gx-press inline-flex min-h-[44px] items-center gap-2 rounded-full bg-fill px-4 text-[14px] font-semibold text-ink"
                >
                  <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />
                  Named
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 pt-0.5" role="group" aria-label="Post category">
            {CONFESSION_CATEGORIES.filter((cat) => postAs === 'named' || cat !== 'Shoutout').map((cat) => (
              <Chip
                key={cat}
                active={category === cat}
                onClick={() => setCategory(cat)}
                className="gx-chip-wrap min-h-[48px] justify-center text-center leading-tight"
              >
                {cat}
              </Chip>
            ))}
          </div>

          {postAs === 'named' && (
            <p className="text-[12px] leading-relaxed text-ink-2">{composerCopy.subtitle}</p>
          )}

          {formError && (
            <p role="alert" className="rounded-[14px] bg-danger-bg px-3.5 py-2.5 text-[13px] font-semibold text-danger">
              {formError}
            </p>
          )}

          </fieldset>
        </form>
      </GlassSheet>

      {/* Zip anchored glass action menu: long-press (~430ms, 9px cancel) or
          right-click on a feed card. Lifted copy + emoji tray + actions; the
          ··· button keeps its sheet. */}
      <AnchoredActions
        open={Boolean(anchoredPost)}
        onClose={closeAnchoredMenu}
        anchor={anchoredAnchor}
        label="Post actions"
      >
        {anchoredPost && (
          <div className="glass-pop w-full max-w-full overflow-hidden rounded-[20px]">
            {/* Lifted post copy */}
            <div className="border-b border-line px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-3">
                {anchoredPost.category}
              </p>
              <p className="mt-1 line-clamp-4 whitespace-pre-wrap break-words text-[13.5px] leading-snug text-ink">
                {anchoredPost.text || anchoredPost.poll?.question || 'Open to read this post.'}
              </p>
              {menuError && (
                <p role="alert" className="mt-2 rounded-[10px] bg-danger-bg p-2 text-[12.5px] text-danger">
                  {menuError}
                </p>
              )}
            </div>
            {/* Emoji reaction tray. Reactions live on the account; the tray shows totals only. */}
            <div
              className="flex items-center gap-1 border-b border-line px-2.5 py-2"
              role="group"
              aria-label="React to this post"
            >
              {POST_REACTIONS.map((emoji) => {
                const active = postReactions[anchoredPost.id] === emoji;
                const count = reactionCounts[anchoredPost.id]?.[emoji] ?? 0;
                return (
                  // target-allow: compact zip reaction tray (36px circles at 40px pitch)
                  <button
                    key={emoji}
                    type="button"
                    aria-label={count > 0 ? `React with ${emoji}, ${formatCompactCount(count)} reactions` : `React with ${emoji}`}
                    aria-pressed={active}
                    onClick={() => {
                      haptic('light');
                      const postId = anchoredPost.id;
                      const tapped = emoji;
                      const prevMine = postReactions[postId] ?? null;
                      const nextEmoji = prevMine === tapped ? null : tapped;
                      // Optimistic on this screen, then confirm with the server.
                      setPostReactions((prev) => {
                        const next = { ...prev };
                        if (nextEmoji === null) delete next[postId];
                        else next[postId] = nextEmoji;
                        return next;
                      });
                      setReactionCounts((prev) => {
                        const perPost = { ...(prev[postId] ?? {}) };
                        if (prevMine && prevMine !== nextEmoji) {
                          perPost[prevMine] = Math.max(0, (perPost[prevMine] ?? 0) - 1);
                        }
                        if (nextEmoji) perPost[nextEmoji] = (perPost[nextEmoji] ?? 0) + 1;
                        return { ...prev, [postId]: perPost };
                      });
                      void (async () => {
                        try {
                          const confirmed = await serverSetPostReaction(currentUser.uid, postId, tapped);
                          if (live.current) setPostReactions(confirmed);
                        } catch {
                          if (!live.current) return;
                          setPostReactions((prev) => {
                            const next = { ...prev };
                            if (prevMine === null) delete next[postId];
                            else next[postId] = prevMine;
                            return next;
                          });
                          setReactionCounts((prev) => {
                            const perPost = { ...(prev[postId] ?? {}) };
                            if (prevMine && prevMine !== nextEmoji) {
                              perPost[prevMine] = (perPost[prevMine] ?? 0) + 1;
                            }
                            if (nextEmoji) {
                              perPost[nextEmoji] = Math.max(0, (perPost[nextEmoji] ?? 0) - 1);
                            }
                            return { ...prev, [postId]: perPost };
                          });
                          showToastNote('Could not save your reaction. Please try again.');
                        }
                      })();
                    }}
                    className={`flex h-9 shrink-0 items-center justify-center gap-1 rounded-full px-1.5 text-[17px] leading-none transition-transform active:scale-90 ${
                      active ? 'bg-tint-bg ring-1 ring-brand' : 'hover:bg-sunken'
                    }`}
                  >
                    <NotoEmoji emoji={emoji} className="h-6 w-6" />
                    {count > 0 && (
                      <span className="text-[11px] font-semibold leading-none text-ink-2">{formatCompactCount(count)}</span>
                    )}
                  </button>
                );
              })}
            </div>
            {/* Actions */}
            <div className="min-w-0">
              {anchoredPost.status === 'approved' && (
                <button
                  type="button"
                  onClick={() => {
                    openPostDetail(anchoredPost.id);
                    closeAnchoredMenu();
                  }}
                  className="flex min-h-[44px] w-full items-center justify-between gap-4 border-b border-line px-4 py-3 text-left text-[15px] leading-[1.2] text-ink hover:bg-sunken"
                >
                  <span className="min-w-0 flex-1 break-words">
                    {featureEnabled('anonymous_comments') || anchoredPost.postAs === 'named'
                      ? 'Open post & comments'
                      : 'Open full post'}
                  </span>
                  <Eye className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                </button>
              )}
              {anchoredPost.status === 'approved' && (
                <button
                  type="button"
                  onClick={() => {
                    handleShare(anchoredPost);
                    closeAnchoredMenu();
                  }}
                  className="flex min-h-[44px] w-full items-center justify-between gap-4 border-b border-line px-4 py-3 text-left text-[15px] leading-[1.2] text-ink hover:bg-sunken"
                >
                  <span className="min-w-0 flex-1 break-words">Share post</span>
                  <Share2 className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const url = `${WEB_APP_ORIGIN}/?post=${anchoredPost.id}`;
                  void (async () => {
                    try {
                      await navigator.clipboard.writeText(url);
                      if (live.current) showToastNote('Link copied');
                    } catch {
                      if (live.current) showToastNote('Could not copy link on this device.');
                    }
                  })();
                  closeAnchoredMenu();
                }}
                className="flex min-h-[44px] w-full items-center justify-between gap-4 border-b border-line px-4 py-3 text-left text-[15px] leading-[1.2] text-ink hover:bg-sunken"
              >
                <span className="min-w-0 flex-1 break-words">Copy link</span>
                <Link2 className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-pressed={readSavedPostIds(currentUser.uid).has(anchoredPost.id)}
                onClick={() => {
                  haptic('light');
                  const postId = anchoredPost.id;
                  closeAnchoredMenu();
                  void (async () => {
                    try {
                      const nowSaved = await serverToggleSavedPost(currentUser.uid, postId);
                      if (live.current) {
                        showToastNote(nowSaved ? 'Post saved to your account' : 'Removed from saved posts');
                      }
                    } catch (error) {
                      if (live.current) {
                        showToastNote(requestErrorText(error, 'Could not save this post. Please try again.'));
                      }
                    }
                  })();
                }}
                className="flex min-h-[44px] w-full items-center justify-between gap-4 border-b border-line px-4 py-3 text-left text-[15px] leading-[1.2] text-ink hover:bg-sunken"
              >
                <span className="min-w-0 flex-1 break-words">
                  {readSavedPostIds(currentUser.uid).has(anchoredPost.id)
                    ? 'Remove bookmark'
                    : 'Save post'}
                </span>
                <DsBookmark size={20} className="shrink-0" />
              </button>
              {/* Not interested sits above Report as the softer, reversible choice. */}
              <button
                type="button"
                onClick={() => {
                  const hidden = anchoredPost;
                  closeAnchoredMenu();
                  setNotInterestedIds((prev) => new Set(prev).add(hidden.id));
                  haptic('light');
                  setBannerNote('Post hidden for this session.');
                  setUndoNotInterestedId(hidden.id);
                  window.setTimeout(() => {
                    setBannerNote((cur) => (cur === 'Post hidden for this session.' ? null : cur));
                    setUndoNotInterestedId((cur) => (cur === hidden.id ? null : cur));
                  }, 5000);
                }}
                className="flex min-h-[44px] w-full items-center justify-between gap-4 border-b border-line px-4 py-3 text-left text-[15px] leading-[1.2] text-ink hover:bg-sunken"
              >
                <span className="min-w-0 flex-1 break-words">Not interested</span>
                <DsEyeOff size={20} className="shrink-0" />
              </button>
              {!myPostIds.has(anchoredPost.id) && (
                <button
                  type="button"
                  disabled={Boolean(reportedIds[anchoredPost.id])}
                  onClick={() => {
                    setReportError(null);
                    setReportReason(REPORT_REASONS[0]);
                    setReportConfirm(false);
                    setReportTarget(anchoredPost);
                    closeAnchoredMenu();
                  }}
                  className="flex min-h-[44px] w-full items-center justify-between gap-4 border-b border-line px-4 py-3 text-left text-[15px] leading-[1.2] text-ink hover:bg-sunken disabled:opacity-50"
                >
                  <span className="min-w-0 flex-1 break-words">
                    {reportedIds[anchoredPost.id] ? 'Reported' : 'Report post'}
                  </span>
                  <DsFlag size={20} className="shrink-0" />
                </button>
              )}
              {(isAdmin || myPostIds.has(anchoredPost.id)) &&
                (anchoredDeleteConfirm ? (
                  renderDeleteConfirm(anchoredPost.id, () => setAnchoredDeleteConfirm(false))
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      haptic('warning');
                      setAnchoredDeleteConfirm(true);
                    }}
                    className="flex min-h-[44px] w-full items-center justify-between gap-4 px-4 py-3 text-left text-[15px] leading-[1.2] text-danger hover:bg-coral-soft"
                  >
                    <span className="min-w-0 flex-1 break-words">Delete post</span>
                    <Trash2 className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                  </button>
                ))}
            </div>
          </div>
        )}
      </AnchoredActions>

      {/* Post options sheet */}
      <GlassSheet
        open={Boolean(menuPost)}
        onClose={() => {
          if (actionLocks.current.has('delete') || actionLocks.current.has('reveal')) return;
          setMenuPost(null);
          setConfirmDeleteId(null);
        }}
        title="Post options"
        subtitle={menuPost ? `${menuPost.category} · ${formatShortTime(menuPost.createdAt)}` : undefined}
      >
        {menuPost && (
          /* One owner write at a time: while a flag is going in, the whole sheet
             waits, so two taps cannot race the same row. */
          <fieldset disabled={Boolean(deletingId) || Boolean(revealingAuthorId) || Boolean(flagsBusyId)} className="min-w-0 space-y-1.5 border-0 p-0">
            <legend className="sr-only">Post actions</legend>
            {menuError && <p role="alert" className="rounded-[14px] bg-danger-bg p-3 text-[14px] text-danger">{menuError}</p>}
            {menuPost.status === 'approved' && (
              <button
                type="button"
                onClick={() => {
                  openPostDetail(menuPost.id);
                  setMenuPost(null);
                }}
                className="gx-row"
              >
                <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-subtle text-brand dark:bg-brand-subtle/60">
                  <Eye className="h-4 w-4" />
                </span>
                <span className="text-sm font-semibold text-ink">
                  {featureEnabled('anonymous_comments') || menuPost.postAs === 'named' ? 'Open post & comments' : 'Open full post'}
                </span>
              </button>
            )}
            {menuPost.status === 'approved' && (
              <button
                type="button"
                onClick={() => {
                  handleShare(menuPost);
                  setMenuPost(null);
                }}
                className="gx-row"
              >
                <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-subtle text-brand dark:bg-brand-subtle/60">
                  <Share2 className="h-4 w-4" />
                </span>
                <span className="text-sm font-semibold text-ink">Share post</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const url = `${WEB_APP_ORIGIN}/?post=${menuPost.id}`;
                void (async () => {
                  try { await navigator.clipboard.writeText(url); if (live.current) showToastNote('Link copied'); }
                  catch { if (live.current) showToastNote('Could not copy link on this device.'); }
                })();
                setMenuPost(null);
              }}
              className="gx-row"
            >
              <span className="grid h-9 w-9 place-items-center rounded-full bg-sunken text-ink-2">
                <Link2 className="h-4 w-4" />
              </span>
              <span className="text-sm font-semibold text-ink">Copy link</span>
            </button>
            {/* Row 97 — the design's own-post menu. Report, Mute and Not
                interested drop out (you do not report yourself, and hiding your
                own post from your own feed is not what that row is for) and the
                owner's four rows take their place, in the design's order. Each
                one writes to the row on the server and the labels come back from
                the re-read, so a tick is a saved state and not a memory. */}
            {myPostIds.has(menuPost.id) && (() => {
              const mine = ownerCopyOf(menuPost.id);
              const archived = Boolean(mine?.archivedAt);
              const pinned = Boolean(mine?.pinnedAt);
              const commentsOff = Boolean(mine?.commentsLocked);
              const busy = flagsBusyId === menuPost.id;
              return (
                <>
                  {canEditConfession(menuPost) && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setMenuPost(null);
                        openEditor(menuPost);
                      }}
                      className="gx-row disabled:opacity-50"
                    >
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-sunken text-ink-2">
                        <DsPen size={16} />
                      </span>
                      <span className="text-sm font-semibold text-ink">Edit post</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void handleOwnerFlag(
                        menuPost.id,
                        { archived: !archived },
                        archived
                          ? 'Post is back in the feed.'
                          : 'Archived. It is out of the feed and stays under My posts.'
                      )
                    }
                    className="gx-row disabled:opacity-50"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-sunken text-ink-2">
                      <DsArchive size={16} />
                    </span>
                    <span className="text-sm font-semibold text-ink">
                      {archived ? 'Unarchive post' : 'Archive post'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void handleOwnerFlag(
                        menuPost.id,
                        { commentsLocked: !commentsOff },
                        commentsOff ? 'Comments are open again.' : 'Comments are closed on this post.'
                      )
                    }
                    className="gx-row disabled:opacity-50"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-sunken text-ink-2">
                      {commentsOff ? <DsMessage size={16} /> : <DsLock size={16} />}
                    </span>
                    <span className="text-sm font-semibold text-ink">
                      {commentsOff ? 'Turn on comments' : 'Turn off comments'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void handleOwnerFlag(
                        menuPost.id,
                        { pinned: !pinned },
                        pinned ? 'Unpinned from your profile.' : 'Pinned to your profile.'
                      )
                    }
                    className="gx-row disabled:opacity-50"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-sunken text-ink-2">
                      <DsPin size={16} filled={pinned} />
                    </span>
                    <span className="text-sm font-semibold text-ink">
                      {pinned ? 'Unpin from profile' : 'Pin to profile'}
                    </span>
                  </button>
                </>
              );
            })()}
            {/* Mute the person (design p.78): their posts leave the feed on this

                phone until the same row is tapped again. Above Not interested
                because it is about a person, not a post, and the row says which
                of the two it is doing. */}
            {!myPostIds.has(menuPost.id) && (() => {
              const muted = mutedAuthors.includes(muteKeyFor(menuPost.authorName || '', menuPost.authorDepartment));
              const name = menuPost.authorName || 'this person';
              return (
                <button
                  type="button"
                  onClick={() => {
                    if (muted) unmuteAuthor(menuPost.authorName, menuPost.authorDepartment);
                    else muteAuthor(menuPost.authorName, menuPost.authorDepartment);
                    haptic('light');
                    setMenuPost(null);
                    toast.show(muted ? `Unmuted ${name}.` : `Muted ${name}. Their posts are hidden on this phone.`, 'success');
                  }}
                  className="gx-row"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-sunken text-ink-2">
                    <BellOff className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-semibold text-ink">{muted ? `Unmute ${name}` : `Mute ${name}`}</span>
                </button>
              );
            })()}
            {/* Block the person (design p.78 → p.83). Offered only where the post
                actually carries an account to block, which after 20261347 means a
                named post: a Whisper has no readable author key by design, and the
                row above is the tool for that. Opening it replaces the menu with the
                design's alert rather than confirming in place the way Delete does,
                because p.83 draws a card over the feed and this decision ends the
                menu's business anyway. */}
            {!myPostIds.has(menuPost.id) && menuPost.authorId && (() => {
              const blocked = blockedIds.includes(menuPost.authorId as string);
              const name = menuPost.authorName || 'this person';
              return (
                <button
                  type="button"
                  onClick={() => {
                    haptic('warning');
                    if (blocked) { void applyBlock(menuPost, false); return; }
                    setMenuPost(null);
                    setBlockTarget(menuPost);
                  }}
                  className="gx-row"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-coral-soft text-danger">
                    <Ban className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-semibold text-ink">
                    {blocked ? `Unblock ${name}` : `Block ${name}`}
                  </span>
                </button>
              );
            })()}
            {/* Not interested: hides the post from discovery for this session.
                Placed above Report because it is the softer, reversible choice.
                Not offered on your own post — that row is a signal to the
                discovery feed, and this is the menu the design draws instead. */}
            {!myPostIds.has(menuPost.id) && (
            <button
              type="button"
              onClick={() => {
                const hidden = menuPost;
                setMenuPost(null);
                setNotInterestedIds((prev) => new Set(prev).add(hidden.id));
                haptic('light');
                setBannerNote('Post hidden for this session.');
                setUndoNotInterestedId(hidden.id);
                window.setTimeout(() => {
                  setBannerNote((cur) => (cur === 'Post hidden for this session.' ? null : cur));
                  setUndoNotInterestedId((cur) => (cur === hidden.id ? null : cur));
                }, 5000);
              }}
              className="gx-row"
            >
              <span className="grid h-9 w-9 place-items-center rounded-full bg-sunken text-ink-2">
                <EyeOff className="h-4 w-4" />
              </span>
              <span className="text-sm font-semibold text-ink">Not interested</span>
            </button>
            )}
            {!myPostIds.has(menuPost.id) && (
              <button
                type="button"
                disabled={Boolean(reportedIds[menuPost.id])}
                onClick={() => {
                  setReportError(null);
                  setReportReason(REPORT_REASONS[0]);
                  setReportConfirm(false);
                  setReportTarget(menuPost);
                  setMenuPost(null);
                }}
                className="gx-row disabled:opacity-50"
              >
                <span className="grid h-9 w-9 place-items-center rounded-full bg-warn-bg text-warn">
                  <Flag className="h-4 w-4" />
                </span>
                <span className="text-sm font-semibold text-ink">
                  {reportedIds[menuPost.id] ? 'Reported' : 'Report post'}
                </span>
              </button>
            )}
            {isAdmin && reportCountFor(menuPost.id) > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    void handleReview(menuPost.id, 'approve');
                    setMenuPost(null);
                  }}
                  className="gx-row"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-subtle text-brand dark:bg-brand-subtle/60">
                    <Check className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-semibold text-ink">Restore to Campus</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void handleReview(menuPost.id, 'remove');
                    setMenuPost(null);
                  }}
                  className="gx-row"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-danger-bg text-danger">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-semibold text-ink">Remove from Campus</span>
                </button>
              </>
            )}
            {(isAdmin || myPostIds.has(menuPost.id)) &&
              (confirmDeleteId === menuPost.id ? (
                renderDeleteConfirm(
                  menuPost.id,
                  () => !actionLocks.current.has('delete') && setConfirmDeleteId(null),
                  'rounded-[16px] border border-danger-line bg-danger-bg/60 p-3',
                )
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(menuPost.id)}
                  className="gx-row"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-danger-bg text-danger">
                    <Trash2 className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-semibold text-ink">Delete post</span>
                </button>
              ))}

            {canUnmaskAuthor && menuPost.postAs !== 'named' && !myPostIds.has(menuPost.id) && (
              <div className="space-y-2 rounded-[16px] border border-line bg-sunken p-3">
                <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-muted">
                  Serious safety lookup
                </p>
                <SheetPicker
                  label="Serious safety reason"
                  placeholder="Safety reason"
                  value={revealReasons[menuPost.id] || ''}
                  onChange={(next) =>
                    setRevealReasons((previous) => ({
                      ...previous,
                      [menuPost.id]: next as ConfessionSafetyReason | '',
                    }))
                  }
                  className="bg-surface text-[13px] ring-[0.5px] ring-line"
                  options={[
                    { value: 'credible_threat', label: 'Credible threat' },
                    { value: 'harassment_or_doxxing', label: 'Harassment or doxxing' },
                    { value: 'minor_safety', label: 'Minor safety' },
                    { value: 'other_serious_safety', label: 'Other serious safety issue' },
                  ]}
                />
                <button
                  type="button"
                  disabled={!revealReasons[menuPost.id] || revealingAuthorId === menuPost.id}
                  onClick={() => void handleRevealAuthor(menuPost.id)}
                  className="gx-chip inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 text-xs font-semibold text-ink-soft disabled:opacity-50"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {revealingAuthorId === menuPost.id ? 'Checking…' : 'Look up author'}
                </button>
                {Object.prototype.hasOwnProperty.call(revealedAuthors, menuPost.id) && (
                  <p className="break-all text-[12px] text-ink-soft">
                    {revealedAuthors[menuPost.id]
                      ? `${revealedAuthors[menuPost.id]?.fullName} · ${revealedAuthors[menuPost.id]?.idNumber} · ${revealedAuthors[menuPost.id]?.department}`
                      : 'Author record is unavailable.'}
                  </p>
                )}
              </div>
            )}
          </fieldset>
        )}
      </GlassSheet>

      {/* Post detail */}
      <GlassSheet
        open={Boolean(detailPost)}
        onClose={() => setDetailPostId(null)}
        title="Post"
        subtitle={detailPost ? `${detailPost.category} · ${formatShortTime(detailPost.createdAt)}` : undefined}
        size="tall"
      >
        {detailPost && renderPost(detailPost, { detail: true })}
      </GlassSheet>

      {/* Report sheet — Final §4.3 grouped private-report reasons */}
      <GlassSheet
        open={Boolean(reportTarget)}
        onClose={() => {
          if (reporting) return;
          setReportTarget(null);
          setReportConfirm(false);
        }}
        /* Design p.81 draws the help card with no sheet chrome at all: the
           grabber, then the card's own heading. The invented title/subtitle pair
           that used to sit here ('Get help now' / 'Talk to someone first. The
           report can wait.') is not in the frame, so the help step is chromeless
           and the sheet's title is the card's heading, kept as the accessible
           name. The reasons step keeps the normal header. */
        chromeless={reportHelp}
        title={reportHelp ? 'You’re not alone' : 'Report'}
        subtitle={reportHelp
          ? undefined
          : 'Reports are private. Admins review them and may contact you.'}
        footer={reportConfirm ? (
          <div className="flex gap-2">
            <button
              type="button"
              disabled={reporting}
              onClick={() => {
                if (actionLocks.current.has('report')) return;
                setReportTarget(null);
                setReportConfirm(false);
              }}
              className="gx-press min-h-[44px] flex-1 rounded-full bg-fill text-[15px] font-semibold text-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={reporting}
              onClick={() => void handleReport()}
              className="gx-press min-h-[44px] flex-1 rounded-full bg-[#D92D20] text-[15px] font-semibold text-white disabled:opacity-60"
            >
              {reporting ? 'Sending…' : 'Send report'}
            </button>
          </div>
        ) : undefined}
      >
        {reportError && <p role="alert" className="mb-3 rounded-[14px] bg-danger-bg p-3 text-[14px] text-danger">{reportError}</p>}
        {reportHelp ? (
          /* Design p.81, drawn as it sits in the frame: the heart mark, the words,
             then the three actions — a filled green button with the lifebuoy, a
             grey call row with the handset, and the report behind them as plain
             green text. The counselling number in CAMPUS_COUNSELLING_LINE is a
             PLACEHOLDER (08000000000) until the unit publishes its line; the row
             is built and captured against it because the design draws the row. */
          <div className="pt-1 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-danger-bg text-danger">
              <HandHeart className="h-7 w-7" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-[22px] font-bold tracking-[-0.02em] text-ink">You’re not alone</h3>
            <p className="mx-auto mt-1 max-w-xs text-[15px] leading-snug text-ink-2">
              If this post is about someone who may hurt themselves, or it’s about you, help is available right now.
            </p>
            <div className="mt-4 space-y-2 text-left">
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('I need help now')}`;
                }}
                className="gx-press flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-brand-fill text-[15px] font-semibold text-on-brand"
              >
                <LifeBuoy className="h-[18px] w-[18px]" aria-hidden="true" />
                Get help now
              </button>
              <a
                href={`tel:${CAMPUS_COUNSELLING_LINE.replace(/\s+/g, '')}`}
                className="gx-press flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-fill text-[15px] font-semibold text-ink"
              >
                <Phone className="h-[18px] w-[18px]" aria-hidden="true" />
                Call campus counselling
              </a>
              <button
                type="button"
                onClick={() => {
                  haptic('selection');
                  setReportHelp(false);
                  setReportConfirm(true);
                }}
                className="gx-press flex min-h-[44px] w-full items-center justify-center rounded-full text-[15px] font-semibold text-brand-fill"
              >
                Continue with the report
              </button>
            </div>
          </div>
        ) : !reportConfirm ? (
          <ListGroup plain label="Report reason">
            {REPORT_REASONS.map((reason) => (
              <button
                key={reason}
                type="button"
                disabled={reporting}
                onClick={() => {
                  haptic('selection');
                  setReportReason(reason);
                  /* Design p.81: a self-harm report does not go on to "Anything
                     else?" first. Help opens, and the report waits behind it. */
                  if (reason === SELF_HARM_REASON) setReportHelp(true);
                  else setReportConfirm(true);
                }}
                className="gx-list-row cursor-pointer text-left"
                style={{ '--row-sep-left': '16px' } as React.CSSProperties}
              >
                <span className="min-w-0 flex-1 text-[16px] font-medium text-ink">{reason}</span>
                <ChevronRight className="h-[18px] w-[18px] shrink-0 text-ink-3" aria-hidden="true" />
              </button>
            ))}
          </ListGroup>
        ) : (
          <div className="space-y-3">
            <div className="rounded-[18px] bg-fill p-3.5">
              <p className="text-[12px] font-semibold text-ink-2">Reason</p>
              <p className="mt-0.5 text-[16px] font-medium text-ink">{reportReason}</p>
            </div>
            <button
              type="button"
              disabled={reporting}
              onClick={() => {
                setReportConfirm(false);
                setReportError(null);
              }}
              className="min-h-[44px] text-[14px] font-semibold text-brand cursor-pointer disabled:opacity-60"
            >
              Choose another reason
            </button>
            <p className="px-1 text-[12px] leading-snug text-ink-2">
              The post stays visible for now. Three reports hide it until a moderator reviews it.
            </p>
          </div>
        )}
      </GlassSheet>

      {/* Design p.82 — 'Report submitted', drawn as the frame has it: no sheet chrome,
          a soft green shield, the loop closed in one sentence, then Mute and Block for
          the same person and a filled Done. Block is here because row 83 built it: the
          design's arrow goes from this sheet to p.83's card, and the card opens over the
          feed exactly as it does from the post menu. Two sentences of this copy are the
          design's promise rather than the app's behaviour, and they are left as drawn:
          reports go to the admin queue today (no student-moderator role exists in the
          app's roles), and nothing writes a notification when a report is resolved, so
          'You'll get an update in Notifications' will not happen. Both are stated in the
          row note instead of being quietly rewritten here. */}
      <GlassSheet
        open={Boolean(reportDone)}
        onClose={() => setReportDone(null)}
        /* p.82 draws no grabber and no title bar (`grabber={false}` in the frame), so
           this is `bare` rather than the `chromeless` p.81 needed — the heading below is
           the sheet's only title, and it stays as the dialog's accessible name. */
        bare
        title="Thanks for looking out"
      >
        {reportDone && (() => {
          const name = reportDone.authorName || 'this person';
          const muted = mutedAuthors.includes(muteKeyFor(reportDone.authorName || '', reportDone.authorDepartment));
          const followable = !myPostIds.has(reportDone.id) && reportDone.postAs === 'named';
          /* -mx-5/px-6: the sheet body already carries 20px of the design's 24, so this
             column cancels it and sets the frame's own inset — otherwise the 24px heading
             wraps to two lines here and sits on one line in p.82. */
          return (
            <div className="-mx-5 px-6 pb-1 pt-10 text-center">
              <div className="mx-auto grid h-[72px] w-[72px] place-items-center rounded-full bg-brand-soft text-brand">
                <ShieldCheck className="h-[38px] w-[38px]" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-[24px] font-bold tracking-[-0.02em] text-ink">Thanks for looking out</h3>
              <p className="mt-1.5 text-[15px] leading-snug text-ink-2">
                Student moderators will review this within 24 hours. You’ll get an update in Notifications.
              </p>
              <div className="mt-6 space-y-2.5">
                {followable && (
                  <button
                    type="button"
                    onClick={() => {
                      if (muted) unmuteAuthor(reportDone.authorName, reportDone.authorDepartment);
                      else muteAuthor(reportDone.authorName, reportDone.authorDepartment);
                      haptic('light');
                      toast.show(muted ? `Unmuted ${name}.` : `Muted ${name}. Their posts are hidden on this phone.`, 'success');
                    }}
                    className="gx-press flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-fill px-6 text-[17px] font-semibold text-ink"
                  >
                    <BellOff className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
                    {muted ? `Unmute ${name}` : `Mute ${name}`}
                  </button>
                )}
                {followable && reportDone.authorId && (
                  <button
                    type="button"
                    onClick={() => {
                      haptic('light');
                      const post = reportDone;
                      setReportDone(null);
                      setBlockTarget(post);
                    }}
                    className="gx-press flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-fill px-6 text-[17px] font-semibold text-danger"
                  >
                    <Ban className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
                    Block {name}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    haptic('light');
                    setReportDone(null);
                  }}
                  className="gx-press flex min-h-[52px] w-full items-center justify-center rounded-full bg-brand-fill px-6 text-[17px] font-semibold text-on-brand"
                >
                  Done
                </button>
              </div>
            </div>
          );
        })()}
      </GlassSheet>

      <ReshareSheet
        open={Boolean(reshareFor)}
        reshareCount={reshareFor ? reshares.get(reshareFor.id)?.count ?? 0 : 0}
        mineId={reshareFor ? reshares.get(reshareFor.id)?.mine ?? null : null}
        busy={reshareBusy}
        onClose={() => setReshareFor(null)}
        onReshare={() => void reshareThis()}
        onUndo={() => void undoReshareThis()}
        onQuote={() => reshareFor && quoteThis(reshareFor)}
        onSend={() => {
          const post = reshareFor;
          setReshareFor(null);
          if (post) handleShare(post);
        }}
      />

      <PostShareSheet
        post={shareTarget}
        currentUser={currentUser}
        chats={chats}
        onClose={() => setShareTarget(null)}
        onToast={showToastNote}
      />

      {blockTarget && (
        /* Design p.83: a card over the feed, one sentence of consequences, and two
           buttons divided by a hairline — Cancel in the brand tone, Block in red.
           The app's alert skin (auth-flow's gate-confirm pair, the one the sign-out
           confirm already uses) at the design's 290 px, with the bar laid out in a
           row instead of stacked. Nothing new is drawn and no stylesheet changes.
           Portaled to the body like every other full-screen overlay: inside a tab
           panel the feed's ancestor transform captures `position: fixed`, and the
           card lands at the bottom of the SCROLLED feed instead of the middle of the
           screen — which it did at 320 until this wrapper went in. */
        <OverlayPortal>
        <div
          className="gate-confirm-scrim"
          onClick={() => setBlockTarget(null)}
        >
          <div
            ref={blockAlertRef}
            tabIndex={-1}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="block-confirm-title"
            onClick={(event) => event.stopPropagation()}
            className="gate-confirm-alert"
            style={{ outline: 'none', width: 290 }}
          >
            <div className="at">
              <h2 id="block-confirm-title" className="t-head" style={{ margin: 0 }}>
                Block {blockTarget.authorName || 'this person'}?
              </h2>
              <p className="l2 t-sub" style={{ margin: '6px 0 0' }}>
                They won’t be able to message you or see your posts. They aren’t told.
              </p>
            </div>
            <div className="ab" style={{ flexDirection: 'row' }}>
              {/* target-allow: the app's alert bar (.gate-confirm-alert .ab button) is 48px tall */}
              <button
                type="button"
                style={{ borderRight: '0.5px solid var(--sep)' }}
                onClick={() => setBlockTarget(null)}
              >
                Cancel
              </button>
              {/* target-allow: the app's alert bar (.gate-confirm-alert .ab button) is 48px tall */}
              <button
                type="button"
                className="d"
                disabled={blockingBusy}
                onClick={() => void applyBlock(blockTarget, true)}
              >
                {blockingBusy ? 'Blocking…' : 'Block'}
              </button>
            </div>
          </div>
        </div>
        </OverlayPortal>
      )}

      <HeroZoomViewer
        target={zoomMedia}
        onClose={() => setZoomMedia(null)}
      />
    </div>
  );
};

/** Safe accessor used before the approved list memo is computed. */
function approvedPostsSafe(list: CampusConfession[]): CampusConfession[] {
  return list.filter((c) => c.status === 'approved');
}

export const ConfessionsView: React.FC<ConfessionsViewProps> = props => <ConfessionsViewBody key={props.currentUser.uid} {...props} />;
