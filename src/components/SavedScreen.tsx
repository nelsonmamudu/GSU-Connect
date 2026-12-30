import React, { useMemo, useState } from 'react';
import { Bookmark, Heart, MessageCircle, Star, Trash2 } from 'lucide-react';
import type { AppUser, CampusConfession, StarredMessage } from '../types';
import { formatShortTime } from '../types';
import { readSavedPostIds } from '../lib/postEngagement';
import { serverToggleSavedPost } from '../services/postEngagementService';
import { toggleConfessionUpvote, unstarMessageForUser } from '../services/supabaseService';
import { RoleBadge } from './RoleBadge';
import { UserAvatar } from './UserAvatar';
import { StateBlock } from './ui/StateBlock';
import { Button } from './ui/Button';
import { requestErrorText } from '../lib/requestError';

interface SavedScreenProps {
  currentUser: AppUser;
  posts: CampusConfession[];
  starredMessages: StarredMessage[];
  onOpenPost: (postId: string) => void;
  onJumpToMessage: (chatId: string, messageId: string) => void;
  onBrowseFeed: () => void;
}

export const SavedScreen: React.FC<SavedScreenProps> = ({
  currentUser,
  posts,
  starredMessages,
  onOpenPost,
  onJumpToMessage,
  onBrowseFeed,
}) => {
  const [savedIds, setSavedIds] = useState(() => readSavedPostIds(currentUser.uid));
  const [removedMessages, setRemovedMessages] = useState<Set<string>>(() => new Set());
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set());
  const [busyLike, setBusyLike] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const savedPosts = useMemo(() => posts.filter((post) => savedIds.has(post.id) && post.status === 'approved'), [posts, savedIds]);
  const messages = starredMessages.filter((message) => !removedMessages.has(message.messageId));
  const hasAny = savedPosts.length > 0 || messages.length > 0;

  const removeSavedPost = (postId: string) => {
    void (async () => {
      try {
        await serverToggleSavedPost(currentUser.uid, postId);
        setSavedIds(readSavedPostIds(currentUser.uid));
      } catch (err) {
        setError(requestErrorText(err, 'Could not remove this bookmark. Please try again.'));
      }
    })();
  };

  const toggleLike = async (post: CampusConfession) => {
    if (busyLike) return;
    setBusyLike(post.id);
    const next = new Set(likedIds);
    const wasLiked = post.upvotedByMe || next.has(post.id);
    if (wasLiked) next.delete(post.id); else next.add(post.id);
    setLikedIds(next);
    try {
      await toggleConfessionUpvote(post.id);
    } catch {
      setLikedIds((current) => {
        const reverted = new Set(current);
        if (wasLiked) reverted.add(post.id); else reverted.delete(post.id);
        return reverted;
      });
      setError('Could not update the post reaction. Try again.');
    } finally {
      setBusyLike(null);
    }
  };

  const unstar = async (messageId: string) => {
    if (busyMessage) return;
    setBusyMessage(messageId);
    setError(null);
    try {
      await unstarMessageForUser(currentUser.uid, messageId);
      setRemovedMessages((current) => new Set(current).add(messageId));
    } catch {
      setError('Could not unstar this message. Please try again.');
    } finally {
      setBusyMessage(null);
    }
  };

  if (!hasAny) {
    return <div className="mx-auto w-full max-w-[720px] px-4 pt-5">
      <StateBlock
        kind="empty"
        icon={Bookmark}
        title="Nothing saved yet"
        body="Tap the bookmark on any post, or star a message, to keep it here."
        actionLabel="Browse the feed"
        onAction={onBrowseFeed}
      />
    </div>;
  }

  return (
    <div data-shell-screen="saved" className="mx-auto w-full max-w-[720px] space-y-5 px-4 pb-10 pt-3 min-[1000px]:pb-12">
      {error && <p role="alert" className="rounded-[16px] bg-danger-bg px-4 py-3 text-[14px] text-danger">{error}</p>}
      {savedPosts.length > 0 && <section aria-label="Saved posts">
        <h2 className="mb-2 px-1 text-[14px] font-semibold text-ink-2">Posts</h2>
        <div className="space-y-3">
          {savedPosts.map((post) => {
            const liked = post.upvotedByMe || likedIds.has(post.id);
            return <article key={post.id} className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line">
              <button type="button" onClick={() => onOpenPost(post.id)} className="w-full px-4 pt-4 text-left">
                <div className="flex items-center gap-2.5">
                  <UserAvatar name={post.authorName || 'GSU Student'} size="sm" roundedClass="rounded-full" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[14px] font-semibold text-ink">{post.authorName || 'GSU Student'}</span>
                      <RoleBadge role="student" />
                    </span>
                    <span className="block text-[12px] text-ink-3">{post.authorDepartment || post.category} · {formatShortTime(post.createdAt)}</span>
                  </span>
                </div>
                {post.text && <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-snug text-ink">{post.text}</p>}
                {post.poll && <p className="mt-3 rounded-[14px] bg-fill p-3 text-[14px] font-semibold text-ink">{post.poll.question}</p>}
              </button>
              <div className="flex items-center justify-between px-3 pb-2 pt-1">
                <button type="button" onClick={() => onOpenPost(post.id)} aria-label="Open replies" className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-2.5 text-[13px] text-ink-2"><MessageCircle className="h-5 w-5" aria-hidden="true" /><span>{post.id ? 'Replies' : ''}</span></button>
                <button type="button" disabled={busyLike === post.id} aria-label={liked ? 'Unlike post' : 'Like post'} aria-pressed={liked} onClick={() => void toggleLike(post)} className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-2.5 text-[13px] ${liked ? 'text-[#ff2d55]' : 'text-ink-2'}`}><Heart className={`h-5 w-5 ${liked ? 'fill-current' : ''}`} aria-hidden="true" /><span>{post.upvoteCount + (liked !== post.upvotedByMe ? (liked ? 1 : -1) : 0)}</span></button>
                <button type="button" onClick={() => removeSavedPost(post.id)} aria-label="Remove saved post" className="grid h-11 w-11 place-items-center rounded-full text-brand"><Bookmark className="h-5 w-5 fill-current" aria-hidden="true" /></button>
              </div>
            </article>;
          })}
        </div>
      </section>}
      {messages.length > 0 && <section aria-label="Starred messages">
        <h2 className="mb-2 px-1 text-[14px] font-semibold text-ink-2">Starred messages</h2>
        <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line">
          {messages.map((message) => <article key={message.messageId} className="flex items-start gap-3 px-4 py-3.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold-soft text-gold-ink"><Star className="h-[18px] w-[18px] fill-current" aria-hidden="true" /></span>
            <button type="button" onClick={() => onJumpToMessage(message.chatId, message.messageId)} className="min-w-0 flex-1 text-left">
              <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5"><span className="text-[14px] font-semibold text-ink">{message.senderName}</span><RoleBadge role={message.senderRole} /><span className="text-[12px] text-brand">{message.chatName}</span></span>
              <span className="mt-0.5 block break-words text-[14px] leading-snug text-ink-2">{message.text || message.fileName || message.eventTitle || message.pollQuestion || 'Attachment'}</span>
            </button>
            <button type="button" disabled={busyMessage === message.messageId} onClick={() => void unstar(message.messageId)} aria-label="Remove starred message" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-3"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
          </article>)}
        </div>
      </section>}
      <Button variant="gray" onClick={onBrowseFeed} className="mx-auto flex">Browse the feed</Button>
    </div>
  );
};
