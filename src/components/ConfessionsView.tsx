import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {AnonymousComments, AnonymousCommentReview} from './AnonymousComments';
import { DataSaverImg } from './DataSaverImg';
import {listCommentCounts} from '../services/anonymousComments';
import {
  BarChart3,
  Check,
  Eye,
  EyeOff,
  Flag,
  Flame,
  ImagePlus,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import {
  campusMediaUrlForDisplay,
  createConfession,
  deleteConfession,
  fetchCampusReports,
  fetchConfessionAuthor,
  fetchMyConfessions,
  reportCampusPost,
  reviewCampusPost,
  uploadCampusMedia,
  type CampusReportRow,
  type ConfessionSafetyReason,
} from '../services/supabaseService';
import {
  AppUser,
  CampusConfession,
  CONFESSION_CATEGORIES,
  ConfessionCategory,
  formatCompactLevelLabel,
  formatShortTime,
  isAdminUser,
} from '../types';
import { GlassSegmented, GlassSheet } from './ui/Glass';
import { UserAvatar } from './UserAvatar';
import { haptic } from '../lib/haptics';
import { usePermissions } from '../config/permissions';
import {
  fetchUnmaskLog,
  SAFETY_REASON_LABELS,
  type UnmaskLogRow,
} from '../services/grants';

interface ConfessionsViewProps {
  currentUser: AppUser;
  confessions: CampusConfession[];
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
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
   * shows the Whispers room, 'all' preserves the legacy combined feed.
   */
  room?: 'all' | 'named' | 'anonymous';
  /** Normalized lowercase names of department peers when My dept is active. */
  deptAuthorNames?: ReadonlySet<string> | null;
  /** Outer Pulse segmented already scopes the room; hide For you / Following. */
  hideScopeSwitcher?: boolean;
}

type ConfessionViewMode = 'feed' | 'reported' | 'mine';
type FeedScope = 'for-you' | 'following';
type Density = 'comfortable' | 'compact';

const REPORT_REASONS = [
  'Harassment or bullying',
  'Hate speech',
  'Personal information (doxxing)',
  'Spam or scam',
  'Something else',
];

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const DENSITY_KEY = 'gsu_feed_density';
const VOTE_KEY = 'gsu_feed_poll_votes';

/* Polls ride on the post text so they work with the existing schema: the body
   starts with a marker and a compact JSON payload, then an optional caption on
   the next line. Nothing else in the app ever reads the marker. */
const POLL_MARKER = '[[poll]]';

interface PollPayload {
  q: string;
  o: string[];
}

function encodePoll(poll: PollPayload, caption: string): string {
  return `${POLL_MARKER}${JSON.stringify(poll)}${caption.trim() ? `\n${caption.trim()}` : ''}`;
}

function parsePoll(text: string): { poll: PollPayload; caption: string } | null {
  if (!text.startsWith(POLL_MARKER)) return null;
  const rest = text.slice(POLL_MARKER.length);
  const newline = rest.indexOf('\n');
  const json = newline === -1 ? rest : rest.slice(0, newline);
  try {
    const parsed = JSON.parse(json) as PollPayload;
    if (!parsed || typeof parsed.q !== 'string' || !Array.isArray(parsed.o)) return null;
    return {
      poll: { q: parsed.q, o: parsed.o.filter((option) => typeof option === 'string') },
      caption: newline === -1 ? '' : rest.slice(newline + 1),
    };
  } catch {
    return null;
  }
}

function readVotes(): Record<string, number> {
  try {
    const raw = localStorage.getItem(VOTE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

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

export const ConfessionsView: React.FC<ConfessionsViewProps> = ({
  currentUser,
  confessions,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  isFounder = false,
  composeIntent = null,
  room = 'all',
  deptAuthorNames = null,
  hideScopeSwitcher = false,
}) => {
  const hasFounderAccess =
    isFounder || currentUser.dbRole === 'founder' || currentUser.role === 'founder';
  // Unmasking an anonymous author is a trust-and-safety act, not a job title: the
  // founder, or anyone granted gist.moderate. Every lookup is logged server-side.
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
  const [feedScope, setFeedScope] = useState<FeedScope>('for-you');
  const [density, setDensity] = useState<Density>(() => {
    try {
      return localStorage.getItem(DENSITY_KEY) === 'compact' ? 'compact' : 'comfortable';
    } catch {
      return 'comfortable';
    }
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'top'>('newest');
  const [activeCategory, setActiveCategory] = useState<'All' | ConfessionCategory>('All');

  const [createOpen, setCreateOpen] = useState(false);
  const [category, setCategory] = useState<ConfessionCategory>('Confession');
  const [text, setText] = useState('');
  const [postAs, setPostAs] = useState<'anonymous' | 'named'>('anonymous');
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

  const [mySubmissions, setMySubmissions] = useState<CampusConfession[]>([]);
  const [loadingMine, setLoadingMine] = useState(false);
  const [revealedAuthors, setRevealedAuthors] = useState<Record<string, AppUser | null>>({});
  const [revealingAuthorId, setRevealingAuthorId] = useState<string | null>(null);
  const [revealReasons, setRevealReasons] = useState<Record<string, ConfessionSafetyReason | ''>>({});
  const [unmaskLog, setUnmaskLog] = useState<UnmaskLogRow[]>([]);
  const [commentsOpenId, setCommentsOpenId] = useState<string | null>(null);
  const [commentReviewOpen, setCommentReviewOpen] = useState(false);
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});
  const [reports, setReports] = useState<CampusReportRow[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [reportTarget, setReportTarget] = useState<CampusConfession | null>(null);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reporting, setReporting] = useState(false);
  const [reportedIds, setReportedIds] = useState<Record<string, true>>({});
  const [menuPost, setMenuPost] = useState<CampusConfession | null>(null);
  const [detailPostId, setDetailPostId] = useState<string | null>(null);
  const [votes, setVotes] = useState<Record<string, number>>(() => readVotes());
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
        setBannerError(err instanceof Error ? err.message : 'Unable to load your posts.');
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
          setBannerError(err instanceof Error ? err.message : 'Unable to load reported posts.')
        )
        .finally(() => setLoadingReports(false));
    }
  }, [viewMode, isAdmin, loadMySubmissions]);

  const approvedList = useMemo(
    () => confessions.filter((c) => c.status === 'approved'),
    [confessions]
  );

  useEffect(() => {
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

  const myPostIds = useMemo(
    () => new Set([...mySubmissions.map((p) => p.id)]),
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
      if (!q) return true;
      return c.text.toLowerCase().includes(q) || c.category.toLowerCase().includes(q);
    });

    // "Following" is the signed, community-voice side of campus: named posts.
    // Anonymous posts stay in For you, where they belong.
    if (feedScope === 'following' && viewMode === 'feed') {
      filtered = filtered.filter((c) => c.postAs === 'named');
    }

    // Pulse rooms (§07): signed feed vs the anonymous Whispers room.
    if (viewMode === 'feed' && room === 'named') {
      filtered = filtered.filter((c) => c.postAs === 'named');
      if (deptAuthorNames) {
        filtered = filtered.filter(
          (c) =>
            myPostIds.has(c.id) ||
            (c.authorName
              ? deptAuthorNames.has(c.authorName.trim().toLowerCase().replace(/\s+/g, ' '))
              : false),
        );
      }
    } else if (viewMode === 'feed' && room === 'anonymous') {
      filtered = filtered.filter((c) => c.postAs !== 'named');
      if (activeCategory !== 'All') {
        filtered = filtered.filter((c) => c.category === activeCategory);
      }
    }

    if (sortBy === 'top' && viewMode === 'feed') {
      const score = (c: CampusConfession) => (c.upvoteCount || 0) + 2 * (commentCounts[c.id] || 0);
      return [...filtered].sort(
        (a, b) =>
          score(b) - score(a) ||
          String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
      );
    }
    return filtered;
  }, [viewMode, mySubmissions, approvedList, searchQuery, sortBy, commentCounts, reports, feedScope, room, deptAuthorNames, myPostIds, activeCategory]);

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

  const resetComposer = () => {
    setText('');
    setImageFile(null);
    setImagePreview(null);
    setPollOpen(false);
    setPollQuestion('');
    setPollOptions(['', '']);
    setPollError(null);
    setFormError(null);
  };

  const setDensityPersisted = (next: Density) => {
    setDensity(next);
    document.documentElement.setAttribute('data-density', next);
    try {
      localStorage.setItem(DENSITY_KEY, next);
    } catch {
      // Density is cosmetic; in-memory state is enough when storage is blocked.
    }
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-density', density);
    return () => {
      document.documentElement.removeAttribute('data-density');
    };
  }, [density]);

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
    if (submitting) return;
    setFormError(null);

    let bodyText = text.trim();
    if (pollOpen) {
      setPollError(null);
      const options = pollOptions.map((option) => option.trim()).filter(Boolean);
      if (!pollQuestion.trim() || options.length < 2) {
        setPollError('A poll needs a question and at least two options.');
        return;
      }
      bodyText = encodePoll({ q: pollQuestion.trim(), o: options }, bodyText);
    }
    if (bodyText.length < 4) {
      setFormError('Write a little more before posting.');
      return;
    }
    if (bodyText.length > 800) {
      setFormError('Posts can be at most 800 characters.');
      return;
    }

    setSubmitting(true);
    try {
      let mediaUrl: string | null = null;
      if (imageFile) {
        const compressed = await compressImage(imageFile);
        mediaUrl = await uploadCampusMedia(compressed, 'image', currentUser.uid);
      }
      await createConfession(currentUser, category, bodyText, postAs, mediaUrl);
      setCreateOpen(false);
      resetComposer();
      setBannerNote('Posted. It is on Campus now and stays on your profile.');
      window.setTimeout(() => setBannerNote(null), 5000);
      loadMySubmissions();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not publish post.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReport = async () => {
    if (!reportTarget || reporting) return;
    setReporting(true);
    setBannerError(null);
    try {
      await reportCampusPost(reportTarget.id, reportReason);
      setReportedIds((prev) => ({ ...prev, [reportTarget.id]: true }));
      setReportTarget(null);
      setBannerNote('Report sent. A moderator will look at it.');
      window.setTimeout(() => setBannerNote(null), 5000);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Could not send report.');
    } finally {
      setReporting(false);
    }
  };

  const handleRevealAuthor = async (postId: string) => {
    const reason = revealReasons[postId];
    if (!canUnmaskAuthor || revealingAuthorId || !reason) return;
    setBannerError(null);
    setRevealingAuthorId(postId);
    try {
      const author = await fetchConfessionAuthor(postId, reason);
      setRevealedAuthors((prev) => ({ ...prev, [postId]: author }));
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Could not look up author.');
    } finally {
      setRevealingAuthorId(null);
    }
  };

  const handleUpvote = async (post: CampusConfession) => {
    if (upvotingId || post.status !== 'approved') return;
    setBannerError(null);
    setUpvotingId(post.id);
    try {
      const { toggleConfessionUpvote } = await import('../services/supabaseService');
      const { upvoted, upvoteCount } = await toggleConfessionUpvote(post.id);
      setMySubmissions((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, upvotedByMe: upvoted, upvoteCount } : p))
      );
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Could not update like.');
    } finally {
      setUpvotingId(null);
    }
  };

  const handleReview = async (postId: string, decision: 'approve' | 'remove') => {
    setBannerError(null);
    try {
      await reviewCampusPost(postId, decision);
      setReports((prev) => prev.filter((r) => r.postId !== postId));
      setBannerNote(decision === 'approve' ? 'Post restored to Campus.' : 'Post removed from Campus.');
      window.setTimeout(() => setBannerNote(null), 4000);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Could not review post.');
    }
  };

  const handleDelete = async (postId: string) => {
    setBannerError(null);
    setDeletingId(postId);
    try {
      await deleteConfession(postId);
      setMySubmissions((prev) => prev.filter((item) => item.id !== postId));
      setConfirmDeleteId(null);
      setMenuPost(null);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Could not delete post.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleShare = async (post: CampusConfession) => {
    const url = `${window.location.origin}/?post=${post.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'GSU Connect', text: 'A post from campus', url });
      } else {
        await navigator.clipboard.writeText(url);
        setBannerNote('Link copied.');
        window.setTimeout(() => setBannerNote(null), 3000);
      }
    } catch {
      // A cancelled share sheet is not an error worth a banner.
    }
  };

  const castVote = (postId: string, optionIndex: number) => {
    setVotes((prev) => {
      const next = { ...prev, [postId]: optionIndex };
      try {
        localStorage.setItem(VOTE_KEY, JSON.stringify(next));
      } catch {
        // A vote is a nicety; keep it in memory when storage is unavailable.
      }
      return next;
    });
  };

  const reportCountFor = (postId: string) => reports.filter((r) => r.postId === postId).length;

  const renderPost = (post: CampusConfession, options: { detail?: boolean } = {}) => {
    const upvoteCount = post.upvoteCount || 0;
    const hasUpvoted = Boolean(post.upvotedByMe);
    const revealedAuthor = revealedAuthors[post.id];
    const authorChecked = Object.prototype.hasOwnProperty.call(revealedAuthors, post.id);
    const isAnonymous = post.postAs !== 'named';
    const isMine = myPostIds.has(post.id);
    const poll = parsePoll(post.text);
    const myVote = votes[post.id];
    const comments = commentCounts[post.id] || 0;

    return (
      <article key={post.id} className="gx-card gx-flat gx-post overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-4 pt-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${
                isAnonymous ? 'bg-sunken text-ink-muted' : 'bg-brand text-on-brand'
              }`}
            >
              {post.postAs === 'named' && post.authorName ? (
                <span className="text-[13px] font-bold">
                  {post.authorName.trim().charAt(0).toUpperCase()}
                </span>
              ) : (
                <EyeOff className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 truncate text-[13.5px] font-bold text-ink">
                {post.postAs === 'named' && post.authorName
                  ? post.authorName
                  : 'Anonymous GSU Student'}
                <span className="rounded-full bg-brand-subtle px-1.5 py-[1px] text-[12px] font-semibold text-brand dark:bg-brand-subtle/60">
                  {post.category}
                </span>
              </p>
              <p className="text-[12px] text-ink-muted">
                {formatShortTime(post.createdAt)}
                {post.status !== 'approved' && (
                  <span className="ml-1.5 font-semibold capitalize text-warn">
                    · {post.status === 'hidden' ? 'under review' : post.status}
                  </span>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMenuPost(post)}
            aria-label={`Options for this post`}
            className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-muted hover:text-ink"
          >
            <MoreHorizontal className="h-5 w-5" />
          </button>
        </div>

        <div className={`px-4 pb-1 ${density === 'compact' ? 'pt-2' : 'pt-3'}`}>
          {poll ? (
            <div className="space-y-2.5">
              <p className="gx-post-body text-[14.5px] leading-relaxed text-ink">
                {poll.poll.q}
              </p>
              <div className="space-y-1.5">
                {poll.poll.o.map((option, index) => {
                  const selected = myVote === index;
                  return (
                    <button
                      key={`${post.id}-opt-${index}`}
                      type="button"
                      onClick={() => castVote(post.id, index)}
                      aria-pressed={selected}
                      className={`gx-press flex min-h-[44px] w-full items-center justify-between gap-2 rounded-full border px-4 text-left text-[13px] font-semibold ${
                        selected
                          ? 'border-brand bg-brand-subtle text-brand dark:bg-brand-subtle/50'
                          : 'border-line bg-sunken/60 text-ink-soft'
                      }`}
                    >
                      <span className="truncate">{option}</span>
                      {selected && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              <p className="text-[12px] text-ink-muted">
                Your vote is saved on this device. Polls are not counted server-side yet.
              </p>
              {poll.caption && (
                <p className="gx-post-body whitespace-pre-wrap break-words text-[14.5px] leading-relaxed text-ink">
                  {poll.caption}
                </p>
              )}
            </div>
          ) : (
            <p
              className={`gx-post-body whitespace-pre-wrap break-words text-ink ${
                density === 'compact'
                  ? 'text-[14px] leading-[1.45]'
                  : 'text-[14.5px] leading-relaxed'
              }`}
            >
              {post.text}
            </p>
          )}

          {postMedia[post.id] && (
            <DataSaverImg
              src={postMedia[post.id]}
              displayWidth={480}
              alt="Attached to campus post"
              className="mt-3 max-h-80 w-full rounded-[16px] border border-line object-cover"
            />
          )}

          {isAnonymous && (
            <p className="mt-2 text-[12px] text-ink-muted">
              Anonymous to students. The founder can identify you if you break safety rules.
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 px-3 pb-2 pt-2">
          {post.status === 'approved' ? (
            <button
              type="button"
              disabled={upvotingId === post.id}
              onClick={() => handleUpvote(post)}
              aria-pressed={hasUpvoted}
              className={`gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold tabular-nums ${
                hasUpvoted
                  ? room === 'anonymous'
                    ? 'bg-[#ff7a45] text-[#2a1000]'
                    : 'bg-brand text-on-brand'
                  : room === 'anonymous'
                    ? 'bg-white/10 text-white/85 hover:bg-white/15'
                    : 'text-ink-soft hover:bg-sunken'
              }`}
            >
              {room === 'anonymous' ? (
                <Flame className={`h-4 w-4 ${hasUpvoted ? 'fill-current' : ''}`} />
              ) : (
                <ThumbsUp className={`h-4 w-4 ${hasUpvoted ? 'fill-current' : ''}`} />
              )}
              {upvoteCount > 0 ? upvoteCount : room === 'anonymous' ? 'Heat' : 'Like'}
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 text-[12px] text-ink-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-warn" />
              {post.status === 'hidden'
                ? 'Hidden after reports until a moderator reviews it'
                : 'Removed by a moderator'}
            </span>
          )}

          {post.status === 'approved' && (
            <button
              type="button"
              onClick={() => setDetailPostId(post.id)}
              className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold text-ink-soft hover:bg-sunken"
            >
              <MessageCircle className="h-4 w-4" />
              {comments > 0 ? comments : 'Comment'}
            </button>
          )}

          {post.status === 'approved' && (
            <button
              type="button"
              onClick={() => void handleShare(post)}
              className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold text-ink-soft hover:bg-sunken"
            >
              <Share2 className="h-4 w-4" />
              Share
            </button>
          )}

          {reportCountFor(post.id) > 0 && (
            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-warn-bg px-2 py-0.5 text-[12px] font-semibold text-warn">
              <Flag className="h-3 w-3" />
              {reportCountFor(post.id)}
            </span>
          )}
        </div>

        {!options.detail && post.status === 'approved' && comments > 0 && (
          <button
            type="button"
            onClick={() => setDetailPostId(post.id)}
            className="w-full border-t border-line/60 px-4 py-2 text-left text-[12px] font-semibold text-brand"
          >
            View {comments} {comments === 1 ? 'comment' : 'comments'}
          </button>
        )}

        {options.detail && post.status === 'approved' && (
          <div className="px-4 pb-4">
            <AnonymousComments postId={post.id} />
          </div>
        )}

        {canUnmaskAuthor && isAnonymous && authorChecked && options.detail && (
          <div className="mx-4 mb-4 rounded-[14px] border border-line bg-sunken/70 px-3 py-2 text-[12px] text-ink-soft">
            {revealedAuthor ? (
              <span>
                <span className="font-semibold">Author (audit):</span>{' '}
                {revealedAuthor.fullName} ·{' '}
                <span className="font-mono">{revealedAuthor.idNumber}</span> ·{' '}
                {revealedAuthor.department}
              </span>
            ) : (
              <span>Author record is unavailable.</span>
            )}
          </div>
        )}

        {(viewMode === 'reported' || options.detail) && canReadUnmaskLog && (
          <div className="mx-4 mb-3 rounded-[12px] border border-line bg-sunken/50 px-3 py-2 text-[12px] leading-snug text-ink-soft">
            {lookupsFor(post.id).length > 0 ? (
              <span>
                <span className="font-semibold">Author already looked up:</span>{' '}
                {lookupsFor(post.id)
                  .map(
                    (row) =>
                      `${row.reviewer_name} · ${SAFETY_REASON_LABELS[row.reason] || row.reason} · ${new Date(
                        row.accessed_at
                      ).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`
                  )
                  .join(' — ')}
              </span>
            ) : (
              <span>No one has looked up this author yet.</span>
            )}
          </div>
        )}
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
    } else if (room !== 'all') {
      setPostAs(room === 'named' ? 'named' : 'anonymous');
      setCategory(room === 'named' ? 'Campus Gist' : 'Confession');
    }
    setCreateOpen(true);
  };

  const handledIntentIdRef = useRef(0);
  useEffect(() => {
    if (!composeIntent || composeIntent.id === handledIntentIdRef.current) return;
    if (!intentMatchesRoom(composeIntent)) return;
    handledIntentIdRef.current = composeIntent.id;
    openComposer();
    if (composeIntent.poll) setPollOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [composeIntent, intentMatchesRoom]);

  const viewSegments: { key: ConfessionViewMode; label: string }[] = [
    { key: 'feed', label: 'Feed' },
    { key: 'mine', label: 'My posts' },
    ...(canModerateGist ? [{ key: 'reported' as ConfessionViewMode, label: 'Reported' }] : []),
  ];

  return (
    <div className="space-y-3.5">
      {commentReviewOpen && canUnmaskAuthor && <AnonymousCommentReview />}

      {/* Composer trigger */}
      <button
        type="button"
        onClick={openComposer}
        className={`gx-press flex min-h-[64px] w-full items-center gap-3 rounded-[24px] p-3 text-left ${
          room === 'anonymous'
            ? 'bg-white/[0.07] text-[#f3f6f5] ring-1 ring-white/10'
            : 'border border-line/70 bg-surface shadow-card'
        }`}
      >
        {room === 'anonymous' ? (
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 text-[#ffcf4d]">
            <EyeOff className="h-5 w-5" aria-hidden="true" />
          </span>
        ) : (
          <UserAvatar
            name={currentUser.fullName}
            photoURL={currentUser.photoURL}
            avatarId={currentUser.avatarId}
            size="md"
            roundedClass="rounded-full"
            fallbackClassName="bg-brand text-on-brand"
          />
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">
            {room === 'anonymous' ? 'Whisper something…' : 'What’s happening on campus?'}
          </span>
          <span className={`block text-[13px] ${room === 'anonymous' ? 'text-white/65' : 'text-ink-3'}`}>
            {room === 'anonymous'
              ? 'Anonymous to students · gone after 7 days'
              : room === 'named'
                ? 'Share a text, photo or poll with your name'
                : 'Text, photo or poll · named or anonymous'}
          </span>
        </span>
        <span
          className={`inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-[14px] font-bold ${
            room === 'anonymous' ? 'bg-white text-[#13171a]' : 'bg-brand text-on-brand'
          }`}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {room === 'anonymous' ? 'Whisper' : 'Post'}
        </span>
      </button>

      {bannerNote && (
        <div className="rounded-[16px] border border-success-line bg-brand-subtle px-3.5 py-2.5 text-xs text-brand dark:bg-brand-subtle/50 flex items-center justify-between gap-2">
          <span>{bannerNote}</span>
          <button type="button" onClick={() => setBannerNote(null)} aria-label="Dismiss message">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {bannerError && (
        <div className="flex items-center justify-between gap-2 rounded-[16px] border border-danger-line bg-danger-bg px-4 py-3 text-xs text-danger dark:bg-danger-bg/50">
          <span>{bannerError}</span>
          <button type="button" onClick={() => setBannerError(null)} aria-label="Dismiss error">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Feed controls */}
      <div className="flex items-center gap-2">
        {!hideScopeSwitcher && (
          <GlassSegmented
            label="Feed scope"
            className="flex-1"
            items={[
              { key: 'for-you', label: 'For you' },
              { key: 'following', label: 'Following' },
            ]}
            value={feedScope}
            onChange={(next) => setFeedScope(next as FeedScope)}
          />
        )}
        {hideScopeSwitcher && <span className="flex-1" />}
        <button
          type="button"
          onClick={() => setSearchOpen((open) => !open)}
          aria-label="Search campus posts"
          aria-expanded={searchOpen}
          className={`gx-chip gx-press grid h-11 w-11 shrink-0 place-items-center ${
            searchOpen ? 'text-brand' : 'text-ink-muted'
          }`}
        >
          <Search className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setDensityPersisted(density === 'compact' ? 'comfortable' : 'compact')}
          aria-label={density === 'compact' ? 'Use comfortable density' : 'Use compact density'}
          title={density === 'compact' ? 'Comfortable' : 'Compact'}
          className={`gx-chip gx-press grid h-11 w-11 shrink-0 place-items-center ${
            density === 'compact' ? 'text-brand' : 'text-ink-muted'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
        </button>
      </div>

      {searchOpen && (
        <div className="gx-capsule relative flex items-center">
          <Search className="pointer-events-none absolute left-4 h-4 w-4 text-ink-muted" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search campus posts…"
            aria-label="Search campus posts"
            className="min-h-[44px] w-full rounded-full border-0 bg-transparent pl-11 pr-10 text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-0.5 grid h-11 w-11 place-items-center rounded-full text-ink-muted"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {room === 'anonymous' && viewMode === 'feed' && (
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-0.5" role="tablist" aria-label="Whisper categories">
          {(['All', ...CONFESSION_CATEGORIES] as const).map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  haptic('selection');
                  setActiveCategory(cat);
                }}
                className={`gx-press inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-full px-4 text-[14px] font-semibold ${
                  active ? 'bg-white text-[#13171a]' : 'bg-white/10 text-white/85 hover:bg-white/15'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <GlassSegmented
          label="Post view"
          items={viewSegments}
          value={viewMode}
          onChange={(next) => setViewMode(next)}
        />
        {viewMode === 'feed' && (
          <button
            type="button"
            onClick={() => setSortBy((current) => (current === 'newest' ? 'top' : 'newest'))}
            className="gx-chip gx-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 px-3.5 text-[12px] font-semibold text-ink-soft"
          >
            <Flame className={`h-3.5 w-3.5 ${sortBy === 'top' ? 'text-warn' : ''}`} />
            {sortBy === 'top' ? 'Top' : 'Newest'}
          </button>
        )}
        {isAdmin && hasFounderAccess && (
          <button
            type="button"
            onClick={() => setCommentReviewOpen((open) => !open)}
            aria-expanded={commentReviewOpen}
            className="gx-chip gx-press inline-flex min-h-[44px] shrink-0 items-center px-3.5 text-[12px] font-semibold text-ink-soft"
          >
            {commentReviewOpen ? 'Close review' : 'Comments'}
          </button>
        )}
      </div>

      {(viewMode === 'mine' && loadingMine) || (viewMode === 'reported' && loadingReports) ? (
        <div className="gx-card p-10 text-center text-sm text-ink-muted">Loading…</div>
      ) : visiblePosts.length === 0 ? (
        <div className="gx-card space-y-2 p-10 text-center">
          <Flame className="mx-auto h-9 w-9 text-ink-muted/50" />
          <h3 className="text-base font-bold text-ink">
            {viewMode === 'reported'
              ? 'No reported posts'
              : viewMode === 'mine'
                ? 'You have not posted yet'
                : searchQuery
                  ? 'Nothing matches that search'
                  : feedScope === 'following'
                    ? 'No signed posts yet'
                    : 'Campus is quiet'}
          </h3>
          <p className="text-sm text-ink-muted">
            {viewMode === 'reported'
              ? 'Reported posts will wait here for a moderator.'
              : feedScope === 'following' && !searchQuery
                ? 'Signed posts from your community will appear here.'
                : room === 'anonymous'
                  ? 'Say something anonymously to get the room talking.'
                  : 'Be the first to share something with campus.'}
          </p>
        </div>
      ) : (
        <>
          <div className="mx-auto w-full max-w-[680px] space-y-3">
            {visiblePosts.map((post) => renderPost(post))}
          </div>
          {viewMode === 'feed' && hasMore && onLoadMore && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                disabled={loadingMore}
                onClick={onLoadMore}
                className="gx-chip gx-press min-h-[44px] px-5 text-xs font-semibold text-ink-soft disabled:opacity-60"
              >
                {loadingMore ? 'Loading more…' : 'Load older posts'}
              </button>
            </div>
          )}
        </>
      )}

      {/* Composer sheet */}
      <GlassSheet
        open={createOpen}
        onClose={() => !submitting && setCreateOpen(false)}
        title="New post"
        subtitle="It appears on Campus and stays on your profile."
        size="tall"
        footer={
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handlePickImage(e.target.files?.[0] || null)}
              />
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                aria-label="Add a picture"
                className={`gx-chip gx-press grid h-10 w-10 place-items-center ${
                  imagePreview ? 'text-brand' : 'text-ink-soft'
                }`}
              >
                <ImagePlus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPollOpen((open) => !open)}
                aria-pressed={pollOpen}
                aria-label="Add a poll"
                className={`gx-chip gx-press grid h-10 w-10 place-items-center ${
                  pollOpen ? 'text-brand' : 'text-ink-soft'
                }`}
              >
                <BarChart3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPostAs(postAs === 'named' ? 'anonymous' : 'named')}
                aria-label={postAs === 'named' ? 'Post anonymously' : 'Post with your name'}
                className="gx-chip gx-press inline-flex h-10 items-center gap-1.5 px-3 text-[12px] font-semibold text-ink-soft"
              >
                {postAs === 'named' ? <Sparkles className="h-3.5 w-3.5 text-brand" /> : <EyeOff className="h-3.5 w-3.5" />}
                {postAs === 'named' ? 'Named' : 'Anonymous'}
              </button>
            </div>
            <button
              type="submit"
              form="campus-composer"
              disabled={submitting}
              className="min-h-[44px] rounded-full bg-brand px-6 text-sm font-bold text-on-brand disabled:opacity-60"
            >
              {submitting ? 'Posting…' : 'Post'}
            </button>
          </div>
        }
      >
        <form id="campus-composer" onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {CONFESSION_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                aria-pressed={category === cat}
                className={`gx-press min-h-[44px] rounded-full px-3 text-[12px] font-semibold ${
                  category === cat
                    ? 'bg-brand text-on-brand'
                    : 'gx-chip text-ink-soft'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <textarea
            required
            minLength={4}
            maxLength={800}
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              pollOpen ? 'Add a caption (optional)…' : 'Share respectfully — no harassment, hate speech, or personal details…'
            }
            className="w-full resize-none rounded-[18px] border border-line bg-sunken/70 px-4 py-3 text-[15px] leading-relaxed text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
          />
          <p className="text-right text-[12px] font-mono text-ink-muted tabular-nums">
            {text.length} / 800
          </p>

          {imagePreview && (
            <div className="relative">
              <img
                src={imagePreview}
                alt="Selected"
                className="max-h-56 w-full rounded-[16px] border border-line object-cover"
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

          {pollOpen && (
            <div className="space-y-2 rounded-[18px] border border-line bg-sunken/50 p-3">
              <input
                type="text"
                value={pollQuestion}
                onChange={(e) => {
                  setPollQuestion(e.target.value);
                  setPollError(null);
                }}
                maxLength={120}
                placeholder="Poll question"
                aria-label="Poll question"
                className="w-full min-h-[44px] rounded-full border border-line bg-surface px-4 text-sm text-ink focus:border-brand focus:outline-none"
              />
              {pollOptions.map((option, index) => (
                <input
                  key={index}
                  type="text"
                  value={option}
                  onChange={(e) => {
                    const next = [...pollOptions];
                    next[index] = e.target.value;
                    setPollOptions(next);
                    setPollError(null);
                  }}
                  maxLength={60}
                  placeholder={`Option ${index + 1}`}
                  aria-label={`Poll option ${index + 1}`}
                  className="w-full min-h-[44px] rounded-full border border-line bg-surface px-4 text-sm text-ink focus:border-brand focus:outline-none"
                />
              ))}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  disabled={pollOptions.length >= 4}
                  onClick={() => setPollOptions([...pollOptions, ''])}
                  className="text-[12px] font-semibold text-brand disabled:opacity-50"
                >
                  + Add option
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPollOpen(false);
                    setPollError(null);
                  }}
                  className="text-[12px] font-semibold text-ink-muted"
                >
                  Remove poll
                </button>
              </div>
              {pollError && <p className="text-[12px] font-medium text-danger">{pollError}</p>}
            </div>
          )}

          {postAs === 'anonymous' && (
            <p className="text-[12px] leading-relaxed text-ink-muted">
              Anonymous to students: everyone sees “Anonymous GSU Student”. The founder can
              identify you only in a recorded serious-safety lookup.
            </p>
          )}

          {formError && (
            <div className="rounded-[14px] border border-danger-line bg-danger-bg px-3 py-2 text-xs text-danger">
              {formError}
            </div>
          )}
        </form>
      </GlassSheet>

      {/* Post options sheet */}
      <GlassSheet
        open={Boolean(menuPost)}
        onClose={() => {
          setMenuPost(null);
          setConfirmDeleteId(null);
        }}
        title="Post options"
        subtitle={menuPost ? `${menuPost.category} · ${formatShortTime(menuPost.createdAt)}` : undefined}
      >
        {menuPost && (
          <div className="space-y-1.5">
            {menuPost.status === 'approved' && (
              <button
                type="button"
                onClick={() => {
                  setDetailPostId(menuPost.id);
                  setMenuPost(null);
                }}
                className="gx-row"
              >
                <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-subtle text-brand dark:bg-brand-subtle/60">
                  <MessageCircle className="h-4 w-4" />
                </span>
                <span className="text-sm font-semibold text-ink">Open post &amp; comments</span>
              </button>
            )}
            {!myPostIds.has(menuPost.id) && (
              <button
                type="button"
                disabled={Boolean(reportedIds[menuPost.id])}
                onClick={() => {
                  setReportReason(REPORT_REASONS[0]);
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
            {isAdmin &&
              (confirmDeleteId === menuPost.id ? (
                <div className="space-y-2 rounded-[16px] border border-danger-line bg-danger-bg/60 p-3">
                  <p className="text-[12.5px] font-medium text-danger">
                    Delete this post for everyone? This cannot be undone.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="gx-chip min-h-[44px] flex-1 text-xs font-semibold text-ink-soft"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === menuPost.id}
                      onClick={() => void handleDelete(menuPost.id)}
                      className="min-h-[44px] flex-1 rounded-full bg-danger text-xs font-semibold text-danger-on"
                    >
                      {deletingId === menuPost.id ? 'Deleting…' : 'Delete'}
                    </button>
                  </div>
                </div>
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

            {canUnmaskAuthor && menuPost.postAs !== 'named' && (
              <div className="space-y-2 rounded-[16px] border border-line bg-sunken/60 p-3">
                <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-muted">
                  Serious safety lookup
                </p>
                <select
                  aria-label="Serious safety reason"
                  value={revealReasons[menuPost.id] || ''}
                  onChange={(event) =>
                    setRevealReasons((previous) => ({
                      ...previous,
                      [menuPost.id]: event.target.value as ConfessionSafetyReason | '',
                    }))
                  }
                  className="min-h-[44px] w-full rounded-full border border-line bg-surface px-3 text-xs text-ink"
                >
                  <option value="">Safety reason</option>
                  <option value="credible_threat">Credible threat</option>
                  <option value="harassment_or_doxxing">Harassment or doxxing</option>
                  <option value="minor_safety">Minor safety</option>
                  <option value="other_serious_safety">Other serious safety issue</option>
                </select>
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
          </div>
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

      {/* Report sheet */}
      <GlassSheet
        open={Boolean(reportTarget)}
        onClose={() => !reporting && setReportTarget(null)}
        title="Report this post"
        subtitle="It stays visible for now. Three reports hide it until a moderator reviews it."
        footer={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setReportTarget(null)}
              className="gx-chip min-h-[44px] flex-1 text-sm font-semibold text-ink-soft"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={reporting}
              onClick={() => void handleReport()}
              className="min-h-[44px] flex-1 rounded-full bg-danger text-sm font-semibold text-danger-on disabled:opacity-60"
            >
              {reporting ? 'Sending…' : 'Send report'}
            </button>
          </div>
        }
      >
        <div className="space-y-1.5">
          {REPORT_REASONS.map((reason) => (
            <label
              key={reason}
              className={`gx-row cursor-pointer ${
                reportReason === reason ? 'bg-brand-subtle dark:bg-brand-subtle/40' : ''
              }`}
            >
              <input
                type="radio"
                name="report-reason"
                checked={reportReason === reason}
                onChange={() => setReportReason(reason)}
                className="accent-brand"
              />
              <span className="text-sm font-medium text-ink">{reason}</span>
            </label>
          ))}
        </div>
      </GlassSheet>
    </div>
  );
};

/** Safe accessor used before the approved list memo is computed. */
function approvedPostsSafe(list: CampusConfession[]): CampusConfession[] {
  return list.filter((c) => c.status === 'approved');
}
