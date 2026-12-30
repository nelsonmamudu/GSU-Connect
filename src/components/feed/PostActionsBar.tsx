import React, { useEffect, useRef } from 'react';
import {
  DsBookmark as Bookmark,
  DsHeart as Heart,
  DsMessage as MessageCircle,
  DsRepeat as Repeat2,
  DsUpload as Upload,
} from '../system/icons';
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
  /**
   * Rows 92/94 (The Door Book P#092): when set, the two-arrow button stops being a
   * device-local bookmark and opens the reshare sheet instead. Every feed surface passes
   * this; surfaces that predate it (the hot tab's zip cards) keep the old behaviour until
   * they are re-worked, which is why it is optional rather than a rewrite of the store.
   */
  onReshare?: () => void;
  /** Server-backed count of reshares of this post that this reader can see. */
  reshareCount?: number;
  onToast?: (message: string) => void;
  /** Whispers hide reply counts while anonymous comments are launch-locked. */
  showReplies?: boolean;
  /** Whisper/shoutout affordance when a post has no comments yet (exact `Reply`). */
  zeroReplyLabel?: string;
  /** Near-black Whisper card (white/75 actions). */
  dark?: boolean;
  /** Zip Pulse's inset, 320px action row. */
  zipPulse?: boolean;
  /** Like / Unlike aria-labels used by the click audit & screen readers. */
  likeAriaLabel?: string;
}

/**
 * Final §7.1 `.acts` — replies, repost, like, save and share,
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
  onReshare,
  reshareCount = 0,
  onToast,
  showReplies = true,
  zeroReplyLabel,
  dark = false,
  zipPulse = false,
  likeAriaLabel,
}) => {
  const { saved, reposted, toggleSave, toggleRepost } = usePostEngagement(
    uid,
    postId,
  );
  const idle = dark ? 'text-white/75 hover:bg-white/10' : 'text-ink-2 hover:bg-fill';
  const likeIconRef = useRef<HTMLSpanElement | null>(null);
  const previousLiked = useRef(liked);

  useEffect(() => {
    const wasLiked = previousLiked.current;
    previousLiked.current = liked;
    if (wasLiked || !liked || !zipPulse) return;
    const reduce = document.documentElement.dataset.reduceMotion === 'true' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const icon = likeIconRef.current;
    if (reduce || !icon || typeof icon.animate !== 'function') return;
    const easing = getComputedStyle(document.documentElement).getPropertyValue('--spring').trim() ||
      'cubic-bezier(0.34, 1.45, 0.5, 1)';
    icon.getAnimations().forEach((animation) => animation.cancel());
    icon.animate(
      [
        { transform: 'scale(1) rotate(0deg)' },
        { transform: 'scale(1.5) rotate(-8deg)', offset: 0.35 },
        { transform: 'scale(.9) rotate(0deg)', offset: 0.7 },
        { transform: 'scale(1) rotate(0deg)' },
      ],
      { duration: 520, easing, fill: 'none' },
    );
  }, [liked, zipPulse]);

  /* The design's post row: comments · reshare · like on the left with their
     counts, share · save on the right, 13px semibold labels on `text-l2`. */
  const pill = `gx-post-action gx-press relative inline-flex items-center gap-1 text-[13px] font-semibold tabular-nums transition-colors ${
    dark ? 'text-white/75 active:text-white' : 'text-ink-2 hover:text-ink'
  }`;
  const glyph = `gx-post-action gx-press relative grid place-items-center ${
    dark ? 'text-white/75 active:text-white' : 'text-ink-2 hover:text-ink'
  }`;
  const likeTone = liked
    ? dark
      ? 'text-[#ff8fa8]'
      : 'text-[#ff2d55]'
    : '';
  const markTone = reposted || saved ? (dark ? 'text-[#4be0a0]' : 'text-brand') : '';

  return (
    <div
      className={`flex items-center justify-between ${dark ? 'mt-3 text-white/75' : 'mt-2.5 text-ink-2'}`}
    >
      <div className="flex items-center gap-5">
        <button
          type="button"
          disabled={likeBusy}
          aria-label={
            likeAriaLabel ||
            (liked
              ? likeCount > 0
                ? `Unlike post (${likeCount})`
                : 'Unlike post'
              : likeCount > 0
                ? `Like post (${likeCount})`
                : 'Like post')
          }
          aria-pressed={liked}
          onClick={() => {
            haptic('light');
            onToggleLike();
          }}
          className={`${pill} hit-44 disabled:opacity-60 ${likeTone}`}
        >
          <span ref={likeIconRef} className="inline-flex">
            <Heart
              className={`h-[22px] w-[22px] ${liked ? 'fill-current' : ''}`}
              strokeWidth={2}
              aria-hidden="true"
            />
          </span>
          {likeCount > 0 ? <span>{formatCompactCount(likeCount)}</span> : null}
        </button>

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
                : replyCount === 0
                  ? 'Reply'
                  : `${replyCount} ${replyCount === 1 ? 'reply' : 'replies'}`
            }
            className={`${pill} hit-44 ${dark ? '' : ''}`}
          >
            <MessageCircle className="h-[22px] w-[22px]" strokeWidth={2} aria-hidden="true" />
            {replyCount === 0 && zeroReplyLabel ? (
              zeroReplyLabel
            ) : replyCount > 0 ? (
              formatCompactCount(replyCount)
            ) : null}
          </button>
        ) : null}

        <button
          type="button"
          /* Two different jobs, and the button says which one it is doing. With a sheet
             to open it is row 92's reshare affordance; without one it is still the
             device-local mark, and its label must not promise a reshare it cannot make. */
          aria-label={
            onReshare
              ? reshareCount > 0
                ? `Reshare this post, reshared ${reshareCount} times`
                : 'Reshare or quote this post'
              : reposted
                ? 'Remove reshare mark on this device'
                : 'Mark for resharing on this device'
          }
          aria-pressed={onReshare ? undefined : reposted}
          onClick={() => {
            haptic('light');
            if (onReshare) {
              onReshare();
              return;
            }
            try {
              const next = toggleRepost();
              onToast?.(next ? 'Marked for resharing on this device. Use Share to send it.' : 'Reshare mark removed');
            } catch (error) { onToast?.(error instanceof Error ? error.message : 'Could not update this device.'); }
          }}
          className={`${pill} hit-44 ${markTone}`}
        >
          <Repeat2 className="h-[22px] w-[22px]" strokeWidth={2} aria-hidden="true" />
          {onReshare && reshareCount > 0 ? <span>{formatCompactCount(reshareCount)}</span> : null}
        </button>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          aria-label="Share post"
          onClick={() => {
            haptic('light');
            onShare();
          }}
          className={`${glyph} hit-44`}
        >
          <Upload className="h-[21px] w-[21px]" strokeWidth={2} aria-hidden="true" />
        </button>

        <button
          type="button"
          aria-label={saved ? 'Remove bookmark' : 'Save post'}
          aria-pressed={saved}
          onClick={() => {
            haptic('light');
            try {
              const next = toggleSave();
              onToast?.(next ? 'Saved on this device' : 'Removed from saved on this device');
            } catch (error) { onToast?.(error instanceof Error ? error.message : 'Could not save on this device.'); }
          }}
          className={`${glyph} hit-44 ${markTone}`}
        >
          <Bookmark className={`h-[21px] w-[21px] ${saved ? 'fill-current' : ''}`} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
