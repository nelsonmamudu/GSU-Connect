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
const PostScreenBody: React.FC<PostScreenProps> = ({
  currentUser,
  postId,
  initialPost = null,
  authorDirectory = [],
  replyCount,
  onReplyCountChange,
  chats = [],
}) => {
  const replyCountCallback = useRef(onReplyCountChange);
  replyCountCallback.current = onReplyCountChange;
  const live = useRef(true);
  const locks = useRef(new Set<string>());
  const repliesVersion = useRef(0);
  const noteTimer = useRef<number | null>(null);
  const [loadNonce, setLoadNonce] = useState(0);
  const [replyLikesBusy, setReplyLikesBusy] = useState<Set<string>>(() => new Set());
  useEffect(() => { live.current = true; return () => { live.current = false; repliesVersion.current += 1; if (noteTimer.current) clearTimeout(noteTimer.current); }; }, []);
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
  }, [postId, initialPost, loadNonce]);

  const post = initialPost?.id === postId ? initialPost : fetchedPost;
  const isNamed = post?.postAs === 'named';

  const loadReplies = useCallback(async () => {
    if (!isNamed) {
      setReplies([]);
      setLoadingReplies(false);
      return;
    }
    const version = ++repliesVersion.current;
    setLoadingReplies(true);
    setReplyError(null);
    try {
      const rows = await listPostReplies(postId);
      if (!live.current || version !== repliesVersion.current) return;
      setReplies(rows);
      replyCountCallback.current?.(postId, rows.length);
    } catch (err) {
      if (live.current && version === repliesVersion.current) setReplyError(err instanceof Error ? err.message : 'Could not load replies.');
    } finally {
      if (live.current && version === repliesVersion.current) setLoadingReplies(false);
    }
  }, [isNamed, postId]);

  useEffect(() => {
    if (!post) return;
    void loadReplies();
  }, [post?.id, loadReplies]);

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

  // A display name is not unique, so it may only pick a profile when exactly
  // one account holds that name. Two matching profiles would let a post borrow
  // another member's photo and role badge.
  const authorsByName = useMemo(() => {
    const byName = new Map<string, Map<string, AppUser>>();
    const add = (u: AppUser) => {
      if (!u.fullName) return;
      const key = normalizeName(u.fullName);
      const owners = byName.get(key) ?? new Map<string, AppUser>();
      owners.set(u.uid, u);
      byName.set(key, owners);
    };
    authorDirectory.forEach(add);
    add(currentUser);
    const map = new Map<string, AppUser>();
    byName.forEach((owners, key) => {
      if (owners.size === 1) map.set(key, [...owners.values()][0]);
    });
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
    if (noteTimer.current) clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(() => setNote(null), 2600);
  };

  const handleLike = async () => {
    if (!post || locks.current.has('like') || post.status !== 'approved') return;
    locks.current.add('like');
    setLikeBusy(true);
    const nextLiked = !liked;
    setLikeOverride({ liked: nextLiked, count: Math.max(0, likeCount + (nextLiked ? 1 : -1)) });
    try {
      const { upvoted, upvoteCount } = await toggleConfessionUpvote(post.id);
      if (live.current) setLikeOverride({ liked: upvoted, count: upvoteCount });
    } catch {
      if (!live.current) return;
      setLikeOverride(null);
      showNote('Could not update like. Try again.');
    } finally {
      locks.current.delete('like');
      if (live.current) setLikeBusy(false);
    }
  };

  const handleVote = async (index: number) => {
    if (!post || !poll || locks.current.has('vote') || shouldShowPollResults(poll)) return;
    locks.current.add('vote');
    haptic('selection');
    setVotingIndex(index);
    try {
      const confirmed = await voteOnPostPoll(post, index);
      if (live.current) setPollPatch(confirmed);
    } catch {
      if (live.current) showNote('Could not record your vote. Try again.');
    } finally {
      locks.current.delete('vote');
      if (live.current) setVotingIndex(null);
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
    if (!body || locks.current.has('send') || !isNamed || loadingReplies) return;
    locks.current.add('send');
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
    setReplies(prev => [...prev, optimistic]);
    replyCountCallback.current?.(postId, replies.length + 1);
    setDraft('');
    try {
      const realId = await submitPostReply(postId, body);
      if (!live.current) return;
      haptic('success');
      setReplies((prev) => prev.map((r) => (r.id === tempId ? { ...r, id: realId } : r)));
      window.setTimeout(() => endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }), 60);
    } catch (err) {
      if (!live.current) return;
      setReplies(prev => prev.filter(r => r.id !== tempId));
      replyCountCallback.current?.(postId, replies.length);
      setDraft(body);
      setReplyError(err instanceof Error ? err.message : 'Could not send your reply.');
    } finally {
      locks.current.delete('send');
      if (live.current) { setSending(false); inputRef.current?.focus(); }
    }
  };

  const handleLikeReply = async (replyId: string) => {
    if (replyId.startsWith('temp-') || locks.current.has(replyId)) return;
    locks.current.add(replyId);
    setReplyLikesBusy(prev => new Set(prev).add(replyId));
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
      if (!live.current) return;
      setReplies((prev) =>
        prev.map((r) => (r.id === replyId ? { ...r, likedByMe: nextLiked, likeCount: nextCount } : r)),
      );
    } catch {
      if (!live.current) return;
      showNote('Could not update reply like. Try again.');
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
    } finally {
      locks.current.delete(replyId);
      if (live.current) setReplyLikesBusy(prev => { const next = new Set(prev); next.delete(replyId); return next; });
    }
  };

  if (loadingPost) {
    return <SkeletonRows label="Loading post…" rows={3} variant="feed" className="pt-2" />;
  }

  if (loadError && loadError !== 'not-found') {
    return <StateBlock kind="error" icon={MessageCircle} title="Couldn’t load this" body={loadError} actionLabel="Try again" onAction={() => setLoadNonce(n => n + 1)} />;
  }
  if (!post || loadError === 'not-found') {
    return <StateBlock icon={MessageCircle} title="Post removed" body="This post is no longer available or has expired from the feed." />;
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
      <article className="-mx-4 border-y border-line bg-surface px-4 pb-1.5 pt-4">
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
              <p className="min-w-0 truncate text-[15px] font-semibold leading-tight text-ink">
                {isNamed ? post.authorName || 'GSU Student' : 'Whisper'}
              </p>
              {isNamed && authorProfile && <RoleBadge role={authorProfile.role} />}
              {/* Final §7.3 / prototype: stamp at the trailing edge of the
                  name row; department · level stay on the line below. */}
              <span className="ml-auto shrink-0 pl-1 text-[13px] text-ink-2">
                {formatShortTime(post.createdAt)}
              </span>
            </div>
            <p className="mt-0.5 line-clamp-2 break-words text-[13px] leading-snug text-ink-2">
              {[isNamed ? deptLabel : 'anonymous', levelLabel].filter(Boolean).join(' · ')}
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
                    <span className="relative min-w-0 flex-1 break-words py-2 pr-2">{option}</span>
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
            className={`gx-post-body mt-2 whitespace-pre-wrap break-words leading-[1.45] ${
              isNamed ? 'text-[15px] text-ink' : 'font-serif text-[22px] text-ink'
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
          <h2 className="pb-2 pt-5 text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-2">
            {totalReplies} {totalReplies === 1 ? 'reply' : 'replies'}
          </h2>

          {replyError && (
            <div role="alert" className="mb-3 rounded-[16px] bg-danger-bg px-4 py-2.5 text-[13px] text-danger">
              {replyError}
              {!sending && <button type="button" onClick={() => void loadReplies()} className="min-h-[44px] rounded-full px-3 font-semibold">Retry replies</button>}
            </div>
          )}

          {loadingReplies ? (
            <div className="-mx-4 bg-surface px-4">
              <SkeletonRows label="Loading replies…" rows={2} />
            </div>
          ) : replies.length === 0 ? (
            <div className="-mx-4 border-y border-line bg-surface py-4">
              <StateBlock
                icon={MessageCircle}
                title="No replies yet"
                body="Be the first to say something useful."
              />
            </div>
          ) : (
            <div className="-mx-4 overflow-hidden rounded-[22px] bg-surface shadow-[0_0_0_0.5px_var(--line)] divide-y divide-line/70">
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
                        {/* Final §7.3 / prototype: the stamp sits at the
                            trailing edge of the meta row, not after the chip. */}
                        <span className="ml-auto shrink-0 pl-1 text-[13px] text-ink-2">
                          {relativeStamp(reply.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 whitespace-pre-wrap break-words text-[15px] leading-[1.45] text-ink">
                        {reply.body}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={replyLikesBusy.has(reply.id) || reply.id.startsWith('temp-')}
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
              {/* Final §7.3 / prototype: one glass pill holding avatar, field and
                  the green send circle — not a pill plus a detached button. */}
              <div className="glass flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full pl-3 pr-1.5">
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
                  disabled={sending || loadingReplies}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Reply to ${firstName}…`}
                  aria-label={`Reply to ${firstName}`}
                  className="h-11 min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-2"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending || loadingReplies}
                  aria-label="Send reply"
                  className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full"
                >
                  {/* 36px circle inside a real 44px hit box (touch-target guard). */}
                  <span
                    className={`grid h-9 w-9 place-items-center rounded-full transition-colors ${
                      draft.trim() && !sending && !loadingReplies
                        ? 'bg-brand-fill text-on-brand'
                        : 'bg-fill-2 text-ink-3'
                    }`}
                  >
                    <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.6} aria-hidden="true" />
                  </span>
                </button>
              </div>
            </form>
          </div>
        </>
      )}
    </div>
  );
};

export const PostScreen: React.FC<PostScreenProps> = props => <PostScreenBody key={`${props.currentUser.uid}:${props.postId}`} {...props} />;
