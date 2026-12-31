import { useConversationListState, updateConversationListState, isConversationHidden } from '../lib/conversationListState';
import { AnchoredActions } from './ui/AnchoredActions';
import { DeleteConversationDialog } from './chats/DeleteConversationDialog';
import { ChatSafetySheet, type ChatSafetyAction } from './chats/ChatSafetySheet';
import { ListGroup } from './ui/ListGroup';
import { useChatDraft } from '../lib/chatDraft';
import { useHiddenMessages } from '../lib/hiddenMessages';
import { isOfficialChat, storedChatLevel } from '../lib/chatPresentation';
import { MessageInfoSheet } from './chats/MessageInfoSheet';
import { ChatAttachSheet } from './chats/ChatAttachSheet';
import { useRequestScope } from '../lib/scopedRequest';
import { requestErrorText } from '../lib/requestError';
import { OFFLINE_SEND_MESSAGE } from '../lib/offlineMessages';
import { shortName } from '../lib/personName';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Loader2,
  ArchiveRestore,
  Ban,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock,
  Contact,
  Copy,
  Forward,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Flag,
  Globe,
  Image as ImageIcon,
  Info,
  Link2,
  MapPin,
  Megaphone,
  MessageSquare,
  Pencil,
  Phone,
  PhoneCall,
  PhoneMissed,
  PinOff,
  Radio,
  SquarePen,
  ShieldCheck,
  SmilePlus,
  Square,
  Timer,
  Target,
  Trash2,
  Video,
  Volume2,
  ZoomIn,
} from 'lucide-react';
import {
  DsBell as Bell,
  DsBellOff as BellOff,
  DsCamera as Camera,
  DsCheck as Check,
  DsChecks as CheckCheck,
  DsChevronDown as ChevronDown,
  DsChevronLeft as ChevronLeft,
  DsChevronRight as ChevronRight,
  DsChevronUp as ChevronUp,
  DsClose as X,
  DsGraduation as GraduationCap,
  DsMessage as MessageCircle,
  DsMic as Mic,
  DsMore as MoreHorizontal,
  DsPin as Pin,
  DsPlus as Plus,
  DsReply as Reply,
  DsSearch as Search,
  DsSend as Send,
  DsStar as Star,
  DsUsers as Users,
} from './system/icons';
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
  refreshChatsNow,
  pinMessageInGroup,
  resolveProfilesByIds,
  searchPeople,
  sendContactMessage,
  sendDocumentMessage,
  sendEventMessage,
  forwardMessage,
  sendImageMessage,
  sendMessage,
  sendPollMessage,
  sendVoiceMessage,
  setTypingStatus,
  starMessageForUser,
  submitChatSafetyReport,
  leaveCustomChat,
  type ChatSafetyReason,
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
  formatBubbleTime,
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
import { featureEnabled } from '../lib/featureFlags';
import { SwipeRow } from './ui/SwipeRow';
import { VoiceNotePlayer } from './VoiceNotePlayer';
import { formatOnlineCount, pluralise } from '../utils/pluralise';
import { downloadDataUrl, getFilePreviewKind } from '../utils/fileHelpers';
import { getGraduationClassYear } from '../utils/graduationClass';
import { useAndroidBack } from '../lib/backButton';
import { useBodyScrollLock } from '../lib/scrollLock';
import { isReactionEmoji, normaliseReactions, SignedChatImage } from './chats/chatMedia';
import { NotoEmoji } from './ui/NotoEmoji';
import { CallsSheet } from './chats/CallsSheet';
import { GroupInfoDrawer } from './chats/GroupInfoDrawer';
import { LiveRadarModal } from './chats/LiveRadarModal';
import { ChatAttachmentModals } from './chats/ChatAttachmentModals';
import {
  ImageLightboxModal,
  ReportMessageSheet,
  ViewOnceMediaModal,
} from './chats/ChatMediaOverlays';
import {
  DeleteMessageSheet,
  MessageActionSheet,
} from './chats/MessageActionSheets';
import { NewChatSheet } from './chats/NewChatSheet';
import { ForwardMessageSheet } from './chats/ForwardMessageSheet';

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
  chatBackLabel?: string;
  onBrowsePeople: () => void;
  onOpenAnnouncements?: (scope: 'all' | 'global' | 'department' | 'level' | 'faculty') => void;
  /** Unread notice counts per tier, for the entry-point badges. */
  noticeCounts?: { global: number; faculty: number; department: number; level: number };
  onStartVoiceCall?: (target: AppUser, options?: { video?: boolean }) => Promise<void> | void;
  /** Create sheet entry points: New chat, New group, or Class radar. */
  composeIntent?: { kind: 'chat' | 'group' | 'radar'; nonce: number } | null;
  /** Top-right avatar opens Profile (never a bottom tab). */
  onOpenProfile?: () => void;
  onOpenPerson?: (uid: string) => void;
  /** Empty/search states hand off to Explore › People. */
  onExplore?: () => void;
  /** The shared shell owns the Chats title and primary actions. */
  hideListHeader?: boolean;
  /** Opens global Search push from the Chats search affordance (optional). */
  onOpenSearch?: () => void;
  onOpenCreateGroup?: () => void;
  contactsLoading?: boolean;
  onOpenChatSettings?: (page: 'settings/saved' | 'settings/privacy') => void;
  /** Shell-integrated Info is a pushed page, not a modal over navigation. */
  onInfoPageChange?: (open: boolean) => void;
  isActive?: boolean;
}

/**
 * Two-letter initials for a room or group, for the tile and the thread header.
 *
 * Numbers are dropped first: "200L Environmental Management" must read "EM" —
 * the leading level token is a label, not a name — while "Study Night Crew"
 * reads "SN". Words are reduced to letters so a stray punctuation mark cannot
 * become an initial.
 */
