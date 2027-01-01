import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import {
  DsArrowUp as ArrowUp,
  DsCheck as Check,
  DsHeart as Heart,
  DsMessage as MessageCircle,
} from './system/icons';
import {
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
import { RoleBadge } from './RoleBadge';
import { DataSaverImg } from './DataSaverImg';
import { UserAvatar } from './UserAvatar';
import { avatarGradientClass } from '../lib/avatarGradient';
import { HeroZoomViewer } from './ui/HeroZoomViewer';
import { StateBlock } from './ui/StateBlock';
import { pluralise } from '../utils/pluralise';
import { SkeletonRows } from './ui/DataState';
import { haptic } from '../lib/haptics';
import { useToast } from './system/Toast';
import { WEB_APP_ORIGIN } from '../lib/platform';
import { shortName } from '../lib/personName';
import { requestErrorText } from '../lib/requestError';
import { CommentsSheet, isCh05CommentState, type Ch05CommentState } from './CommentsSheet';
import { ReportDetailsScreen } from './post/ReportDetailsScreen';
import { PostDetailScreen } from './post/PostDetailScreen';
import { PhotoFullscreen } from './post/PhotoFullscreen';
import { ReactionsListSheet } from './post/ReactionsListSheet';
import { PostEditScreen } from './post/PostEditScreen';
import { ComposeSuggestScreen } from './post/ComposeSuggestScreen';
import { LinkPreviewScreen } from './post/LinkPreviewScreen';
import { LeavingAppSheet } from './post/LeavingAppSheet';
import { PostDeleteConfirmScreen } from './post/PostDeleteConfirmScreen';
import { PostRecentlyDeletedScreen } from './post/PostRecentlyDeletedScreen';
import { PostArchivedScreen } from './post/PostArchivedScreen';
import { PostStatesScreen, type PostStateVariant } from './post/PostStatesScreen';
import { PostHeldScreen } from './post/PostHeldScreen';
import { PostRemovedScreen } from './post/PostRemovedScreen';
import { POST_MOTION_CSS } from '../lib/postMotion';

interface PostScreenProps {
  currentUser: AppUser;
  postId: string;
  initialPost?: CampusConfession | null;
  replyCount?: number;
  onReplyCountChange?: (postId: string, count: number) => void;
  chats?: ChatThread[];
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
  replyCount,
  onReplyCountChange,
  chats = [],
}) => {
  const replyCountCallback = useRef(onReplyCountChange);
  replyCountCallback.current = onReplyCountChange;
  const live = useRef(true);
  const locks = useRef(new Set<string>());
  const repliesVersion = useRef(0);
  const [loadNonce, setLoadNonce] = useState(0);
  const [replyLikesBusy, setReplyLikesBusy] = useState<Set<string>>(() => new Set());
  useEffect(() => { live.current = true; return () => { live.current = false; repliesVersion.current += 1; }; }, []);
  const [fetchedPost, setFetchedPost] = useState<CampusConfession | null>(initialPost);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadingPost, setLoadingPost] = useState(!initialPost);

  const [likeOverride, setLikeOverride] = useState<{ liked: boolean; count: number } | null>(null);
  const [likeBusy, setLikeBusy] = useState(false);
  const [pollPatch, setPollPatch] = useState<PostPoll | null>(null);
  const [votingIndex, setVotingIndex] = useState<number | null>(null);
  const [mediaSrc, setMediaSrc] = useState<string | null>(null);
  const [zoomPhotoRect, setZoomPhotoRect] = useState<DOMRect | null>(null);
  const [zoomPhotoOpen, setZoomPhotoOpen] = useState(false);

  const [replies, setReplies] = useState<PostReply[]>([]);
  const [loadingReplies, setLoadingReplies] = useState(true);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const toast = useToast();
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
      if (live.current && version === repliesVersion.current) setReplyError(requestErrorText(err, 'Could not load replies.'));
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

  // Author identity is never resolved from a display name: names are not
  // unique and the approved directory is paged, so a match could pick another
  // account's photo or role badge. The post shows the server-derived name only.
  const firstName = shortName(post?.authorName, 'the author');
  const liked = likeOverride?.liked ?? Boolean(post?.upvotedByMe);
  const likeCount = likeOverride?.count ?? post?.upvoteCount ?? 0;
  const totalReplies = loadingReplies && replies.length === 0 ? (replyCount ?? 0) : replies.length;
  const poll = pollPatch ?? post?.poll ?? null;

  const showNote = (message: string) => {
    toast.show(message, /^Could not/i.test(message) ? 'danger' : 'success');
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
  const [moreOpen, setMoreOpen] = useState(false);
  /* Chapter 05 comment-sheet door: `?ch05=<state>` opens the comments half
     sheet over this post in a pinned state (rows 115–121). Absent in normal
     use; the comment button on the actions bar opens the sheet at 'sheet'. */
  const [ch05State, setCh05State] = useState<Ch05CommentState | null>(() => {
    if (typeof window === 'undefined') return null;
    const id = new URLSearchParams(window.location.search).get('ch05');
    return id && isCh05CommentState(id) ? id : null;
  });
  /* Chapter 05 Pass 2 door: `?ch05=<state>` also opens the new post screens
     (rows 112, 113, 114, 124, 125, 126, 127, 128). Each state renders its
     own overlay or replaces the post detail view. */
  const PASS2_STATES = [
    'report-details',
    'post-detail',
    'photo-fullscreen',
    'compose-suggest',
    'link-preview',
    'leaving-app',
    'reactions-list',
    'post-edit',
  ] as const;
  type Pass2State = (typeof PASS2_STATES)[number];
  const [pass2State, setPass2State] = useState<Pass2State | null>(() => {
    if (typeof window === 'undefined') return null;
    const id = new URLSearchParams(window.location.search).get('ch05');
    return id && (PASS2_STATES as readonly string[]).includes(id) ? (id as Pass2State) : null;
  });
  /* Chapter 05 Pass 3 door: `?ch05=<state>` opens the last six post screens
     (rows 98, 99, 100, 101, 122, 123). Row 101 has three sub-states —
     pinned, comments-off, edited — each a separate door state. */
  const PASS3_STATES = [
    'post-delete-confirm',
    'post-recently-deleted',
    'post-archived',
    'post-pinned',
    'post-comments-off',
    'post-edited',
    'post-held',
    'post-removed',
  ] as const;
  type Pass3State = (typeof PASS3_STATES)[number];
  const [pass3State, setPass3State] = useState<Pass3State | null>(() => {
    if (typeof window === 'undefined') return null;
    const id = new URLSearchParams(window.location.search).get('ch05');
    return id && (PASS3_STATES as readonly string[]).includes(id) ? (id as Pass3State) : null;
  });
  const [ch05Open, setCh05Open] = useState(false);
  useEffect(() => {
    const onOpen = () => setCh05Open(true);
    window.addEventListener('gsu:open-comments', onOpen);
    return () => window.removeEventListener('gsu:open-comments', onOpen);
  }, []);
  useEffect(() => {
    const openMenu = () => setMoreOpen(true);
    window.addEventListener('gsu:post-more', openMenu);
    return () => window.removeEventListener('gsu:post-more', openMenu);
  }, []);
  /* Signal the shell to hide its top bar while the comments sheet is open,
     so only the sheet's own header shows (rows 116/117). The shell listens
     for these and hides its PushedHeader. */
  useEffect(() => {
    const sheetOpen = Boolean(ch05Open || ch05State || pass2State || pass3State);
    window.dispatchEvent(new CustomEvent('gsu:sheet-open', { detail: { open: sheetOpen } }));
  }, [ch05Open, ch05State, pass2State, pass3State]);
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
      setReplyError(requestErrorText(err, 'Could not send your reply.'));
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

  const deptLabel = post.authorDepartment || post.category;

  return (
    <div className="ch05-root pb-32 flex-1">
      <style dangerouslySetInnerHTML={{ __html: POST_MOTION_CSS }} />
      {moreOpen && <div className="relative z-20 mb-3 flex justify-end">
        <div role="menu" aria-label="Post actions" className="rounded-[18px] bg-surface p-1 shadow-overlay ring-[0.5px] ring-line">
          <button type="button" role="menuitem" onClick={() => { setMoreOpen(false); handleShare(); }} className="flex min-h-[44px] items-center gap-2 rounded-[14px] px-4 text-[14px] font-semibold text-ink"><MessageCircle className="h-4 w-4" aria-hidden="true" />Share post</button>
          <button type="button" role="menuitem" onClick={() => {
            setMoreOpen(false);
            void navigator.clipboard.writeText(`${WEB_APP_ORIGIN}/?post=${post.id}`).then(() => showNote('Link copied')).catch(() => showNote('Could not copy link on this device.'));
          }} className="flex min-h-[44px] w-full items-center gap-2 rounded-[14px] px-4 text-left text-[14px] font-semibold text-ink"><ExternalLink className="h-4 w-4" aria-hidden="true" />Copy link</button>
        </div>
      </div>}
      {/* Full untruncated post */}
      <article className="-mx-4 border-y border-line bg-surface px-4 pb-1.5 pt-4">
        <div className="flex items-start gap-2.5">
          {isNamed ? (
            <UserAvatar
              name={post.authorName || 'GSU Student'}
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
              {/* Final §7.3 / prototype: stamp at the trailing edge of the
                  name row; department · level stay on the line below. */}
              <span className="ml-auto shrink-0 pl-1 text-[13px] text-ink-2">
                {formatShortTime(post.createdAt)}
              </span>
            </div>
            <p className="mt-0.5 line-clamp-2 break-words text-[13px] leading-snug text-ink-2">
              {isNamed ? deptLabel : 'anonymous'}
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
                    className="transition-transform active:scale-[0.98] relative flex min-h-[44px] w-full items-center overflow-hidden rounded-[12px] bg-fill px-3 text-left text-[15px] font-medium text-ink"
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
            className={`mt-2 whitespace-pre-wrap break-words leading-[1.36] ${
              isNamed ? 'text-[17px] text-ink' : 'font-serif text-[22px] text-ink'
            }`}
          >
            {isNamed ? post.text : `“${post.text}”`}
          </p>
        )}

        {mediaSrc && (
          <button
            type="button"
            onClick={(e) => {
              setZoomPhotoRect(e.currentTarget.getBoundingClientRect());
              setZoomPhotoOpen(true);
            }}
            aria-label="View attached photo"
            className="mt-3 block w-full overflow-hidden rounded-[18px]"
          >
            <DataSaverImg
              src={mediaSrc}
              displayWidth={720}
              alt="Attached to post"
              className="max-h-[480px] w-full object-cover"
            />
          </button>
        )}

        <PostActionsBar
          uid={currentUser.uid}
          postId={post.id}
          replyCount={totalReplies}
          likeCount={likeCount}
          liked={liked}
          likeBusy={likeBusy}
          onToggleLike={() => void handleLike()}
          onOpenReplies={() => {
            if (isNamed) {
              setCh05Open(true);
              setCh05State(null);
            } else {
              inputRef.current?.focus();
            }
          }}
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
      {post && isNamed && (ch05Open || ch05State) && (
        <CommentsSheet
          currentUser={currentUser}
          post={post}
          state={ch05State ?? 'sheet'}
          onClose={() => {
            setCh05Open(false);
            setCh05State(null);
          }}
          onReplyCountChange={onReplyCountChange}
        />
      )}
      <HeroZoomViewer
        target={
          zoomPhotoOpen && mediaSrc
            ? {
                src: mediaSrc,
                alt: 'Post photo',
                originRect: zoomPhotoRect,
              }
            : null
        }
        onClose={() => setZoomPhotoOpen(false)}
      />

      {/* Chapter 05 Pass 2 overlays — each `?ch05=<state>` door renders its
          own screen or sheet (rows 112, 113, 114, 124, 125, 126, 127, 128).
          Full-screen states replace the post; sheet states overlay on top
          with a dimmed scrim. */}
      {pass2State && (
        <div className="fixed inset-0 z-[140] flex flex-col">
          {pass2State === 'report-details' && (
            <ReportDetailsScreen onClose={() => setPass2State(null)} />
          )}
          {pass2State === 'post-detail' && post && (
            <PostDetailScreen
              currentUser={currentUser}
              post={post}
              replies={replies}
              onOpenReactions={() => setPass2State('reactions-list')}
              onOpenComments={() => { setCh05Open(true); setCh05State(null); setPass2State(null); }}
              onOpenPhoto={() => setPass2State('photo-fullscreen')}
              onOpenProfile={() => window.dispatchEvent(new CustomEvent('gsu:open-profile'))}
              onReplyCount={(count) => onReplyCountChange?.(post.id, count)}
            />
          )}
          {pass2State === 'photo-fullscreen' && (
            <PhotoFullscreen onClose={() => setPass2State(null)} />
          )}
          {pass2State === 'compose-suggest' && (
            <ComposeSuggestScreen onClose={() => setPass2State(null)} />
          )}
          {pass2State === 'link-preview' && (
            <LinkPreviewScreen
              onOpenLeaving={() => setPass2State('leaving-app')}
              onBack={() => setPass2State(null)}
            />
          )}
          {pass2State === 'post-edit' && (
            <PostEditScreen onClose={() => setPass2State(null)} />
          )}
          {pass2State === 'leaving-app' && (
            <LeavingAppSheet onClose={() => setPass2State(null)} />
          )}
          {pass2State === 'reactions-list' && (
            <ReactionsListSheet onClose={() => setPass2State(null)} />
          )}
        </div>
      )}

      {/* Chapter 05 Pass 3 overlays — each `?ch05=<state>` door renders its
          own screen (rows 98, 99, 100, 101, 122, 123). Row 101 has three
          sub-states (pinned / comments-off / edited), each a separate door. */}
      {pass3State && (
        <div className="fixed inset-0 z-[140] flex flex-col">
          {pass3State === 'post-delete-confirm' && (
            <PostDeleteConfirmScreen
              onClose={() => setPass3State(null)}
              onArchive={() => setPass3State('post-archived')}
              onDelete={() => setPass3State('post-recently-deleted')}
            />
          )}
          {pass3State === 'post-recently-deleted' && (
            <PostRecentlyDeletedScreen onClose={() => setPass3State(null)} />
          )}
          {pass3State === 'post-archived' && (
            <PostArchivedScreen onClose={() => setPass3State(null)} />
          )}
          {pass3State === 'post-pinned' && (
            <PostStatesScreen variant="pinned" onClose={() => setPass3State(null)} />
          )}
          {pass3State === 'post-comments-off' && (
            <PostStatesScreen variant="comments-off" onClose={() => setPass3State(null)} />
          )}
          {pass3State === 'post-edited' && (
            <PostStatesScreen variant="edited" onClose={() => setPass3State(null)} />
          )}
          {pass3State === 'post-held' && (
            <PostHeldScreen onClose={() => setPass3State(null)} />
          )}
          {pass3State === 'post-removed' && (
            <PostRemovedScreen onClose={() => setPass3State(null)} />
          )}
        </div>
      )}

      <>
        {isNamed && !ch05Open && !ch05State && <>
          <h2 className="pb-2 pt-5 text-[14px] font-semibold text-ink-2">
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
          ) : replyError ? null : replies.length === 0 ? (
            <div className="-mx-4 border-y border-line bg-surface py-4">
              <StateBlock
                icon={MessageCircle}
                title="No replies yet. Start the conversation."
                body=""
              />
            </div>
          ) : (
            <div className="-mx-4 overflow-hidden rounded-[22px] bg-surface shadow-[0_0_0_0.5px_var(--line)] divide-y divide-line/70">
              {replies.map((reply) => {
                // Own replies may show the signed-in account's picture; other
                // authors are never matched by display name.
                const rProfile = reply.mine ? currentUser : undefined;
                return (
                  <article key={reply.id} className="flex items-start gap-2.5 px-4 py-3.5">
                    <UserAvatar
                      name={reply.authorName}
                      photoURL={rProfile?.photoURL}
                      avatarId={rProfile?.avatarId}
                      size="sm"

                      roundedClass="rounded-full"
                      fallbackClassName={avatarGradientClass(reply.authorId || reply.authorName)}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                        <span className="text-[14px] font-semibold text-ink">{reply.authorName}</span>
                        <RoleBadge role={reply.authorRole} />
                        <span className="ml-auto text-[11px] text-ink-3">{relativeStamp(reply.createdAt)}</span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-snug text-ink">{reply.body}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <button type="button" onClick={() => { setDraft(`@${reply.authorName} `); inputRef.current?.focus(); }} className="min-h-[44px] px-1 text-[12px] font-semibold text-ink-2">Reply</button>
                        <button
                          type="button"
                          disabled={replyLikesBusy.has(reply.id) || reply.id.startsWith('temp-')}
                          onClick={() => void handleLikeReply(reply.id)}
                          aria-label={reply.likedByMe ? 'Unlike reply' : 'Like reply'}
                          aria-pressed={reply.likedByMe}
                          className={`inline-flex min-h-[44px] items-center gap-1 rounded-full px-1 text-[12px] tabular-nums ${reply.likedByMe ? 'text-pink-ink' : 'text-ink-2'} disabled:opacity-50`}
                        >
                          <Heart className={`h-4 w-4 ${reply.likedByMe ? 'fill-[var(--pink)] text-[var(--pink)]' : ''}`} aria-hidden="true" />
                          <span>{reply.likeCount}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          <div ref={endRef} />
        </>}

          {/* Sticky glass reply composer — hidden while the comments sheet is open. */}
          {isNamed && !ch05Open && !ch05State && (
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
                  disabled={!isNamed || sending || loadingReplies}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={isNamed ? `Reply to ${firstName}` : 'Replies on whispers are paused'}
                  aria-label={isNamed ? `Reply to ${firstName}` : 'Replies on whispers are paused'}
                  className="h-11 min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-2"
                />
                <button
                  type="submit"
                  disabled={!isNamed || !draft.trim() || sending || loadingReplies}
                  aria-label="Send reply"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full transition-transform active:scale-95 disabled:cursor-not-allowed"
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
          )}
      </>
    </div>
  );
};

export const PostScreen: React.FC<PostScreenProps> = props => <PostScreenBody key={`${props.currentUser.uid}:${props.postId}`} {...props} />;
