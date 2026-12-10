import React from 'react';
import {
  Check,
  Copy,
  Flag,
  Forward,
  Pencil,
  Pin,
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
import { GlassSheet } from '../ui/Glass';
import { normaliseReactions } from './chatMedia';

type MessageReactionEmoji = (typeof MESSAGE_REACTIONS)[number]['emoji'];

export interface MessageActionSheetProps {
  actionSheetMsg: ChatMessage | null;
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
  return (
    <GlassSheet
      open={Boolean(actionSheetMsg && activeChat)}
      onClose={onClose}
      title={
        actionSheetMsg?.senderId === currentUser.uid
          ? 'Your message'
          : actionSheetMsg?.senderName || 'Message'
      }
      subtitle={actionSheetMsg ? getMessageSnippet(actionSheetMsg) : undefined}
    >
      {actionSheetMsg &&
        activeChat &&
        (() => {
          const msg = actionSheetMsg;
          const mine = msg.senderId === currentUser.uid;
          const msgMs = msg.createdAt?.toMillis() ?? 0;
          const canEdit =
            !msg.deletedAt &&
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
              label: copiedMsgId === msg.id ? 'Copied!' : 'Copy text',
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
              label: starred ? 'Remove from saved' : 'Save message',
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

          return (
            <div className="space-y-3">
              {!isDmBlocked && !msg.deletedAt && (
                <div
                  role="toolbar"
                  aria-label="React to message"
                  className="flex items-center justify-between gap-1 rounded-[24px] border border-line bg-surface p-1.5"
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
                        }}
                        title={selected ? `Remove ${label}` : label}
                        aria-label={
                          selected
                            ? `Remove ${label} reaction`
                            : `React with ${label}`
                        }
                        aria-pressed={selected}
                        className={`grid h-11 min-w-11 flex-1 place-items-center rounded-full text-[22px] transition-colors ${
                          selected
                            ? 'bg-brand-soft ring-1 ring-brand/40'
                            : 'hover:bg-sunken'
                        }`}
                      >
                        {emoji}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="space-y-1">
                {rows.map((row) => (
                  <button
                    key={row.key}
                    type="button"
                    disabled={row.disabled}
                    onClick={() => {
                      haptic('light');
                      row.onClick();
                    }}
                    className={`flex min-h-[52px] w-full items-center gap-3.5 rounded-[18px] px-3 text-left text-[15px] font-semibold disabled:opacity-50 ${
                      row.destructive
                        ? 'text-coral-ink hover:bg-coral-soft'
                        : 'text-ink hover:bg-sunken'
                    }`}
                  >
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                        row.destructive
                          ? 'bg-coral-soft text-coral-ink'
                          : 'bg-sunken text-ink-2'
                      }`}
                    >
                      {row.icon}
                    </span>
                    {row.label}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}
    </GlassSheet>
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
