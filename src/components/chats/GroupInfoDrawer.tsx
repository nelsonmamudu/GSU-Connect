import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { topModal, useDialogFocus } from '../../lib/dialogFocus';
import { ListGroup, ListRow } from '../ui/ListGroup';
import {
  Archive,
  Bell,
  BellOff,
  Ban,
  Flag,
  LogOut,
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
  UserRound,
  LockKeyhole,
  Megaphone,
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
  roleLabel,
  type ChatMessage,
  type ChatThread,
  formatCompactLevelLabel,
  formatFileSize,
  formatShortTime,
  getFileTypeBadge,
  type StarredMessage,
} from '../../types';
import { type PreviewFileTarget } from '../FilePreviewModal';
import { UserAvatar } from '../UserAvatar';
import { VoiceNotePlayer } from '../VoiceNotePlayer';
import { haptic } from '../../lib/haptics';
import { getFilePreviewKind } from '../../utils/fileHelpers';
import { isOfficialChat } from '../../lib/chatPresentation';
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
  page?: boolean;
  pageActive?: boolean;
  peer?: AppUser;
  activeChat: ChatThread;
  currentUser: AppUser;
  displayTitle: string;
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
  status?: string | null;
  error?: string | null;
  membersLoading?: boolean;
  membersError?: string | null;
  onRetryMembers: () => void;
  isPinned: boolean;
  starredMessages: StarredMessage[];
  onClose: () => void;
  onConversationOptions?: () => void;
  onOpenPrivacy?: () => void;
  onReport: () => void;
  onBlock: () => void;
  onLeave: () => void;
  blocked?: boolean;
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
  page = false,
  pageActive = true,
  peer,
  activeChat,
  currentUser,
  displayTitle,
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
  status,
  error,
  membersLoading,
  membersError,
  onRetryMembers,
  isPinned,
  starredMessages,
  onClose,
  onConversationOptions,
  onOpenPrivacy,
  onReport,
  onBlock,
  onLeave,
  blocked,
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
  const dialogRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousTab = useRef(groupInfoTab);
  const overviewScroll = useRef(0);
  const goBack = () => groupInfoTab === 'members' ? onClose() : onTabChange('members');
  const closeRef = useRef(goBack);
  closeRef.current = goBack;
  useDialogFocus(!page, dialogRef);
  useEffect(() => {
    if (!page) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const frame = requestAnimationFrame(() => dialogRef.current?.focus({preventScroll:true}));
    return () => {
      cancelAnimationFrame(frame);
      queueMicrotask(() => { if (opener?.isConnected && !topModal()) opener.focus({preventScroll:true}); });
    };
  }, [page]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && (page ? pageActive && !topModal() && !dialogRef.current?.closest('[hidden], [inert]') && Boolean(dialogRef.current?.getClientRects().length) : topModal() === dialogRef.current)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeRef.current();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [page, pageActive]);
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
    a.uid === currentUser.uid ? 1 : b.uid === currentUser.uid ? -1 : 0,
  ).filter(member => !groupMemberQuery.trim() || `${member.fullName} ${member.department}`.toLowerCase().includes(groupMemberQuery.trim().toLowerCase()));
  const content = (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role={page ? 'region' : 'dialog'}
      aria-modal={page ? undefined : true}
      aria-label={page ? 'Chat info' : 'Group info and shared media hub'}
      onClick={page ? undefined : onClose}
      data-info-page={page || undefined}
      className={page ? 'absolute inset-0 z-30 flex bg-bg outline-none' : 'scrim flex justify-end outline-none'}
    >
      <div
        ref={scrollRef}
        onClick={(e) => e.stopPropagation()}
        className={`flex h-full w-full flex-col overflow-y-auto ${page ? 'gx-info-page' : 'max-w-md bg-bg xl:border-l xl:border-line/60'}`}
      >
        <div className="glass-bar sticky top-0 z-10 flex min-h-[44px] shrink-0 items-center gap-2 px-2.5 pt-[env(safe-area-inset-top,0px)]">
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

        {groupInfoTab === 'members' && <section className="px-5 pb-[14px] pt-1.5 text-center">
          {/* Match the actual room kind rather than substituting group initials. */}
          {activeChat.type === 'dm' && peer ? <UserAvatar name={peer.fullName} photoURL={peer.photoURL} avatarId={peer.avatarId} className={`!h-24 !w-24 !text-[30px] ${page ? '' : 'mx-auto'}`} size="2xl" /> : <span
            className={`${page ? '' : 'mx-auto'} grid h-24 w-24 place-items-center rounded-[32px] bg-[linear-gradient(145deg,var(--tint-2),var(--brand-deep))] text-[30px] font-bold tracking-[-0.02em] text-white shadow-[inset_0_1.5px_0_rgba(255,255,255,0.4)]`}
            aria-hidden="true"
          >
            {/* Prototype: a green gradient squircle with the room's initials. */}
            {displayTitle.split(/\s+/).filter((w) => /^[a-z]/i.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'G'}
          </span>}
          <h3 className="mt-3 break-words text-[26px] font-bold leading-tight text-ink">
            {displayTitle}
          </h3>
          <p className="mt-0 text-[15px] leading-[1.2] text-ink-2">
            {activeChat.type === 'dm' ? peer ? `${peer.department} · ${formatCompactLevelLabel(peer.level, peer.is_alumni)}` : 'Direct message' : <>{isOfficialChat(activeChat) ? 'Official channel' : activeChat.type === 'department' ? 'Class room' : 'Group'} · {groupInfoMembers.length}{' '}{groupInfoMembers.length === 1 ? 'member' : 'members'}{activeGroupOnlineCount > 0 ? ` · ${activeGroupOnlineCount} online` : ''}</>}
          </p>


          <div className="mt-4 flex flex-wrap justify-center gap-2.5 min-[360px]:flex-nowrap">
            {[
              {
                key: 'mute',
                label: isMuted ? 'Unmute' : 'Mute',
                icon: isMuted ? (
                  <Bell className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <BellOff className="h-4 w-4" aria-hidden="true" />
                ),
                onClick: onToggleMute,
              },
              {
                key: 'search',
                label: 'Search',
                icon: <Search className="h-4 w-4" aria-hidden="true" />,
                onClick: onStartSearch,
              },
              ...(activeChat.type === 'dm' && peer ? [{key:'profile',label:'Profile',icon:<UserRound className="h-4 w-4" aria-hidden="true" />,onClick:()=>onOpenUserProfile(peer.uid)}] : []),
            ].map((action) => (
              <button
                key={action.key}
                type="button"
                disabled={action.key === 'mute' && muting}
                onClick={() => {
                  haptic('light');
                  action.onClick();
                }}
                className="gx-press inline-flex min-h-[64px] w-[84px] flex-col items-center justify-center gap-1.5 rounded-[18px] bg-surface py-3 text-[13px] font-semibold text-brand shadow-[inset_0_0_0_0.5px_var(--line)] disabled:opacity-50"
              >
                <span className="text-brand">{action.icon}</span>
                {action.label}
              </button>
            ))}
          </div>
        </section>}

        <div className={`flex-1 space-y-3 px-4 ${page ? 'pb-[120px]' : 'pb-[max(32px,env(safe-area-inset-bottom))]'} pt-0`}>
          {status && <p role="status" className="rounded-2xl bg-tint-bg p-3 text-sm text-brand">{status}</p>}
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
                </div> : mediaCount > 0 ? <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                  {[...groupHubData.docs.map(m=>({id:m.id,label:m.fileName || 'Document',Icon:FileText})),...groupHubData.links.map((m,i)=>({id:`link-${i}`,label:m.url,Icon:Link2})),...groupHubData.voiceNotes.map(m=>({id:m.id,label:'Voice note',Icon:MessageSquare}))].slice(0,8).map(item => <button key={item.id} type="button" aria-label={`Browse ${item.label}`} onClick={()=>openSection('media')} className="gx-press grid h-[84px] w-[84px] shrink-0 place-items-center rounded-2xl bg-tint-bg text-brand"><item.Icon className="h-8 w-8" aria-hidden="true" /></button>)}
                </div> : <p className="rounded-2xl bg-surface px-4 py-3 text-[13px] text-ink-2">{mediaCount ? 'Open to browse shared documents, links and voice notes.' : 'Photos, files and links shared here will appear here.'}</p>}
              </section>
              <ListGroup label="Conversation overview">
                <ListRow chevron title="Starred messages" icon={Star} tone="orange" value={String(roomStarred)} onClick={onOpenStarred} />
                <ListRow chevron title="Notifications" icon={Bell} tone="orange" value={isMuted ? 'Muted' : 'On'} disabled={muting} onClick={onToggleMute} />
                <ListRow chevron title="Encryption & privacy" icon={LockKeyhole} subtitle="This chat does not use end-to-end encryption" wrap onClick={onOpenPrivacy || (() => openSection('settings'))} />
              </ListGroup>

              {activeChat.type !== 'dm' && <>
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
                          className={`flex min-h-[58px] items-center gap-3 px-4 py-1.5 ${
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
                                className="!h-[34px] !w-[34px] !text-[13px]"
                                roundedClass="rounded-full"
                              />
                              {member.online && (
                                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-brand-fill ring-2 ring-surface" />
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex min-w-0 items-center gap-1.5">
                                <span className="truncate text-[17px] font-normal leading-[1.2] text-ink">
                                  {isMe ? 'You' : member.fullName}
                                </span>

                              </span>
                              <span className="mt-0.5 block truncate text-[13px] text-ink-2">
                                {isMe ? roleLabel(member.role) : `${roleLabel(member.role)} · ${member.department}`}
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
              </>}
              <ListGroup label="Conversation safety">
                <ListRow title={activeChat.type === 'dm' ? `Report ${peer?.fullName.split(' ')[0] || 'member'}` : 'Report group'} icon={Flag} tone="orange" onClick={onReport} />
                {activeChat.type === 'dm' ? <ListRow title={blocked ? 'Unblock' : 'Block'} icon={Ban} destructive onClick={onBlock} disabled={!peer} />
                  : <ListRow title={activeChat.type === 'department' ? 'Leave class room' : 'Leave group'} icon={LogOut} destructive onClick={onLeave} />}
              </ListGroup>
              {activeChat.type === 'department' && <p className="px-3 pt-1 text-center text-[13px] leading-relaxed text-ink-2">Class rooms are managed by your department. You can mute but not leave.</p>}
              <ListGroup label="Additional conversation controls">
                <ListRow chevron title="Conversation settings" label="Conversation settings" icon={Settings} tone="teal" onClick={() => openSection('settings')} />
                {onConversationOptions && <ListRow chevron title="Conversation options" label="Conversation options" icon={Settings} tone="teal" onClick={onConversationOptions} /> }
                {activeChat.type === 'dm' && peer && <ListRow chevron title="Member profile and safety" icon={UserRound} onClick={()=>onOpenUserProfile(peer.uid)} subtitle="View profile or block this member" />}
              </ListGroup>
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
                  <span className="block text-[16px] font-medium text-ink">Encryption &amp; privacy</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-ink-2">
                    This chat does not use end-to-end encryption. Access follows the room’s
                    membership and GSU moderation permissions. Long-press a message to report it to campus moderators.
                  </span>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
  return page ? content : createPortal(content, document.body);
};
