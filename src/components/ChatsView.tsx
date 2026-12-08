import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Loader2,
  ArchiveRestore,
  ChevronLeft,
  Ban,
  BarChart3,
  CalendarDays,
  Camera,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Contact,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Bell,
  BellOff,
  Flag,
  Globe,
  GraduationCap,
  Image as ImageIcon,
  Info,
  Link2,
  MapPin,
  Megaphone,
  MessageSquare,
  Mic,
  MoreHorizontal,
  Pencil,
  Phone,
  PhoneCall,
  PhoneMissed,
  Pin,
  PinOff,
  Plus,
  Radio,
  Reply,
  Search,
  SquarePen,
  Send,
  ShieldCheck,
  SmilePlus,
  Square,
  Star,
  Timer,
  Trash2,
  Users,
  Volume2,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  clearChatLiveRadar,
  clearTypingStatus,
  deleteMessageForEveryone,
  downloadChatDocument,
  editTextMessage,
  findDmChat,
  getSignedChatFileUrl,
  isBlockedBetweenUsers,
  markChatAsRead,
  openOrCreateDmChat,
  openViewOnceMessage,
  pinMessageInGroup,
  resolveProfilesByIds,
  searchPeople,
  sendContactMessage,
  sendDocumentMessage,
  sendEventMessage,
  sendImageMessage,
  sendMessage,
  sendPollMessage,
  sendVoiceMessage,
  setTypingStatus,
  starMessageForUser,
  submitMessageReport,
  subscribeToChatRoom,
  subscribeToGroupMembers,
  toggleBlockUser,
  toggleMessageReaction,
  togglePinChatForUser,
  fetchMyChatInvites,
  fetchRecentCallHistory,
  type CallHistoryEntry,
  fetchMyMutedChatIds,
  respondToChatInvite,
  setChatMuted,
  subscribeToMyChatInvites,
  onSyncSignal,
  unpinMessageInGroup,
  unstarMessageForUser,
  updateChatLiveRadar,
  voteOnPoll,
  type ChatRoomHandle,
} from '../services/supabaseService';
import {
  AcademicLevel,
  Announcement,
  AppUser,
  CalendarEvent,
  canViewMemberIdNumber,
  ChatInvite,
  ChatMember,
  ChatMessage,
  ChatReadReceipt,
  ChatThread,
  ChatTypingStatus,
  DELETED_MESSAGE_PLACEHOLDER,
  DepartmentItem,
  formatAudioDuration,
  formatCallLogDuration,
  formatCompactLevelLabel,
  formatFileSize,
  formatLevelLabel,
  formatShortTime,
  getFileTypeBadge,
  getMessageSnippet,
  isAdminUser,
  isContentModeratorRole,
  isNoticePublisherRole,
  isUserOnline,
  MAX_CHAT_DOCUMENT_BYTES,
  MAX_CHAT_IMAGE_BYTES,
  MAX_PINNED_CHATS,
  MAX_VOICE_NOTE_BYTES,
  MAX_VOICE_NOTE_SECONDS,
  MESSAGE_EDIT_WINDOW_MS,
  MESSAGE_REACTIONS,
  normalizeIdNumber,
  normalizeUserRole,
  RADAR_STATUS_LABELS,
  RadarStatusType,
  ReplyTarget,
  REPORT_REASONS,
  ReportReason,
  StarredMessage,
  TYPING_INDICATOR_WINDOW_MS,
} from '../types';
import { CreateGroupModal } from './CreateGroupModal';
import { FilePreviewModal, PreviewFileTarget } from './FilePreviewModal';
import { LiveRadarBanner } from './LiveRadarBanner';
import { RoleBadge } from './RoleBadge';
import { StarredMessagesModal } from './StarredMessagesModal';
import { UserAvatar } from './UserAvatar';
import { UserProfileModal } from './UserProfileModal';
import { GlassSegmented, GlassSheet } from './ui/Glass';
import { StateBlock } from './ui/StateBlock';
import { haptic } from '../lib/haptics';
import { useMobileThreadMotion } from '../lib/useMobileThreadMotion';
import { localDateKey } from '../lib/campusSchedule';
import { LAUNCH_SCOPE } from '../config/launchScope';
import { SwipeRow } from './ui/SwipeRow';
import { VoiceNotePlayer } from './VoiceNotePlayer';
import { formatOnlineCount, pluralise } from '../utils/pluralise';
import { downloadDataUrl, getFilePreviewKind } from '../utils/fileHelpers';
import { getGraduationClassYear } from '../utils/graduationClass';
import { useAndroidBack } from '../lib/backButton';
import { useBodyScrollLock } from '../lib/scrollLock';

function isDirectImageSrc(src: string): boolean {
  return (
    src.startsWith('data:') ||
    src.startsWith('blob:')
  );
}

/**
 * The messages table stores reactions as one uid -> emoji map, the shape
 * `toggle_message_reaction` writes. Guard the render path anyway: a reaction
 * whose value is not a short string (a uid, an array, null) means the row is
 * malformed, and showing it would print a raw id inside the count pill.
 */
function isReactionEmoji(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 16 && !value.includes(' ');
}

/**
 * Reactions may arrive either as the documented uid -> emoji map or as an
 * emoji -> [uid] grouping. Normalise to a single map keyed by user id so the
 * current user can always be labelled "You" instead of their raw id.
 */
function normaliseReactions(
  raw: Record<string, unknown> | null | undefined,
  currentUserUid: string
): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [key, value] of Object.entries(raw)) {
    if (isReactionEmoji(value)) {
      out[key] = value;
      continue;
    }
    // Inverted legacy shape: key is the emoji, value lists who reacted.
    if (Array.isArray(value) && isReactionEmoji(key)) {
      for (const uid of value) {
        if (typeof uid === 'string' && uid) out[uid] = key;
      }
    }
  }
  // The signed-in user's own entry is authoritative for "You".
  if (currentUserUid && out[currentUserUid] === undefined && isReactionEmoji(raw[currentUserUid])) {
    out[currentUserUid] = raw[currentUserUid] as string;
  }
  return out;
}

const SignedChatImage: React.FC<
  React.ImgHTMLAttributes<HTMLImageElement> & { src: string }
> = ({ src, alt, ...rest }) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>(() =>
    isDirectImageSrc(src) ? src : ''
  );

  useEffect(() => {
    if (!src) {
      setResolvedSrc('');
      return;
    }
    if (isDirectImageSrc(src)) {
      setResolvedSrc(src);
      return;
    }
    let active = true;
    getSignedChatFileUrl(src)
      .then((signed) => {
        if (active) setResolvedSrc(signed);
      })
      .catch(() => {
        if (active) setResolvedSrc('');
      });
    return () => {
      active = false;
    };
  }, [src]);

  if (!resolvedSrc) {
    return (
      <div
        aria-label={alt || 'Loading image'}
        className={`${rest.className || ''} bg-sunken/70 dark:bg-sunken/80 animate-pulse min-h-[120px] min-w-[160px]`}
      />
    );
  }

  return <img {...rest} src={resolvedSrc} alt={alt} />;
};

interface ChatsViewProps {
  currentUser: AppUser;
  chats: ChatThread[];
  unreadCounts?: Record<string, number>;
  approvedUsers: AppUser[];
  onlineUserIds?: Set<string>;
  departments: DepartmentItem[];
  calendarEvents?: CalendarEvent[];
  /** Class-time Focus Mode: social chats go quiet, official ones still reach you. */
  focusMode?: { active: boolean; endsAtLabel: string | null };
  announcements?: Announcement[];
  starredMessages?: StarredMessage[];
  jumpToMessage?: { chatId: string; messageId: string; nonce: number } | null;
  onClearJumpToMessage?: () => void;
  groupsReady?: boolean;
  error?: string | null;
  onRetry?: () => void;
  activeChatId: string | null;
  nowMs?: number;
  onSelectChat: (chatId: string | null) => void;
  onBrowsePeople: () => void;
  onOpenAnnouncements?: (scope: 'all' | 'global' | 'department' | 'level' | 'faculty') => void;
  /** Unread notice counts per tier, for the entry-point badges. */
  noticeCounts?: { global: number; faculty: number; department: number; level: number };
  onStartVoiceCall?: (target: AppUser) => Promise<void> | void;
  /** Create sheet entry points: New chat, New group, or Class radar. */
  composeIntent?: { kind: 'chat' | 'group' | 'radar'; nonce: number } | null;
  /** Top-right avatar opens Profile (never a bottom tab). */
  onOpenProfile?: () => void;
  /** Empty/search states hand off to Explore › People. */
  onExplore?: () => void;
  /** Final §4.2: shell owns the Chats Large Title + [Compose][Bell] capsule. */
  hideListHeader?: boolean;
  /** Opens global Search push from the Chats search affordance (optional). */
  onOpenSearch?: () => void;
}

