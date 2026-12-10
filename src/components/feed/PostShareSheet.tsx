import React from 'react';
import type { AppUser, CampusConfession, ChatThread } from '../../types';
import { usePostEngagement } from '../../lib/postEngagement';
import { haptic } from '../../lib/haptics';
import { WEB_APP_ORIGIN } from '../../lib/platform';
import { ShareSheet } from '../ShareSheet';

export interface PostShareSheetProps {
  post: CampusConfession | null;
  currentUser: AppUser;
  chats?: ChatThread[];
  onClose: () => void;
  onToast?: (message: string) => void;
}

/**
 * Final §4.3 Share sheet bound to a Pulse post: sends to recent chats,
 * Copy link, Repost / Save (named posts only — whispers never leave Pulse
 * as attributed reposts), and More… (native share / clipboard fallback).
 */
export const PostShareSheet: React.FC<PostShareSheetProps> = ({
  post,
  currentUser,
  chats = [],
  onClose,
  onToast,
}) => {
  const { saved, reposted, toggleSave, toggleRepost } = usePostEngagement(
    currentUser.uid,
    post?.id ?? '',
  );
  if (!post) return null;
  const isNamed = post.postAs === 'named';
  const excerpt = (post.poll?.question || post.text || 'A post from campus').slice(0, 120);
  const shareText = isNamed ? excerpt : 'A whisper from GSU Connect Pulse';

  return (
    <ShareSheet
      key={`${currentUser.uid}:${post.id}`}
      open
      onClose={onClose}
      currentUser={currentUser}
      shareText={shareText}
      shareUrl={`${WEB_APP_ORIGIN}/?post=${post.id}`}
      chats={chats}
      saved={saved}
      reposted={reposted}
      onSave={
        isNamed
          ? () => {
              haptic('light');
              toggleSave();
            }
          : undefined
      }
      onRepost={
        isNamed
          ? () => {
              haptic('light');
              toggleRepost();
            }
          : undefined
      }
      onToast={onToast}
    />
  );
};
