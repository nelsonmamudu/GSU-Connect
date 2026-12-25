import React, { Suspense, useEffect, useLayoutEffect, useState } from 'react';
import {
  Check,
  Copy,
  Flag,
  Forward,
  Info,
  Pencil,
  Pin,
  Plus,
  PinOff,
  Reply,
  Star,
  Trash2,
} from 'lucide-react';
import {
  type AppUser,
  type ChatMessage,
  type ChatThread,
  DELETED_MESSAGE_PLACEHOLDER,
  isAdminUser,
  MESSAGE_EDIT_WINDOW_MS,
  MESSAGE_REACTIONS,
} from '../../types';
import { haptic } from '../../lib/haptics';
import { lazyChunk } from '../../lib/lazyChunk';
import { GlassSheet } from '../ui/Glass';
import { AnchoredActions } from '../ui/AnchoredActions';
import { normaliseReactions } from './chatMedia';
import { REACTION_EMOJI_URLS } from '../../lib/reactionEmojiAssets';

const EmojiPickerSheet = lazyChunk(() => import('./EmojiPickerSheet'), 'cover');
type MessageReactionEmoji = string;

/** Inside a Suspense boundary this runs once the lazy sibling has arrived. */
function OnMount({ run }: { run: () => void }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(run, []);
  return null;
}

export interface MessageActionSheetProps {
  actionSheetMsg: ChatMessage | null;
  anchor: HTMLElement | null;
  onMessageInfo: (msg: ChatMessage) => void;
  onDeleteForMe: (msg: ChatMessage) => void;
  activeChat: ChatThread | null;
  currentUser: AppUser;
  pendingMessageIds: Set<string>;
  isDmBlocked: boolean;
  starredIdSet: Set<string>;
  copiedMsgId: string | null;
  starringMsgId: string | null;
  pinningMsgBusy: boolean;
  getMessageSnippet: (msg: ChatMessage) => string;
  onClose: () => void;
  onStartReply: (msg: ChatMessage) => void;
  onStartForward: (msg: ChatMessage) => void;
  onCopyText: (msg: ChatMessage) => void;
  onToggleStar: (msg: ChatMessage) => void;
  onTogglePinInGroup: (msg: ChatMessage) => void;
  onStartEdit: (msg: ChatMessage) => void;
  onReport: (msg: ChatMessage) => void;
  onRequestDelete: (msg: ChatMessage) => void;
  onToggleReaction: (msgId: string, emoji: MessageReactionEmoji) => void;
}

