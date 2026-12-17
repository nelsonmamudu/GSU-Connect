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

  return (
    <div
      className={`${zipPulse ? 'flex w-full max-w-[320px] items-center justify-between gap-0' : '-mx-1 flex items-center justify-between gap-0.5 pt-1'} ${dark ? 'text-white/75' : 'text-ink-2'}`}
      style={zipPulse ? { padding: '8px 0 4px 54px' } : undefined}
    >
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
          className={`gx-post-action gx-press inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-full px-2.5 ${zipPulse ? 'text-[14px]' : 'text-[13px]'} tabular-nums ${idle}`}
        >
          <MessageCircle className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
          {replyCount === 0 && zeroReplyLabel ? (
            <span className="text-[14px] font-semibold">{zeroReplyLabel}</span>
          ) : replyCount > 0 ? (
            <span>{formatCompactCount(replyCount)}</span>
          ) : null}
        </button>
      ) : null}

      <button
        type="button"
        aria-label={reposted ? 'Remove reshare mark on this device' : 'Mark for resharing on this device'}
        aria-pressed={reposted}
        onClick={() => {
          haptic('light');
          try {
            const next = toggleRepost();
            onToast?.(next ? 'Marked for resharing on this device. Use Share to send it.' : 'Reshare mark removed');
          } catch (error) { onToast?.(error instanceof Error ? error.message : 'Could not update this device.'); }
        }}
        className={`gx-post-action gx-press inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-full px-2.5 text-[13px] tabular-nums ${
          reposted ? (dark ? 'bg-white/10 text-[#4be0a0]' : 'bg-tint-bg text-brand') : idle
        }`}
      >
        <Repeat2 className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
      </button>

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
        className={`gx-post-action gx-press inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-full px-2.5 ${zipPulse ? 'text-[14px]' : 'text-[13px]'} tabular-nums disabled:opacity-60 ${
          liked ? (dark ? 'bg-white/10 text-[#ff8fa8]' : zipPulse ? 'text-[#ff2d55]' : 'text-pink-ink hover:bg-pink-soft') : idle
        }`}
      >
        <span ref={likeIconRef} className="inline-flex">
          <Heart
            className={`h-5 w-5 ${liked ? zipPulse ? 'fill-[#ff2d55] text-[#ff2d55]' : 'fill-[var(--pink)] text-[var(--pink)]' : ''}`}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </span>
        {likeCount > 0 ? <span>{formatCompactCount(likeCount)}</span> : null}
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
        className={`gx-post-action gx-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-2.5 ${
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
        className={`gx-post-action gx-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-2.5 ${idle}`}
      >
        <Upload className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
      </button>
    </div>
  );
};
