import React from 'react';
import { Bookmark, Heart, MessageCircle, Repeat2, Upload } from 'lucide-react';
import { formatCompactCount, usePostEngagement } from '../../lib/postEngagement';
import { haptic } from '../../lib/haptics';

interface PostActionsBarProps {
  uid: string;
  postId: string;
  replyCount: number;
  likeCount: number;
  liked: boolean;
  likeBusy?: boolean;
  onToggleLike: () => void;
  onOpenReplies?: () => void;
  onShare: () => void;
  onToast?: (message: string) => void;
  /** Whispers hide reply counts while anonymous comments are launch-locked. */
  showReplies?: boolean;
  /** Whisper/shoutout affordance when a post has no comments yet (exact `Reply`). */
  zeroReplyLabel?: string;
  /** Near-black Whisper card (white/75 actions). */
  dark?: boolean;
  /** Like / Unlike aria-labels used by the click audit & screen readers. */
  likeAriaLabel?: string;
}

/**
 * Final §7.1 `.acts` — 💬 replies · 🔁 repost · ❤️ like · 🔖 save · share,
 * 20px icons spaced evenly with ≥44px hit boxes.
 */
export const PostActionsBar: React.FC<PostActionsBarProps> = ({
  uid,
  postId,
  replyCount,
  likeCount,
  liked,
  likeBusy = false,
  onToggleLike,
  onOpenReplies,
  onShare,
  onToast,
  showReplies = true,
  zeroReplyLabel,
  dark = false,
  likeAriaLabel,
}) => {
  const { saved, reposted, repostCount, toggleSave, toggleRepost } = usePostEngagement(
    uid,
    postId,
    likeCount,
  );
  const idle = dark ? 'text-white/75 hover:bg-white/10' : 'text-ink-2 hover:bg-fill';

  return (
    <div className={`-mx-1 flex items-center justify-between gap-0.5 pt-1 ${dark ? 'text-white/75' : 'text-ink-2'}`}>
      {showReplies ? (
        <button
          type="button"
          onClick={() => {
            haptic('light');
            onOpenReplies?.();
          }}
          aria-label={
            replyCount === 0 && zeroReplyLabel
              ? zeroReplyLabel
              : `${replyCount} ${replyCount === 1 ? 'reply' : 'replies'}`
          }
          className={`gx-press inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-full px-2.5 text-[13px] tabular-nums ${idle}`}
        >
          <MessageCircle className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
          <span className={replyCount === 0 && zeroReplyLabel ? 'text-[14px] font-semibold' : undefined}>
            {replyCount === 0 && zeroReplyLabel ? zeroReplyLabel : formatCompactCount(replyCount)}
          </span>
        </button>
      ) : null}

      <button
        type="button"
        aria-label={reposted ? 'Undo repost' : 'Repost'}
        aria-pressed={reposted}
        onClick={() => {
          haptic('light');
          const next = toggleRepost();
          onToast?.(next ? 'Reposted to your connections' : 'Repost removed');
        }}
        className={`gx-press inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-full px-2.5 text-[13px] tabular-nums ${
          reposted ? (dark ? 'bg-white/10 text-[#4be0a0]' : 'bg-tint-bg text-brand') : idle
        }`}
      >
        <Repeat2 className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
        <span>{formatCompactCount(repostCount)}</span>
      </button>

      <button
        type="button"
        disabled={likeBusy}
        aria-label={likeAriaLabel || (liked ? 'Unlike post' : 'Like post')}
        aria-pressed={liked}
        onClick={() => {
          haptic('light');
          onToggleLike();
        }}
        className={`gx-press inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-full px-2.5 text-[13px] tabular-nums disabled:opacity-60 ${
          liked ? (dark ? 'bg-white/10 text-[#ff8fa8]' : 'text-pink-ink hover:bg-pink-soft') : idle
        }`}
      >
        <Heart
          className={`h-5 w-5 ${liked ? 'fill-[var(--pink)] text-[var(--pink)]' : ''}`}
          strokeWidth={1.8}
          aria-hidden="true"
        />
        <span>{formatCompactCount(likeCount)}</span>
      </button>

      <button
        type="button"
        aria-label={saved ? 'Remove bookmark' : 'Save post'}
        aria-pressed={saved}
        onClick={() => {
          haptic('light');
          const next = toggleSave();
          onToast?.(next ? 'Saved to your bookmarks' : 'Removed from saved');
        }}
        className={`gx-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-2.5 ${
          saved ? (dark ? 'bg-white/10 text-[#4be0a0]' : 'bg-tint-bg text-brand') : idle
        }`}
      >
        <Bookmark className={`h-5 w-5 ${saved ? 'fill-current' : ''}`} strokeWidth={1.8} aria-hidden="true" />
      </button>

      <button
        type="button"
        aria-label="Share post"
        onClick={() => {
          haptic('light');
          onShare();
        }}
        className={`gx-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-2.5 ${idle}`}
      >
        <Upload className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
      </button>
    </div>
  );
};
