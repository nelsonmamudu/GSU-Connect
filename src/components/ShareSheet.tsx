import React, { useState } from 'react';
import { Bookmark, Link2, MessageCircle, MoreHorizontal, Repeat2, Users } from 'lucide-react';
import type { AppUser, ChatThread } from '../types';
import { sendMessage } from '../services/supabaseService';
import { GlassSheet } from './ui/Glass';
import { IconTile } from './ui/IconTile';
import { ListGroup, ListRow } from './ui/ListGroup';
import { haptic } from '../lib/haptics';

export interface ShareSheetProps {
  open: boolean;
  onClose: () => void;
  currentUser: AppUser;
  shareText: string;
  shareUrl: string;
  chats?: ChatThread[];
  /** Named posts only: toggles the local Pulse repost. */
  onRepost?: () => void;
  reposted?: boolean;
  /** Named posts only: toggles the local bookmark. */
  onSave?: () => void;
  saved?: boolean;
  onToast?: (message: string) => void;
}

/**
 * Final §4.3 Share sheet: recent chat rail (sends a real message via
 * `sendMessage`), then Copy link · Repost to Pulse · Save · More… (system share).
 */
export const ShareSheet: React.FC<ShareSheetProps> = ({
  open,
  onClose,
  currentUser,
  shareText,
  shareUrl,
  chats = [],
  onRepost,
  reposted = false,
  onSave,
  saved = false,
  onToast,
}) => {
  const [busyChatId, setBusyChatId] = useState<string | null>(null);
  const recentChats = chats
    .filter((c) => c.isMember !== false)
    .slice(0, 5);

  const payload = shareUrl ? `${shareText} — ${shareUrl}` : shareText;

  const copyLink = async () => {
    haptic('light');
    try {
      await navigator.clipboard.writeText(shareUrl || shareText);
      onClose();
      onToast?.('Link copied');
    } catch {
      onToast?.('Could not copy on this browser. Use More… to share.');
    }
  };

  const systemShare = async () => {
    haptic('light');
    onClose();
    try {
      if (navigator.share) {
        await navigator.share({ title: 'GSU Connect', text: shareText, url: shareUrl || undefined });
      } else {
        await navigator.clipboard.writeText(payload);
        onToast?.('Copied to share.');
      }
    } catch {
      // Dismissed native share sheet.
    }
  };

  const sendToChat = async (chat: ChatThread) => {
    if (busyChatId) return;
    haptic('light');
    setBusyChatId(chat.id);
    try {
      await sendMessage(chat.id, currentUser, `${shareText}\n${shareUrl}`.trim());
      onClose();
      onToast?.(`Sent to ${chat.name}`);
    } catch {
      onToast?.('Could not send to that chat. Try again.');
    } finally {
      setBusyChatId(null);
    }
  };

  return (
    <GlassSheet open={open} onClose={onClose} title="Share">
      <div className="space-y-3.5 pt-0.5">
        {recentChats.length > 0 && (
          <div
            className="no-scrollbar -mx-5 flex gap-3.5 overflow-x-auto px-5 pb-1"
            role="group"
            aria-label="Send to a chat"
          >
            {recentChats.map((chat) => (
              <button
                key={chat.id}
                type="button"
                disabled={busyChatId !== null}
                onClick={() => void sendToChat(chat)}
                className="gx-press flex min-h-[44px] w-[72px] shrink-0 flex-col items-center gap-1.5 rounded-[14px] py-0.5 disabled:opacity-50"
                aria-label={`Send to ${chat.name}`}
              >
                <IconTile
                  icon={chat.type === 'dm' ? MessageCircle : Users}
                  tone={chat.type === 'dm' ? 'blue' : 'green'}
                  size="lg"
                  className="!h-14 !w-14 !rounded-[18px]"
                />
                <span className="w-full truncate text-center text-[12px] font-medium text-ink">
                  {chat.name.split(' ').slice(0, 2).join(' ')}
                </span>
              </button>
            ))}
          </div>
        )}

        <ListGroup>
          <ListRow icon={Link2} tone="blue" title="Copy link" onClick={() => void copyLink()} />
          {onRepost && (
            <ListRow
              icon={Repeat2}
              tone="green"
              title={reposted ? 'Undo repost' : 'Repost to Pulse'}
              onClick={() => {
                onRepost();
                onClose();
                onToast?.(reposted ? 'Repost removed' : 'Reposted to your connections');
              }}
            />
          )}
          {onSave && (
            <ListRow
              icon={Bookmark}
              tone="gold"
              title={saved ? 'Remove from saved' : 'Save'}
              onClick={() => {
                onSave();
                onClose();
                onToast?.(saved ? 'Removed from saved' : 'Saved');
              }}
            />
          )}
          <ListRow icon={MoreHorizontal} tone="gray" title="More…" onClick={() => void systemShare()} />
        </ListGroup>
      </div>
    </GlassSheet>
  );
};
