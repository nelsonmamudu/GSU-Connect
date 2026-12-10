import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { topModal, useDialogFocus } from '../../lib/dialogFocus';
import { ListGroup, ListRow } from '../ui/ListGroup';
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
  Settings,
  GraduationCap,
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
  muting?: boolean;
  pinning?: boolean;
  error?: string | null;
  membersLoading?: boolean;
  membersError?: string | null;
  onRetryMembers: () => void;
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
  muting,
  pinning,
  error,
  membersLoading,
  membersError,
  onRetryMembers,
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
  const dialogRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousTab = useRef(groupInfoTab);
  const overviewScroll = useRef(0);
  const goBack = () => groupInfoTab === 'members' ? onClose() : onTabChange('members');
  const closeRef = useRef(goBack);
  closeRef.current = goBack;
  useDialogFocus(true, dialogRef);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && topModal() === dialogRef.current) {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeRef.current();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    const previous = previousTab.current;
    previousTab.current = groupInfoTab;
    if (previous === groupInfoTab) return;
    if (scrollRef.current) scrollRef.current.scrollTop = groupInfoTab === 'members' ? overviewScroll.current : 0;
    if (groupInfoTab === 'members') {
      dialogRef.current?.querySelector<HTMLElement>(previous === 'media' ? '[data-info-section="media"]' : '[aria-label="Conversation settings"]')?.focus({ preventScroll: true });
    } else headingRef.current?.focus({ preventScroll: true });
  }, [groupInfoTab]);
  const openSection = (tab: 'media' | 'settings') => {
    overviewScroll.current = scrollRef.current?.scrollTop || 0;
    onTabChange(tab);
  };
  const mediaCount = groupHubData.mediaImages.length + groupHubData.voiceNotes.length + groupHubData.docs.length + groupHubData.links.length;
  const roomStarred = starredMessages.filter(m => m.chatId === activeChat.id).length;
  const filteredMembers = [...groupInfoMembers].sort((a, b) =>
    a.uid === currentUser.uid ? -1 : b.uid === currentUser.uid ? 1 : Number(b.online) - Number(a.online) || a.fullName.localeCompare(b.fullName),
  ).filter(member => !groupMemberQuery.trim() || `${member.fullName} ${member.department}`.toLowerCase().includes(groupMemberQuery.trim().toLowerCase()));
  return createPortal(
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Group info and shared media hub"
      onClick={onClose}
      className="scrim flex justify-end outline-none"
    >
      <div
        ref={scrollRef}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-bg xl:border-l xl:border-line/60"
      >
        <div className="glass-bar sticky top-0 z-10 flex min-h-[56px] shrink-0 items-center gap-2 px-2.5 pt-[env(safe-area-inset-top,0px)]">
          <button
            type="button"
            onClick={goBack}
            aria-label={groupInfoTab === 'members' ? 'Close group info' : 'Back to group info'}
            className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full"
          >
            <span className="glass grid h-[42px] w-[42px] place-items-center rounded-full text-brand">
              <ChevronLeft className="h-[22px] w-[22px]" aria-hidden="true" />
            </span>
          </button>
          <h2 ref={headingRef} tabIndex={-1} className="min-w-0 flex-1 text-center pr-11 text-[17px] font-semibold text-ink outline-none">
            {groupInfoTab === 'members' ? 'Info' : groupInfoTab === 'media' ? 'Media, links and files' : 'Conversation settings'}
          </h2>
        </div>

        {groupInfoTab === 'members' && <section className="px-5 pb-5 pt-3 text-center">
          {/* Match the thread identity: a class glyph or the custom group's initials. */}
          <span className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-[linear-gradient(150deg,#12694A,var(--brand-deep))] text-[30px] font-bold tracking-[-0.02em] text-white shadow-[0_12px_28px_rgba(11,61,46,0.3)]">
            {activeChat.type === 'department' ? <GraduationCap className="h-11 w-11" aria-hidden="true" /> : initials || <Users className="h-10 w-10" aria-hidden="true" />}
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

          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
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
            ].map((action) => (
              <button
                key={action.key}
                type="button"
                disabled={action.key === 'mute' && muting}
                onClick={() => {
                  haptic('light');
                  action.onClick();
                }}
                className="gx-press inline-flex min-h-[44px] min-w-[104px] items-center justify-center gap-2 rounded-full bg-tint-bg px-5 py-2 text-[16px] font-semibold text-brand disabled:opacity-50"
              >
                <span className="text-brand">{action.icon}</span>
                {action.label}
              </button>
            ))}
          </div>
        </section>}

        <div className="flex-1 space-y-3 px-4 pb-[max(32px,env(safe-area-inset-bottom))] pt-4">
          {error && <p role="alert" className="rounded-2xl bg-coral-soft p-3 text-sm text-coral-ink">{error}</p>}
          {groupInfoTab === 'members' && (
            <>
              <section aria-label="Shared media overview" className="mb-4 space-y-2">
                <button type="button" data-info-section="media" onClick={() => openSection('media')} className="gx-press flex min-h-[44px] w-full items-center justify-between gap-3 px-1 text-left text-[12px] font-medium uppercase tracking-[0.05em] text-ink-2">
                  <span>Media, links and files</span><span className="flex items-center gap-1">{mediaCount}<ChevronRight className="h-4 w-4" aria-hidden="true" /></span>
                </button>
                {groupHubData.mediaImages.length > 0 ? <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                  {groupHubData.mediaImages.slice(0, 8).map(image => <button key={image.id} type="button" aria-label={`Open ${image.fileName || 'shared photo'}`} onClick={() => onOpenLightbox({src: image.mediaData!, fileName: image.fileName || 'Shared photo', caption: image.text})} className="gx-press h-[84px] w-[84px] shrink-0 overflow-hidden rounded-2xl bg-sunken">
                    <SignedChatImage src={image.mediaData!} alt="" className="h-full w-full object-cover" />
                  </button>)}
                </div> : <p className="rounded-2xl bg-surface px-4 py-3 text-[13px] text-ink-2">{mediaCount ? 'Open to browse shared documents, links and voice notes.' : 'Photos, files and links shared here will appear here.'}</p>}
              </section>
              <ListGroup label="Conversation overview">
                <ListRow chevron title="Starred messages" icon={Star} tone="orange" value={String(roomStarred)} onClick={onOpenStarred} />
                <ListRow chevron title="Notifications" icon={Bell} tone="orange" value={isMuted ? 'Muted' : 'On'} disabled={muting} onClick={onToggleMute} />
                <ListRow chevron title="Privacy" icon={ShieldCheck} subtitle="Only room members can read its messages" wrap onClick={() => openSection('settings')} />
                <ListRow chevron title="Conversation settings" label="Conversation settings" icon={Settings} tone="teal" onClick={() => openSection('settings')} />
              </ListGroup>

              <div className="flex items-center justify-between gap-2 px-1">
                <h3 className="mt-3 text-[12px] font-medium uppercase tracking-[0.05em] text-ink-2">
                  {groupInfoMembers.length}{' '}
                  {groupInfoMembers.length === 1 ? 'member' : 'members'}
                </h3>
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
              {membersError && <div role="alert" className="rounded-2xl bg-coral-soft p-3 text-sm text-coral-ink"><p>{membersError}</p><button type="button" onClick={onRetryMembers} className="min-h-[44px] w-full font-semibold">Retry members</button></div>}
              {membersLoading && <p role="status" className="py-3 text-sm text-ink-2">Refreshing members…</p>}
              {filteredMembers.length === 0 ? (
                <p className="py-8 text-center text-[14px] text-ink-2">{groupMemberQuery.trim() ? 'No members match your search.' : membersLoading ? 'Loading members…' : 'No members available.'}</p>
              ) : (
                <div className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line">
                  {filteredMembers                    .map((member, idx) => {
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
                              disabled={Boolean(groupInfoDmBusyUid)}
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
                      disabled={(row.key === 'pin' && pinning) || ((row.key === 'notify' || row.key === 'leave-locked') && muting)}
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
    </div>, document.body
  );
};
