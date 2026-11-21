import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {AnonymousComments, AnonymousCommentReview} from './AnonymousComments';
import {listCommentCounts} from '../services/anonymousComments';
import {
  Check,
  Eye,
  EyeOff,
  Flag,
  Flame,
  ImagePlus,
  Plus,
  Search,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import {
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
  formatShortTime,
} from '../types';

interface ConfessionsViewProps {
  currentUser: AppUser;
  confessions: CampusConfession[];
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  /** Founder shares admin rights without the admin role string. */
  isFounder?: boolean;
}

type ConfessionViewMode = 'feed' | 'reported' | 'mine';

const REPORT_REASONS = [
  'Harassment or bullying',
  'Hate speech',
  'Personal information (doxxing)',
  'Spam or scam',
  'Something else',
];

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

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
}) => {
  const isAdmin = currentUser.role === 'admin' || isFounder;
  const [viewMode, setViewMode] = useState<ConfessionViewMode>('feed');
  const [categoryFilter, setCategoryFilter] = useState<ConfessionCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'top'>('newest');

  const [createOpen, setCreateOpen] = useState(false);
  const [category, setCategory] = useState<ConfessionCategory>('Confession');
  const [text, setText] = useState('');
  const [postAs, setPostAs] = useState<'anonymous' | 'named'>('anonymous');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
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
  const [commentsOpenId, setCommentsOpenId] = useState<string | null>(null);
  const [commentReviewOpen, setCommentReviewOpen] = useState(false);
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});
  const [reports, setReports] = useState<CampusReportRow[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [reportTarget, setReportTarget] = useState<CampusConfession | null>(null);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reporting, setReporting] = useState(false);
  const [reportedIds, setReportedIds] = useState<Record<string, true>>({});
  const imageInputRef = useRef<HTMLInputElement | null>(null);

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
    if (viewMode === 'reported' && isAdmin) {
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
    const filtered = base.filter((c) => {
      if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
      if (!q) return true;
      return c.text.toLowerCase().includes(q) || c.category.toLowerCase().includes(q);
    });

    if (sortBy === 'top' && viewMode === 'feed') {
      const score = (c: CampusConfession) => (c.upvoteCount || 0) + 2 * (commentCounts[c.id] || 0);
      return [...filtered].sort(
        (a, b) =>
          score(b) - score(a) ||
          String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
      );
    }
    return filtered;
  }, [viewMode, mySubmissions, approvedList, categoryFilter, searchQuery, sortBy, commentCounts, reports]);

  const resetComposer = () => {
    setText('');
    setImageFile(null);
    setImagePreview(null);
    setFormError(null);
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
    if (submitting) return;
    setFormError(null);
    setSubmitting(true);
    try {
      let mediaUrl: string | null = null;
      if (imageFile) {
        const compressed = await compressImage(imageFile);
        mediaUrl = await uploadCampusMedia(compressed, 'image');
      }
      await createConfession(currentUser, category, text, postAs, mediaUrl);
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
    if (!isAdmin || revealingAuthorId || !reason) return;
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
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Could not delete post.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {isAdmin && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCommentReviewOpen((open) => !open)}
            aria-expanded={commentReviewOpen}
            className="min-h-[40px] rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-ink"
          >
            {commentReviewOpen ? 'Close comment moderation' : 'Comment moderation'}
          </button>
          <button
            type="button"
            onClick={() => setViewMode((mode) => (mode === 'reported' ? 'feed' : 'reported'))}
            className={`min-h-[40px] rounded-xl border px-4 text-xs font-semibold ${
              viewMode === 'reported'
                ? 'border-brand bg-brand text-on-brand'
                : 'border-line bg-surface text-ink'
            }`}
          >
            Reported posts{reports.length ? ` (${reports.length})` : ''}
          </button>
        </div>
      )}
      {commentReviewOpen && isAdmin && <AnonymousCommentReview />}

      <div className="bg-surface rounded-3xl border border-line/80 dark:border-line p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-ink">Campus feed</h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-sunken text-[11px] font-semibold text-ink-body dark:text-ink-soft">
                <EyeOff className="w-3 h-3" />
                <span>Your name or anonymous</span>
              </span>
            </div>
            <p className="text-xs text-ink-muted">
              Everyone posts and it appears straight away. Posts stay on your profile, and leave this feed after 7 days.
              Report anything that breaks the rules and a moderator will review it.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              resetComposer();
              setCreateOpen(true);
            }}
            className="min-h-[42px] px-4 rounded-2xl bg-brand hover:bg-brand-strong text-on-brand text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New post</span>
          </button>
        </div>

        {bannerNote && (
          <div className="rounded-2xl bg-brand-subtle dark:bg-brand-subtle/60 border border-success-line px-3.5 py-2.5 text-xs text-brand flex items-center justify-between gap-2">
            <span>{bannerNote}</span>
            <button type="button" onClick={() => setBannerNote(null)} aria-label="Dismiss message">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 p-1 bg-sunken rounded-2xl">
            <button
              type="button"
              onClick={() => setViewMode('feed')}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
                viewMode === 'feed' ? 'bg-white dark:bg-surface text-ink shadow-resting' : 'text-ink-body dark:text-ink-muted'
              }`}
            >
              Feed ({approvedList.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('mine')}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
                viewMode === 'mine' ? 'bg-white dark:bg-surface text-ink shadow-resting' : 'text-ink-body dark:text-ink-muted'
              }`}
            >
              My posts ({mySubmissions.length})
            </button>
          </div>
          {viewMode === 'feed' && (
            <div className="inline-flex items-center gap-1 p-1 bg-sunken rounded-xl">
              <button
                type="button"
                onClick={() => setSortBy('newest')}
                className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                  sortBy === 'newest' ? 'bg-white dark:bg-surface text-ink shadow-resting' : 'text-ink-body dark:text-ink-muted'
                }`}
              >
                Newest
              </button>
              <button
                type="button"
                onClick={() => setSortBy('top')}
                className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                  sortBy === 'top' ? 'bg-white dark:bg-surface text-brand shadow-resting' : 'text-ink-body dark:text-ink-muted'
                }`}
              >
                Top
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search campus posts..."
            aria-label="Search campus posts"
            className="w-full min-h-[42px] pl-10 pr-10 rounded-2xl border border-line bg-sunken/70 dark:bg-sunken/80 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:bg-white dark:focus:bg-sunken focus:border-brand"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[34px] min-h-[34px] rounded-xl flex items-center justify-center text-ink-muted hover:text-ink-soft cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {(['All', ...CONFESSION_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`min-h-[32px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-brand border-brand text-on-brand'
                  : 'bg-sunken dark:bg-sunken/70 border-line text-ink-body dark:text-ink-soft hover:border-brand/60'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {bannerError && (
        <div className="rounded-2xl bg-danger-bg dark:bg-danger-bg/60 border border-danger-line px-4 py-3 text-xs text-danger flex items-center justify-between gap-2">
          <span>{bannerError}</span>
          <button type="button" onClick={() => setBannerError(null)} aria-label="Dismiss error">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {(viewMode === 'mine' && loadingMine) || (viewMode === 'reported' && loadingReports) ? (
        <div className="bg-surface rounded-3xl border border-line/80 p-10 text-center text-sm text-ink-muted">
          Loading...
        </div>
      ) : visiblePosts.length === 0 ? (
        <div className="bg-surface rounded-3xl border border-line/80 p-10 text-center space-y-2">
          <Flame className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-ink">
            {viewMode === 'reported'
              ? 'No reported posts'
              : viewMode === 'mine'
                ? 'You have not posted yet'
                : 'Campus is quiet'}
          </h3>
          <p className="text-sm text-ink-muted">
            {viewMode === 'reported'
              ? 'Reported posts will wait here for a moderator.'
              : 'Be the first to share something with campus.'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {visiblePosts.map((post) => {
              const upvoteCount = post.upvoteCount || 0;
              const hasUpvoted = Boolean(post.upvotedByMe);
              const revealedAuthor = revealedAuthors[post.id];
              const authorChecked = Object.prototype.hasOwnProperty.call(revealedAuthors, post.id);
              const isMine = myPostIds.has(post.id);
              const reportCount = reports.filter((r) => r.postId === post.id).length;

              return (
                <article
                  key={post.id}
                  className="bg-surface rounded-3xl border border-line/80 dark:border-line p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-sunken text-ink-body dark:text-ink-soft flex items-center justify-center shrink-0">
                          {post.postAs === 'named' && post.authorName ? (
                            <span className="text-xs font-bold">{post.authorName.trim().charAt(0).toUpperCase()}</span>
                          ) : (
                            <EyeOff className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-ink truncate">
                            {post.postAs === 'named' && post.authorName ? post.authorName : 'Anonymous GSU Student'}
                          </p>
                          <p className="text-[11px] text-ink-muted">{formatShortTime(post.createdAt)}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="px-2.5 py-1 rounded-xl bg-brand-subtle dark:bg-brand-subtle/60 text-brand text-[11px] font-semibold">
                          {post.category}
                        </span>
                        {(viewMode !== 'feed' || post.status !== 'approved') && (
                          <span
                            className={`px-2 py-1 rounded-xl text-[11px] font-semibold capitalize ${
                              post.status === 'approved'
                                ? 'bg-brand-subtle text-brand dark:bg-brand-subtle/80'
                                : post.status === 'removed' || post.status === 'rejected'
                                  ? 'bg-danger-bg text-danger dark:bg-danger-bg/80'
                                  : 'bg-warn-line text-warn dark:bg-warn-bg/80'
                            }`}
                          >
                            {post.status === 'hidden' ? 'under review' : post.status}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap break-words">
                      {post.text}
                    </p>
                    {post.mediaUrl && (
                      <img
                        src={post.mediaUrl}
                        alt="Attached to campus post"
                        loading="lazy"
                        className="w-full rounded-2xl border border-line object-cover max-h-80"
                      />
                    )}
                  </div>

                  <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2">
                    {post.status === 'approved' ? (
                      <button
                        type="button"
                        disabled={upvotingId === post.id}
                        onClick={() => handleUpvote(post)}
                        className={`min-h-[36px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums ${
                          hasUpvoted
                            ? 'bg-brand border-brand text-on-brand'
                            : 'bg-sunken dark:bg-sunken/70 border-line text-ink-soft hover:border-brand'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>{upvoteCount}</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-ink-muted inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-warn" />
                        <span>
                          {post.status === 'hidden'
                            ? 'Hidden after reports until a moderator reviews it'
                            : 'Removed by a moderator'}
                        </span>
                      </span>
                    )}

                    <div className="flex items-center gap-1.5">
                      {post.status === 'approved' && (
                        <button
                          type="button"
                          aria-expanded={commentsOpenId === post.id}
                          onClick={() => setCommentsOpenId((current) => (current === post.id ? null : post.id))}
                          className="min-h-[36px] rounded-xl border border-line px-3 text-xs font-semibold"
                        >
                          {commentsOpenId === post.id
                            ? 'Hide comments'
                            : commentCounts[post.id]
                              ? `Comments (${commentCounts[post.id]})`
                              : 'Comments'}
                        </button>
                      )}

                      {post.status === 'approved' && !isMine && (
                        <button
                          type="button"
                          disabled={Boolean(reportedIds[post.id])}
                          onClick={() => {
                            setReportReason(REPORT_REASONS[0]);
                            setReportTarget(post);
                          }}
                          className="min-h-[36px] px-2.5 rounded-xl border border-line text-[11px] font-semibold text-ink-muted hover:text-danger inline-flex items-center gap-1 disabled:opacity-50"
                        >
                          <Flag className="w-3.5 h-3.5" />
                          {reportedIds[post.id] ? 'Reported' : 'Report'}
                        </button>
                      )}

                      {isAdmin && reportCount > 0 && (
                        <div className="inline-flex items-center gap-1">
                          <span className="text-[11px] font-semibold text-warn">{reportCount} report{reportCount > 1 ? 's' : ''}</span>
                          <button
                            type="button"
                            onClick={() => handleReview(post.id, 'approve')}
                            className="min-h-[34px] px-2.5 rounded-xl bg-brand text-on-brand text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" /> Restore
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReview(post.id, 'remove')}
                            className="min-h-[34px] px-2.5 rounded-xl border border-danger-line text-danger text-[11px] font-semibold"
                          >
                            Remove
                          </button>
                        </div>
                      )}

                      {isAdmin && (
                        <div className="flex flex-col gap-1">
                          <select
                            aria-label="Serious safety reason"
                            value={revealReasons[post.id] || ''}
                            onChange={(event) =>
                              setRevealReasons((previous) => ({
                                ...previous,
                                [post.id]: event.target.value as ConfessionSafetyReason | '',
                              }))
                            }
                            className="min-h-[32px] rounded-xl border border-line bg-surface px-2 text-xs text-ink"
                          >
                            <option value="">Safety reason</option>
                            <option value="credible_threat">Credible threat</option>
                            <option value="harassment_or_doxxing">Harassment or doxxing</option>
                            <option value="minor_safety">Minor safety</option>
                            <option value="other_serious_safety">Other serious safety issue</option>
                          </select>
                          <button
                            type="button"
                            disabled={!revealReasons[post.id] || revealingAuthorId === post.id}
                            onClick={() => handleRevealAuthor(post.id)}
                            className="min-h-[32px] px-2.5 rounded-xl border border-line text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {revealingAuthorId === post.id ? 'Checking...' : authorChecked ? 'Look up again' : 'Look up author'}
                          </button>
                        </div>
                      )}

                      {isAdmin &&
                        (confirmDeleteId === post.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={deletingId === post.id}
                              onClick={() => handleDelete(post.id)}
                              className="min-h-[36px] px-2.5 rounded-xl bg-danger text-danger-on text-xs font-semibold"
                            >
                              {deletingId === post.id ? '...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[36px] px-2 rounded-xl border border-line text-xs text-ink-muted"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(post.id)}
                            aria-label="Delete post"
                            className="min-w-[36px] min-h-[36px] rounded-xl border border-line text-ink-muted hover:text-danger flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ))}
                    </div>
                  </div>

                  {post.status === 'approved' && commentsOpenId === post.id && <AnonymousComments postId={post.id} />}

                  {isAdmin && authorChecked && (
                    <div className="rounded-xl bg-sunken dark:bg-sunken/70 border border-line/80 px-3 py-2 text-[11px] text-ink-soft">
                      {revealedAuthor ? (
                        <span>
                          <span className="font-semibold">Author (audit):</span>{' '}
                          {revealedAuthor.fullName} · <span className="font-mono">{revealedAuthor.idNumber}</span> · {revealedAuthor.department}
                        </span>
                      ) : (
                        <span>Author record is unavailable.</span>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {viewMode === 'feed' && hasMore && onLoadMore && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                disabled={loadingMore}
                onClick={onLoadMore}
                className="min-h-[40px] px-5 rounded-2xl border border-line bg-surface text-xs font-semibold text-ink-soft disabled:opacity-60"
              >
                {loadingMore ? 'Loading more...' : 'Load older posts'}
              </button>
            </div>
          )}
        </>
      )}

      {reportTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report post"
          onClick={() => !reporting && setReportTarget(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-canvas/80 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-surface border border-line rounded-t-3xl sm:rounded-3xl p-5 space-y-4"
          >
            <h3 className="text-base font-bold text-ink">Report this post</h3>
            <p className="text-xs text-ink-muted">
              It stays visible for now. Three reports hide it automatically until a moderator reviews it.
            </p>
            <div className="space-y-1.5">
              {REPORT_REASONS.map((reason) => (
                <label key={reason} className="flex items-center gap-2 text-sm text-ink">
                  <input
                    type="radio"
                    name="report-reason"
                    checked={reportReason === reason}
                    onChange={() => setReportReason(reason)}
                  />
                  {reason}
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="min-h-[42px] px-4 rounded-xl border border-line text-xs font-semibold text-ink-soft"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={reporting}
                onClick={handleReport}
                className="min-h-[42px] px-5 rounded-xl bg-danger text-danger-on text-xs font-semibold disabled:opacity-60"
              >
                {reporting ? 'Sending...' : 'Send report'}
              </button>
            </div>
          </div>
        </div>
      )}

      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="New campus post"
          onClick={() => !submitting && setCreateOpen(false)}
          className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-canvas/80 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-surface border border-line rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 space-y-4 shadow-overlay max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-ink">New post</h3>
                <p className="text-xs text-ink-muted">
                  Post with your name or anonymously. It appears right away and stays on your profile.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close"
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-ink-muted hover:bg-sunken"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <span className="block text-xs font-semibold text-ink-soft mb-1.5">Show this as</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPostAs('named')}
                  aria-pressed={postAs === 'named'}
                  className={`min-h-[44px] rounded-2xl border px-3 text-xs font-semibold ${
                    postAs === 'named' ? 'bg-brand border-brand text-on-brand' : 'bg-sunken border-line text-ink-soft'
                  }`}
                >
                  {currentUser.fullName.split(' ')[0]} ({currentUser.level ? `${currentUser.level}L` : 'you'})
                </button>
                <button
                  type="button"
                  onClick={() => setPostAs('anonymous')}
                  aria-pressed={postAs === 'anonymous'}
                  className={`min-h-[44px] rounded-2xl border px-3 text-xs font-semibold ${
                    postAs === 'anonymous' ? 'bg-brand border-brand text-on-brand' : 'bg-sunken border-line text-ink-soft'
                  }`}
                >
                  Anonymous
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-1.5">Category</label>
              <div className="flex flex-wrap gap-1.5">
                {CONFESSION_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold border ${
                      category === cat ? 'bg-brand border-brand text-on-brand' : 'bg-sunken border-line text-ink-soft'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-ink-soft">Your message</label>
                <span className="text-[11px] font-mono text-ink-muted tabular-nums">{text.length} / 800</span>
              </div>
              <textarea
                required
                minLength={4}
                maxLength={800}
                rows={4}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Share respectfully — no harassment, hate speech, or personal details..."
                className="w-full px-3.5 py-2.5 rounded-2xl border border-line bg-sunken text-sm text-ink focus:outline-none focus:border-brand resize-none"
              />
            </div>

            <div className="space-y-2">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handlePickImage(e.target.files?.[0] || null)}
              />
              {imagePreview ? (
                <div className="relative">
                  <img src={imagePreview} alt="Selected" className="w-full max-h-56 object-cover rounded-2xl border border-line" />
                  <button
                    type="button"
                    onClick={() => handlePickImage(null)}
                    aria-label="Remove picture"
                    className="absolute top-2 right-2 w-8 h-8 rounded-full bg-slate-900/70 text-white flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="min-h-[44px] w-full rounded-2xl border border-dashed border-line text-xs font-semibold text-ink-soft inline-flex items-center justify-center gap-2"
                >
                  <ImagePlus className="w-4 h-4" />
                  Add a picture
                </button>
              )}
            </div>

            {formError && (
              <div className="rounded-xl bg-danger-bg border border-danger-line px-3 py-2 text-xs text-danger">
                {formError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setCreateOpen(false)}
                className="min-h-[42px] px-4 rounded-xl border border-line text-xs font-semibold text-ink-soft"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[42px] px-5 rounded-xl bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-xs font-semibold"
              >
                {submitting ? 'Posting...' : 'Post'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