export const MessageActionSheet: React.FC<MessageActionSheetProps> = ({
  actionSheetMsg,
  anchor,
  onMessageInfo,
  onDeleteForMe,
  activeChat,
  currentUser,
  pendingMessageIds,
  isDmBlocked,
  starredIdSet,
  copiedMsgId,
  starringMsgId,
  pinningMsgBusy,
  getMessageSnippet,
  onClose,
  onStartReply,
  onStartForward,
  onCopyText,
  onToggleStar,
  onTogglePinInGroup,
  onStartEdit,
  onReport,
  onRequestDelete,
  onToggleReaction,
}) => {
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [emojiPickerMounted, setEmojiPickerMounted] = useState(false);
  const [emojiPickerReady, setEmojiPickerReady] = useState(false);
  useEffect(() => {
    if (!actionSheetMsg) {
      setEmojiPickerOpen(false);
      setEmojiPickerMounted(false);
      setEmojiPickerReady(false);
    }
  }, [actionSheetMsg]);

  return (
    <>
    <AnchoredActions
      // One overlay at a time: the menu sits above every sheet, so leaving it up
      // hid the emoji picker behind it. It stays until the picker has downloaded,
      // and comes back when the picker is closed.
      open={Boolean(actionSheetMsg && activeChat) && !(emojiPickerOpen && emojiPickerReady)}
      onClose={onClose}
      anchor={anchor}
      label="Message actions"
    >
      {actionSheetMsg &&
        activeChat &&
        (() => {
          const msg = actionSheetMsg;
          const mine = msg.senderId === currentUser.uid;
          const msgMs = msg.createdAt?.toMillis() ?? 0;
          const canEdit =
            !msg.deletedAt &&
            !isDmBlocked &&
            !pendingMessageIds.has(msg.id) &&
            mine &&
            (!msg.messageType || msg.messageType === 'text') &&
            msgMs > 0 &&
            Date.now() - msgMs <= MESSAGE_EDIT_WINDOW_MS;
          const canDelete =
            !msg.deletedAt &&
            !pendingMessageIds.has(msg.id) &&
            !isDmBlocked &&
            (mine || isAdminUser(currentUser));
          const canPin =
            !msg.deletedAt &&
            !pendingMessageIds.has(msg.id) &&
            activeChat.type !== 'dm' &&
            (isAdminUser(currentUser) ||
              currentUser.role === 'class_rep' ||
              currentUser.role === 'lecturer');
          const pinnedInGroup =
            activeChat.type !== 'dm' && activeChat.pinnedMessageId === msg.id;
          const starred = starredIdSet.has(msg.id);
          const myReaction =
            normaliseReactions(msg.reactions, currentUser.uid)[currentUser.uid] ||
            null;
          const rows: {
            key: string;
            label: string;
            icon: React.ReactNode;
            onClick: () => void;
            destructive?: boolean;
            disabled?: boolean;
          }[] = [];

          if (!isDmBlocked && !msg.deletedAt) {
            rows.push({
              key: 'reply',
              label: 'Reply',
              icon: <Reply className="h-[18px] w-[18px]" aria-hidden="true" />,
              onClick: () => onStartReply(msg),
            });
          }
          // Forward sits right after Reply, where WhatsApp and Telegram put it.
          // Only text travels: a voice note or file cannot be re-sent as a
          // bubble without its media, so offering it would be a broken promise.
          if (msg.text && !msg.deletedAt && !pendingMessageIds.has(msg.id)) {
            rows.push({
              key: 'forward',
              label: 'Forward',
              icon: <Forward className="h-[18px] w-[18px]" aria-hidden="true" />,
              onClick: () => {
                onClose();
                onStartForward(msg);
              },
            });
          }
          if (msg.text && !msg.deletedAt) {
            rows.push({
              key: 'copy',
              label: copiedMsgId === msg.id ? 'Copied' : 'Copy',
              icon:
                copiedMsgId === msg.id ? (
                  <Check className="h-[18px] w-[18px]" aria-hidden="true" />
                ) : (
                  <Copy className="h-[18px] w-[18px]" aria-hidden="true" />
                ),
              onClick: () => {
                onCopyText(msg);
                onClose();
              },
            });
          }
          if (!msg.isViewOnce && !msg.deletedAt) {
            rows.push({
              key: 'star',
              label: starred ? 'Unstar' : 'Star',
              disabled: starringMsgId === msg.id,
              icon: (
                <Star
                  className={`h-[18px] w-[18px] ${starred ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
              ),
              onClick: () => onToggleStar(msg),
            });
          }
          if (canPin) {
            rows.push({
              key: 'pin',
              label: pinnedInGroup ? 'Unpin from group' : 'Pin to group',
              disabled: pinningMsgBusy,
              icon: pinnedInGroup ? (
                <PinOff className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Pin className="h-[18px] w-[18px]" aria-hidden="true" />
              ),
              onClick: () => onTogglePinInGroup(msg),
            });
          }
          if (canEdit) {
            rows.push({
              key: 'edit',
              label: 'Edit message',
              icon: <Pencil className="h-[18px] w-[18px]" aria-hidden="true" />,
              onClick: () => onStartEdit(msg),
            });
          }
          if (!mine && !msg.deletedAt) {
            rows.push({
              key: 'report',
              label: 'Report message',
              icon: <Flag className="h-[18px] w-[18px]" aria-hidden="true" />,
              onClick: () => {
                onClose();
                onReport(msg);
              },
            });
          }
          if (canDelete) {
            rows.push({
              key: 'delete',
              label: 'Delete for everyone',
              destructive: true,
              icon: <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />,
              onClick: () => {
                onClose();
                onRequestDelete(msg);
              },
            });
          }

          rows.push({key:'info',label:'Message info',icon:<Info className="h-[18px] w-[18px]" aria-hidden="true" />,onClick:()=>{onClose();onMessageInfo(msg);}});
          if (!pendingMessageIds.has(msg.id)) rows.push({key:'delete-for-me',label:'Delete',destructive:true,icon:<Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />,onClick:()=>{onClose();onDeleteForMe(msg);}});
          const order = ['reply','copy','star','forward','info','delete-for-me','pin','edit','report','delete'];
          rows.sort((a,b)=>order.indexOf(a.key)-order.indexOf(b.key));

          return (
            <div className="flex flex-col gap-2">
              {!isDmBlocked && !msg.deletedAt && (
                <div
                  role="group"
                  aria-label="React to message"
                  className="gx-emoji-pop glass-pop flex w-full flex-wrap items-center justify-between rounded-[26px] p-1.5 text-ink"
                >
                  {MESSAGE_REACTIONS.map(({ emoji, label }) => {
                    const selected = myReaction === emoji;
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          haptic('light');
                          onToggleReaction(msg.id, emoji);
                          onClose();
                        }}
                        onFocus={(event) => event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })}
                        title={selected ? `Remove ${label}` : label}
                        aria-label={
                          selected
                            ? `Remove ${label} reaction`
                            : `React with ${label}`
                        }
                        aria-pressed={selected}
                        className={`grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors ${
                          selected
                            ? 'bg-brand-soft ring-1 ring-brand/40'
                            : 'hover:bg-sunken'
                        }`}
                      >
                        <img src={REACTION_EMOJI_URLS[emoji]} alt="" aria-hidden="true" className="h-7 w-7 object-contain" />
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    aria-label="More reactions"
                    title="More reactions"
                    onClick={() => {
                      haptic('light');
                      setEmojiPickerMounted(true);
                      setEmojiPickerOpen(true);
                    }}
                    className="ml-auto grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 transition-colors hover:bg-sunken"
                  >
                    <Plus className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              )}

              <div role="group" aria-label="Message actions" className={`glass-pop w-[250px] max-w-full overflow-hidden rounded-[20px] ${mine ? 'self-end' : 'self-start'}`}>
                {rows.map((row) => (
                  <button
                    key={row.key}
                    type="button"
                    disabled={row.disabled}
                    onClick={() => {
                      haptic('light');
                      row.onClick();
                    }}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-4 border-b border-line px-4 py-3 text-left text-[17px] leading-[1.2] last:border-b-0 disabled:opacity-50 ${
                      row.destructive
                        ? 'text-coral-ink hover:bg-coral-soft'
                        : 'text-ink hover:bg-sunken'
                    }`}
                  >
                    <span className="min-w-0 flex-1 break-words">{row.label}</span>
                    <span aria-hidden="true" className="shrink-0">{row.icon}</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })()}
    </AnchoredActions>
    {emojiPickerMounted && actionSheetMsg && !isDmBlocked && !actionSheetMsg.deletedAt && (
      <Suspense fallback={null}>
        <EmojiPickerSheet
          open={emojiPickerOpen}
          onClose={() => setEmojiPickerOpen(false)}
          onSelect={(emoji) => {
            onToggleReaction(actionSheetMsg.id, emoji);
            setEmojiPickerOpen(false);
            onClose();
          }}
        />
        <OnMount run={() => setEmojiPickerReady(true)} />
      </Suspense>
    )}
    </>
  );
};

export interface DeleteMessageSheetProps {
  confirmDeleteMsg: ChatMessage;
  chatDisplayTitle: string;
  currentUserUid: string;
  messageSnippet: string;
  deletingMsgBusy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const DeleteMessageSheet: React.FC<DeleteMessageSheetProps> = ({
  confirmDeleteMsg,
  chatDisplayTitle,
  currentUserUid,
  messageSnippet,
  deletingMsgBusy,
  onConfirm,
  onClose,
}) => {
  return (
    <GlassSheet
      open={Boolean(confirmDeleteMsg)}
      onClose={onClose}
      title="Delete for everyone?"
      subtitle={`Removes this message for everyone in ${chatDisplayTitle}`}
      footer={
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] flex-1 rounded-full border border-line bg-surface text-[15px] font-semibold text-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deletingMsgBusy}
            onClick={onConfirm}
            className="min-h-[48px] flex-1 rounded-full bg-coral-fill text-[15px] font-bold text-white disabled:opacity-60"
          >
            {deletingMsgBusy ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        <p className="text-[14px] leading-relaxed text-ink-2">
          The content is permanently replaced with &ldquo;
          {DELETED_MESSAGE_PLACEHOLDER}&rdquo;.
        </p>
        <div className="rounded-[20px] border border-line bg-sunken p-3.5">
          <p className="text-[13px] font-bold text-ink">
            {confirmDeleteMsg.senderId === currentUserUid
              ? 'You'
              : confirmDeleteMsg.senderName}
          </p>
          <p className="mt-1 line-clamp-3 break-words text-[14px] text-ink-2">
            {messageSnippet}
          </p>
        </div>
      </div>
    </GlassSheet>
  );
};
