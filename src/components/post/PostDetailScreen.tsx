import React from 'react';
import {
  DsChevronLeft as ChevronLeft,
  DsHeart as Heart,
  DsMessage as MessageCircle,
  DsRepeat as Repeat,
  DsSend as Send,
  DsBookmark as Bookmark,
  DsMore as More,
} from '../system/icons';
import type { AppUser, CampusConfession } from '../../types';
import { UserAvatar } from '../UserAvatar';
import { avatarGradientClass } from '../../lib/avatarGradient';
import { formatShortTime } from '../../types';
import { pluralise } from '../../utils/pluralise';
import type { PostReply } from '../../services/campusPhase4';

/**
 * Chapter 05 · Row 113 — Post detail.
 *
 * The full post with engagement summary, reaction faces, threaded comments
 * entry and a reply composer. Back chevron → Home, reactions count → reactions
 * list, comment field → comments sheet, avatar/name → profile, photo → fullscreen.
 *
 * Door: `?ch05=post-detail`
 */
export interface PostDetailScreenProps {
  currentUser: AppUser;
  post: CampusConfession;
  replies: PostReply[];
  onOpenReactions: () => void;
  onOpenComments: () => void;
  onOpenPhoto: () => void;
  onOpenProfile: () => void;
  onReplyCount: (count: number) => void;
}

