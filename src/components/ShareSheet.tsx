import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, Link2, MessageCircle, MoreHorizontal, Repeat2, Users } from 'lucide-react';
import type { AppUser, ChatThread } from '../types';
import { resolveProfilesByIds, sendMessage } from '../services/supabaseService';
import { GlassSheet } from './ui/Glass';
import { IconTile, type IconTileTone } from './ui/IconTile';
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
  const recentChats = useMemo(
    () => (chats || []).filter((c) => c.isMember !== false).slice(0, 5),
    [chats],
  );

  /**
   * DM rows store no name — `chat.name` is null and used to render the literal
   * placeholder "GSU Chat", so two different people showed up under the same
   * label. Resolve the other participant and title the tile with their name.
   */
  const [peerNames, setPeerNames] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!open) return;
    const ids = recentChats
      .filter((c) => c.type === 'dm')
      .map((c) => c.participantIds.find((id) => id !== currentUser.uid))
      .filter((id): id is string => Boolean(id));
    if (ids.length === 0) return;
    let alive = true;
    resolveProfilesByIds(ids)
      .then((resolved) => {
        if (!alive) return;
        const next: Record<string, string> = {};
        Object.values(resolved).forEach((u) => {
          if (u?.uid && u.fullName) next[u.uid] = u.fullName;
        });
        if (Object.keys(next).length) setPeerNames((prev) => ({ ...prev, ...next }));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [open, recentChats, currentUser.uid]);

  const titleFor = (chat: ChatThread) => {
    if (chat.type === 'dm') {
      const peerId = chat.participantIds.find((id) => id !== currentUser.uid);
      const peer = peerId ? peerNames[peerId] : undefined;
      if (peer) return peer;
      return 'Direct message';
    }
    return chat.name || chat.department || 'Group chat';
  };

  /**
   * Every chat used to draw the same speech bubble, so a rail of five rooms —
   * three of them called "GSU Chat …" — was impossible to tell apart and easy
   * to send to the wrong one. Derive a stable tone per chat instead.
   */
  const railTones: IconTileTone[] = ['green', 'blue', 'purple', 'teal', 'orange'];
  const toneFor = (chat: ChatThread) => {
    let hash = 0;
    for (let i = 0; i < chat.id.length; i += 1) hash = (hash * 31 + chat.id.charCodeAt(i)) % 997;
    return railTones[hash % railTones.length];
  };
  const labelFor = (chat: ChatThread) => {
    const name = titleFor(chat);
    // Two-word clip keeps the rail tidy, but only when the first words already
    // identify the room — "200L Environmental" reads, "GSU Chat" does not.
    const short = name.split(' ').slice(0, 2).join(' ');
    return short.length <= 16 ? short : short.slice(0, 16).trim();
  };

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
      onToast?.(`Sent to ${titleFor(chat)}`);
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
                aria-label={`Send to ${titleFor(chat)}`}
              >
                <IconTile
                  icon={chat.type === 'dm' ? MessageCircle : Users}
                  tone={toneFor(chat)}
                  size="lg"
                  className="!h-14 !w-14 !rounded-[18px]"
                />
                <span className="w-full truncate text-center text-[12px] font-medium text-ink">
                  {labelFor(chat)}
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
