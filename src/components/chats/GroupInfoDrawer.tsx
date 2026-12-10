import React from 'react';
import { roomInitials } from '../ChatsView';
import {
  Archive,
  Bell,
  BellOff,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Image as ImageIcon,
  Link2,
  MessageSquare,
  Pin,
  Search,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import {
  downloadChatDocument,
  getSignedChatFileUrl,
} from '../../services/supabaseService';
import {
  type AppUser,
  canViewMemberIdNumber,
  type ChatMessage,
  type ChatThread,
  formatCompactLevelLabel,
  formatFileSize,
  formatShortTime,
  getFileTypeBadge,
  type StarredMessage,
} from '../../types';
import { type PreviewFileTarget } from '../FilePreviewModal';
import { RoleBadge } from '../RoleBadge';
import { UserAvatar } from '../UserAvatar';
import { VoiceNotePlayer } from '../VoiceNotePlayer';
import { haptic } from '../../lib/haptics';
import { getFilePreviewKind } from '../../utils/fileHelpers';
import { SignedChatImage } from './chatMedia';

export interface GroupInfoMemberEntry {
  uid: string;
  fullName: string;
  department: string;
  level: string;
  role: AppUser['role'];
  idNumber: string;
  online: boolean;
  userObj?: AppUser;
  isAlumni?: boolean;
}

export interface GroupHubData {
  mediaImages: ChatMessage[];
  voiceNotes: ChatMessage[];
  docs: ChatMessage[];
  links: {
    url: string;
    msgId: string;
    senderName: string;
    createdAt: ChatMessage['createdAt'];
  }[];
}

export interface GroupInfoDrawerProps {
  activeChat: ChatThread;
  currentUser: AppUser;
  displayTitle: string;
  subtitle: string;
  groupInfoTab: 'members' | 'media' | 'settings';
  onTabChange: (tab: 'members' | 'media' | 'settings') => void;
  groupMemberQuery: string;
  onMemberQueryChange: (query: string) => void;
  groupInfoMembers: GroupInfoMemberEntry[];
  activeGroupOnlineCount: number;
  groupInfoDmBusyUid: string | null;
  groupHubData: GroupHubData;
  isMuted: boolean;
  isPinned: boolean;
  starredMessages: StarredMessage[];
  onClose: () => void;
  onStartSearch: () => void;
  onToggleMute: () => void;
  onTogglePin: () => void;
  onOpenStarred: () => void;
  onArchiveChat: () => void;
  onOpenUserProfile: (uid: string) => void;
  onMessageGroupMember: (uid: string, member: GroupInfoMemberEntry) => void;
  onOpenLightbox: (image: { src: string; fileName: string; caption?: string }) => void;
  onPreviewFile: (file: PreviewFileTarget) => void;
  onScrollToMessage: (msgId: string) => void;
  onError: (msg: string) => void;
}

export const GroupInfoDrawer: React.FC<GroupInfoDrawerProps> = ({
  activeChat,
  currentUser,
  displayTitle,
  subtitle,
  groupInfoTab,
  onTabChange,
  groupMemberQuery,
  onMemberQueryChange,
  groupInfoMembers,
  activeGroupOnlineCount,
  groupInfoDmBusyUid,
  groupHubData,
  isMuted,
  isPinned,
  starredMessages,
  onClose,
  onStartSearch,
  onToggleMute,
  onTogglePin,
  onOpenStarred,
  onArchiveChat,
  onOpenUserProfile,
  onMessageGroupMember,
  onOpenLightbox,
  onPreviewFile,
  onScrollToMessage,
  onError,
}) => {
  const initials = roomInitials(displayTitle);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Group info and shared media hub"
      onClick={onClose}
      className="scrim flex justify-end"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-bg xl:border-l xl:border-line/60"
      >
        <div className="glass-bar sticky top-0 z-10 flex min-h-[56px] shrink-0 items-center gap-2 px-2.5 pt-[env(safe-area-inset-top,0px)]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close group info"
            className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full"
          >
            <span className="glass grid h-[42px] w-[42px] place-items-center rounded-full text-brand">
              <ChevronLeft className="h-[22px] w-[22px]" aria-hidden="true" />
            </span>
          </button>
          <span className="min-w-0 flex-1 truncate text-[17px] font-semibold text-ink">
            Group info
          </span>
        </div>

        <section className="px-5 pb-5 pt-3 text-center">
          {/* Prototype chat info: the hero wears the room's initials, the same
              mark the rail and the thread header carry, so the screen still
              names the room with the icon out of view. */}
          <span className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-[linear-gradient(150deg,#12694A,var(--brand-deep))] text-[30px] font-bold tracking-[-0.02em] text-white shadow-[0_12px_28px_rgba(11,61,46,0.3)]">
            {initials || <Users className="h-10 w-10" aria-hidden="true" />}
          </span>
          <h3 className="mt-3 break-words text-[22px] font-bold leading-tight text-ink">
            {displayTitle}
          </h3>
          <p className="mt-1 text-[14px] text-ink-2">
            {activeChat.type === 'department' ? 'Class room' : 'Group'} · {groupInfoMembers.length}{' '}
            {groupInfoMembers.length === 1 ? 'member' : 'members'}
            {activeGroupOnlineCount > 0 ? ` · ${activeGroupOnlineCount} online` : ''}
          </p>
          {subtitle !== 'Group' && (
            <p className="mt-1 text-[14px] leading-snug text-ink-2">{subtitle}</p>
          )}

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {[
              {
                key: 'search',
                label: 'Search',
                icon: <Search className="h-5 w-5" aria-hidden="true" />,
                onClick: onStartSearch,
              },
              {
                key: 'mute',
                label: isMuted ? 'Unmute' : 'Mute',
                icon: isMuted ? (
                  <Bell className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <BellOff className="h-5 w-5" aria-hidden="true" />
                ),
                onClick: onToggleMute,
              },
              {
                key: 'pin',
                label: isPinned ? 'Unpin' : 'Pin',
                icon: (
                  <Pin
                    className={`h-5 w-5 ${isPinned ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                ),
                onClick: onTogglePin,
              },
            ].map((action) => (
              <button
                key={action.key}
                type="button"
                onClick={() => {
                  haptic('light');
                  action.onClick();
                }}
                className="gx-press flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-[20px] bg-surface text-[13px] font-semibold text-ink ring-[0.5px] ring-line"
              >
                <span className="text-brand">{action.icon}</span>
                {action.label}
              </button>
            ))}
          </div>
        </section>

        <div
          className="sticky top-[calc(56px+env(safe-area-inset-top,0px))] z-[5] grid grid-cols-3 border-b border-line bg-bg"
          role="tablist"
          aria-label="Group info sections"
        >
          {(
            [
              { id: 'members', label: 'Members' },
              { id: 'media', label: 'Media' },
              { id: 'settings', label: 'Settings' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={groupInfoTab === tab.id}
              onClick={() => {
                haptic('selection');
                onTabChange(tab.id);
              }}
              className={`relative min-h-[48px] text-[15px] font-semibold transition-colors ${
                groupInfoTab === tab.id ? 'text-ink' : 'text-ink-2 hover:text-ink'
              }`}
            >
              {tab.label}
              <span
                aria-hidden="true"
                className={`absolute inset-x-6 bottom-0 h-[3px] rounded-full bg-brand transition-opacity ${
                  groupInfoTab === tab.id ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-3 px-4 pb-[max(32px,env(safe-area-inset-bottom))] pt-4">
          {groupInfoTab === 'members' && (
            <>
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="text-[14px] font-medium text-ink-2">
                  {groupInfoMembers.length}{' '}
                  {groupInfoMembers.length === 1 ? 'member' : 'members'}
                </span>
              </div>
              {groupInfoMembers.length > 6 && (
                <label className="flex min-h-[44px] items-center gap-2.5 rounded-full bg-fill px-4">
                  <Search className="h-4 w-4 shrink-0 text-ink-2" aria-hidden="true" />
                  <input
                    type="search"
                    value={groupMemberQuery}
                    onChange={(e) => onMemberQueryChange(e.target.value)}
                    placeholder="Search members"
                    aria-label="Search group members"
                    className="h-11 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-2"
                  />
                </label>
              )}
              {groupInfoMembers.length === 0 ? (
                <p className="py-8 text-center text-[14px] text-ink-2">Loading members…</p>
              ) : (
                <div className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line">
                  {[...groupInfoMembers]
                    .sort((a, b) =>
                      a.uid === currentUser.uid
                        ? -1
                        : b.uid === currentUser.uid
                          ? 1
                          : Number(b.online) - Number(a.online) ||
                            a.fullName.localeCompare(b.fullName),
                    )
                    .filter((m) => {
                      const q = groupMemberQuery.trim().toLowerCase();
                      return !q || `${m.fullName} ${m.department}`.toLowerCase().includes(q);
                    })
                    .map((member, idx) => {
                      const isMe = member.uid === currentUser.uid;
                      const canInspect = !isMe && Boolean(member.userObj);
                      return (
                        <div
                          key={member.uid}
                          className={`flex min-h-[64px] items-center gap-3 px-3.5 py-2 ${
                            idx > 0 ? 'border-t border-line/60' : ''
                          }`}
                        >
                          <button
                            type="button"
                            disabled={!canInspect}
                            onClick={() => canInspect && onOpenUserProfile(member.uid)}
                            className="flex min-h-[48px] min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-default"
                            aria-label={isMe ? 'You' : `View ${member.fullName}'s profile`}
                          >
                            <span className="relative shrink-0">
                              <UserAvatar
                                name={member.fullName}
                                photoURL={member.userObj?.photoURL}
                                avatarId={member.userObj?.avatarId}
                                size="md"
                                roundedClass="rounded-full"
                              />
                              {member.online && (
                                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-brand-fill ring-2 ring-surface" />
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex min-w-0 items-center gap-1.5">
                                <span className="truncate text-[16px] font-semibold text-ink">
                                  {isMe ? 'You' : member.fullName}
                                </span>
                                <RoleBadge role={member.role} showStudent={false} />
                              </span>
                              <span className="mt-0.5 block truncate text-[13px] text-ink-2">
                                {member.online ? (
                                  <span className="font-medium text-brand">Online</span>
                                ) : (
                                  `${member.department} · ${formatCompactLevelLabel(
                                    member.level,
                                    member.isAlumni || member.userObj?.is_alumni,
                                  )}`
                                )}
                                {canViewMemberIdNumber(currentUser, member.uid) &&
                                  member.idNumber && (
                                    <span className="font-mono"> · {member.idNumber}</span>
                                  )}
                              </span>
                            </span>
                          </button>
                          {!isMe && (
                            <button
                              type="button"
                              disabled={groupInfoDmBusyUid === member.uid}
                              onClick={() => onMessageGroupMember(member.uid, member)}
                              aria-label={`Message ${member.fullName}`}
                              className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-fill text-brand disabled:opacity-50"
                            >
                              <MessageSquare className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                </div>
              )}
            </>
          )}

          {groupInfoTab === 'media' && (
            <div className="space-y-6">
              <section aria-label="Photos and voice notes" className="space-y-2.5">
                <h4 className="px-1 text-[13px] font-semibold uppercase tracking-[0.05em] text-ink-2">
                  Photos &amp; voice notes (
                  {groupHubData.mediaImages.length + groupHubData.voiceNotes.length})
                </h4>
                {groupHubData.mediaImages.length === 0 &&
                groupHubData.voiceNotes.length === 0 ? (
                  <div className="space-y-2 py-10 text-center">
                    <ImageIcon className="mx-auto h-7 w-7 text-ink-3" />
                    <p className="text-xs text-ink-muted">
                      No shared photos or voice notes in this chat yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {groupHubData.mediaImages.length > 0 && (
                      <div className="grid grid-cols-3 gap-2">
                        {groupHubData.mediaImages.map((imgMsg) => (
                          <button
                            key={imgMsg.id}
                            type="button"
                            onClick={() =>
                              onOpenLightbox({
                                src: imgMsg.mediaData!,
                                fileName: imgMsg.fileName || 'gsu-photo.jpg',
                                caption:
                                  imgMsg.text && imgMsg.text !== `Photo: ${imgMsg.fileName}`
                                    ? imgMsg.text
                                    : undefined,
                              })
                            }
                            className="aspect-square cursor-pointer overflow-hidden rounded-xl border border-line/80 bg-sunken transition-opacity hover:opacity-90 dark:border-line"
                          >
                            <SignedChatImage
                              src={imgMsg.mediaData!}
                              alt={imgMsg.fileName || 'Shared photo'}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}

                    {groupHubData.voiceNotes.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-[12px] font-bold uppercase tracking-wider text-ink-muted">
                          Voice Notes ({groupHubData.voiceNotes.length})
                        </p>
                        {groupHubData.voiceNotes.map((vMsg) => (
                          <div
                            key={vMsg.id}
                            className="space-y-1 rounded-2xl border border-line/70 bg-sunken p-2.5 dark:border-line/80"
                          >
                            <div className="flex items-center justify-between text-[12px] text-ink-muted">
                              <span className="font-semibold text-ink-soft">
                                {vMsg.senderId === currentUser.uid ? 'You' : vMsg.senderName}
                              </span>
                              <span>{formatShortTime(vMsg.createdAt)}</span>
                            </div>
                            <VoiceNotePlayer
                              src={vMsg.audioData!}
                              durationSec={vMsg.audioDurationSec}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
              <section aria-label="Documents" className="space-y-2.5">
                <h4 className="px-1 text-[13px] font-semibold uppercase tracking-[0.05em] text-ink-2">
                  Docs ({groupHubData.docs.length})
                </h4>
                {groupHubData.docs.length === 0 ? (
                  <div className="space-y-2 py-10 text-center">
                    <FileText className="mx-auto h-7 w-7 text-ink-3" />
                    <p className="text-xs text-ink-muted">
                      No PDFs, past questions, or handouts shared here yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {groupHubData.docs.map((docMsg) => {
                      const badge = getFileTypeBadge(
                        docMsg.fileName || 'FILE',
                        docMsg.mimeType,
                      );
                      const canPreviewDoc = Boolean(
                        docMsg.mediaData &&
                          getFilePreviewKind(
                            docMsg.mimeType,
                            docMsg.fileName,
                            docMsg.mediaData,
                          ),
                      );
                      return (
                        <div
                          key={docMsg.id}
                          className="flex items-center gap-2.5 rounded-2xl border border-line/80 bg-sunken p-3 dark:border-line"
                        >
                          <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl bg-sky-soft font-mono text-[12px] font-bold text-sky-ink">
                            <FileText className="mb-0.5 h-3.5 w-3.5" />
                            <span>{badge}</span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-ink">
                              {docMsg.fileName || 'Document'}
                            </p>
                            <p className="mt-0.5 truncate text-[12px] text-ink-muted">
                              {formatFileSize(docMsg.fileSizeBytes || 0)} ·{' '}
                              {docMsg.senderId === currentUser.uid ? 'You' : docMsg.senderName}{' '}
                              · {formatShortTime(docMsg.createdAt)}
                            </p>
                          </div>
                          {canPreviewDoc && docMsg.mediaData && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const signedUrl = await getSignedChatFileUrl(
                                    docMsg.mediaData!,
                                  );
                                  onPreviewFile({
                                    fileName: docMsg.fileName || 'Document',
                                    mimeType: docMsg.mimeType,
                                    dataUrl: signedUrl,
                                    subtitle: `${badge} · ${formatFileSize(docMsg.fileSizeBytes || 0)}`,
                                  });
                                } catch (err) {
                                  onError(
                                    err instanceof Error
                                      ? err.message
                                      : 'Unable to preview document.',
                                  );
                                }
                              }}
                              aria-label={`Preview ${docMsg.fileName || 'document'}`}
                              title="Preview file"
                              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sunken text-ink-2 hover:text-ink"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (!docMsg.mediaData) return;
                              downloadChatDocument(
                                docMsg.mediaData,
                                docMsg.fileName || 'document',
                              ).catch((err) => {
                                onError(
                                  err instanceof Error
                                    ? err.message
                                    : 'Unable to download document.',
                                );
                              });
                            }}
                            aria-label={`Download ${docMsg.fileName || 'document'}`}
                            title="Download file"
                            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sunken text-ink-2 hover:text-ink"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
              <section aria-label="Links" className="space-y-2.5">
                <h4 className="px-1 text-[13px] font-semibold uppercase tracking-[0.05em] text-ink-2">
                  Links ({groupHubData.links.length})
                </h4>
                {groupHubData.links.length === 0 ? (
                  <div className="space-y-2 py-10 text-center">
                    <Link2 className="mx-auto h-7 w-7 text-ink-3" />
                    <p className="text-xs text-ink-muted">
                      No web links shared in this conversation yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {groupHubData.links.map((item, idx) => (
                      <div
                        key={`${item.msgId}-${idx}`}
                        className="space-y-1.5 rounded-2xl border border-line/80 bg-sunken p-3 dark:border-line"
                      >
                        <div className="flex items-center justify-between gap-2 text-[12px] text-ink-muted">
                          <span className="truncate font-semibold text-ink-soft">
                            {item.senderName}
                          </span>
                          <span className="shrink-0">{formatShortTime(item.createdAt)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[44px] min-w-0 flex-1 items-center gap-1 truncate text-xs font-medium text-brand hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{item.url}</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onScrollToMessage(item.msgId);
                            }}
                            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full px-2 text-[12px] font-semibold text-ink-body hover:text-brand dark:text-ink-soft"
                          >
                            View msg
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {groupInfoTab === 'settings' && (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line">
                {[
                  {
                    key: 'notify',
                    icon: isMuted ? BellOff : Bell,
                    title: 'Notifications',
                    sub: isMuted ? 'Muted on this account' : 'All messages',
                    onClick: onToggleMute,
                  },
                  {
                    key: 'pin',
                    icon: Pin,
                    title: isPinned ? 'Unpin from top of Chats' : 'Pin to top of Chats',
                    sub: 'Keep this room above your other chats',
                    onClick: onTogglePin,
                  },
                  {
                    key: 'starred',
                    icon: Star,
                    title: 'Starred messages',
                    sub: (() => {
                      const roomStarred = starredMessages.filter(
                        (m) => m.chatId === activeChat.id,
                      ).length;
                      return roomStarred === 0
                        ? 'None saved in this room'
                        : `${roomStarred.toLocaleString('en-GB')} saved in this room`;
                    })(),
                    onClick: onOpenStarred,
                  },
                  {
                    key: 'archive',
                    icon: Archive,
                    title: 'Archive conversation',
                    sub: 'Hide it from Chats until a new message arrives',
                    onClick: onArchiveChat,
                  },
                  ...(activeChat.type === 'department' || activeChat.type === 'general'
                    ? [
                        {
                          key: 'leave-locked',
                          icon: BellOff,
                          title:
                            activeChat.type === 'general'
                              ? 'Campus rooms can’t be left'
                              : 'Class rooms can’t be left',
                          sub: isMuted
                            ? 'Muted on this account · tap to unmute'
                            : 'You’re in this room automatically · tap to mute instead',
                          onClick: onToggleMute,
                        },
                      ]
                    : []),
                ].map((row, idx) => {
                  const RowIcon = row.icon;
                  return (
                    <button
                      key={row.key}
                      type="button"
                      onClick={() => {
                        haptic('light');
                        row.onClick();
                      }}
                      className={`flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-fill/50 ${
                        idx > 0 ? 'border-t border-line/60' : ''
                      }`}
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-fill text-ink-2">
                        <RowIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[16px] font-medium text-ink">
                          {row.title}
                        </span>
                        <span className="mt-0.5 block text-[13px] leading-snug text-ink-2">
                          {row.sub}
                        </span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
              <div className="flex items-start gap-3 rounded-[22px] bg-surface px-4 py-3.5 ring-[0.5px] ring-line">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-tint-bg text-brand">
                  <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-medium text-ink">Privacy</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-ink-2">
                    Only members of this room can read its messages. Long-press a message to
                    report it to campus moderators.
                  </span>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