export function roomInitials(name: string): string {
  return name
    .replace(/\b\d+[A-Z]?\b/g, ' ')
    .split(/[\s,·—-]+/)
    .map((word) => word.replace(/[^A-Za-z]/g, ''))
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

/** `messagesError` for a thread opened offline that this session never loaded. */
const THREAD_NOT_SAVED = 'thread-not-saved';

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
  chatBackLabel = 'Back to chats',
  onBrowsePeople,
  onOpenAnnouncements,
  onOpenPerson,
  onStartVoiceCall,
  composeIntent = null,
  onExplore,
  hideListHeader = false,
  onOpenSearch,
  onOpenChatSettings,
  onInfoPageChange,
  onOpenCreateGroup,
  contactsLoading = false,
  isActive = true,
}) => {
  const [inChatSearchOpen, setInChatSearchOpen] = useState(false);
  const [inChatSearchQuery, setInChatSearchQuery] = useState('');
  const [inChatSearchActiveIdx, setInChatSearchActiveIdx] = useState(0);
  const [groupInfoOpen, setGroupInfoOpen] = useState(false);
  useEffect(() => {
    onInfoPageChange?.(groupInfoOpen && Boolean(activeChatId));
    return () => onInfoPageChange?.(false);
  }, [groupInfoOpen, activeChatId, onInfoPageChange]);
  const [groupInfoTab, setGroupInfoTab] = useState<'members' | 'media' | 'settings'>('members');
  const [groupMemberQuery, setGroupMemberQuery] = useState('');
  const [groupMemberDocs, setGroupMemberDocs] = useState<ChatMember[]>([]);
  const [groupMembersLoading, setGroupMembersLoading] = useState(false);
  const [groupMembersError, setGroupMembersError] = useState<string | null>(null);
  const [groupMembersRetry, setGroupMembersRetry] = useState(0);
  const [groupInfoDmBusyUid, setGroupInfoDmBusyUid] = useState<string | null>(null);
  const groupInfoDmRequestRef = useRef(0);
  useEffect(() => {
    if (!isActive) {
      groupInfoDmRequestRef.current += 1;
      setGroupInfoDmBusyUid(null);
    }
  }, [isActive]);
  useEffect(() => {
    if (!groupInfoOpen) {
      setGroupInfoTab('members');
      setGroupMemberQuery('');
      groupInfoDmRequestRef.current += 1;
      setGroupInfoDmBusyUid(null);
    }
    return () => { groupInfoDmRequestRef.current += 1; };
  }, [groupInfoOpen, activeChatId]);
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

  const [rawMessages, setMessages] = useState<ChatMessage[]>([]);
  const {hidden: hiddenMessageIds, hide: hideMessageForMe} = useHiddenMessages(currentUser.uid, activeChatId);
  const messages = useMemo(() => rawMessages.filter(msg => msg.chatId === activeChatId && !hiddenMessageIds.has(msg.id)), [rawMessages, hiddenMessageIds, activeChatId]);
  const [messageInfo, setMessageInfo] = useState<ChatMessage | null>(null);
  const [hideMessageTarget, setHideMessageTarget] = useState<ChatMessage | null>(null);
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
  const [messageDraft, setMessageDraft] = useChatDraft(currentUser.uid, activeChatId);
  const [editDraft, setEditDraft] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);
  const [chatPinNotice, setChatPinNotice] = useState<string | null>(null);
  const [pinningChatId, setPinningChatId] = useState<string | null>(null);
  const [pinningMsgBusy, setPinningMsgBusy] = useState(false);
  const [starringMsgId, setStarringMsgId] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const draft = editingMessage ? editDraft : messageDraft;
  const setDraft = editingMessage ? setEditDraft : setMessageDraft;
  const currentChatIdRef = useRef(activeChatId);
  currentChatIdRef.current = activeChatId;
  const currentEditIdRef = useRef<string | null>(null);
  currentEditIdRef.current = editingMessage?.id || null;
  const [savingEdit, setSavingEdit] = useState(false);
  const editSaveTokenRef = useRef(0);
  const [confirmDeleteMsg, setConfirmDeleteMsg] = useState<ChatMessage | null>(null);
  const [forwardingMsg, setForwardingMsg] = useState<ChatMessage | null>(null);
  const [forwardingChatId, setForwardingChatId] = useState<string | null>(null);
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
  const [safetyAction, setSafetyAction] = useState<ChatSafetyAction | null>(null);
  const [safetyBusy, setSafetyBusy] = useState(false);
  const [safetyError, setSafetyError] = useState<string | null>(null);
  const safetyRequest = useRef(0);
  const safetyLock = useRef(false);
  useEffect(() => {
    safetyRequest.current += 1;
    safetyLock.current = false;
    setSafetyAction(null); setSafetyError(null); setSafetyBusy(false);
    return () => { safetyRequest.current += 1; };
  }, [activeChatId, isActive]);

  const [reportReason, setReportReason] = useState<ReportReason>('Spam');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportBanner, setReportBanner] = useState<string | null>(null);
  const [blockingBusy, setBlockingBusy] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [chatInvites, setChatInvites] = useState<ChatInvite[]>([]);
  const [mutedChatIds, setMutedChatIds] = useState<Set<string>>(() => new Set());
  const muteLoadVersion = useRef(0);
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
  const conversationListState = useConversationListState(currentUser.uid);
  const archivedChatIds = conversationListState.archived;
  const listActionScope = useRequestScope([currentUser.uid, isActive]);
  const [listActionNotice, setListActionNotice] = useState<string | null>(null);
  const contextAnchor = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!isActive) { setContextChatId(null); setDeleteChatTarget(null); }
  }, [isActive]);
  const [showArchived, setShowArchived] = useState(false);
  const [contextChatId, setContextChatId] = useState<string | null>(null);
  const [deleteChatTarget, setDeleteChatTarget] = useState<ChatThread | null>(null);
  useEffect(() => {
    setContextChatId(null); setDeleteChatTarget(null); setShowArchived(false);
    setListActionNotice(null); setPinningChatId(null); setMutingChatId(null);
    setChatPinNotice(null); setMutedChatIds(new Set());
  }, [currentUser.uid]);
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
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [attachmentUnavailable, setAttachmentUnavailable] = useState<'location' | 'poll' | null>(null);
  const [contactSearchState, setContactSearchState] = useState<{query: string; failed: boolean} | null>(null);
  const [contactSearchRetry, setContactSearchRetry] = useState(0);
  const attachmentIdentity = imageDraft ?? docDraft ?? (pollModalOpen ? 'poll' : eventModalOpen ? 'event' : contactModalOpen ? 'contact' : null);
  const attachmentRequests = useRequestScope([currentUser.uid, activeChatId, isActive, attachmentIdentity]);
  const fileSelection = useRef(0);
  const pickerOwner = useRef<{uid: string; chatId: string | null; isCurrent: () => boolean} | null>(null);
  useEffect(() => {
    setSendingMedia(false); setSendingPoll(false); setSendingEvent(false); setSendingContact(false);
    setAttachmentError(null);
  }, [attachmentIdentity, activeChatId, currentUser.uid, isActive]);
  const [openingContactDmUid, setOpeningContactDmUid] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{
    src: string;
    fileName: string;
    caption?: string;
    originRect?: DOMRect | null;
  } | null>(null);
  const [realtimeNewMsgIds, setRealtimeNewMsgIds] = useState<Set<string>>(() => new Set());
  const seenMsgIdsRef = useRef<Set<string>>(new Set());
  const threadSeededRef = useRef(false);
  const swipeThresholdCrossedRef = useRef(false);
  const [voiceLocked, setVoiceLocked] = useState(false);
  const [voiceSlideDx, setVoiceSlideDx] = useState(0);
  const [voiceSlideHint, setVoiceSlideHint] = useState<'cancel' | 'lock' | null>(null);
  const voiceHoldRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startedAt: number;
    timerId: number | null;
    held: boolean;
    cancelled: boolean;
    locked: boolean;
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
  const radarLock = useRef(false);
  const [radarFormError, setRadarFormError] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<PreviewFileTarget | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [unseenBelowCount, setUnseenBelowCount] = useState(0);

  const feedContainerRef = useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = useRef(true);
  /** Threads opened since sign-in, so they can still be read without a connection. */
  const openedThreadsRef = useRef(new Map<string, ChatMessage[]>());
  const prevMessageCountRef = useRef(0);
  const composerInputRef = useRef<HTMLTextAreaElement | null>(null);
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
    if (onOpenPerson) { onOpenPerson(uidToOpen); return; }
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
      if (onOpenCreateGroup) onOpenCreateGroup();
      else setCreateGroupOpen(true);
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
    if (!activeChat || activeChat.type === 'dm' || !canBroadcastRadar || radarLock.current) return;
    radarLock.current = true;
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
      setRadarFormError(requestErrorText(err, 'Could not broadcast live radar update.'));
    } finally {
      radarLock.current = false;
      setRadarSaving(false);
    }
  };

  const handleClearRadar = async () => {
    if (!activeChat || activeChat.type === 'dm' || !canBroadcastRadar || radarLock.current) return;
    radarLock.current = true;
    setRadarFormError(null);
    setRadarSaving(true);
    try {
      await clearChatLiveRadar(activeChat.id);
      setRadarModalOpen(false);
    } catch (err) {
      setRadarFormError(requestErrorText(err, 'Could not clear radar status.'));
    } finally {
      radarLock.current = false;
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
    if (!gradYear) {
      const legacy = storedChatLevel(chat);
      return compact && legacy ? legacy.replace(' Level', 'L') : legacy || 'All levels';
    }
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
    if (isOfficialChat(chat)) return 'Official announcements';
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
      // Suggestions follow the approved directory's supplied order; do not
      // invent a department/name priority absent from the reference.
      .slice(0, q ? 30 : 6);
  }, [newChatOpen, newChatQuery, approvedUsers, currentUser.uid]);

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

  const liveRadarChats = useMemo(
    () => chats
      .filter((chat) => chat.type !== 'dm' && !archivedChatIds.includes(chat.id) && !isConversationHidden(conversationListState, chat.id, chat.lastMessageAt?.toMillis() ?? 0) && chat.radarStatus)
      .sort((a, b) => (b.radarUpdatedAt?.toMillis?.() ?? 0) - (a.radarUpdatedAt?.toMillis?.() ?? 0)),
    [chats, archivedChatIds, conversationListState]
  );
  const liveRadarCount = liveRadarChats.length;
  const liveRadarChat = liveRadarChats[0] ?? null;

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
      // Keep the zip's core filters and the live Radar filter backed by room data.
      if (listFilter === 'classes') return c.type === 'department';
      if (listFilter === 'groups') return c.type === 'custom' || c.type === 'general';
      if (listFilter === 'direct') return c.type === 'dm';
      if (listFilter === 'radar') return c.type !== 'dm' && Boolean(c.radarStatus);
      if (listFilter === 'unread') return (unreadCounts[c.id] || 0) > 0;
      return true;
    };

    const inArchive = (c: ChatThread) => archivedChatSet.has(c.id);
    const visible = chats.filter(c => !isConversationHidden(conversationListState, c.id, c.lastMessageAt?.toMillis() ?? 0));
    const live = visible.filter((c) => !inArchive(c));

    const pinned = live
      .filter((c) => matchesFilter(c) && pinnedChatSet.has(c.id) && matchesSearch(c))
      .sort((a, b) => pinnedChatIds.indexOf(a.id) - pinnedChatIds.indexOf(b.id));

    const groups = live.filter(
      (c) => matchesFilter(c) && c.type !== 'dm' && !pinnedChatSet.has(c.id) && matchesSearch(c)
    );
    const dms = live.filter(
      (c) => matchesFilter(c) && c.type === 'dm' && !pinnedChatSet.has(c.id) && matchesSearch(c)
    );
    const archived = visible.filter((c) => inArchive(c) && matchesSearch(c));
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
  }, [chats, currentUser.uid, trimmedSearch, normalizedSearchId, userMap, pinnedChatSet, pinnedChatIds, listFilter, unreadCounts, archivedChatSet, conversationListState]);

  /** Active conversations lead by recency; empty rooms prioritize the member's own class. */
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
    return [...sortedChats.pinned, ...unpinned];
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
  // Show class and official rooms first, then pinned chats, plus the join-room action.
  const roomRailChats = useMemo(() => {
    if (!showPinnedGrid) return [];
    const seen = new Set<string>();
    const out: ChatThread[] = [];
    const rooms = chats.filter(
      (c) =>
        (c.type === 'department' || c.type === 'general' || isOfficialChat(c)) &&
        !archivedChatSet.has(c.id) &&
        !isConversationHidden(conversationListState, c.id, c.lastMessageAt?.toMillis() ?? 0) &&
        (c.isMember !== false || c.type === 'general')
    );
    for (const c of [...sortedChats.pinned, ...rooms]) {
      if (seen.has(c.id) || archivedChatSet.has(c.id)) continue;
      seen.add(c.id);
      out.push(c);
      if (out.length >= 4) break;
    }
    return out;
  }, [showPinnedGrid, chats, sortedChats.pinned, archivedChatSet, conversationListState]);


  const clearImageDraft = () => {
    if (imagePreviewUrlRef.current) {
      URL.revokeObjectURL(imagePreviewUrlRef.current);
      imagePreviewUrlRef.current = null;
    }
    setImageDraft(null);
  };

  useEffect(() => {
    if (isActive) return;
    setAttachmentMenuOpen(false); setAttachmentUnavailable(null);
    setPollModalOpen(false); setEventModalOpen(false); setContactModalOpen(false);
    clearImageDraft(); setDocDraft(null);
  }, [isActive]);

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
    if (onInfoPageChange && listColRef.current?.parentElement?.closest('[hidden], [inert]')) return false;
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
    if (imageDraft) { clearImageDraft(); return true; }
    if (docDraft) { setDocDraft(null); return true; }
    if (attachmentUnavailable) { setAttachmentUnavailable(null); return true; }
    if (pollModalOpen) {
      setPollModalOpen(false);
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
    if (safetyAction) { if (!safetyLock.current) setSafetyAction(null); return true; }
    if (groupInfoOpen) {
      if (groupInfoTab !== 'members') setGroupInfoTab('members');
      else setGroupInfoOpen(false);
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
      if (!radarLock.current) setRadarModalOpen(false);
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
    if (messageInfo) { setMessageInfo(null); return true; }
    if (hideMessageTarget) { setHideMessageTarget(null); return true; }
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
    imageDraft || docDraft || attachmentUnavailable || lightboxImage ||
      previewFile ||
      activeViewOnceModal ||
      pollModalOpen ||
      (groupInfoOpen && !onInfoPageChange) ||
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
      safetyAction || confirmDeleteMsg || messageInfo || hideMessageTarget
  );

  useAndroidBack(isActive, closeTopOverlay);
  useBodyScrollLock(hasOpenOverlay);

  useEffect(() => {
    setSendError(null);
    // Text drafts are independently restored per conversation by useChatDraft.
    setEditDraft('');
    setMessagesError(null);
    setExpandedReceiptMsgId(null);
    setMessageInfo(null);
    setHideMessageTarget(null);
    setActionSheetMsgId(null);
    setReplyingTo(null);
    setEditingMessage(null);
    editSaveTokenRef.current += 1;
    setSavingEdit(false);
    setConfirmDeleteMsg(null);
    setSwipeOffset(null);
    setHighlightedMsgId(null);
    setPollModalOpen(false);
    setAttachmentMenuOpen(false);
    setAttachmentUnavailable(null);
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
    setGroupMemberQuery('');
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
    threadSeededRef.current = false;
    seenMsgIdsRef.current.clear();
    setRealtimeNewMsgIds(new Set());
    setVoiceLocked(false);
    setVoiceSlideDx(0);
    setVoiceSlideHint(null);
    cancelVoiceRecording();
    if (!activeChatId) {
      setMessages([]);
      setPendingMessageIds(new Set());
      setReadReceipts([]);
      setReadReceiptsLoaded(false);
      setTypingStatuses([]);
      return;
    }

    // With no connection the request only fails after several retries, which
    // left grey placeholders under a banner promising saved content. Show the
    // copy from earlier in this session, or say plainly that there is none.
    const offlineCopy = navigator.onLine ? undefined : openedThreadsRef.current.get(activeChatId);
    if (!navigator.onLine) setMessages(offlineCopy ?? []);
    setMessagesError(!navigator.onLine && !offlineCopy ? THREAD_NOT_SAVED : null);
    setLoadingMessages(navigator.onLine);
    setHasMoreOlderMessages(false);
    setLoadingOlderMessages(false);
    setReadReceiptsLoaded(false);
    setTypingStatuses([]);

    const roomHandle = subscribeToChatRoom(activeChatId, currentUser, userMap, {
      onMessages: (list) => {
        // A failed load reports an empty list first; it must not wipe the copy.
        if (list.length === 0 && !navigator.onLine) return;
        openedThreadsRef.current.set(activeChatId, list);
        if (!threadSeededRef.current) {
          threadSeededRef.current = true;
          seenMsgIdsRef.current = new Set(list.map((m) => m.id));
        } else {
          const fresh: string[] = [];
          for (const m of list) {
            if (!seenMsgIdsRef.current.has(m.id)) {
              seenMsgIdsRef.current.add(m.id);
              fresh.push(m.id);
            }
          }
          if (fresh.length > 0) {
            setRealtimeNewMsgIds((prev) => {
              const next = new Set(prev);
              for (const id of fresh) next.add(id);
              return next;
            });
          }
        }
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
        setLoadingMessages(false);
        if (!navigator.onLine && openedThreadsRef.current.has(activeChatId)) return;
        setMessagesError(navigator.onLine ? message : THREAD_NOT_SAVED);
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
    // Saved can reopen this same room, so the room-id reset effect will not
    // run. Reveal the transcript before scrolling to the selected message.
    setGroupInfoOpen(false);
    setStarredModalOpen(false);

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

  // Scrolls the thread's own container. scrollIntoView would also scroll every
  // ancestor, the page included, whenever one of them happened to overflow.
  const scrollFeedToEnd = (behavior: ScrollBehavior) => {
    const el = feedContainerRef.current;
    el?.scrollTo({ top: el.scrollHeight, behavior });
  };

  const jumpToBottom = () => {
    scrollFeedToEnd('smooth');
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
      scrollFeedToEnd(isInitialLoad ? 'auto' : 'smooth');
      setUnseenBelowCount(0);
    } else if (nextCount > prevCount) {
      setUnseenBelowCount((c) => c + (nextCount - prevCount));
    }
  }, [messages.length, activeChatId, jumpToMessage, internalJumpTarget, currentUser.uid, messages]);

  useEffect(() => {
    const input = composerInputRef.current;
    if (!input) return;
    const resize = () => {
      // An empty textarea must not auto-grow to fit a long room-name
      // placeholder. Only authored text determines multiline height.
      if (!input.value) { input.style.height = '44px'; return; }
      input.style.height = '0px';
      const cap = Math.max(44, Math.min(144, window.innerHeight * 0.25));
      input.style.height = `${Math.min(cap, Math.max(44, input.scrollHeight))}px`;
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [draft, activeChatId]);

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
      const editChatId = activeChat.id;
      const editMessageId = editingMessage.id;
      const saveToken = ++editSaveTokenRef.current;
      setSavingEdit(true);
      setSendError(null);
      try {
        await editTextMessage(editChatId, editMessageId, trimmed);
        if (saveToken !== editSaveTokenRef.current || currentChatIdRef.current !== editChatId || currentEditIdRef.current !== editMessageId) return;
        setEditingMessage(null);
        setDraft('');
        stopTypingForChat(activeChat.id);
      } catch (err) {
        if (saveToken !== editSaveTokenRef.current || currentChatIdRef.current !== editChatId || currentEditIdRef.current !== editMessageId) return;
        setSendError(
          requestErrorText(err, 'Message could not be edited (15-minute window may have expired).')
        );
      } finally {
        if (saveToken === editSaveTokenRef.current) setSavingEdit(false);
      }
      return;
    }

    // Fail fast when the device already knows it is offline. Keep the draft
    // and reply context untouched so nothing the student typed is lost (#310).
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setSendError(OFFLINE_SEND_MESSAGE);
      return;
    }

    const textToSend = draft;
    haptic('medium');
    const targetChatId = activeChat.id;
    const replyMessage = replyingTo;
    const replyTarget = activeReplyTarget;
    setDraft('');
    setReplyingTo(null);
    setSendError(null);
    stopTypingForChat(activeChat.id);
    sendMessage(activeChat.id, currentUser, textToSend, replyTarget).catch((err) => {
      console.error('Failed to send message:', err);
      setMessageDraft((prev) => (prev ? prev : textToSend));
      if (currentChatIdRef.current === targetChatId) {
        setReplyingTo((previous) => previous || replyMessage);
        setSendError(requestErrorText(err, 'Message could not be sent.'));
      }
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
      msgRefs.current[msgId]?.querySelector<HTMLElement>('[data-chat-bubble]')?.focus({preventScroll:true});
      setActionSheetMsgId(msgId);
    }, 420);
  };

  const handleForwardMessage = async (targetChatId: string) => {
    const msg = forwardingMsg;
    if (!msg) return;
    setForwardingChatId(targetChatId);
    try {
      await forwardMessage(targetChatId, currentUser, msg);
      haptic('success');
    } finally {
      setForwardingChatId(null);
    }
  };

  const startReplyToMessage = (msg: ChatMessage) => {
    if (msg.deletedAt || pendingMessageIds.has(msg.id)) return;
    setEditingMessage(null);
    setActionSheetMsgId(null);
    setReplyingTo(msg);
    const chatId = activeChatId;
    window.setTimeout(() => {
      if (currentChatIdRef.current === chatId) composerInputRef.current?.focus();
    }, 40);
  };

  const startEditMessage = (msg: ChatMessage) => {
    if (msg.deletedAt || pendingMessageIds.has(msg.id)) return;
    setReplyingTo(null);
    setActionSheetMsgId(null);
    setAttachmentMenuOpen(false);
    setEditingMessage(msg);
    setEditDraft(msg.text);
    const chatId = activeChatId;
    window.setTimeout(() => {
      if (currentChatIdRef.current === chatId) composerInputRef.current?.focus();
    }, 40);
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
      setSendError(requestErrorText(err, 'Could not update saved message.'));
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
      setSendError(requestErrorText(err, 'Could not update pinned message.'));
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
      setSendError(requestErrorText(err, 'Could not unpin message.'));
    } finally {
      setPinningMsgBusy(false);
    }
  };

  const handleTogglePinChat = async (chatId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const request = listActionScope.start();
    if (!request) return;
    setPinningChatId(chatId);
    setChatPinNotice(null);
    setSendError(null);
    try {
      const pinned = await togglePinChatForUser(currentUser.uid, chatId, pinnedChatIds);
      if (request.isCurrent()) setListActionNotice(pinned ? 'Pinned to top.' : 'Chat unpinned.');
    } catch (err) {
      if (!request.isCurrent()) return;
      setChatPinNotice(
        requestErrorText(err, `You can pin up to ${MAX_PINNED_CHATS} chats.`)
      );
    } finally {
      if (request.isCurrent()) setPinningChatId(null);
      request.finish();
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
      setSendError(requestErrorText(err, 'Could not delete message.'));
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
      setSendError(requestErrorText(err, 'Voice note could not be sent.'));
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
      setSendError(requestErrorText(err, 'Could not update block status.'));
    } finally {
      setBlockingBusy(false);
    }
  };

  const openSafetyAction = (action: ChatSafetyAction) => {
    setSafetyError(null); setSafetyAction(action);
  };
  const performSafetyAction = async (reason?: ChatSafetyReason) => {
    if (!activeChat || !safetyAction || safetyLock.current) return;
    const room = activeChat;
    const action = safetyAction;
    const peer = action === 'block' ? getDmPeer(room) : null;
    if (action === 'block' && !peer) return;
    const request = ++safetyRequest.current;
    safetyLock.current = true; setSafetyBusy(true); setSafetyError(null);
    try {
      if (action === 'report') {
        if (!reason) return;
        await submitChatSafetyReport(room.id, reason);
      } else if (action === 'leave') {
        await leaveCustomChat(room.id);
      } else if (action === 'block' && peer) {
        await toggleBlockUser(currentUser.uid, currentUser.blockedUsers || [], peer.uid, !currentUser.blockedUsers?.includes(peer.uid));
      } else if (action === 'managed') {
        // Mute instead means mute, not toggle: an already-muted room stays muted.
        if (!mutedChatIds.has(room.id)) {
          await setChatMuted(currentUser.uid, room.id, true);
          if (request === safetyRequest.current) setMutedChatIds(prev => new Set([...prev, room.id]));
        }
      }
      if (request !== safetyRequest.current) return;
      setSafetyAction(null);
      if (action === 'leave') { setGroupInfoOpen(false); onSelectChat(null); }
      if (action === 'report') {
        setReportBanner('Thanks, admins will review this');
        if (reportTimerRef.current !== null) window.clearTimeout(reportTimerRef.current);
        reportTimerRef.current = window.setTimeout(() => setReportBanner(null), 4000);
      }
    } catch (err) {
      if (request === safetyRequest.current) setSafetyError(requestErrorText(err, 'This action could not be saved. Please try again.'));
    } finally {
      if (request === safetyRequest.current) { safetyLock.current = false; setSafetyBusy(false); }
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
      setSendError(requestErrorText(err, 'Could not submit report. Please try again.'));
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
    if (!isActive || isDmBlocked) return;
    if (!navigator.onLine) { setPollFormError('You appear to be offline. Check your connection and try again.'); return; }
    const request = attachmentRequests.start();
    if (!request) return;
    setSendingPoll(true);
    try {
      await sendPollMessage(
        activeChat.id,
        currentUser,
        cleanedQuestion,
        cleanedOptions,
        activeReplyTarget
      );
      if (!request.isCurrent()) return;
      setReplyingTo(null);
      setPollModalOpen(false);
      setPollQuestion('');
      setPollOptions(['', '']);
    } catch (err) {
      if (!request.isCurrent()) return;
      setPollFormError(requestErrorText(err, 'Failed creating poll.'));
    } finally {
      if (request.isCurrent()) setSendingPoll(false);
      request.finish();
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
      setSendError(requestErrorText(err, 'Could not record your vote.'));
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

  const openAttachmentFile = (input: HTMLInputElement | null) => {
    fileSelection.current += 1;
    pickerOwner.current = {uid: currentUser.uid, chatId: activeChatId, isCurrent: attachmentRequests.capture()};
    input?.click();
  };
  const ownsFilePicker = () => pickerOwner.current?.uid === currentUser.uid && pickerOwner.current.chatId === activeChatId && pickerOwner.current.isCurrent();

  const handleGalleryFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeChat || !isActive || isDmBlocked || !ownsFilePicker()) return;
    if (!file.type.startsWith('image/')) {
      setSendError('Please select a valid image file (PNG, JPG, WebP, or GIF).');
      return;
    }
    const selection = ++fileSelection.current;
    const current = attachmentRequests.capture();
    setSendError(null);
    try {
      const { blob, previewUrl, fileSizeBytes } = await compressImageToBlob(file);
      if (!current() || selection !== fileSelection.current) { URL.revokeObjectURL(previewUrl); return; }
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
      if (!current() || selection !== fileSelection.current) return;
      setSendError(requestErrorText(err, 'Failed to load selected image.'));
    }
  };

  const handleDocumentFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeChat || !isActive || isDmBlocked || !ownsFilePicker()) return;
    fileSelection.current += 1;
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
    if (!isActive || isDmBlocked) return;
    if (!navigator.onLine) { setAttachmentError('You appear to be offline. Check your connection and try again.'); return; }
    const request = attachmentRequests.start();
    if (!request) return;
    setSendingMedia(true);
    setAttachmentError(null);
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
      if (!request.isCurrent()) return;
      setReplyingTo(null);
      clearImageDraft();
      setMediaCaption('');
      setViewOncePhoto(false);
    } catch (err) {
      if (!request.isCurrent()) return;
      setAttachmentError(requestErrorText(err, 'Photo could not be sent.'));
    } finally {
      if (request.isCurrent()) setSendingMedia(false);
      request.finish();
    }
  };

  const handleSendDocDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat || !docDraft || sendingMedia) return;
    if (!isActive || isDmBlocked) return;
    if (!navigator.onLine) { setAttachmentError('You appear to be offline. Check your connection and try again.'); return; }
    const request = attachmentRequests.start();
    if (!request) return;
    setSendingMedia(true);
    setAttachmentError(null);
    try {
      haptic('medium');
      await sendDocumentMessage(
        activeChat.id,
        currentUser,
        docDraft.file,
        mediaCaption,
        activeReplyTarget
      );
      if (!request.isCurrent()) return;
      setReplyingTo(null);
      setDocDraft(null);
      setMediaCaption('');
    } catch (err) {
      if (!request.isCurrent()) return;
      setAttachmentError(requestErrorText(err, 'Document could not be sent.'));
    } finally {
      if (request.isCurrent()) setSendingMedia(false);
      request.finish();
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
    if (!isActive || isDmBlocked) return;
    if (!navigator.onLine) { setEventFormError('You appear to be offline. Check your connection and try again.'); return; }
    const request = attachmentRequests.start();
    if (!request) return;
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
      if (!request.isCurrent()) return;
      setReplyingTo(null);
      setEventModalOpen(false);
    } catch (err) {
      if (!request.isCurrent()) return;
      setEventFormError(requestErrorText(err, 'Could not share event.'));
    } finally {
      if (request.isCurrent()) setSendingEvent(false);
      request.finish();
    }
  };

  const handleSendCustomEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat || isDmBlocked || sendingEvent) return;
    if (!isActive || isDmBlocked) return;
    if (!navigator.onLine) { setEventFormError('You appear to be offline. Check your connection and try again.'); return; }
    const request = attachmentRequests.start();
    if (!request) return;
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
      if (!request.isCurrent()) return;
      setReplyingTo(null);
      setEventModalOpen(false);
    } catch (err) {
      if (!request.isCurrent()) return;
      setEventFormError(requestErrorText(err, 'Could not share event.'));
    } finally {
      if (request.isCurrent()) setSendingEvent(false);
      request.finish();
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
    if (!isActive || isDmBlocked) return;
    if (!navigator.onLine) { setAttachmentError('You appear to be offline. Check your connection and try again.'); return; }
    const request = attachmentRequests.start();
    if (!request) return;
    setSendingContact(true);
    setAttachmentError(null);
    try {
      await sendContactMessage(activeChat.id, currentUser, person, activeReplyTarget);
      if (!request.isCurrent()) return;
      setReplyingTo(null);
      setContactModalOpen(false);
    } catch (err) {
      if (!request.isCurrent()) return;
      setAttachmentError(requestErrorText(err, 'Contact could not be shared.'));
    } finally {
      if (request.isCurrent()) setSendingContact(false);
      request.finish();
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
      refreshChatsNow();
      onSelectChat(dmChatId);
    } catch (err) {
      setSendError(requestErrorText(err, 'Could not open direct chat.'));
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
    setContactRemoteResults([]);
    setContactSearchState(null);
    const q = contactSearch.trim();
    if (q.length < 2) {
      setContactRemoteResults([]);
      return;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      searchPeople(q)
        .then((res) => {
          if (active) { setContactRemoteResults(res); setContactSearchState({query:q, failed:false}); }
        })
        .catch(() => {
          if (active) setContactSearchState({query:q, failed:true});
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [contactModalOpen, contactSearch, contactSearchRetry]);

  const filteredContactCandidates = useMemo(() => {
    const q = contactSearch.trim().toLowerCase();
    const qNorm = normalizeIdNumber(contactSearch);
    const mergedMap = new Map<string, AppUser>();
    contactRemoteResults.forEach((u) => mergedMap.set(u.uid, u));
    approvedUsers.forEach((u) => mergedMap.set(u.uid, u));
    return Array.from(mergedMap.values())
      .filter((u) => u.status === 'approved' && u.uid !== currentUser.uid)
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
    setGroupMembersLoading(true);
    setGroupMembersError(null);
    const unsub = subscribeToGroupMembers(activeChat.id, userMap, (members) => {
      setGroupMemberDocs(members);
      setGroupMembersLoading(false);
      setGroupMembersError(null);
    }, (error) => {
      setGroupMembersLoading(false);
      setGroupMembersError(error);
    });
    return () => unsub();
  }, [groupInfoOpen, activeChat?.id, userMap, groupMembersRetry]);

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

    // Retain the supplied member order; Info puts the current account last.
    return Array.from(byUid.values());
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
      setSendError(requestErrorText(err, 'Unable to open view-once media.'));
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
    const sourceChatId = activeChatId;
    const request = ++groupInfoDmRequestRef.current;
    try {
      const dmId = await openOrCreateDmChat(currentUser, targetUser);
      if (request !== groupInfoDmRequestRef.current || currentChatIdRef.current !== sourceChatId) return;
      setGroupInfoOpen(false);
      refreshChatsNow();
      onSelectChat(dmId);
    } catch (err) {
      if (request === groupInfoDmRequestRef.current && currentChatIdRef.current === sourceChatId) setSendError(requestErrorText(err, 'Could not open direct message.'));
    } finally {
      if (request === groupInfoDmRequestRef.current) setGroupInfoDmBusyUid(null);
    }
  };


  const chatAvatarVisual = (chat: ChatThread, size: 'row' | 'tile') => {
    const title = getChatDisplayTitle(chat);
    const peer = getDmPeer(chat);
    const px = size === 'tile' ? 60 : 54;
    const radius = chat.type !== 'dm' ? (size === 'tile' ? 'rounded-[20px]' : 'rounded-[18px]') : 'rounded-full';
    if (chat.type !== 'dm') {
      const spec =
        isOfficialChat(chat)
          ? { bg: 'linear-gradient(135deg,#174b3c,#0b3026)', Icon: Megaphone }
          : chat.type === 'department'
          ? { bg: 'linear-gradient(135deg,#058c5c,#2fd48c)', Icon: GraduationCap }
          : chat.type === 'general'
            ? { bg: 'linear-gradient(135deg,#e89b00,#ffc94d)', Icon: Globe }
            : { bg: 'linear-gradient(135deg,#e0457b,#ff9ec0)', Icon: Users };
      const { Icon } = spec;
      return (
        <span
          aria-hidden="true"
          className={`grid shrink-0 place-items-center ${radius} text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]`}
          style={{ width: px, height: px, background: spec.bg }}
        >
          <Icon style={{ width: px * 0.46, height: px * 0.46 }} strokeWidth={1.8} />
        </span>
      );
    }
    return (
      <span className="relative block shrink-0" style={{ width: px, height: px }}>
        <UserAvatar
          name={title}
          photoURL={peer?.photoURL}
          avatarId={peer?.avatarId}
          size="lg"
          roundedClass="rounded-full"
          // Static classes only: Tailwind cannot see a runtime-built height.
          className="!h-full !w-full"
        />
        {peer && isMemberOnline(peer) && (
          <span
            title="Online now"
            aria-label="Online now"
            className="absolute bottom-0 right-0 h-[13px] w-[13px] rounded-full bg-brand ring-[2.5px] ring-surface"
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

  /** Render a pinned conversation destination in the horizontal rail. */
  const renderPinnedTile = (chat: ChatThread) => {
    const isMuted = mutedChatIds.has(chat.id);
    const unread = emptyThreadIds.has(chat.id) ? 0 : unreadCounts[chat.id] || 0;
    const title = getChatDisplayTitle(chat);
    const peer = getDmPeer(chat);
    const shortLabel =
      chat.sourceGroupType === 'faculty' ? 'Faculty' : isOfficialChat(chat) ? title : chat.type === 'department'
        ? title.replace(/^\d{3}L\s+/i, '') || title
        : chat.type === 'dm'
          ? shortName(title)
          : title;
    // A department room and its cohort room share the same title, so the tile
    // has to say which is which: "Department" for the whole department, the
    // cohort label ("Class of 2026", "300L") for the level room.
    const subtitle =
      isOfficialChat(chat) ? 'Official' : chat.type === 'department'
        ? chat.gradYear || chat.level
          ? 'Class room'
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
        aria-label={`${chat.type === 'department' || chat.type === 'general' || isOfficialChat(chat) ? 'Room' : 'Pinned chat'}: ${title}, ${subtitle}${unread > 0 ? `, ${unread} unread` : ''}`}
        className={`gx-press relative flex min-h-[88px] w-[76px] flex-none flex-col items-center justify-start gap-1 rounded-[18px] p-1.5 pb-2 text-center shadow-[0_0_0_0.5px_var(--line)] transition-colors ${
          activeChatId === chat.id ? 'bg-brand-soft text-brand' : 'bg-surface text-ink active:bg-fill'
        }`}
        data-active={activeChatId === chat.id ? 'true' : undefined}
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
            className={`absolute right-0.5 top-0.5 grid h-[20px] min-w-[20px] place-items-center rounded-full px-1 text-[11px] font-bold leading-none tabular-nums ${
              isMuted ? 'bg-sunken text-ink-2' : 'bg-brand-fill text-on-brand'
            }`}
          >
            {unread > 99 ? '99+' : unread}
          </span>
        )}
        {/* Keep the room label readable without widening the rail tile. */}
        <span className="w-full truncate text-center text-[12px] font-semibold leading-[1.3] text-ink">{shortLabel}</span>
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
    const unread = knownEmpty && !conversationListState.unread.includes(chat.id) ? 0 : unreadCounts[chat.id] || 0;
    const activeUnread = !isMuted && unread > 0;
    const rawPreview =
      chat.type === 'dm' && peer && isBlockedBetweenUsers(currentUser, peer)
        ? 'Conversation blocked'
        : knownEmpty
          ? 'No messages yet'
          : chat.lastMessageText || 'No messages yet';
    // Keep group previews attributed to the person who sent the latest message.
    const sender = (chat.lastMessageSender || '').trim();
    const preview =
      isGroup && sender && !knownEmpty && chat.lastMessageText
        ? `${sender === currentUser.fullName ? 'You' : shortName(sender)}: ${rawPreview}`
        : rawPreview;
    const radarLabel = chat.radarStatus
      ? [RADAR_STATUS_LABELS[chat.radarStatus], chat.radarVenue || chat.radarCourseCode]
          .filter(Boolean)
          .join(' · ')
      : null;

    return (
      <SwipeRow
        key={chat.id}
        disabled={Boolean(contextChatId || deleteChatTarget)}
        onLongPress={() => {
          contextAnchor.current = document.querySelector(`[data-conversation-id="${CSS.escape(chat.id)}"]`)?.parentElement || null;
          setContextChatId(chat.id);
        }}
        leadingActions={[
          {
            key: 'pin',
            label: isPinned ? 'Unpin' : 'Pin',
            tone: 'brand',
            icon: <Pin className={`h-4 w-4 ${isPinned ? 'fill-current' : ''}`} aria-hidden="true" />,
            onClick: () => void handleTogglePinChat(chat.id),
          },
          {
            key: 'read',
            label: activeUnread ? 'Read' : 'Unread',
            tone: 'default',
            icon: <CheckCheck className="h-4 w-4" aria-hidden="true" />,
            onClick: () => void handleListRead(chat.id),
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
        <div className="group/chat-row relative flex items-stretch">
        <button
          type="button"
          onClick={() => {
            haptic('light');
            onSelectChat(chat.id);
          }}
          className={`flex min-h-[76px] min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left transition-colors ${
            isSelected ? 'bg-brand-soft' : 'bg-surface hover:bg-sunken/50'
          } ${
            focusMode?.active && chat.type !== 'general' && chat.type !== 'department'
              ? 'opacity-60'
              : ''
          }`}
        >
          {chatAvatarVisual(chat, 'row')}

          <span className="min-w-0 flex-1">
            <span className="gx-chat-row-head flex items-center justify-between gap-2">
              <span className="gx-chat-row-title-group flex min-w-0 items-center gap-1.5">
                <span className="gx-row-title truncate text-[17px] font-semibold leading-snug text-ink">
                  {title}
                </span>
                {roomTag && (
                  <span className="shrink-0 rounded-full bg-sunken px-1.5 py-[2px] text-[11px] font-bold leading-tight text-ink-2">
                    {roomTag}
                  </span>
                )}

              </span>
              <span
                className={`gx-chat-row-time shrink-0 text-[13px] tabular-nums ${
                  activeUnread ? 'font-semibold text-brand' : 'text-ink-2'
                }`}
              >
                {formatShortTime(chat.lastMessageAt)}
              </span>
            </span>

            {radarLabel && (
              <span className="mt-1 flex min-w-0">
                <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-coral-soft px-2 py-0.5 text-[12px] font-semibold text-coral-ink">
                  <span className="h-1.5 w-1.5 shrink-0 gx-pulse-dot rounded-full bg-coral-fill" />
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
          <button
            type="button"
            onClick={() => {
              haptic('light');
              contextAnchor.current = document.querySelector(`[data-conversation-id="${CSS.escape(chat.id)}"]`)?.parentElement || null;
              setContextChatId(chat.id);
            }}
            data-conversation-id={chat.id}
            aria-label={`Conversation options for ${title}`}
            className={`gx-press grid min-h-[76px] w-11 shrink-0 place-items-center bg-surface text-ink-2 ${isArchived
              ? ''
              : 'absolute right-0 top-0 pointer-events-none opacity-0 transition-opacity focus:pointer-events-auto focus:opacity-100 [@media(hover:hover)]:group-hover/chat-row:pointer-events-auto [@media(hover:hover)]:group-hover/chat-row:opacity-100'
            }`}
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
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
      const version = ++muteLoadVersion.current;
      fetchMyMutedChatIds(currentUser.uid)
        .then((ids) => {
          if (active && version === muteLoadVersion.current) setMutedChatIds(new Set(ids));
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
    const request = listActionScope.start();
    if (!request) return;
    muteLoadVersion.current += 1;
    const nextMuted = !mutedChatIds.has(chatId);
    setSendError(null);
    setMutingChatId(chatId);
    setMutedChatIds((prev) => {
      const next = new Set(prev);
      if (nextMuted) next.add(chatId);
      else next.delete(chatId);
      return next;
    });
    try {
      await setChatMuted(currentUser.uid, chatId, nextMuted);
      if (request.isCurrent()) setListActionNotice(nextMuted ? 'Chat muted until you unmute it.' : 'Chat unmuted.');
    } catch (err) {
      if (!request.isCurrent()) return;
      setMutedChatIds((prev) => {
        const next = new Set(prev);
        if (nextMuted) next.delete(chatId);
        else next.add(chatId);
        return next;
      });
      setSendError(requestErrorText(err, 'Could not change mute for this chat.'));
      setListActionNotice(
        requestErrorText(err, 'Could not change mute for this chat.')
      );
    } finally {
      if (request.isCurrent()) setMutingChatId(null);
      request.finish();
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
        requestErrorText(err, 'Could not respond to that invitation.')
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

  const saveListState = (update: Parameters<typeof updateConversationListState>[1], success: string) => {
    const persisted = updateConversationListState(currentUser.uid, update);
    setListActionNotice(persisted ? success : `${success} This change could not be saved and may reset after reload.`);
  };
  const handleArchiveChat = (chatId: string, archived: boolean) => {
    saveListState(previous => ({ ...previous, archived: archived
      ? Array.from(new Set([...previous.archived, chatId]))
      : previous.archived.filter(id => id !== chatId) }), archived ? 'Chat archived on this device.' : 'Chat moved out of Archived.');
  };
  const handleListRead = async (chatId: string) => {
    if (!(unreadCounts[chatId] > 0)) {
      saveListState(previous => ({ ...previous, unread: Array.from(new Set([...previous.unread, chatId])) }), 'Marked as unread on this device. Read receipts are unchanged.');
      return;
    }
    const request = listActionScope.start();
    if (!request) return;
    try {
      await markChatAsRead(currentUser.uid, chatId, currentUser.fullName);
      if (request.isCurrent()) saveListState(previous => ({ ...previous, unread: previous.unread.filter(id => id !== chatId) }), 'Marked as read.');
    } catch (error) {
      if (request.isCurrent()) setListActionNotice(requestErrorText(error, 'Could not mark this chat as read. Try again.'));
    } finally { request.finish(); }
  };

  const canPostNotice = isNoticePublisherRole(currentUser.dbRole || currentUser.role);

  const actionSheetMsg = actionSheetMsgId
    ? messages.find((m) => m.id === actionSheetMsgId) || null
    : null;

  const openActiveThreadInfo = () => {
    if (!activeChat) return;
    if (activeChat.type === 'dm' && !onInfoPageChange) {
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
          />
          {isMemberOnline(peer) && (
            <span
              title="Online"
              aria-label="Online"
              className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-brand ring-2 ring-surface"
            />
          )}
        </span>
      );
    }
    const Icon = isOfficialChat(activeChat) ? Megaphone : activeChat.type === 'department' ? GraduationCap : activeChat.type === 'general' ? Globe : Users;
    return <span aria-hidden="true" className={`h-9 w-9 shrink-0 place-items-center rounded-[12px] text-white ${className}`}
      style={{background:isOfficialChat(activeChat) ? '#0b3d2e' : activeChat.type==='department' ? 'linear-gradient(135deg,#058c5c,#2fd48c)' : 'linear-gradient(135deg,#e0457b,#ff9ec0)'}}>
      <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
    </span>;
  };

  return (
    <div className="relative h-full grid grid-cols-1 gap-4 min-w-0 bg-transparent xl:grid-cols-[minmax(330px,36%)_minmax(0,1fr)]">
      {/* Left column: Chat list (hidden on mobile when a chat is active) */}
      <div
        ref={listColRef}
        inert={Boolean(groupInfoOpen && onInfoPageChange)}
        aria-hidden={groupInfoOpen && onInfoPageChange ? true : undefined}
        className={`flex flex-col gap-3 min-w-0 ${
          activeChatId ? 'hidden xl:flex' : 'flex'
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
              {featureEnabled('voice_calls') && (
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

        {hideListHeader && onOpenSearch ? (
          <button type="button" onClick={onOpenSearch} className="ds-search ds-search-zip gx-press w-full text-left text-[16px] text-ink-3">
            <Search className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            <span>Search chats, people, notices</span>
          </button>
        ) : (
          <div className="ds-search ds-search-zip">
            <Search className="pointer-events-none h-[18px] w-[18px] shrink-0 text-ink-3" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats, people, notices"
            aria-label="Search chats by name, department, or matric number"
            className="[&::-webkit-search-cancel-button]:hidden"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear chat search"
              className="hit-44 -mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-3"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
        )}

        {/* Zip filter chips remain horizontally scrollable with full-size hit areas. */}
        <div
          role="tablist"
          aria-label="Filter conversations"
          className="no-scrollbar -mx-1 flex min-w-0 flex-nowrap items-center gap-2 overflow-x-auto px-1 pt-0.5 pb-2.5"
          onKeyDown={(event) => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
            const index = tabs.indexOf(document.activeElement as HTMLButtonElement);
            if (index < 0) return;
            event.preventDefault();
            const next = event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? tabs.length - 1
                : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
            tabs[next].focus({ preventScroll: true });
            tabs[next].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
            tabs[next].click();
          }}
        >
          {filterChips.map((chip) => {
            const active = listFilter === chip.id;
            const isRadar = chip.id === 'radar';
            return (
              <button
                key={chip.id}
                role="tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                type="button"
                onClick={() => {
                  haptic('light');
                  setListFilter(chip.id);
                }}
                className={`hit-44 ds-chip ds-chip-compact gx-press shrink-0 justify-center px-[15px] text-[15px] ${
                  active
                    ? isRadar
                      ? '!border-transparent !bg-coral-fill !text-white'
                      : '!border-transparent !bg-brand-fill !text-on-brand font-semibold'
                    : isRadar
                      ? '!border-coral/25 !bg-coral-soft !text-coral-ink'
                      : 'font-medium'
                }`}
              >
                {isRadar && (
                  <span
                    className={`h-2 w-2 rounded-full ${active ? 'bg-white' : 'gx-pulse-dot bg-coral-fill'}`}
                    aria-hidden="true"
                  />
                )}
                {chip.label}
                {chip.count ? (
                  <span
                    className={`min-w-[20px] rounded-full px-1.5 py-0.5 text-[12px] font-bold leading-none tabular-nums ${
                      active ? 'bg-white/25 text-white' : 'bg-fill-2 text-ink-2'
                    }`}
                  >
                    {chip.count > 99 ? '99+' : chip.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {listFilter === 'all' && !trimmedSearch && liveRadarChat && (
          <button
            type="button"
            onClick={() => {
              haptic('light');
              onSelectChat(liveRadarChat.id);
            }}
            className="gx-press my-2 flex w-full items-center gap-3 rounded-[20px] bg-surface px-3.5 py-3 text-left shadow-[0_0_0_0.5px_var(--line)]"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#12A56C] text-white">
              <Target className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold leading-snug text-ink">
                {liveRadarChat.radarCourseCode ? `${liveRadarChat.radarCourseCode} · ` : ''}{RADAR_STATUS_LABELS[liveRadarChat.radarStatus!] || 'Class update'}
              </span>
              <span className="mt-0.5 block truncate text-[13px] text-ink-2">
                {[liveRadarChat.radarVenue, liveRadarChat.radarExamTitle, liveRadarChat.radarNote].filter(Boolean).join(' · ') || getChatDisplayTitle(liveRadarChat)}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
          </button>
        )}

        {/* Pinned rooms and conversations form a scrollable shortcut rail. */}
        {showPinnedGrid && (
          <div
            className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-[14px] pt-1 pb-[14px]"
            aria-label="Class rooms and pinned chats"
          >
            {roomRailChats.map(renderPinnedTile)}
            <button
              type="button"
              onClick={() => {
                haptic('light');
                setNewChatOpen(true);
              }}
              className="gx-press relative flex min-h-[88px] w-[76px] flex-none flex-col items-center justify-start gap-1 rounded-[18px] p-1.5 pb-2 text-center text-ink-2 shadow-[0_0_0_0.5px_var(--line)] transition-colors bg-surface active:bg-fill"
            >
              <span className="grid h-[60px] w-[60px] place-items-center rounded-full bg-fill text-ink-2">
                <Plus className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="w-full truncate text-center text-[12px] font-semibold leading-[1.3]">Join class</span>
            </button>
          </div>
        )}

        {sortedChats.archived.length > 0 && (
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
                {sortedChats.archived.length}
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
          <div className="ds-sep-list overflow-hidden rounded-[22px] bg-surface shadow-[0_0_0_0.5px_var(--line)]">
            <p className="px-4 pb-1.5 pt-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-2">Group invitations</p>
            {chatInvites.map((invite) => (
              <div key={invite.id} className="space-y-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-[16px] font-semibold text-ink">{invite.chatName}</p>
                  <p className="mt-0.5 truncate text-[14px] text-ink-2">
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
                    className="gx-press min-h-[44px] flex-1 rounded-full bg-brand-fill text-[15px] font-semibold text-on-brand disabled:opacity-60"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInviteResponse(invite, false)}
                    disabled={inviteBusyId === invite.id}
                    className="gx-press min-h-[44px] flex-1 rounded-full bg-fill text-[15px] font-semibold text-ink disabled:opacity-60"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
            {inviteError && (
              <p role="alert" className="px-4 pb-3 text-[13px] font-medium text-coral-ink">
                {inviteError}
              </p>
            )}
          </div>
        )}

        {listActionNotice && <div role="status" className="flex items-center gap-2 rounded-[20px] border border-line bg-surface px-3.5 py-2 text-[13px] text-ink-2">
          <span className="flex-1">{listActionNotice}</span>
          <button type="button" aria-label="Dismiss conversation notice" onClick={() => setListActionNotice(null)} className="grid h-11 w-11 shrink-0 place-items-center"><X className="h-4 w-4" aria-hidden="true" /></button>
        </div>}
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
                <div className="h-[54px] w-[54px] shrink-0 gx-shimmer rounded-full bg-sunken" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-3.5 w-2/5 gx-shimmer rounded-full bg-sunken" />
                  <div className="h-3 w-4/5 gx-shimmer rounded-full bg-sunken" />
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
          <div className="rounded-[22px] border border-line bg-surface px-6 py-8 text-center">
            <span className="mx-auto grid h-[72px] w-[72px] place-items-center rounded-[24px] bg-fill text-ink-2">
              <MessageSquare className="h-8 w-8" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-[22px] font-semibold leading-snug text-ink">
              No chats yet
            </h3>
            <p className="mx-auto mt-1.5 max-w-[30ch] text-[15px] leading-snug text-ink-2">
              Join your class room or message a classmate to get started.
            </p>
            <button
              type="button"
              onClick={() => setNewChatOpen(true)}
              className="mt-4 inline-flex min-h-[48px] items-center justify-center rounded-full bg-brand-fill px-6 text-[15px] font-bold text-on-brand"
            >
              Start a chat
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
                ? 'All caught up'
                : listFilter === 'radar'
                  ? 'Nothing live right now'
                  : 'Nothing here'}
            </h3>
            <p className="mx-auto max-w-[32ch] text-[15px] leading-relaxed text-ink-2">
              {listFilter === 'unread'
                ? 'No unread messages. Enjoy the quiet.'
                : listFilter === 'radar'
                  ? 'When a class rep changes a venue or cancels a lecture, it shows here.'
                  : 'No chats match this filter.'}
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
            {/* Conversation rows use the compact, inset zip list treatment. */}
            {flatListChats.length > 0 && (
              <div className="ds-sep-list gx-chat-list overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line">
                {flatListChats.map(renderChatRow)}
              </div>
            )}

            <div className="flex flex-col items-center gap-1 pt-2">
              <button
                type="button"
                data-new-group-entry="true"
                onClick={() => {
                  haptic('light');
                  if (onOpenCreateGroup) onOpenCreateGroup();
                  else setCreateGroupOpen(true);
                }}
                className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[15px] font-bold text-brand hover:bg-fill"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                New group
              </button>
            </div>
          </>
        )}
      </div>

      <AnchoredActions open={Boolean(contextChat)} onClose={() => setContextChatId(null)}
        label={contextChat ? `Conversation options for ${getChatDisplayTitle(contextChat)}` : 'Conversation options'}
        anchor={contextAnchor.current} dim={false}>
        {contextChat && <div className="glass-pop w-[250px] max-w-full overflow-hidden rounded-[20px]">
          {[
            { key: 'pin', label: pinnedChatSet.has(contextChat.id) ? 'Unpin' : 'Pin', icon: <Pin className="h-[18px] w-[18px]" />, run: () => void handleTogglePinChat(contextChat.id) },
            { key: 'read', label: unreadCounts[contextChat.id] > 0 ? 'Mark as read' : 'Mark as unread', icon: <CheckCheck className="h-[18px] w-[18px]" />, run: () => void handleListRead(contextChat.id) },
            { key: 'mute', label: mutedChatIds.has(contextChat.id) ? 'Unmute' : 'Mute', icon: <BellOff className="h-[18px] w-[18px]" />, run: () => void handleToggleMuteChat(contextChat.id) },
            { key: 'archive', label: archivedChatSet.has(contextChat.id) ? 'Unarchive' : 'Archive', icon: <Archive className="h-[18px] w-[18px]" />, run: () => handleArchiveChat(contextChat.id, !archivedChatSet.has(contextChat.id)) },
            { key: 'delete', label: 'Delete', icon: <Trash2 className="h-[18px] w-[18px]" />, run: () => { haptic('warning'); setDeleteChatTarget(contextChat); } },
          ].map(action => <button key={action.key} type="button" onClick={() => { setContextChatId(null); action.run(); }}
            className={`flex min-h-[44px] w-full items-center justify-between gap-4 border-b border-line px-4 py-3 text-left text-[17px] leading-[1.2] last:border-b-0 ${action.key === 'delete' ? 'text-coral-ink hover:bg-coral-soft' : 'text-ink hover:bg-sunken'}`}>
            <span className="min-w-0 flex-1 break-words">{action.label}</span><span className="shrink-0" aria-hidden="true">{action.icon}</span>
          </button>)}
        </div>}
      </AnchoredActions>
      {deleteChatTarget && <DeleteConversationDialog onClose={() => setDeleteChatTarget(null)} onConfirm={() => {
        const target = deleteChatTarget;
        saveListState(previous => ({ ...previous,
          archived: previous.archived.filter(id => id !== target.id),
          unread: previous.unread.filter(id => id !== target.id),
          deleted: { ...previous.deleted, [target.id]: target.lastMessageAt?.toMillis() ?? 0 },
        }), 'Chat hidden on this device. Messages have not been erased.');
        setDeleteChatTarget(null);
      }} />}

      {/* Right column: Active conversation */}
      <div
        ref={threadColRef}
        inert={Boolean(groupInfoOpen && onInfoPageChange)}
        aria-hidden={groupInfoOpen && onInfoPageChange ? true : undefined}
        className={`@container relative min-w-0 flex-col overflow-hidden bg-bg xl:border xl:border-line xl:bg-surface ${
          activeChatId
            ? 'flex h-[100dvh] xl:h-[calc(100dvh-2rem)] xl:rounded-card'
            : 'hidden xl:flex xl:h-[calc(100dvh-2rem)] xl:rounded-card'
        }`}
      >
        {!activeChat ? (
          activeChatId ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
              <div
                className="h-12 w-12 gx-spin rounded-full border-2 border-line border-t-brand"
                aria-hidden="true"
              />
              <h3 className="text-[19px] font-medium text-ink">Opening conversation…</h3>
              <p className="max-w-xs text-[14px] leading-relaxed text-ink-2">
                Just a moment while we sync your new chat.
              </p>
              <button
                type="button"
                onClick={() => onSelectChat(null)}
                aria-label={chatBackLabel}
                className="gx-press mt-1 inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold text-brand"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
                {chatBackLabel}
              </button>
            </div>
          ) : (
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
          )
        ) : (
          <>
            {/* §08 Conversation Header — floating glass bar, solid fallback */}
            <div className="gx-chat-header glass-bar relative z-20 flex min-h-[44px] shrink-0 items-center gap-2 px-[14px] pt-[env(safe-area-inset-top,0px)]">
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  onSelectChat(null);
                }}
                aria-label={chatBackLabel}
                data-shell-back="true"
                className="gx-press relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-full xl:hidden"
              >
                <span className="glass grid h-[42px] w-[42px] place-items-center rounded-full text-brand">
                  <ChevronLeft className="h-[22px] w-[22px]" strokeWidth={2.4} aria-hidden="true" />
                </span>
              </button>

              <button
                type="button"
                onClick={openActiveThreadInfo}
                aria-label={`Open info for ${getChatDisplayTitle(activeChat)}`}
                className="flex min-h-[44px] min-w-0 flex-1 items-center justify-center rounded-full text-center transition-colors hover:bg-sunken/50"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex min-w-0 items-center justify-center gap-1.5">
                    {/* Small phones get two smaller lines instead of one cut
                        line. The class name is how you know which room you are
                        in, so it wins over a fixed title size. */}
                    <span className="line-clamp-2 text-[15px] font-semibold leading-[1.15] text-ink sm:line-clamp-1 sm:text-[17px] sm:leading-tight">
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
                    <span className="flex min-w-0 items-center justify-center gap-1 truncate text-[12px] font-medium leading-none text-ink-2">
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

              <button type="button" onClick={openActiveThreadInfo}
                aria-label="Chat info"
                className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full sm:hidden">
                {renderThreadAvatar(activeChat.type === 'dm' && getDmPeer(activeChat) ? 'block' : 'grid')}
              </button>
              <div className={`relative z-10 shrink-0 items-center gap-0.5 ${onInfoPageChange && !featureEnabled('voice_calls') ? 'hidden sm:flex' : 'flex'}`}>
                {activeChat.type === 'dm' &&
                  getDmPeer(activeChat) &&
                  onStartVoiceCall &&
                  featureEnabled('voice_calls') && (
                    <>
                      <button
                        type="button"
                        disabled={isDmBlocked}
                        onClick={() => {
                          haptic('light');
                          const peer = getDmPeer(activeChat);
                          if (peer) {
                            Promise.resolve(onStartVoiceCall(peer)).catch((err) => {
                              setSendError(
                                requestErrorText(err, 'Unable to start voice call right now.')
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
                      <button
                        type="button"
                        disabled={isDmBlocked}
                        onClick={() => {
                          haptic('light');
                          const peer = getDmPeer(activeChat);
                          if (peer) {
                            Promise.resolve(onStartVoiceCall(peer, { video: true })).catch((err) => {
                              setSendError(
                                requestErrorText(err, 'Unable to start video call right now.')
                              );
                            });
                          }
                        }}
                        aria-label="Start video call"
                        title={isDmBlocked ? 'Video calls are disabled while blocked' : 'Video call'}
                        className="grid h-11 w-11 place-items-center rounded-full text-ink transition-colors hover:bg-sunken disabled:opacity-40"
                      >
                        <Video className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </>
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
                      <span className="absolute right-2 top-2 h-2 w-2 gx-pulse-dot rounded-full bg-coral-fill" />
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
              <ListGroup label="Conversation actions">
                <button
                  type="button"
                  onClick={() => {
                    setThreadMenuOpen(false);
                    setInChatSearchOpen(true);
                    setInChatSearchQuery('');
                  }}
                  className="gx-list-row min-h-[52px] w-full text-left text-[16px] font-medium text-ink hover:bg-sunken sm:hidden"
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
                    className="gx-list-row min-h-[52px] w-full text-left text-[16px] font-medium text-ink hover:bg-sunken xl:hidden"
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
                    className="gx-list-row min-h-[52px] w-full text-left text-[16px] font-medium text-ink hover:bg-sunken"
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
                  className="gx-list-row min-h-[52px] w-full text-left text-[16px] font-medium text-ink hover:bg-sunken disabled:opacity-50"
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
                  className="gx-list-row min-h-[52px] w-full text-left text-[16px] font-medium text-ink hover:bg-sunken disabled:opacity-50"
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
                  className="gx-list-row min-h-[52px] w-full text-left text-[16px] font-medium text-ink hover:bg-sunken"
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
                    className={`gx-list-row min-h-[52px] w-full text-left text-[16px] font-medium disabled:opacity-50 ${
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
              </ListGroup>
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
                  className="flex min-h-[48px] min-w-0 flex-1 items-center gap-2.5 rounded-[18px] bg-ds-mint px-3.5 py-1.5 text-left"
                >
                  <Pin className="h-3.5 w-3.5 shrink-0 rotate-45 fill-current text-brand" aria-hidden="true" />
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
                className="gx-chat-wallpaper flex flex-1 flex-col overflow-y-auto overscroll-contain px-3 pt-2 pb-0 sm:px-5"
              >
              {loadingMessages ? (
                <div className="space-y-3 py-2" aria-label="Loading messages">
                  {[false, true, false, true, false].map((mine, i) => (
                    <div key={i} className={`flex ${mine ? 'justify-end' : 'justify-start'}`} aria-hidden="true">
                      <div
                        className={`h-12 gx-shimmer rounded-[22px] bg-sunken ${
                          i % 2 === 0 ? 'w-3/5' : 'w-2/5'
                        }`}
                      />
                    </div>
                  ))}
                </div>
              ) : messagesError ? (
                <div className="py-12 text-center space-y-3" role="alert">
                  <p className="text-sm font-medium text-ink-body dark:text-ink-soft">
                    {messagesError === THREAD_NOT_SAVED
                      ? 'This chat isn’t saved on your phone yet.'
                      : 'We couldn’t load this conversation.'}
                  </p>
                  <p className="text-[14px] text-ink-2">
                    {messagesError === THREAD_NOT_SAVED
                      ? 'It opens by itself when you’re back online. Nothing has been deleted.'
                      : 'Check your connection and try again. Nothing has been deleted.'}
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
                  <span className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-ds-mint text-brand">
                    <MessageSquare className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <p className="ds-headline">No messages yet.</p>
                  <p className="ds-subtitle mt-1.5">Say hello to start the conversation.</p>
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
                              requestErrorText(err, 'Could not load older messages. Check your connection and try again.')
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
                  {activeChat.type !== 'dm' && (
                    /* Explain who can see messages in this room. */
                    <p className="mx-auto mb-3 mt-1 max-w-[260px] text-center text-[13px] leading-snug text-ink-2">
                      {isOfficialChat(activeChat)
                        ? 'Official channel · replies go to the Registry office.'
                        : 'Messages in class rooms are visible to approved members of this class only.'}
                    </p>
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
                    <div className="mb-[3px] mt-2.5 flex flex-col items-center">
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
                            · {formatBubbleTime(msg.createdAt)}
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
                      } mt-[3px] ${!isDeleted && groupedReactions.length ? 'mb-3' : ''} ${
                        realtimeNewMsgIds.has(msg.id) ? 'gx-msg-in' : ''
                      } ${
                        isHighlighted ? 'rounded-[20px] bg-brand-soft p-1.5 -mx-1.5' : ''
                      }`}
                    >
                      <div
                        className="flex max-w-[78%] min-w-0 items-start"
                      >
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
                          data-chat-bubble={msg.id}
                          role="group"
                          tabIndex={isMsgPending || isDeleted ? -1 : 0}
                          aria-label={`Message from ${isMine ? 'you' : msg.senderName}: ${getMessageSnippet(msg).slice(0, 160)}`}
                          aria-haspopup="dialog"
                          aria-keyshortcuts="Enter Shift+F10"
                          onKeyDown={(event) => {
                            if (event.target !== event.currentTarget || isMsgPending || isDeleted) return;
                            if (event.key === 'Enter' || event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
                              event.preventDefault();
                              setActionSheetMsgId(msg.id);
                            }
                          }}
                          style={
                            dragOffset > 0
                              ? { transform: `translateX(${dragOffset}px)`, transition: 'none' }
                              : { transition: 'transform 540ms var(--spring)' }
                          }
                          onTouchStart={
                            !isMsgPending && !isDmBlocked && !isDeleted
                              ? (e) => {
                                  if ((e.target as HTMLElement).closest('button, a, input, textarea')) return;
                                  startLongPress(msg.id);
                                  if (e.touches.length === 1) {
                                    swipeThresholdCrossedRef.current = false;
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
                              const damped = dx <= 48 ? dx : 48 + Math.min(24, (dx - 48) * 0.35);
                              if (dx >= 48 && !swipeThresholdCrossedRef.current) {
                                swipeThresholdCrossedRef.current = true;
                                haptic('light');
                              }
                              setSwipeOffset({ msgId: msg.id, x: damped });
                            }
                          }}
                          onTouchEnd={() => {
                            clearLongPressTimer();
                            if (swipeOffset?.msgId === msg.id && swipeOffset.x >= 48) {
                              startReplyToMessage(msg);
                            }
                            swipeThresholdCrossedRef.current = false;
                            swipeStartRef.current = null;
                            setSwipeOffset(null);
                          }}
                          onTouchCancel={() => {
                            clearLongPressTimer();
                            swipeThresholdCrossedRef.current = false;
                            swipeStartRef.current = null;
                            setSwipeOffset(null);
                          }}
                          onContextMenu={(e) => {
                            if (isMsgPending || isDeleted) return;
                            e.preventDefault();
                            haptic('selection');
                            e.currentTarget.focus({preventScroll:true});
                            setActionSheetMsgId(msg.id);
                          }}
                          onDoubleClick={(event) => {
                            if ((event.target as HTMLElement).closest('button, a, input, textarea')) return;
                            if (!isMsgPending && !isDmBlocked && !isDeleted) {
                              haptic('light');
                              handleToggleReaction(msg.id, MESSAGE_REACTIONS[0].emoji);
                            }
                          }}
                          className={`gx-message-bubble relative max-w-full select-text rounded-[22px] px-3.5 pb-1.5 pt-2 text-[16px] leading-[1.3] ${
                            isMine
                              ? 'gx-bubble-me rounded-br-[8px]'
                              : 'gx-bubble-them rounded-bl-[8px] text-ink'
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

                          {/* Forwarded credit names the original author so a forward
                              is never mistaken for the sender's own words. */}
                          {!isDeleted && msg.isForwarded && (
                            <span
                              data-forwarded-label="true"
                              className={`mb-0.5 flex items-center gap-1 text-[12px] font-semibold leading-snug ${
                                isMine ? 'text-white/85' : 'text-ink-2'
                              }`}
                            >
                              <Forward className="h-3 w-3 flex-none" aria-hidden="true" />
                              Forwarded{msg.forwardedFromName ? ` · ${msg.forwardedFromName}` : ''}
                            </span>
                          )}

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
                                {formatBubbleTime(msg.createdAt)}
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
                                  onClick={(e) =>
                                    setLightboxImage({
                                      src: msg.mediaData!,
                                      fileName: msg.fileName || 'gsu-photo.jpg',
                                      caption:
                                        msg.text && msg.text !== `Photo: ${msg.fileName}`
                                          ? msg.text
                                          : undefined,
                                      originRect: e.currentTarget.getBoundingClientRect(),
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
                              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[12px]">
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
                                        requestErrorText(err, 'Unable to save image.')
                                      );
                                    }
                                  }}
                                  className={`-my-1.5 ms-auto inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors ${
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
                                <div className="gx-doc-card min-w-0 max-w-[300px]">
                                  <div className={`gx-doc-row mb-1 flex min-w-0 items-center gap-1 rounded-[14px] ${isMine ? 'bg-white/15' : 'bg-black/[.06] dark:bg-white/[.06]'}`}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        downloadChatDocument(msg.mediaData!, msg.fileName || 'document').catch(err => {
                                          setSendError(requestErrorText(err, 'Unable to download document.'));
                                        });
                                      }}
                                      aria-label={`Download ${msg.fileName || 'document'}`}
                                      className="gx-doc-open flex min-h-[58px] min-w-0 flex-1 items-center gap-2.5 p-2.5 text-left"
                                    >
                                      <span className="gx-doc-icon grid h-[38px] w-[38px] shrink-0 place-items-center rounded-[10px] bg-brand-fill text-on-brand">
                                        <FileText className="h-[20px] w-[20px]" aria-hidden="true" />
                                      </span>
                                      <span className="min-w-0 flex-1">
                                        <span className="gx-doc-name block max-w-[150px] truncate text-[15px] font-semibold leading-[1.3]" title={msg.fileName}>
                                          {renderHighlightedText(msg.fileName || 'Document')}
                                        </span>
                                        <span className={`block text-[12px] leading-[1.3] ${isMine ? 'text-white/80' : 'text-ink-2'}`}>
                                          {formatFileSize(msg.fileSizeBytes || 0).replace(/\.0(?=\s)/, '')}
                                        </span>
                                      </span>
                                    </button>
                                    {canPreview && (
                                      <button type="button"
                                        onClick={async () => {
                                          try {
                                            const signedUrl = await getSignedChatFileUrl(msg.mediaData!);
                                            setPreviewFile({fileName:msg.fileName || 'Document', mimeType:msg.mimeType, dataUrl:signedUrl,
                                              subtitle:`${badge} · ${formatFileSize(msg.fileSizeBytes || 0)}`});
                                          } catch (err) {setSendError(requestErrorText(err, 'Unable to preview document.'));}
                                        }}
                                        aria-label={`Preview ${msg.fileName || 'document'}`}
                                        className="mr-1 grid h-11 w-11 shrink-0 place-items-center rounded-full text-current hover:bg-black/10">
                                        <Eye className="h-4 w-4" aria-hidden="true" />
                                      </button>
                                    )}
                                  </div>
                                  {msg.text && msg.text !== `Document: ${msg.fileName}` && (
                                    <p className="text-[16px] leading-[1.3] whitespace-pre-wrap break-words">
                                      {renderHighlightedText(msg.text)}
                                    </p>
                                  )}
                                </div>
                              );
                            })()
                          ) : msg.messageType === 'event' && msg.eventTitle ? (
                            <div
                              className={`min-w-0 max-w-[300px] rounded-xl p-3 space-y-2 border ${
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
                              className={`min-w-0 max-w-[300px] rounded-xl p-3 space-y-2.5 border ${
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
                                    className={`text-[12px] break-words mt-0.5 ${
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
                                <div className="min-w-0 sm:min-w-[270px] space-y-2.5 pt-0.5">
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
                            <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-[16px] leading-[1.3]">
                              {renderHighlightedText(msg.text)}
                            </p>
                          )}

                          {!isDeleted && (
                            <div
                              className={`mt-0.5 flex items-center justify-end gap-1 text-[11px] leading-[1.3] ${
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
                              <span className="tabular-nums">{formatBubbleTime(msg.createdAt)}</span>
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
                      {!isDeleted && groupedReactions.length > 0 && (
                        <div
                          className="absolute -bottom-3 right-2.5 z-10 flex flex-wrap justify-end"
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
                              aria-label={`${group.count} reaction${group.count === 1 ? '' : 's'} by ${group.users.join(', ')}`}
                              aria-pressed={group.reactedByMe}
                              className="-my-2.5 inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-1"
                            >
                              <span
                                className={`inline-flex h-[20px] items-center gap-1 rounded-full px-1.5 text-[13px] shadow-[0_2px_6px_rgba(0,0,0,0.16)] ring-[0.5px] ${
                                  group.reactedByMe
                                    ? 'bg-brand-soft text-brand-ink ring-brand/40'
                                    : 'bg-surface text-ink ring-line'
                                }`}
                              >
                                <NotoEmoji emoji={group.emoji} className="h-5 w-5" />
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

                        </div>
                      </div>
                      </div>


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
              </div>

              {showScrollToBottom && (
                <button
                  type="button"
                  onClick={jumpToBottom}
                  aria-label="Scroll to latest messages"
                  className="glass gx-press absolute bottom-4 right-4 z-10 inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[13px] font-bold text-ink shadow-float"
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

            {/* Final: floating 44px composer; grows for multiline drafts. */}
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
              <div className="relative flex w-full min-w-0 items-center gap-2 px-3 pb-[max(14px,env(safe-area-inset-bottom,0px))] pt-1.5 sm:px-4 sm:pb-4">
                <button
                  type="button"
                  onClick={cancelVoiceRecording}
                  aria-label="Cancel voice recording"
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-line bg-surface text-coral-ink"
                >
                  <Trash2 className="h-5 w-5" aria-hidden="true" />
                </button>

                <div
                  className="flex min-h-[48px] min-w-0 flex-1 items-center justify-between gap-2 rounded-full border border-coral/25 bg-coral-soft px-4"
                  style={
                    voiceSlideDx < 0
                      ? { transform: `translateX(${Math.max(-96, voiceSlideDx)}px)`, transition: 'none' }
                      : { transition: 'transform 320ms var(--spring-soft)' }
                  }
                >
                  <span className="inline-flex min-w-0 items-center gap-2 text-[14px] font-semibold text-coral-ink">
                    <span className="h-2 w-2 shrink-0 gx-pulse-dot rounded-full bg-coral-fill" aria-hidden="true" />
                    <span className="sr-only">Recording</span>
                    <span className="hidden truncate sm:inline" aria-hidden="true">
                      {voiceSlideHint === 'cancel'
                        ? 'Release to cancel'
                        : voiceSlideHint === 'lock' || voiceLocked
                          ? 'Locked · tap send'
                          : 'Slide left to cancel'}
                    </span>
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
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-dashed ${
                    viewOnceVoice
                      ? 'border-brand bg-brand text-on-brand'
                      : 'border-line bg-surface text-ink-2'
                  }`}
                >
                  {/* A bare '1' told the reader nothing; this is the view-once
                      toggle, so it wears the same eye-off glyph the app uses
                      for that idea elsewhere. */}
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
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
              <div className="relative flex w-full min-w-0 items-center gap-2 px-2.5 pb-[max(24px,env(safe-area-inset-bottom))] pt-1.5 sm:px-4 sm:pb-4">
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
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-dashed ${
                    viewOnceVoice
                      ? 'border-brand bg-brand text-on-brand'
                      : 'border-line bg-surface text-ink-2'
                  }`}
                >
                  {/* A bare '1' told the reader nothing; this is the view-once
                      toggle, so it wears the same eye-off glyph the app uses
                      for that idea elsewhere. */}
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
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
              <div className="relative shrink-0 px-2.5 pb-[max(24px,env(safe-area-inset-bottom))] pt-1.5 sm:px-4 sm:pb-4">
                <form onSubmit={handleSend} aria-label="Message composer" className="flex w-full min-w-0 items-end gap-2">
                  {!editingMessage && (
                    <button
                      type="button"
                      data-attachment-area="true"
                      onClick={() => {
                        haptic('light');
                        setAttachmentMenuOpen((prev) => !prev);
                      }}
                      aria-label={attachmentMenuOpen ? 'Close attachment menu' : 'Attach'}
                      aria-expanded={attachmentMenuOpen}
                      aria-haspopup="dialog"
                      className={`gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line transition-colors ${
                        attachmentMenuOpen
                          ? 'bg-tint-bg text-brand'
                          : 'glass text-ink'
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

                  <div className="gx-composer-field glass flex min-h-[44px] min-w-0 flex-1 items-end rounded-[22px] pl-4 pr-1 focus-within:border-focus">
                    <textarea
                      ref={composerInputRef}
                      rows={1}
                      disabled={Boolean(editingMessage && savingEdit)}
                      value={draft}
                      onChange={(e) => {
                        handleDraftChange(e.target.value);
                        if (attachmentMenuOpen) setAttachmentMenuOpen(false);
                      }}
                      maxLength={2000}
                      onKeyDown={(event) => {
                        // Enter sends; Shift+Enter adds a line. Never submit an
                        // unfinished IME composition (keyCode 229 on older WebViews).
                        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) {
                          event.preventDefault();
                          event.currentTarget.form?.requestSubmit();
                        }
                      }}
                      // Keep the composer prompt brief so it fits on narrow screens.
                      placeholder={editingMessage ? 'Edit your message…' : 'Message'}
                      aria-label="Message"
                      className="block min-h-[44px] w-full min-w-0 flex-1 resize-none overflow-y-auto bg-transparent py-2.5 pr-1 text-[17px] leading-[1.4] text-ink placeholder:whitespace-nowrap placeholder:text-ink-3 focus:outline-none"
                    />
                    {!editingMessage && (
                      <button type="button" onClick={() => openAttachmentFile(cameraInputRef.current)} aria-label="Take a photo" className="gx-composer-camera gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2">
                        <Camera className="h-5 w-5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {editingMessage ? (
                    <button
                      type="submit"
                      disabled={savingEdit || !draft.trim()}
                      onClick={() => haptic('light')}
                      aria-label="Save edited message"
                      className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-fill text-on-brand disabled:opacity-50"
                    >
                      <Check className="h-5 w-5" aria-hidden="true" />
                    </button>
                  ) : draft.trim().length > 0 ? (
                    <button
                      type="submit"
                      onClick={() => haptic('light')}
                      aria-label="Send message"
                      className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-fill text-on-brand"
                    >
                      <Send className="h-5 w-5 -translate-x-[1px]" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        if (sendingVoice || e.button !== 0) return;
                        e.currentTarget.setPointerCapture(e.pointerId);
                        const hold = {
                          pointerId: e.pointerId,
                          startX: e.clientX,
                          startY: e.clientY,
                          startedAt: Date.now(),
                          timerId: null as number | null,
                          held: false,
                          cancelled: false,
                          locked: false,
                        };
                        hold.timerId = window.setTimeout(() => {
                          if (!voiceHoldRef.current || voiceHoldRef.current.pointerId !== e.pointerId) return;
                          voiceHoldRef.current.held = true;
                          haptic('medium');
                          setAttachmentMenuOpen(false);
                          setVoiceLocked(false);
                          setVoiceSlideDx(0);
                          setVoiceSlideHint(null);
                          void startVoiceRecording();
                        }, 180);
                        voiceHoldRef.current = hold;
                      }}
                      onPointerMove={(e) => {
                        const hold = voiceHoldRef.current;
                        if (!hold || hold.pointerId !== e.pointerId || !hold.held || hold.cancelled || hold.locked) return;
                        const dx = e.clientX - hold.startX;
                        const dy = e.clientY - hold.startY;
                        if (dx < -10) setVoiceSlideDx(dx);
                        if (dx <= -72) {
                          hold.cancelled = true;
                          setVoiceSlideHint('cancel');
                          haptic('warning');
                          setVoiceSlideDx(0);
                          cancelVoiceRecording();
                          return;
                        }
                        if (dy <= -64) {
                          hold.locked = true;
                          setVoiceLocked(true);
                          setVoiceSlideHint('lock');
                          setVoiceSlideDx(0);
                          haptic('success');
                        } else if (dx < -24) {
                          setVoiceSlideHint('cancel');
                        } else if (dy < -24) {
                          setVoiceSlideHint('lock');
                        } else {
                          setVoiceSlideHint(null);
                        }
                      }}
                      onPointerUp={(e) => {
                        const hold = voiceHoldRef.current;
                        if (!hold || hold.pointerId !== e.pointerId) return;
                        if (hold.timerId !== null) window.clearTimeout(hold.timerId);
                        voiceHoldRef.current = null;
                        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                          e.currentTarget.releasePointerCapture(e.pointerId);
                        }
                        setVoiceSlideDx(0);
                        if (!hold.held) {
                          // Short tap fallback: open standard locked recording controls
                          haptic('light');
                          setAttachmentMenuOpen(false);
                          setVoiceLocked(true);
                          void startVoiceRecording();
                          return;
                        }
                        if (hold.cancelled || hold.locked) {
                          setVoiceSlideHint(null);
                          return;
                        }
                        // Released after hold without locking: send immediately if >= 1s, else preview
                        setVoiceSlideHint(null);
                        if (Date.now() - recordingStartedAtRef.current >= 900) {
                          void sendVoiceRecordingNow();
                        } else {
                          stopAndPreviewVoiceRecording();
                        }
                      }}
                      onPointerCancel={() => {
                        const hold = voiceHoldRef.current;
                        if (hold?.timerId !== null && hold?.timerId !== undefined) window.clearTimeout(hold.timerId);
                        voiceHoldRef.current = null;
                        setVoiceSlideDx(0);
                        setVoiceSlideHint(null);
                      }}
                      disabled={sendingVoice}
                      aria-label="Hold or tap to record voice note"
                      className="gx-press grid h-11 w-11 shrink-0 touch-none place-items-center rounded-full bg-brand-fill text-on-brand disabled:opacity-40"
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

      <ChatAttachSheet
        open={Boolean(attachmentMenuOpen && activeChat && !editingMessage && !isDmBlocked)}
        onClose={() => setAttachmentMenuOpen(false)}
        onPhoto={() => openAttachmentFile(galleryInputRef.current)}
        onCamera={() => openAttachmentFile(cameraInputRef.current)}
        onFile={() => openAttachmentFile(documentInputRef.current)}
        onPoll={() => activeChat?.type === 'dm' ? setAttachmentUnavailable('poll') : openPollCreator()}
        onLocation={() => setAttachmentUnavailable('location')}
        onEvent={openEventCreator}
        onContact={openContactPicker}
      />

      <GlassSheet open={Boolean(attachmentUnavailable)} onClose={() => setAttachmentUnavailable(null)} title={attachmentUnavailable === 'location' ? 'Location' : 'Poll'}>
        <p className="text-[15px] text-ink-2">{attachmentUnavailable === 'location' ? 'Live location sharing is not available in this app. Your location has not been requested or shared.' : 'Polls can only be created in group conversations. Nothing has been sent.'}</p>
      </GlassSheet>

      <ChatSafetySheet
        action={safetyAction}
        firstName={shortName(activeChat && getDmPeer(activeChat)?.fullName, 'member')}
        blocked={Boolean(activeChat && currentUser.blockedUsers?.includes(getDmPeer(activeChat)?.uid || ''))}
        classRoom={activeChat?.type === 'department'}
        busy={safetyBusy} error={safetyError}
        onClose={() => { if (!safetyLock.current) setSafetyAction(null); }}
        onConfirm={() => void performSafetyAction()}
        onReport={reason => void performSafetyAction(reason)}
      />

      {/* Report Message Sheet */}
      {reportingMessage && (
        <ReportMessageSheet
          reportingMessage={reportingMessage}
          messageSnippet={getMessageSnippet(reportingMessage)}
          reportReason={reportReason}
          onReasonChange={setReportReason}
          reportDetails={reportDetails}
          onDetailsChange={setReportDetails}
          submittingReport={submittingReport}
          onSubmit={handleSubmitReport}
          onClose={() => setReportingMessage(null)}
        />
      )}

      {/* New chat sheet */}
      {newChatOpen && (
        <NewChatSheet
          open={newChatOpen}
          currentUser={currentUser}
          newChatQuery={newChatQuery}
          onQueryChange={setNewChatQuery}
          newChatPeople={newChatPeople}
          newChatBusyUid={newChatBusyUid}
          onBusyUidChange={setNewChatBusyUid}
          canPostNotice={canPostNotice}
          onOpenCreateGroup={() => {
            setNewChatOpen(false);
            if (onOpenCreateGroup) onOpenCreateGroup();
            else setCreateGroupOpen(true);
          }}
          onBrowsePeople={onBrowsePeople}
          onFindPeople={onOpenSearch ?? onBrowsePeople}
          onOpenAnnouncements={onOpenAnnouncements}
          onSelectChat={onSelectChat}
          onClose={() => {
            setNewChatOpen(false);
            setNewChatQuery('');
          }}
        />
      )}

      <ForwardMessageSheet
          message={forwardingMsg}
          currentUserUid={currentUser.uid}
          forwardingChatId={forwardingChatId}
          targets={[...sortedChats.pinned, ...sortedChats.groups, ...sortedChats.dms]
            .filter(
              (chat, index, list) =>
                chat.id !== forwardingMsg?.chatId &&
                list.findIndex((c) => c.id === chat.id) === index,
            )
            .map((chat) => {
              const peer = getDmPeer(chat);
              return {
                id: chat.id,
                title: getChatDisplayTitle(chat),
                subtitle:
                  chat.type === 'dm'
                    ? peer?.department || 'Direct message'
                    : (chatRowRoomTag(chat) ?? 'Group'),
                isGroup: chat.type !== 'dm',
                photoURL: peer?.photoURL,
                avatarId: peer?.avatarId,
              };
            })}
          onForward={handleForwardMessage}
          onClose={() => {
            setForwardingMsg(null);
            setForwardingChatId(null);
          }}
        />

      {featureEnabled('voice_calls') && (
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
            refreshChatsNow();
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
            refreshChatsNow();
            onSelectChat(chatId);
          }}
        />
      )}

      <ChatAttachmentModals
        activeChat={activeChat}
        currentUser={currentUser}
        attachmentError={attachmentError}
        contactsLoading={contactsLoading}
        contactsError={error}
        onRetryContacts={onRetry}
        contactSearchPending={contactSearch.trim().length >= 2 && contactSearchState?.query !== contactSearch.trim()}
        contactSearchFailed={Boolean(contactSearchState?.query === contactSearch.trim() && contactSearchState?.failed)}
        onRetryContactSearch={() => setContactSearchRetry(n => n + 1)}
        pollModalOpen={pollModalOpen}
        onClosePollModal={() => setPollModalOpen(false)}
        pollQuestion={pollQuestion}
        onPollQuestionChange={setPollQuestion}
        pollOptions={pollOptions}
        onPollOptionsChange={setPollOptions}
        pollFormError={pollFormError}
        sendingPoll={sendingPoll}
        onCreatePollSubmit={handleCreatePollSubmit}
        imageDraft={imageDraft}
        onClearImageDraft={clearImageDraft}
        viewOncePhoto={viewOncePhoto}
        onToggleViewOncePhoto={() => setViewOncePhoto((v) => !v)}
        mediaCaption={mediaCaption}
        onMediaCaptionChange={setMediaCaption}
        sendingMedia={sendingMedia}
        onSendImageDraft={handleSendImageDraft}
        docDraft={docDraft}
        onClearDocDraft={() => setDocDraft(null)}
        onSendDocDraft={handleSendDocDraft}
        eventModalOpen={eventModalOpen}
        onCloseEventModal={() => setEventModalOpen(false)}
        upcomingCalendarEvents={upcomingCalendarEvents}
        onSendCalendarPresetEvent={handleSendCalendarPresetEvent}
        eventFormError={eventFormError}
        eventTitle={eventTitle}
        onEventTitleChange={setEventTitle}
        eventDate={eventDate}
        onEventDateChange={setEventDate}
        eventTime={eventTime}
        onEventTimeChange={setEventTime}
        eventVenue={eventVenue}
        onEventVenueChange={setEventVenue}
        eventNotes={eventNotes}
        onEventNotesChange={setEventNotes}
        sendingEvent={sendingEvent}
        onSendCustomEvent={handleSendCustomEvent}
        contactModalOpen={contactModalOpen}
        onCloseContactModal={() => setContactModalOpen(false)}
        contactSearch={contactSearch}
        onContactSearchChange={setContactSearch}
        filteredContactCandidates={filteredContactCandidates}
        sendingContact={sendingContact}
        onShareContact={handleShareContact}
      />

      {/* §08 Message action sheet: 44px reactions + full action rows */}
      <MessageActionSheet
        actionSheetMsg={actionSheetMsg}
        anchor={actionSheetMsg ? msgRefs.current[actionSheetMsg.id]?.querySelector<HTMLElement>('[data-chat-bubble]') ?? null : null}
        onMessageInfo={setMessageInfo}
        onDeleteForMe={setHideMessageTarget}
        activeChat={activeChat}
        currentUser={currentUser}
        pendingMessageIds={pendingMessageIds}
        isDmBlocked={isDmBlocked}
        starredIdSet={starredIdSet}
        copiedMsgId={copiedMsgId}
        starringMsgId={starringMsgId}
        pinningMsgBusy={pinningMsgBusy}
        getMessageSnippet={getMessageSnippet}
        onClose={() => setActionSheetMsgId(null)}
        onStartReply={startReplyToMessage}
        onStartForward={setForwardingMsg}
        onCopyText={(msg) => void handleCopyMessageText(msg)}
        onToggleStar={(msg) => void handleToggleStarMessage(msg)}
        onTogglePinInGroup={(msg) => void handleTogglePinMessageInGroup(msg)}
        onStartEdit={startEditMessage}
        onReport={setReportingMessage}
        onRequestDelete={setConfirmDeleteMsg}
        onToggleReaction={handleToggleReaction}
      />

      <MessageInfoSheet
        message={messageInfo?.chatId === activeChatId ? messageInfo : null}
        receipts={readReceipts}
        queued={Boolean(messageInfo && pendingMessageIds.has(messageInfo.id))}
        onClose={() => setMessageInfo(null)}
      />
      <GlassSheet
        open={Boolean(hideMessageTarget && hideMessageTarget.chatId === activeChatId)}
        title="Delete message?"
        subtitle="This removes it for you. Others can still see it."
        onClose={() => setHideMessageTarget(null)}
        footer={<div className="flex gap-2">
          <button type="button" onClick={() => setHideMessageTarget(null)} className="min-h-[44px] flex-1 rounded-full bg-fill px-4 text-ink">Cancel</button>
          <button type="button" className="min-h-[44px] flex-1 rounded-full bg-danger px-4 font-semibold text-danger-on" onClick={() => {
            if (!hideMessageTarget || hideMessageTarget.chatId !== activeChatId) return;
            try {
              const persisted = hideMessageForMe(hideMessageTarget.id);
              if (replyingTo?.id === hideMessageTarget.id) setReplyingTo(null);
              if (editingMessage?.id === hideMessageTarget.id) { setEditingMessage(null); setEditDraft(''); }
              setHideMessageTarget(null);
              if (!persisted) setSendError('Message hidden for this session. Device storage is unavailable, so it may return after reload.');
            } catch (error) { setSendError(requestErrorText(error, 'Could not hide this message.')); setHideMessageTarget(null); }
          }}>Delete for me</button>
        </div>}
      ><p className="text-[14px] leading-relaxed text-ink-2">Only this device is affected. The original message stays in the conversation for other members.</p></GlassSheet>

      {/* Delete Message for Everyone Confirmation */}
      {confirmDeleteMsg && activeChat && (
        <DeleteMessageSheet
          confirmDeleteMsg={confirmDeleteMsg}
          chatDisplayTitle={getChatDisplayTitle(activeChat)}
          currentUserUid={currentUser.uid}
          messageSnippet={getMessageSnippet(confirmDeleteMsg)}
          deletingMsgBusy={deletingMsgBusy}
          onConfirm={handleConfirmDeleteMessage}
          onClose={() => setConfirmDeleteMsg(null)}
        />
      )}

      {/* Starred Messages Modal */}
      {starredModalOpen && (
        <StarredMessagesModal
          starredMessages={starredMessages}
          onClose={() => setStarredModalOpen(false)}
          onUnstar={(messageId) => unstarMessageForUser(currentUser.uid, messageId)}
          onJumpToMessage={(chatId, messageId) => {
            setStarredModalOpen(false);
            setGroupInfoOpen(false);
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
      {groupInfoOpen && activeChat && (activeChat.type !== 'dm' || onInfoPageChange) && (
        <GroupInfoDrawer
          page={Boolean(onInfoPageChange)}
          pageActive={isActive}
          peer={activeChat.type === 'dm' ? getDmPeer(activeChat) ?? undefined : undefined}
          activeChat={activeChat}
          currentUser={currentUser}
          displayTitle={getChatDisplayTitle(activeChat)}
          groupInfoTab={groupInfoTab}
          onTabChange={setGroupInfoTab}
          groupMemberQuery={groupMemberQuery}
          onMemberQueryChange={setGroupMemberQuery}
          groupInfoMembers={groupInfoMembers}
          approvedUsers={approvedUsers}
          activeGroupOnlineCount={activeGroupOnlineCount}
          groupInfoDmBusyUid={groupInfoDmBusyUid}
          membersLoading={groupMembersLoading}
          membersError={groupMembersError}
          onRetryMembers={() => setGroupMembersRetry(value => value + 1)}
          muting={mutingChatId === activeChat.id}
          pinning={pinningChatId === activeChat.id}
          status={reportBanner}
          error={sendError || chatPinNotice}
          groupHubData={groupHubData}
          isMuted={mutedChatIds.has(activeChat.id)}
          isPinned={pinnedChatSet.has(activeChat.id)}
          starredMessages={starredMessages}
          onClose={() => setGroupInfoOpen(false)}
          onConversationOptions={onInfoPageChange ? () => {
            setGroupInfoOpen(false);
            setThreadMenuOpen(true);
          } : undefined}
          blocked={Boolean(currentUser.blockedUsers?.includes(getDmPeer(activeChat)?.uid || ''))}
          onReport={() => openSafetyAction('report')}
          onBlock={() => openSafetyAction('block')}
          onLeave={() => openSafetyAction(activeChat.sourceGroupType === 'custom' ? 'leave' : 'managed')}
          onStartSearch={() => {
            if (onOpenSearch && onInfoPageChange) { onOpenSearch(); return; }
            setGroupInfoOpen(false);
            setInChatSearchOpen(true);
            setInChatSearchQuery('');
          }}
          onToggleMute={() => void handleToggleMuteChat(activeChat.id)}
          onTogglePin={() => void handleTogglePinChat(activeChat.id)}
          onOpenPrivacy={onOpenChatSettings ? () => onOpenChatSettings('settings/privacy') : undefined}
          onOpenStarred={() => {
            if (onOpenChatSettings) { onOpenChatSettings('settings/saved'); return; }
            if (!onInfoPageChange) setGroupInfoOpen(false);
            setStarredModalOpen(true);
          }}
          onArchiveChat={() => {
            setGroupInfoOpen(false);
            handleArchiveChat(activeChat.id, true);
            onSelectChat(null);
          }}
          onOpenUserProfile={openUserProfile}
          onMessageGroupMember={handleMessageGroupMember}
          onOpenLightbox={setLightboxImage}
          onPreviewFile={setPreviewFile}
          onScrollToMessage={scrollToMessage}
          onError={setSendError}
        />
      )}

      {/* Secure View-Once Photo / Voice Note Modal */}
      {activeViewOnceModal && (
        <ViewOnceMediaModal
          payload={activeViewOnceModal}
          onClose={() => setActiveViewOnceModal(null)}
        />
      )}

      {/* Fullscreen Image Lightbox */}
      {lightboxImage && (
        <ImageLightboxModal
          image={lightboxImage}
          onClose={() => setLightboxImage(null)}
          onDownloadError={setSendError}
        />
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
            refreshChatsNow();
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
        <LiveRadarModal
          activeChat={activeChat}
          displayTitle={getChatDisplayTitle(activeChat)}
          radarStatusDraft={radarStatusDraft}
          onStatusChange={setRadarStatusDraft}
          radarCourseDraft={radarCourseDraft}
          onCourseChange={setRadarCourseDraft}
          radarVenueDraft={radarVenueDraft}
          onVenueChange={setRadarVenueDraft}
          radarNoteDraft={radarNoteDraft}
          onNoteChange={setRadarNoteDraft}
          radarExamTitleDraft={radarExamTitleDraft}
          onExamTitleChange={setRadarExamTitleDraft}
          radarExamAtDraft={radarExamAtDraft}
          onExamAtChange={setRadarExamAtDraft}
          radarFormError={radarFormError}
          radarSaving={radarSaving}
          onSave={handleSaveRadar}
          onClear={handleClearRadar}
          onClose={() => setRadarModalOpen(false)}
        />
      )}

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  );
};
