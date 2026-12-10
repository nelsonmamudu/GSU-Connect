import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, Check, Heart, MessageCircle } from 'lucide-react';
import {
  formatCompactLevelLabel,
  formatShortTime,
  type AppUser,
  type CampusConfession,
  type ChatThread,
  type Timestamp,
} from '../types';
import {
  campusMediaUrlForDisplay,
  fetchConfessionById,
  toggleConfessionUpvote,
  voteOnPostPoll,
} from '../services/supabaseService';
import {
  listPostReplies,
  submitPostReply,
  togglePostReplyLike,
  type PostReply,
} from '../services/campusPhase4';
import {
  formatPollTimeLeft,
  samePollWording,
  shouldShowPollResults,
  type PostPoll,
} from '../lib/postPolls';
import { PostActionsBar } from './feed/PostActionsBar';
import { PostShareSheet } from './feed/PostShareSheet';
import { DataSaverImg } from './DataSaverImg';
import { RoleBadge } from './RoleBadge';
import { UserAvatar } from './UserAvatar';
import { avatarGradientClass } from '../lib/avatarGradient';
import { StateBlock } from './ui/StateBlock';
import { pluralise } from '../utils/pluralise';
import { SkeletonRows } from './ui/DataState';
import { haptic } from '../lib/haptics';

interface PostScreenProps {
  currentUser: AppUser;
  postId: string;
  initialPost?: CampusConfession | null;
  authorDirectory?: AppUser[];
  replyCount?: number;
  onReplyCountChange?: (postId: string, count: number) => void;
  chats?: ChatThread[];
}