export const ChatsView: React.FC<ChatsViewProps> = ({
  currentUser,
  chats,
  unreadCounts = {},
  approvedUsers,
  onlineUserIds,
  departments,
  calendarEvents = [],
  focusMode,
  announcements = [],
  noticeCounts,
  starredMessages = [],
  jumpToMessage = null,
  onClearJumpToMessage,
  groupsReady = true,
  error = null,
  onRetry,
  activeChatId,
  nowMs = Date.now(),
  onSelectChat,
  onBrowsePeople,
  onOpenAnnouncements,
  onStartVoiceCall,
  composeIntent = null,
  onExplore,
  hideListHeader = false,
  onOpenSearch: _onOpenSearch,
}) => {
  const groupPollTitleId = React.useId();
  const photoDraftTitleId = React.useId();
  const docDraftTitleId = React.useId();
  const shareEventTitleId = React.useId();
  const shareContactTitleId = React.useId();

  const [inChatSearchOpen, setInChatSearchOpen] = useState(false);
  const [inChatSearchQuery, setInChatSearchQuery] = useState('');
  const [inChatSearchActiveIdx, setInChatSearchActiveIdx] = useState(0);
  const [groupInfoOpen, setGroupInfoOpen] = useState(false);
  const [groupInfoTab, setGroupInfoTab] = useState<'members' | 'media' | 'settings'>('members');
  const [groupMemberQuery, setGroupMemberQuery] = useState('');
  const [groupMemberDocs, setGroupMemberDocs] = useState<ChatMember[]>([]);
  const [groupInfoDmBusyUid, setGroupInfoDmBusyUid] = useState<string | null>(null);
  const [viewOncePhoto, setViewOncePhoto] = useState(false);
  const [viewOnceVoice, setViewOnceVoice] = useState(false);
  const [openingViewOnceMsgId, setOpeningViewOnceMsgId] = useState<string | null>(null);
  const [activeViewOnceModal, setActiveViewOnceModal] = useState<{
    kind: 'image' | 'voice';
    senderName: string;
    mediaData?: string;
    audioData?: string;
    durationSec?: number;
  } | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  // Threads that loaded with zero messages. `chats.last_message` can outlive the
  // message it described (a removed message leaves the preview behind), so once
  // a thread is known to be empty the list stops advertising a phantom preview
  // and unread badge for it.
  const [emptyThreadIds, setEmptyThreadIds] = useState<Set<string>>(() => new Set());
  const [hasMoreOlderMessages, setHasMoreOlderMessages] = useState(false);
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
  const [resolvedPeersMap, setResolvedPeersMap] = useState<Record<string, AppUser>>({});
  const [contactRemoteResults, setContactRemoteResults] = useState<AppUser[]>([]);
  const [pendingMessageIds, setPendingMessageIds] = useState<Set<string>>(() => new Set());
  const [readReceipts, setReadReceipts] = useState<ChatReadReceipt[]>([]);
  const [readReceiptsLoaded, setReadReceiptsLoaded] = useState(false);
  const [typingStatuses, setTypingStatuses] = useState<ChatTypingStatus[]>([]);
  const [typingNowMs, setTypingNowMs] = useState(() => Date.now());
  const [expandedReceiptMsgId, setExpandedReceiptMsgId] = useState<string | null>(null);
  const [actionSheetMsgId, setActionSheetMsgId] = useState<string | null>(null);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);
  const [roomReloadKey, setRoomReloadKey] = useState(0);
  const [draft, setDraft] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);
  const [chatPinNotice, setChatPinNotice] = useState<string | null>(null);
  const [pinningChatId, setPinningChatId] = useState<string | null>(null);
  const [pinningMsgBusy, setPinningMsgBusy] = useState(false);
  const [starringMsgId, setStarringMsgId] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDeleteMsg, setConfirmDeleteMsg] = useState<ChatMessage | null>(null);
  const [deletingMsgBusy, setDeletingMsgBusy] = useState(false);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [swipeOffset, setSwipeOffset] = useState<{ msgId: string; x: number } | null>(null);
  const [starredModalOpen, setStarredModalOpen] = useState(false);
  const [internalJumpTarget, setInternalJumpTarget] = useState<{
    chatId: string;
    messageId: string;
    nonce: number;
  } | null>(null);
  const [reportingMessage, setReportingMessage] = useState<ChatMessage | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>('Spam');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportBanner, setReportBanner] = useState<string | null>(null);
  const [blockingBusy, setBlockingBusy] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [chatInvites, setChatInvites] = useState<ChatInvite[]>([]);
  const [mutedChatIds, setMutedChatIds] = useState<Set<string>>(() => new Set());
  const [mutingChatId, setMutingChatId] = useState<string | null>(null);
  const [inviteBusyId, setInviteBusyId] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newChatQuery, setNewChatQuery] = useState('');
  const [newChatBusyUid, setNewChatBusyUid] = useState<string | null>(null);
  const [callsSheetOpen, setCallsSheetOpen] = useState(false);
  const [threadMenuOpen, setThreadMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  /* One list holds communities, class groups and DMs; the chips let a student
     narrow it to the kind of conversation they came for. Counts on the chips
     are the same unread counts the rows use, so the two never disagree. */
  const [listFilter, setListFilter] = useState<'all' | 'unread' | 'classes' | 'groups' | 'direct' | 'radar'>('all');
  /* Archive is a per-device convenience, not a server-side state: the rows live
     in localStorage so a student can shelve a busy group without leaving it.
     Delete in the row actions routes here too — it hides the conversation for
     this account while leaving the group and its messages untouched. */
  const [archivedChatIds, setArchivedChatIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(`gsu_archived_chats_${currentUser.uid}`);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });
  const [showArchived, setShowArchived] = useState(false);
  const [contextChatId, setContextChatId] = useState<string | null>(null);
  const [deleteChatTarget, setDeleteChatTarget] = useState<ChatThread | null>(null);
  const [recordingPhase, setRecordingPhase] = useState<'idle' | 'recording' | 'preview'>('idle');
  const [recordingSec, setRecordingSec] = useState(0);
  const [recordedVoiceDraft, setRecordedVoiceDraft] = useState<{
    blob: Blob;
    previewUrl: string;
    durationSec: number;
  } | null>(null);
  const [sendingVoice, setSendingVoice] = useState(false);
  const [pollModalOpen, setPollModalOpen] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [sendingPoll, setSendingPoll] = useState(false);
  const [pollFormError, setPollFormError] = useState<string | null>(null);
  const [votingMsgId, setVotingMsgId] = useState<string | null>(null);
  const [attachmentMenuOpen, setAttachmentMenuOpen] = useState(false);
  const [imageDraft, setImageDraft] = useState<{
    blob: Blob;
    previewUrl: string;
    fileName: string;
    fileSizeBytes: number;
  } | null>(null);
  const [docDraft, setDocDraft] = useState<{
    file: File;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
  } | null>(null);
  const [mediaCaption, setMediaCaption] = useState('');
  const [sendingMedia, setSendingMedia] = useState(false);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState(() => localDateKey());
  const [eventTime, setEventTime] = useState('10:00 AM');
  const [eventVenue, setEventVenue] = useState('');
  const [eventNotes, setEventNotes] = useState('');
  const [eventFormError, setEventFormError] = useState<string | null>(null);
  const [sendingEvent, setSendingEvent] = useState(false);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [contactSearch, setContactSearch] = useState('');
  const [sendingContact, setSendingContact] = useState(false);
  const [openingContactDmUid, setOpeningContactDmUid] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{
    src: string;
    fileName: string;
    caption?: string;
  } | null>(null);
  const [profileModalUid, setProfileModalUid] = useState<string | null>(null);
  const [profileModalSnapshot, setProfileModalSnapshot] = useState<AppUser | null>(null);
  const [radarModalOpen, setRadarModalOpen] = useState(false);
  const [radarStatusDraft, setRadarStatusDraft] = useState<RadarStatusType>('lecturer_in_class');
  const [radarCourseDraft, setRadarCourseDraft] = useState('');
  const [radarVenueDraft, setRadarVenueDraft] = useState('');
  const [radarNoteDraft, setRadarNoteDraft] = useState('');
  const [radarExamTitleDraft, setRadarExamTitleDraft] = useState('');
  const [radarExamAtDraft, setRadarExamAtDraft] = useState('');
  const [radarSaving, setRadarSaving] = useState(false);
  const [radarFormError, setRadarFormError] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<PreviewFileTarget | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [unseenBelowCount, setUnseenBelowCount] = useState(0);

  const feedContainerRef = useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = useRef(true);
  const prevMessageCountRef = useRef(0);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const composerInputRef = useRef<HTMLInputElement | null>(null);
  const msgRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const highlightTimerRef = useRef<number | null>(null);
  const reportTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const swipeStartRef = useRef<{ msgId: string; x: number; y: number } | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const documentInputRef = useRef<HTMLInputElement | null>(null);
  const seededReceiptChatsRef = useRef<Set<string>>(new Set());
  const lastSyncedReadMsgRef = useRef<Record<string, number>>({});
  const lastTypingSentAtRef = useRef<number>(0);
  const typingIdleTimerRef = useRef<number | null>(null);
  const activeTypingChatIdRef = useRef<string | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingStartedAtRef = useRef<number>(0);
  const recorderActionRef = useRef<'cancel' | 'preview' | 'send'>('preview');
  const recordingTargetChatIdRef = useRef<string | null>(null);
  const voicePreviewUrlRef = useRef<string | null>(null);
  const chatRoomHandleRef = useRef<ChatRoomHandle | null>(null);
  const imagePreviewUrlRef = useRef<string | null>(null);

  const userMap = useMemo(() => {
    const map = new Map<string, AppUser>();
    Object.values(resolvedPeersMap).forEach((u) => map.set(u.uid, u));
    approvedUsers.forEach((u) => map.set(u.uid, u));
    return map;
  }, [approvedUsers, resolvedPeersMap]);

  useEffect(() => {
    const missingPeerIds = new Set<string>();
    chats.forEach((c) => {
      if (c.type !== 'dm') return;
      c.participantIds.forEach((pid) => {
        if (pid && pid !== currentUser.uid && !userMap.has(pid)) {
          missingPeerIds.add(pid);
        }
      });
    });
    if (missingPeerIds.size === 0) return;
    let active = true;
    resolveProfilesByIds(Array.from(missingPeerIds))
      .then((resolved) => {
        if (active && Object.keys(resolved).length > 0) {
          setResolvedPeersMap((prev) => ({ ...prev, ...resolved }));
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [chats, currentUser.uid, userMap]);

  const openUserProfile = (uidToOpen: string) => {
    const found =
      uidToOpen === currentUser.uid ? currentUser : userMap.get(uidToOpen) || null;
    if (found) setProfileModalSnapshot(found);
    setProfileModalUid(uidToOpen);
  };

  const profileModalUser = useMemo(() => {
    if (!profileModalUid) return null;
    if (profileModalUid === currentUser.uid) return currentUser;
    return userMap.get(profileModalUid) || profileModalSnapshot;
  }, [profileModalUid, currentUser, userMap, profileModalSnapshot]);

  const profileModalDmChat = useMemo(() => {
    if (!profileModalUser) return null;
    return findDmChat(chats, currentUser.uid, profileModalUser.uid);
  }, [chats, currentUser.uid, profileModalUser]);

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) || null,
    [chats, activeChatId]
  );
  const listColRef = useRef<HTMLDivElement | null>(null);
  const threadColRef = useRef<HTMLDivElement | null>(null);
  useMobileThreadMotion({
    active: Boolean(activeChatId),
    listRef: listColRef,
    threadRef: threadColRef,
    onBack: () => onSelectChat(null),
  });

  const canBroadcastRadar = isContentModeratorRole(currentUser.dbRole || currentUser.role);

  const openRadarModal = () => {
    if (!activeChat || activeChat.type === 'dm' || !canBroadcastRadar) return;
    setRadarStatusDraft(activeChat.radarStatus || 'lecturer_in_class');
    setRadarCourseDraft(activeChat.radarCourseCode || '');
    setRadarVenueDraft(activeChat.radarVenue || '');
    setRadarNoteDraft(activeChat.radarNote || '');
    setRadarExamTitleDraft(activeChat.radarExamTitle || '');
    setRadarExamAtDraft(activeChat.radarExamAt || '');
    setRadarFormError(null);
    setRadarModalOpen(true);
  };

  const lastComposeNonceRef = useRef(0);
  useEffect(() => {
    if (!composeIntent || !composeIntent.nonce || composeIntent.nonce === lastComposeNonceRef.current) return;
    lastComposeNonceRef.current = composeIntent.nonce;
    if (composeIntent.kind === 'chat') {
      setNewChatOpen(true);
    } else if (composeIntent.kind === 'group') {
      setCreateGroupOpen(true);
    } else if (composeIntent.kind === 'radar' && canBroadcastRadar) {
      const target =
        (activeChat && activeChat.type !== 'dm' ? activeChat : null) ??
        chats.find((c) => c.type === 'department') ??
        chats.find((c) => c.type !== 'dm');
      if (target) onSelectChat(target.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [composeIntent]);

  const pendingRadarIntentRef = useRef(false);
  useEffect(() => {
    if (composeIntent?.kind === 'radar') pendingRadarIntentRef.current = true;
  }, [composeIntent]);
  useEffect(() => {
    if (!pendingRadarIntentRef.current || !activeChat || activeChat.type === 'dm') return;
    pendingRadarIntentRef.current = false;
    openRadarModal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChat?.id]);

  const handleSaveRadar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat || activeChat.type === 'dm' || radarSaving) return;
    setRadarFormError(null);
    setRadarSaving(true);
    try {
      await updateChatLiveRadar(activeChat.id, currentUser, {
        radarStatus: radarStatusDraft,
        radarCourseCode: radarCourseDraft,
        radarVenue: radarVenueDraft,
        radarNote: radarNoteDraft,
        radarExamTitle: radarExamTitleDraft,
        radarExamAt: radarExamAtDraft,
      });
      setRadarModalOpen(false);
    } catch (err) {
      setRadarFormError(err instanceof Error ? err.message : 'Could not broadcast live radar update.');
    } finally {
      setRadarSaving(false);
    }
  };

  const handleClearRadar = async () => {
    if (!activeChat || activeChat.type === 'dm' || radarSaving) return;
    setRadarFormError(null);
    setRadarSaving(true);
    try {
      await clearChatLiveRadar(activeChat.id);
      setRadarModalOpen(false);
    } catch (err) {
      setRadarFormError(err instanceof Error ? err.message : 'Could not clear radar status.');
    } finally {
      setRadarSaving(false);
    }
  };

  const toLocalDateTimeInputValue = (date: Date): string => {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  const getDmPeer = (chat: ChatThread): AppUser | null => {
    if (chat.type !== 'dm') return null;
    const peerId = chat.participantIds.find((id) => id !== currentUser.uid);
    return peerId ? userMap.get(peerId) || null : null;
  };

  const getChatDisplayTitle = (chat: ChatThread): string => {
    if (chat.type === 'dm') {
      const peer = getDmPeer(chat);
      return peer ? peer.fullName : chat.name;
    }
    return chat.name;
  };

  /**
   * A cohort room is stored with whatever level it had when it was created, but
   * it is really keyed by graduation year (`chats_level_cohort_idx` is unique on
   * department + grad_year). Deriving the label from that keeps the room
   * honest: the same row reads "200 Level" this session, "300 Level" the next,
   * and "Class of 2028" once the cohort graduates — no rewrite needed.
   *
   * An explicit "Class of YYYY" label wins, because that is a deliberate
   * cohort choice rather than a level snapshot.
   */
  const chatLevelLabel = (chat: ChatThread, compact = false): string => {
    const stored = (chat.level || '').trim();
    if (/^class of \d{4}$/i.test(stored)) return stored;
    if (stored.toLowerCase() === 'alumni') return 'Alumni';
    const gradYear = chat.gradYear ?? null;
    if (!gradYear) return 'All levels';
    const sessionYear = getGraduationClassYear();
    if (gradYear < sessionYear) return `Class of ${gradYear}`;
    const duration =
      departments.find(
        (d) => d.name.trim().toLowerCase() === (chat.department || '').trim().toLowerCase()
      )?.durationYears ?? 4;
    const numeric = Math.max(100, (duration - (gradYear - sessionYear)) * 100);
    return compact ? `${numeric}L` : `${numeric} Level`;
  };

  /**
   * The row and the thread header already use the room name as their title, so
   * the subtitle carries only the part that tells rooms apart (level, cohort or
   * audience) instead of repeating the department name underneath it.
   */
  const getChatSubtitle = (chat: ChatThread): string => {
    if (chat.type === 'general') return 'All approved GSU students & staff';
    if (chat.type === 'department') {
      return chatLevelLabel(chat);
    }
    if (chat.type === 'custom') {
      if (chat.accessKey === 'invited') return 'Invite-only group';
      if (chat.accessKey?.startsWith('deptLevel:')) {
        const levelText = chat.level ? formatLevelLabel(chat.level) : 'All levels';
        const namedAfterDepartment =
          (chat.name || '').trim().toLowerCase() === (chat.department || '').trim().toLowerCase();
        return namedAfterDepartment ? levelText : `${chat.department} · ${levelText}`;
      }
      if (chat.accessKey?.startsWith('dept:')) {
        return `${chat.department} · All levels`;
      }
      if (chat.accessKey === 'all') return 'Campus-wide group';
      return 'Group';
    }
    const peer = getDmPeer(chat);
    if (!peer) return 'Direct message';
    const levelLabel = formatCompactLevelLabel(peer.level, peer.is_alumni);
    return canViewMemberIdNumber(currentUser, peer.uid) && peer.idNumber
      ? `${peer.department} · ${levelLabel} · ${peer.idNumber}`
      : `${peer.department} · ${levelLabel}`;
  };

  const newChatPeople = useMemo(() => {
    if (!newChatOpen) return [];
    const q = newChatQuery.trim().toLowerCase();
    return approvedUsers
      .filter((u) => u.uid !== currentUser.uid && u.status === 'approved')
      .filter((u) => !q || `${u.fullName} ${u.department}`.toLowerCase().includes(q))
      .sort((a, b) => {
        const sameA = a.department === currentUser.department ? 0 : 1;
        const sameB = b.department === currentUser.department ? 0 : 1;
        return sameA - sameB || a.fullName.localeCompare(b.fullName);
      })
      .slice(0, q ? 30 : 12);
  }, [newChatOpen, newChatQuery, approvedUsers, currentUser.uid, currentUser.department]);

  const lastMineMessageId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].senderId === currentUser.uid) return messages[i].id;
    }
    return null;
  }, [messages, currentUser.uid]);

  const totalUnread = useMemo(
    () =>
      Object.entries(unreadCounts).reduce(
        (sum, [chatId, n]) => (mutedChatIds.has(chatId) ? sum : sum + (n || 0)),
        0
      ),
    [unreadCounts, mutedChatIds]
  );

  const liveRadarCount = useMemo(
    () => chats.filter((c) => c.type !== 'dm' && !archivedChatIds.includes(c.id) && c.radarStatus).length,
    [chats, archivedChatIds]
  );

  const pinnedChatIds = currentUser.pinnedChatIds || [];
  const pinnedChatSet = useMemo(() => new Set(pinnedChatIds), [pinnedChatIds]);
  const archivedChatSet = useMemo(() => new Set(archivedChatIds), [archivedChatIds]);
  const starredIdSet = useMemo(
    () => new Set(starredMessages.map((s) => s.messageId)),
    [starredMessages]
  );

  const activeReplyTarget = useMemo<ReplyTarget | null>(() => {
    if (!replyingTo || replyingTo.deletedAt) return null;
    return {
      messageId: replyingTo.id,
      senderName: replyingTo.senderName,
      snippet: getMessageSnippet(replyingTo),
      messageType: replyingTo.messageType || 'text',
    };
  }, [replyingTo]);

  const trimmedSearch = searchQuery.trim().toLowerCase();
  const normalizedSearchId = normalizeIdNumber(searchQuery);

  const sortedChats = useMemo(() => {
    const matchesSearch = (chat: ChatThread) => {
      if (!trimmedSearch) return true;
      if (chat.type === 'dm') {
        const peerId = chat.participantIds.find((id) => id !== currentUser.uid);
        const peer = peerId ? userMap.get(peerId) : undefined;
        const participantName = peer ? peer.fullName : chat.name;
        const participantDept = peer?.department || '';
        const participantId = peer?.idNumber || '';
        const participantIdNorm = peer?.idNumberNormalized || '';
        const canSeeId = peer ? canViewMemberIdNumber(currentUser, peer.uid) : false;
        return (
          participantName.toLowerCase().includes(trimmedSearch) ||
          participantDept.toLowerCase().includes(trimmedSearch) ||
          (canSeeId &&
            (participantId.toLowerCase().includes(trimmedSearch) ||
              (normalizedSearchId.length > 0 && participantIdNorm.includes(normalizedSearchId))))
        );
      }
      return (
        chat.name.toLowerCase().includes(trimmedSearch) ||
        (chat.department || '').toLowerCase().includes(trimmedSearch)
      );
    };

    const matchesFilter = (c: ChatThread) => {
      // Blueprint §08: All · Unread · Classes · Groups · Direct (+ live Radar).
      if (listFilter === 'classes') return c.type === 'department';
      if (listFilter === 'groups') return c.type === 'custom' || c.type === 'general';
      if (listFilter === 'direct') return c.type === 'dm';
      if (listFilter === 'radar') return c.type !== 'dm' && Boolean(c.radarStatus);
      if (listFilter === 'unread') return (unreadCounts[c.id] || 0) > 0;
      return true;
    };

    const inArchive = (c: ChatThread) => archivedChatSet.has(c.id);
    const live = chats.filter((c) => !inArchive(c));

    const pinned = live
      .filter((c) => matchesFilter(c) && pinnedChatSet.has(c.id) && matchesSearch(c))
      .sort((a, b) => pinnedChatIds.indexOf(a.id) - pinnedChatIds.indexOf(b.id));

    const groups = live.filter(
      (c) => matchesFilter(c) && c.type !== 'dm' && !pinnedChatSet.has(c.id) && matchesSearch(c)
    );
    const dms = live.filter(
      (c) => matchesFilter(c) && c.type === 'dm' && !pinnedChatSet.has(c.id) && matchesSearch(c)
    );
    const archived = chats.filter((c) => inArchive(c) && matchesSearch(c));
    const orderRank = (type: ChatThread['type']) =>
      type === 'general' ? 0 : type === 'department' ? 1 : 2;
    groups.sort((a, b) => {
      const diff = orderRank(a.type) - orderRank(b.type);
      if (diff !== 0) return diff;
      return a.name.localeCompare(b.name);
    });
    dms.sort((a, b) => {
      const ta = a.lastMessageAt?.toMillis() ?? 0;
      const tb = b.lastMessageAt?.toMillis() ?? 0;
      return tb - ta;
    });
    return { pinned, groups, dms, archived };
  }, [chats, currentUser.uid, trimmedSearch, normalizedSearchId, userMap, pinnedChatSet, pinnedChatIds, listFilter, unreadCounts, archivedChatSet]);

  /**
   * Blueprint §08: one flat WhatsApp-style inset list — no v1 community
   * accordions or yellow notice blocks. Active conversations lead by recency;
   * empty rooms follow with your cohort and department rooms first so a new
   * student still finds class immediately.
   */
  const flatListChats = useMemo(() => {
    const emptyRank = (chat: ChatThread) => {
      if (chat.type === 'department') {
        const mine = chat.department === currentUser.department;
        const cohort =
          chat.level === currentUser.level ||
          chat.level === formatCompactLevelLabel(currentUser.level, currentUser.is_alumni);
        return mine ? (cohort ? 0 : 1) : 2;
      }
      if (chat.type === 'general') return 3;
      if (chat.type === 'custom') return 4;
      return 5;
    };
    const unpinned = [...sortedChats.groups, ...sortedChats.dms].sort((a, b) => {
      const ta = emptyThreadIds.has(a.id) ? 0 : a.lastMessageAt?.toMillis?.() ?? 0;
      const tb = emptyThreadIds.has(b.id) ? 0 : b.lastMessageAt?.toMillis?.() ?? 0;
      if (ta > 0 && tb > 0) return tb - ta;
      if (ta > 0) return -1;
      if (tb > 0) return 1;
      return (
        emptyRank(a) - emptyRank(b) ||
        getChatDisplayTitle(a).localeCompare(getChatDisplayTitle(b))
      );
    });
    const showPinnedRows = Boolean(trimmedSearch) || listFilter !== 'all' || showArchived;
    return showPinnedRows ? [...sortedChats.pinned, ...unpinned] : unpinned;
  }, [
    sortedChats,
    emptyThreadIds,
    trimmedSearch,
    listFilter,
    showArchived,
    currentUser.department,
    currentUser.level,
    currentUser.is_alumni,
  ]);

  const showPinnedGrid = !trimmedSearch && listFilter === 'all' && !showArchived;
  // Final §7.2 `.classroom` rail: your class & official rooms first, then any
  // pinned chats, followed by the dashed `+ Join class` tile.
  const roomRailChats = useMemo(() => {
    if (!showPinnedGrid) return [];
    const seen = new Set<string>();
    const out: ChatThread[] = [];
    const rooms = chats.filter(
      (c) =>
        (c.type === 'department' || c.type === 'general') &&
        !archivedChatSet.has(c.id) &&
        (c.isMember !== false || c.type === 'general')
    );
    for (const c of [...rooms, ...sortedChats.pinned]) {
      if (seen.has(c.id) || archivedChatSet.has(c.id)) continue;
      seen.add(c.id);
      out.push(c);
      if (out.length >= 6) break;
    }
    return out;
  }, [showPinnedGrid, chats, sortedChats.pinned, archivedChatSet]);

  const clearImageDraft = () => {
    if (imagePreviewUrlRef.current) {
      URL.revokeObjectURL(imagePreviewUrlRef.current);
      imagePreviewUrlRef.current = null;
    }
    setImageDraft(null);
  };

  const stopTypingForChat = (chatId: string | null) => {
    if (typingIdleTimerRef.current !== null) {
      window.clearTimeout(typingIdleTimerRef.current);
      typingIdleTimerRef.current = null;
    }
    if (chatId && activeTypingChatIdRef.current === chatId) {
      activeTypingChatIdRef.current = null;
      lastTypingSentAtRef.current = 0;
      clearTypingStatus(chatId, currentUser.uid).catch((err) => {
        console.error('Failed clearing typing status:', err);
      });
    }
  };

  /**
   * Android back: close the topmost layer on screen. Returning false hands the
   * press to App, which then leaves the conversation.
   */
  const closeTopOverlay = (): boolean => {
    if (lightboxImage) {
      setLightboxImage(null);
      return true;
    }
    if (activeViewOnceModal) {
      setActiveViewOnceModal(null);
      return true;
    }
    if (previewFile) {
      setPreviewFile(null);
      return true;
    }
    if (pollModalOpen) {
      setPollModalOpen(false);
      return true;
    }
    if (groupInfoOpen) {
      setGroupInfoOpen(false);
      return true;
    }
    if (eventModalOpen) {
      setEventModalOpen(false);
      return true;
    }
    if (contactModalOpen) {
      setContactModalOpen(false);
      return true;
    }
    if (radarModalOpen) {
      setRadarModalOpen(false);
      return true;
    }
    if (starredModalOpen) {
      setStarredModalOpen(false);
      return true;
    }
    if (profileModalUid) {
      setProfileModalUid(null);
      return true;
    }
    if (inChatSearchOpen) {
      setInChatSearchOpen(false);
      return true;
    }
    if (attachmentMenuOpen) {
      setAttachmentMenuOpen(false);
      return true;
    }
    if (createGroupOpen) {
      setCreateGroupOpen(false);
      return true;
    }
    if (newChatOpen) {
      setNewChatOpen(false);
      return true;
    }
    if (confirmDeleteMsg) {
      setConfirmDeleteMsg(null);
      return true;
    }
    if (actionSheetMsgId) {
      setActionSheetMsgId(null);
      return true;
    }
    if (replyingTo || editingMessage) {
      setReplyingTo(null);
      setEditingMessage(null);
      return true;
    }
    return false;
  };

  const hasOpenOverlay = Boolean(
    lightboxImage ||
      previewFile ||
      activeViewOnceModal ||
      pollModalOpen ||
      groupInfoOpen ||
      eventModalOpen ||
      contactModalOpen ||
      radarModalOpen ||
      starredModalOpen ||
      profileModalUid ||
      inChatSearchOpen ||
      attachmentMenuOpen ||
      createGroupOpen ||
      newChatOpen ||
      callsSheetOpen ||
      threadMenuOpen ||
      actionSheetMsgId ||
      confirmDeleteMsg
  );

  useAndroidBack(true, closeTopOverlay);
  useBodyScrollLock(hasOpenOverlay);

  useEffect(() => {
    setSendError(null);
    // A draft belongs to the conversation it was typed in; never carry it across.
    setDraft('');
    setMessagesError(null);
    setExpandedReceiptMsgId(null);
    setActionSheetMsgId(null);
    setActionSheetMsgId(null);
    setReplyingTo(null);
    setEditingMessage(null);
    setConfirmDeleteMsg(null);
    setSwipeOffset(null);
    setHighlightedMsgId(null);
    setPollModalOpen(false);
    setAttachmentMenuOpen(false);
    clearImageDraft();
    setDocDraft(null);
    setMediaCaption('');
    setViewOncePhoto(false);
    setViewOnceVoice(false);
    setActiveViewOnceModal(null);
    setInChatSearchOpen(false);
    setInChatSearchQuery('');
    setInChatSearchActiveIdx(0);
    setGroupInfoOpen(false);
    setGroupInfoTab('members');
    setGroupMemberDocs([]);
    setEventModalOpen(false);
    setContactModalOpen(false);
    setLightboxImage(null);
    setPreviewFile(null);
    setRadarModalOpen(false);
    setShowScrollToBottom(false);
    setUnseenBelowCount(0);
    isNearBottomRef.current = true;
    prevMessageCountRef.current = 0;
    cancelVoiceRecording();
    if (!activeChatId) {
      setMessages([]);
      setPendingMessageIds(new Set());
      setReadReceipts([]);
      setReadReceiptsLoaded(false);
      setTypingStatuses([]);
      return;
    }

    setLoadingMessages(true);
    setHasMoreOlderMessages(false);
    setLoadingOlderMessages(false);
    setReadReceiptsLoaded(false);
    setTypingStatuses([]);

    const roomHandle = subscribeToChatRoom(activeChatId, currentUser, userMap, {
      onMessages: (list) => {
        setPendingMessageIds(new Set());
        setMessages(list);
        setMessagesError(null);
        setEmptyThreadIds((prev) => {
          const has = prev.has(activeChatId);
          if (list.length === 0 && !has) {
            const next = new Set(prev);
            next.add(activeChatId);
            return next;
          }
          if (list.length > 0 && has) {
            const next = new Set(prev);
            next.delete(activeChatId);
            return next;
          }
          return prev;
        });
        setLoadingMessages(false);
      },
      onReadReceipts: (receipts) => {
        setReadReceipts(receipts);
        setReadReceiptsLoaded(true);
      },
      onTypingStatuses: (typing) => {
        setTypingNowMs(Date.now());
        setTypingStatuses(typing);
      },
      onHasMoreOlder: (hasMore) => {
        setHasMoreOlderMessages(hasMore);
      },
      onError: (message) => {
        setMessagesError(message);
        setLoadingMessages(false);
      },
    });
    chatRoomHandleRef.current = roomHandle;

    return () => {
      roomHandle.unsubscribe();
      if (chatRoomHandleRef.current === roomHandle) {
        chatRoomHandleRef.current = null;
      }
      stopTypingForChat(activeChatId);
    };
  }, [activeChatId, currentUser.uid, roomReloadKey]);

  useEffect(() => {
    const hasPeerTypingDocs = typingStatuses.some((t) => t.uid !== currentUser.uid);
    if (!hasPeerTypingDocs) return;
    setTypingNowMs(Date.now());
    const interval = window.setInterval(() => {
      setTypingNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [typingStatuses, currentUser.uid]);

  // Ensure this user's readReceipt stays synced with the newest incoming message seen
  useEffect(() => {
    if (!activeChatId || !readReceiptsLoaded) return;
    const myReceipt = readReceipts.find((r) => r.uid === currentUser.uid);
    const myReceiptMs = myReceipt?.lastReadAt?.toMillis() ?? 0;

    let latestOtherMsgMs = 0;
    for (const m of messages) {
      if (m.senderId === currentUser.uid || pendingMessageIds.has(m.id)) continue;
      const ms = m.createdAt?.toMillis() ?? 0;
      if (ms > latestOtherMsgMs) latestOtherMsgMs = ms;
    }

    const needsInitialSeed = !myReceipt && !seededReceiptChatsRef.current.has(activeChatId);
    const needsAdvance =
      latestOtherMsgMs > myReceiptMs &&
      (lastSyncedReadMsgRef.current[activeChatId] ?? 0) < latestOtherMsgMs;

    if (!needsInitialSeed && !needsAdvance) return;

    if (needsInitialSeed) {
      seededReceiptChatsRef.current.add(activeChatId);
    }
    if (latestOtherMsgMs > 0) {
      lastSyncedReadMsgRef.current[activeChatId] = Math.max(
        lastSyncedReadMsgRef.current[activeChatId] ?? 0,
        latestOtherMsgMs
      );
    }

    markChatAsRead(currentUser.uid, activeChatId, currentUser.fullName).catch((err) => {
      console.error('Failed updating read receipt:', err);
    });
  }, [
    activeChatId,
    readReceiptsLoaded,
    readReceipts,
    messages,
    pendingMessageIds,
    currentUser.uid,
    currentUser.fullName,
  ]);

  const scrollToMessage = (messageId: string) => {
    if (!messageId) return;
    const el = msgRefs.current[messageId];
    if (!el) {
      setSendError('That message is not in the currently loaded messages. Try loading older messages.');
      return;
    }
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightedMsgId(messageId);
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedMsgId((prev) => (prev === messageId ? null : prev));
      highlightTimerRef.current = null;
    }, 2400);
  };

  useEffect(() => {
    const activeJump = jumpToMessage || internalJumpTarget;
    if (!activeJump) return;
    if (loadingMessages || activeChatId !== activeJump.chatId) return;

    const timer = window.setTimeout(() => {
      scrollToMessage(activeJump.messageId);
      if (jumpToMessage && activeJump === jumpToMessage) {
        onClearJumpToMessage?.();
      } else {
        setInternalJumpTarget(null);
      }
    }, 90);
    return () => window.clearTimeout(timer);
  }, [jumpToMessage, internalJumpTarget, loadingMessages, activeChatId, messages.length]);

  const handleFeedScroll = () => {
    const el = feedContainerRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distFromBottom <= 100;
    isNearBottomRef.current = nearBottom;
    setShowScrollToBottom(!nearBottom);
    if (nearBottom) {
      setUnseenBelowCount(0);
    }
  };

  const jumpToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    isNearBottomRef.current = true;
    setShowScrollToBottom(false);
    setUnseenBelowCount(0);
  };

  useEffect(() => {
    const pendingJump = jumpToMessage || internalJumpTarget;
    if (pendingJump && pendingJump.chatId === activeChatId) return;
    const prevCount = prevMessageCountRef.current;
    const nextCount = messages.length;
    prevMessageCountRef.current = nextCount;
    if (nextCount === 0) return;

    const latestMsg = messages[nextCount - 1];
    const isInitialLoad = prevCount === 0;
    const sentByMe = latestMsg?.senderId === currentUser.uid;
    if (isInitialLoad || isNearBottomRef.current || sentByMe) {
      messagesEndRef.current?.scrollIntoView({
        behavior: isInitialLoad ? 'auto' : 'smooth',
      });
      setUnseenBelowCount(0);
    } else if (nextCount > prevCount) {
      setUnseenBelowCount((c) => c + (nextCount - prevCount));
    }
  }, [messages.length, activeChatId, jumpToMessage, internalJumpTarget, currentUser.uid, messages]);

  const handleDraftChange = (nextValue: string) => {
    setDraft(nextValue);
    if (!activeChat || isDmBlocked) return;

    if (!nextValue.trim()) {
      stopTypingForChat(activeChat.id);
      return;
    }

    if (typingIdleTimerRef.current !== null) {
      window.clearTimeout(typingIdleTimerRef.current);
    }
    typingIdleTimerRef.current = window.setTimeout(() => {
      stopTypingForChat(activeChat.id);
    }, 4000);

    const now = Date.now();
    if (
      activeTypingChatIdRef.current !== activeChat.id ||
      now - lastTypingSentAtRef.current >= 2500
    ) {
      activeTypingChatIdRef.current = activeChat.id;
      lastTypingSentAtRef.current = now;
      setTypingStatus(activeChat.id, currentUser).catch((err) => {
        console.error('Failed setting typing status:', err);
      });
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat || !draft.trim()) return;
    if (isDmBlocked) return;

    if (editingMessage) {
      if (savingEdit) return;
      const trimmed = draft.trim();
      if (trimmed === editingMessage.text.trim()) {
        setEditingMessage(null);
        setDraft('');
        return;
      }
      setSavingEdit(true);
      setSendError(null);
      try {
        await editTextMessage(activeChat.id, editingMessage.id, trimmed);
        setEditingMessage(null);
        setDraft('');
        stopTypingForChat(activeChat.id);
      } catch (err) {
        setSendError(
          err instanceof Error
            ? err.message
            : 'Message could not be edited (15-minute window may have expired).'
        );
      } finally {
        setSavingEdit(false);
      }
      return;
    }

    const textToSend = draft;
    const replyTarget = activeReplyTarget;
    haptic('medium');
    setDraft('');
    setReplyingTo(null);
    setSendError(null);
    stopTypingForChat(activeChat.id);
    sendMessage(activeChat.id, currentUser, textToSend, replyTarget).catch((err) => {
      console.error('Failed to send message:', err);
      setDraft((prev) => (prev ? prev : textToSend));
      setSendError(err instanceof Error ? err.message : 'Message could not be sent.');
    });
  };


  const stopMediaTracks = () => {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
  };

  const cancelVoiceRecording = () => {
    recorderActionRef.current = 'cancel';
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore stop errors during cleanup
      }
    }
    stopMediaTracks();
    audioChunksRef.current = [];
    recordingTargetChatIdRef.current = null;
    if (voicePreviewUrlRef.current) {
      URL.revokeObjectURL(voicePreviewUrlRef.current);
      voicePreviewUrlRef.current = null;
    }
    setRecordingPhase('idle');
    setRecordingSec(0);
    setRecordedVoiceDraft(null);
    setViewOnceVoice(false);
  };

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
      if (reportTimerRef.current !== null) {
        window.clearTimeout(reportTimerRef.current);
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (voicePreviewUrlRef.current) {
        URL.revokeObjectURL(voicePreviewUrlRef.current);
        voicePreviewUrlRef.current = null;
      }
      if (imagePreviewUrlRef.current) {
        URL.revokeObjectURL(imagePreviewUrlRef.current);
        imagePreviewUrlRef.current = null;
      }
      recorderActionRef.current = 'cancel';
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore unmount cleanup errors
        }
      }
      stopMediaTracks();
    };
  }, []);

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const startLongPress = (msgId: string) => {
    clearLongPressTimer();
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      haptic('selection');
      setActionSheetMsgId(msgId);
    }, 420);
  };

  const startReplyToMessage = (msg: ChatMessage) => {
    if (msg.deletedAt || pendingMessageIds.has(msg.id)) return;
    setEditingMessage(null);
    setActionSheetMsgId(null);
    setActionSheetMsgId(null);
    setReplyingTo(msg);
    window.setTimeout(() => composerInputRef.current?.focus(), 40);
  };

  const startEditMessage = (msg: ChatMessage) => {
    if (msg.deletedAt || pendingMessageIds.has(msg.id)) return;
    setReplyingTo(null);
    setActionSheetMsgId(null);
    setActionSheetMsgId(null);
    setAttachmentMenuOpen(false);
    setEditingMessage(msg);
    setDraft(msg.text);
    window.setTimeout(() => composerInputRef.current?.focus(), 40);
  };

  const handleToggleStarMessage = async (msg: ChatMessage) => {
    if (!activeChat || msg.deletedAt || pendingMessageIds.has(msg.id)) return;
    if (starringMsgId === msg.id) return;
    setStarringMsgId(msg.id);
    setActionSheetMsgId(null);
    try {
      if (starredIdSet.has(msg.id)) {
        await unstarMessageForUser(currentUser.uid, msg.id);
      } else {
        await starMessageForUser(currentUser.uid, activeChat, msg);
      }
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Could not update saved message.');
    } finally {
      setStarringMsgId(null);
    }
  };

  const handleTogglePinMessageInGroup = async (msg: ChatMessage) => {
    if (!activeChat || activeChat.type === 'dm' || pinningMsgBusy || msg.deletedAt) return;
    setPinningMsgBusy(true);
    setActionSheetMsgId(null);
    try {
      if (activeChat.pinnedMessageId === msg.id) {
        await unpinMessageInGroup(activeChat.id);
      } else {
        await pinMessageInGroup(activeChat.id, msg, currentUser);
      }
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Could not update pinned message.');
    } finally {
      setPinningMsgBusy(false);
    }
  };

  const handleUnpinBanner = async () => {
    if (!activeChat || activeChat.type === 'dm' || pinningMsgBusy) return;
    setPinningMsgBusy(true);
    try {
      await unpinMessageInGroup(activeChat.id);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Could not unpin message.');
    } finally {
      setPinningMsgBusy(false);
    }
  };

  const handleTogglePinChat = async (chatId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (pinningChatId === chatId) return;
    setPinningChatId(chatId);
    setChatPinNotice(null);
    try {
      await togglePinChatForUser(currentUser.uid, chatId, pinnedChatIds);
    } catch (err) {
      setChatPinNotice(
        err instanceof Error
          ? err.message
          : `You can pin up to ${MAX_PINNED_CHATS} chats.`
      );
    } finally {
      setPinningChatId(null);
    }
  };

  const handleConfirmDeleteMessage = async () => {
    if (!activeChat || !confirmDeleteMsg || deletingMsgBusy) return;
    setDeletingMsgBusy(true);
    setSendError(null);
    try {
      await deleteMessageForEveryone(activeChat.id, confirmDeleteMsg.id, currentUser);
      if (activeChat.type !== 'dm' && activeChat.pinnedMessageId === confirmDeleteMsg.id) {
        // Any sender can end up deleting their own message while it is pinned,
        // and privileged moderators can delete anyone's message — either way the
        // pin must not linger on a removed message. Best effort: the server
        // enforces chat-update permissions, so log and move on if it fails.
        unpinMessageInGroup(activeChat.id).catch((err) => {
          console.error('Failed unpinning deleted message:', err);
        });
      }
      if (replyingTo?.id === confirmDeleteMsg.id) setReplyingTo(null);
      if (editingMessage?.id === confirmDeleteMsg.id) {
        setEditingMessage(null);
        setDraft('');
      }
      if (starredIdSet.has(confirmDeleteMsg.id)) {
        unstarMessageForUser(currentUser.uid, confirmDeleteMsg.id).catch(() => {});
      }
      setConfirmDeleteMsg(null);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Could not delete message.');
    } finally {
      setDeletingMsgBusy(false);
    }
  };

  const handleToggleReaction = (msgId: string, emoji: string) => {
    if (!activeChat || isDmBlocked) return;
    setActionSheetMsgId(null);
    toggleMessageReaction(activeChat.id, msgId, currentUser.uid, emoji).catch((err) => {
      console.error('Failed toggling reaction:', err);
    });
  };

  const pickSupportedAudioMimeType = (): string | undefined => {
    if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
      return undefined;
    }
    const candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus',
      'audio/mp4',
    ];
    return candidates.find((type) => MediaRecorder.isTypeSupported(type));
  };

  const dispatchVoiceNote = async (targetChatId: string, audioBlob: Blob, durationSec: number) => {
    setSendingVoice(true);
    setSendError(null);
    const replyTarget = activeReplyTarget;
    const sendAsViewOnce = viewOnceVoice;
    try {
      haptic('medium');
      await sendVoiceMessage(
        targetChatId,
        currentUser,
        audioBlob,
        durationSec,
        replyTarget,
        sendAsViewOnce
      );
      if (voicePreviewUrlRef.current) {
        URL.revokeObjectURL(voicePreviewUrlRef.current);
        voicePreviewUrlRef.current = null;
      }
      setReplyingTo(null);
      setRecordingPhase('idle');
      setRecordedVoiceDraft(null);
      setRecordingSec(0);
      setViewOnceVoice(false);
    } catch (err) {
      console.error('Failed sending voice note:', err);
      setSendError(err instanceof Error ? err.message : 'Voice note could not be sent.');
    } finally {
      setSendingVoice(false);
    }
  };

  const startVoiceRecording = async () => {
    if (!activeChat || isDmBlocked || recordingPhase !== 'idle' || sendingVoice) return;
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setSendError('Voice recording is not supported in this browser.');
      return;
    }

    setSendError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      recordingTargetChatIdRef.current = activeChat.id;
      recorderActionRef.current = 'preview';

      const mimeType = pickSupportedAudioMimeType();
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(
          stream,
          mimeType ? { mimeType, audioBitsPerSecond: 24000 } : { audioBitsPerSecond: 24000 }
        );
      } catch {
        recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      }
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const action = recorderActionRef.current;
        const targetChatId = recordingTargetChatIdRef.current;
        const elapsedSec = Math.max(
          1,
          Math.min(
            MAX_VOICE_NOTE_SECONDS,
            Math.round((Date.now() - recordingStartedAtRef.current) / 1000)
          )
        );
        const chunks = [...audioChunksRef.current];
        const finalMime = recorder.mimeType || mimeType || 'audio/webm';

        stopMediaTracks();
        audioChunksRef.current = [];

        if (action === 'cancel' || chunks.length === 0) {
          setRecordingPhase('idle');
          setRecordingSec(0);
          return;
        }

        try {
          const blob = new Blob(chunks, { type: finalMime });
          if (blob.size > MAX_VOICE_NOTE_BYTES) {
            setSendError('Voice note exceeds the 5 MB limit. Please record a shorter clip.');
            setRecordingPhase('idle');
            setRecordingSec(0);
            return;
          }

          if (action === 'send' && targetChatId) {
            await dispatchVoiceNote(targetChatId, blob, elapsedSec);
          } else {
            if (voicePreviewUrlRef.current) {
              URL.revokeObjectURL(voicePreviewUrlRef.current);
            }
            const previewUrl = URL.createObjectURL(blob);
            voicePreviewUrlRef.current = previewUrl;
            setRecordedVoiceDraft({ blob, previewUrl, durationSec: elapsedSec });
            setRecordingPhase('preview');
          }
        } catch (err) {
          console.error('Failed processing voice note:', err);
          setSendError('Could not process recorded audio.');
          setRecordingPhase('idle');
          setRecordingSec(0);
        }
      };

      recordingStartedAtRef.current = Date.now();
      setRecordingSec(0);
      setRecordingPhase('recording');
      recorder.start(250);

      recordingTimerRef.current = window.setInterval(() => {
        const secs = Math.floor((Date.now() - recordingStartedAtRef.current) / 1000);
        setRecordingSec(Math.min(MAX_VOICE_NOTE_SECONDS, secs));
        if (secs >= MAX_VOICE_NOTE_SECONDS && mediaRecorderRef.current?.state === 'recording') {
          recorderActionRef.current = 'preview';
          mediaRecorderRef.current.stop();
        }
      }, 250);
    } catch (err) {
      stopMediaTracks();
      setRecordingPhase('idle');
      const errName = err instanceof DOMException ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setSendError('Microphone access denied. Allow microphone permission to send voice notes.');
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setSendError('No microphone detected on this device.');
      } else {
        setSendError('Could not start voice recording.');
      }
    }
  };

  const stopAndPreviewVoiceRecording = () => {
    if (recordingPhase !== 'recording') return;
    recorderActionRef.current = 'preview';
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  const sendVoiceRecordingNow = async () => {
    if (!activeChat || isDmBlocked || sendingVoice) return;
    if (recordingPhase === 'recording') {
      recorderActionRef.current = 'send';
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      return;
    }
    if (recordingPhase === 'preview' && recordedVoiceDraft) {
      await dispatchVoiceNote(
        activeChat.id,
        recordedVoiceDraft.blob,
        recordedVoiceDraft.durationSec
      );
    }
  };

  const handleCopyMessageText = async (msg: ChatMessage) => {
    const textToCopy = (msg.text || '').trim();
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedMsgId(msg.id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedMsgId((prev) => (prev === msg.id ? null : prev));
        setActionSheetMsgId(null);
      }, 900);
    } catch {
      setSendError('Could not copy message to clipboard.');
      setActionSheetMsgId(null);
    }
  };

  const handleToggleBlock = async () => {
    if (!activeChat || activeChat.type !== 'dm' || blockingBusy) return;
    const peer = getDmPeer(activeChat);
    if (!peer) return;
    const iBlocked = Boolean(currentUser.blockedUsers?.includes(peer.uid));
    setBlockingBusy(true);
    setSendError(null);
    try {
      await toggleBlockUser(
        currentUser.uid,
        currentUser.blockedUsers || [],
        peer.uid,
        !iBlocked
      );
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Could not update block status.');
    } finally {
      setBlockingBusy(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat || !reportingMessage || submittingReport) return;
    setSubmittingReport(true);
    setSendError(null);
    try {
      await submitMessageReport(
        activeChat,
        reportingMessage,
        currentUser,
        reportReason,
        reportDetails
      );
      setReportingMessage(null);
      setReportDetails('');
      setReportReason('Spam');
      setReportBanner('Message reported to GSU Connect admins.');
      if (reportTimerRef.current !== null) {
        window.clearTimeout(reportTimerRef.current);
      }
      reportTimerRef.current = window.setTimeout(() => setReportBanner(null), 4000);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Could not submit report. Please try again.');
    } finally {
      setSubmittingReport(false);
    }
  };

  const openPollCreator = () => {
    if (!activeChat || activeChat.type === 'dm') return;
    setPollQuestion('');
    setPollOptions(['', '']);
    setPollFormError(null);
    setPollModalOpen(true);
  };

  const handleCreatePollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat || activeChat.type === 'dm' || sendingPoll) return;
    const cleanedQuestion = pollQuestion.trim();
    const cleanedOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
    if (cleanedQuestion.length < 2) {
      setPollFormError('Please enter a poll question (at least 2 characters).');
      return;
    }
    if (cleanedOptions.length < 2) {
      setPollFormError('Please fill in at least 2 poll options.');
      return;
    }

    setPollFormError(null);
    setSendingPoll(true);
    try {
      await sendPollMessage(
        activeChat.id,
        currentUser,
        cleanedQuestion,
        cleanedOptions,
        activeReplyTarget
      );
      setReplyingTo(null);
      setPollModalOpen(false);
      setPollQuestion('');
      setPollOptions(['', '']);
    } catch (err) {
      setPollFormError(err instanceof Error ? err.message : 'Failed creating poll.');
    } finally {
      setSendingPoll(false);
    }
  };

  const handleVotePoll = async (msg: ChatMessage, optionIndex: number) => {
    if (!activeChat || activeChat.type === 'dm' || pendingMessageIds.has(msg.id)) return;
    const currentVote = msg.pollVotes?.[currentUser.uid];
    if (currentVote === optionIndex) return;
    setVotingMsgId(msg.id);
    try {
      await voteOnPoll(activeChat.id, msg.id, currentUser.uid, optionIndex);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Could not record your vote.');
    } finally {
      setVotingMsgId(null);
    }
  };

  const compressImageToBlob = (
    file: File
  ): Promise<{ blob: Blob; previewUrl: string; fileSizeBytes: number }> =>
    new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = async () => {
        URL.revokeObjectURL(objectUrl);
        const maxDim = 1600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not initialize image processor.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        for (const quality of [0.8, 0.68, 0.55]) {
          const blob = await new Promise<Blob | null>((res) =>
            canvas.toBlob((b) => res(b), 'image/jpeg', quality)
          );
          if (blob && blob.size <= MAX_CHAT_IMAGE_BYTES) {
            const previewUrl = URL.createObjectURL(blob);
            resolve({ blob, previewUrl, fileSizeBytes: blob.size });
            return;
          }
        }
        reject(new Error('Image exceeds the 5 MB limit after compression.'));
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Unsupported or corrupted image file.'));
      };
      img.src = objectUrl;
    });

  const handleGalleryFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeChat || isDmBlocked) return;
    if (!file.type.startsWith('image/')) {
      setSendError('Please select a valid image file (PNG, JPG, WebP, or GIF).');
      return;
    }
    setSendError(null);
    try {
      const { blob, previewUrl, fileSizeBytes } = await compressImageToBlob(file);
      if (imagePreviewUrlRef.current) {
        URL.revokeObjectURL(imagePreviewUrlRef.current);
      }
      imagePreviewUrlRef.current = previewUrl;
      setMediaCaption('');
      setViewOncePhoto(false);
      setDocDraft(null);
      setImageDraft({
        blob,
        previewUrl,
        fileName: file.name || 'photo.jpg',
        fileSizeBytes,
      });
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Failed to load selected image.');
    }
  };

  const handleDocumentFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeChat || isDmBlocked) return;
    setSendError(null);

    if (file.size <= 0) {
      setSendError('The selected document is empty.');
      return;
    }
    if (file.size > MAX_CHAT_DOCUMENT_BYTES) {
      setSendError(
        `Document "${file.name}" (${formatFileSize(file.size)}) exceeds the 5 MB chat limit. Larger handouts can be shared in Repository.`
      );
      return;
    }

    setMediaCaption('');
    clearImageDraft();
    setDocDraft({
      file,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      fileSizeBytes: file.size,
    });
  };

  const handleSendImageDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat || !imageDraft || sendingMedia) return;
    setSendingMedia(true);
    setSendError(null);
    try {
      haptic('medium');
      await sendImageMessage(
        activeChat.id,
        currentUser,
        imageDraft.blob,
        imageDraft.fileName,
        viewOncePhoto ? '' : mediaCaption,
        activeReplyTarget,
        viewOncePhoto
      );
      setReplyingTo(null);
      clearImageDraft();
      setMediaCaption('');
      setViewOncePhoto(false);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Photo could not be sent.');
    } finally {
      setSendingMedia(false);
    }
  };

  const handleSendDocDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat || !docDraft || sendingMedia) return;
    setSendingMedia(true);
    setSendError(null);
    try {
      haptic('medium');
      await sendDocumentMessage(
        activeChat.id,
        currentUser,
        docDraft.file,
        mediaCaption,
        activeReplyTarget
      );
      setReplyingTo(null);
      setDocDraft(null);
      setMediaCaption('');
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Document could not be sent.');
    } finally {
      setSendingMedia(false);
    }
  };

  const openEventCreator = () => {
    if (!activeChat || isDmBlocked) return;
    setAttachmentMenuOpen(false);
    setEventTitle('');
    setEventDate(localDateKey());
    setEventTime('10:00 AM');
    setEventVenue('');
    setEventNotes('');
    setEventFormError(null);
    setEventModalOpen(true);
  };

  const handleSendCalendarPresetEvent = async (ev: CalendarEvent) => {
    if (!activeChat || isDmBlocked || sendingEvent) return;
    setSendingEvent(true);
    setEventFormError(null);
    try {
      await sendEventMessage(
        activeChat.id,
        currentUser,
        {
          title: ev.title,
          date: ev.date,
          time: ev.startTime
            ? ev.endTime
              ? `${ev.startTime} - ${ev.endTime}`
              : ev.startTime
            : '09:00 AM',
          venue: ev.venue || 'GSU Main Campus',
          notes: ev.description || `${ev.eventType.replace('_', ' ')} · ${ev.department}`,
        },
        activeReplyTarget
      );
      setReplyingTo(null);
      setEventModalOpen(false);
    } catch (err) {
      setEventFormError(err instanceof Error ? err.message : 'Could not share event.');
    } finally {
      setSendingEvent(false);
    }
  };

  const handleSendCustomEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat || isDmBlocked || sendingEvent) return;
    setSendingEvent(true);
    setEventFormError(null);
    try {
      await sendEventMessage(
        activeChat.id,
        currentUser,
        {
          title: eventTitle,
          date: eventDate,
          time: eventTime,
          venue: eventVenue,
          notes: eventNotes,
        },
        activeReplyTarget
      );
      setReplyingTo(null);
      setEventModalOpen(false);
    } catch (err) {
      setEventFormError(err instanceof Error ? err.message : 'Could not share event.');
    } finally {
      setSendingEvent(false);
    }
  };

  const openContactPicker = () => {
    if (!activeChat || isDmBlocked) return;
    setAttachmentMenuOpen(false);
    setContactSearch('');
    setContactModalOpen(true);
  };

  const handleShareContact = async (person: AppUser) => {
    if (!activeChat || isDmBlocked || sendingContact) return;
    setSendingContact(true);
    setSendError(null);
    try {
      await sendContactMessage(activeChat.id, currentUser, person, activeReplyTarget);
      setReplyingTo(null);
      setContactModalOpen(false);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Contact could not be shared.');
    } finally {
      setSendingContact(false);
    }
  };

  const handleMessageSharedContact = async (msg: ChatMessage) => {
    if (!msg.contactUid || msg.contactUid === currentUser.uid || openingContactDmUid) return;
    const targetUser: AppUser = userMap.get(msg.contactUid) || {
      uid: msg.contactUid,
      fullName: msg.contactName || 'GSU Member',
      email: '',
      department: msg.contactDepartment || 'General',
      level: ((msg.contactLevel as AcademicLevel) || '100'),
      idNumber: msg.contactIdNumber || '',
      idNumberNormalized: normalizeIdNumber(msg.contactIdNumber || ''),
      accountType: msg.contactRole === 'lecturer' || msg.contactLevel === 'Staff' ? 'staff' : 'student',
      role: msg.contactRole || 'student',
      status: 'approved',
      createdAt: null,
    };

    setOpeningContactDmUid(msg.id);
    try {
      const dmChatId = await openOrCreateDmChat(currentUser, targetUser);
      onSelectChat(dmChatId);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Could not open direct chat.');
    } finally {
      setOpeningContactDmUid(null);
    }
  };

  const upcomingCalendarEvents = useMemo(() => {
    const today = localDateKey();
    return [...calendarEvents]
      .filter((ev) => ev.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 6);
  }, [calendarEvents]);

  useEffect(() => {
    if (!contactModalOpen) {
      setContactRemoteResults([]);
      return;
    }
    const q = contactSearch.trim();
    if (q.length < 2) {
      setContactRemoteResults([]);
      return;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      searchPeople(q)
        .then((res) => {
          if (active) setContactRemoteResults(res);
        })
        .catch(() => {
          if (active) setContactRemoteResults([]);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [contactModalOpen, contactSearch]);

  const filteredContactCandidates = useMemo(() => {
    const q = contactSearch.trim().toLowerCase();
    const qNorm = normalizeIdNumber(contactSearch);
    const mergedMap = new Map<string, AppUser>();
    approvedUsers.forEach((u) => mergedMap.set(u.uid, u));
    contactRemoteResults.forEach((u) => mergedMap.set(u.uid, u));
    return Array.from(mergedMap.values())
      .filter((u) => u.uid !== currentUser.uid)
      .filter((u) => {
        if (!q) return true;
        return (
          u.fullName.toLowerCase().includes(q) ||
          u.department.toLowerCase().includes(q) ||
          (canViewMemberIdNumber(currentUser, u.uid) &&
            Boolean(qNorm) &&
            normalizeIdNumber(u.idNumber).includes(qNorm))
        );
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [approvedUsers, contactRemoteResults, currentUser.uid, contactSearch]);

  const activeDmPeer = useMemo(
    () => (activeChat?.type === 'dm' ? getDmPeer(activeChat) : null),
    [activeChat, userMap, currentUser.uid]
  );
  const iBlockedDm = Boolean(
    activeDmPeer && currentUser.blockedUsers?.includes(activeDmPeer.uid)
  );
  const peerBlockedDm = Boolean(
    activeDmPeer && activeDmPeer.blockedUsers?.includes(currentUser.uid)
  );
  const isDmBlocked = Boolean(iBlockedDm || peerBlockedDm);
  // Focus mode silences social chats during a class; official channels still reach
  // the student, which is the whole point of the mode.
  const focusQuiet = Boolean(
    focusMode?.active &&
      activeChat &&
      activeChat.type !== 'general' &&
      activeChat.type !== 'department'
  );

  useEffect(() => {
    if (isDmBlocked && activeChatId) {
      stopTypingForChat(activeChatId);
      cancelVoiceRecording();
      setAttachmentMenuOpen(false);
    }
  }, [isDmBlocked, activeChatId]);

  useEffect(() => {
    if (!attachmentMenuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-attachment-area="true"]')) return;
      setAttachmentMenuOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAttachmentMenuOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [attachmentMenuOpen]);

  const activeTypers = useMemo(() => {
    return typingStatuses
      .filter((t) => {
        if (t.uid === currentUser.uid) return false;
        const tsMs = t.lastTypedAt?.toMillis();
        if (!tsMs) return false;
        return typingNowMs - tsMs <= TYPING_INDICATOR_WINDOW_MS;
      })
      .map((t) => userMap.get(t.uid)?.fullName || t.fullName);
  }, [typingStatuses, currentUser.uid, typingNowMs, userMap]);

  const typingSummary = useMemo(() => {
    if (activeTypers.length === 0) return '';
    if (activeTypers.length === 1) return `${activeTypers[0]} is typing...`;
    if (activeTypers.length === 2) {
      return `${activeTypers[0]} and ${activeTypers[1]} are typing...`;
    }
    const extraCount = activeTypers.length - 2;
    return `${activeTypers[0]}, ${activeTypers[1]} and ${extraCount} ${
      extraCount === 1 ? 'other' : 'others'
    } are typing...`;
  }, [activeTypers]);

  const isMemberOnline = (u?: Pick<AppUser, 'uid' | 'lastSeen'> | null): boolean => {
    if (!u) return false;
    if (onlineUserIds) return onlineUserIds.has(u.uid);
    return isUserOnline(u.lastSeen, nowMs);
  };

  const activeGroupOnlineCount = useMemo(() => {
    if (!activeChat || activeChat.type === 'dm') return 0;
    const key = activeChat.accessKey || '';
    const scopedUsers = approvedUsers.filter((u) => {
      if (activeChat.type === 'general' || key === 'all') return true;
      if (activeChat.type === 'department' || key.startsWith('deptLevel:')) {
        return u.department === activeChat.department && u.level === activeChat.level;
      }
      if (key.startsWith('dept:')) {
        return u.department === activeChat.department;
      }
      return false;
    });
    if (onlineUserIds && (activeChat.type === 'general' || key === 'all')) {
      return onlineUserIds.size;
    }
    return scopedUsers.filter((u) => isMemberOnline(u)).length;
  }, [activeChat, approvedUsers, nowMs, onlineUserIds]);

  // Subscribe to Group Members via Supabase Realtime while Group Info Drawer is open
  useEffect(() => {
    if (!groupInfoOpen || !activeChat || activeChat.type === 'dm') {
      setGroupMemberDocs([]);
      return;
    }
    const unsub = subscribeToGroupMembers(activeChat.id, userMap, (members) => {
      setGroupMemberDocs(members);
    });
    return () => unsub();
  }, [groupInfoOpen, activeChat, userMap]);

  const groupInfoMembers = useMemo(() => {
    if (!activeChat || activeChat.type === 'dm') return [];
    const byUid = new Map<
      string,
      {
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
    >();

    // First include explicit ChatMember docs
    groupMemberDocs.forEach((m) => {
      const liveUser = userMap.get(m.uid);
      byUid.set(m.uid, {
        uid: m.uid,
        fullName: liveUser?.fullName || m.fullName,
        department: liveUser?.department || m.department,
        level: liveUser?.level || m.level,
        role: liveUser?.role || m.role,
        idNumber: liveUser?.idNumber || m.idNumber,
        online: onlineUserIds ? onlineUserIds.has(m.uid) : liveUser ? isUserOnline(liveUser.lastSeen, nowMs) : false,
        userObj: liveUser,
        isAlumni: Boolean(liveUser?.is_alumni),
      });
    });

    // Also include approvedUsers who match the group scope
    const key = activeChat.accessKey || '';
    approvedUsers.forEach((u) => {
      const inScope =
        activeChat.type === 'general' ||
        key === 'all' ||
        ((activeChat.type === 'department' || key.startsWith('deptLevel:')) &&
          u.department === activeChat.department &&
          u.level === activeChat.level) ||
        (key.startsWith('dept:') && u.department === activeChat.department);

      if (inScope && !byUid.has(u.uid)) {
        byUid.set(u.uid, {
          uid: u.uid,
          fullName: u.fullName,
          department: u.department,
          level: u.level,
          role: u.role,
          idNumber: u.idNumber,
          online: isMemberOnline(u),
          userObj: u,
          isAlumni: Boolean(u.is_alumni),
        });
      }
    });

    const roleRank = (r: AppUser['role']) => {
      const rank: Record<AppUser['role'], number> = {
        founder: 0,
        faculty_admin: 1,
        dept_admin: 2,
        lecturer: 3,
        class_rep: 4,
        student: 5,
        alumni: 6,
      };
      return rank[r];
    };

    return Array.from(byUid.values()).sort((a, b) => {
      if (a.online !== b.online) return a.online ? -1 : 1;
      const rDiff = roleRank(a.role) - roleRank(b.role);
      if (rDiff !== 0) return rDiff;
      return a.fullName.localeCompare(b.fullName);
    });
  }, [activeChat, groupMemberDocs, approvedUsers, userMap, nowMs, onlineUserIds]);

  const groupHubData = useMemo(() => {
    const mediaImages: ChatMessage[] = [];
    const voiceNotes: ChatMessage[] = [];
    const docs: ChatMessage[] = [];
    const links: { url: string; msgId: string; senderName: string; createdAt: ChatMessage['createdAt'] }[] = [];
    const urlRegex = /https?:\/\/[^\s<>"')]+/gi;

    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.deletedAt || m.isViewOnce) continue;
      if (m.messageType === 'image' && m.mediaData) {
        mediaImages.push(m);
      } else if (m.messageType === 'voice' && m.audioData) {
        voiceNotes.push(m);
      } else if (m.messageType === 'document' && m.mediaData) {
        docs.push(m);
      }
      const haystack = `${m.text || ''} ${m.eventNotes || ''}`;
      const matched = haystack.match(urlRegex);
      if (matched) {
        for (const rawUrl of matched) {
          links.push({
            url: rawUrl,
            msgId: m.id,
            senderName: m.senderId === currentUser.uid ? 'You' : m.senderName,
            createdAt: m.createdAt,
          });
        }
      }
    }
    return { mediaImages, voiceNotes, docs, links };
  }, [messages, currentUser.uid]);

  const trimmedInChatQuery = inChatSearchQuery.trim().toLowerCase();

  const inChatMatches = useMemo(() => {
    if (!inChatSearchOpen || !trimmedInChatQuery) return [];
    const matches: string[] = [];
    for (const m of messages) {
      if (m.deletedAt || m.isViewOnce) continue;
      const haystack = [
        m.text,
        m.fileName,
        m.pollQuestion,
        m.eventTitle,
        m.eventVenue,
        m.contactName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (haystack.includes(trimmedInChatQuery)) {
        matches.push(m.id);
      }
    }
    return matches;
  }, [messages, inChatSearchOpen, trimmedInChatQuery]);

  useEffect(() => {
    if (!inChatSearchOpen || inChatMatches.length === 0) {
      setInChatSearchActiveIdx(0);
      return;
    }
    const latestIdx = inChatMatches.length - 1;
    setInChatSearchActiveIdx(latestIdx);
    scrollToMessage(inChatMatches[latestIdx]);
  }, [trimmedInChatQuery, inChatSearchOpen]);

  const stepInChatSearch = (direction: -1 | 1) => {
    if (inChatMatches.length === 0) return;
    const nextIdx =
      (inChatSearchActiveIdx + direction + inChatMatches.length) % inChatMatches.length;
    setInChatSearchActiveIdx(nextIdx);
    scrollToMessage(inChatMatches[nextIdx]);
  };

  const renderHighlightedSegment = (segment: string, keyPrefix: string) => {
    if (!inChatSearchOpen || !trimmedInChatQuery || !segment) return segment;
    const escaped = trimmedInChatQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    const parts = segment.split(regex);
    if (parts.length <= 1) return segment;
    return parts.map((part, idx) =>
      part.toLowerCase() === trimmedInChatQuery ? (
        <mark
          key={`${keyPrefix}-${idx}`}
          className="bg-warn-on text-warn dark:bg-warn-on/25 dark:text-warn rounded px-0.5 font-semibold"
        >
          {part}
        </mark>
      ) : (
        <React.Fragment key={`${keyPrefix}-${idx}`}>{part}</React.Fragment>
      )
    );
  };

  const renderHighlightedText = (text: string) => {
    if (!text) return text;
    const urlRegex = /(https?:\/\/[^\s<>()]+)/gi;
    const segments = text.split(urlRegex);
    if (segments.length <= 1) {
      return renderHighlightedSegment(text, 'txt');
    }
    return segments.map((seg, idx) => {
      if (/^https?:\/\//i.test(seg)) {
        const cleanUrl = seg.replace(/[.,!?;:]+$/, '');
        const trailing = seg.slice(cleanUrl.length);
        return (
          <React.Fragment key={`seg-${idx}`}>
            <a
              href={cleanUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="underline decoration-current/60 underline-offset-2 hover:opacity-80 break-all"
            >
              {renderHighlightedSegment(cleanUrl, `url-${idx}`)}
            </a>
            {trailing}
          </React.Fragment>
        );
      }
      return (
        <React.Fragment key={`seg-${idx}`}>
          {renderHighlightedSegment(seg, `txt-${idx}`)}
        </React.Fragment>
      );
    });
  };

  const formatDateDividerLabel = (ms: number): string => {
    const date = new Date(ms);
    const today = new Date();
    const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    const diffDays = Math.round((startOfToday - startOfDate) / 86_400_000);
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    return date.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
    });
  };

  const handleOpenViewOnce = async (msg: ChatMessage) => {
    if (!activeChat || !msg.isViewOnce || msg.viewOnceOpenedAt || msg.senderId === currentUser.uid) {
      return;
    }
    if (openingViewOnceMsgId === msg.id) return;
    const kind: 'image' | 'voice' = msg.messageType === 'voice' ? 'voice' : 'image';
    if (kind === 'image' && !msg.mediaData) return;
    if (kind === 'voice' && !msg.audioData) return;

    setOpeningViewOnceMsgId(msg.id);
    setActiveViewOnceModal({
      kind,
      senderName: msg.senderName,
      mediaData: msg.mediaData,
      audioData: msg.audioData,
      durationSec: msg.audioDurationSec,
    });
    try {
      await openViewOnceMessage(activeChat.id, msg.id, currentUser.uid);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Unable to open view-once media.');
    } finally {
      setOpeningViewOnceMsgId(null);
    }
  };

  const handleMessageGroupMember = async (memberUid: string, fallbackMember: {
    uid: string;
    fullName: string;
    department: string;
    level: string;
    role: AppUser['role'];
    idNumber: string;
    userObj?: AppUser;
  }) => {
    if (memberUid === currentUser.uid || groupInfoDmBusyUid) return;
    const targetUser: AppUser = fallbackMember.userObj || {
      uid: fallbackMember.uid,
      fullName: fallbackMember.fullName,
      department: fallbackMember.department,
      level: (fallbackMember.level as AcademicLevel) || '100',
      idNumber: fallbackMember.idNumber || '',
      idNumberNormalized: normalizeIdNumber(fallbackMember.idNumber || ''),
      accountType: fallbackMember.role === 'lecturer' || fallbackMember.level === 'Staff' ? 'staff' : 'student',
      role: fallbackMember.role,
      status: 'approved',
      email: '',
      createdAt: null,
    };
    setGroupInfoDmBusyUid(memberUid);
    try {
      const dmId = await openOrCreateDmChat(currentUser, targetUser);
      setGroupInfoOpen(false);
      onSelectChat(dmId);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Could not open direct message.');
    } finally {
      setGroupInfoDmBusyUid(null);
    }
  };

  const chatAvatarVisual = (chat: ChatThread, size: 'row' | 'tile') => {
    const title = getChatDisplayTitle(chat);
    const peer = getDmPeer(chat);
    const px = 52;
    if (chat.type !== 'dm') {
      const spec =
        chat.type === 'department'
          ? { bg: 'linear-gradient(135deg,#058c5c,#2fd48c)', Icon: GraduationCap }
          : chat.type === 'general'
            ? { bg: 'linear-gradient(135deg,#e89b00,#ffc94d)', Icon: Globe }
            : { bg: 'linear-gradient(135deg,#e0457b,#ff9ec0)', Icon: Users };
      const { Icon } = spec;
      return (
        <span
          aria-hidden="true"
          className="grid shrink-0 place-items-center rounded-full text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
          style={{ width: px, height: px, background: spec.bg }}
        >
          <Icon style={{ width: px * 0.46, height: px * 0.46 }} strokeWidth={2} />
        </span>
      );
    }
    return (
      <span className="relative block h-[52px] w-[52px] shrink-0">
        <UserAvatar
          name={title}
          photoURL={peer?.photoURL}
          avatarId={peer?.avatarId}
          size="lg"
          roundedClass="rounded-full"
          fallbackClassName="bg-sunken text-ink"
          className="!h-[52px] !w-[52px]"
        />
        {peer && isMemberOnline(peer) && (
          <span
            title="Online now"
            aria-label="Online now"
            className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full bg-brand ring-[2.5px] ring-surface"
          />
        )}
      </span>
    );
  };

  const pinLongPressTimer = useRef<number | null>(null);
  const pinLongPressFired = useRef(false);
  const clearPinLongPress = () => {
    if (pinLongPressTimer.current) {
      window.clearTimeout(pinLongPressTimer.current);
      pinLongPressTimer.current = null;
    }
  };

  /** Prototype §08: up to 3 pinned surface cards with 60px gradient avatars. */
  const renderPinnedTile = (chat: ChatThread) => {
    const isMuted = mutedChatIds.has(chat.id);
    const unread = emptyThreadIds.has(chat.id) ? 0 : unreadCounts[chat.id] || 0;
    const title = getChatDisplayTitle(chat);
    const peer = getDmPeer(chat);
    const shortLabel =
      chat.type === 'department'
        ? chat.radarCourseCode ||
          title.match(/^[A-Z]{2,4}\s?\d{3}[A-Z]?/i)?.[0] ||
          (chat.level && /^\d{3}$/.test(chat.level) ? formatCompactLevelLabel(chat.level) : title)
        : chat.type === 'dm'
          ? title.split(' ')[0]
          : title;
    // A department room and its cohort room share the same title, so the tile
    // has to say which is which: "Department" for the whole department, the
    // cohort label ("Class of 2026", "300L") for the level room.
    const subtitle =
      chat.type === 'department'
        ? chat.gradYear || chat.level
          ? chatLevelLabel(chat)
          : 'Department'
        : chat.type === 'general'
          ? 'Campus'
          : chat.type === 'custom'
            ? 'Group'
            : peer && isMemberOnline(peer)
              ? 'Online'
              : '';
    return (
      <button
        key={chat.id}
        type="button"
        onClick={() => {
          if (pinLongPressFired.current) {
            pinLongPressFired.current = false;
            return;
          }
          haptic('light');
          onSelectChat(chat.id);
        }}
        onPointerDown={(event) => {
          if (event.pointerType === 'mouse' && event.button !== 0) return;
          pinLongPressFired.current = false;
          clearPinLongPress();
          pinLongPressTimer.current = window.setTimeout(() => {
            pinLongPressFired.current = true;
            clearPinLongPress();
            haptic('selection');
            setContextChatId(chat.id);
          }, 450);
        }}
        onPointerMove={clearPinLongPress}
        onPointerUp={clearPinLongPress}
        onPointerCancel={clearPinLongPress}
        onPointerLeave={clearPinLongPress}
        onContextMenu={(event) => {
          event.preventDefault();
          setContextChatId(chat.id);
        }}
        aria-label={`${chat.type === 'department' || chat.type === 'general' ? 'Room' : 'Pinned chat'}: ${title}, ${subtitle}${unread > 0 ? `, ${unread} unread` : ''}`}
        className={`gx-press relative flex min-h-[112px] w-[96px] shrink-0 flex-col items-center rounded-[22px] px-2 pb-2.5 pt-3 text-center ring-[0.5px] ${
          activeChatId === chat.id
            ? 'bg-brand-soft ring-brand/40'
            : 'bg-surface ring-line'
        }`}
      >
        <span className="relative">
          {chatAvatarVisual(chat, 'tile')}
          {unread === 0 && chat.radarStatus && (
            <span
              aria-label="Live class radar"
              className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full bg-coral-fill ring-[2.5px] ring-surface"
            />
          )}
        </span>
        {unread > 0 && (
          <span
            className={`absolute right-1.5 top-1.5 grid h-[20px] min-w-[20px] place-items-center rounded-full px-1 text-[12px] font-bold leading-none tabular-nums ${
              isMuted ? 'bg-sunken text-ink-2' : 'bg-brand-fill text-on-brand'
            }`}
          >
            {unread > 99 ? '99+' : unread}
          </span>
        )}
        <span className="mt-1.5 w-full truncate text-[13px] font-semibold text-ink">{shortLabel}</span>
        <span className="mt-0.5 h-4 w-full truncate text-[11px] font-medium text-ink-2">{subtitle}</span>
      </button>
    );
  };

  /**
   * A department room and its cohort room can share a name — both read
   * "Science Laboratory Technology". When a name appears more than once, the row
   * adds the level or cohort so the two entries are not identical in the list.
   */
  const chatTitleCounts = new Map<string, number>();
  for (const chat of chats) {
    const key = getChatDisplayTitle(chat).trim().toLowerCase();
    chatTitleCounts.set(key, (chatTitleCounts.get(key) || 0) + 1);
  }
  const chatRowRoomTag = (chat: ChatThread): string | null => {
    if (chat.type !== 'department' && !chat.accessKey?.startsWith('deptLevel:')) return null;
    if ((chatTitleCounts.get(getChatDisplayTitle(chat).trim().toLowerCase()) || 0) < 2) return null;
    const label = chatLevelLabel(chat, true);
    return label === 'All levels' ? null : label;
  };

  const renderChatRow = (chat: ChatThread) => {
    const isSelected = chat.id === activeChatId;
    const roomTag = chatRowRoomTag(chat);
    const isPinned = pinnedChatSet.has(chat.id);
    const isArchived = archivedChatSet.has(chat.id);
    const isMuted = mutedChatIds.has(chat.id);
    const title = getChatDisplayTitle(chat);
    const peer = getDmPeer(chat);
    const isGroup = chat.type !== 'dm';
    const knownEmpty = emptyThreadIds.has(chat.id);
    const unread = knownEmpty ? 0 : unreadCounts[chat.id] || 0;
    const activeUnread = !isMuted && unread > 0;
    const rawPreview =
      chat.type === 'dm' && peer && isBlockedBetweenUsers(currentUser, peer)
        ? 'Conversation blocked'
        : knownEmpty
          ? 'No messages yet'
          : chat.lastMessageText || 'No messages yet';
    // Sender name leads the preview inside group rooms (Blueprint §08).
    const sender = (chat.lastMessageSender || '').trim();
    const preview =
      isGroup && sender && !knownEmpty && chat.lastMessageText
        ? `${sender === currentUser.fullName ? 'You' : sender.split(' ')[0]}: ${rawPreview}`
        : rawPreview;
    const radarLabel = chat.radarStatus
      ? [RADAR_STATUS_LABELS[chat.radarStatus], chat.radarVenue || chat.radarCourseCode]
          .filter(Boolean)
          .join(' · ')
      : null;

    return (
      <SwipeRow
        key={chat.id}
        disabled={Boolean(contextChatId)}
        onLongPress={() => setContextChatId(chat.id)}
        leadingActions={[
          {
            key: 'pin',
            label: isPinned ? 'Unpin' : 'Pin',
            tone: 'brand',
            icon: <Pin className={`h-4 w-4 ${isPinned ? 'fill-current' : ''}`} aria-hidden="true" />,
            onClick: () => void handleTogglePinChat(chat.id),
          },
        ]}
        actions={[
          {
            key: 'mute',
            label: isMuted ? 'Unmute' : 'Mute',
            tone: 'warn',
            icon: isMuted ? (
              <Bell className="h-5 w-5" aria-hidden="true" />
            ) : (
              <BellOff className="h-5 w-5" aria-hidden="true" />
            ),
            onClick: () => void handleToggleMuteChat(chat.id),
          },
          {
            key: 'archive',
            label: isArchived ? 'Restore' : 'Archive',
            tone: 'default',
            icon: isArchived ? (
              <ArchiveRestore className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Archive className="h-5 w-5" aria-hidden="true" />
            ),
            onClick: () => handleArchiveChat(chat.id, !isArchived),
          },
          {
            key: 'delete',
            label: 'Delete',
            tone: 'danger',
            icon: <Trash2 className="h-5 w-5" aria-hidden="true" />,
            onClick: () => {
            haptic('warning');
            setDeleteChatTarget(chat);
          },
          },
        ]}
      >
        <button
          type="button"
          onClick={() => {
            haptic('light');
            onSelectChat(chat.id);
          }}
          className={`flex min-h-[76px] w-full min-w-0 items-center gap-3 px-4 py-3 text-left transition-colors ${
            isSelected ? 'bg-brand-soft' : 'bg-surface hover:bg-sunken/50'
          } ${
            focusMode?.active && chat.type !== 'general' && chat.type !== 'department'
              ? 'opacity-60'
              : ''
          }`}
        >
          {chatAvatarVisual(chat, 'row')}

          <span className="min-w-0 flex-1">
            <span className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="truncate text-[17px] font-semibold leading-snug text-ink">
                  {title}
                </span>
                {roomTag && (
                  <span className="shrink-0 rounded-full bg-sunken px-1.5 py-[2px] text-[11px] font-bold leading-tight text-ink-2">
                    {roomTag}
                  </span>
                )}
                {peer && <RoleBadge role={peer.role} />}
              </span>
              <span
                className={`shrink-0 text-[13px] tabular-nums ${
                  activeUnread ? 'font-semibold text-brand' : 'text-ink-2'
                }`}
              >
                {formatShortTime(chat.lastMessageAt)}
              </span>
            </span>

            {radarLabel && (
              <span className="mt-1 flex min-w-0">
                <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-coral-soft px-2 py-0.5 text-[12px] font-semibold text-coral-ink">
                  <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-coral-fill" />
                  <span className="truncate">{radarLabel}</span>
                </span>
              </span>
            )}

            <span className="mt-0.5 flex items-center justify-between gap-2">
              <span
                className={`min-w-0 flex-1 truncate text-[15px] leading-snug ${
                  activeUnread ? 'font-medium text-ink' : 'font-normal text-ink-2'
                }`}
              >
                {preview}
              </span>
              {isPinned && unread === 0 && (
                <Pin className="h-3.5 w-3.5 shrink-0 rotate-45 text-ink-2" aria-label="Pinned" />
              )}
              {isMuted && (
                <BellOff className="h-3.5 w-3.5 shrink-0 text-ink-3" aria-label="Muted" />
              )}
              {unread > 0 && (
                <span
                  aria-label={`${pluralise(unread, 'unread message')}${isMuted ? ' (muted)' : ''}`}
                  className={`grid h-[22px] min-w-[22px] shrink-0 place-items-center rounded-full px-1.5 text-[12px] font-bold leading-none tabular-nums ${
                    isMuted ? 'bg-sunken text-ink-2' : 'bg-brand-fill text-on-brand'
                  }`}
                >
                  {unread > 99 ? '99+' : unread}
                </span>
              )}
            </span>
          </span>
        </button>
      </SwipeRow>
    );
  };

  useEffect(() => {
    let active = true;
    const load = () => {
      fetchMyChatInvites(currentUser.uid)
        .then((rows) => {
          if (active) setChatInvites(rows);
        })
        .catch(() => undefined);
    };
    load();
    const unsubscribe = subscribeToMyChatInvites(currentUser.uid, load);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [currentUser.uid]);

  useEffect(() => {
    let active = true;
    const load = () => {
      fetchMyMutedChatIds(currentUser.uid)
        .then((ids) => {
          if (active) setMutedChatIds(new Set(ids));
        })
        .catch(() => undefined);
    };
    load();
    const unsubscribe = onSyncSignal(['chat_members'], load);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [currentUser.uid]);

  const handleToggleMuteChat = async (chatId: string) => {
    if (mutingChatId) return;
    const nextMuted = !mutedChatIds.has(chatId);
    setMutingChatId(chatId);
    setMutedChatIds((prev) => {
      const next = new Set(prev);
      if (nextMuted) next.add(chatId);
      else next.delete(chatId);
      return next;
    });
    try {
      await setChatMuted(currentUser.uid, chatId, nextMuted);
    } catch (err) {
      setMutedChatIds((prev) => {
        const next = new Set(prev);
        if (nextMuted) next.delete(chatId);
        else next.add(chatId);
        return next;
      });
      setSendError(
        err instanceof Error ? err.message : 'Could not change mute for this chat.'
      );
    } finally {
      setMutingChatId(null);
    }
  };

  const handleInviteResponse = async (invite: ChatInvite, accept: boolean) => {
    if (inviteBusyId) return;
    setInviteBusyId(invite.id);
    setInviteError(null);
    try {
      const chatId = await respondToChatInvite(invite.id, accept);
      setChatInvites((prev) => prev.filter((row) => row.id !== invite.id));
      if (accept && chatId) onSelectChat(chatId);
    } catch (err) {
      setInviteError(
        err instanceof Error ? err.message : 'Could not respond to that invitation.'
      );
    } finally {
      setInviteBusyId(null);
    }
  };

  const filterChips: {
    id: 'all' | 'unread' | 'classes' | 'groups' | 'direct' | 'radar';
    label: string;
    count?: number;
  }[] = [
    { id: 'all', label: 'All' },
    { id: 'unread', label: 'Unread', count: totalUnread },
    { id: 'classes', label: 'Classes' },
    { id: 'groups', label: 'Groups' },
    { id: 'direct', label: 'Direct' },
    ...(liveRadarCount > 0
      ? [{ id: 'radar' as const, label: 'Radar', count: liveRadarCount }]
      : []),
  ];

  useEffect(() => {
    if (listFilter === 'radar' && liveRadarCount === 0) setListFilter('all');
  }, [listFilter, liveRadarCount]);

  const contextChat = contextChatId
    ? chats.find((c) => c.id === contextChatId) || null
    : null;

  const handleArchiveChat = (chatId: string, archived: boolean) => {
    setArchivedChatIds((prev) => {
      const next = archived
        ? Array.from(new Set([...prev, chatId]))
        : prev.filter((id) => id !== chatId);
      try {
        localStorage.setItem(`gsu_archived_chats_${currentUser.uid}`, JSON.stringify(next));
      } catch {
        // Storage can be unavailable (private mode); archiving is still live in memory.
      }
      return next;
    });
  };

  const canPostNotice = isNoticePublisherRole(currentUser.dbRole || currentUser.role);

  const actionSheetMsg = actionSheetMsgId
    ? messages.find((m) => m.id === actionSheetMsgId) || null
    : null;

  const openActiveThreadInfo = () => {
    if (!activeChat) return;
    if (activeChat.type === 'dm') {
      const peer = getDmPeer(activeChat);
      if (peer) openUserProfile(peer.uid);
    } else {
      setGroupInfoOpen(true);
    }
  };

  const renderThreadAvatar = (className: string) => {
    if (!activeChat) return null;
    if (activeChat.type === 'dm' && getDmPeer(activeChat)) {
      const peer = getDmPeer(activeChat)!;
      return (
        <span className={`relative h-10 w-10 shrink-0 ${className}`}>
          <UserAvatar
            name={peer.fullName}
            photoURL={peer.photoURL}
            avatarId={peer.avatarId}
            size="md"
            roundedClass="rounded-full"
            fallbackClassName="bg-sunken text-ink"
          />
          {isMemberOnline(peer) && (
            <span
              title="Online"
              aria-label="Online"
              className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-brand ring-2 ring-surface"
            />
          )}
        </span>
      );
    }
    return (
      <span
        aria-hidden="true"
        className={`h-10 w-10 shrink-0 place-items-center rounded-full font-display text-[13px] font-extrabold ${
          activeChat.type === 'general'
            ? 'bg-brand text-on-brand'
            : activeChat.type === 'department'
              ? 'bg-brand-soft text-brand-ink'
              : 'bg-gold-soft text-gold-ink'
        } ${className}`}
      >
        {getChatDisplayTitle(activeChat)
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w.charAt(0))
          .join('')
          .toUpperCase()}
      </span>
    );
  };

  return (
    <div className="h-full grid grid-cols-1 gap-4 min-w-0 bg-transparent xl:grid-cols-[minmax(330px,36%)_minmax(0,1fr)]">
      {/* Left column: Chat list (hidden on mobile when a chat is active) */}
      <div
        ref={listColRef}
        className={`flex flex-col gap-3 min-w-0 ${
          activeChat ? 'hidden xl:flex' : 'flex'
        }`}
      >
        {/* Split view with an open thread on xl keeps a compact list title;
            the root Chats list uses the shared shell ScreenHeader capsule. */}
        {!hideListHeader && (
          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="min-w-0">
              <h2 className="font-display text-[28px] font-bold leading-[1.2] text-ink">Chats</h2>
              <p className="text-[13px] font-medium text-ink-2">
                {totalUnread > 0
                  ? `${totalUnread} unread message${totalUnread === 1 ? '' : 's'}`
                  : 'You’re all caught up'}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {LAUNCH_SCOPE.voiceCalls && (
                <button
                  type="button"
                  onClick={() => setCallsSheetOpen(true)}
                  aria-label="Calls"
                  className="gx-press grid h-11 w-11 place-items-center rounded-full bg-surface text-ink ring-1 ring-line"
                >
                  <Phone className="h-5 w-5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  setNewChatOpen(true);
                }}
                aria-label="New chat"
                className="gx-press grid h-11 w-11 place-items-center rounded-full bg-tint-bg text-brand"
              >
                <SquarePen className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Search in a glass field (solid fallback under low-perf / Lite / reduced transparency) */}
        <div className="flex min-h-[44px] items-center rounded-[20px] bg-fill px-3">
          <Search className="pointer-events-none h-[18px] w-[18px] shrink-0 text-ink-2" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats and people"
            aria-label="Search chats by name, department, or matric number"
            className="h-[44px] min-w-0 flex-1 bg-transparent px-2.5 text-[16px] text-ink placeholder:text-ink-2 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear chat search"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-sunken"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Final §7.2 horizontal classroom + pinned rail, ending in `+ Join class`. */}
        {showPinnedGrid && (
          <div
            className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 py-0.5"
            aria-label="Class rooms and pinned chats"
          >
            {roomRailChats.map(renderPinnedTile)}
            <button
              type="button"
              onClick={() => {
                haptic('light');
                setNewChatOpen(true);
              }}
              className="gx-press flex min-h-[112px] w-[96px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-[22px] border-[1.5px] border-dashed border-line bg-transparent px-2 text-[13px] font-semibold text-ink-2"
            >
              <Plus className="h-[26px] w-[26px]" aria-hidden="true" />
              <span>Join class</span>
            </button>
          </div>
        )}

        {/* Filter chips: selected is ink, Radar uses Alert Coral. They wrap so
            the last chip is never clipped on a narrow phone. */}
        <div
          role="tablist"
          aria-label="Filter conversations"
          className="flex flex-wrap items-center gap-2 py-0.5"
        >
          {filterChips.map((chip) => {
            const active = listFilter === chip.id;
            const isRadar = chip.id === 'radar';
            return (
              <button
                key={chip.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => {
                  haptic('light');
                  setListFilter(chip.id);
                }}
                className={`gx-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-colors ${
                  active
                    ? isRadar
                      ? 'bg-coral-fill text-white'
                      : 'chip-selected'
                    : isRadar
                      ? 'border border-coral/25 bg-coral-soft text-coral-ink'
                      : 'border border-line bg-surface text-ink-2'
                }`}
              >
                {isRadar && (
                  <span
                    className={`h-2 w-2 rounded-full ${active ? 'bg-white' : 'animate-pulse bg-coral-fill'}`}
                    aria-hidden="true"
                  />
                )}
                {chip.label}
                {chip.count ? (
                  <span
                    className={`min-w-[20px] rounded-full px-1.5 py-0.5 text-[12px] font-bold leading-none tabular-nums ${
                      active ? 'bg-bg/15 text-inherit' : 'bg-sunken text-ink-2'
                    }`}
                  >
                    {chip.count > 99 ? '99+' : chip.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {archivedChatIds.length > 0 && (
          <button
            type="button"
            onClick={() => setShowArchived((open) => !open)}
            aria-expanded={showArchived}
            className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-full border border-line bg-surface px-4 text-[13px] font-semibold text-ink-2"
          >
            <span className="inline-flex items-center gap-2">
              <Archive className="h-4 w-4 text-ink-3" aria-hidden="true" />
              Archived
              <span className="rounded-full bg-sunken px-2 py-0.5 text-[12px] font-bold tabular-nums text-ink-2">
                {archivedChatIds.length}
              </span>
            </span>
            {showArchived ? (
              <ChevronUp className="h-4 w-4 text-ink-3" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4 text-ink-3" aria-hidden="true" />
            )}
          </button>
        )}

        {showArchived && sortedChats.archived.length > 0 && (
          <div className="overflow-hidden rounded-card border border-line bg-surface divide-y divide-line">
            {sortedChats.archived.map(renderChatRow)}
          </div>
        )}

        {chatInvites.length > 0 && (
          <div className="space-y-3 rounded-card border border-line bg-surface p-4">
            <p className="text-[15px] font-bold text-ink">Group invitations</p>
            {chatInvites.map((invite) => (
              <div key={invite.id} className="space-y-2.5 rounded-[20px] bg-sunken p-3">
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold text-ink">{invite.chatName}</p>
                  <p className="truncate text-[13px] text-ink-2">
                    {invite.inviterName
                      ? `${invite.inviterName} invited you to this group`
                      : 'You were invited to this group'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleInviteResponse(invite, true)}
                    disabled={inviteBusyId === invite.id}
                    className="min-h-[44px] flex-1 rounded-full bg-brand text-[14px] font-semibold text-on-brand disabled:opacity-60"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInviteResponse(invite, false)}
                    disabled={inviteBusyId === invite.id}
                    className="min-h-[44px] flex-1 rounded-full border border-line bg-surface text-[14px] font-semibold text-ink disabled:opacity-60"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
            {inviteError && (
              <p role="alert" className="text-[13px] font-medium text-coral-ink">
                {inviteError}
              </p>
            )}
          </div>
        )}

        {chatPinNotice && (
          <div className="flex items-center justify-between gap-2 rounded-[20px] border border-gold/30 bg-gold-soft px-3.5 py-2 text-[13px] font-medium text-gold-ink">
            <span>{chatPinNotice}</span>
            <button
              type="button"
              onClick={() => setChatPinNotice(null)}
              aria-label="Dismiss pin notice"
              className="-mr-1 grid h-11 w-11 shrink-0 place-items-center rounded-full"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {!groupsReady && chats.length === 0 ? (
          <div className="space-y-1 overflow-hidden rounded-card border border-line bg-surface" aria-label="Loading chats">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="flex items-center gap-3 border-b border-line p-4 last:border-b-0" aria-hidden="true">
                <div className="h-[54px] w-[54px] shrink-0 animate-pulse rounded-full bg-sunken" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-3.5 w-2/5 animate-pulse rounded-full bg-sunken" />
                  <div className="h-3 w-4/5 animate-pulse rounded-full bg-sunken" />
                </div>
              </div>
            ))}
          </div>
        ) : error && chats.length === 0 ? (
          <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
            <StateBlock
              kind="error"
              title="Could not load your chats"
              body={error}
              actionLabel={onRetry ? 'Try again' : undefined}
              onAction={onRetry}
            />
          </div>
        ) : !trimmedSearch &&
          chats.length === 0 ? (
          <div className="rounded-card border border-line bg-surface p-7 text-center">
            <p className="text-[24px] font-medium leading-snug text-ink">
              Your class room is being set up.
            </p>
            <p className="mx-auto mt-2 max-w-[30ch] text-[15px] leading-relaxed text-ink-2">
              Meanwhile, say hi in Explore and find your coursemates.
            </p>
            <button
              type="button"
              onClick={() => (onExplore ? onExplore() : setNewChatOpen(true))}
              className="mt-5 inline-flex min-h-[48px] items-center justify-center rounded-full bg-brand px-6 text-[15px] font-bold text-on-brand"
            >
              Open Explore
            </button>
          </div>
        ) : !trimmedSearch &&
          listFilter !== 'all' &&
          sortedChats.pinned.length === 0 &&
          sortedChats.groups.length === 0 &&
          sortedChats.dms.length === 0 ? (
          <div role="status" className="space-y-3 rounded-card border border-line bg-surface p-7 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-sunken text-ink-2">
              <MessageSquare className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-[22px] font-medium text-ink">
              {listFilter === 'unread'
                ? 'Nothing unread.'
                : listFilter === 'classes'
                  ? 'No class rooms yet.'
                  : listFilter === 'radar'
                    ? 'No live radar updates.'
                    : listFilter === 'direct'
                      ? 'No direct messages yet.'
                      : 'No groups yet.'}
            </h3>
            <p className="mx-auto max-w-[32ch] text-[15px] leading-relaxed text-ink-2">
              {listFilter === 'unread'
                ? 'You are all caught up. New messages will show here.'
                : listFilter === 'classes'
                  ? 'Your class room appears automatically once your department provisions it.'
                  : listFilter === 'radar'
                    ? 'When a class rep changes a venue or cancels a lecture, it shows here.'
                    : 'Start a chat or ask your class rep for a group invite.'}
            </p>
            <button
              type="button"
              onClick={() => setListFilter('all')}
              className="mt-1 inline-flex min-h-[44px] items-center justify-center rounded-full bg-sunken px-5 text-[14px] font-semibold text-ink"
            >
              Show all chats
            </button>
          </div>
        ) : trimmedSearch &&
          sortedChats.pinned.length === 0 &&
          sortedChats.groups.length === 0 &&
          sortedChats.dms.length === 0 ? (
          <div role="status" className="space-y-3 rounded-card border border-line bg-surface p-7 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-sunken text-ink-2">
              <Search className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-[22px] font-medium text-ink">No chats found.</h3>
            <p className="mx-auto max-w-[32ch] text-[15px] leading-relaxed text-ink-2">
              Nothing matches &ldquo;{searchQuery.trim()}&rdquo;. Try searching people in Explore to start a new chat.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => (onExplore ? onExplore() : setNewChatOpen(true))}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand px-5 text-[14px] font-bold text-on-brand"
              >
                Search people
              </button>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-sunken px-5 text-[14px] font-semibold text-ink"
              >
                Clear search
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* One flat WhatsApp-style inset list (Blueprint §08) */}
            {flatListChats.length > 0 && (
              <div className="divide-y divide-line/70 overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line">
                {flatListChats.map(renderChatRow)}
              </div>
            )}

            <div className="flex flex-col items-center gap-1 pt-2">
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  setCreateGroupOpen(true);
                }}
                className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[15px] font-bold text-brand hover:bg-fill"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                New group
              </button>
              <p className="px-4 text-center text-[13px] leading-snug text-ink-2">
                Swipe a chat for Mute, Archive, Delete · long-press for more
              </p>
            </div>
          </>
        )}
      </div>

      {/* Long-press context sheet + hide confirmation, both glass */}
      <GlassSheet
        open={Boolean(contextChat)}
        onClose={() => setContextChatId(null)}
        title={contextChat ? getChatDisplayTitle(contextChat) : 'Conversation'}
        subtitle="Conversation options"
      >
        {contextChat && (
          <div className="space-y-1.5">
            {[
              {
                key: 'read',
                label: 'Mark as read',
                icon: <CheckCheck className="h-4 w-4" />,
                run: () => {
                  void markChatAsRead(currentUser.uid, contextChat.id, currentUser.fullName);
                  onSelectChat(contextChat.id);
                },
              },
              {
                key: 'pin',
                label: pinnedChatSet.has(contextChat.id) ? 'Unpin chat' : 'Pin to top',
                icon: <Pin className="h-4 w-4" />,
                run: () => void handleTogglePinChat(contextChat.id),
              },
              {
                key: 'mute',
                label: mutedChatIds.has(contextChat.id) ? 'Unmute notifications' : 'Mute notifications',
                icon: <BellOff className="h-4 w-4" />,
                run: () => void handleToggleMuteChat(contextChat.id),
              },
              {
                key: 'archive',
                label: archivedChatSet.has(contextChat.id) ? 'Move out of Archived' : 'Archive chat',
                icon: archivedChatSet.has(contextChat.id) ? (
                  <ArchiveRestore className="h-4 w-4" />
                ) : (
                  <Archive className="h-4 w-4" />
                ),
                run: () => handleArchiveChat(contextChat.id, !archivedChatSet.has(contextChat.id)),
              },
              {
                key: 'hide',
                label: 'Hide from this device',
                icon: <Trash2 className="h-4 w-4" />,
                run: () => {
                  haptic('warning');
                  setDeleteChatTarget(contextChat);
                },
              },
            ].map((action) => (
              <button
                key={action.key}
                type="button"
                onClick={() => {
                  action.run();
                  if (action.key !== 'hide') setContextChatId(null);
                }}
                className="gx-row"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-subtle text-brand dark:bg-brand-subtle/60">
                  {action.icon}
                </span>
                <span className="text-sm font-semibold text-ink">{action.label}</span>
              </button>
            ))}
          </div>
        )}
      </GlassSheet>

      <GlassSheet
        open={Boolean(deleteChatTarget)}
        onClose={() => setDeleteChatTarget(null)}
        title="Hide this conversation?"
        subtitle="It moves to Archived on this device. Nobody else loses any messages."
        footer={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDeleteChatTarget(null)}
              className="gx-chip min-h-[44px] flex-1 text-sm font-semibold text-ink-soft"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (deleteChatTarget) handleArchiveChat(deleteChatTarget.id, true);
                setDeleteChatTarget(null);
                setContextChatId(null);
              }}
              className="min-h-[44px] flex-1 rounded-full bg-danger text-sm font-semibold text-danger-on"
            >
              Hide conversation
            </button>
          </div>
        }
      >
        <p className="text-sm leading-relaxed text-ink-body">
          You can bring it back any time from the Archived row at the top of Chats.
        </p>
      </GlassSheet>

      {/* Right column: Active conversation */}
      <div
        ref={threadColRef}
        className={`@container relative min-w-0 flex-col overflow-hidden bg-bg xl:border xl:border-line xl:bg-surface ${
          activeChat
            ? 'flex h-[100dvh] xl:h-[calc(100dvh-2rem)] xl:rounded-card'
            : 'hidden xl:flex xl:h-[calc(100dvh-2rem)] xl:rounded-card'
        }`}
      >
        {!activeChat ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-brand-soft text-brand-ink">
              <MessageSquare className="h-7 w-7" aria-hidden="true" />
            </div>
            <h3 className="text-[24px] font-medium text-ink">
              Pick up a conversation.
            </h3>
            <p className="mt-2 max-w-xs text-[15px] leading-relaxed text-ink-2">
              Choose your class room, a group, or a direct message to start chatting in real time.
            </p>
          </div>
        ) : (
          <>
            {/* §08 Conversation Header — floating glass bar, solid fallback */}
            <div className="glass-bar relative z-20 flex min-h-[64px] shrink-0 items-center gap-1.5 border-b border-line px-2.5 pb-2 pt-[max(env(safe-area-inset-top),0.5rem)] sm:px-4">
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  onSelectChat(null);
                }}
                aria-label="Back to chats"
                data-shell-back="true"
                className="gx-press relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-full xl:hidden"
              >
                <span className="glass grid h-[42px] w-[42px] place-items-center rounded-full text-brand">
                  <ChevronLeft className="h-[22px] w-[22px]" aria-hidden="true" />
                </span>
              </button>

              <button
                type="button"
                onClick={openActiveThreadInfo}
                aria-label={`Open info for ${getChatDisplayTitle(activeChat)}`}
                className="flex min-h-[48px] min-w-0 flex-1 items-center gap-2.5 rounded-full py-0.5 pl-0.5 pr-2 text-left transition-colors hover:bg-sunken/50"
              >
                {renderThreadAvatar(
                  activeChat.type === 'dm' && getDmPeer(activeChat) ? 'block' : 'grid',
                )}

                <span className="min-w-0 flex-1">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate text-[17px] font-semibold leading-tight text-ink">
                      {getChatDisplayTitle(activeChat)}
                    </span>
                    {activeChat.type === 'dm' && getDmPeer(activeChat) && (
                      <span className="hidden shrink-0 xl:inline-flex">
                        <RoleBadge role={getDmPeer(activeChat)!.role} />
                      </span>
                    )}
                  </span>
                  {!isDmBlocked && typingSummary ? (
                    <span
                      aria-live="polite"
                      className="gx-typing-pulse mt-0.5 block truncate text-[13px] font-semibold text-brand"
                    >
                      {typingSummary}
                    </span>
                  ) : (
                    <span className="mt-0.5 flex min-w-0 items-center gap-1 truncate text-[12px] font-medium text-ink-2">
                      {activeChat.type === 'dm' && getDmPeer(activeChat) ? (
                        <>
                          <span
                            className={`shrink-0 ${
                              isMemberOnline(getDmPeer(activeChat)!) ? 'font-semibold text-brand' : ''
                            }`}
                          >
                            {isMemberOnline(getDmPeer(activeChat)!) ? 'Online' : 'Offline'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{getChatSubtitle(activeChat)}</span>
                        </>
                      ) : activeChat.accessKey === 'all' || activeChat.accessKey?.startsWith('dept') ? (
                        <>
                          {activeGroupOnlineCount > 0 && (
                            <>
                              <span className="shrink-0 font-semibold text-brand">
                                {formatOnlineCount(activeGroupOnlineCount)}
                              </span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span className="truncate">{getChatSubtitle(activeChat)}</span>
                        </>
                      ) : (
                        <span className="truncate">{getChatSubtitle(activeChat)}</span>
                      )}
                    </span>
                  )}
                </span>
              </button>

              <div className="relative z-10 flex shrink-0 items-center gap-0.5">
                {activeChat.type === 'dm' &&
                  getDmPeer(activeChat) &&
                  onStartVoiceCall &&
                  LAUNCH_SCOPE.voiceCalls && (
                    <button
                      type="button"
                      disabled={isDmBlocked}
                      onClick={() => {
                        haptic('light');
                        const peer = getDmPeer(activeChat);
                        if (peer) {
                          Promise.resolve(onStartVoiceCall(peer)).catch((err) => {
                            setSendError(
                              err instanceof Error
                                ? err.message
                                : 'Unable to start voice call right now.'
                            );
                          });
                        }
                      }}
                      aria-label="Start voice call"
                      title={isDmBlocked ? 'Voice calls are disabled while blocked' : 'Voice call'}
                      className="grid h-11 w-11 place-items-center rounded-full text-ink transition-colors hover:bg-sunken disabled:opacity-40"
                    >
                      <Phone className="h-5 w-5" aria-hidden="true" />
                    </button>
                  )}

                {activeChat.type !== 'dm' && canBroadcastRadar && (
                  <button
                    type="button"
                    onClick={openRadarModal}
                    aria-label="Broadcast live class radar and exam countdown"
                    className={`relative hidden h-11 w-11 place-items-center rounded-full transition-colors xl:grid ${
                      activeChat.radarStatus
                        ? 'bg-coral-soft text-coral-ink'
                        : 'text-ink hover:bg-sunken'
                    }`}
                  >
                    <Radio className="h-5 w-5" aria-hidden="true" />
                    {activeChat.radarStatus && (
                      <span className="absolute right-2 top-2 h-2 w-2 animate-pulse rounded-full bg-coral-fill" />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setInChatSearchOpen((prev) => !prev);
                    setInChatSearchQuery('');
                  }}
                  aria-label="Search messages in this chat"
                  aria-expanded={inChatSearchOpen}
                  className={`hidden h-11 w-11 place-items-center rounded-full transition-colors sm:grid ${
                    inChatSearchOpen
                      ? 'bg-brand-soft text-brand-ink'
                      : 'text-ink hover:bg-sunken'
                  }`}
                >
                  <Search className="h-5 w-5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    haptic('light');
                    setThreadMenuOpen(true);
                  }}
                  aria-label="Conversation options"
                  className="grid h-11 w-11 place-items-center rounded-full text-ink transition-colors hover:bg-sunken"
                >
                  <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Conversation options sheet (replaces 6 tiny header toggles on phones) */}
            <GlassSheet
              open={threadMenuOpen}
              onClose={() => setThreadMenuOpen(false)}
              title={getChatDisplayTitle(activeChat)}
              subtitle="Conversation settings"
            >
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setThreadMenuOpen(false);
                    setInChatSearchOpen(true);
                    setInChatSearchQuery('');
                  }}
                  className="flex min-h-[52px] w-full items-center gap-3 rounded-[18px] px-3 text-left text-[15px] font-semibold text-ink hover:bg-sunken sm:hidden"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-sunken text-ink-2">
                    <Search className="h-4 w-4" aria-hidden="true" />
                  </span>
                  Search messages in this chat
                </button>
                {activeChat.type !== 'dm' && canBroadcastRadar && (
                  <button
                    type="button"
                    onClick={() => {
                      setThreadMenuOpen(false);
                      openRadarModal();
                    }}
                    className="flex min-h-[52px] w-full items-center gap-3 rounded-[18px] px-3 text-left text-[15px] font-semibold text-ink hover:bg-sunken xl:hidden"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-sunken text-ink-2">
                      <Radio className="h-4 w-4" aria-hidden="true" />
                    </span>
                    Broadcast live class radar
                  </button>
                )}
                {activeChat.type !== 'dm' && (
                  <button
                    type="button"
                    onClick={() => {
                      setThreadMenuOpen(false);
                      setGroupInfoOpen(true);
                    }}
                    className="flex min-h-[52px] w-full items-center gap-3 rounded-[18px] px-3 text-left text-[15px] font-semibold text-ink hover:bg-sunken"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-sunken text-ink-2">
                      <Info className="h-4 w-4" aria-hidden="true" />
                    </span>
                    Group info, members &amp; media
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setThreadMenuOpen(false);
                    void handleTogglePinChat(activeChat.id);
                  }}
                  disabled={pinningChatId === activeChat.id}
                  className="flex min-h-[52px] w-full items-center gap-3 rounded-[18px] px-3 text-left text-[15px] font-semibold text-ink hover:bg-sunken disabled:opacity-50"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-sunken text-ink-2">
                    <Pin
                      className={`h-4 w-4 ${pinnedChatSet.has(activeChat.id) ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                  </span>
                  {pinnedChatSet.has(activeChat.id) ? 'Unpin from top of Chats' : 'Pin to top of Chats'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setThreadMenuOpen(false);
                    void handleToggleMuteChat(activeChat.id);
                  }}
                  disabled={mutingChatId === activeChat.id}
                  className="flex min-h-[52px] w-full items-center gap-3 rounded-[18px] px-3 text-left text-[15px] font-semibold text-ink hover:bg-sunken disabled:opacity-50"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-sunken text-ink-2">
                    {mutedChatIds.has(activeChat.id) ? (
                      <Bell className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <BellOff className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                  {mutedChatIds.has(activeChat.id) ? 'Unmute notifications' : 'Mute notifications'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setThreadMenuOpen(false);
                    handleArchiveChat(activeChat.id, true);
                    onSelectChat(null);
                  }}
                  className="flex min-h-[52px] w-full items-center gap-3 rounded-[18px] px-3 text-left text-[15px] font-semibold text-ink hover:bg-sunken"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-sunken text-ink-2">
                    <Archive className="h-4 w-4" aria-hidden="true" />
                  </span>
                  Archive conversation
                </button>
                {activeChat.type === 'dm' && (
                  <button
                    type="button"
                    disabled={blockingBusy}
                    onClick={() => {
                      setThreadMenuOpen(false);
                      void handleToggleBlock();
                    }}
                    className={`flex min-h-[52px] w-full items-center gap-3 rounded-[18px] px-3 text-left text-[15px] font-semibold disabled:opacity-50 ${
                      iBlockedDm ? 'text-ink hover:bg-sunken' : 'text-coral-ink hover:bg-coral-soft'
                    }`}
                  >
                    <span
                      className={`grid h-9 w-9 place-items-center rounded-full ${
                        iBlockedDm ? 'bg-sunken text-ink-2' : 'bg-coral-soft text-coral-ink'
                      }`}
                    >
                      {iBlockedDm ? (
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Ban className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                    {iBlockedDm ? 'Unblock this member' : 'Block this member'}
                  </button>
                )}
              </div>
            </GlassSheet>

            {/* In-Chat Keyword Search Bar — all controls ≥44px */}
            {inChatSearchOpen && (
              <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-surface px-3 py-2 sm:px-5">
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    autoFocus
                    value={inChatSearchQuery}
                    onChange={(e) => setInChatSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        stepInChatSearch(e.shiftKey ? 1 : -1);
                      } else if (e.key === 'Escape') {
                        setInChatSearchOpen(false);
                        setInChatSearchQuery('');
                      }
                    }}
                    placeholder="Find in this conversation…"
                    aria-label="Find keywords in this conversation"
                    className="min-h-[44px] w-full rounded-full border border-line bg-sunken pl-9 pr-3 text-[15px] text-ink placeholder:text-ink-3 focus:border-focus focus:outline-none"
                  />
                </div>
                {trimmedInChatQuery && (
                  <span className="shrink-0 font-mono text-[12px] font-semibold tabular-nums text-ink-2">
                    {inChatMatches.length > 0
                      ? `${inChatSearchActiveIdx + 1}/${inChatMatches.length}`
                      : '0'}
                  </span>
                )}
                <div className="flex shrink-0 items-center">
                  <button
                    type="button"
                    disabled={inChatMatches.length === 0}
                    onClick={() => stepInChatSearch(-1)}
                    aria-label="Previous match"
                    className="grid h-11 w-11 place-items-center rounded-full text-ink-2 hover:bg-sunken disabled:opacity-40"
                  >
                    <ChevronUp className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={inChatMatches.length === 0}
                    onClick={() => stepInChatSearch(1)}
                    aria-label="Next match"
                    className="grid h-11 w-11 place-items-center rounded-full text-ink-2 hover:bg-sunken disabled:opacity-40"
                  >
                    <ChevronDown className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInChatSearchOpen(false);
                      setInChatSearchQuery('');
                    }}
                    aria-label="Close in-chat search"
                    className="grid h-11 w-11 place-items-center rounded-full text-ink-2 hover:bg-sunken"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* Live Class Radar & Exam Countdown card */}
            <LiveRadarBanner
              chat={activeChat}
              canBroadcastRadar={canBroadcastRadar}
              radarSaving={radarSaving}
              onEdit={openRadarModal}
              onClear={handleClearRadar}
            />

            {/* §08 Pinned message pill under the header */}
            {activeChat.type !== 'dm' && activeChat.pinnedMessageId && (
              <div className="flex shrink-0 items-center gap-1.5 px-3 pt-2 sm:px-5">
                <button
                  type="button"
                  onClick={() => scrollToMessage(activeChat.pinnedMessageId!)}
                  className="flex min-h-[48px] min-w-0 flex-1 items-center gap-2.5 rounded-full border border-brand/20 bg-brand-soft px-3.5 py-1.5 text-left"
                >
                  <Pin className="h-3.5 w-3.5 shrink-0 rotate-45 fill-current text-brand-ink" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-bold text-brand-ink">
                      Pinned · {activeChat.pinnedMessageSender || 'Announcement'}
                    </span>
                    <span className="block truncate text-[13px] font-medium text-ink">
                      {activeChat.pinnedMessageText}
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-brand-ink" aria-hidden="true" />
                </button>
                {(isAdminUser(currentUser) ||
                  currentUser.role === 'class_rep' ||
                  currentUser.role === 'lecturer') && (
                  <button
                    type="button"
                    disabled={pinningMsgBusy}
                    onClick={handleUnpinBanner}
                    aria-label="Unpin group message"
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface text-ink-2 ring-1 ring-line hover:text-coral-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            {reportBanner && (
              <div className="mx-4 mt-3 flex items-center gap-2 rounded-[16px] border border-brand/25 bg-brand-soft px-3.5 py-2.5 text-[13px] font-medium text-brand-ink">
                <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />
                <span>{reportBanner}</span>
              </div>
            )}

            {/* Messages Feed */}
            <div className="relative flex-1 min-h-0 flex flex-col">
              <div
                ref={feedContainerRef}
                onScroll={handleFeedScroll}
                className="gx-chat-wallpaper flex flex-1 flex-col overflow-y-auto px-3 py-4 sm:px-5"
              >
              {loadingMessages ? (
                <div className="space-y-3 py-2" aria-label="Loading messages">
                  {[false, true, false, true, false].map((mine, i) => (
                    <div key={i} className={`flex ${mine ? 'justify-end' : 'justify-start'}`} aria-hidden="true">
                      <div
                        className={`h-12 animate-pulse rounded-[22px] bg-sunken ${
                          i % 2 === 0 ? 'w-3/5' : 'w-2/5'
                        }`}
                      />
                    </div>
                  ))}
                </div>
              ) : messagesError ? (
                <div className="py-12 text-center space-y-3" role="alert">
                  <p className="text-sm font-medium text-ink-body dark:text-ink-soft">
                    We couldn&apos;t load this conversation.
                  </p>
                  <p className="text-[14px] text-ink-2">
                    Check your connection and try again. Nothing has been deleted.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setMessagesError(null);
                      setLoadingMessages(true);
                      setRoomReloadKey((key) => key + 1);
                    }}
                    className="min-h-[44px] rounded-xl bg-brand px-5 text-sm font-semibold text-on-brand hover:bg-brand-strong cursor-pointer"
                  >
                    Try again
                  </button>
                </div>
              ) : messages.length === 0 ? (
                <div className="m-auto max-w-[30ch] py-10 text-center">
                  <p className="text-[24px] font-medium leading-snug text-ink">
                    No messages yet.
                  </p>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
                    Say hello to start the conversation.
                  </p>
                </div>
              ) : (
                <>
                  {hasMoreOlderMessages && (
                    <div className="flex justify-center pb-2">
                      <button
                        type="button"
                        disabled={loadingOlderMessages}
                        onClick={async () => {
                          if (!chatRoomHandleRef.current || loadingOlderMessages) return;
                          setLoadingOlderMessages(true);
                          const container = feedContainerRef.current;
                          const prevScrollHeight = container?.scrollHeight ?? 0;
                          try {
                            await chatRoomHandleRef.current.loadOlderMessages();
                            window.requestAnimationFrame(() => {
                              if (container) {
                                const diff = container.scrollHeight - prevScrollHeight;
                                if (diff > 0) container.scrollTop += diff;
                              }
                            });
                          } catch (err) {
                            setSendError(
                              err instanceof Error
                                ? `Could not load older messages: ${err.message}`
                                : 'Could not load older messages. Check your connection and try again.'
                            );
                          } finally {
                            setLoadingOlderMessages(false);
                          }
                        }}
                        className="min-h-[44px] rounded-full border border-line bg-surface px-5 text-[13px] font-semibold text-ink transition-colors hover:border-brand disabled:opacity-60"
                      >
                        {loadingOlderMessages ? 'Loading older...' : 'Load older messages'}
                      </button>
                    </div>
                  )}
                  {messages.map((msg, idx) => {
                  const isMine = msg.senderId === currentUser.uid;
                  const prevMsg = idx > 0 ? messages[idx - 1] : null;
                  const RUN_WINDOW_MS = 5 * 60 * 1000;
                  const sameRun = (a: ChatMessage | null, b: ChatMessage) =>
                    Boolean(
                      a &&
                        a.senderId === b.senderId &&
                        a.messageType !== 'call' &&
                        b.messageType !== 'call' &&
                        Math.abs(
                          (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)
                        ) <= RUN_WINDOW_MS
                    );
                  const isFirstInRun = !sameRun(prevMsg, msg);
                  const showSenderName = isFirstInRun;
                  const isMsgPending = pendingMessageIds.has(msg.id);
                  const msgMs = !isMsgPending ? msg.createdAt?.toMillis() ?? 0 : 0;
                  const msgDateMs = msg.createdAt?.toMillis() ?? 0;
                  const prevMsgDateMs = idx > 0 ? messages[idx - 1].createdAt?.toMillis() ?? 0 : 0;
                  const showDateDivider =
                    msgDateMs > 0 &&
                    (idx === 0 ||
                      prevMsgDateMs === 0 ||
                      new Date(msgDateMs).toDateString() !== new Date(prevMsgDateMs).toDateString());
                  const dateDividerNode = showDateDivider ? (
                    <div className="my-3 flex justify-center">
                      <span className="rounded-full bg-surface/95 px-3.5 py-1 text-[12px] font-semibold text-ink-2 shadow-[0_1px_1.5px_rgba(11,20,26,0.13)]">
                        {formatDateDividerLabel(msgDateMs)}
                      </span>
                    </div>
                  ) : null;

                  if (msg.messageType === 'call') {
                    const isMissedOrDeclined =
                      msg.callOutcome === 'missed' ||
                      msg.callOutcome === 'declined' ||
                      msg.callOutcome === 'cancelled';
                    const isCallHighlighted = highlightedMsgId === msg.id;
                    return (
                      <React.Fragment key={msg.id}>
                        {dateDividerNode}
                        <div
                          ref={(el) => {
                            msgRefs.current[msg.id] = el;
                          }}
                          className={`flex justify-center py-1 rounded-2xl transition-colors duration-500 ${
                            isCallHighlighted
                              ? 'bg-brand/15 dark:bg-brand/20 ring-2 ring-success/40'
                              : ''
                          }`}
                        >
                        <div className="my-1 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px]">
                          {isMissedOrDeclined ? (
                            <PhoneMissed className="h-3.5 w-3.5 shrink-0 text-coral-ink" />
                          ) : (
                            <PhoneCall className="h-3.5 w-3.5 shrink-0 text-brand" />
                          )}
                          <span
                            className={`font-medium ${
                              isMissedOrDeclined ? 'text-coral-ink' : 'text-ink-2'
                            }`}
                          >
                            {renderHighlightedText(msg.text)}
                          </span>
                          <span className="text-[12px] font-mono tabular-nums text-ink-muted">
                            · {formatShortTime(msg.createdAt)}
                          </span>
                        </div>
                      </div>
                      </React.Fragment>
                    );
                  }

                  const msgReaders =
                    msgMs > 0
                      ? readReceipts
                          .filter((r) => {
                            if (r.uid === currentUser.uid) return false;
                            if (r.uid === msg.senderId) return false;
                            return (r.lastReadAt?.toMillis() ?? 0) >= msgMs;
                          })
                          .map((r) => ({
                            uid: r.uid,
                            fullName: userMap.get(r.uid)?.fullName || r.fullName,
                            lastReadAt: r.lastReadAt,
                          }))
                      : [];

                  // WhatsApp-style: ticks live inside the bubble; the "Read by"
                  // line appears only under my latest message once someone has read it.
                  const showReceiptRow =
                    !isMsgPending &&
                    activeChat.type !== 'dm' &&
                    isMine &&
                    msg.id === lastMineMessageId &&
                    msgReaders.length > 0;
                  const isExpanded = expandedReceiptMsgId === msg.id;
                  const seenSummary =
                    msgReaders.length === 1
                      ? `Read by ${msgReaders[0].fullName}`
                      : msgReaders.length === 2
                        ? `Read by ${msgReaders[0].fullName} and ${msgReaders[1].fullName}`
                        : msgReaders.length > 2
                          ? `Read by ${msgReaders[0].fullName}, ${msgReaders[1].fullName} +${msgReaders.length - 2}`
                          : '';

                  const reactionsMap = normaliseReactions(msg.reactions, currentUser.uid);
                  const myReaction = reactionsMap[currentUser.uid] || null;
                  const isDeleted = Boolean(msg.deletedAt);
                  const isStarred = starredIdSet.has(msg.id);
                  const isPinnedMsg =
                    activeChat.type !== 'dm' && activeChat.pinnedMessageId === msg.id;
                  const isHighlighted = highlightedMsgId === msg.id;
                  const canEditMsg =
                    !isDeleted &&
                    !isMsgPending &&
                    isMine &&
                    (!msg.messageType || msg.messageType === 'text') &&
                    msgMs > 0 &&
                    Date.now() - msgMs <= MESSAGE_EDIT_WINDOW_MS;
                  // Launch decision (2026-11-17): delete-for-everyone is
                  // sender-or-admin only; the RPC enforces the same.
                  const canDeleteMsg =
                    !isDeleted &&
                    !isMsgPending &&
                    !isDmBlocked &&
                    (isMine || isAdminUser(currentUser));
                  const canPinMsg =
                    !isDeleted &&
                    !isMsgPending &&
                    activeChat.type !== 'dm' &&
                    (isAdminUser(currentUser) ||
                      currentUser.role === 'class_rep' ||
                      currentUser.role === 'lecturer');
                  const dragOffset = swipeOffset?.msgId === msg.id ? swipeOffset.x : 0;

                  const groupedReactions = (() => {
                    const counts = new Map<
                      string,
                      { emoji: string; count: number; users: string[]; reactedByMe: boolean }
                    >();
                    for (const [uid, emoji] of Object.entries(reactionsMap)) {
                      // Only uid -> emoji pairs are renderable. Anything else
                      // (e.g. a legacy emoji -> [uid] row) would put an id in
                      // the emoji slot and print raw uids in the pill.
                      if (!isReactionEmoji(emoji)) continue;
                      const existing = counts.get(emoji);
                      const displayName =
                        uid === currentUser.uid
                          ? 'You'
                          : userMap.get(uid)?.fullName || 'GSU Member';
                      if (existing) {
                        existing.count += 1;
                        existing.users.push(displayName);
                        if (uid === currentUser.uid) existing.reactedByMe = true;
                      } else {
                        counts.set(emoji, {
                          emoji,
                          count: 1,
                          users: [displayName],
                          reactedByMe: uid === currentUser.uid,
                        });
                      }
                    }
                    return Array.from(counts.values()).sort((a, b) => b.count - a.count);
                  })();

                  return (
                    <React.Fragment key={msg.id}>
                      {dateDividerNode}
                    <div
                      ref={(el) => {
                        msgRefs.current[msg.id] = el;
                      }}
                      className={`flex flex-col transition-colors duration-500 ${
                        isMine ? 'items-end' : 'items-start'
                      } ${isFirstInRun ? 'mt-3' : 'mt-1'} ${
                        isHighlighted ? 'rounded-[20px] bg-brand-soft p-1.5 -mx-1.5' : ''
                      }`}
                    >
                      <div
                        className={`flex max-w-[82%] items-start gap-1.5 ${
                          !isMine && activeChat.type !== 'dm' ? '' : 'max-w-[78%]'
                        }`}
                      >
                        {!isMine && activeChat.type !== 'dm' && (() => {
                          const senderProfile = userMap.get(msg.senderId);
                          const canOpenSender = Boolean(senderProfile);
                          if (!isFirstInRun) {
                            return <span className="w-11 shrink-0" aria-hidden="true" />;
                          }
                          return (
                            <button
                              type="button"
                              disabled={!canOpenSender}
                              onClick={() => canOpenSender && openUserProfile(msg.senderId)}
                              aria-label={canOpenSender ? `View ${msg.senderName}'s profile` : msg.senderName}
                              className={`-mt-1.5 grid h-11 w-11 shrink-0 place-items-center rounded-full ${
                                canOpenSender ? '' : 'cursor-default'
                              }`}
                            >
                              <UserAvatar
                                name={senderProfile?.fullName || msg.senderName}
                                photoURL={senderProfile?.photoURL}
                                avatarId={senderProfile?.avatarId}
                                size="sm"
                                roundedClass="rounded-full"
                                fallbackClassName="bg-brand-soft text-brand-ink"
                              />
                            </button>
                          );
                        })()}
                      <div className="relative min-w-0 flex-1">
                        {dragOffset > 14 && (
                          <div
                            aria-hidden="true"
                            className="absolute -left-9 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-brand-subtle dark:bg-brand-subtle/70 text-brand flex items-center justify-center shadow-resting"
                          >
                            <Reply className="w-3.5 h-3.5" />
                          </div>
                        )}

                        <div
                          style={
                            dragOffset > 0
                              ? { transform: `translateX(${dragOffset}px)`, transition: 'none' }
                              : { transition: 'transform 180ms ease-out' }
                          }
                          onTouchStart={
                            !isMsgPending && !isDmBlocked && !isDeleted
                              ? (e) => {
                                  startLongPress(msg.id);
                                  if (e.touches.length === 1) {
                                    swipeStartRef.current = {
                                      msgId: msg.id,
                                      x: e.touches[0].clientX,
                                      y: e.touches[0].clientY,
                                    };
                                  }
                                }
                              : undefined
                          }
                          onTouchMove={(e) => {
                            const start = swipeStartRef.current;
                            if (!start || start.msgId !== msg.id || e.touches.length !== 1) {
                              clearLongPressTimer();
                              return;
                            }
                            const dx = e.touches[0].clientX - start.x;
                            const dy = Math.abs(e.touches[0].clientY - start.y);
                            if (Math.abs(dx) > 8 || dy > 8) {
                              clearLongPressTimer();
                            }
                            if (dy < 28 && dx > 10) {
                              setSwipeOffset({ msgId: msg.id, x: Math.min(72, dx) });
                            }
                          }}
                          onTouchEnd={() => {
                            clearLongPressTimer();
                            if (swipeOffset?.msgId === msg.id && swipeOffset.x >= 48) {
                              startReplyToMessage(msg);
                            }
                            swipeStartRef.current = null;
                            setSwipeOffset(null);
                          }}
                          onTouchCancel={() => {
                            clearLongPressTimer();
                            swipeStartRef.current = null;
                            setSwipeOffset(null);
                          }}
                          onContextMenu={(e) => {
                            if (isMsgPending || isDeleted) return;
                            e.preventDefault();
                            haptic('selection');
                            setActionSheetMsgId(msg.id);
                          }}
                          onDoubleClick={() => {
                            if (!isMsgPending && !isDmBlocked && !isDeleted) {
                              haptic('light');
                              handleToggleReaction(msg.id, MESSAGE_REACTIONS[0].emoji);
                            }
                          }}
                          className={`relative max-w-full select-text rounded-[18px] px-3 pb-1.5 pt-2 text-[16px] leading-[1.32] ${
                            isMine
                              ? `gx-bubble-me ${isFirstInRun ? 'gx-tail-me rounded-tr-[4px]' : ''}`
                              : `gx-bubble-them text-ink ${isFirstInRun ? 'gx-tail-them rounded-tl-[4px]' : ''}`
                          } ${actionSheetMsgId === msg.id ? 'ring-2 ring-focus' : ''}`}
                        >
                          {!isMine && activeChat.type !== 'dm' && showSenderName && (() => {
                            let hash = 0;
                            for (let i = 0; i < msg.senderId.length; i += 1) {
                              hash = (hash + msg.senderId.charCodeAt(i)) % 6;
                            }
                            return (
                              <span className={`mb-0.5 block truncate text-[12px] font-bold gx-who-${hash}`}>
                                {msg.senderName}
                              </span>
                            );
                          })()}

                          {!isDeleted && msg.replyToMessageId && (
                            <button
                              type="button"
                              onClick={() => scrollToMessage(msg.replyToMessageId!)}
                              className={`mb-1.5 flex min-h-[44px] w-full cursor-pointer flex-col justify-center rounded-[8px] border-l-[3px] border-l-gold px-2 py-1 text-left text-[13px] transition-colors ${
                                isMine
                                  ? 'bg-white/15 text-white hover:bg-white/20'
                                  : 'bg-fill text-ink hover:bg-fill-2'
                              }`}
                            >
                              <span className="w-full truncate text-[12px] font-bold">
                                {msg.replyToSenderName || 'Member'}
                              </span>
                              <span
                                className={`mt-0.5 line-clamp-2 w-full break-words ${
                                  isMine ? 'text-white/85' : 'text-ink-2'
                                }`}
                              >
                                {msg.replyToSnippet || 'Original message'}
                              </span>
                            </button>
                          )}

                          {isDeleted ? (
                            <p
                              className={`text-sm leading-relaxed ${
                                isMine
                                  ? 'text-on-brand/85'
                                  : 'text-ink-muted'
                              }`}
                            >
                              {DELETED_MESSAGE_PLACEHOLDER}
                              <span
                                className={`ml-2 inline-block align-baseline font-mono text-[12px] tabular-nums opacity-70`}
                              >
                                {formatShortTime(msg.createdAt)}
                              </span>
                            </p>
                          ) : msg.isViewOnce ? (
                            msg.viewOnceOpenedAt ? (
                              <div
                                className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-dashed text-xs ${
                                  isMine
                                    ? 'border-on-brand/40 text-on-brand/85'
                                    : 'border-line text-ink-muted'
                                }`}
                              >
                                <span className="w-5 h-5 rounded-full border border-dashed border-current flex items-center justify-center text-[12px] font-bold">
                                  1
                                </span>
                                <span>Opened</span>
                              </div>
                            ) : isMine ? (
                              <div
                                className="inline-flex items-center gap-2.5 px-3 py-2 rounded-xl bg-black/15 border border-dashed border-white/30 text-white text-xs"
                              >
                                <span className="w-6 h-6 rounded-full border border-dashed border-white/80 flex items-center justify-center text-[12px] font-bold shrink-0">
                                  1
                                </span>
                                <div className="min-w-0">
                                  <p className="font-semibold">
                                    {msg.messageType === 'voice'
                                      ? 'View-once voice message'
                                      : 'View-once photo'}
                                  </p>
                                  <p className="text-[12px] text-white/85">
                                    Recipient can open once
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={isMsgPending || openingViewOnceMsgId === msg.id}
                                onClick={() => handleOpenViewOnce(msg)}
                                className="inline-flex min-h-[56px] items-center gap-2.5 rounded-[18px] border border-dashed border-brand/40 bg-brand-soft px-3.5 py-2 text-[13px] text-brand-ink transition-colors disabled:opacity-60"
                              >
                                <span className="w-6 h-6 rounded-full border-2 border-dashed border-brand text-brand flex items-center justify-center text-[12px] font-bold shrink-0">
                                  1
                                </span>
                                <div className="text-left min-w-0">
                                  <p className="font-bold flex items-center gap-1.5">
                                    {msg.messageType === 'voice' ? (
                                      <>
                                        <Volume2 className="w-3.5 h-3.5" />
                                        <span>Voice message</span>
                                      </>
                                    ) : (
                                      <>
                                        <ImageIcon className="w-3.5 h-3.5" />
                                        <span>Photo</span>
                                      </>
                                    )}
                                  </p>
                                  <p className="text-[12px] text-brand">
                                    Tap to open once
                                  </p>
                                </div>
                              </button>
                            )
                          ) : msg.messageType === 'voice' && msg.audioData ? (
                            <VoiceNotePlayer
                              src={msg.audioData}
                              durationSec={msg.audioDurationSec}
                              inverted={isMine}
                            />
                          ) : msg.messageType === 'image' && msg.mediaData ? (
                            <div className="space-y-2 pt-0.5 max-w-[280px] sm:max-w-[320px]">
                              <div className="relative group rounded-xl overflow-hidden bg-black/20">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setLightboxImage({
                                      src: msg.mediaData!,
                                      fileName: msg.fileName || 'gsu-photo.jpg',
                                      caption:
                                        msg.text && msg.text !== `Photo: ${msg.fileName}`
                                          ? msg.text
                                          : undefined,
                                    })
                                  }
                                  className="block w-full text-left cursor-pointer"
                                  aria-label={`Preview ${msg.fileName || 'image'}`}
                                >
                                  <SignedChatImage
                                    src={msg.mediaData}
                                    alt={msg.fileName || 'Shared image'}
                                    className="w-full max-h-64 object-cover rounded-xl"
                                    loading="lazy"
                                  />
                                  <span
                                    aria-hidden="true"
                                    className="absolute top-2 right-2 h-8 w-8 rounded-full bg-black/60 text-white grid place-items-center opacity-80 group-hover:opacity-100 transition-opacity"
                                  >
                                    <ZoomIn className="w-3.5 h-3.5" />
                                  </span>
                                </button>
                              </div>
                              {msg.text && msg.text !== `Photo: ${msg.fileName}` && (
                                <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                                  {renderHighlightedText(msg.text)}
                                </p>
                              )}
                              <div className="flex items-center justify-between gap-2 text-[12px]">
                                <span
                                  className={`truncate ${
                                    isMine
                                      ? 'text-on-brand/85'
                                      : 'text-ink-muted'
                                  }`}
                                >
                                  {formatFileSize(msg.fileSizeBytes || 0)}
                                </span>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      const url = await getSignedChatFileUrl(msg.mediaData!);
                                      await downloadDataUrl(url, msg.fileName || 'gsu-photo.jpg');
                                    } catch (err) {
                                      setSendError(
                                        err instanceof Error ? err.message : 'Unable to save image.'
                                      );
                                    }
                                  }}
                                  className={`-my-1.5 inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors ${
                                    isMine
                                      ? 'bg-white/15 hover:bg-white/25 text-on-brand'
                                      : 'bg-sunken dark:bg-sunken/80 hover:bg-sunken text-ink-soft'
                                  }`}
                                >
                                  <Download className="h-4 w-4" aria-hidden="true" />
                                  <span>Save</span>
                                </button>
                              </div>
                            </div>
                          ) : msg.messageType === 'document' && msg.mediaData ? (
                            (() => {
                              const badge = getFileTypeBadge(msg.fileName || 'FILE', msg.mimeType);
                              const canPreview = Boolean(
                                getFilePreviewKind(msg.mimeType, msg.fileName, msg.mediaData)
                              );
                              return (
                                <div className="space-y-2 pt-0.5 min-w-[220px] max-w-[300px]">
                                  <div
                                    className={`rounded-xl p-2.5 flex items-center gap-2 border ${
                                      isMine
                                        ? 'bg-brand-strong/55 border-white/20'
                                        : 'bg-sunken border-line'
                                    }`}
                                  >
                                    <div
                                      className={`w-10 h-10 rounded-lg shrink-0 flex flex-col items-center justify-center font-mono text-[12px] font-bold tracking-tight ${
                                        isMine
                                          ? 'bg-on-brand/15 text-on-brand'
                                          : 'bg-sky-soft text-sky-ink'
                                      }`}
                                    >
                                      <FileText className="w-3.5 h-3.5 mb-0.5" />
                                      <span>{badge}</span>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <p className="text-[13px] font-semibold leading-snug break-words line-clamp-2">
                                        {renderHighlightedText(msg.fileName || 'Document')}
                                      </p>
                                      <p
                                        className={`text-[12px] font-mono mt-0.5 ${
                                          isMine
                                            ? 'text-on-brand/85'
                                            : 'text-ink-muted'
                                        }`}
                                      >
                                        {badge} · {formatFileSize(msg.fileSizeBytes || 0)}
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                      {canPreview && (
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            try {
                                              const signedUrl = await getSignedChatFileUrl(msg.mediaData!);
                                              setPreviewFile({
                                                fileName: msg.fileName || 'Document',
                                                mimeType: msg.mimeType,
                                                dataUrl: signedUrl,
                                                subtitle: `${badge} · ${formatFileSize(msg.fileSizeBytes || 0)}`,
                                              });
                                            } catch (err) {
                                              setSendError(
                                                err instanceof Error
                                                  ? err.message
                                                  : 'Unable to preview document.'
                                              );
                                            }
                                          }}
                                          aria-label={`Preview ${msg.fileName || 'document'}`}
                                          title="Preview file"
                                          className={`-my-1.5 grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors ${
                                            isMine
                                              ? 'bg-white/15 text-white hover:bg-white/25'
                                              : 'bg-surface text-ink ring-1 ring-line hover:bg-sunken'
                                          }`}
                                        >
                                          <Eye className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => {
                                          downloadChatDocument(
                                            msg.mediaData!,
                                            msg.fileName || 'document'
                                          ).catch((err) => {
                                            setSendError(
                                              err instanceof Error
                                                ? err.message
                                                : 'Unable to download document.'
                                            );
                                          });
                                        }}
                                        aria-label={`Download ${msg.fileName || 'document'}`}
                                        title="Download file"
                                        className={`-my-1.5 grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors ${
                                          isMine
                                            ? 'bg-white/15 text-white hover:bg-white/25'
                                            : 'bg-surface text-ink ring-1 ring-line hover:bg-sunken'
                                        }`}
                                      >
                                        <Download className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                  {msg.text && msg.text !== `Document: ${msg.fileName}` && (
                                    <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                                      {renderHighlightedText(msg.text)}
                                    </p>
                                  )}
                                </div>
                              );
                            })()
                          ) : msg.messageType === 'event' && msg.eventTitle ? (
                            <div
                              className={`min-w-[225px] max-w-[300px] rounded-xl p-3 space-y-2 border ${
                                isMine
                                  ? 'bg-brand-strong/50 border-white/20'
                                  : 'border-gold/30 bg-gold-soft'
                              }`}
                            >
                              <div className="flex items-start gap-2">
                                <div
                                  className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center ${
                                    isMine
                                      ? 'bg-on-brand/15 text-on-brand'
                                      : 'bg-surface text-gold-ink'
                                  }`}
                                >
                                  <CalendarDays className="w-4 h-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p
                                    className={`text-[12px] font-semibold uppercase tracking-wide ${
                                      isMine
                                        ? 'text-on-brand/90'
                                        : 'text-gold-ink'
                                    }`}
                                  >
                                    Campus Event
                                  </p>
                                  <p className="text-sm font-bold leading-snug break-words">
                                    {msg.eventTitle}
                                  </p>
                                </div>
                              </div>
                              <div
                                className={`text-xs space-y-1 ${
                                  isMine
                                    ? 'text-on-brand/95'
                                    : 'text-ink-soft'
                                }`}
                              >
                                <p className="flex items-center gap-1.5 font-medium">
                                  <Clock className="w-3.5 h-3.5 shrink-0 opacity-80" />
                                  <span>
                                    {msg.eventDate} · {msg.eventTime}
                                  </span>
                                </p>
                                {msg.eventVenue && (
                                  <p className="flex items-center gap-1.5">
                                    <MapPin className="w-3.5 h-3.5 shrink-0 opacity-80" />
                                    <span className="break-words">{msg.eventVenue}</span>
                                  </p>
                                )}
                                {msg.eventNotes && (
                                  <p
                                    className={`text-[12px] leading-relaxed pt-0.5 ${
                                      isMine
                                        ? 'text-on-brand/85'
                                        : 'text-ink-muted'
                                    }`}
                                  >
                                    {msg.eventNotes}
                                  </p>
                                )}
                              </div>
                            </div>
                          ) : msg.messageType === 'contact' && msg.contactName ? (
                            <div
                              className={`min-w-[225px] max-w-[300px] rounded-xl p-3 space-y-2.5 border ${
                                isMine
                                  ? 'bg-brand-strong/50 border-white/20'
                                  : 'bg-sunken border-line'
                              }`}
                            >
                              <button
                                type="button"
                                disabled={!msg.contactUid || !userMap.has(msg.contactUid)}
                                onClick={() => {
                                  if (msg.contactUid && userMap.has(msg.contactUid)) {
                                    openUserProfile(msg.contactUid);
                                  }
                                }}
                                className={`w-full text-left flex items-center gap-2.5 ${
                                  msg.contactUid && userMap.has(msg.contactUid)
                                    ? 'cursor-pointer hover:opacity-90'
                                    : 'cursor-default'
                                }`}
                              >
                                <UserAvatar
                                  name={msg.contactName}
                                  photoURL={msg.contactUid ? userMap.get(msg.contactUid)?.photoURL : undefined}
                                  avatarId={msg.contactUid ? userMap.get(msg.contactUid)?.avatarId : undefined}
                                  size="md"
                                  roundedClass="rounded-full"
                                  fallbackClassName={
                                    isMine
                                      ? 'bg-on-brand/15 text-on-brand'
                                      : 'bg-sky-soft text-sky-ink dark:text-info-line'
                                  }
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <p className="text-sm font-bold leading-tight truncate">
                                      {msg.contactName}
                                    </p>
                                    {msg.contactRole && (
                                      <RoleBadge role={msg.contactRole} inverted={isMine} />
                                    )}
                                  </div>
                                  <p
                                    className={`text-[12px] truncate mt-0.5 ${
                                      isMine
                                        ? 'text-on-brand/85'
                                        : 'text-ink-muted'
                                    }`}
                                  >
                                    {msg.contactDepartment} ·{' '}
                                    {formatCompactLevelLabel(
                                      msg.contactLevel || '100',
                                      (msg.contactUid ? userMap.get(msg.contactUid)?.is_alumni : false) ||
                                        msg.contactLevel === 'Alumni'
                                    )}
                                  </p>
                                  {msg.contactIdNumber &&
                                    canViewMemberIdNumber(currentUser, msg.contactUid) && (
                                      <p
                                        className={`text-[12px] font-mono mt-0.5 ${
                                          isMine
                                            ? 'text-on-brand/85'
                                            : 'text-ink-muted'
                                        }`}
                                      >
                                        {msg.contactIdNumber}
                                      </p>
                                    )}
                                </div>
                              </button>
                              {msg.contactUid && msg.contactUid !== currentUser.uid && (
                                <button
                                  type="button"
                                  disabled={openingContactDmUid === msg.id}
                                  onClick={() => handleMessageSharedContact(msg)}
                                  className={`inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold transition-colors disabled:opacity-60 ${
                                    isMine
                                      ? 'bg-on-brand/15 text-on-brand hover:ring-1 hover:ring-inset hover:ring-on-brand/60'
                                      : 'bg-brand hover:bg-brand-strong text-on-brand'
                                  }`}
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                  <span>
                                    {openingContactDmUid === msg.id ? 'Opening...' : 'Message'}
                                  </span>
                                </button>
                              )}
                            </div>
                          ) : msg.messageType === 'poll' &&
                            msg.pollQuestion &&
                            Array.isArray(msg.pollOptions) ? (
                            (() => {
                              const votesMap = msg.pollVotes || {};
                              const myVote = votesMap[currentUser.uid];
                              const optionCounts = msg.pollOptions.map(() => 0);
                              let totalVotes = 0;
                              for (const choice of Object.values(votesMap)) {
                                if (
                                  typeof choice === 'number' &&
                                  choice >= 0 &&
                                  choice < optionCounts.length
                                ) {
                                  optionCounts[choice] += 1;
                                  totalVotes += 1;
                                }
                              }

                              return (
                                <div className="min-w-[230px] sm:min-w-[270px] space-y-2.5 pt-0.5">
                                  <div className="flex items-start gap-2">
                                    <BarChart3
                                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                                        isMine
                                          ? 'text-on-brand'
                                          : 'text-brand'
                                      }`}
                                    />
                                    <p className="text-sm font-bold leading-snug break-words">
                                      {msg.pollQuestion}
                                    </p>
                                  </div>

                                  <div className="space-y-1.5">
                                    {msg.pollOptions.map((optionLabel, optIdx) => {
                                      const count = optionCounts[optIdx] || 0;
                                      const pct =
                                        totalVotes > 0
                                          ? Math.round((count / totalVotes) * 100)
                                          : 0;
                                      const isSelected = myVote === optIdx;

                                      return (
                                        <button
                                          key={optIdx}
                                          type="button"
                                          disabled={isMsgPending || votingMsgId === msg.id}
                                          onClick={() => handleVotePoll(msg, optIdx)}
                                          aria-pressed={isSelected}
                                          className={`relative w-full overflow-hidden rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer disabled:cursor-default ${
                                            isMine
                                              ? isSelected
                                                ? 'border-on-brand bg-on-brand text-brand'
                                                : 'border-white/25 bg-brand-strong/40 hover:bg-brand-strong/60 text-on-brand'
                                              : isSelected
                                                ? 'border-brand bg-brand-subtle/70 dark:bg-brand-subtle/40 text-ink'
                                                : 'border-line bg-sunken/70 dark:bg-surface/50 hover:border-line text-ink dark:text-ink-soft'
                                          }`}
                                        >
                                          <div
                                            aria-hidden="true"
                                            style={{ width: `${pct}%` }}
                                            className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                                              isMine
                                                ? isSelected
                                                  ? 'bg-white/25'
                                                  : 'bg-white/15'
                                                : isSelected
                                                  ? 'bg-brand/20 dark:bg-brand/25'
                                                  : 'bg-sunken/70 dark:bg-sunken/50'
                                            }`}
                                          />
                                          <div className="relative flex items-center justify-between gap-2 text-xs">
                                            <span className="flex items-center gap-1.5 font-medium min-w-0">
                                              {isSelected && (
                                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                              )}
                                              <span className="break-words">{optionLabel}</span>
                                            </span>
                                            <span className="font-mono tabular-nums text-[12px] font-semibold shrink-0">
                                              {pct}% ({count})
                                            </span>
                                          </div>
                                        </button>
                                      );
                                    })}
                                  </div>

                                  <p
                                    className={`text-[12px] ${
                                      isMine
                                        ? 'text-on-brand/85'
                                        : 'text-ink-muted'
                                    }`}
                                  >
                                    {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
                                    {myVote !== undefined
                                      ? ' · You voted'
                                      : ' · Tap an option to vote'}
                                  </p>
                                </div>
                              );
                            })()
                          ) : (
                            <p className="whitespace-pre-wrap break-words text-[16px] leading-[1.32]">
                              {renderHighlightedText(msg.text)}
                            </p>
                          )}

                          {!isDeleted && (
                            <div
                              className={`mt-0.5 flex items-center justify-end gap-1 text-[11px] leading-none ${
                                isMine ? 'text-white/80' : 'text-ink-2'
                              }`}
                            >
                              {isStarred && (
                                <Star
                                  aria-label="Starred message"
                                  className={`h-3 w-3 fill-current ${
                                    isMine ? 'text-white/90' : 'text-gold-ink'
                                  }`}
                                />
                              )}
                              {isPinnedMsg && (
                                <Pin
                                  aria-label="Pinned in group"
                                  className={`h-3 w-3 fill-current ${
                                    isMine ? 'text-white/90' : 'text-brand'
                                  }`}
                                />
                              )}
                              <span className="tabular-nums">{formatShortTime(msg.createdAt)}</span>
                              {msg.editedAt && <span>· Edited</span>}
                              {isMine && isMsgPending ? (
                                <Clock
                                  className="h-3.5 w-3.5"
                                  aria-label="Queued offline"
                                />
                              ) : isMine && !isMsgPending ? (
                                msgReaders.length > 0 ? (
                                  <CheckCheck
                                    className={`h-3.5 w-3.5 ${isMine ? 'text-[#7dd3fc]' : 'text-sky'}`}
                                    aria-label="Read"
                                  />
                                ) : (
                                  <Check className="h-3.5 w-3.5 opacity-85" aria-label="Sent" />
                                )
                              ) : null}
                            </div>
                          )}
                        </div>
                      </div>
                      </div>

                      {!isDeleted && groupedReactions.length > 0 && (
                        <div
                          className={`relative z-10 -mt-3 mb-0.5 flex flex-wrap px-2 ${
                            isMine ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          {groupedReactions.map((group) => (
                            <button
                              key={group.emoji}
                              type="button"
                              disabled={isMsgPending || isDmBlocked}
                              onClick={() =>
                                handleToggleReaction(msg.id, group.emoji)
                              }
                              title={`${group.users.join(', ')}`}
                              aria-label={`${group.emoji} ${group.count} (${group.users.join(', ')})`}
                              aria-pressed={group.reactedByMe}
                              className="-my-2.5 inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-1"
                            >
                              <span
                                className={`inline-flex h-[24px] items-center gap-1 rounded-full px-2 text-[13px] shadow-[0_2px_6px_rgba(0,0,0,0.16)] ring-[0.5px] ${
                                  group.reactedByMe
                                    ? 'bg-brand-soft text-brand-ink ring-brand/40'
                                    : 'bg-surface text-ink ring-line'
                                }`}
                              >
                                <span className="leading-none">{group.emoji}</span>
                                {group.count > 1 && (
                                  <span className="text-[12px] font-semibold tabular-nums">
                                    {group.count}
                                  </span>
                                )}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {showReceiptRow && (
                        <div
                          className={`mt-1 px-1 flex flex-col ${
                            isMine ? 'items-end' : 'items-start'
                          }`}
                        >
                          {msgReaders.length > 0 ? (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedReceiptMsgId((prev) => (prev === msg.id ? null : msg.id))
                                }
                                aria-expanded={isExpanded}
                                title="View read receipt details"
                                className="inline-flex min-h-[44px] items-center gap-1 text-[12px] font-medium text-ink-2 hover:text-ink"
                              >
                                <CheckCheck className="w-3.5 h-3.5 text-brand shrink-0" />
                                <span>{seenSummary}</span>
                              </button>

                              {isExpanded && (
                                <div className="mt-1 max-w-xs rounded-xl glass-field border border-line/80 dark:border-line px-2.5 py-2 shadow-resting flex flex-wrap gap-1.5">
                                  {msgReaders.map((reader) => (
                                    <span
                                      key={reader.uid}
                                      className="inline-flex items-center gap-1 text-[12px] text-ink-soft bg-surface rounded-md px-2 py-0.5"
                                    >
                                      <CheckCheck className="w-3 h-3 text-brand shrink-0" />
                                      <span>{reader.fullName}</span>
                                      {reader.lastReadAt && (
                                        <span className="text-[12px] font-mono text-ink-muted">
                                          · {formatShortTime(reader.lastReadAt)}
                                        </span>
                                      )}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </>
                          ) : null}
                        </div>
                      )}
                    </div>
                    </React.Fragment>
                  );
                })}
                </>
              )}
              <div ref={messagesEndRef} />
              </div>

              {showScrollToBottom && (
                <button
                  type="button"
                  onClick={jumpToBottom}
                  aria-label="Scroll to latest messages"
                  className="absolute bottom-4 right-4 z-10 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-[13px] font-bold text-ink shadow-overlay"
                >
                  <ChevronDown className="w-4 h-4 text-brand" />
                  <span>
                    {unseenBelowCount > 0
                      ? `${unseenBelowCount} new ${unseenBelowCount === 1 ? 'message' : 'messages'}`
                      : 'Latest'}
                  </span>
                </button>
              )}
            </div>

            {sendError && (
              <div role="alert" className="mx-3 mb-2 flex min-h-[48px] items-center justify-between gap-2 rounded-[18px] border border-coral/25 bg-coral-soft px-3.5 py-1.5 text-[13px] font-medium text-coral-ink">
                <span>{sendError}</span>
                <button
                  type="button"
                  onClick={() => setSendError(null)}
                  aria-label="Dismiss send error"
                  className="-mr-1.5 grid h-11 w-11 shrink-0 place-items-center rounded-full"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}


            {/* Hidden file inputs for Gallery & Document attachments */}
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleGalleryFileChange}
              className="hidden"
            />
            {/* Camera-first picker; the same image handler validates and sends. */}
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleGalleryFileChange}
              className="hidden"
              tabIndex={-1}
              aria-hidden="true"
            />
            <input
              ref={documentInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.csv,.zip,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleDocumentFileChange}
              className="hidden"
            />

            {/* §08 Floating reply / edit bar above the composer */}
            {!isDmBlocked && (replyingTo || editingMessage) && (
              <div className="mx-3 mb-1 flex items-center justify-between gap-2 rounded-[20px] border border-line border-l-4 border-l-brand bg-surface px-3 py-2 sm:mx-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-brand-ink">
                    {editingMessage
                      ? 'Editing message'
                      : `Replying to ${replyingTo!.senderName}`}
                  </p>
                  <p className="truncate text-[13px] text-ink-2">
                    {editingMessage ? editingMessage.text : getMessageSnippet(replyingTo!)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (editingMessage) {
                      setEditingMessage(null);
                      setDraft('');
                    } else {
                      setReplyingTo(null);
                    }
                  }}
                  aria-label={editingMessage ? 'Cancel editing message' : 'Cancel reply'}
                  className="-mr-1 grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-sunken"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* §08 Composer — floats 30px above bottom on phones; mic morphs to send */}
            {focusQuiet ? (
              <div className="mx-3 mb-4 space-y-1 rounded-[24px] border border-line bg-surface p-4 text-center sm:mx-4">
                <p className="inline-flex items-center gap-1.5 text-[13px] font-bold text-brand-ink">
                  <BellOff className="h-4 w-4" aria-hidden="true" />
                  Focus mode{focusMode?.endsAtLabel ? ` until ${focusMode.endsAtLabel}` : ''}
                </p>
                <p className="text-[13px] leading-snug text-ink-2">
                  Social chats stay quiet during class. Notices and emergency alerts still come through.
                </p>
              </div>
            ) : isDmBlocked ? (
              <div className="mx-3 mb-4 space-y-2 rounded-[24px] border border-line bg-surface p-4 text-center sm:mx-4">
                <p className="text-[14px] font-medium text-ink-2">
                  {iBlockedDm
                    ? 'You blocked this conversation. Unblock to send messages again.'
                    : 'You cannot send messages in this conversation.'}
                </p>
                {iBlockedDm && (
                  <button
                    type="button"
                    onClick={handleToggleBlock}
                    disabled={blockingBusy}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand px-5 text-[14px] font-bold text-on-brand disabled:opacity-60"
                  >
                    Unblock user
                  </button>
                )}
              </div>
            ) : recordingPhase === 'recording' ? (
              <div className="relative flex w-full min-w-0 items-center gap-2 px-3 pb-[max(1.875rem,env(safe-area-inset-bottom))] pt-1.5 sm:px-4 sm:pb-4">
                <button
                  type="button"
                  onClick={cancelVoiceRecording}
                  aria-label="Cancel voice recording"
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-line bg-surface text-coral-ink"
                >
                  <Trash2 className="h-5 w-5" aria-hidden="true" />
                </button>

                <div className="flex min-h-[48px] min-w-0 flex-1 items-center justify-between gap-2 rounded-full border border-coral/25 bg-coral-soft px-4">
                  <span className="inline-flex min-w-0 items-center gap-2 text-[14px] font-semibold text-coral-ink">
                    <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-coral-fill" aria-hidden="true" />
                    <span className="truncate">Recording…</span>
                  </span>
                  <span className="shrink-0 font-mono text-[13px] font-semibold tabular-nums text-coral-ink">
                    {formatAudioDuration(recordingSec)} / {formatAudioDuration(MAX_VOICE_NOTE_SECONDS)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setViewOnceVoice((v) => !v)}
                  aria-pressed={viewOnceVoice}
                  aria-label={viewOnceVoice ? 'View once enabled' : 'Send as view once'}
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-dashed text-[14px] font-bold ${
                    viewOnceVoice
                      ? 'border-brand bg-brand text-on-brand'
                      : 'border-line bg-surface text-ink-2'
                  }`}
                >
                  1
                </button>
                <button
                  type="button"
                  onClick={stopAndPreviewVoiceRecording}
                  aria-label="Preview voice note before sending"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink"
                >
                  <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={sendVoiceRecordingNow}
                  disabled={sendingVoice}
                  aria-label="Send voice note"
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand text-on-brand disabled:opacity-40"
                >
                  <Send className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            ) : recordingPhase === 'preview' && recordedVoiceDraft ? (
              <div className="relative flex w-full min-w-0 items-center gap-2 px-3 pb-[max(1.875rem,env(safe-area-inset-bottom))] pt-1.5 sm:px-4 sm:pb-4">
                <button
                  type="button"
                  onClick={cancelVoiceRecording}
                  disabled={sendingVoice}
                  aria-label="Discard voice note"
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-line bg-surface text-coral-ink disabled:opacity-50"
                >
                  <Trash2 className="h-5 w-5" aria-hidden="true" />
                </button>

                <div className="min-w-0 flex-1 rounded-[26px] border border-line bg-surface px-3 py-1">
                  <VoiceNotePlayer
                    src={recordedVoiceDraft.previewUrl}
                    durationSec={recordedVoiceDraft.durationSec}
                    inverted={false}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setViewOnceVoice((v) => !v)}
                  aria-pressed={viewOnceVoice}
                  aria-label={viewOnceVoice ? 'View once enabled' : 'Send as view once'}
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-dashed text-[14px] font-bold ${
                    viewOnceVoice
                      ? 'border-brand bg-brand text-on-brand'
                      : 'border-line bg-surface text-ink-2'
                  }`}
                >
                  1
                </button>
                <button
                  type="button"
                  onClick={sendVoiceRecordingNow}
                  disabled={sendingVoice}
                  aria-label="Send voice note"
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand text-on-brand disabled:opacity-40"
                >
                  <Send className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="relative shrink-0 px-3 pb-[max(1.875rem,env(safe-area-inset-bottom))] pt-1.5 sm:px-4 sm:pb-4">
                {/* `+` popover above the composer: Photo / Camera / Document / Poll / Event / Contact */}
                {attachmentMenuOpen && !editingMessage && (
                  <div
                    data-attachment-area="true"
                    role="menu"
                    aria-label="Attach to message"
                    className="glass-pop sheet-rise absolute bottom-[calc(100%-0.25rem)] left-3 z-30 w-[232px] max-w-[calc(100%-1.5rem)] overflow-hidden rounded-[26px] p-1.5 sm:left-4"
                  >
                    <div className="flex flex-col gap-0.5">
                      {[
                        {
                          key: 'photo',
                          label: 'Photo',
                          icon: <ImageIcon className="h-5 w-5" aria-hidden="true" />,
                          tone: 'bg-pink-soft text-[#9c1c50] dark:text-pink',
                          onPick: () => galleryInputRef.current?.click(),
                        },
                        {
                          key: 'camera',
                          label: 'Camera',
                          icon: <Camera className="h-5 w-5" aria-hidden="true" />,
                          tone: 'bg-brand-soft text-brand-ink',
                          onPick: () => cameraInputRef.current?.click(),
                        },
                        {
                          key: 'document',
                          label: 'Document',
                          icon: <FileText className="h-5 w-5" aria-hidden="true" />,
                          tone: 'bg-sky-soft text-sky-ink',
                          onPick: () => documentInputRef.current?.click(),
                        },
                        ...(activeChat.type !== 'dm'
                          ? [
                              {
                                key: 'poll',
                                label: 'Poll',
                                icon: <BarChart3 className="h-5 w-5" aria-hidden="true" />,
                                tone: 'bg-gold-soft text-gold-ink',
                                onPick: () => openPollCreator(),
                              },
                            ]
                          : []),
                        {
                          key: 'event',
                          label: 'Event',
                          icon: <CalendarDays className="h-5 w-5" aria-hidden="true" />,
                          tone: 'bg-coral-soft text-coral-ink',
                          onPick: () => openEventCreator(),
                        },
                        {
                          key: 'contact',
                          label: 'Contact',
                          icon: <Contact className="h-5 w-5" aria-hidden="true" />,
                          tone: 'bg-sunken text-ink',
                          onPick: () => openContactPicker(),
                        },
                      ].map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            haptic('light');
                            setAttachmentMenuOpen(false);
                            item.onPick();
                          }}
                          className="gx-press flex min-h-[44px] w-full items-center gap-3 rounded-2xl px-2.5 py-1.5 text-left hover:bg-sunken/70"
                        >
                          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${item.tone}`}>
                            {item.icon}
                          </span>
                          <span className="text-[15px] font-semibold text-ink">{item.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <form onSubmit={handleSend} className="flex w-full min-w-0 items-center gap-2">
                  {!editingMessage && (
                    <button
                      type="button"
                      data-attachment-area="true"
                      onClick={() => {
                        haptic('light');
                        setAttachmentMenuOpen((prev) => !prev);
                      }}
                      aria-label={attachmentMenuOpen ? 'Close attachment menu' : 'Attach photo, document, poll, event or contact'}
                      aria-expanded={attachmentMenuOpen}
                      className={`gx-press grid h-12 w-12 shrink-0 place-items-center rounded-full border border-line transition-colors ${
                        attachmentMenuOpen
                          ? 'bg-ink text-bg'
                          : 'bg-surface text-ink'
                      }`}
                    >
                      <Plus
                        className={`h-6 w-6 transition-transform duration-200 ${
                          attachmentMenuOpen ? 'rotate-45' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  )}

                  <div className="glass flex min-h-[48px] min-w-0 flex-1 items-center rounded-full px-4 focus-within:border-focus">
                    <input
                      ref={composerInputRef}
                      type="text"
                      value={draft}
                      onChange={(e) => {
                        handleDraftChange(e.target.value);
                        if (attachmentMenuOpen) setAttachmentMenuOpen(false);
                      }}
                      maxLength={2000}
                      placeholder={
                        editingMessage
                          ? 'Edit your message…'
                          : 'Message'
                      }
                      aria-label="Message"
                      className="h-[46px] w-full min-w-0 flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-3 focus:outline-none"
                    />
                  </div>

                  {editingMessage ? (
                    <button
                      type="submit"
                      disabled={savingEdit || !draft.trim()}
                      onClick={() => haptic('light')}
                      aria-label="Save edited message"
                      className="gx-press grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand text-on-brand disabled:opacity-50"
                    >
                      <Check className="h-5 w-5" aria-hidden="true" />
                    </button>
                  ) : draft.trim().length > 0 ? (
                    <button
                      type="submit"
                      onClick={() => haptic('light')}
                      aria-label="Send message"
                      className="gx-press grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand text-on-brand"
                    >
                      <Send className="h-5 w-5 -translate-x-[1px]" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        haptic('light');
                        setAttachmentMenuOpen(false);
                        startVoiceRecording();
                      }}
                      disabled={sendingVoice}
                      aria-label="Record voice note"
                      className="gx-press grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand text-on-brand disabled:opacity-40"
                    >
                      <Mic className="h-5 w-5" aria-hidden="true" />
                    </button>
                  )}
                </form>
              </div>
            )}
          </>
        )}
      </div>

      {/* Report Message Sheet */}
      {reportingMessage && (
        <GlassSheet
          open={Boolean(reportingMessage)}
          onClose={() => setReportingMessage(null)}
          title="Report message"
          subtitle="Sent privately to the campus moderation team"
          footer={
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setReportingMessage(null)}
                className="min-h-[48px] flex-1 rounded-full border border-line bg-surface text-[15px] font-semibold text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="report-message-form"
                disabled={submittingReport}
                className="min-h-[48px] flex-1 rounded-full bg-coral-fill text-[15px] font-bold text-white disabled:opacity-60"
              >
                {submittingReport ? 'Submitting…' : 'Submit report'}
              </button>
            </div>
          }
        >
          <div className="space-y-4">
            <div className="rounded-[20px] border border-line bg-sunken p-3.5">
              <p className="text-[13px] font-bold text-ink">{reportingMessage.senderName}</p>
              <p className="mt-1 line-clamp-3 break-words text-[14px] text-ink-2">
                {getMessageSnippet(reportingMessage)}
              </p>
            </div>

            <form id="report-message-form" onSubmit={handleSubmitReport} className="space-y-4">
              <fieldset>
                <legend className="mb-2 text-[14px] font-bold text-ink">Reason</legend>
                <div className="flex flex-wrap gap-2">
                  {REPORT_REASONS.map((reason) => {
                    const selected = reportReason === reason;
                    return (
                      <button
                        key={reason}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          haptic('selection');
                          setReportReason(reason);
                        }}
                        className={`inline-flex min-h-[44px] items-center rounded-full px-4 text-[14px] font-semibold ${
                          selected
                            ? 'chip-selected'
                            : 'border border-line bg-surface text-ink-2'
                        }`}
                      >
                        {reason}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <label htmlFor="reportDetails" className="mb-1.5 block text-[14px] font-bold text-ink">
                  Additional details <span className="font-normal text-ink-3">(optional)</span>
                </label>
                <textarea
                  id="reportDetails"
                  rows={3}
                  maxLength={500}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Provide context for the moderation team…"
                  className="w-full rounded-[20px] border border-line bg-surface p-3.5 text-[15px] text-ink placeholder:text-ink-3 focus:border-focus focus:outline-none"
                />
              </div>
            </form>
          </div>
        </GlassSheet>
      )}

      {/* New chat sheet */}
      {newChatOpen && (
        <GlassSheet
          open={newChatOpen}
          onClose={() => {
            setNewChatOpen(false);
            setNewChatQuery('');
          }}
          title="New chat"
          subtitle="Message a classmate, start a group or post a notice"
        >
          <label className="mb-3 flex min-h-[46px] items-center gap-2.5 rounded-full bg-fill px-4">
            <Search className="h-4 w-4 shrink-0 text-ink-2" aria-hidden="true" />
            <input
              type="search"
              value={newChatQuery}
              onChange={(e) => setNewChatQuery(e.target.value)}
              placeholder="Search name or department"
              aria-label="Search people to message"
              className="h-11 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-2"
            />
          </label>
          <div className={`space-y-2 ${newChatQuery.trim() ? 'hidden' : ''}`}>
            <button
              type="button"
              onClick={() => {
                haptic('light');
                setNewChatOpen(false);
                setCreateGroupOpen(true);
              }}
              className="flex min-h-[68px] w-full items-center gap-3.5 rounded-[24px] border border-line bg-surface p-3.5 text-left transition-colors hover:bg-sunken/50"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand text-on-brand">
                <Users className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-bold text-ink">New group</span>
                <span className="block text-[13px] leading-snug text-ink-2">
                  Create a community for a faculty, department or set
                </span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-ink-3" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => {
                haptic('light');
                setNewChatOpen(false);
                onBrowsePeople();
              }}
              className="flex min-h-[68px] w-full items-center gap-3.5 rounded-[24px] border border-line bg-surface p-3.5 text-left transition-colors hover:bg-sunken/50"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-ink">
                <Search className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-bold text-ink">Find people</span>
                <span className="block text-[13px] leading-snug text-ink-2">
                  Search classmates and staff, then message them
                </span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-ink-3" aria-hidden="true" />
            </button>

            {canPostNotice && onOpenAnnouncements && (
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  setNewChatOpen(false);
                  onOpenAnnouncements('all');
                }}
                className="flex min-h-[68px] w-full items-center gap-3.5 rounded-[24px] border border-line bg-surface p-3.5 text-left transition-colors hover:bg-sunken/50"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gold-soft text-gold-ink">
                  <Megaphone className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-bold text-ink">Post a notice</span>
                  <span className="block text-[13px] leading-snug text-ink-2">
                    For class reps, helpers and staff
                  </span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-ink-3" aria-hidden="true" />
              </button>
            )}
          </div>

          <h3 className="mb-1.5 mt-5 px-1 text-[13px] font-semibold uppercase tracking-[0.05em] text-ink-2">
            {newChatQuery.trim() ? 'People' : 'Suggested'}
          </h3>
          {newChatPeople.length === 0 ? (
            <p className="px-1 py-6 text-center text-[14px] text-ink-2">
              No one matches “{newChatQuery.trim()}”. Try Find people for the full directory.
            </p>
          ) : (
            <div className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line">
              {newChatPeople.map((person, idx) => (
                <button
                  key={person.uid}
                  type="button"
                  disabled={newChatBusyUid !== null}
                  onClick={async () => {
                    haptic('light');
                    setNewChatBusyUid(person.uid);
                    try {
                      const dmChatId = await openOrCreateDmChat(currentUser, person);
                      setNewChatOpen(false);
                      setNewChatQuery('');
                      onSelectChat(dmChatId);
                    } catch (err) {
                      setSendError(err instanceof Error ? err.message : 'Could not open direct chat.');
                    } finally {
                      setNewChatBusyUid(null);
                    }
                  }}
                  className={`flex min-h-[60px] w-full items-center gap-3 px-3.5 py-2 text-left hover:bg-fill/50 disabled:opacity-60 ${
                    idx > 0 ? 'border-t border-line/60' : ''
                  }`}
                >
                  <UserAvatar
                    name={person.fullName}
                    photoURL={person.photoURL}
                    avatarId={person.avatarId}
                    size="md"
                    roundedClass="rounded-full"
                    fallbackClassName="bg-brand-soft text-brand-ink"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-[16px] font-semibold text-ink">{person.fullName}</span>
                      <RoleBadge role={person.role} showStudent={false} />
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] text-ink-2">
                      {person.department} · {formatCompactLevelLabel(person.level, person.is_alumni)}
                    </span>
                  </span>
                  {newChatBusyUid === person.uid ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand" aria-hidden="true" />
                  ) : (
                    <MessageSquare className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                  )}
                </button>
              ))}
            </div>
          )}
        </GlassSheet>
      )}

      {LAUNCH_SCOPE.voiceCalls && (
        <CallsSheet
          open={callsSheetOpen}
          currentUser={currentUser}
          onClose={() => setCallsSheetOpen(false)}
          canCall={Boolean(onStartVoiceCall)}
          onCall={
            onStartVoiceCall
              ? async (target) => {
                  setCallsSheetOpen(false);
                  await onStartVoiceCall(target);
                }
              : undefined
          }
          onOpenDm={async (target) => {
            const dmChatId = await openOrCreateDmChat(currentUser, target);
            setCallsSheetOpen(false);
            onSelectChat(dmChatId);
          }}
        />
      )}

      {createGroupOpen && (
        <CreateGroupModal
          currentUser={currentUser}
          departments={departments}
          approvedUsers={approvedUsers}
          onClose={() => setCreateGroupOpen(false)}
          onCreated={(chatId) => {
            setCreateGroupOpen(false);
            onSelectChat(chatId);
          }}
        />
      )}

      {/* Create Group Poll Modal */}
      {pollModalOpen && activeChat && activeChat.type !== 'dm' && (
        <div className="scrim-soft flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="w-full sm:max-w-md max-h-[90dvh] overflow-y-auto bg-surface sheet-rise rounded-t-[40px] sm:rounded-[32px] border border-line p-6 space-y-4 shadow-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby={groupPollTitleId}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-brand" />
                <h3 id={groupPollTitleId} className="text-base font-bold text-ink">
                  Create Group Poll
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPollModalOpen(false)}
                aria-label="Close poll dialog"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-sunken"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {pollFormError && (
              <div className="rounded-xl bg-danger-bg dark:bg-danger-bg/50 border border-danger-line dark:border-danger/70 p-3 text-xs text-danger">
                {pollFormError}
              </div>
            )}

            <form onSubmit={handleCreatePollSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="pollQuestionInput"
                  className="block text-xs font-semibold text-ink-soft mb-1"
                >
                  Question
                </label>
                <input
                  id="pollQuestionInput"
                  type="text"
                  required
                  maxLength={200}
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder="e.g., Preferred time for CHM 201 revision?"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-line glass-field text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-ink-soft">
                    Options (2–6)
                  </label>
                  {pollOptions.length < 6 && (
                    <button
                      type="button"
                      onClick={() => setPollOptions((prev) => [...prev, ''])}
                      className="-my-2 inline-flex min-h-[44px] items-center gap-1 rounded-full px-2 text-xs font-semibold text-brand hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add option</span>
                    </button>
                  )}
                </div>

                {pollOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={100}
                      required={idx < 2}
                      value={opt}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPollOptions((prev) =>
                          prev.map((item, i) => (i === idx ? val : item))
                        );
                      }}
                      placeholder={`Option ${idx + 1}`}
                      className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-line glass-field text-sm text-ink focus:outline-none focus:border-brand"
                    />
                    {pollOptions.length > 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          setPollOptions((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label={`Remove option ${idx + 1}`}
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-coral-ink hover:bg-coral-soft"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPollModalOpen(false)}
                  className="flex-1 min-h-[44px] rounded-xl border border-line text-sm font-semibold text-ink-soft hover:bg-sunken cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingPoll}
                  className="flex-1 min-h-[44px] rounded-xl bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-sm font-semibold cursor-pointer"
                >
                  {sendingPoll ? 'Posting...' : 'Post Poll'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Gallery Image Preview & Caption Modal */}
      {imageDraft && activeChat && (
        <div className="scrim flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="w-full sm:max-w-md max-h-[92dvh] overflow-y-auto bg-surface sheet-rise rounded-t-[40px] sm:rounded-[32px] border border-line p-5 space-y-4 shadow-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby={photoDraftTitleId}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <ImageIcon className="w-5 h-5 text-info shrink-0" />
                <h3 id={photoDraftTitleId} className="text-base font-bold text-ink truncate">
                  Send Photo
                </h3>
              </div>
              <button
                type="button"
                onClick={clearImageDraft}
                aria-label="Cancel photo"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-sunken"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden bg-black flex items-center justify-center max-h-72">
              <img
                src={imageDraft.previewUrl}
                alt={imageDraft.fileName}
                className="max-h-72 w-auto object-contain"
              />
            </div>

            <p className="text-xs text-ink-muted truncate font-mono">
              {imageDraft.fileName} · {formatFileSize(imageDraft.fileSizeBytes)}
            </p>

            <form onSubmit={handleSendImageDraft} className="space-y-3">
              {viewOncePhoto ? (
                <div className="px-3.5 py-2.5 rounded-xl bg-brand-subtle dark:bg-brand-subtle/50 border border-success-line dark:border-success-line/70 text-xs text-brand flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full border-2 border-dashed border-brand flex items-center justify-center text-[12px] font-bold shrink-0">
                    1
                  </span>
                  <span>View Once enabled — photo deletes permanently after opening once.</span>
                </div>
              ) : (
                <input
                  type="text"
                  maxLength={500}
                  value={mediaCaption}
                  onChange={(e) => setMediaCaption(e.target.value)}
                  placeholder="Add a caption (optional)..."
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-line glass-field text-sm text-ink focus:outline-none focus:border-brand"
                />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={clearImageDraft}
                  className="min-h-[44px] px-4 rounded-xl border border-line text-sm font-semibold text-ink-soft hover:bg-sunken cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => setViewOncePhoto((v) => !v)}
                  aria-pressed={viewOncePhoto}
                  aria-label="Toggle View Once photo"
                  title={viewOncePhoto ? 'View Once enabled' : 'Send as View Once'}
                  className={`min-h-[44px] px-3 rounded-xl border-2 border-dashed inline-flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                    viewOncePhoto
                      ? 'bg-brand border-brand text-on-brand'
                      : 'bg-sunken border-line text-ink-soft hover:border-brand'
                  }`}
                >
                  <span>1</span>
                  <span className="hidden sm:inline">Once</span>
                </button>
                <button
                  type="submit"
                  disabled={sendingMedia}
                  className="flex-1 min-h-[44px] rounded-xl bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{sendingMedia ? 'Sending...' : viewOncePhoto ? 'Send Once' : 'Send Photo'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Preview & Caption Modal */}
      {docDraft && activeChat && (
        <div className="scrim flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="w-full sm:max-w-md bg-surface sheet-rise rounded-t-[40px] sm:rounded-[32px] border border-line p-5 space-y-4 shadow-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby={docDraftTitleId}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-5 h-5 text-info shrink-0" />
                <h3 id={docDraftTitleId} className="text-base font-bold text-ink truncate">
                  Send Document
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDocDraft(null)}
                aria-label="Cancel document"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-sunken"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl border border-line bg-sunken p-3.5 flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-sky-soft text-sky-ink flex flex-col items-center justify-center font-mono text-[12px] font-bold shrink-0">
                <FileText className="w-4 h-4 mb-0.5" />
                <span>{getFileTypeBadge(docDraft.fileName, docDraft.mimeType)}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink break-words">
                  {docDraft.fileName}
                </p>
                <p className="text-xs font-mono text-ink-muted mt-0.5">
                  {getFileTypeBadge(docDraft.fileName, docDraft.mimeType)} ·{' '}
                  {formatFileSize(docDraft.fileSizeBytes)}
                </p>
              </div>
            </div>

            <form onSubmit={handleSendDocDraft} className="space-y-3">
              <input
                type="text"
                maxLength={500}
                value={mediaCaption}
                onChange={(e) => setMediaCaption(e.target.value)}
                placeholder="Add a note about this file (optional)..."
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-line glass-field text-sm text-ink focus:outline-none focus:border-brand"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDocDraft(null)}
                  className="flex-1 min-h-[44px] rounded-xl border border-line text-sm font-semibold text-ink-soft hover:bg-sunken cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingMedia}
                  className="flex-1 min-h-[44px] rounded-xl bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{sendingMedia ? 'Sending...' : 'Send File'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Share Event / Reminder Modal */}
      {eventModalOpen && activeChat && (
        <div className="scrim flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="w-full sm:max-w-md max-h-[90dvh] overflow-y-auto bg-surface sheet-rise rounded-t-[40px] sm:rounded-[32px] border border-line p-5 space-y-4 shadow-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby={shareEventTitleId}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-warn" />
                <h3 id={shareEventTitleId} className="text-base font-bold text-ink">
                  Share Campus Event
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                aria-label="Close event dialog"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-sunken"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {upcomingCalendarEvents.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-ink-body dark:text-ink-soft">
                  Quick-share upcoming campus timetable
                </p>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {upcomingCalendarEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      disabled={sendingEvent}
                      onClick={() => handleSendCalendarPresetEvent(ev)}
                      className="w-full text-left rounded-xl border border-line bg-sunken hover:border-warn hover:border-warn px-3 py-2 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <p className="text-xs font-bold text-ink truncate">
                        {ev.title}
                      </p>
                      <p className="text-[12px] text-ink-muted truncate mt-0.5">
                        {ev.date} · {ev.startTime} · {ev.venue}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {eventFormError && (
              <div className="rounded-xl bg-danger-bg dark:bg-danger-bg/50 border border-danger-line dark:border-danger/70 p-3 text-xs text-danger">
                {eventFormError}
              </div>
            )}

            <form onSubmit={handleSendCustomEvent} className="space-y-3">
              <p className="text-xs font-semibold text-ink-body dark:text-ink-soft">
                Or compose an event reminder
              </p>
              <input
                type="text"
                required
                maxLength={140}
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
                placeholder="Event title (e.g., CHM 201 Tutorial)"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-line glass-field text-sm text-ink focus:outline-none focus:border-brand"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-line glass-field text-sm text-ink focus:outline-none focus:border-brand"
                />
                <input
                  type="text"
                  required
                  maxLength={30}
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                  placeholder="Time (e.g., 10:00 AM)"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-line glass-field text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>
              <input
                type="text"
                required
                maxLength={100}
                value={eventVenue}
                onChange={(e) => setEventVenue(e.target.value)}
                placeholder="Venue (e.g., SLT Hall B, Tudun Wada)"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-line glass-field text-sm text-ink focus:outline-none focus:border-brand"
              />
              <textarea
                rows={2}
                maxLength={300}
                value={eventNotes}
                onChange={(e) => setEventNotes(e.target.value)}
                placeholder="Optional reminder notes..."
                className="w-full p-3 rounded-xl border border-line glass-field text-sm text-ink focus:outline-none focus:border-brand"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEventModalOpen(false)}
                  className="flex-1 min-h-[44px] rounded-xl border border-line text-sm font-semibold text-ink-soft hover:bg-sunken cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingEvent}
                  className="flex-1 min-h-[44px] rounded-xl bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-sm font-semibold cursor-pointer"
                >
                  {sendingEvent ? 'Sharing...' : 'Share Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Share Verified GSU Contact Modal */}
      {contactModalOpen && activeChat && (
        <div className="scrim flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="w-full sm:max-w-md max-h-[85dvh] flex flex-col bg-surface sheet-rise rounded-t-[40px] sm:rounded-[32px] border border-line p-5 space-y-3 shadow-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby={shareContactTitleId}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Contact className="w-5 h-5 text-info" />
                <h3 id={shareContactTitleId} className="text-base font-bold text-ink">
                  Share GSU Contact
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setContactModalOpen(false)}
                aria-label="Close contact picker"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-sunken"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={contactSearch}
                onChange={(e) => setContactSearch(e.target.value)}
                placeholder="Search verified student or staff..."
                className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-line bg-sunken text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              {filteredContactCandidates.length === 0 ? (
                <p className="py-8 text-center text-xs text-ink-muted">
                  No matching verified contacts found.
                </p>
              ) : (
                filteredContactCandidates.map((person) => (
                  <button
                    key={person.uid}
                    type="button"
                    disabled={sendingContact}
                    onClick={() => handleShareContact(person)}
                    className="w-full text-left rounded-2xl border border-line/80 dark:border-line hover:border-info hover:border-info bg-sunken px-3 py-2.5 flex items-center gap-3 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <UserAvatar
                      name={person.fullName}
                      photoURL={person.photoURL}
                      avatarId={person.avatarId}
                      size="md"
                      roundedClass="rounded-full"
                      fallbackClassName="bg-sky-soft text-sky-ink dark:text-info-line"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-semibold text-ink truncate">
                          {person.fullName}
                        </span>
                        <RoleBadge role={person.role} />
                      </div>
                      <p className="text-xs text-ink-muted truncate">
                        {person.department} ·{' '}
                        {formatCompactLevelLabel(person.level, person.is_alumni)}
                        {canViewMemberIdNumber(currentUser, person.uid) && person.idNumber && (
                          <>
                            {' · '}
                            <span className="font-mono">{person.idNumber}</span>
                          </>
                        )}
                      </p>
                    </div>
                    <Send className="w-4 h-4 text-brand shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* §08 Message action sheet: 44px reactions + full action rows */}
      <GlassSheet
        open={Boolean(actionSheetMsg && activeChat)}
        onClose={() => setActionSheetMsgId(null)}
        title={actionSheetMsg?.senderId === currentUser.uid ? 'Your message' : actionSheetMsg?.senderName || 'Message'}
        subtitle={actionSheetMsg ? getMessageSnippet(actionSheetMsg) : undefined}
      >
        {actionSheetMsg && activeChat && (() => {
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
          const pinnedInGroup = activeChat.type !== 'dm' && activeChat.pinnedMessageId === msg.id;
          const starred = starredIdSet.has(msg.id);
          const myReaction = normaliseReactions(msg.reactions, currentUser.uid)[currentUser.uid] || null;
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
              onClick: () => startReplyToMessage(msg),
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
                void handleCopyMessageText(msg);
                setActionSheetMsgId(null);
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
              onClick: () => void handleToggleStarMessage(msg),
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
              onClick: () => void handleTogglePinMessageInGroup(msg),
            });
          }
          if (canEdit) {
            rows.push({
              key: 'edit',
              label: 'Edit message',
              icon: <Pencil className="h-[18px] w-[18px]" aria-hidden="true" />,
              onClick: () => startEditMessage(msg),
            });
          }
          if (!mine && !msg.deletedAt) {
            rows.push({
              key: 'report',
              label: 'Report message',
              icon: <Flag className="h-[18px] w-[18px]" aria-hidden="true" />,
              onClick: () => {
                setActionSheetMsgId(null);
                setReportingMessage(msg);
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
                setActionSheetMsgId(null);
                setConfirmDeleteMsg(msg);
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
                          handleToggleReaction(msg.id, emoji);
                        }}
                        title={selected ? `Remove ${label}` : label}
                        aria-label={selected ? `Remove ${label} reaction` : `React with ${label}`}
                        aria-pressed={selected}
                        className={`grid h-11 min-w-11 flex-1 place-items-center rounded-full text-[22px] transition-colors ${
                          selected ? 'bg-brand-soft ring-1 ring-brand/40' : 'hover:bg-sunken'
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

      {/* Delete Message for Everyone Confirmation */}
      {confirmDeleteMsg && activeChat && (
        <GlassSheet
          open={Boolean(confirmDeleteMsg)}
          onClose={() => setConfirmDeleteMsg(null)}
          title="Delete for everyone?"
          subtitle={`Removes this message for everyone in ${getChatDisplayTitle(activeChat)}`}
          footer={
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteMsg(null)}
                className="min-h-[48px] flex-1 rounded-full border border-line bg-surface text-[15px] font-semibold text-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingMsgBusy}
                onClick={handleConfirmDeleteMessage}
                className="min-h-[48px] flex-1 rounded-full bg-coral-fill text-[15px] font-bold text-white disabled:opacity-60"
              >
                {deletingMsgBusy ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          }
        >
          <div className="space-y-3">
            <p className="text-[14px] leading-relaxed text-ink-2">
              The content is permanently replaced with &ldquo;{DELETED_MESSAGE_PLACEHOLDER}&rdquo;.
            </p>
            <div className="rounded-[20px] border border-line bg-sunken p-3.5">
              <p className="text-[13px] font-bold text-ink">
                {confirmDeleteMsg.senderId === currentUser.uid
                  ? 'You'
                  : confirmDeleteMsg.senderName}
              </p>
              <p className="mt-1 line-clamp-3 break-words text-[14px] text-ink-2">
                {getMessageSnippet(confirmDeleteMsg)}
              </p>
            </div>
          </div>
        </GlassSheet>
      )}

      {/* Starred Messages Modal */}
      {starredModalOpen && (
        <StarredMessagesModal
          starredMessages={starredMessages}
          onClose={() => setStarredModalOpen(false)}
          onUnstar={(messageId) => unstarMessageForUser(currentUser.uid, messageId)}
          onJumpToMessage={(chatId, messageId) => {
            setStarredModalOpen(false);
            if (chatId === activeChatId && !loadingMessages) {
              scrollToMessage(messageId);
            } else {
              setInternalJumpTarget({ chatId, messageId, nonce: Date.now() });
              onSelectChat(chatId);
            }
          }}
        />
      )}

      {/* Group info (WhatsApp-grade): hero, quick actions, Members / Media / Settings */}
      {groupInfoOpen && activeChat && activeChat.type !== 'dm' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Group info and shared media hub"
          onClick={() => setGroupInfoOpen(false)}
          className="scrim flex justify-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-bg xl:border-l xl:border-line/60"
          >
            <div className="glass-bar sticky top-0 z-10 flex min-h-[56px] shrink-0 items-center gap-2 px-2.5 pt-[env(safe-area-inset-top,0px)]">
              <button
                type="button"
                onClick={() => setGroupInfoOpen(false)}
                aria-label="Close group info"
                className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full"
              >
                <span className="glass grid h-[42px] w-[42px] place-items-center rounded-full text-brand">
                  <ChevronLeft className="h-[22px] w-[22px]" aria-hidden="true" />
                </span>
              </button>
              <span className="min-w-0 flex-1 truncate text-[17px] font-semibold text-ink">Group info</span>
            </div>

            <section className="px-5 pb-5 pt-3 text-center">
              <span className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-[linear-gradient(150deg,#12694A,var(--brand-deep))] text-white shadow-[0_12px_28px_rgba(11,61,46,0.3)]">
                <Users className="h-10 w-10" aria-hidden="true" />
              </span>
              <h3 className="mt-3 break-words text-[22px] font-bold leading-tight text-ink">
                {getChatDisplayTitle(activeChat)}
              </h3>
              <p className="mt-1 text-[14px] text-ink-2">
                Group · {groupInfoMembers.length} {groupInfoMembers.length === 1 ? 'member' : 'members'}
                {activeGroupOnlineCount > 0 ? ` · ${activeGroupOnlineCount} online` : ''}
              </p>
              {getChatSubtitle(activeChat) !== 'Group' && (
                <p className="mt-1 text-[14px] leading-snug text-ink-2">{getChatSubtitle(activeChat)}</p>
              )}

              <div className="mt-4 grid grid-cols-3 gap-2.5">
                {[
                  {
                    key: 'search',
                    label: 'Search',
                    icon: <Search className="h-5 w-5" aria-hidden="true" />,
                    onClick: () => {
                      setGroupInfoOpen(false);
                      setInChatSearchOpen(true);
                      setInChatSearchQuery('');
                    },
                  },
                  {
                    key: 'mute',
                    label: mutedChatIds.has(activeChat.id) ? 'Unmute' : 'Mute',
                    icon: mutedChatIds.has(activeChat.id) ? (
                      <Bell className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <BellOff className="h-5 w-5" aria-hidden="true" />
                    ),
                    onClick: () => void handleToggleMuteChat(activeChat.id),
                  },
                  {
                    key: 'pin',
                    label: pinnedChatSet.has(activeChat.id) ? 'Unpin' : 'Pin',
                    icon: (
                      <Pin
                        className={`h-5 w-5 ${pinnedChatSet.has(activeChat.id) ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                    ),
                    onClick: () => void handleTogglePinChat(activeChat.id),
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

            {/* Tabs with a sliding underline (WhatsApp Members / Media / Settings) */}
            <div className="sticky top-[calc(56px+env(safe-area-inset-top,0px))] z-[5] grid grid-cols-3 border-b border-line bg-bg" role="tablist" aria-label="Group info sections">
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
                    setGroupInfoTab(tab.id);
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
                      {groupInfoMembers.length} {groupInfoMembers.length === 1 ? 'member' : 'members'}
                    </span>
                  </div>
                  {groupInfoMembers.length > 6 && (
                    <label className="flex min-h-[44px] items-center gap-2.5 rounded-full bg-fill px-4">
                      <Search className="h-4 w-4 shrink-0 text-ink-2" aria-hidden="true" />
                      <input
                        type="search"
                        value={groupMemberQuery}
                        onChange={(e) => setGroupMemberQuery(e.target.value)}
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
                          a.uid === currentUser.uid ? -1 : b.uid === currentUser.uid ? 1 : Number(b.online) - Number(a.online) || a.fullName.localeCompare(b.fullName),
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
                              className={`flex min-h-[64px] items-center gap-3 px-3.5 py-2 ${idx > 0 ? 'border-t border-line/60' : ''}`}
                            >
                              <button
                                type="button"
                                disabled={!canInspect}
                                onClick={() => canInspect && openUserProfile(member.uid)}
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
                                    fallbackClassName="bg-brand-soft text-brand-ink"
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
                                      `${member.department} · ${formatCompactLevelLabel(member.level, member.isAlumni || member.userObj?.is_alumni)}`
                                    )}
                                    {canViewMemberIdNumber(currentUser, member.uid) && member.idNumber && (
                                      <span className="font-mono"> · {member.idNumber}</span>
                                    )}
                                  </span>
                                </span>
                              </button>
                              {!isMe && (
                                <button
                                  type="button"
                                  disabled={groupInfoDmBusyUid === member.uid}
                                  onClick={() => handleMessageGroupMember(member.uid, member)}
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
                      Photos &amp; voice notes ({groupHubData.mediaImages.length + groupHubData.voiceNotes.length})
                    </h4>
                    {groupHubData.mediaImages.length === 0 && groupHubData.voiceNotes.length === 0 ? (
                  <div className="text-center py-10 space-y-2">
                    <ImageIcon className="w-7 h-7 text-ink-3 mx-auto" />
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
                              setLightboxImage({
                                src: imgMsg.mediaData!,
                                fileName: imgMsg.fileName || 'gsu-photo.jpg',
                                caption:
                                  imgMsg.text && imgMsg.text !== `Photo: ${imgMsg.fileName}`
                                    ? imgMsg.text
                                    : undefined,
                              })
                            }
                            className="aspect-square rounded-xl overflow-hidden bg-sunken border border-line/80 dark:border-line cursor-pointer hover:opacity-90 transition-opacity"
                          >
                            <SignedChatImage
                              src={imgMsg.mediaData!}
                              alt={imgMsg.fileName || 'Shared photo'}
                              className="w-full h-full object-cover"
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
                            className="p-2.5 rounded-2xl bg-sunken border border-line/70 dark:border-line/80 space-y-1"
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
                  <div className="text-center py-10 space-y-2">
                    <FileText className="w-7 h-7 text-ink-3 mx-auto" />
                    <p className="text-xs text-ink-muted">
                      No PDFs, past questions, or handouts shared here yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {groupHubData.docs.map((docMsg) => {
                      const badge = getFileTypeBadge(docMsg.fileName || 'FILE', docMsg.mimeType);
                      const canPreviewDoc = Boolean(
                        docMsg.mediaData &&
                          getFilePreviewKind(docMsg.mimeType, docMsg.fileName, docMsg.mediaData)
                      );
                      return (
                        <div
                          key={docMsg.id}
                          className="p-3 rounded-2xl border border-line/80 dark:border-line bg-sunken flex items-center gap-2.5"
                        >
                          <div className="w-10 h-10 rounded-xl bg-sky-soft text-sky-ink flex flex-col items-center justify-center font-mono text-[12px] font-bold shrink-0">
                            <FileText className="w-3.5 h-3.5 mb-0.5" />
                            <span>{badge}</span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-ink truncate">
                              {docMsg.fileName || 'Document'}
                            </p>
                            <p className="text-[12px] text-ink-muted truncate mt-0.5">
                              {formatFileSize(docMsg.fileSizeBytes || 0)} ·{' '}
                              {docMsg.senderId === currentUser.uid ? 'You' : docMsg.senderName} ·{' '}
                              {formatShortTime(docMsg.createdAt)}
                            </p>
                          </div>
                          {canPreviewDoc && docMsg.mediaData && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const signedUrl = await getSignedChatFileUrl(docMsg.mediaData!);
                                  setPreviewFile({
                                    fileName: docMsg.fileName || 'Document',
                                    mimeType: docMsg.mimeType,
                                    dataUrl: signedUrl,
                                    subtitle: `${badge} · ${formatFileSize(docMsg.fileSizeBytes || 0)}`,
                                  });
                                } catch (err) {
                                  setSendError(
                                    err instanceof Error
                                      ? err.message
                                      : 'Unable to preview document.'
                                  );
                                }
                              }}
                              aria-label={`Preview ${docMsg.fileName || 'document'}`}
                              title="Preview file"
                              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sunken text-ink-2 hover:text-ink"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (!docMsg.mediaData) return;
                              downloadChatDocument(
                                docMsg.mediaData,
                                docMsg.fileName || 'document'
                              ).catch((err) => {
                                setSendError(
                                  err instanceof Error
                                    ? err.message
                                    : 'Unable to download document.'
                                );
                              });
                            }}
                            aria-label={`Download ${docMsg.fileName || 'document'}`}
                            title="Download file"
                            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sunken text-ink-2 hover:text-ink"
                          >
                            <Download className="w-4 h-4" />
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
                  <div className="text-center py-10 space-y-2">
                    <Link2 className="w-7 h-7 text-ink-3 mx-auto" />
                    <p className="text-xs text-ink-muted">
                      No web links shared in this conversation yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {groupHubData.links.map((item, idx) => (
                      <div
                        key={`${item.msgId}-${idx}`}
                        className="p-3 rounded-2xl border border-line/80 dark:border-line bg-sunken space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[12px] text-ink-muted">
                          <span className="font-semibold text-ink-soft truncate">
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
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{item.url}</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setGroupInfoOpen(false);
                              scrollToMessage(item.msgId);
                            }}
                            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full px-2 text-[12px] font-semibold text-ink-body dark:text-ink-soft hover:text-brand cursor-pointer"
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
                        icon: mutedChatIds.has(activeChat.id) ? BellOff : Bell,
                        title: 'Notifications',
                        sub: mutedChatIds.has(activeChat.id) ? 'Muted on this account' : 'All messages',
                        onClick: () => void handleToggleMuteChat(activeChat.id),
                      },
                      {
                        key: 'pin',
                        icon: Pin,
                        title: pinnedChatSet.has(activeChat.id) ? 'Unpin from top of Chats' : 'Pin to top of Chats',
                        sub: 'Keep this room above your other chats',
                        onClick: () => void handleTogglePinChat(activeChat.id),
                      },
                      {
                        key: 'starred',
                        icon: Star,
                        title: 'Starred messages',
                        sub: (() => {
                          const roomStarred = starredMessages.filter((m) => m.chatId === activeChat.id).length;
                          return roomStarred === 0
                            ? 'None saved in this room'
                            : `${roomStarred.toLocaleString('en-GB')} saved in this room`;
                        })(),
                        onClick: () => {
                          setGroupInfoOpen(false);
                          setStarredModalOpen(true);
                        },
                      },
                      {
                        key: 'archive',
                        icon: Archive,
                        title: 'Archive conversation',
                        sub: 'Hide it from Chats until a new message arrives',
                        onClick: () => {
                          setGroupInfoOpen(false);
                          handleArchiveChat(activeChat.id, true);
                          onSelectChat(null);
                        },
                      },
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
                          className={`flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-fill/50 ${idx > 0 ? 'border-t border-line/60' : ''}`}
                        >
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-fill text-ink-2">
                            <RowIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[16px] font-medium text-ink">{row.title}</span>
                            <span className="mt-0.5 block text-[13px] leading-snug text-ink-2">{row.sub}</span>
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
                        Only members of this room can read its messages. Long-press a message to report it to campus moderators.
                      </span>
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Secure View-Once Photo / Voice Note Modal */}
      {activeViewOnceModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="View-once media"
          className="fixed inset-0 z-50 bg-black/95 text-white flex flex-col items-center justify-between p-4 sm:p-6"
        >
          <div className="w-full max-w-xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-full border-2 border-dashed border-brand text-success flex items-center justify-center text-xs font-bold shrink-0">
                1
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">
                  {activeViewOnceModal.senderName}
                </p>
                <p className="text-[12px] text-ink-muted truncate">
                  {activeViewOnceModal.kind === 'voice'
                    ? 'View-once voice message'
                    : 'View-once photo'}{' '}
                  · Hidden after opening. This is not a guarantee that the media is erased from the server, and it cannot prevent screenshots or recording.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveViewOnceModal(null)}
              aria-label="Close view-once media"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 w-full max-w-xl flex items-center justify-center py-6">
            {activeViewOnceModal.kind === 'image' && activeViewOnceModal.mediaData ? (
              <SignedChatImage
                src={activeViewOnceModal.mediaData}
                alt="View-once photo"
                className="max-h-[72dvh] w-auto rounded-2xl object-contain shadow-overlay select-none"
              />
            ) : activeViewOnceModal.kind === 'voice' && activeViewOnceModal.audioData ? (
              <div className="w-full max-w-md rounded-[28px] bg-[#141a17] border border-white/10 p-6 space-y-4">
                <div className="flex items-center gap-2 text-success text-xs font-semibold">
                  <Volume2 className="w-4 h-4" />
                  <span>Listen once before closing</span>
                </div>
                <VoiceNotePlayer
                  src={activeViewOnceModal.audioData}
                  durationSec={activeViewOnceModal.durationSec}
                  inverted={true}
                />
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => setActiveViewOnceModal(null)}
            className="min-h-[44px] px-6 rounded-full bg-white/15 hover:bg-white/25 text-white text-sm font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      )}

      {/* Fullscreen Image Lightbox */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl flex flex-col items-center gap-3"
          >
            <div className="w-full flex items-center justify-between text-white">
              <span className="text-xs font-mono truncate">{lightboxImage.fileName}</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const url = await getSignedChatFileUrl(lightboxImage.src);
                      await downloadDataUrl(url, lightboxImage.fileName);
                    } catch (err) {
                      setSendError(
                        err instanceof Error ? err.message : 'Unable to download image.'
                      );
                    }
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white/15 px-4 text-[13px] font-semibold text-white hover:bg-white/25"
                >
                  <Download className="w-4 h-4" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  aria-label="Close image preview"
                  className="grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <SignedChatImage
              src={lightboxImage.src}
              alt={lightboxImage.fileName}
              className="max-h-[78dvh] w-auto rounded-2xl object-contain shadow-overlay"
            />
            {lightboxImage.caption && (
              <p className="text-[14px] text-white/80 text-center max-w-lg">
                {lightboxImage.caption}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Contact / User Profile Modal */}
      {profileModalUser && (
        <UserProfileModal
          currentUser={currentUser}
          targetUser={profileModalUser}
          dmChat={profileModalDmChat}
          nowMs={nowMs}
          isOnline={onlineUserIds ? onlineUserIds.has(profileModalUser.uid) : undefined}
          onClose={() => {
            setProfileModalUid(null);
            setProfileModalSnapshot(null);
          }}
          onMessage={async (target) => {
            const dmChatId = await openOrCreateDmChat(currentUser, target);
            setGroupInfoOpen(false);
            onSelectChat(dmChatId);
          }}
          onVoiceCall={onStartVoiceCall ? async (target) => {
            setGroupInfoOpen(false);
            await onStartVoiceCall(target);
          } : undefined}
        />
      )}

      {/* Live Class Radar & Exam Countdown Broadcaster Modal */}
      {radarModalOpen && activeChat && activeChat.type !== 'dm' && canBroadcastRadar && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Broadcast live class radar and exam countdown"
          onClick={() => !radarSaving && setRadarModalOpen(false)}
          className="scrim flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto bg-surface sheet-rise rounded-t-[40px] sm:rounded-[32px] border border-line p-5 sm:p-6 space-y-4 shadow-overlay"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-brand-subtle dark:bg-brand-subtle/70 text-brand flex items-center justify-center shrink-0">
                  <Radio className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-ink">
                    Live Class Radar &amp; Exam Countdown
                  </h3>
                  <p className="text-xs text-ink-muted truncate">
                    Broadcast instant status to {getChatDisplayTitle(activeChat)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={radarSaving}
                onClick={() => setRadarModalOpen(false)}
                aria-label="Close live radar modal"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-sunken"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {radarFormError && (
              <div className="rounded-xl bg-danger-bg dark:bg-danger-bg/60 border border-danger-line dark:border-danger/70 px-3 py-2 text-xs text-danger">
                {radarFormError}
              </div>
            )}

            <form onSubmit={handleSaveRadar} className="space-y-3.5">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-ink-soft">
                  Quick Status Preset
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(RADAR_STATUS_LABELS) as RadarStatusType[]).map((key) => {
                    const selected = radarStatusDraft === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setRadarStatusDraft(key)}
                        className={`min-h-[48px] rounded-[18px] border px-3.5 text-left text-[14px] font-semibold transition-colors ${
                          selected
                            ? 'border-transparent chip-selected'
                            : 'border-line bg-surface text-ink-2 hover:text-ink'
                        }`}
                      >
                        {RADAR_STATUS_LABELS[key]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="radarCourseInput"
                    className="block text-xs font-semibold text-ink-soft mb-1"
                  >
                    Course Code (optional)
                  </label>
                  <input
                    id="radarCourseInput"
                    type="text"
                    maxLength={24}
                    value={radarCourseDraft}
                    onChange={(e) => setRadarCourseDraft(e.target.value)}
                    placeholder="e.g., CSC 301"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-line glass-field text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label
                    htmlFor="radarVenueInput"
                    className="block text-xs font-semibold text-ink-soft mb-1"
                  >
                    Venue / Hall
                  </label>
                  <input
                    id="radarVenueInput"
                    type="text"
                    maxLength={100}
                    value={radarVenueDraft}
                    onChange={(e) => setRadarVenueDraft(e.target.value)}
                    placeholder="e.g., Science Complex Twin Hall"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-line glass-field text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  'Science Complex Twin Hall',
                  'SLT Hall',
                  'ETF Lecture Theatre',
                  'New Lecture Theatre',
                  'Main Library',
                ].map((presetVenue) => (
                  <button
                    key={presetVenue}
                    type="button"
                    onClick={() => setRadarVenueDraft(presetVenue)}
                    className={`min-h-[44px] rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
                      radarVenueDraft === presetVenue
                        ? 'border-transparent chip-selected'
                        : 'border-line bg-surface text-ink-2'
                    }`}
                  >
                    {presetVenue}
                  </button>
                ))}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="radarNoteInput"
                    className="text-xs font-semibold text-ink-soft"
                  >
                    Short Update Note (optional)
                  </label>
                  <span className="text-[12px] font-mono tabular-nums text-ink-muted">
                    {radarNoteDraft.length} / 200
                  </span>
                </div>
                <input
                  id="radarNoteInput"
                  type="text"
                  maxLength={200}
                  value={radarNoteDraft}
                  onChange={(e) => setRadarNoteDraft(e.target.value)}
                  placeholder="e.g., Dr. Bello just arrived — attendance sheet moving now"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-line glass-field text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div className="rounded-2xl bg-sunken border border-line/70 dark:border-line p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-ink dark:text-ink-soft">
                    <Timer className="w-4 h-4 text-info" />
                    <span>Exam / Test Countdown Timer (optional)</span>
                  </div>
                  <div className="flex items-center gap-1 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        const d = new Date(Date.now() + 2 * 3_600_000);
                        setRadarExamAtDraft(toLocalDateTimeInputValue(d));
                      }}
                      className="min-h-[44px] rounded-full border border-line bg-surface px-3.5 text-[13px] font-semibold text-ink hover:border-focus"
                    >
                      +2 Hours
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const d = new Date();
                        d.setDate(d.getDate() + 1);
                        d.setHours(9, 0, 0, 0);
                        setRadarExamAtDraft(toLocalDateTimeInputValue(d));
                      }}
                      className="min-h-[44px] rounded-full border border-line bg-surface px-3.5 text-[13px] font-semibold text-ink hover:border-focus"
                    >
                      Tomorrow 9 AM
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const d = new Date();
                        d.setDate(d.getDate() + 7);
                        d.setHours(9, 0, 0, 0);
                        setRadarExamAtDraft(toLocalDateTimeInputValue(d));
                      }}
                      className="min-h-[44px] rounded-full border border-line bg-surface px-3.5 text-[13px] font-semibold text-ink hover:border-focus"
                    >
                      +7 Days
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    maxLength={120}
                    value={radarExamTitleDraft}
                    onChange={(e) => setRadarExamTitleDraft(e.target.value)}
                    placeholder="e.g., CHM 201 Midterm Exam"
                    aria-label="Exam or test title"
                    className="min-h-[44px] w-full rounded-[16px] border border-line bg-surface px-3.5 text-[14px] text-ink focus:border-focus focus:outline-none"
                  />
                  <input
                    type="datetime-local"
                    value={radarExamAtDraft}
                    onChange={(e) => setRadarExamAtDraft(e.target.value)}
                    aria-label="Exam date and time"
                    className="min-h-[44px] w-full rounded-[16px] border border-line bg-surface px-3.5 text-[14px] text-ink focus:border-focus focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {activeChat.radarStatus && (
                  <button
                    type="button"
                    disabled={radarSaving}
                    onClick={handleClearRadar}
                    className="min-h-[44px] rounded-full border border-coral/30 bg-coral-soft px-4 text-[14px] font-semibold text-coral-ink"
                  >
                    Clear Radar
                  </button>
                )}
                <button
                  type="button"
                  disabled={radarSaving}
                  onClick={() => setRadarModalOpen(false)}
                  className="flex-1 min-h-[44px] rounded-xl border border-line text-sm font-semibold text-ink-soft hover:bg-sunken cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={radarSaving}
                  className="flex-1 min-h-[44px] rounded-xl bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-sm font-semibold cursor-pointer"
                >
                  {radarSaving ? 'Broadcasting...' : 'Broadcast Radar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  );
};

interface CallsSheetProps {
  open: boolean;
  currentUser: AppUser;
  onClose: () => void;
  canCall: boolean;
  onCall?: (target: AppUser) => Promise<void> | void;
  onOpenDm: (target: AppUser) => Promise<void> | void;
}

const CallsSheet: React.FC<CallsSheetProps> = ({
  open,
  currentUser,
  onClose,
  canCall,
  onCall,
  onOpenDm,
}) => {
  const [filter, setFilter] = useState<'all' | 'missed'>('all');
  const [entries, setEntries] = useState<CallHistoryEntry[]>([]);
  const [peers, setPeers] = useState<Record<string, AppUser>>({});
  const [loading, setLoading] = useState(false);
  const [busyPeerId, setBusyPeerId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const rows = await fetchRecentCallHistory(currentUser.uid);
        if (!active) return;
        setEntries(rows);
        const peerIds = Array.from(
          new Set(
            rows.map((r) => (r.callerId === currentUser.uid ? r.receiverId : r.callerId))
          )
        ).filter(Boolean);
        if (peerIds.length > 0) {
          const profiles = await resolveProfilesByIds(peerIds);
          if (active) setPeers(profiles);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    const unsubscribe = onSyncSignal(['calls'], () => void load());
    return () => {
      active = false;
      unsubscribe();
    };
  }, [open, currentUser.uid]);

  const isMissedEntry = (entry: CallHistoryEntry) =>
    entry.status === 'missed' ||
    (entry.callerId !== currentUser.uid && entry.durationSec === 0 && entry.status !== 'ringing');

  const visible = entries.filter((entry) => (filter === 'all' ? true : isMissedEntry(entry)));

  return (
    <GlassSheet
      open={open}
      onClose={onClose}
      title="Calls"
      subtitle={canCall ? 'Tap a name to message, or the phone to call back' : 'Recent voice calls'}
    >
      <div className="space-y-3">
        <GlassSegmented
          value={filter}
          onChange={(next) => {
            haptic('selection');
            setFilter(next);
          }}
          label="Filter call history"
          items={[
            { key: 'all', label: 'All', count: entries.length || undefined },
            { key: 'missed', label: 'Missed', count: entries.filter(isMissedEntry).length || undefined },
          ]}
        />

        {loading && entries.length === 0 ? (
          <div className="space-y-1" aria-label="Loading calls">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex items-center gap-3 p-3" aria-hidden="true">
                <div className="h-12 w-12 animate-pulse rounded-full bg-sunken" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-2/5 animate-pulse rounded-full bg-sunken" />
                  <div className="h-3 w-1/3 animate-pulse rounded-full bg-sunken" />
                </div>
              </div>
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-card border border-line bg-surface px-5 py-8 text-center">
            <p className="text-[20px] font-medium text-ink">
              {filter === 'missed' ? 'No missed calls.' : 'No calls yet.'}
            </p>
            <p className="mt-1 text-[14px] text-ink-2">
              {filter === 'missed'
                ? 'You have answered every call.'
                : 'Voice calls with classmates and staff will appear here.'}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-card border border-line bg-surface divide-y divide-line">
            {visible.map((entry) => {
              const outgoing = entry.callerId === currentUser.uid;
              const peerId = outgoing ? entry.receiverId : entry.callerId;
              const peer = peers[peerId];
              const missed = isMissedEntry(entry);
              const statusLabel =
                entry.status === 'ringing'
                  ? outgoing
                    ? 'Ringing…'
                    : 'Incoming call'
                  : entry.durationSec > 0
                    ? `${outgoing ? 'Outgoing' : 'Incoming'} · ${formatCallLogDuration(entry.durationSec)}`
                    : outgoing
                      ? entry.status === 'declined'
                        ? 'Declined'
                        : 'Cancelled'
                      : 'Missed call';
              return (
                <div key={entry.id} className="flex min-h-[68px] items-center gap-3 px-3 py-2.5">
                  <button
                    type="button"
                    disabled={!peer || busyPeerId === peerId}
                    onClick={() => {
                      if (peer) void onOpenDm(peer);
                    }}
                    className="flex min-h-[48px] min-w-0 flex-1 items-center gap-3 text-left disabled:opacity-60"
                  >
                    <UserAvatar
                      name={peer?.fullName || 'GSU Member'}
                      photoURL={peer?.photoURL}
                      avatarId={peer?.avatarId}
                      size="lg"
                      roundedClass="rounded-full"
                      fallbackClassName="bg-sunken text-ink"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-bold text-ink">
                        {peer?.fullName || 'Loading…'}
                      </span>
                      <span
                        className={`mt-0.5 flex items-center gap-1 text-[13px] font-medium ${
                          missed ? 'text-coral-ink' : 'text-ink-2'
                        }`}
                      >
                        {outgoing ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span className="truncate">{statusLabel}</span>
                      </span>
                    </span>
                  </button>
                  <span className="shrink-0 text-[12px] tabular-nums text-ink-3">
                    {formatShortTime(entry.createdAt)}
                  </span>
                  {canCall && onCall && (
                    <button
                      type="button"
                      disabled={!peer || busyPeerId === peerId}
                      onClick={async () => {
                        if (!peer) return;
                        haptic('light');
                        setBusyPeerId(peerId);
                        try {
                          await onCall(peer);
                        } finally {
                          setBusyPeerId(null);
                        }
                      }}
                      aria-label={`Call ${peer?.fullName || 'back'}`}
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-soft text-brand disabled:opacity-50"
                    >
                      <Phone className="h-[18px] w-[18px]" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </GlassSheet>
  );
};