export const PostDetailScreen: React.FC<PostDetailScreenProps> = ({
  currentUser,
  post,
  replies,
  onOpenReactions,
  onOpenComments,
  onOpenPhoto,
  onOpenProfile,
  onReplyCount,
}) => {
  const isNamed = post.postAs !== 'anonymous';
  const topReplies = replies.filter((r) => !r.parentId).slice(0, 2);
  const totalReplies = replies.length;

  return (
    <div className="ch05-root ch05-post-detail flex flex-1 flex-col bg-surface">
      {/* Nav bar */}
      <div className="flex items-center justify-between px-4 pb-2 pt-[max(8px,env(safe-area-inset-top,0px))]">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('gsu:navigate-home'))}
          aria-label="Home"
          className="gx-press flex min-h-[44px] items-center gap-1 rounded-full text-brand"
        >
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          <span className="text-[17px] font-semibold">Home</span>
        </button>
        <h1 className="text-[17px] font-semibold text-ink">Post</h1>
        <button
          type="button"
          aria-label="More"
          className="gx-press grid h-11 w-11 place-items-center rounded-full text-ink"
        >
          <More className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Author row */}
        <div className="flex items-center gap-2 px-4 pt-2">
          <button type="button" onClick={onOpenProfile} aria-label="Open profile" className="shrink-0 min-h-[44px] min-w-[44px]">
            <UserAvatar
              name={post.authorName || 'GSU Student'}
              size="lg"
              roundedClass="rounded-full ring-2 ring-brand"
              fallbackClassName={avatarGradientClass(post.authorName || post.id)}
            />
          </button>
          <button type="button" onClick={onOpenProfile} className="min-w-0 flex-1 text-left">
            <div className="flex items-center gap-1 text-[15px] font-semibold text-ink">
              <span className="min-w-0 truncate">{post.authorName || 'GSU Student'}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="shrink-0" aria-hidden="true">
                <path d="M12 2l2.4 1.8 3 .1.9 2.9 2.4 1.8-1 2.8 1 2.8-2.4 1.8-.9 2.9-3 .1L12 22l-2.4-1.8-3-.1-.9-2.9L3.3 15.4l1-2.8-1-2.8 2.4-1.8.9-2.9 3-.1L12 2z" fill="#0a84ff" />
                <path d="m8.5 12 2.5 2.5 4.5-5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="truncate text-[12px] text-ink-2">
              {post.authorDepartment || 'Campus'} · 300L
            </div>
            <div className="truncate text-[12px] text-ink-2">
              {formatShortTime(post.createdAt)}
            </div>
          </button>
          <button
            type="button"
            className="gx-press shrink-0 rounded-full bg-tint-bg px-3 py-1.5 text-[13px] font-semibold text-brand"
          >
            Connected
          </button>
        </div>

        {/* Post text */}
        <p className="mt-3 px-4 text-[18px] leading-snug text-ink">
          {post.text}
        </p>

        {/* Photo */}
        {post.mediaUrl && (
          <button
            type="button"
            onClick={onOpenPhoto}
            aria-label="View photo"
            className="mt-3 mx-4 block w-[calc(100%-2rem)] overflow-hidden rounded-[24px]"
          >
            <img
              src={post.mediaUrl}
              alt="Post photo"
              className="aspect-[4/4.2] w-full object-cover"
            />
          </button>
        )}

        {/* Reactions summary */}
        <button
          type="button"
          onClick={onOpenReactions}
          className="mt-3 flex w-[calc(100%-2rem)] items-center gap-2 px-4 text-left"
        >
          <div className="flex -space-x-2">
            {[0, 1, 2].map((n) => (
              <div
                key={n}
                className="grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br from-sky to-brand text-[10px] font-bold text-white ring-2 ring-surface"
                style={{ zIndex: 2 - n }}
              >
                {['S', 'Z', 'C'][n]}
              </div>
            ))}
          </div>
          <span className="text-[14px] text-ink-2">
            <b className="font-semibold text-ink">Sani</b> and 1,199 others reacted
          </span>
        </button>

        {/* Engagement bar */}
        <div className="mt-3 flex items-center justify-between border-y border-line px-4 py-2.5 text-ink-2">
          <div className="flex gap-6">
            <span className="flex items-center gap-1.5 text-pink">
              <Heart className="h-6 w-6" filled aria-hidden="true" />
              1.2k
            </span>
            <button type="button" onClick={onOpenComments} className="flex min-h-[44px] items-center gap-1.5">
              <MessageCircle className="h-6 w-6" aria-hidden="true" />
              {totalReplies}
            </button>
            <span className="flex min-h-[44px] items-center gap-1.5">
              <Repeat className="h-6 w-6" aria-hidden="true" />
              31
            </span>
          </div>
          <div className="flex gap-4">
            <button type="button" aria-label="Share" className="gx-press grid h-11 w-11 place-items-center rounded-full text-ink">
              <Send className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" aria-label="Bookmark" className="gx-press grid h-11 w-11 place-items-center rounded-full text-ink">
              <Bookmark className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Top comments */}
        <div className="mt-3 px-4 text-[15px] font-semibold text-ink">Top comments</div>
        {topReplies.map((reply) => (
          <div key={reply.id} className="mt-3 flex gap-3 px-4">
            <div
              className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full text-[13px] font-bold text-white"
              style={{ background: avatarGradientClass(reply.authorName || reply.id) }}
            >
              {(reply.authorName || '?').charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="rounded-[18px] bg-fill px-3.5 py-2">
                <div className="text-[14px] font-semibold text-ink">{reply.authorName}</div>
                <div className="text-[15px] leading-snug text-ink">{reply.body}</div>
              </div>
              <div className="mt-1 flex gap-4 px-2 text-[12px] font-semibold text-ink-2">
                <span>{formatShortTime(reply.createdAt)}</span>
                <span>Like · {reply.likeCount}</span>
                <span>Reply</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Reply composer */}
      <div className="flex items-center gap-3 border-t border-line bg-surface px-4 pb-[max(34px,env(safe-area-inset-bottom,0px))] pt-3">
        <div
          className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full text-[13px] font-bold text-white"
          style={{ background: avatarGradientClass(currentUser.fullName || currentUser.uid) }}
        >
          {(currentUser.fullName || 'U').charAt(0)}
        </div>
        <div className="flex h-[42px] flex-1 items-center rounded-full bg-fill px-4 text-[16px] text-ink-3">
          Add a comment…
        </div>
      </div>
    </div>
  );
};