function normalizeName(name?: string | null): string {
  return (name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function asTimestamp(iso: string): Timestamp {
  const ms = Date.parse(iso);
  return { toMillis: () => (Number.isFinite(ms) ? ms : Date.now()) } as unknown as Timestamp;
}

/** Final `42m` / `3h` / `2d` stamp for post + reply rows (falls back to calendar date). */
function relativeStamp(value: Timestamp | string | undefined): string {
  if (!value) return '';
  const ts =
    typeof value === 'string'
      ? Date.parse(value)
      : typeof value.toMillis === 'function'
        ? value.toMillis()
        : NaN;
  if (!Number.isFinite(ts)) return '';
  const diff = Math.max(0, Date.now() - ts);
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/**
 * Final §7.3 pushed Post screen: full untruncated post, `N replies` list with
 * per-reply heart counts, and a bottom glass `[avatar][Reply to Name…][↑]` bar.
 */
export const PostScreen: React.FC<PostScreenProps> = ({
  currentUser,
  postId,
  initialPost = null,
  authorDirectory = [],
  replyCount,
  onReplyCountChange,
  chats = [],
}) => {
  const [fetchedPost, setFetchedPost] = useState<CampusConfession | null>(initialPost);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadingPost, setLoadingPost] = useState(!initialPost);

  const [likeOverride, setLikeOverride] = useState<{ liked: boolean; count: number } | null>(null);
  const [likeBusy, setLikeBusy] = useState(false);
  const [pollPatch, setPollPatch] = useState<PostPoll | null>(null);
  const [votingIndex, setVotingIndex] = useState<number | null>(null);
  const [mediaSrc, setMediaSrc] = useState<string | null>(null);

  const [replies, setReplies] = useState<PostReply[]>([]);
  const [loadingReplies, setLoadingReplies] = useState(true);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setLikeOverride(null);
    setPollPatch(null);
    setDraft('');
    setNote(null);
    if (initialPost && initialPost.id === postId) {
      setFetchedPost(initialPost);
      setLoadingPost(false);
      setLoadError(null);
      return;
    }
    let alive = true;
    setLoadingPost(true);
    fetchConfessionById(postId)
      .then((row) => {
        if (!alive) return;
        setFetchedPost(row);
        setLoadError(row ? null : 'not-found');
      })
      .catch(() => {
        if (alive) setLoadError('Could not load this post. Check your connection and try again.');
      })
      .finally(() => {
        if (alive) setLoadingPost(false);
      });
    return () => {
      alive = false;
    };
  }, [postId, initialPost]);

  const post = initialPost?.id === postId ? initialPost : fetchedPost;
  const isNamed = post?.postAs === 'named';

  const loadReplies = useCallback(async () => {
    if (!isNamed) {
      setReplies([]);
      setLoadingReplies(false);
      return;
    }
    setLoadingReplies(true);
    setReplyError(null);
    try {
      const rows = await listPostReplies(postId);
      setReplies(rows);
      onReplyCountChange?.(postId, rows.length);
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : 'Could not load replies.');
    } finally {
      setLoadingReplies(false);
    }
  }, [isNamed, postId, onReplyCountChange]);

  useEffect(() => {
    if (!post) return;
    void loadReplies();
  }, [post, loadReplies]);

  useEffect(() => {
    if (replyCount !== undefined && loadingReplies && isNamed) {
      // Shell already knows a count; keep it visible while the list streams in.
    }
  }, [replyCount, loadingReplies, isNamed]);

  useEffect(() => {
    const raw = post?.mediaUrl;
    if (!raw || post?.mediaType !== 'image') {
      setMediaSrc(null);
      return;
    }
    let alive = true;
    Promise.resolve(campusMediaUrlForDisplay(raw))
      .then((url) => {
        if (alive) setMediaSrc(url);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [post?.mediaUrl, post?.mediaType]);

  const authorsByName = useMemo(() => {
    const map = new Map<string, AppUser>();
    for (const u of authorDirectory) if (u.fullName) map.set(normalizeName(u.fullName), u);
    map.set(normalizeName(currentUser.fullName), currentUser);
    return map;
  }, [authorDirectory, currentUser]);

  const authorProfile = post?.authorName
    ? authorsByName.get(normalizeName(post.authorName))
    : undefined;
  const firstName = (post?.authorName || 'the author').trim().split(/\s+/)[0] || 'the author';
  const liked = likeOverride?.liked ?? Boolean(post?.upvotedByMe);
  const likeCount = likeOverride?.count ?? post?.upvoteCount ?? 0;
  const totalReplies = loadingReplies && replies.length === 0 ? (replyCount ?? 0) : replies.length;
  const poll = pollPatch ?? post?.poll ?? null;

  const showNote = (message: string) => {
    setNote(message);
    window.setTimeout(() => setNote((cur) => (cur === message ? null : cur)), 2600);
  };

  const handleLike = async () => {
    if (!post || likeBusy || post.status !== 'approved') return;
    setLikeBusy(true);
    const nextLiked = !liked;
    setLikeOverride({ liked: nextLiked, count: Math.max(0, likeCount + (nextLiked ? 1 : -1)) });
    try {
      const { upvoted, upvoteCount } = await toggleConfessionUpvote(post.id);
      setLikeOverride({ liked: upvoted, count: upvoteCount });
    } catch {
      setLikeOverride(null);
      showNote('Could not update like. Try again.');
    } finally {
      setLikeBusy(false);
    }
  };

  const handleVote = async (index: number) => {
    if (!post || !poll || votingIndex !== null || shouldShowPollResults(poll)) return;
    haptic('selection');
    setVotingIndex(index);
    try {
      const confirmed = await voteOnPostPoll(post, index);
      setPollPatch(confirmed);
    } catch {
      showNote('Could not record your vote. Try again.');
    } finally {
      setVotingIndex(null);
    }
  };

  const [shareOpen, setShareOpen] = useState(false);
  const handleShare = () => {
    haptic('light');
    setShareOpen(true);
  };

  const handleSendReply = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const body = draft.trim();
    if (!body || sending || !isNamed) return;
    haptic('light');
    setSending(true);
    setReplyError(null);
    const tempId = `temp-${Date.now()}`;
    const optimistic: PostReply = {
      id: tempId,
      body,
      createdAt: new Date().toISOString(),
      authorId: currentUser.uid,
      authorName: currentUser.fullName,
      authorRole: currentUser.role,
      authorDepartment: currentUser.department || null,
      likeCount: 0,
      likedByMe: false,
      mine: true,
    };
    setReplies((prev) => {
      const next = [...prev, optimistic];
      onReplyCountChange?.(postId, next.filter((r) => !r.id.startsWith('temp-')).length + 1);
      return next;
    });
    setDraft('');
    try {
      const realId = await submitPostReply(postId, body);
      haptic('success');
      setReplies((prev) => prev.map((r) => (r.id === tempId ? { ...r, id: realId } : r)));
      window.setTimeout(() => endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }), 60);
    } catch (err) {
      setReplies((prev) => {
        const next = prev.filter((r) => r.id !== tempId);
        onReplyCountChange?.(postId, next.length);
        return next;
      });
      setDraft(body);
      setReplyError(err instanceof Error ? err.message : 'Could not send your reply.');
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const handleLikeReply = async (replyId: string) => {
    if (replyId.startsWith('temp-')) return;
    haptic('light');
    setReplies((prev) =>
      prev.map((r) =>
        r.id === replyId
          ? {
              ...r,
              likedByMe: !r.likedByMe,
              likeCount: Math.max(0, r.likeCount + (r.likedByMe ? -1 : 1)),
            }
          : r,
      ),
    );
    try {
      const { liked: nextLiked, likeCount: nextCount } = await togglePostReplyLike(replyId);
      setReplies((prev) =>
        prev.map((r) => (r.id === replyId ? { ...r, likedByMe: nextLiked, likeCount: nextCount } : r)),
      );
    } catch {
      setReplies((prev) =>
        prev.map((r) =>
          r.id === replyId
            ? {
                ...r,
                likedByMe: !r.likedByMe,
                likeCount: Math.max(0, r.likeCount + (r.likedByMe ? -1 : 1)),
              }
            : r,
        ),
      );
    }
  };

  if (loadingPost) {
    return <SkeletonRows label="Loading post…" rows={3} variant="feed" className="pt-2" />;
  }

  if (!post || loadError === 'not-found') {
    return (
      <div className="pt-6">
        <StateBlock
          icon={MessageCircle}
          title="Post removed"
          body="This post is no longer available or has expired from the feed."
        />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="pt-6">
        <StateBlock
          icon={MessageCircle}
          title="Couldn’t load this"
          body={loadError}
          actionLabel="Try again"
          onAction={() => {
            setLoadingPost(true);
            setLoadError(null);
            fetchConfessionById(postId)
              .then((row) => setFetchedPost(row))
              .catch(() => setLoadError('Could not load this post. Please try again.'))
              .finally(() => setLoadingPost(false));
          }}
        />
      </div>
    );
  }

  const deptLabel = post.authorDepartment || authorProfile?.department || post.category;
  const levelLabel = authorProfile
    ? formatCompactLevelLabel(authorProfile.level, authorProfile.is_alumni)
    : '';

  return (
    <div className={isNamed ? 'pb-28' : 'pb-8'}>
      {note && (
        <div
          role="status"
          className="mb-3 rounded-[16px] border border-success-line bg-brand-subtle px-3.5 py-2.5 text-[13px] font-medium text-brand-ink"
        >
          {note}
        </div>
      )}

      {/* Full untruncated post */}
      <article className="rounded-[22px] bg-surface px-4 pb-1.5 pt-4 ring-[0.5px] ring-line">
        <div className="flex items-start gap-2.5">
          {isNamed ? (
            <UserAvatar
              name={post.authorName || 'GSU Student'}
              photoURL={authorProfile?.photoURL}
              avatarId={authorProfile?.avatarId}
              size="lg"
              roundedClass="rounded-full"
              fallbackClassName={avatarGradientClass(post.authorName || post.id)}
            />
          ) : (
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#1c2220] text-[13px] font-bold text-white">
              W
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate text-[15px] font-semibold leading-tight text-ink">
                {isNamed ? post.authorName || 'GSU Student' : 'Whisper'}
              </p>
              {isNamed && authorProfile && <RoleBadge role={authorProfile.role} />}
            </div>
            <p className="mt-0.5 line-clamp-2 break-words text-[13px] leading-snug text-ink-2">
              {[isNamed ? deptLabel : 'anonymous', levelLabel, formatShortTime(post.createdAt)]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </div>

        {poll ? (
          <div className="mt-3">
            {post.text && (
              <p className="mb-2 whitespace-pre-wrap break-words text-[17px] leading-[1.38] text-ink">
                {post.text}
              </p>
            )}
            {/* The caption often restates the question ("Where should we hold
                revision?" + question "Revision venue?"), which printed the same
                line twice. Only add the title when the caption does not already
                say it. */}
            {!samePollWording(post.text, poll.question) && (
              <p className="text-[17px] font-semibold leading-snug text-ink">{poll.question}</p>
            )}
            <div className="mt-2.5 space-y-2">
              {poll.options.map((option, index) => {
                const showResults = shouldShowPollResults(poll);
                const total = poll.totalVotes;
                const votes = poll.counts[index] ?? 0;
                const pct = total > 0 ? Math.round((votes / total) * 100) : 0;
                const chosen = poll.myVote === index;
                return (
                  <button
                    key={index}
                    type="button"
                    disabled={showResults || votingIndex !== null}
                    onClick={() => void handleVote(index)}
                    aria-pressed={chosen}
                    className="gx-press relative flex min-h-[44px] w-full items-center overflow-hidden rounded-[12px] bg-fill px-3 text-left text-[15px] font-medium text-ink"
                  >
                    {showResults && (
                      <span
                        aria-hidden="true"
                        className={`absolute inset-y-0 left-0 ${chosen ? 'bg-brand/30' : 'bg-tint-bg'}`}
                        style={{ width: `${pct}%` }}
                      />
                    )}
                    <span className="relative flex-1 truncate pr-2">{option}</span>
                    {showResults && (
                      <span className="relative flex items-center gap-1 font-semibold tabular-nums">
                        {chosen && <Check className="h-4 w-4 text-brand" aria-hidden="true" />}
                        {pct}%
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[12px] text-ink-2">
              {pluralise(poll.totalVotes, 'vote', 'votes', 'No votes yet')}
              {poll.endsAt ? ` · ${formatPollTimeLeft(poll.endsAt)}` : ''}
            </p>
          </div>
        ) : (
          <p
            /* type-allow: whisper-quote */
            className={`gx-post-body mt-2 whitespace-pre-wrap break-words leading-[1.38] ${
              isNamed ? 'text-[17px] text-ink' : 'font-serif text-[22px] text-ink'
            }`}
          >
            {isNamed ? post.text : `“${post.text}”`}
          </p>
        )}

        {mediaSrc && (
          <div className="mt-3 overflow-hidden rounded-[18px]">
            <DataSaverImg
              src={mediaSrc}
              displayWidth={720}
              alt="Attached to post"
              className="max-h-[480px] w-full object-cover"
            />
          </div>
        )}

        <PostActionsBar
          uid={currentUser.uid}
          postId={post.id}
          replyCount={totalReplies}
          likeCount={likeCount}
          liked={liked}
          likeBusy={likeBusy}
          onToggleLike={() => void handleLike()}
          onOpenReplies={() => inputRef.current?.focus()}
          onShare={() => void handleShare()}
          onToast={showNote}
          showReplies={isNamed}
        />
      </article>
      <PostShareSheet
        post={shareOpen ? post : null}
        currentUser={currentUser}
        chats={chats}
        onClose={() => setShareOpen(false)}
        onToast={showNote}
      />

      {isNamed && (
        <>
          <h2 className="px-1 pb-2 pt-3 text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-2">
            {totalReplies} {totalReplies === 1 ? 'reply' : 'replies'}
          </h2>

          {replyError && (
            <div role="alert" className="mb-3 rounded-[16px] bg-danger-bg px-4 py-2.5 text-[13px] text-danger">
              {replyError}
            </div>
          )}

          {loadingReplies ? (
            <div className="-mx-4 bg-surface px-4">
              <SkeletonRows label="Loading replies…" rows={2} />
            </div>
          ) : replies.length === 0 ? (
            <div className="rounded-[22px] bg-surface py-4 ring-[0.5px] ring-line">
              <StateBlock
                icon={MessageCircle}
                title="No replies yet"
                body="Be the first to say something useful."
              />
            </div>
          ) : (
            <div className="overflow-hidden rounded-[22px] divide-y divide-line/70 bg-surface ring-[0.5px] ring-line">
              {replies.map((reply) => {
                const rProfile =
                  authorsByName.get(normalizeName(reply.authorName)) ??
                  (reply.mine ? currentUser : undefined);
                return (
                  <div key={reply.id} className="flex items-start gap-2.5 px-4 py-3">
                    <UserAvatar
                      name={reply.authorName}
                      photoURL={rProfile?.photoURL}
                      avatarId={rProfile?.avatarId}
                      size="sm"
                      roundedClass="rounded-full"
                      fallbackClassName={avatarGradientClass(reply.authorId || reply.authorName)}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-[15px] font-semibold text-ink">
                          {reply.authorName}
                        </span>
                        <RoleBadge role={reply.authorRole} />
                        <span className="text-[13px] text-ink-2">
                          · {relativeStamp(reply.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 whitespace-pre-wrap break-words text-[16px] leading-[1.38] text-ink">
                        {reply.body}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleLikeReply(reply.id)}
                      aria-label={reply.likedByMe ? 'Unlike reply' : 'Like reply'}
                      aria-pressed={reply.likedByMe}
                      className={`gx-press flex min-h-[44px] min-w-[44px] shrink-0 flex-col items-center justify-center rounded-full px-1 text-[12px] tabular-nums ${
                        reply.likedByMe ? 'text-pink-ink' : 'text-ink-2 hover:bg-fill'
                      }`}
                    >
                      <Heart
                        className={`h-4 w-4 ${reply.likedByMe ? 'fill-[var(--pink)] text-[var(--pink)]' : ''}`}
                        aria-hidden="true"
                      />
                      {reply.likeCount > 0 && <span>{reply.likeCount}</span>}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          <div ref={endRef} />

          {/* Final §7.3 bottom glass reply bar */}
          <div className="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(12px,env(safe-area-inset-bottom,0px))] pt-2 min-[1000px]:pl-[240px]">
            <form
              onSubmit={(e) => void handleSendReply(e)}
              className="mx-auto flex w-full max-w-[720px] items-center gap-2"
            >
              <label className="glass flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full pl-3 pr-4">
                <UserAvatar
                  name={currentUser.fullName}
                  photoURL={currentUser.photoURL}
                  avatarId={currentUser.avatarId}
                  size="xs"
                  roundedClass="rounded-full"
                  fallbackClassName="bg-brand-fill text-on-brand"
                />
                <input
                  ref={inputRef}
                  type="text"
                  value={draft}
                  maxLength={500}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Reply to ${firstName}…`}
                  aria-label={`Reply to ${firstName}`}
                  className="h-11 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-2"
                />
              </label>
              <button
                type="submit"
                disabled={!draft.trim() || sending}
                aria-label="Send reply"
                className="gx-press grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-fill text-on-brand disabled:opacity-40"
              >
                <ArrowUp className="h-[22px] w-[22px]" strokeWidth={2.4} aria-hidden="true" />
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
};
