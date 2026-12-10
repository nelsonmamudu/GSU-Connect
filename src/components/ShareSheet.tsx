import React, { useEffect, useRef, useState } from 'react';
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
  /** Named posts only: toggles the device-only reshare mark. */
  onRepost?: () => void;
  reposted?: boolean;
  /** Named posts only: toggles the local bookmark. */
  onSave?: () => void;
  saved?: boolean;
  onToast?: (message: string) => void;
}

/**
 * Final §4.3 Share sheet: recent chat rail (sends a real message via
 * `sendMessage`), then Copy link · Mark for resharing · Save · More… (system share).
 */
const ShareSheetBody: React.FC<ShareSheetProps> = ({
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
  const live = useRef(true);
  const visible = useRef(open);
  visible.current = open;
  const generation = useRef(0);
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => { live.current = true; return () => { live.current = false; generation.current += 1; }; }, []);
  useEffect(() => {
    generation.current += 1; lock.current = false; setBusy(false); setNotice(null);
  }, [open]);
  const recentChats = chats.filter(c => c.isMember !== false).slice(0, 5);
  const payload = shareUrl ? `${shareText} — ${shareUrl}` : shareText;
  const run = async (action: () => Promise<string | undefined>, fallback: string) => {
    if (lock.current || !visible.current) return;
    const version = ++generation.current;
    lock.current = true; setBusy(true); setNotice(null);
    const current = () => live.current && visible.current && version === generation.current;
    try {
      const message = await action();
      if (current()) { onClose(); if (message) onToast?.(message); }
    } catch (error) {
      if (current() && !(error instanceof Error && error.name === 'AbortError')) setNotice(fallback);
    } finally { if (version === generation.current) { lock.current = false; if (live.current) setBusy(false); } }
  };
  const copyLink = () => run(async () => {
    haptic('light'); await navigator.clipboard.writeText(shareUrl || shareText);
    return 'Link copied';
  }, 'Could not copy on this browser. Try More… or check clipboard access.');
  const systemShare = () => run(async () => {
    haptic('light');
    if (navigator.share) { await navigator.share({title:'GSU Connect',text:shareText,url:shareUrl || undefined}); return undefined; }
    await navigator.clipboard.writeText(payload); return 'Copied to share.';
  }, 'Could not share. Try Copy link or choose a chat.');
  const sendToChat = (chat: ChatThread) => run(async () => {
    haptic('light'); await sendMessage(chat.id, currentUser, `${shareText}\n${shareUrl}`.trim());
    return `Sent to ${chat.name}`;
  }, 'Could not send to that chat. Try again.');
  const localToggle = (action: () => void, message: string) => {
    if (lock.current) return;
    try { action(); onClose(); onToast?.(message); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Could not save on this device.'); }
  };

  return (
    <GlassSheet open={open} onClose={() => { if (!lock.current) onClose(); }} title="Share">
      <div className="space-y-3.5 pt-0.5" aria-busy={busy}>
        <p className="text-[13px] leading-snug text-ink-2">Send a real message to a chat, copy a link, or use your device’s share menu. {(onSave || onRepost) && 'Saved posts and reshare marks stay on this device.'}</p>
        {busy && <p role="status" className="text-[14px] font-semibold text-ink-2">Sharing… Please wait.</p>}
        {notice && <p role="alert" className="rounded-[14px] bg-danger-bg p-3 text-[14px] text-danger">{notice}</p>}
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
                disabled={busy}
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
          <ListRow disabled={busy} icon={Link2} tone="blue" title="Copy link" onClick={() => void copyLink()} />
          {onRepost && (
            <ListRow
              icon={Repeat2}
              tone="green"
              disabled={busy}
              title={reposted ? 'Remove reshare mark' : 'Mark for resharing'}
              onClick={() => {
                localToggle(onRepost, reposted ? 'Reshare mark removed' : 'Marked for resharing on this device. Use Share to send it.');
              }}
            />
          )}
          {onSave && (
            <ListRow
              icon={Bookmark}
              tone="gold"
              disabled={busy}
              title={saved ? 'Remove from saved' : 'Save on this device'}
              onClick={() => {
                localToggle(onSave, saved ? 'Removed from saved on this device' : 'Saved on this device');
              }}
            />
          )}
          <ListRow disabled={busy} icon={MoreHorizontal} tone="gray" title="More…" onClick={() => void systemShare()} />
        </ListGroup>
      </div>
    </GlassSheet>
  );
};

export const ShareSheet: React.FC<ShareSheetProps> = props => <ShareSheetBody key={`${props.currentUser.uid}:${props.shareUrl}:${props.shareText}`} {...props} />;
