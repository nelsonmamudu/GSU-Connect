import { collectExportPages } from './exportPagination';
import {proofFileName} from '../utils/proof';
import { buildMyDataExport, readMessageText, type MyDataExport } from '../utils/dataExport';
import { normalizeGpaState, type StoredGpaState } from '../utils/gpaState';
import { withTimeout } from '../utils/timeout';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { isMediaBucket } from '../lib/uploadMedia';
import { uploadPublicMedia } from '../lib/mediaStorage';
import { teardownPushForSignOut } from '../lib/pushState';
import { PRIVATE_CAMPUS_MEDIA } from '../config/storageFlags';
import { featureEnabled } from '../lib/featureFlags';
import { LAUNCH_SCOPE } from '../config/launchScope';
import {
  POLL_DURATION_MS,
  buildPollTallies,
  buildPostPoll,
  validatePollDraft,
  type PollDraft,
  type PollTallyRow,
} from '../lib/postPolls';
import {
  signUpUser as authSignUpUser,
  uploadIdCardFile,
  verifyOwnPassword,
  type SignUpInput,
} from './authService';
import {
  AcademicLevel,
  AcademicResource,
  AccountLifecycleStatus,
  AccountType,
  Announcement,
  ANNOUNCEMENTS_READ_KEY,
  appRoleToDbRole,
  AppTimestamp,
  AppUser,
  CalendarEvent,
  CalendarEventType,
  CalendarLevel,
  CallLogOutcome,
  CampusConfession,
  AnnouncementAudience,
  CampusStatus,
  ChatInvite,
  ChatMember,
  ChatMessage,
  ChatReadReceipt,
  ChatThread,
  ChatType,
  ChatTypingStatus,
  ConfessionCategory,
  ConfessionStatus,
  CustomGroupScope,
  dbRoleToAppRole,
  DEFAULT_ALLOWED_EMAIL_DOMAIN,
  DEFAULT_GSU_DEPARTMENTS,
  DELETED_MESSAGE_PLACEHOLDER,
  DepartmentItem,
  DbUserRole,
  formatAudioDuration,
  formatCallLogDuration,
  formatLevelLabel,
  getCustomGroupAccessKeys,
  getMessageSnippet,
  isAdminRole,
  isApproverRole,
  isContentModeratorRole,
  isValidEmailDomain,
  MarketplaceCategory,
  MarketplaceCondition,
  MarketplaceListing,
  MarketplaceListingType,
  type Deal,
  type DealCategory,
  type DealCode,
  type DealReportReason,
  MarketplaceStatus,
  MAX_AVATAR_BYTES,
  MAX_CHAT_DOCUMENT_BYTES,
  MAX_CHAT_IMAGE_BYTES,
  MAX_GROUP_MEMBERS,
  MAX_MARKETPLACE_IMAGE_BYTES,
  MAX_MESSAGE_CONTENT_LENGTH,
  MAX_PINNED_CHATS,
  MAX_RESOURCE_FILE_BYTES,
  MAX_STATUS_IMAGE_BYTES,
  MAX_VOICE_NOTE_BYTES,
  MessageType,
  ModerationReport,
  Moment,
  MyAccountStatus,
  normalizeEmailDomain,
  normalizeIdNumber,
  PRESET_AVATARS,
  RadarStatusType,
  ReplyTarget,
  ReportReason,
  RequestedRole,
  ResourceCategory,
  ResourceLevel,
  ScopeTier,
  PostAudience,
  RideErrandPost,
  RideErrandStatus,
  RideErrandType,
  sanitizeChatPreviewText,
  slugify,
  StarredMessage,
  STATUS_BG_COLORS,
  STATUS_TTL_MS,
  StatusType,
  TextCardStyle,
  toAppTimestamp,
  toMillis,
  UserRole,
  UserStatus,
  VoiceCallSession,
  VoiceCallStatus,
} from '../types';
import { downloadDataUrl } from '../utils/fileHelpers';
import { friendlyWorkspaceError } from '../lib/offlineMessages';
import {
  readCampusCache,
  writeCachedAnnouncements,
  writeCachedCalendarEvents,
} from '../lib/campusCache';

export * from './authService';

export async function signUpUser(input: SignUpInput): Promise<AppUser> {
  return authSignUpUser(input);
}

export const PUBLIC_PROFILE_COLUMNS =
  'id, full_name, role, status, matric_no, staff_id, department, level, photo_url, avatar_id, last_seen, study_courses, study_bio, is_alumni, is_exempt, verify_deadline, alumni_verified_at, expires_at, created_at';

const OWN_PROFILE_COLUMNS =
  'id, full_name, role, status, matric_no, staff_id, faculty, department, level, photo_url, avatar_id, last_seen, study_courses, study_bio, email, phone, blocked_users, id_card_path, rejection_reason, assigned_reviewer_id, is_alumni, is_exempt, verify_deadline, alumni_verified_at, expires_at, created_at, updated_at';

// Deliberately excludes author_id: anonymous whispers must never ship their
// author key to other clients. author_department is NULL on anonymous rows.
// `named_author_id` (20261347) is the one identity a reader may have: the
// database hands out the author's key when and only when the post was published
// named, which is what row 83's Block needs and nothing more.
const PUBLIC_CONFESSION_COLUMNS =
  'id, content, status, created_at, post_as, author_name, author_department, named_author_id, parent_confession_id, media_url, media_type, text_style, expires_at, poll_question, poll_options, poll_ends_at';

/* 20261347 is not applied on every project this code runs against, and a select
   that names a column the database does not have fails the whole request — which
   would take the feed down to gain a Block row. So each confessions read asks for
   the full list, and if the server answers that `named_author_id` is missing it
   asks again without it. The fallback costs exactly one thing: rows arrive with no
   author key, so the feed offers no Block (the menu keeps Mute), which is the true
   state of a project that has not run the migration yet rather than a broken one. */
/* The two columns this branch adds and that an older project does not have. A select
   naming a column the database lacks fails the WHOLE request, so a read that is refused
   for one of them is retried without it and the feature it feeds simply is not offered —
   which is the true state of a project that has not run the migration. */
/* Row 088 adds `text_style` to the same list for the same reason: 20261348 is not applied on
   every project, and a select that names a column the database does not have fails the WHOLE
   feed read. Dropping it costs one feature — no colour cards — and the feed keeps working. */
const OPTIONAL_CONFESSION_COLUMNS = ['named_author_id', 'parent_confession_id', 'text_style'];

function dropMissingSelectColumn(
  select: string,
  error: { message?: string } | null | undefined,
): string | null {
  const msg = error?.message || '';
  let next = select;
  for (const col of OPTIONAL_CONFESSION_COLUMNS) {
    if (new RegExp(col, 'i').test(msg)) next = next.replace(`, ${col}`, '');
  }
  return next === select ? null : next;
}

const USERS_PAGE_SIZE = 30;
const PENDING_PAGE_SIZE = 50;
const ANNOUNCEMENTS_PAGE_SIZE = 30;
const EVENTS_PAGE_SIZE = 50;
const RESOURCES_PAGE_SIZE = 30;
const MARKETPLACE_PAGE_SIZE = 30;
const STATUSES_PAGE_SIZE = 40;
const RIDES_PAGE_SIZE = 30;
const CONFESSIONS_PAGE_SIZE = 40;
const REPORTS_PAGE_SIZE = 30;
const CHAT_MESSAGES_PAGE_SIZE = 50;
// Ambient sync ceiling for `chats`/`chat_members` signals. Structural changes
// are rare, and UI-initiated ones call `refreshChatsNow()` instead of waiting
// this out — see the create-group / open-or-create-DM paths in ChatsView.
const CHAT_REFRESH_DEBOUNCE_MS = 15_000;

export type WorkspaceErrorScope =
  | 'members'
  | 'chats'
  | 'notices'
  | 'calendar'
  | 'library'
  | 'market'
  | 'statuses'
  | 'rides'
  | 'confessions'
  | 'reports';

export interface WorkspacePaginationState {
  hasMoreApprovedUsers: boolean;
  hasMorePendingUsers: boolean;
  hasMoreAllUsers: boolean;
  hasMoreAnnouncements: boolean;
  hasMoreCalendarEvents: boolean;
  hasMoreResources: boolean;
  hasMoreMarketplace: boolean;
  hasMoreStatuses: boolean;
  hasMoreRideErrands: boolean;
  hasMoreConfessions: boolean;
  hasMoreReports: boolean;
}

export interface WorkspaceDataHandle {
  unsubscribe: () => void;
  refreshBroadcastChats: () => void;
  refreshCalendarEvents: () => void;
  retryAll: () => void;
  loadMore: (key: keyof WorkspacePaginationState) => Promise<void>;
}

export interface ChatRoomHandle {
  unsubscribe: () => void;
  loadOlderMessages: () => Promise<boolean>;
}

// ============================================================
// Internal Helpers, Envelope Codec & Storage Uploads
// ============================================================

const META_PREFIX = '__GSU_META__:';
const STUDY_SPOT_PREFIX = '__spot__:';

function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function compactObject<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null && v !== '') {
      out[k] = v;
    }
  }
  return out as Partial<T>;
}

function safeJsonParse<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function encodeEnvelope<T extends object>(payload: T): string {
  return `${META_PREFIX}${JSON.stringify(compactObject(payload as Record<string, unknown>))}`;
}

function decodeEnvelope<T extends object>(
  raw: string | null | undefined
): { meta: T | null; plainText: string } {
  const str = typeof raw === 'string' ? raw : '';
  if (str.startsWith(META_PREFIX)) {
    const parsed = safeJsonParse<T>(str.slice(META_PREFIX.length));
    if (parsed && typeof parsed === 'object') {
      return { meta: parsed, plainText: '' };
    }
  }
  if (str.startsWith('{"__gsu":1')) {
    const parsed = safeJsonParse<T>(str);
    if (parsed && typeof parsed === 'object') {
      return { meta: parsed, plainText: '' };
    }
  }
  return { meta: null, plainText: str };
}

function extractFallbackPreviewFromTruncatedEnvelope(raw: string): {
  text: string;
  sender?: string;
} {
  const textMatch =
    raw.match(/"lastMessageText":"((?:[^"\\]|\\.)*)"/) ||
    raw.match(/"text":"((?:[^"\\]|\\.)*)/);
  const senderMatch =
    raw.match(/"lastMessageSender":"((?:[^"\\]|\\.)*)"/) ||
    raw.match(/"senderName":"((?:[^"\\]|\\.)*)"/);
  const unescape = (s: string) => s.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  return {
    text: textMatch ? unescape(textMatch[1]) : 'New message',
    sender: senderMatch ? unescape(senderMatch[1]) : undefined,
  };
}

function readLocalStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function sanitizeStorageFileName(rawName: string): string {
  const cleaned = rawName
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_');
  return cleaned.slice(-80) || 'file';
}

function isDirectUrlOrDataUri(value: string): boolean {
  return (
    value.startsWith('http://') ||
    value.startsWith('https://') ||
    value.startsWith('data:') ||
    value.startsWith('blob:')
  );
}

/**
 * Uploads a file to storage and returns what the owning row should store.
 *
 * Public media buckets (avatars, chat-media, resources) go through the
 * quarantine + verify flow and return only the final public CDN URL. Private
 * Supabase buckets keep returning the object path for later signed reads.
 */
async function uploadToStorageBucket(
  bucket: 'avatars' | 'chat-media' | 'chat-files' | 'resources' | 'notice-attachments',
  path: string,
  fileOrBlob: Blob | File,
  contentType?: string
): Promise<string> {
  const resolvedType = contentType || fileOrBlob.type || 'application/octet-stream';
  if (isMediaBucket(bucket)) {
    const { url } = await uploadPublicMedia(supabase, fileOrBlob, { bucket, path, contentType: resolvedType });
    return url;
  }
  const { error } = await supabase.storage.from(bucket).upload(path, fileOrBlob, {
    contentType: resolvedType,
    upsert: false,
  });
  if (error) {
    throw new Error(error.message);
  }
  return path;
}

/**
 * Where campus broadcast media (status photos, moment videos, notice
 * attachments) is written, and what goes on the row afterwards.
 *
 * Flag off: the public `chat-media` bucket, and the row stores the public URL -
 * unchanged behaviour.
 * Flag on: the private `chat-files` bucket, and the row stores the object path.
 * Reads go through campusMediaUrlForDisplay(), which signs it.
 */
async function storeCampusMedia(
  path: string,
  file: Blob | File,
  contentType: string | undefined
): Promise<{ bucket: 'chat-media' | 'chat-files'; stored: string }> {
  if (!PRIVATE_CAMPUS_MEDIA) {
    const publicUrl = await uploadToStorageBucket('chat-media', path, file, contentType);
    return { bucket: 'chat-media', stored: publicUrl };
  }
  await uploadToStorageBucket('chat-files', path, file, contentType);
  return { bucket: 'chat-files', stored: path };
}


function extractPublicUrlObjectPath(
  publicUrl: string | null | undefined,
  bucket: string
): string | null {
  if (!publicUrl) return null;
  const marker = `/object/public/${bucket}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  const objectPath = publicUrl.slice(idx + marker.length).split('?')[0];
  try {
    return objectPath ? decodeURIComponent(objectPath) : null;
  } catch {
    return objectPath || null;
  }
}

async function signPrivateObject(
  bucket: 'chat-files' | 'id-cards' | 'notice-attachments', storagePath: string
): Promise<string> {
  const clean = storagePath.trim();
  if (!clean) return '';
  if (isDirectUrlOrDataUri(clean)) throw new Error('Private object path required.');
  const expiresInSec = 120;
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(clean, expiresInSec);
  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Unable to generate secure file link.');
  }
  return data.signedUrl;
}

export async function getSignedChatFileUrl(pathOrUrl: string): Promise<string> {
  return signPrivateObject('chat-files', pathOrUrl);
}

export async function downloadChatDocument(pathOrUrl: string, fileName: string): Promise<void> {
  const resolvedUrl = await getSignedChatFileUrl(pathOrUrl);
  if (!resolvedUrl) {
    throw new Error('Document file is unavailable.');
  }
  await downloadDataUrl(resolvedUrl, fileName);
}

export async function getSignedIdCardUrl(idCardPath: string): Promise<string> {
  return signPrivateObject('id-cards', idCardPath);
}

/**
 * Resolve a stored campus-broadcast value into something the browser can load.
 *
 * With the flag off this is identity: the row holds a public `chat-media` URL
 * and the browser fetches it directly, exactly as before.
 *
 * With the flag on both shapes must keep working mid-switch:
 *   - rows written since the flip hold an object path in `chat-files`, signed
 *     here for two minutes;
 *   - rows written before it still hold a public `chat-media` URL, which stays
 *     readable by URL, so the stored value is returned rather than failing a
 *     signature that has nothing to sign.
 * That is what lets the flag be switched on without backfilling old media.
 */
/**
 * Notice attachments are private. A row may hold an object path (new rows) or
 * a legacy public URL (rows written before the bucket was closed), and both
 * resolve to a short-lived signed link. A link on another host, such as the B2
 * media domain, is returned unchanged.
 */
export async function noticeAttachmentUrlForDisplay(
  stored: string | null | undefined
): Promise<string> {
  const value = (stored || '').trim();
  if (!value) return '';
  if (value.startsWith('data:')) return value;
  const objectPath = /^https?:\/\//i.test(value)
    ? extractPublicUrlObjectPath(value, 'notice-attachments')
    : value;
  if (!objectPath) return value;
  try {
    return await signPrivateObject('notice-attachments', objectPath);
  } catch (err) {
    console.warn(
      'Notice attachment signing failed:',
      err instanceof Error ? err.message : err
    );
    return '';
  }
}

export async function campusMediaUrlForDisplay(
  stored: string | null | undefined
): Promise<string> {
  const value = (stored || '').trim();
  if (!value || !PRIVATE_CAMPUS_MEDIA) return value;
  // Legacy public URL or inline data: nothing to sign.
  if (/^https?:\/\//i.test(value) || value.startsWith('data:')) return value;
  try {
    return await signPrivateObject('chat-files', value);
  } catch (err) {
    // A failed signature must not blank the media for every viewer.
    console.warn('Campus media signing failed:', err instanceof Error ? err.message : err);
    return '';
  }
}

export { uploadIdCardFile };

// ============================================================
// DM Pair Cache (Issue #3)
// ============================================================

const dmChatIdCache = new Map<string, string>();

function makeDmPairKey(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join(':');
}

export function cacheDmChatPair(uidA: string, uidB: string, chatId: string): void {
  if (!uidA || !uidB || !chatId || uidA === uidB) return;
  dmChatIdCache.set(makeDmPairKey(uidA, uidB), chatId);
}

export function getCachedDmChatId(uidA: string, uidB: string): string | null {
  if (!uidA || !uidB || uidA === uidB) return null;
  return dmChatIdCache.get(makeDmPairKey(uidA, uidB)) || null;
}

export function findDmChat(
  chats: ChatThread[],
  uidA: string,
  uidB: string
): ChatThread | null {
  if (!uidA || !uidB || uidA === uidB) return null;
  const cachedId = getCachedDmChatId(uidA, uidB);
  if (cachedId) {
    const byId = chats.find((c) => c.id === cachedId);
    if (byId) return byId;
  }
  const found =
    chats.find(
      (c) =>
        c.type === 'dm' &&
        c.participantIds.includes(uidA) &&
        c.participantIds.includes(uidB)
    ) || null;
  if (found) {
    cacheDmChatPair(uidA, uidB, found.id);
  }
  return found;
}

// ============================================================
// Cross-Tab / Cross-Client Realtime Sync Bus
// ============================================================

type SyncListener = (payload: { table: string; scopeId?: string }) => void;
const localSyncListeners = new Set<SyncListener>();
let sharedSyncChannel: RealtimeChannel | null = null;
let sharedSyncRefCount = 0;

function notifyLocalSync(table: string, scopeId?: string) {
  localSyncListeners.forEach((fn) => {
    try {
      fn({ table, scopeId });
    } catch {
      // Ignore listener error
    }
  });
}

/**
 * UI-initiated structural change (a chat was just created). Flushes the
 * workspace chat list immediately instead of waiting out the ambient debounce,
 * so the new conversation can open as soon as its row arrives. Registered by
 * the active `subscribeToWorkspaceData` run; a no-op outside one.
 */
let forceChatsRefresh: (() => void) | null = null;
export function refreshChatsNow(): void {
  forceChatsRefresh?.();
}

function ensureSharedSyncChannel(): RealtimeChannel {
  if (!sharedSyncChannel) {
    sharedSyncChannel = supabase.channel('gsu-realtime-sync', {
      config: { broadcast: { self: false } },
    });
    sharedSyncChannel
      .on('broadcast', { event: 'sync' }, (msg) => {
        const p = (msg.payload || {}) as { table?: string; scopeId?: string };
        if (p.table) notifyLocalSync(p.table, p.scopeId);
      })
      .subscribe();
  }
  return sharedSyncChannel;
}

function emitTableSync(table: string, scopeId?: string) {
  notifyLocalSync(table, scopeId);
  try {
    const ch = ensureSharedSyncChannel();
    ch.send({
      type: 'broadcast',
      event: 'sync',
      payload: { table, scopeId, ts: Date.now() },
    }).catch(() => undefined);
  } catch {
    // Ignore broadcast failure
  }
}

export function onSyncSignal(
  tables: string[],
  fn: (scopeId?: string, table?: string) => void
): () => void {
  sharedSyncRefCount += 1;
  ensureSharedSyncChannel();
  const tableSet = new Set(tables);
  const handler: SyncListener = ({ table, scopeId }) => {
    if (tableSet.has(table)) fn(scopeId, table);
  };
  localSyncListeners.add(handler);
  return () => {
    localSyncListeners.delete(handler);
    sharedSyncRefCount = Math.max(0, sharedSyncRefCount - 1);
    if (sharedSyncRefCount === 0 && sharedSyncChannel) {
      supabase.removeChannel(sharedSyncChannel);
      sharedSyncChannel = null;
    }
  };
}

// ============================================================
// Postgres Row -> UI Type Mappers
// ============================================================

interface ProfileRow {
  invited?: boolean;
  proof_method?: string;
  proof_detail?: string;
  last_reminder_at?: string | null;
  id: string;
  full_name?: string | null;
  status?: string | null;
  role?: string | null;
  email?: string | null;
  phone?: string | null;
  matric_no?: string | null;
  staff_id?: string | null;
  faculty?: string | null;
  department?: string | null;
  level?: string | null;
  grad_year?: number | null;
  photo_url?: string | null;
  avatar_id?: string | null;
  id_card_path?: string | null;
  rejection_reason?: string | null;
  assigned_reviewer_id?: string | null;
  last_seen?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  study_courses?: string[] | null;
  study_bio?: string | null;
  blocked_users?: string[] | null;
  is_alumni?: boolean | null;
  is_exempt?: boolean | null;
  verify_deadline?: string | null;
  alumni_verified_at?: string | null;
  expires_at?: string | null;
}

interface ChatRow {
  id: string;
  created_by?: string | null;
  name?: string | null;
  department?: string | null;
  level?: string | null;
  grad_year?: number | null;
  group_type?: string | null;
  is_group?: boolean | null;
  last_message?: string | null;
  last_message_at?: string | null;
  created_at?: string | null;
  pinned_message_id?: string | null;
}

interface ChatMemberRow {
  user_id: string;
  chat_id: string;
  is_pinned?: boolean | null;
  muted?: boolean | null;
  joined_at?: string | null;
  unread_count?: number | null;
}

interface MessageRow {
  id: string;
  sender_id: string;
  chat_id: string;
  reply_to_id?: string | null;
  content?: string | null;
  reactions?: Record<string, string> | null;
  media_url?: string | null;
  file_name?: string | null;
  is_view_once?: boolean | null;
  is_edited?: boolean | null;
  is_deleted?: boolean | null;
  created_at?: string | null;
  viewed_by?: string[] | null;
  starred_by?: string[] | null;
}

interface ResourceRow {
  id: string;
  uploaded_by?: string | null;
  title?: string | null;
  department?: string | null;
  level?: string | null;
  course_code?: string | null;
  downloads?: number | null;
  file_url?: string | null;
  created_at?: string | null;
  scope_tier?: string | null;
  target_faculty?: string | null;
  target_department?: string | null;
  target_level?: string | null;
  approval_status?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  rejection_reason?: string | null;
}

interface MarketplaceRow {
  id: string;
  seller_id: string;
  title?: string | null;
  description?: string | null;
  category?: string | null;
  listing_type?: string | null;
  condition?: string | null;
  location?: string | null;
  price?: number | string | null;
  images?: string[] | null;
  is_sold?: boolean | null;
  created_at?: string | null;
}

interface EventRow {
  id: string;
  created_by?: string | null;
  title?: string | null;
  description?: string | null;
  department?: string | null;
  venue?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  created_at?: string | null;
}

interface AnnouncementRow {
  id: string;
  title?: string | null;
  body?: string | null;
  scope?: string | null;
  audience_kind?: string | null;
  audience_value?: string | null;
  author_id?: string | null;
  author_name?: string | null;
  author_role?: string | null;
  created_at?: string | null;
  expires_at?: string | null;
  media_url?: string | null;
  media_type?: string | null;
  status?: string | null;
  scope_tier?: string | null;
  target_faculty?: string | null;
  target_department?: string | null;
  target_level?: string | null;
  approval_status?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  rejection_reason?: string | null;
  decided_by_name?: string | null;
  decided_by_role?: string | null;
  decided_at?: string | null;
  decline_reason?: string | null;
}

interface DepartmentRow {
  id?: string;
  name: string;
  faculty: string;
  duration_years?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
}

interface AppSettingRow {
  key: string;
  value?: string | null;
  updated_at?: string | null;
}

interface MessageReportRow {
  target_kind?: ModerationReport['targetKind'];
  id: string;
  chat_id: string;
  message_id: string | null;
  message_text?: string | null;
  reported_user_id: string | null;
  reporter_id: string;
  reason?: string | null;
  details?: string | null;
  status?: string | null;
  resolution_action?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

interface StatusRow {
  id: string;
  user_id: string;
  content?: string | null;
  media_url?: string | null;
  bg_color?: string | null;
  expires_at?: string | null;
  created_at?: string | null;
  viewed_by?: string[] | null;
}

interface RideErrandRow {
  id: string;
  posted_by?: string | null;
  note?: string | null;
  post_type?: string | null;
  origin?: string | null;
  destination?: string | null;
  departure_time?: string | null;
  seats_available?: number | null;
  created_at?: string | null;
}

interface ConfessionRow {
  id: string;
  content?: string | null;
  status?: string | null;
  created_at?: string | null;
  post_as?: string | null;
  author_name?: string | null;
  author_department?: string | null;
  named_author_id?: string | null;
  parent_confession_id?: string | null;
  media_url?: string | null;
  media_type?: string | null;
  /** Row 88 (20261348): the large-type colour card's name, or null for the ordinary card. */
  text_style?: string | null;
  expires_at?: string | null;
  poll_question?: string | null;
  poll_options?: unknown;
  poll_ends_at?: string | null;
  pinned_at?: string | null;
  archived_at?: string | null;
  comments_locked?: boolean | null;
  deleted_at?: string | null;
  deleted_by?: string | null;
}

interface CallRow {
  id: string;
  caller_id: string;
  receiver_id: string;
  status?: string | null;
  started_at?: string | null;
  ended_at?: string | null;
  created_at?: string | null;
  offer?: unknown;
  answer?: unknown;
  caller_candidates?: unknown;
  receiver_candidates?: unknown;
}

interface ChatMetaEnvelope {
  __gsu?: number;
  type?: ChatType;
  accessKey?: string;
  participantIds?: string[];
  lastMessageText?: string;
  lastMessageSender?: string;
  updatedAt?: string;
  pinnedMessageText?: string;
  pinnedMessageSender?: string;
  pinnedBy?: string;
  pinnedByName?: string;
  pinnedAt?: string;
  radarStatus?: RadarStatusType;
  radarCourseCode?: string;
  radarVenue?: string;
  radarNote?: string;
  radarExamTitle?: string;
  radarExamAt?: string;
  radarUpdatedBy?: string;
  radarUpdatedByName?: string;
  radarUpdatedByRole?: string;
  radarUpdatedAt?: string;
}

export function mapProfileRowToAppUser(
  row: ProfileRow,
  pinnedChatIds?: string[]
): AppUser {
  const isStaff =
    Boolean(row.staff_id) ||
    row.level === 'Staff' ||
    row.role === 'staff' ||
    row.role === 'lecturer';
  const accountType: AccountType = isStaff ? 'staff' : 'student';
  const idNumber =
    ((isStaff ? row.staff_id : row.matric_no) || row.matric_no || row.staff_id)?.toUpperCase() ||
    row.email ||
    'GSU';
  const rawCourses = Array.isArray(row.study_courses) ? row.study_courses : [];
  let studySpot = '';
  const studyCourses: string[] = [];
  for (const item of rawCourses) {
    if (typeof item !== 'string') continue;
    if (item.startsWith(STUDY_SPOT_PREFIX)) {
      studySpot = item.slice(STUDY_SPOT_PREFIX.length);
    } else {
      studyCourses.push(item);
    }
  }
  const email = row.email && !row.email.endsWith('@gsuconnect.app') ? row.email : '';

  return {
    uid: row.id,
    fullName: row.full_name || 'GSU Member',
    idNumber,
    idNumberNormalized: normalizeIdNumber(idNumber),
    accountType,
    faculty: row.faculty || null,
    department: row.department || 'General',
    level: ((row.level as AcademicLevel) || (isStaff ? 'Staff' : '100')),
    grad_year: row.grad_year ?? null,
    dbRole: (row.role || 'student') as DbUserRole,
    role: dbRoleToAppRole(row.role),
    proofMethod: row.proof_method,
    proofDetail: row.proof_detail,
    lastReminderAt: row.last_reminder_at ? toAppTimestamp(row.last_reminder_at) : null,
    invited: row.invited === true,
    requestedRole: (isStaff ? 'lecturer' : 'student') as RequestedRole,
    email,
    status: ((row.status as UserStatus) || 'pending'),
    rejectionReason: row.rejection_reason || undefined,
    idCardPath: row.id_card_path || undefined,
    blockedUsers: Array.isArray(row.blocked_users) ? row.blocked_users : [],
    createdAt: toAppTimestamp(row.created_at),
    updatedAt: toAppTimestamp(row.updated_at),
    lastSeen: toAppTimestamp(row.last_seen),
    pinnedChatIds: pinnedChatIds || [],
    photoURL: row.photo_url || undefined,
    avatarId: row.avatar_id || undefined,
    studyCourses,
    studySpot: studySpot || undefined,
    studyBio: row.study_bio || undefined,
    is_alumni: Boolean(row.is_alumni),
    is_exempt: Boolean(row.is_exempt),
    verify_deadline: row.verify_deadline || null,
    alumni_verified_at: row.alumni_verified_at || null,
    expires_at: row.expires_at || null,
  };
}

function mapChatRowToChatThread(
  row: ChatRow,
  dmParticipantsByChatId?: Map<string, string[]>
): ChatThread {
  const { meta, plainText } = decodeEnvelope<ChatMetaEnvelope & Partial<MessageMetaEnvelope>>(
    row.last_message
  );

  let inferredType: ChatType = 'custom';
  if (row.group_type === 'general') inferredType = 'general';
  else if (row.group_type === 'department' || row.group_type === 'level') {
    inferredType = 'department';
  } else if (row.group_type === 'announcement' || row.group_type === 'custom') {
    inferredType = 'custom';
  } else if (row.is_group === false) {
    inferredType = 'dm';
  } else if (meta?.type) {
    inferredType = meta.type;
  } else if (row.department && row.level) {
    inferredType = 'department';
  }

  let lastMessageText = '';
  let lastMessageSender = 'GSU Connect';
  if (meta) {
    if (typeof meta.lastMessageText === 'string') {
      lastMessageText = meta.lastMessageText;
      lastMessageSender = meta.lastMessageSender || 'GSU Connect';
    } else if (typeof meta.text === 'string') {
      lastMessageText = meta.text;
      lastMessageSender = meta.senderName || 'GSU Member';
    }
  } else if (
    typeof row.last_message === 'string' &&
    (row.last_message.startsWith(META_PREFIX) || row.last_message.startsWith('{"__gsu":1'))
  ) {
    const fb = extractFallbackPreviewFromTruncatedEnvelope(row.last_message);
    lastMessageText = fb.text;
    if (fb.sender) lastMessageSender = fb.sender;
  } else {
    lastMessageText = plainText;
  }

  const dmMembers = dmParticipantsByChatId?.get(row.id);
  const participantIds =
    dmMembers && dmMembers.length > 0
      ? dmMembers
      : Array.isArray(meta?.participantIds)
        ? meta.participantIds
        : [];

  return {
    id: row.id,
    type: inferredType,
    sourceGroupType: row.group_type || undefined,
    name: row.name || (inferredType === 'general' ? 'General' : 'GSU Chat'),
    department: row.department || '',
    level: row.level || '',
    gradYear: row.grad_year == null ? null : Number(row.grad_year),
    accessKey: meta?.accessKey || '',
    createdBy: row.created_by || undefined,
    participantIds,
    lastMessageText: sanitizeChatPreviewText(lastMessageText),
    lastMessageSender,
    lastMessageAt: toAppTimestamp(row.last_message_at || row.created_at),
    createdAt: toAppTimestamp(row.created_at),
    updatedAt: toAppTimestamp(meta?.updatedAt || row.last_message_at || row.created_at),
    pinnedMessageId: row.pinned_message_id || undefined,
    pinnedMessageText: meta?.pinnedMessageText || undefined,
    pinnedMessageSender: meta?.pinnedMessageSender || undefined,
    pinnedBy: meta?.pinnedBy || undefined,
    pinnedByName: meta?.pinnedByName || undefined,
    pinnedAt: toAppTimestamp(meta?.pinnedAt),
    radarStatus: meta?.radarStatus,
    radarCourseCode: meta?.radarCourseCode,
    radarVenue: meta?.radarVenue,
    radarNote: meta?.radarNote,
    radarExamTitle: meta?.radarExamTitle,
    radarExamAt: meta?.radarExamAt,
    radarUpdatedBy: meta?.radarUpdatedBy,
    radarUpdatedByName: meta?.radarUpdatedByName,
    radarUpdatedByRole: meta?.radarUpdatedByRole
      ? dbRoleToAppRole(meta.radarUpdatedByRole)
      : undefined,
    radarUpdatedAt: toAppTimestamp(meta?.radarUpdatedAt),
  };
}

interface MessageMetaEnvelope {
  __gsu?: number;
  text: string;
  senderName?: string;
  senderRole?: string;
  messageType?: MessageType;
  audioDurationSec?: number;
  pollQuestion?: string;
  pollOptions?: string[];
  pollVotes?: Record<string, number>;
  mimeType?: string;
  fileSizeBytes?: number;
  eventTitle?: string;
  eventDate?: string;
  eventTime?: string;
  eventVenue?: string;
  eventNotes?: string;
  contactUid?: string;
  contactName?: string;
  contactDepartment?: string;
  contactLevel?: string;
  contactIdNumber?: string;
  contactRole?: string;
  callOutcome?: CallLogOutcome;
  callDurationSec?: number;
  replyToMessageId?: string;
  replyToSenderName?: string;
  replyToSnippet?: string;
  replyToMessageType?: MessageType;
  isForwarded?: boolean;
  forwardedFromName?: string;
  editedAt?: string;
  deletedAt?: string;
  deletedBy?: string;
  deletedByName?: string;
  viewOnceOpenedAt?: string;
  viewOnceOpenedBy?: string;
}

function mapMessageRowToChatMessage(
  row: MessageRow,
  userMap: Map<string, AppUser>
): ChatMessage {
  const { meta, plainText } = decodeEnvelope<MessageMetaEnvelope>(row.content);
  const sender = userMap.get(row.sender_id);
  const contact = meta?.contactUid ? userMap.get(meta.contactUid) : undefined;
  const messageType: MessageType = meta?.messageType || 'text';
  const mediaData = row.media_url || undefined;
  const viewedByArr = Array.isArray(row.viewed_by) ? row.viewed_by : [];

  return {
    id: row.id,
    chatId: row.chat_id,
    senderId: row.sender_id,
    // The stored copy is never shown: the joined profile is the only source.
    senderName: sender?.fullName || 'GSU Member',
    // Prefer the live profile so legacy envelopes cannot flatten Founder/Admin roles.
    senderRole: sender?.role || dbRoleToAppRole(meta?.senderRole),
    text: row.is_deleted ? DELETED_MESSAGE_PLACEHOLDER : (meta?.text ?? plainText ?? ''),
    createdAt: toAppTimestamp(row.created_at),
    reactions:
      row.reactions && typeof row.reactions === 'object' && !Array.isArray(row.reactions)
        ? row.reactions
        : {},
    messageType: row.is_deleted ? 'text' : messageType,
    audioData: !row.is_deleted && messageType === 'voice' ? mediaData : undefined,
    audioDurationSec: meta?.audioDurationSec,
    pollQuestion: meta?.pollQuestion,
    pollOptions: meta?.pollOptions,
    pollVotes: meta?.pollVotes || {},
    mediaData:
      !row.is_deleted && (messageType === 'image' || messageType === 'document')
        ? mediaData
        : undefined,
    fileName: row.file_name || undefined,
    mimeType: meta?.mimeType,
    fileSizeBytes: meta?.fileSizeBytes,
    eventTitle: meta?.eventTitle,
    eventDate: meta?.eventDate,
    eventTime: meta?.eventTime,
    eventVenue: meta?.eventVenue,
    eventNotes: meta?.eventNotes,
    contactUid: meta?.contactUid,
    contactName: contact ? contact.fullName : meta?.contactUid ? 'GSU Member' : undefined,
    contactDepartment: contact ? contact.department : undefined,
    contactLevel: contact ? contact.level : undefined,
    contactIdNumber: contact ? contact.idNumber : undefined,
    contactRole: contact?.role || (meta?.contactRole ? dbRoleToAppRole(meta.contactRole) : undefined),
    callOutcome: meta?.callOutcome,
    callDurationSec: meta?.callDurationSec,
    replyToMessageId: row.reply_to_id || meta?.replyToMessageId,
    replyToSenderName: meta?.replyToSenderName,
    replyToSnippet: meta?.replyToSnippet,
    replyToMessageType: meta?.replyToMessageType,
    isForwarded: meta?.isForwarded || undefined,
    forwardedFromName: meta?.forwardedFromName,
    editedAt: toAppTimestamp(meta?.editedAt || (row.is_edited ? row.created_at : null)),
    deletedAt: toAppTimestamp(meta?.deletedAt || (row.is_deleted ? row.created_at : null)),
    deletedBy: meta?.deletedBy,
    deletedByName: meta?.deletedByName,
    isViewOnce: Boolean(row.is_view_once),
    viewOnceOpenedAt: toAppTimestamp(
      meta?.viewOnceOpenedAt || (row.is_view_once && viewedByArr.length > 0 ? row.created_at : null)
    ),
    viewOnceOpenedBy: meta?.viewOnceOpenedBy || viewedByArr[0],
  };
}

interface ResourceMetaEnvelope {
  __gsu?: number;
  title: string;
  description?: string;
  category?: ResourceCategory;
  faculty?: string;
  fileName?: string;
  mimeType?: string;
  fileSizeBytes?: number;
  authorId?: string;
  authorName?: string;
  authorRole?: string;
}

function mapResourceRow(row: ResourceRow, userMap?: Map<string, AppUser>): AcademicResource {
  const { meta, plainText } = decodeEnvelope<ResourceMetaEnvelope>(row.title);
  const author = row.uploaded_by ? userMap?.get(row.uploaded_by) : undefined;
  const reviewer = row.reviewed_by ? userMap?.get(row.reviewed_by) : undefined;
  return {
    id: row.id,
    title: meta?.title || plainText || 'Academic Resource',
    description: meta?.description || '',
    category: meta?.category || 'Lecture Notes',
    faculty: meta?.faculty || 'Science',
    department: row.department || 'General',
    level: ((row.level as ResourceLevel) || 'General'),
    courseCode: row.course_code || 'GSU',
    fileName: meta?.fileName || `${row.course_code || 'resource'}.pdf`,
    mimeType: meta?.mimeType || 'application/octet-stream',
    fileSizeBytes: meta?.fileSizeBytes || 1024,
    fileData: row.file_url || '',
    downloadCount: Number(row.downloads || 0),
    // The stored envelope copy is never shown: only the joined profile is.
    authorId: row.uploaded_by || '',
    authorName: author?.fullName || 'GSU Member',
    authorRole: author?.role || 'student',
    createdAt: toAppTimestamp(row.created_at),
    updatedAt: toAppTimestamp(row.created_at),
    scopeTier: (row.scope_tier as AcademicResource['scopeTier']) || 'department',
    targetFaculty: row.target_faculty ?? null,
    targetDepartment: row.target_department ?? null,
    targetLevel: row.target_level ?? null,
    approvalStatus:
      row.approval_status === 'pending' || row.approval_status === 'rejected'
        ? row.approval_status
        : 'approved',
    reviewedBy: row.reviewed_by ?? null,
    reviewedByName: reviewer?.fullName ?? null,
    reviewedByRole: reviewer?.role ?? null,
    reviewedAt: toAppTimestamp(row.reviewed_at),
    rejectionReason: row.rejection_reason ?? null,
  };
}

function mapMarketplaceRow(
  row: MarketplaceRow,
  userMap: Map<string, AppUser>
): MarketplaceListing {
  const seller = userMap.get(row.seller_id);
  const images = Array.isArray(row.images) ? row.images : [];
  return {
    id: row.id,
    title: row.title || 'Campus Listing',
    description: row.description || '',
    category: ((row.category as MarketplaceCategory) || 'Other'),
    listingType: ((row.listing_type as MarketplaceListingType) || 'Sell'),
    priceNaira: Number(row.price || 0),
    condition: ((row.condition as MarketplaceCondition) || 'Available'),
    location: row.location || 'Main Campus',
    imageData: images[0] || undefined,
    status: row.is_sold ? 'sold' : 'available',
    sellerId: row.seller_id,
    sellerName: seller?.fullName || 'GSU Member',
    sellerDepartment: seller?.department || 'General',
    sellerLevel: seller?.is_alumni ? 'Alumni' : seller?.level || '100',
    sellerRole: seller?.role || 'student',
    createdAt: toAppTimestamp(row.created_at),
    updatedAt: toAppTimestamp(row.created_at),
  };
}

interface EventMetaEnvelope {
  __gsu?: number;
  kind?: 'calendar';
  description?: string;
  eventType?: CalendarEventType;
  date?: string;
  startTime?: string;
  endTime?: string;
  courseCode?: string;
  level?: CalendarLevel;
  authorId?: string;
  authorName?: string;
  authorRole?: string;
}

function mapEventRowToCalendarEvent(
  row: EventRow,
  userMap: Map<string, AppUser>
): CalendarEvent {
  const { meta, plainText } = decodeEnvelope<EventMetaEnvelope>(row.description);

  const startIso = row.start_time || row.created_at || new Date().toISOString();
  const startDateObj = new Date(startIso);
  const endDateObj = row.end_time ? new Date(row.end_time) : null;
  const fallbackDate = Number.isFinite(startDateObj.getTime())
    ? startDateObj.toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);
  const fallbackStart = Number.isFinite(startDateObj.getTime())
    ? startDateObj.toISOString().slice(11, 16)
    : '09:00';
  const fallbackEnd =
    endDateObj && Number.isFinite(endDateObj.getTime())
      ? endDateObj.toISOString().slice(11, 16)
      : '';

  const author = row.created_by ? userMap.get(row.created_by) : undefined;
  // The envelope copy of the author is not trusted for display.
  const role = author?.role || 'student';

  return {
    id: row.id,
    title: row.title || 'Campus Event',
    description: meta?.description ?? plainText ?? '',
    eventType: meta?.eventType || 'campus_event',
    date: meta?.date || fallbackDate,
    startTime: meta?.startTime || fallbackStart,
    endTime: meta?.endTime || fallbackEnd,
    venue: row.venue || 'Main Campus',
    courseCode: meta?.courseCode || '',
    department: row.department || 'All GSU',
    level: meta?.level || 'All',
    authorId: row.created_by || '',
    authorName: author?.fullName || 'GSU Moderator',
    authorRole: role,
    createdAt: toAppTimestamp(row.created_at),
    updatedAt: toAppTimestamp(row.created_at),
  };
}

function mapAnnouncementRow(
  row: AnnouncementRow,
  userMap: Map<string, AppUser>
): Announcement {
  const author = row.author_id ? userMap.get(row.author_id) : undefined;
  const reviewer = row.reviewed_by ? userMap.get(row.reviewed_by) : undefined;
  const resolvedRole = author?.role || dbRoleToAppRole(row.author_role || 'faculty_admin');
  const approvalStatus: Announcement['approvalStatus'] =
    row.approval_status === 'pending' || row.approval_status === 'rejected'
      ? row.approval_status
      : 'approved';
  return {
    id: row.id,
    title: row.title || 'Campus Notice',
    body: row.body || '',
    scope: row.scope || 'All GSU',
    audienceKind: (row.audience_kind as Announcement['audienceKind']) || 'school',
    audienceValue: row.audience_value ?? null,
    scopeTier: (row.scope_tier as Announcement['scopeTier']) || 'department',
    targetFaculty: row.target_faculty ?? null,
    targetDepartment: row.target_department ?? null,
    targetLevel: row.target_level ?? null,
    authorId: row.author_id || '',
    authorName: row.author_name || author?.fullName || 'GSU Moderator',
    authorRole: resolvedRole,
    createdAt: toAppTimestamp(row.created_at),
    expiresAt: toAppTimestamp(row.expires_at),
    mediaUrl: row.media_url ?? null,
    mediaType: row.media_type === 'image' || row.media_type === 'pdf' ? row.media_type : null,
    status:
      approvalStatus === 'rejected'
        ? 'declined'
        : approvalStatus === 'pending'
          ? 'pending'
          : 'approved',
    approvalStatus,
    reviewedBy: row.reviewed_by ?? null,
    reviewedByName: reviewer?.fullName ?? row.decided_by_name ?? null,
    reviewedByRole: reviewer?.role ?? row.decided_by_role ?? null,
    reviewedAt: toAppTimestamp(row.reviewed_at ?? row.decided_at),
    rejectionReason: row.rejection_reason ?? row.decline_reason ?? null,
    decidedByName: row.decided_by_name ?? reviewer?.fullName ?? null,
    decidedByRole: row.decided_by_role ?? reviewer?.role ?? null,
    decidedAt: toAppTimestamp(row.decided_at ?? row.reviewed_at),
    declineReason: row.decline_reason ?? row.rejection_reason ?? null,
  };
}

function mapReportRow(
  row: MessageReportRow,
  userMap: Map<string, AppUser>,
  chatMap: Map<string, ChatThread>
): ModerationReport {
  const reported = row.reported_user_id ? userMap.get(row.reported_user_id) : undefined;
  const reporter = userMap.get(row.reporter_id);
  const chat = chatMap.get(row.chat_id);
  return {
    id: row.id,
    chatId: row.chat_id,
    chatName: chat?.name || 'GSU Chat',
    targetKind: row.target_kind || 'message',
    messageId: row.message_id,
    messageText: row.message_text || '',
    reportedUserId: row.reported_user_id,
    reportedUserName: row.target_kind === 'conversation' ? 'Group conversation' : reported?.fullName || 'GSU Member',
    reporterId: row.reporter_id,
    reporterName: reporter?.fullName || 'GSU Member',
    reason: ((row.reason as ModerationReport['reason']) || 'Other'),
    details: row.details || '',
    status: ((row.status as ModerationReport['status']) || 'open'),
    resolutionAction: row.resolution_action || '',
    createdAt: toAppTimestamp(row.created_at),
    updatedAt: toAppTimestamp(row.updated_at || row.created_at),
  };
}

function mapStatusRow(row: StatusRow, userMap: Map<string, AppUser>): CampusStatus {
  const author = userMap.get(row.user_id);
  const viewedMap: Record<string, boolean> = {};
  (Array.isArray(row.viewed_by) ? row.viewed_by : []).forEach((uid) => {
    viewedMap[uid] = true;
  });

  return {
    id: row.id,
    authorId: row.user_id,
    authorName: author?.fullName || 'GSU Member',
    authorDepartment: author?.department || 'General',
    authorLevel: author?.is_alumni ? 'Alumni' : author?.level || '100',
    authorRole: author?.role || 'student',
    type: row.media_url ? 'image' : 'text',
    text: row.content || '',
    bgColor: row.bg_color || undefined,
    imageData: row.media_url || undefined,
    viewedBy: viewedMap,
    createdAt: toAppTimestamp(row.created_at),
  };
}

interface RideErrandMetaEnvelope {
  __gsu?: number;
  title?: string;
  details?: string;
  costSplitNaira?: number;
  status?: RideErrandStatus;
  authorId?: string;
  authorName?: string;
  authorDepartment?: string;
  authorLevel?: string;
  authorRole?: string;
  updatedAt?: string;
}

function mapRideErrandRow(
  row: RideErrandRow,
  userMap?: Map<string, AppUser>
): RideErrandPost {
  const { meta, plainText } = decodeEnvelope<RideErrandMetaEnvelope>(row.note);
  const author = row.posted_by ? userMap?.get(row.posted_by) : undefined;
  return {
    id: row.id,
    postType: row.post_type === 'errand' ? 'errand' : 'ride',
    title: meta?.title || `${row.origin || 'Campus'} to ${row.destination || 'Tumfure'}`,
    details: meta?.details ?? plainText ?? '',
    origin: row.origin || 'Main Campus',
    destination: row.destination || 'Off-Campus (Tumfure)',
    departureTime: row.departure_time || 'Now',
    seatsOrSlots: Number(row.seats_available || 1),
    costSplitNaira: Number(meta?.costSplitNaira || 0),
    status: meta?.status === 'fulfilled' ? 'fulfilled' : 'open',
    authorId: row.posted_by || meta?.authorId || '',
    authorName: author?.fullName || meta?.authorName || 'GSU Member',
    authorDepartment: author?.department || meta?.authorDepartment || 'General',
    authorLevel: author?.level || meta?.authorLevel || '100',
    authorRole: author?.role || dbRoleToAppRole(meta?.authorRole),
    createdAt: toAppTimestamp(row.created_at),
    updatedAt: toAppTimestamp(meta?.updatedAt || row.created_at),
  };
}

interface ConfessionMetaEnvelope {
  __gsu?: number;
  category?: ConfessionCategory;
  text: string;
  moderatedBy?: string;
  updatedAt?: string;
  /** Absent on posts written before audiences existed; treat as 'everyone'. */
  audience?: PostAudience;
}

function mapConfessionRow(
  row: ConfessionRow,
  upvote?: { count: number; mine: boolean },
  pollState?: { tallies: PollTallyRow[]; myVote: number | null }
): CampusConfession {
  const { meta, plainText } = decodeEnvelope<ConfessionMetaEnvelope>(row.content);
  const options = Array.isArray(row.poll_options)
    ? row.poll_options.filter((o): o is string => typeof o === 'string')
    : [];
  const poll =
    row.poll_question && options.length >= 2
      ? buildPostPoll({
          question: row.poll_question,
          options,
          endsAt: toAppTimestamp(row.poll_ends_at),
          tallies: pollState?.tallies,
          myVote: pollState?.myVote ?? null,
        })
      : null;
  return {
    id: row.id,
    category: meta?.category || 'Confession',
    text: meta?.text ?? plainText ?? '',
    status: ((row.status as ConfessionStatus) || 'pending'),
    postAs: row.post_as === 'named' ? 'named' : 'anonymous',
    audience: meta?.audience === 'dept' || meta?.audience === 'class' ? meta.audience : 'everyone',
    authorName: row.post_as === 'named' ? row.author_name ?? null : null,
    authorDepartment: row.post_as === 'named' ? row.author_department ?? null : null,
    /* The column is already NULL on an anonymous row by construction; the guard
       here is so a payload that disagrees cannot name a Whisper's author. */
    authorId: row.post_as === 'named' ? row.named_author_id ?? null : null,
    /* Rows 93/94: a quote or a plain reshare is a confession that carries the post it
       reproduces. Absent on an unmigrated project, where nothing renders as a reshare. */
    parentId: row.parent_confession_id ?? null,
    poll,
    upvoteCount: upvote?.count ?? 0,
    upvotedByMe: upvote?.mine ?? false,
    moderatedBy: meta?.moderatedBy,
    mediaUrl: row.media_url ?? null,
    mediaType: row.media_type === 'image' || row.media_type === 'voice' ? row.media_type : null,
    /* Row 88: the colour card's name, or null. Unknown values fall to null rather than
       rendering a card in a colour 20261348 does not allow. */
    textStyle: TEXT_CARD_STYLES.includes(row.text_style as TextCardStyle) ? (row.text_style as TextCardStyle) : null,
    createdAt: toAppTimestamp(row.created_at),
    updatedAt: toAppTimestamp(meta?.updatedAt || row.created_at),
    expiresAt: toAppTimestamp(row.expires_at),
    /* Only `my_confessions` answers these, so on a reader's copy of the same
       post they stay at their neutral values. */
    pinnedAt: toAppTimestamp(row.pinned_at ?? null),
    archivedAt: toAppTimestamp(row.archived_at ?? null),
    commentsLocked: row.comments_locked === true,
    deletedAt: toAppTimestamp(row.deleted_at ?? null),
    deletedBy: row.deleted_by ?? null,
  };
}

interface UpvoteCountRow {
  confession_id: string;
  upvote_count: number | string | null;
}

// Fetch upvote aggregates (counts are public; voter identities are not)
// and the current user's own votes (RLS shows only own rows).
async function fetchConfessionUpvoteState(
  ids: string[]
): Promise<Map<string, { count: number; mine: boolean }>> {
  const map = new Map<string, { count: number; mine: boolean }>();
  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
  if (uniqueIds.length === 0) return map;

  const [rpcCountsRes, ownRes] = await Promise.all([
    supabase.rpc('get_confession_upvote_counts', { p_confession_ids: uniqueIds }),
    supabase.from('confession_upvotes').select('confession_id').in('confession_id', uniqueIds),
  ]);

  let countRows = rpcCountsRes.data as UpvoteCountRow[] | null;
  if (rpcCountsRes.error) {
    // Fallback to the view only if the RPC migration has not been applied yet.
    const viewRes = await supabase
      .from('confession_upvote_counts')
      .select('confession_id, upvote_count')
      .in('confession_id', uniqueIds);
    countRows = viewRes.data as UpvoteCountRow[] | null;
  }

  countRows?.forEach((row) => {
    map.set(row.confession_id, {
      count: Number(row.upvote_count) || 0,
      mine: false,
    });
  });
  (ownRes.data as Array<{ confession_id: string }> | null)?.forEach((row) => {
    const current = map.get(row.confession_id) || { count: 0, mine: false };
    current.mine = true;
    map.set(row.confession_id, current);
  });
  return map;
}

interface PollVoteCountRow extends PollTallyRow {
  post_id: string;
}

/**
 * Aggregate poll counts (via security-definer RPC) plus the caller's own vote
 * rows (RLS shows only their own). Fails soft to zero tallies if the poll
 * migration has not reached an environment yet, so posts never fail to render.
 */
async function fetchPostPollState(
  rows: ConfessionRow[]
): Promise<Map<string, { tallies: PollTallyRow[]; myVote: number | null }>> {
  const map = new Map<string, { tallies: PollTallyRow[]; myVote: number | null }>();
  const pollIds = Array.from(
    new Set(rows.filter((r) => r.poll_question && Array.isArray(r.poll_options)).map((r) => r.id))
  );
  if (pollIds.length === 0) return map;

  const [countsRes, ownRes] = await Promise.all([
    supabase.rpc('get_post_poll_results', { p_post_ids: pollIds }),
    supabase.from('poll_votes').select('post_id, option_index').in('post_id', pollIds),
  ]);

  if (!countsRes.error) {
    for (const row of (countsRes.data as PollVoteCountRow[] | null) ?? []) {
      const entry = map.get(row.post_id) ?? { tallies: [], myVote: null };
      entry.tallies.push(row);
      map.set(row.post_id, entry);
    }
  }
  if (!ownRes.error) {
    for (const row of (ownRes.data as Array<{ post_id: string; option_index: number }> | null) ?? []) {
      const entry = map.get(row.post_id) ?? { tallies: [], myVote: null };
      entry.myVote = Number(row.option_index);
      map.set(row.post_id, entry);
    }
  }
  return map;
}

async function mapConfessionRowsWithUpvotes(rows: ConfessionRow[]): Promise<CampusConfession[]> {
  const ids = rows.map((r) => r.id);
  const [upvotes, polls] = await Promise.all([
    fetchConfessionUpvoteState(ids),
    fetchPostPollState(rows),
  ]);
  return rows.map((row) => mapConfessionRow(row, upvotes.get(row.id), polls.get(row.id)));
}

function mapCallRowToVoiceCallSession(
  row: CallRow,
  userMap: Map<string, AppUser>
): VoiceCallSession {
  const caller = userMap.get(row.caller_id);
  const receiver = userMap.get(row.receiver_id);
  const offerStr =
    typeof row.offer === 'string'
      ? row.offer
      : row.offer && typeof row.offer === 'object'
        ? JSON.stringify(row.offer)
        : undefined;
  const answerStr =
    typeof row.answer === 'string'
      ? row.answer
      : row.answer && typeof row.answer === 'object'
        ? JSON.stringify(row.answer)
        : undefined;

  return {
    id: row.id,
    callerId: row.caller_id,
    callerName: caller?.fullName || 'GSU Member',
    callerAvatar: caller ? serializeUserAvatar(caller) : undefined,
    callerDepartment: caller?.department || '',
    receiverId: row.receiver_id,
    receiverName: receiver?.fullName || 'GSU Member',
    receiverAvatar: receiver ? serializeUserAvatar(receiver) : undefined,
    receiverDepartment: receiver?.department || '',
    dmChatId: getCachedDmChatId(row.caller_id, row.receiver_id) || '',
    status: ((row.status as VoiceCallStatus) || 'ringing'),
    offer: offerStr,
    answer: answerStr,
    acceptedAt: toAppTimestamp(row.started_at),
    createdAt: toAppTimestamp(row.created_at),
    updatedAt: toAppTimestamp(row.ended_at || row.started_at || row.created_at),
  };
}

// ============================================================
// Profile, Presence & Block List Operations (Issue #5)
// ============================================================

export function isBlockedBetweenUsers(
  userA?: Pick<AppUser, 'uid' | 'blockedUsers'> | null,
  userB?: Pick<AppUser, 'uid' | 'blockedUsers'> | null
): boolean {
  if (!userA || !userB) return false;
  const aBlockedB = Array.isArray(userA.blockedUsers) && userA.blockedUsers.includes(userB.uid);
  const bBlockedA = Array.isArray(userB.blockedUsers) && userB.blockedUsers.includes(userA.uid);
  return aBlockedB || bBlockedA;
}

export async function toggleBlockUser(
  myUid: string,
  currentBlockedUsers: string[] = [],
  targetUid: string,
  shouldBlock: boolean
): Promise<string[]> {
  if (!myUid || !targetUid || myUid === targetUid) return currentBlockedUsers;
  const next = shouldBlock
    ? Array.from(new Set([...currentBlockedUsers, targetUid]))
    : currentBlockedUsers.filter((id) => id !== targetUid);

  const { data, error } = await supabase
    .from('profiles')
    .update({
      blocked_users: next,
      updated_at: new Date().toISOString(),
    })
    .eq('id', myUid).select('id');
  if (error) throw new Error(error.message);

  if (!Array.isArray(data) || data.length !== 1) throw new Error('The block change was not confirmed. Please try again.');

  emitTableSync('profiles', myUid);
  return next;
}

const profileCache = new Map<string, AppUser>();
let profileCacheGeneration = 0;

function cacheUsers(users: AppUser[]): void {
  for (const u of users) {
    if (u?.uid) profileCache.set(u.uid, u);
  }
}

export function getCachedProfile(uid: string): AppUser | undefined {
  return profileCache.get(uid);
}

export async function resolveProfilesByIds(ids: string[]): Promise<Record<string, AppUser>> {
  const uniqueIds = Array.from(new Set(ids.map((id) => (id || '').trim()).filter(Boolean)));
  const result: Record<string, AppUser> = {};
  const missing: string[] = [];

  for (const id of uniqueIds) {
    const cached = profileCache.get(id);
    if (cached) {
      result[id] = cached;
    } else {
      missing.push(id);
    }
  }

  for (let i = 0; i < missing.length; i += 100) {
    const chunk = missing.slice(i, i + 100);
    const { data, error } = await supabase
      .from('public_profiles')
      .select(PUBLIC_PROFILE_COLUMNS)
      .in('id', chunk);
    if (error || !Array.isArray(data)) continue;
    for (const row of data as ProfileRow[]) {
      const mapped = mapProfileRowToAppUser(row);
      profileCache.set(mapped.uid, mapped);
      result[mapped.uid] = mapped;
    }
  }

  return result;
}

export async function searchPeople(q: string): Promise<AppUser[]> {
  const clean = q.trim();
  if (!clean) return [];
  const { data, error } = await supabase.rpc('search_people', { q: clean });
  if (error) {
    throw new Error(error.message);
  }
  const rows = Array.isArray(data) ? (data as ProfileRow[]) : [];
  // search_people returns a deliberately minimal public shape (no status or
  // study fields). Its server predicate admits approved profiles only. Do not
  // reuse the generic mapper's missing-status = pending account-gate default.
  // Do not put minimal search rows in the full-profile cache: that would
  // erase loaded course/faculty metadata and suppress later profile hydration.
  return rows.map((row) => mapProfileRowToAppUser({ ...row, status: 'approved' }));
}

export async function getPendingUserIdCardSignedUrl(
  userId: string
): Promise<{ url: string; isPdf: boolean; fileName: string } | null> {
  const cleanId = (userId || '').trim();
  if (!cleanId) return null;
  const {data:storagePath,error}=await supabase.rpc('review_proof_path',{target:cleanId});
  if(error)throw new Error(error.message);
  if(typeof storagePath!=='string')return null;
  const url = await signPrivateObject('id-cards', storagePath);
  return {
    url,
    isPdf: storagePath.toLowerCase().endsWith('.pdf'),
    fileName: proofFileName(storagePath),
  };
}

/**
 * Send one reminder to a pending applicant who has not uploaded proof yet.
 * Returns the new reminder timestamp. The database rate-limits to one every 20 hours.
 */
export async function nudgePendingUser(userId: string): Promise<string | null> {
  const cleanId = (userId || '').trim();
  if (!cleanId) throw new Error('That applicant could not be found.');
  const {data,error}=await supabase.rpc('nudge_pending_signup',{target:cleanId});
  if(error)throw new Error(error.message);
  return typeof data === 'string' ? data : null;
}

function writeCachedOwnProfile(profile: AppUser): void {
  writeLocalStorage(`gsu_cached_profile_${profile.uid}`, {
    ...profile,
    createdAt: profile.createdAt?.toISOString() ?? null,
    updatedAt: profile.updatedAt?.toISOString() ?? null,
    lastSeen: profile.lastSeen?.toISOString() ?? null,
  });
}

function readCachedOwnProfile(uid: string): AppUser | null {
  const cached = readLocalStorage<Record<string, unknown> | null>(
    `gsu_cached_profile_${uid}`,
    null
  );
  if (!cached || typeof cached !== 'object' || cached.uid !== uid) return null;
  return {
    ...(cached as unknown as AppUser),
    createdAt: toAppTimestamp(cached.createdAt as string | null),
    updatedAt: toAppTimestamp(cached.updatedAt as string | null),
    lastSeen: toAppTimestamp(cached.lastSeen as string | null),
  };
}

function removeCachedOwnProfile(uid: string): void {
  try {
    localStorage.removeItem(`gsu_cached_profile_${uid}`);
  } catch {
    // Ignore storage errors
  }
}

/** Clear reviewer data when the server cannot confirm the current session. */
export async function clearReviewerSessionCache(uid: string): Promise<void> {
  // Clear the whole in-memory map: it also contains applicants loaded by reviewers.
  profileCacheGeneration += 1;
  profileCache.clear();
  removeCachedOwnProfile(uid);
  const { clearOfflineLibrary, isOfflineLibrarySupported } = await import('../lib/offlineLibrary');
  if (isOfflineLibrarySupported()) await clearOfflineLibrary(uid);
}

export interface OwnProfileLoad {
  /** The profile we can show: the server row, or the last good copy on disk. */
  profile: AppUser | null;
  /** Set only when the server call itself failed. A missing row is not an error. */
  error: string | null;
}

/**
 * One profile read that keeps "the server failed" separate from "there is no
 * such row", so the app can offer a retry instead of dropping to sign-in.
 */
export async function loadOwnProfile(uid: string): Promise<OwnProfileLoad> {
  if (!uid) return { profile: null, error: null };
  const generation = profileCacheGeneration;
  try {
    const [{ data: profileRow, error }, { data: memberRows }] = await withTimeout(
      Promise.all([
        supabase.from('profiles').select(OWN_PROFILE_COLUMNS).eq('id', uid).maybeSingle(),
        supabase
          .from('chat_members')
          .select('chat_id, is_pinned')
          .eq('user_id', uid)
          .eq('is_pinned', true),
      ]),
    );
    if (generation !== profileCacheGeneration) return { profile: null, error: 'Session changed.' };
    if (error) {
      return {
        profile: readCachedOwnProfile(uid),
        error: error.message || 'Your profile could not be loaded.',
      };
    }
    if (!profileRow) {
      removeCachedOwnProfile(uid);
      return { profile: null, error: null };
    }
    const pinnedIds = Array.isArray(memberRows)
      ? (memberRows as ChatMemberRow[]).map((m) => m.chat_id)
      : [];
    const mapped = mapProfileRowToAppUser(profileRow as ProfileRow, pinnedIds);
    profileCache.set(mapped.uid, mapped);
    writeCachedOwnProfile(mapped);
    return { profile: mapped, error: null };
  } catch (err) {
    if (generation !== profileCacheGeneration) return { profile: null, error: 'Session changed.' };
    return {
      profile: readCachedOwnProfile(uid),
      error: err instanceof Error ? err.message : 'Your profile could not be loaded.',
    };
  }
}

export async function fetchProfileById(uid: string): Promise<AppUser | null> {
  return (await loadOwnProfile(uid)).profile;
}

export async function updateUserLastSeen(uid: string): Promise<void> {
  if (!uid) return;
  const nowIso = new Date().toISOString();
  const { error } = await supabase
    .from('profiles')
    .update({
      last_seen: nowIso,
      updated_at: nowIso,
    })
    .eq('id', uid);
  if (error) {
    console.warn('Last seen update warning:', error.message);
  }
}

export function subscribeToOnlinePresence(
  uid: string,
  onOnlineIds: (ids: Set<string>) => void
): () => void {
  if (!uid) {
    onOnlineIds(new Set());
    return () => undefined;
  }

  let active = true;
  const channel = supabase.channel('gsu-online-presence', {
    config: { presence: { key: uid } },
  });

  const syncPresence = () => {
    if (!active) return;
    const state = channel.presenceState();
    const online = new Set<string>(Object.keys(state));
    online.add(uid);
    onOnlineIds(online);
  };

  channel
    .on('presence', { event: 'sync' }, syncPresence)
    .on('presence', { event: 'join' }, syncPresence)
    .on('presence', { event: 'leave' }, syncPresence)
    .subscribe((status) => {
      if (status === 'SUBSCRIBED' && active) {
        channel
          .track({ online_at: new Date().toISOString() })
          .catch(() => undefined);
      }
    });

  return () => {
    active = false;
    channel.untrack().catch(() => undefined);
    supabase.removeChannel(channel);
  };
}

function toTitleCaseName(raw: string): string {
  return raw
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export async function updateOwnFullName(uid: string, rawFullName: string): Promise<void> {
  const fullName = clampStr(toTitleCaseName(rawFullName), 100);
  if (fullName.length < 2) {
    throw new Error('Full name must be at least 2 characters.');
  }
  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: fullName,
      updated_at: new Date().toISOString(),
    })
    .eq('id', uid);
  if (error) throw new Error(error.message);
  emitTableSync('profiles', uid);
}

/** Short serif bio shown on the You hero (profiles.study_bio, max 140 chars). */
export async function updateOwnStudyBio(uid: string, rawBio: string): Promise<void> {
  if (!uid) return;
  const bio = clampStr(rawBio.replace(/\s+/g, ' '), 140);
  const { error } = await supabase
    .from('profiles')
    .update({
      study_bio: bio || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', uid);
  if (error) throw new Error(error.message);
  emitTableSync('profiles', uid);
}

export async function updateOwnAvatar(
  uid: string,
  input: { file?: Blob | File | null; photoURL?: string | null; avatarId?: string | null },
  options?: { isAdmin?: boolean }
): Promise<void> {
  if (!uid) return;
  const payload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (input.file) {
    if (input.file.size < 1) {
      throw new Error('Selected profile photo is empty.');
    }
    if (input.file.size > MAX_AVATAR_BYTES) {
      throw new Error('Profile photo exceeds the 2 MB limit. Please pick a smaller image.');
    }
    const ext = input.file.type === 'image/png' ? 'png' : input.file.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${uid}/${crypto.randomUUID()}_avatar.${ext}`;
    payload.photo_url = await uploadToStorageBucket(
      'avatars',
      path,
      input.file,
      input.file.type || 'image/jpeg'
    );
  } else if (input.photoURL === null) {
    payload.photo_url = null;
  } else if (typeof input.photoURL === 'string') {
    const cleanPhoto = input.photoURL.trim();
    payload.photo_url = cleanPhoto || null;
  }

  if (input.avatarId === null) {
    payload.avatar_id = null;
  } else if (typeof input.avatarId === 'string') {
    const cleanAvatar = input.avatarId.trim();
    if (!cleanAvatar) {
      payload.avatar_id = null;
    } else {
      const matchedPreset = PRESET_AVATARS.find((p) => p.id === cleanAvatar);
      if (!matchedPreset) {
        throw new Error('Selected preset avatar is invalid.');
      }
      if (matchedPreset.adminOnly && !options?.isAdmin) {
        throw new Error('This preset avatar is reserved for Admins.');
      }
      payload.avatar_id = cleanAvatar;
    }
  }

  const { error } = await supabase.from('profiles').update(payload).eq('id', uid);
  if (error) throw new Error(error.message);
  emitTableSync('profiles', uid);
}

export async function fetchOwnRecoveryEmail(): Promise<string> {
  const { data, error } = await supabase
    .from('account_recovery')
    .select('*')
    .limit(1)
    .maybeSingle();
  if (error || !data || typeof data !== 'object') {
    return '';
  }
  const row = data as { email?: string | null; recovery_email?: string | null };
  return (row.email || row.recovery_email || '').trim();
}

export async function changeOwnPassword(
  currentPassword: string,
  newPassword: string, captchaToken?: string
): Promise<void> {
  if (!currentPassword) {
    throw new Error('Please enter your current password.');
  }
  if (newPassword.length < 8) {
    throw new Error('New password must be at least 8 characters.');
  }
  if (newPassword === currentPassword) {
    throw new Error('New password must be different from your current password.');
  }

  await verifyOwnPassword(currentPassword, 'changing your password',captchaToken);

  const { error: updateErr } = await withTimeout(
    supabase.auth.updateUser({
      password: newPassword,
    }),
  );
  if (updateErr) {
    throw new Error(updateErr.message);
  }
}

/**
 * Deletes the caller's account permanently via the `delete_own_account()`
 * RPC: the profile, login, identifier mapping, recovery addresses and contact
 * details go. Messages the student already sent stay in their chats,
 * re-pointed at a deleted-account placeholder, because the other side of the
 * conversation depends on them. The user's current password is verified
 * against Supabase Auth first so a stray click — or someone with
 * momentary access to an unlocked device — cannot wipe the account.
 */
export async function requestOwnAccountDeletion(
  password: string, captchaToken?: string
): Promise<'deleted' | 'manual_required'> {
  await verifyOwnPassword(password, 'deleting your account',captchaToken);

  const { error } = await supabase.rpc('delete_own_account');
  if (!error) {
    // Same order as signOutUser: push teardown first, then the sign-out.
    await teardownPushForSignOut();
    await supabase.auth.signOut().catch(() => undefined);
    return 'deleted';
  }
  const msg = error.message || '';
  if (
    error.code === 'PGRST202' ||
    error.code === '42883' ||
    /could not find the function|does not exist|schema cache/i.test(msg)
  ) {
    return 'manual_required';
  }
  throw new Error(msg || 'Could not process account deletion request.');
}

/**
 * Collects the caller's own account details, notices, materials and sent chat
 * messages for the "Download my data" file. Media files are not embedded;
 * notice and material attachments appear as storage links.
 */
export async function fetchMyDataExport(currentUser: AppUser): Promise<MyDataExport> {
  const uid = currentUser.uid;
  // Follow every page, with a unique secondary order so equal timestamps do
  // not reshuffle between requests. This is not a database snapshot: activity
  // during export may still change the result.
  const allPages = async (table: 'announcements' | 'resources' | 'messages', columns: string, ownerColumn: string) => {
    const rows = await collectExportPages(async (from, to) => {
      let query = supabase.from(table).select(columns).eq(ownerColumn, uid);
      if (table === 'messages') query = query.eq('is_deleted', false);
      const { data, error } = await query.order('created_at', { ascending: false }).order('id', { ascending: false }).range(from, to);
      if (error) throw new Error(error.message || 'Could not prepare your data.');
      return (data || []) as unknown as Array<Record<string, unknown>>;
    });
    return { data: rows, error: null };
  };
  const [profileRes, noticesRes, materialsRes, messagesRes] = await Promise.all([
    supabase.from('profiles').select('full_name, role, status, matric_no, staff_id, department, level, email, phone, grad_year, is_alumni, created_at').eq('id', uid).maybeSingle(),
    allPages('announcements', 'title, body, audience_kind, audience_value, status, created_at, decided_by_name, decided_at, decline_reason', 'author_id'),
    allPages('resources', 'title, course_code, department, level, file_type, downloads, created_at, file_url', 'uploaded_by'),
    allPages('messages', 'chat_id, content, media_type, file_name, created_at, is_deleted', 'sender_id'),
  ]);

  const failed = [profileRes.error, noticesRes.error, materialsRes.error, messagesRes.error].find(
    (err) => Boolean(err)
  );
  if (failed) throw new Error(failed.message || 'Could not prepare your data.');

  const categories = ['marketplace', 'statuses', 'moments', 'confessions', 'comments', 'reports', 'confession_votes', 'poll_votes', 'reactions', 'notification_preferences', 'devices', 'consent'] as const;
  const sections = await Promise.all(categories.map(async (category) => {
    const rows = await collectExportPages(async (from, to) => {
      const { data, error } = await supabase.rpc('export_own_category', { p_category: category, p_offset: from, p_limit: to - from + 1 });
      if (error) throw new Error(error.message || 'Could not prepare your data.');
      return (data || []) as Array<Record<string, unknown>>;
    });
    return [category, rows] as const;
  }));
  const extras = Object.fromEntries(sections);
  const profile = (profileRes.data || null) as Record<string, unknown> | null;
  const text = (value: unknown): string => (typeof value === 'string' ? value : '');
  const num = (value: unknown): number => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const messageRows = (messagesRes.data || []) as Array<Record<string, unknown>>;
  const chatIds = Array.from(
    new Set(messageRows.map((row) => text(row.chat_id)).filter(Boolean))
  );
  const chatNames = new Map<string, string>();
  for (let i = 0; i < chatIds.length; i += 500) {
    const { data: chatRows, error } = await supabase.from('chats').select('id, name').in('id', chatIds.slice(i, i + 500));
    if (error) throw new Error(error.message || 'Could not prepare your data.');
    (chatRows || []).forEach((row: Record<string, unknown>) => {
      const id = text(row.id);
      if (id) chatNames.set(id, text(row.name) || 'Chat');
    });
  }

  return buildMyDataExport({
    extras,
    account: {
      name: text(profile?.full_name) || currentUser.fullName,
      role: text(profile?.role) || currentUser.role,
      status: text(profile?.status) || currentUser.status,
      studentId: text(profile?.matric_no) || currentUser.idNumber,
      staffId: text(profile?.staff_id),
      department: text(profile?.department) || currentUser.department,
      level: text(profile?.level) || currentUser.level,
      email: text(profile?.email),
      phone: text(profile?.phone),
      graduationYear: profile?.grad_year == null ? null : num(profile.grad_year),
      alumni: Boolean(profile?.is_alumni),
      joinedAt: text(profile?.created_at),
    },
    notices: ((noticesRes.data || []) as Array<Record<string, unknown>>).map((row) => ({
      title: text(row.title),
      body: text(row.body),
      audience: [text(row.audience_kind), text(row.audience_value)].filter(Boolean).join(' · '),
      status: text(row.status),
      postedAt: text(row.created_at),
      decidedBy: text(row.decided_by_name),
      decidedAt: text(row.decided_at),
      declineReason: text(row.decline_reason),
    })),
    materials: ((materialsRes.data || []) as Array<Record<string, unknown>>).map((row) => ({
      title: text(row.title),
      courseCode: text(row.course_code),
      department: text(row.department),
      level: text(row.level),
      fileType: text(row.file_type),
      downloads: num(row.downloads),
      uploadedAt: text(row.created_at),
      fileUrl: text(row.file_url),
    })),
    messages: messageRows.map((row) => ({
      chat: chatNames.get(text(row.chat_id)) || 'Chat',
      sentAt: text(row.created_at),
      text: readMessageText(
        text(row.content),
        text(row.media_type) || null,
        text(row.file_name) || null
      ),
    })),
  });
}

export async function fetchMyGpaState(userId: string): Promise<StoredGpaState | null> {
  if (!userId) return null;
  const { data, error } = await supabase
    .from('gpa_states')
    .select('courses, prior_units, prior_cgpa, target_cgpa, upcoming_units')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;

  const row = data as Record<string, unknown>;
  return normalizeGpaState({
    courses: row.courses,
    priorUnits: row.prior_units,
    priorCgpa: row.prior_cgpa,
    targetCgpa: Number(row.target_cgpa),
    upcomingUnits: row.upcoming_units,
  });
}

export async function saveMyGpaState(userId: string, state: StoredGpaState): Promise<void> {
  if (!userId) return;
  const { error } = await supabase.from('gpa_states').upsert(
    {
      user_id: userId,
      courses: state.courses,
      prior_units: state.priorUnits,
      prior_cgpa: state.priorCgpa,
      target_cgpa: state.targetCgpa,
      upcoming_units: state.upcomingUnits,
      saved_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  if (error) throw new Error(error.message);
}

export async function listOutgoingStudyPartnerInvites(userId: string): Promise<string[]> {
  if (!userId) return [];
  const { data, error } = await supabase
    .from('study_partner_invites')
    .select('recipient_id')
    .eq('sender_id', userId);
  if (error) throw new Error(error.message);
  return (data || []).map((row: { recipient_id: string }) => row.recipient_id);
}

export async function setStudyPartnerInvite(
  senderId: string,
  recipientId: string,
  invited: boolean
): Promise<void> {
  if (!senderId || !recipientId || senderId === recipientId) {
    throw new Error('Choose another approved member to invite.');
  }
  if (invited) {
    const { error } = await supabase.from('study_partner_invites').insert({
      sender_id: senderId,
      recipient_id: recipientId,
    });
    if (error && error.code !== '23505') throw new Error(error.message);
    return;
  }
  const { error } = await supabase
    .from('study_partner_invites')
    .delete()
    .eq('sender_id', senderId)
    .eq('recipient_id', recipientId);
  if (error) throw new Error(error.message);
}

export async function updateOwnStudyProfile(
  uid: string,
  rawCourses: string[],
  rawStudySpot: string
): Promise<void> {
  if (!uid) return;
  const cleanedCourses: string[] = [];
  const seen = new Set<string>();
  for (const raw of rawCourses) {
    const clean = clampStr(raw.toUpperCase().replace(/\s+/g, ' '), 20);
    if (clean.length >= 2 && !seen.has(clean)) {
      seen.add(clean);
      cleanedCourses.push(clean);
      if (cleanedCourses.length >= 8) break;
    }
  }
  const studySpot = clampStr(rawStudySpot, 80);
  const storedCourses = studySpot
    ? [...cleanedCourses, `${STUDY_SPOT_PREFIX}${studySpot}`]
    : cleanedCourses;

  const { error } = await supabase
    .from('profiles')
    .update({
      study_courses: storedCourses,
      updated_at: new Date().toISOString(),
    })
    .eq('id', uid);

  if (error) throw new Error(error.message);
  emitTableSync('profiles', uid);
}

export async function getMyAccountStatus(): Promise<MyAccountStatus> {
  // The lifecycle gate must never hang: a timeout rejects like a server error,
  // and the caller shows its retry screen instead of guessing a status.
  const session = await withTimeout(supabase.rpc('active_app_session'));
  if (session.error || session.data !== true) {
    throw new Error('Your session could not be confirmed. Please retry.');
  }
  const { data, error } = await withTimeout(supabase.rpc('get_my_account_status'));
  if (error) {
    throw new Error(error.message);
  }
  const raw = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | null;
  const rawStatus = typeof raw?.status === 'string' ? raw.status : 'active';
  const validStatuses: AccountLifecycleStatus[] = [
    'active',
    'alumni',
    'verify_pending',
    'expired',
    'no_profile',
  ];
  const status: AccountLifecycleStatus = validStatuses.includes(
    rawStatus as AccountLifecycleStatus
  )
    ? (rawStatus as AccountLifecycleStatus)
    : 'active';

  return {
    status,
    is_alumni: Boolean(raw?.is_alumni),
    is_exempt: Boolean(raw?.is_exempt),
    verify_deadline: typeof raw?.verify_deadline === 'string' ? raw.verify_deadline : null,
    alumni_verified_at:
      typeof raw?.alumni_verified_at === 'string' ? raw.alumni_verified_at : null,
    expires_at: typeof raw?.expires_at === 'string' ? raw.expires_at : null,
  };
}

export async function verifyAlumniAccount(): Promise<void> {
  const { error } = await supabase.rpc('verify_alumni_account');
  if (error) {
    throw new Error(error.message);
  }
  emitTableSync('profiles');
}

export async function adminSetAlumniExempt(userId: string, exempt: boolean): Promise<void> {
  if (!userId) throw new Error('User ID is required.');
  const { error } = await supabase.rpc('admin_set_alumni_exempt', {
    p_user_id: userId,
    p_exempt: exempt,
  });
  if (error) {
    throw new Error(error.message);
  }
  emitTableSync('profiles', userId);
}

export async function adminExpireUser(userId: string): Promise<void> {
  if (!userId) throw new Error('User ID is required.');
  const { error } = await supabase.rpc('admin_expire_user', {
    p_user_id: userId,
  });
  if (error) {
    throw new Error(error.message);
  }
  emitTableSync('profiles', userId);
}

export async function adminBlockAccount(userId: string, reason: string): Promise<void> {
  const cleanReason = clampStr(reason, 500);
  if (!userId) throw new Error('User ID is required.');
  if (cleanReason.length < 3) throw new Error('Give a reason for blocking this account.');
  const { error } = await supabase.rpc('admin_block_account', {
    p_target: userId,
    p_reason: cleanReason,
  });
  if (error) throw new Error(error.message);
  emitTableSync('profiles', userId);
}

export async function fetchUserLastLogins(
  userIds: string[]
): Promise<Record<string, string | null>> {
  const ids = Array.from(new Set(userIds.filter(Boolean)));
  if (ids.length === 0) return {};
  const { data, error } = await supabase.rpc('admin_get_last_logins', {
    p_user_ids: ids.slice(0, 1000),
  });
  if (error) throw new Error(error.message);
  const out: Record<string, string | null> = {};
  (Array.isArray(data) ? data : []).forEach((row: { user_id?: string; last_sign_in_at?: string | null }) => {
    if (row.user_id) out[row.user_id] = row.last_sign_in_at || null;
  });
  // Ensure accounts with no auth row / no login are shown as never instead of loading.
  ids.forEach((id) => {
    if (!(id in out)) out[id] = null;
  });
  return out;
}

export async function sendAdminPasswordReset(userId: string): Promise<void> {
  if (!userId) throw new Error('User ID is required.');
  const { data, error } = await supabase.functions.invoke('admin-password-reset', {
    body: { userId },
  });
  if (error) {
    let message = 'Could not send the password reset email.';
    const context = (error as { context?: { json?: () => Promise<unknown> } }).context;
    try {
      const body = context?.json ? ((await context.json()) as { error?: unknown }) : null;
      if (body && typeof body.error === 'string' && body.error.trim()) message = body.error;
    } catch {
      // Keep the friendly fallback.
    }
    throw new Error(message);
  }
  if (!data || (data as { ok?: unknown }).ok !== true) {
    throw new Error('Could not send the password reset email.');
  }
}

export interface FeatureFlagRow {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
  updated_at: string | null;
  updated_by: string | null;
  updated_by_name: string | null;
}

export async function fetchFeatureFlags(): Promise<FeatureFlagRow[]> {
  const { data, error } = await supabase.rpc('admin_list_feature_flags');
  if (error) throw new Error(error.message);
  return (Array.isArray(data) ? data : []) as FeatureFlagRow[];
}

export async function setFeatureFlag(key: string, enabled: boolean): Promise<void> {
  const { error } = await supabase.rpc('admin_set_feature_flag', {
    p_key: key,
    p_enabled: enabled,
  });
  if (error) throw new Error(error.message);
}

export interface AdminAuditRow {
  id: number;
  actor_id: string | null;
  actor_name: string;
  actor_role: string;
  action: string;
  target_type: string;
  target_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export async function fetchAdminAuditLog(limit = 100): Promise<AdminAuditRow[]> {
  const { data, error } = await supabase.rpc('admin_list_audit_log', {
    p_limit: limit,
  });
  if (error) throw new Error(error.message);
  return (Array.isArray(data) ? data : []) as AdminAuditRow[];
}

// ============================================================
// Groups, DMs & Memberships (Issues #1, #3, #8)
// ============================================================

export async function invitePeopleToGroup(
  chatId: string,
  inviterUid: string,
  userIds: string[],
  options: { ignoreExisting?: boolean } = {}
): Promise<void> {
  if (!chatId || !inviterUid || userIds.length === 0) return;
  const rows = userIds.map((userId) => ({
    chat_id: chatId,
    user_id: userId,
    invited_by: inviterUid,
    status: 'pending',
    created_at: new Date().toISOString(),
    responded_at: null,
  }));
  const { error } = await supabase
    .from('chat_invites')
    .upsert(rows, { onConflict: 'chat_id,user_id', ignoreDuplicates: options.ignoreExisting ?? false });
  if (error) throw new Error(error.message);
}

export async function fetchMyChatInvites(uid: string): Promise<ChatInvite[]> {
  if (!uid) return [];
  const { data, error } = await supabase.rpc('my_chat_invites');
  if (error) throw new Error(error.message);

  return ((data || []) as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id || ''),
    chatId: String(row.chat_id || ''),
    chatName: String(row.chat_name || '') || 'Group',
    inviterName: String(row.inviter_name || ''),
    createdAt: row.created_at ? toAppTimestamp(String(row.created_at)) : null,
  }));
}

export async function respondToChatInvite(
  inviteId: string,
  accept: boolean
): Promise<string | null> {
  if (!inviteId) throw new Error('That invitation is no longer available.');
  const { data, error } = await supabase.rpc(
    accept ? 'accept_chat_invite' : 'decline_chat_invite',
    { p_invite: inviteId }
  );
  if (error) throw new Error(error.message);
  if (!accept) return null;
  return typeof data === 'string' ? data : null;
}

export function subscribeToMyChatInvites(uid: string, onChange: () => void): () => void {
  if (!uid) return () => undefined;
  const channel = supabase
    .channel(`invites:${uid}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'chat_invites', filter: `user_id=eq.${uid}` },
      () => onChange()
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

async function ensureChatMemberRow(chatId: string, userId: string, strict = false): Promise<boolean> {
  const { data: existing, error: lookupError } = await supabase
    .from('chat_members')
    .select('chat_id')
    .eq('chat_id', chatId)
    .eq('user_id', userId)
    .maybeSingle();
  if (lookupError && strict) throw new Error(lookupError.message);
  if (existing) return false;

  const { error } = await supabase.from('chat_members').upsert(
    {
      chat_id: chatId,
      user_id: userId,
      is_pinned: false,
      joined_at: new Date().toISOString(),
      unread_count: 0,
    },
    { onConflict: 'user_id,chat_id' }
  );
  if (error) {
    if (strict) throw new Error(error.message);
    console.warn('ensureChatMemberRow warning:', error.message);
    return false;
  }
  return true;
}

export async function createAdminGroup(
  adminUser: AppUser,
  input: {
    name: string;
    scopeType: CustomGroupScope;
    department?: string;
    level?: string;
    invitedUsers?: AppUser[];
    allApprovedUsers?: AppUser[];
  }
): Promise<string> {
  if (adminUser.status !== 'approved') {
    throw new Error('Your account needs to be approved before you can create a group.');
  }
  if (!isAdminRole(adminUser.dbRole || adminUser.role) && input.scopeType !== 'invited') {
    throw new Error(
      'Section-wide groups are provisioned for you. Create a private group and invite people instead.'
    );
  }

  const name = clampStr(input.name, 120);
  if (name.length < 2) {
    throw new Error('Group name must be at least 2 characters.');
  }

  // An invite-only group holds the creator plus up to 255 invited people.
  if (input.scopeType === 'invited') {
    const seats = (input.invitedUsers || []).filter(
      (u) => u.status === 'approved' && u.uid !== adminUser.uid
    ).length;
    if (seats > MAX_GROUP_MEMBERS - 1) {
      throw new Error(
        `A group holds up to ${MAX_GROUP_MEMBERS} members, including you. Remove ${seats - (MAX_GROUP_MEMBERS - 1)} before creating it.`
      );
    }
  }

  // Retrying an accepted write must finish missing invitations, not silently
  // report success or reset invitations that people already answered.
  const finishPrivateGroup = async (chatId: string) => {
    try {
      await ensureChatMemberRow(chatId, adminUser.uid, true);
      const ids = [...new Set((input.invitedUsers || []).filter(u => u.status === 'approved' && u.uid !== adminUser.uid).map(u => u.uid))];
      if (ids.length) {
        const [{ data: invites, error: inviteError }, { data: members, error: memberError }] = await Promise.all([
          supabase.from('chat_invites').select('user_id').eq('chat_id', chatId).in('user_id', ids),
          supabase.from('chat_members').select('user_id').eq('chat_id', chatId).in('user_id', ids),
        ]);
        if (inviteError || memberError) throw new Error((inviteError || memberError)!.message);
        const alreadyHandled = new Set([...(invites || []), ...(members || [])].map(row => row.user_id));
        await invitePeopleToGroup(chatId, adminUser.uid, ids.filter(id => !alreadyHandled.has(id)), { ignoreExisting: true });
      }
    } catch (error) {
      throw new Error(`The group exists, but setup is incomplete. Try Create again with the same name and members. ${error instanceof Error ? error.message : ''}`);
    } finally {
      emitTableSync('chats');
      emitTableSync('chat_members');
    }
    return chatId;
  };

  // One owner, one literal name (LIKE wildcards must not match another group).
  if (input.scopeType === 'invited') {
    const { data: existing, error: lookupError } = await supabase
      .from('chats')
      .select('id,last_message')
      .eq('created_by', adminUser.uid)
      .eq('group_type', 'custom')
      .eq('name', name)
      .limit(1);
    if (lookupError) throw new Error(lookupError.message);
    if (existing && existing.length > 0) {
      const { meta } = decodeEnvelope<ChatMetaEnvelope>(existing[0].last_message);
      if (meta?.accessKey !== 'invited') throw new Error('You already have a group with this name. Choose a different name for this private group.');
      return finishPrivateGroup(existing[0].id as string);
    }
  }

  let department = '';
  let level = '';
  let accessKey = 'all';
  let groupType = 'custom';
  let introText = `Admin created campus-wide group "${name}".`;

  if (input.scopeType === 'department') {
    department = clampStr(input.department || '', 80);
    if (department.length < 2) throw new Error('Please choose a department for this group.');
    accessKey = `dept:${department}`;
    groupType = 'custom';
    introText = `Department group for ${department}.`;
  } else if (input.scopeType === 'deptLevel') {
    department = clampStr(input.department || '', 80);
    level = clampStr(input.level || '', 20);
    if (department.length < 2 || !level) {
      throw new Error('Please choose both a department and level.');
    }
    accessKey = `deptLevel:${department}|${level}`;
    groupType = 'custom';
    const lvlLabel = formatLevelLabel(level);
    introText = `Cohort group for ${department} (${lvlLabel}).`;
  } else if (input.scopeType === 'invited') {
    accessKey = 'invited';
    groupType = 'custom';
    introText = `Private group created by ${adminUser.fullName}.`;
  }

  const chatId = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  const metaEnvelope: ChatMetaEnvelope = {
    __gsu: 1,
    type: 'custom',
    accessKey,
    lastMessageText: clampStr(introText, 180),
    lastMessageSender: clampStr(adminUser.fullName, 60),
    updatedAt: nowIso,
  };

  const { error } = await supabase.from('chats').insert({
    id: chatId,
    created_by: adminUser.uid,
    name,
    department,
    level,
    group_type: groupType,
    is_group: true,
    last_message: encodeEnvelope(metaEnvelope),
    last_message_at: nowIso,
    created_at: nowIso,
  });

  if (error) throw new Error(error.message);

  if (input.scopeType === 'invited') return finishPrivateGroup(chatId);

  await ensureChatMemberRow(chatId, adminUser.uid);
  if (input.allApprovedUsers && input.allApprovedUsers.length > 0) {
    const matching = input.allApprovedUsers.filter((u) => {
      if (u.status !== 'approved' || u.uid === adminUser.uid) return false;
      if (input.scopeType === 'all') return true;
      if (input.scopeType === 'department') return u.department === department;
      return u.department === department && u.level === level;
    });
    for (const member of matching) {
      await ensureChatMemberRow(chatId, member.uid);
    }
  }

  emitTableSync('chats');
  emitTableSync('chat_members');
  return chatId;
}

export async function deleteCustomGroup(chatId: string): Promise<void> {
  const { error } = await supabase.from('chats').delete().eq('id', chatId);
  if (error) throw new Error(error.message);
  emitTableSync('chats');
  emitTableSync('chat_members');
}

export async function openOrCreateDmChat(
  currentUser: AppUser,
  targetUser: AppUser
): Promise<string> {
  if (currentUser.uid === targetUser.uid) {
    throw new Error('You cannot start a direct message with yourself.');
  }

  const cached = getCachedDmChatId(currentUser.uid, targetUser.uid);
  if (cached && !isBlockedBetweenUsers(currentUser, targetUser)) {
    return cached;
  }

  const { data, error } = await supabase.rpc('start_dm', {
    other: targetUser.uid,
  });
  if (error) {
    throw new Error(error.message);
  }

  const chatId =
    typeof data === 'string'
      ? data.trim()
      : data && typeof data === 'object'
        ? String(
            (data as { id?: unknown; chat_id?: unknown; start_dm?: unknown }).id ||
              (data as { chat_id?: unknown }).chat_id ||
              (data as { start_dm?: unknown }).start_dm ||
              ''
          ).trim()
        : '';

  if (!chatId) {
    throw new Error('Could not open direct conversation.');
  }

  cacheDmChatPair(currentUser.uid, targetUser.uid, chatId);
  emitTableSync('chats');
  emitTableSync('chat_members');
  return chatId;
}

async function updateChatMetadata(
  chatId: string,
  updater: (current: ChatThread) => Partial<ChatMetaEnvelope>,
  columnUpdates: Record<string, unknown> = {}
): Promise<void> {
  const { data: row, error: fetchErr } = await supabase
    .from('chats')
    .select('*')
    .eq('id', chatId)
    .maybeSingle();
  if (fetchErr) throw new Error(fetchErr.message);
  if (!row) return;

  const thread = mapChatRowToChatThread(row as ChatRow);
  const { meta: existingEnvelope } = decodeEnvelope<ChatMetaEnvelope>((row as ChatRow).last_message);
  const overrides = updater(thread);
  const mergedEnvelope: ChatMetaEnvelope = {
    ...(existingEnvelope || {}),
    __gsu: 1,
    type: thread.type,
    accessKey: thread.accessKey || '',
    lastMessageText: thread.lastMessageText || '',
    lastMessageSender: thread.lastMessageSender || 'GSU Connect',
    updatedAt: new Date().toISOString(),
    ...overrides,
  };

  const { error } = await supabase
    .from('chats')
    .update({
      last_message: encodeEnvelope(mergedEnvelope as Record<string, unknown>),
      ...columnUpdates,
    })
    .eq('id', chatId);
  if (error) throw new Error(error.message);
  emitTableSync('chats', chatId);
}

export async function togglePinChatForUser(
  uid: string,
  chatId: string,
  currentPinnedChatIds: string[] = []
): Promise<boolean> {
  if (!uid || !chatId) return false;
  const isAlreadyPinned = currentPinnedChatIds.includes(chatId);
  if (!isAlreadyPinned && currentPinnedChatIds.length >= MAX_PINNED_CHATS) {
    throw new Error(`You can pin up to ${MAX_PINNED_CHATS} chats. Unpin one first.`);
  }

  const nextPinned = !isAlreadyPinned;
  const { data: updatedRows, error: updErr } = await supabase
    .from('chat_members')
    .update({ is_pinned: nextPinned })
    .eq('user_id', uid)
    .eq('chat_id', chatId)
    .select('chat_id');

  if (updErr) throw new Error(updErr.message);

  if (!updatedRows || updatedRows.length === 0) {
    const { error: insErr } = await supabase.from('chat_members').upsert(
      {
        user_id: uid,
        chat_id: chatId,
        is_pinned: nextPinned,
        unread_count: 0,
        joined_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,chat_id' }
    );
    if (insErr) throw new Error(insErr.message);
  }

  emitTableSync('chat_members', uid);
  emitTableSync('profiles', uid);
  return nextPinned;
}

export async function fetchMyMutedChatIds(uid: string): Promise<string[]> {
  if (!uid) return [];
  const { data, error } = await supabase
    .from('chat_members')
    .select('chat_id')
    .eq('user_id', uid)
    .eq('muted', true);
  if (error) throw new Error(error.message);
  return ((data || []) as Array<Record<string, unknown>>)
    .map((row) => String(row.chat_id || ''))
    .filter(Boolean);
}

export async function setChatMuted(
  uid: string,
  chatId: string,
  muted: boolean
): Promise<void> {
  if (!uid || !chatId) return;
  const { data: updatedRows, error } = await supabase
    .from('chat_members')
    .update({ muted })
    .eq('user_id', uid)
    .eq('chat_id', chatId)
    .select('chat_id');
  if (error) throw new Error(error.message);

  if (!updatedRows || updatedRows.length === 0) {
    const { error: insErr } = await supabase.from('chat_members').upsert(
      {
        user_id: uid,
        chat_id: chatId,
        muted,
        unread_count: 0,
        joined_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,chat_id' }
    );
    if (insErr) throw new Error(insErr.message);
  }

  emitTableSync('chat_members', uid);
}

// ============================================================
// Messages, Storage Media & Length Enforcement (Issues #7 & #10)
// ============================================================

function buildReplyMeta(replyTo?: ReplyTarget | null): Partial<MessageMetaEnvelope> {
  if (!replyTo || !replyTo.messageId) return {};
  return {
    replyToMessageId: clampStr(replyTo.messageId, 64),
    replyToSenderName: clampStr(replyTo.senderName, 40) || 'Member',
    replyToSnippet: clampStr(replyTo.snippet, 80) || 'Message',
    replyToMessageType: replyTo.messageType && replyTo.messageType !== 'text'
      ? replyTo.messageType
      : undefined,
  };
}

function fitEnvelopeWithinLimit(envelope: MessageMetaEnvelope): string {
  const basePayload: Record<string, unknown> = { __gsu: 1, ...envelope };
  let encoded = encodeEnvelope(basePayload);
  if (encoded.length <= MAX_MESSAGE_CONTENT_LENGTH) {
    return encoded;
  }

  if (typeof envelope.replyToSnippet === 'string' && envelope.replyToSnippet.length > 16) {
    const trimmed = { ...basePayload, replyToSnippet: clampStr(envelope.replyToSnippet, 24) };
    encoded = encodeEnvelope(trimmed);
    if (encoded.length <= MAX_MESSAGE_CONTENT_LENGTH) return encoded;
  }

  if (typeof envelope.senderName === 'string' && envelope.senderName.length > 24) {
    const trimmed = {
      ...basePayload,
      replyToSnippet: envelope.replyToSnippet ? clampStr(envelope.replyToSnippet, 20) : undefined,
      senderName: clampStr(envelope.senderName, 24),
    };
    encoded = encodeEnvelope(trimmed);
    if (encoded.length <= MAX_MESSAGE_CONTENT_LENGTH) return encoded;
  }

  throw new Error(
    `Message exceeds the ${MAX_MESSAGE_CONTENT_LENGTH}-character limit. Please shorten your message or notes.`
  );
}

async function insertMessageAndUpdateChat(params: {
  id?: string;
  chatId: string;
  sender: AppUser;
  envelope: MessageMetaEnvelope;
  plainTextOnly?: boolean;
  mediaUrl?: string | null;
  fileName?: string | null;
  isViewOnce?: boolean;
  replyToId?: string | null;
}): Promise<void> {
  const msgId = params.id || crypto.randomUUID();
  const nowIso = new Date().toISOString();
  // A plain-text row cannot carry metadata, so anything that needs to survive
  // the round trip — a forward credit, a reply — must take the envelope form.
  const needsEnvelope =
    Boolean(params.envelope.isForwarded) || Boolean(params.envelope.forwardedFromName);
  const usePlain =
    params.plainTextOnly &&
    !params.replyToId &&
    !needsEnvelope &&
    (!params.envelope.messageType || params.envelope.messageType === 'text');

  const content = usePlain
    ? params.envelope.text
    : fitEnvelopeWithinLimit(params.envelope);

  if (content.length > MAX_MESSAGE_CONTENT_LENGTH) {
    throw new Error(
      `Message exceeds the ${MAX_MESSAGE_CONTENT_LENGTH}-character limit. Please shorten your text.`
    );
  }

  const { error } = await supabase.from('messages').insert({
    id: msgId,
    chat_id: params.chatId,
    sender_id: params.sender.uid,
    reply_to_id: params.replyToId || null,
    content,
    reactions: {},
    media_url: params.mediaUrl || null,
    file_name: params.fileName || null,
    is_view_once: Boolean(params.isViewOnce),
    is_edited: false,
    is_deleted: false,
    viewed_by: [],
    starred_by: [],
    created_at: nowIso,
  });
  if (error) {
    if (error.message.toLowerCase().includes('content') || error.code === '23514') {
      throw new Error(
        `Message exceeds the ${MAX_MESSAGE_CONTENT_LENGTH}-character database limit. Please shorten your text.`
      );
    }
    throw new Error(error.message);
  }

  emitTableSync('messages', params.chatId);
  emitTableSync('chats', params.chatId);
}

/**
 * Forward a message into another chat.
 *
 * WhatsApp and Telegram both keep the original author's credit on the bubble
 * rather than pretending it is yours, and neither lets a forward be edited.
 * The forwarding user is still the sender of record — only the credit travels.
 */
export async function forwardMessage(
  chatId: string,
  sender: AppUser,
  original: ChatMessage
): Promise<void> {
  const text = original.text.trim();
  if (!text) return;
  if (text.length > MAX_MESSAGE_CONTENT_LENGTH) {
    throw new Error(
      `Message is too long (${text.length}/${MAX_MESSAGE_CONTENT_LENGTH} characters).`
    );
  }

  await insertMessageAndUpdateChat({
    chatId,
    sender,
    plainTextOnly: true,
    envelope: {
      text,
      senderName: clampStr(sender.fullName, 50),
      senderRole: appRoleToDbRole(sender.dbRole || sender.role),
      messageType: 'text',
      isForwarded: true,
      forwardedFromName: clampStr(original.senderName, 40) || 'GSU Member',
    },
  });
}

export async function sendMessage(
  chatId: string,
  sender: AppUser,
  rawText: string,
  replyTo?: ReplyTarget | null
): Promise<void> {
  const trimmed = rawText.trim();
  if (!trimmed) return;
  if (trimmed.length > MAX_MESSAGE_CONTENT_LENGTH) {
    throw new Error(
      `Message is too long (${trimmed.length}/${MAX_MESSAGE_CONTENT_LENGTH} characters).`
    );
  }

  await insertMessageAndUpdateChat({
    chatId,
    sender,
    plainTextOnly: true,
    replyToId: replyTo?.messageId || null,
    envelope: {
      text: trimmed,
      senderName: clampStr(sender.fullName, 50),
      senderRole: appRoleToDbRole(sender.dbRole || sender.role),
      messageType: 'text',
      ...buildReplyMeta(replyTo),
    },
  });
}

export async function sendVoiceMessage(
  chatId: string,
  sender: AppUser,
  audioBlob: Blob,
  durationSec: number,
  replyTo?: ReplyTarget | null,
  isViewOnce: boolean = false
): Promise<void> {
  if (!chatId || !audioBlob || audioBlob.size < 1) return;
  if (audioBlob.size > MAX_VOICE_NOTE_BYTES) {
    throw new Error('Voice note exceeds the 5 MB limit. Please record a shorter clip.');
  }

  const ext = audioBlob.type.includes('mp4')
    ? 'm4a'
    : audioBlob.type.includes('ogg')
      ? 'ogg'
      : 'webm';
  const storagePath = `${chatId}/${crypto.randomUUID()}_voice.${ext}`;
  await uploadToStorageBucket(
    'chat-files',
    storagePath,
    audioBlob,
    audioBlob.type || 'audio/webm'
  );

  const safeDuration = Math.min(180, Math.max(1, Math.round(durationSec || 1)));
  const summaryText = isViewOnce
    ? 'View-once voice message'
    : `Voice note (${formatAudioDuration(safeDuration)})`;

  await insertMessageAndUpdateChat({
    chatId,
    sender,
    mediaUrl: storagePath,
    isViewOnce,
    replyToId: replyTo?.messageId || null,
    envelope: {
      text: summaryText,
      senderName: clampStr(sender.fullName, 50),
      senderRole: appRoleToDbRole(sender.dbRole || sender.role),
      messageType: 'voice',
      audioDurationSec: safeDuration,
      ...buildReplyMeta(replyTo),
    },
  });
}

export async function sendPollMessage(
  chatId: string,
  sender: AppUser,
  rawQuestion: string,
  rawOptions: string[],
  replyTo?: ReplyTarget | null
): Promise<void> {
  const pollQuestion = clampStr(rawQuestion, 160);
  const pollOptions = rawOptions
    .map((opt) => clampStr(opt, 80))
    .filter((opt) => opt.length > 0)
    .slice(0, 6);

  if (pollQuestion.length < 2) {
    throw new Error('Poll question must be at least 2 characters.');
  }
  if (pollOptions.length < 2) {
    throw new Error('Please provide at least 2 non-empty poll options.');
  }

  const summary = clampStr(`Poll: ${pollQuestion}`, 180);
  await insertMessageAndUpdateChat({
    chatId,
    sender,
    replyToId: replyTo?.messageId || null,
    envelope: {
      text: summary,
      senderName: clampStr(sender.fullName, 50),
      senderRole: appRoleToDbRole(sender.dbRole || sender.role),
      messageType: 'poll',
      pollQuestion,
      pollOptions,
      pollVotes: {},
      ...buildReplyMeta(replyTo),
    },
  });
}

export async function voteOnPoll(
  chatId: string,
  messageId: string,
  uid: string,
  optionIndex: number
): Promise<void> {
  if (!chatId || !messageId || !uid) return;
  if (!Number.isInteger(optionIndex) || optionIndex < 0) return;

  const { error } = await supabase.rpc('vote_on_poll', {
    p_message_id: messageId,
    p_option_index: optionIndex,
  });
  if (error) throw new Error(error.message);
  emitTableSync('messages', chatId);
}

export async function sendImageMessage(
  chatId: string,
  sender: AppUser,
  imageBlob: Blob | File,
  rawFileName: string,
  rawCaption: string = '',
  replyTo?: ReplyTarget | null,
  isViewOnce: boolean = false
): Promise<void> {
  if (!imageBlob || imageBlob.size < 1) {
    throw new Error('Selected image is empty.');
  }
  if (imageBlob.size > MAX_CHAT_IMAGE_BYTES) {
    throw new Error('Image exceeds the 5 MB limit. Please pick a smaller image.');
  }
  const fileName = clampStr(rawFileName, 160) || 'image.jpg';
  const safeName = sanitizeStorageFileName(fileName);
  const storagePath = `${chatId}/${crypto.randomUUID()}_${safeName}`;

  await uploadToStorageBucket(
    'chat-files',
    storagePath,
    imageBlob,
    imageBlob.type || 'image/jpeg'
  );

  const caption = isViewOnce ? '' : clampStr(rawCaption, 1400);
  const text = isViewOnce ? 'View-once photo' : caption || `Photo: ${fileName}`;

  await insertMessageAndUpdateChat({
    chatId,
    sender,
    mediaUrl: storagePath,
    fileName,
    isViewOnce,
    replyToId: replyTo?.messageId || null,
    envelope: {
      text,
      senderName: clampStr(sender.fullName, 50),
      senderRole: appRoleToDbRole(sender.dbRole || sender.role),
      messageType: 'image',
      fileSizeBytes: Math.round(imageBlob.size),
      ...buildReplyMeta(replyTo),
    },
  });
}

export async function sendDocumentMessage(
  chatId: string,
  sender: AppUser,
  file: File,
  rawCaption: string = '',
  replyTo?: ReplyTarget | null
): Promise<void> {
  if (!file || file.size < 1) {
    throw new Error('Selected document is empty.');
  }
  if (file.size > MAX_CHAT_DOCUMENT_BYTES) {
    throw new Error('Document exceeds the 5 MB limit for chat files.');
  }

  const fileName = clampStr(file.name, 160) || 'document';
  const safeName = sanitizeStorageFileName(fileName);
  const mimeType = clampStr(file.type || 'application/octet-stream', 100);
  const storagePath = `${chatId}/${crypto.randomUUID()}_${safeName}`;

  await uploadToStorageBucket('chat-files', storagePath, file, mimeType);

  const caption = clampStr(rawCaption, 1400);
  const text = caption || `Document: ${fileName}`;

  await insertMessageAndUpdateChat({
    chatId,
    sender,
    mediaUrl: storagePath,
    fileName,
    replyToId: replyTo?.messageId || null,
    envelope: {
      text,
      senderName: clampStr(sender.fullName, 50),
      senderRole: appRoleToDbRole(sender.dbRole || sender.role),
      messageType: 'document',
      mimeType,
      fileSizeBytes: Math.round(file.size),
      ...buildReplyMeta(replyTo),
    },
  });
}

export async function sendEventMessage(
  chatId: string,
  sender: AppUser,
  input: {
    title: string;
    date: string;
    time: string;
    venue: string;
    notes?: string;
  },
  replyTo?: ReplyTarget | null
): Promise<void> {
  const eventTitle = clampStr(input.title, 120);
  const eventDate = input.date.trim();
  const eventTime = clampStr(input.time, 30);
  const eventVenue = clampStr(input.venue, 90);
  const eventNotes = clampStr(input.notes || '', 180);

  if (eventTitle.length < 2) throw new Error('Event title must be at least 2 characters.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) throw new Error('Please choose a valid event date.');
  if (!eventTime) throw new Error('Please enter the event time.');
  if (!eventVenue) throw new Error('Please enter the event venue or hall.');

  const text = clampStr(`Event: ${eventTitle} · ${eventDate} at ${eventTime} (${eventVenue})`, 320);

  await insertMessageAndUpdateChat({
    chatId,
    sender,
    replyToId: replyTo?.messageId || null,
    envelope: {
      text,
      senderName: clampStr(sender.fullName, 50),
      senderRole: appRoleToDbRole(sender.dbRole || sender.role),
      messageType: 'event',
      eventTitle,
      eventDate,
      eventTime,
      eventVenue,
      eventNotes,
      ...buildReplyMeta(replyTo),
    },
  });
}

export async function sendContactMessage(
  chatId: string,
  sender: AppUser,
  contact: AppUser,
  replyTo?: ReplyTarget | null
): Promise<void> {
  if (contact.status !== 'approved') throw new Error('Only approved GSU contacts can be shared.');
  const contactName = clampStr(contact.fullName, 60);
  if (contactName.length < 2) throw new Error('Selected contact is invalid.');

  const contactDepartment = clampStr(contact.department, 60) || 'General';
  const contactLevel = contact.is_alumni ? 'Alumni' : clampStr(contact.level, 20) || '100';
  // A sender's ability to view an ID does not authorize redistributing it to
  // every recipient (including future members) of this conversation.

  const text = clampStr(`Contact: ${contactName} (${contactDepartment})`, 180);

  await insertMessageAndUpdateChat({
    chatId,
    sender,
    replyToId: replyTo?.messageId || null,
    envelope: {
      text,
      senderName: clampStr(sender.fullName, 50),
      senderRole: appRoleToDbRole(sender.dbRole || sender.role),
      messageType: 'contact',
      contactUid: contact.uid,
      contactName,
      contactDepartment,
      contactLevel,
      contactRole: appRoleToDbRole(contact.dbRole || contact.role),
      ...buildReplyMeta(replyTo),
    },
  });
}

export async function toggleMessageReaction(
  chatId: string,
  messageId: string,
  uid: string,
  emoji: string
): Promise<void> {
  if (!chatId || !messageId || !uid || !emoji) return;
  const { error } = await supabase.rpc('toggle_message_reaction', {
    p_message_id: messageId,
    p_emoji: emoji,
  });
  if (error) throw new Error(error.message);
  emitTableSync('messages', chatId);
}

export async function editTextMessage(
  chatId: string,
  messageId: string,
  rawText: string
): Promise<void> {
  const text = rawText.trim();
  if (!chatId || !messageId || !text) {
    throw new Error('Message cannot be empty.');
  }
  if (text.length > MAX_MESSAGE_CONTENT_LENGTH) {
    throw new Error(
      `Edited message exceeds the ${MAX_MESSAGE_CONTENT_LENGTH}-character limit.`
    );
  }

  const { data: row } = await supabase
    .from('messages')
    .select('content')
    .eq('id', messageId)
    .maybeSingle();
  const { meta } = decodeEnvelope<MessageMetaEnvelope>((row as MessageRow | null)?.content);
  const nextEnvelope: MessageMetaEnvelope = {
    ...(meta || {}),
    __gsu: 1,
    text,
    messageType: meta?.messageType || 'text',
    editedAt: new Date().toISOString(),
  };

  const encoded = fitEnvelopeWithinLimit(nextEnvelope);
  const { error } = await supabase
    .from('messages')
    .update({
      content: encoded,
      is_edited: true,
    })
    .eq('id', messageId);
  if (error) throw new Error(error.message);
  emitTableSync('messages', chatId);
}

export async function deleteMessageForEveryone(
  chatId: string,
  messageId: string,
  actor: AppUser
): Promise<void> {
  if (!chatId || !messageId || !actor.uid) return;
  const { error } = await supabase.rpc('delete_message_for_everyone', {
    p_message_id: messageId,
  });
  if (error) throw new Error(error.message);
  emitTableSync('messages', chatId);
  emitTableSync('starred', actor.uid);
}

export async function openViewOnceMessage(
  chatId: string,
  messageId: string,
  readerUid: string
): Promise<void> {
  if (!chatId || !messageId || !readerUid) return;
  const { error } = await supabase.rpc('open_view_once_message', {
    p_message_id: messageId,
  });
  if (error) throw new Error(error.message);
  emitTableSync('messages', chatId);
}

export async function pinMessageInGroup(
  chatId: string,
  message: ChatMessage,
  actor: AppUser
): Promise<void> {
  if (!chatId || !message.id || message.deletedAt) return;
  const snippet = clampStr(getMessageSnippet(message), 160) || 'Pinned message';

  await updateChatMetadata(
    chatId,
    () => ({
      pinnedMessageText: snippet,
      pinnedMessageSender: clampStr(message.senderName, 50) || 'GSU Member',
      pinnedBy: actor.uid,
      pinnedByName: clampStr(actor.fullName, 50) || 'Moderator',
      pinnedAt: new Date().toISOString(),
    }),
    { pinned_message_id: message.id }
  );
}

export async function unpinMessageInGroup(chatId: string): Promise<void> {
  if (!chatId) return;
  await updateChatMetadata(
    chatId,
    () => ({
      pinnedMessageText: undefined,
      pinnedMessageSender: undefined,
      pinnedBy: undefined,
      pinnedByName: undefined,
      pinnedAt: undefined,
    }),
    { pinned_message_id: null }
  );
}

// Star toggle via security-definer RPC. Both star and unstar funnel here;
// the RPC flips the caller's entry in starred_by (the UI branches on the
// known star state, so the toggle direction is always the intended one).
async function toggleStar(chatId: string, messageId: string, uid: string): Promise<void> {
  const { error } = await supabase.rpc('toggle_message_star', {
    p_message_id: messageId,
  });
  if (error) throw new Error(error.message);
  emitTableSync('starred', uid);
  if (chatId) emitTableSync('messages', chatId);
}

export async function starMessageForUser(
  uid: string,
  chat: ChatThread,
  message: ChatMessage
): Promise<void> {
  if (!uid || !chat.id || !message.id || message.deletedAt) return;
  await toggleStar(chat.id, message.id, uid);
}

export async function unstarMessageForUser(uid: string, messageId: string): Promise<void> {
  if (!uid || !messageId) return;
  // The chat id is unknown here; emit the starred sync so lists refresh.
  await toggleStar('', messageId, uid);
}

// ============================================================
// Read Receipts & Realtime Typing Broadcast
// ============================================================

// Read receipts and typing state live on the caller's own chat_members row.
// The update policy pins user_id = auth.uid(), so the actor comes from the
// session and no client can publish a name for someone else.
const typingWriteAt = new Map<string, number>();

export async function markChatAsRead(
  uid: string,
  chatId: string,
  fullName?: string
): Promise<void> {
  if (!uid || !chatId) return;
  const nowMs = Date.now();
  const isChatThread = chatId !== ANNOUNCEMENTS_READ_KEY;

  if (isChatThread) {
    const { data, error } = await supabase
      .from('chat_members')
      .update({ unread_count: 0, last_read_at: new Date(nowMs).toISOString() })
      .eq('user_id', uid)
      .eq('chat_id', chatId)
      .select('chat_id');
    if (error) throw error;
    if (!data?.length) throw new Error('Could not mark this chat as read. Refresh your chats and try again.');
  }

  const userReads = readLocalStorage<Record<string, number>>(`gsu_chat_reads_${uid}`, {});
  userReads[chatId] = Math.max(userReads[chatId] ?? 0, nowMs);
  writeLocalStorage(`gsu_chat_reads_${uid}`, userReads);
  emitTableSync('chat_reads', uid);
}

export async function setTypingStatus(chatId: string, user: AppUser): Promise<void> {
  if (!chatId || !user.uid) return;
  // One write every two seconds is enough for a typing hint.
  const last = typingWriteAt.get(chatId) ?? 0;
  const nowMs = Date.now();
  if (nowMs - last < 2000) return;
  typingWriteAt.set(chatId, nowMs);
  try {
    await supabase
      .from('chat_members')
      .update({ typing_at: new Date(nowMs).toISOString() })
      .eq('user_id', user.uid)
      .eq('chat_id', chatId);
  } catch {
    // A typing hint must never break sending.
  }
}

export async function clearTypingStatus(chatId: string, uid: string): Promise<void> {
  if (!chatId || !uid) return;
  typingWriteAt.delete(chatId);
  try {
    await supabase
      .from('chat_members')
      .update({ typing_at: null })
      .eq('user_id', uid)
      .eq('chat_id', chatId);
  } catch {
    // Ignore typing clear failure
  }
}

// ============================================================
// Announcements, Message Reports, Admin & Departments (Issues #1, #2, #4, #6, #9)
// ============================================================

export async function createAnnouncement(
  author: AppUser,
  rawTitle: string,
  rawBody: string,
  audienceKind: AnnouncementAudience,
  audienceValue: string,
  durationDays: 14 | 30 | 60 = 14,
  attachment?: { url: string; type: 'image' | 'pdf' } | null,
  scopeInput?: {
    tier: ScopeTier;
    faculty?: string | null;
    department?: string | null;
    level?: string | null;
  }
): Promise<'approved' | 'pending'> {
  const title = clampStr(rawTitle, 140);
  const body = clampStr(rawBody, 3000);
  const tier: ScopeTier = scopeInput?.tier ||
    (audienceKind === 'school'
      ? 'global'
      : audienceKind === 'faculty'
        ? 'faculty'
        : audienceKind === 'level'
          ? 'level'
          : 'department');
  const value = tier === 'global' ? '' : clampStr(audienceValue, 80);
  if (tier !== 'global' && !value && !scopeInput?.faculty && !scopeInput?.department && !scopeInput?.level) {
    throw new Error('Choose who this notice is for.');
  }
  const scope =
    tier === 'global'
      ? 'All GSU'
      : tier === 'level'
        ? `${scopeInput?.level || value} Level`
        : scopeInput?.department || scopeInput?.faculty || value;

  if (title.length < 2 || body.length < 2) {
    throw new Error('Please enter both a title and message.');
  }

  const { data, error } = await supabase.from('announcements').insert({
    id: crypto.randomUUID(),
    title,
    body,
    scope,
    audience_kind: audienceKind,
    audience_value: tier === 'global' ? null : value || null,
    scope_tier: tier,
    target_faculty: scopeInput?.faculty ?? (tier === 'faculty' ? value || null : null),
    target_department:
      scopeInput?.department ?? (tier === 'department' || tier === 'level' ? value || null : null),
    target_level: scopeInput?.level ?? (tier === 'level' ? value || null : null),
    author_id: author.uid,
    author_name: clampStr(author.fullName, 100),
    author_role: appRoleToDbRole(author.dbRole || author.role),
    created_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + durationDays * 86400000).toISOString(),
    media_url: attachment?.url ?? null,
    media_type: attachment?.type ?? null,
  }
  ).select('approval_status,status').single();

  if (error) throw new Error(error.message);
  emitTableSync('announcements');
  const inserted = data as { approval_status?: string; status?: string } | null;
  return inserted?.approval_status === 'pending' || inserted?.status === 'pending'
    ? 'pending'
    : 'approved';
}

/** One review path for notices and materials, backed by public.review_scoped_item. */
export async function reviewScopedItem(
  kind: 'announcement' | 'resource',
  itemId: string,
  decision: 'approve' | 'reject',
  note?: string | null
): Promise<void> {
  const { error } = await supabase.rpc('review_scoped_item', {
    p_kind: kind,
    p_id: itemId,
    p_decision: decision,
    p_note: note?.trim() || null,
  });
  if (error) throw new Error(error.message);
  emitTableSync(kind === 'announcement' ? 'announcements' : 'resources');
}

/** Reviewers approve or reject a notice that is waiting in their scope. */
export async function reviewAnnouncement(
  announcementId: string,
  decision: 'approve' | 'decline',
  note?: string | null
): Promise<void> {
  await reviewScopedItem(
    'announcement',
    announcementId,
    decision === 'approve' ? 'approve' : 'reject',
    note
  );
}

/**
 * One photo or PDF per notice. This uses the dedicated Supabase bucket instead
 * of the browser-to-B2 PUT path: the same native-safe Storage transport used by
 * chat uploads works from both the Android WebView and the website.
 */
export async function uploadNoticeAttachment(
  file: File,
  authorId: string
): Promise<{ url: string; type: 'image' | 'pdf' }> {
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  const isAllowedImage = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
  if (!isPdf && !isAllowedImage) {
    throw new Error('Choose a JPEG, PNG or WebP photo, or a PDF.');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('Keep the attachment under 8 MB.');
  }
  const rawExt = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const ext = isPdf ? 'pdf' : rawExt || 'jpg';
  const path = `${authorId}/${crypto.randomUUID()}.${ext}`;
  await uploadToStorageBucket('notice-attachments', path, file, file.type || undefined);
  // The bucket is private, so the row stores the object path. Readers get a
  // short-lived signed link from noticeAttachmentUrlForDisplay().
  return {
    url: path,
    type: isPdf ? 'pdf' : 'image',
  };
}

export interface NoticeAckState {
  count: number;
  mine: boolean;
}

/** Who has acknowledged each notice, and whether the caller has. */
export async function fetchNoticeAckState(
  noticeIds: string[]
): Promise<Record<string, NoticeAckState>> {
  if (noticeIds.length === 0) return {};
  const { data, error } = await supabase.rpc('notice_ack_state', { p_notices: noticeIds });
  if (error) throw new Error(error.message);
  const state: Record<string, NoticeAckState> = {};
  for (const row of (Array.isArray(data) ? data : []) as Array<Record<string, unknown>>) {
    state[String(row.notice_id)] = {
      count: Number(row.acknowledged_count || 0),
      mine: Boolean(row.acknowledged_by_me),
    };
  }
  return state;
}

export interface NoticeAcknowledger {
  userId: string;
  fullName: string;
  role: string;
  department: string;
  acknowledgedAt: string;
}

/** Who has acknowledged a notice. Reviewers of that notice only. */
export async function fetchNoticeAcknowledgers(
  noticeId: string
): Promise<NoticeAcknowledger[]> {
  const { data, error } = await supabase.rpc('notice_acknowledgers', { p_notice: noticeId });
  if (error) throw new Error(error.message);
  return ((Array.isArray(data) ? data : []) as Array<Record<string, unknown>>).map((row) => ({
    userId: String(row.user_id || ''),
    fullName: String(row.full_name || ''),
    role: String(row.role || ''),
    department: String(row.department || ''),
    acknowledgedAt: String(row.acknowledged_at || ''),
  }));
}

/** Records "I have read this" and returns the new total. */
export async function acknowledgeNotice(noticeId: string): Promise<number> {
  const { data, error } = await supabase.rpc('acknowledge_notice', { p_notice: noticeId });
  if (error) throw new Error(error.message);
  return Number(data || 0);
}

export async function deleteAnnouncement(announcementId: string): Promise<void> {
  if (!announcementId) throw new Error('Entry not found.');
  const { data, error } = await supabase.from('announcements').delete().eq('id', announcementId).select('id');
  if (error) throw new Error(error.message);
  if (!Array.isArray(data) || data.length !== 1) {
    throw new Error('Nothing was deleted. This entry may be gone or you may not have permission.');
  }
  emitTableSync('announcements');
}

export async function submitMessageReport(
  chat: ChatThread,
  message: ChatMessage,
  reporter: AppUser,
  reason: ReportReason,
  rawDetails: string
): Promise<void> {
  const nowIso = new Date().toISOString();
  const { error } = await supabase.from('message_reports').insert({
    id: crypto.randomUUID(),
    chat_id: chat.id,
    message_id: message.id,
    message_text: clampStr(message.text, 2000),
    reported_user_id: message.senderId,
    reporter_id: reporter.uid,
    reason,
    details: clampStr(rawDetails, 500),
    status: 'open',
    resolution_action: '',
    created_at: nowIso,
    updated_at: nowIso,
  });
  if (error) throw new Error(error.message);
  emitTableSync('reports');
}

export const CHAT_SAFETY_REASONS = ['Spam or scam', 'Harassment or bullying', 'Misinformation', 'Inappropriate content', 'Something else'] as const;
export type ChatSafetyReason = typeof CHAT_SAFETY_REASONS[number];

function chatSafetyError(error: { message: string; code?: string }): Error {
  if (error.code === 'PGRST202' || error.code === '42883') {
    return new Error('This action is not available on this server yet. Nothing was changed.');
  }
  return new Error(error.message);
}

export async function submitChatSafetyReport(chatId: string, reason: ChatSafetyReason): Promise<void> {
  const { data, error } = await supabase.rpc('submit_chat_safety_report', { p_chat: chatId, p_reason: reason });
  if (error) throw chatSafetyError(error);
  if (typeof data !== 'string' || !data) throw new Error('The report was not confirmed. Please try again.');
  emitTableSync('reports');
}

export async function leaveCustomChat(chatId: string): Promise<void> {
  const { data, error } = await supabase.rpc('leave_custom_chat', { p_chat: chatId });
  if (error) throw chatSafetyError(error);
  if (data !== true) throw new Error('Leaving the group was not confirmed. Please try again.');
  refreshChatsNow();
}

export async function resolveReportDeleteMessage(report: ModerationReport): Promise<void> {
  if (!report.messageId || (report.targetKind && report.targetKind !== 'message')) throw new Error('This report does not target a message.');
  const { error: msgErr } = await supabase
    .from('messages')
    .delete()
    .eq('id', report.messageId);
  if (msgErr) throw new Error(msgErr.message);

  const { error: repErr } = await supabase
    .from('message_reports')
    .update({
      status: 'resolved',
      resolution_action: 'message_deleted',
      updated_at: new Date().toISOString(),
    })
    .eq('id', report.id);
  if (repErr) throw new Error(repErr.message);

  emitTableSync('messages', report.chatId);
  emitTableSync('reports');
}

export async function resolveReportSuspendUser(report: ModerationReport): Promise<void> {
  if (!report.reportedUserId || report.targetKind === 'conversation') throw new Error('This report does not target a person.');
  const { error: rpcErr } = await supabase.rpc('review_signup', {
    target: report.reportedUserId,
    new_status: 'suspended',
    reason: clampStr(report.reason || 'Suspended via moderation review', 300),
  });
  if (rpcErr) throw new Error(rpcErr.message);

  const { error: repErr } = await supabase
    .from('message_reports')
    .update({
      status: 'resolved',
      resolution_action: 'user_suspended',
      updated_at: new Date().toISOString(),
    })
    .eq('id', report.id);
  if (repErr) throw new Error(repErr.message);

  emitTableSync('profiles', report.reportedUserId);
  emitTableSync('reports');
}

export async function dismissReport(reportId: string): Promise<void> {
  const { error } = await supabase
    .from('message_reports')
    .update({
      status: 'dismissed',
      resolution_action: 'dismissed',
      updated_at: new Date().toISOString(),
    })
    .eq('id', reportId);
  if (error) throw new Error(error.message);
  emitTableSync('reports');
}

export async function approveOrRejectUser(
  targetUser: AppUser,
  decision: 'approved' | 'rejected',
  assignedRole?: UserRole,
  rejectionReason?: string
): Promise<void> {
  const cleanReason =
    decision === 'rejected' && rejectionReason
      ? clampStr(rejectionReason, 300)
      : null;

  const { error: reviewErr } = await supabase.rpc('review_signup', {
    target: targetUser.uid,
    new_status: decision,
    reason: cleanReason,
  });
  if (reviewErr) throw new Error(reviewErr.message);

  if (decision === 'approved' && assignedRole && assignedRole !== targetUser.role) {
    const { error: roleErr } = await supabase.rpc('set_role', {
      target: targetUser.uid,
      new_role: appRoleToDbRole(assignedRole),
    });
    if (roleErr) throw new Error(roleErr.message);
  }

  emitTableSync('profiles', targetUser.uid);
  emitTableSync('chats');
  emitTableSync('chat_members');
}

export async function countActiveAdmins(): Promise<number> {
  const { count, error } = await supabase
    .from('public_profiles')
    .select('id', { count: 'exact', head: true })
    .in('role', ['founder', 'faculty_admin', 'admin'])
    .eq('status', 'approved');
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function updateUserRoleAndStatus(
  targetUid: string,
  updates: {
    role?: UserRole;
    status?: UserStatus;
    department?: string;
    reason?: string;
  }
): Promise<void> {
  if (updates.role) {
    const { error } = await supabase.rpc('set_role', {
      target: targetUid,
      new_role: appRoleToDbRole(updates.role),
    });
    if (error) throw new Error(error.message);
  }

  if (updates.status && updates.status !== 'pending') {
    const { error } = await supabase.rpc('review_signup', {
      target: targetUid,
      new_status: updates.status,
      reason: updates.reason ? clampStr(updates.reason, 300) : null,
    });
    if (error) throw new Error(error.message);
  }

  if (updates.department !== undefined) {
    const dept = clampStr(updates.department, 80);
    if (dept.length < 2) {
      throw new Error('Department name must be at least 2 characters.');
    }
    const { error } = await supabase.rpc('admin_set_department', {
      target: targetUid,
      new_department: dept,
    });
    if (error) throw new Error(error.message);
  }

  emitTableSync('profiles', targetUid);
  emitTableSync('chats');
}

function isMissingTableError(error?: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = (error.code || '').toUpperCase();
  const msg = (error.message || '').toLowerCase();
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    msg.includes('schema cache') ||
    msg.includes('does not exist')
  );
}

export async function seedDefaultAuthConfigIfMissing(): Promise<void> {
  const { data, error: fetchErr } = await supabase
    .from('app_settings')
    .select('key')
    .eq('key', 'allowed_email_domain')
    .maybeSingle();
  if (isMissingTableError(fetchErr)) return;
  if (data) return;

  const { error: upsertErr } = await supabase.from('app_settings').upsert(
    {
      key: 'allowed_email_domain',
      value: DEFAULT_ALLOWED_EMAIL_DOMAIN,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' }
  );
  if (isMissingTableError(upsertErr)) return;
  if (upsertErr) throw new Error(upsertErr.message);
  emitTableSync('config');
}

export async function updateAllowedEmailDomain(rawDomain: string): Promise<string> {
  const clean = normalizeEmailDomain(rawDomain);
  if (!isValidEmailDomain(clean)) {
    throw new Error('Please enter a valid email domain (e.g. gsu.edu.ng).');
  }
  const { error } = await supabase.from('app_settings').upsert(
    {
      key: 'allowed_email_domain',
      value: clean,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' }
  );
  if (error) {
    if (isMissingTableError(error)) {
      throw new Error('The app_settings table is not in Supabase yet. Run the SQL migration first.');
    }
    throw new Error(error.message);
  }
  emitTableSync('config');
  return clean;
}

export async function seedDefaultDepartmentsIfEmpty(): Promise<number> {
  const { count, error: countErr } = await supabase
    .from('departments')
    .select('id', { count: 'exact', head: true });
  if (isMissingTableError(countErr)) return 0;
  if (countErr) throw new Error(countErr.message);
  if ((count || 0) > 0) return 0;

  const nowIso = new Date().toISOString();
  const rows = DEFAULT_GSU_DEPARTMENTS.map((d) => ({
    id: crypto.randomUUID(),
    name: clampStr(d.name, 80),
    faculty: clampStr(d.faculty, 80),
    created_at: nowIso,
    updated_at: nowIso,
  }));

  const { error } = await supabase
    .from('departments')
    .upsert(rows, { onConflict: 'name', ignoreDuplicates: true });
  if (isMissingTableError(error)) return 0;
  if (error) throw new Error(error.message);

  emitTableSync('departments');
  return rows.length;
}

export async function saveDepartment(input: {
  id?: string;
  name: string;
  faculty: string;
}): Promise<void> {
  const name = clampStr(input.name, 80);
  const faculty = clampStr(input.faculty, 80);
  if (name.length < 2 || faculty.length < 2) {
    throw new Error('Department name and faculty must each be at least 2 characters.');
  }

  const nowIso = new Date().toISOString();
  if (input.id) {
    const { error } = await supabase
      .from('departments')
      .update({ name, faculty, updated_at: nowIso })
      .eq('id', input.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from('departments').insert({
      id: crypto.randomUUID(),
      name,
      faculty,
      created_at: nowIso,
      updated_at: nowIso,
    });
    if (error) throw new Error(error.message);
  }

  emitTableSync('departments');
}

export async function countUsersInDepartment(departmentName: string): Promise<number> {
  const clean = clampStr(departmentName, 80);
  if (!clean) return 0;
  const { count, error } = await supabase
    .from('public_profiles')
    .select('id', { count: 'exact', head: true })
    .eq('department', clean);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function deleteDepartment(departmentId: string): Promise<void> {
  const { error } = await supabase.from('departments').delete().eq('id', departmentId);
  if (error) throw new Error(error.message);
  emitTableSync('departments');
}

// ============================================================
// Academic Resource Repository (Issue #7: `resources` bucket + RPC)
// ============================================================

export interface CreateResourceInput {
  title: string;
  description: string;
  category: ResourceCategory;
  faculty: string;
  department: string;
  level: ResourceLevel;
  courseCode: string;
  file: File;
  /** Defaults to department; the trigger decides instant vs queued. */
  scopeTier?: ScopeTier;
}

export async function createAcademicResource(
  author: AppUser,
  input: CreateResourceInput
): Promise<'approved' | 'pending'> {
  const title = clampStr(input.title, 140);
  const description = clampStr(input.description, 400);
  const faculty = clampStr(input.faculty, 80);
  const department = clampStr(input.department, 80);
  const courseCode = clampStr(input.courseCode.toUpperCase(), 20);
  const file = input.file;

  if (title.length < 2) throw new Error('Resource title must be at least 2 characters.');
  if (faculty.length < 2 || department.length < 2) {
    throw new Error('Please choose a faculty and department.');
  }
  if (courseCode.length < 2) {
    throw new Error('Please enter a valid course code (e.g., PHYS 401).');
  }
  if (!file || file.size < 1) {
    throw new Error('Please attach a valid file.');
  }
  if (file.size > MAX_RESOURCE_FILE_BYTES) {
    throw new Error('File exceeds the 10 MB limit for repository materials.');
  }

  const fileName = clampStr(file.name, 160) || 'resource';
  const mimeType = clampStr(file.type || 'application/octet-stream', 120);
  const safeName = sanitizeStorageFileName(fileName);
  const path = `${author.uid}/${crypto.randomUUID()}_${safeName}`;

  const publicUrl = await uploadToStorageBucket('resources', path, file, mimeType);

  const encodedTitle = encodeEnvelope({
    __gsu: 1,
    title,
    description,
    category: input.category,
    faculty,
    fileName,
    mimeType,
    fileSizeBytes: Math.round(file.size),
    authorId: author.uid,
    authorName: clampStr(author.fullName, 100),
    authorRole: appRoleToDbRole(author.dbRole || author.role),
  });

  const { data, error } = await supabase.from('resources').insert({
    title: encodedTitle,
    department,
    level: input.level,
    course_code: courseCode,
    file_url: publicUrl,
    file_type: mimeType,
    uploaded_by: author.uid,
  }).select('approval_status').single();
  if (error) throw new Error(error.message);
  emitTableSync('resources');
  const inserted = data as { approval_status?: string } | null;
  return inserted?.approval_status === 'pending' ? 'pending' : 'approved';
}

export async function incrementResourceDownload(resourceId: string): Promise<void> {
  if (!resourceId) return;
  const { error } = await supabase.rpc('increment_downloads', { rid: resourceId });
  if (error) throw new Error(error.message);
  emitTableSync('resources');
}

export async function deleteAcademicResource(resourceId: string): Promise<void> {
  if (!resourceId) return;
  const { error } = await supabase.from('resources').delete().eq('id', resourceId);
  if (error) throw new Error(error.message);
  emitTableSync('resources');
}

// ============================================================
// Campus Marketplace & Noticeboard (Issue #7: `chat-media` bucket)
// ============================================================

export interface CreateMarketplaceListingInput {
  title: string;
  description: string;
  category: MarketplaceCategory;
  listingType: MarketplaceListingType;
  priceNaira: number;
  condition: MarketplaceCondition;
  location: string;
  imageFile?: Blob | File | null;
}

export async function createMarketplaceListing(
  seller: AppUser,
  input: CreateMarketplaceListingInput
): Promise<void> {
  const title = clampStr(input.title, 120);
  const description = clampStr(input.description, 1000);
  const location = clampStr(input.location, 100);
  const priceNaira = Math.max(0, Math.min(100_000_000, Math.round(input.priceNaira || 0)));

  if (title.length < 2) throw new Error('Listing title must be at least 2 characters.');
  if (description.length < 2) {
    throw new Error('Please provide a short description for your listing.');
  }

  let imageUrl: string | null = null;
  if (input.imageFile) {
    if (input.imageFile.size > MAX_MARKETPLACE_IMAGE_BYTES) {
      throw new Error('Listing photo exceeds the 10 MB limit.');
    }
    const ext = input.imageFile.type === 'image/png' ? 'png' : 'jpg';
    const path = `${seller.uid}/${crypto.randomUUID()}_listing.${ext}`;
    imageUrl = await uploadToStorageBucket(
      'chat-media',
      path,
      input.imageFile,
      input.imageFile.type || 'image/jpeg'
    );
  }

  const { error } = await supabase.from('marketplace_listings').insert({
    id: crypto.randomUUID(),
    seller_id: seller.uid,
    title,
    description,
    category: input.category,
    listing_type: input.listingType,
    condition: input.condition,
    location,
    price: priceNaira,
    images: imageUrl ? [imageUrl] : [],
    is_sold: false,
    created_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
  emitTableSync('marketplace_listings');
}

export async function updateMarketplaceListing(
  listingId: string,
  updates: {
    status?: MarketplaceStatus;
    priceNaira?: number;
    title?: string;
    description?: string;
    condition?: MarketplaceCondition;
    location?: string;
  }
): Promise<void> {
  if (!listingId) return;
  const payload: Record<string, unknown> = {};
  if (updates.status !== undefined) payload.is_sold = updates.status === 'sold';
  if (updates.priceNaira !== undefined) {
    payload.price = Math.max(0, Math.min(100_000_000, Math.round(updates.priceNaira)));
  }
  if (updates.title !== undefined) {
    const clean = clampStr(updates.title, 120);
    if (clean.length < 2) throw new Error('Title must be at least 2 characters.');
    payload.title = clean;
  }
  if (updates.description !== undefined) {
    const clean = clampStr(updates.description, 1000);
    if (clean.length < 2) throw new Error('Description must be at least 2 characters.');
    payload.description = clean;
  }
  if (updates.condition !== undefined) payload.condition = updates.condition;
  if (updates.location !== undefined) payload.location = clampStr(updates.location, 100);

  const { error } = await supabase
    .from('marketplace_listings')
    .update(payload)
    .eq('id', listingId);
  if (error) throw new Error(error.message);
  emitTableSync('marketplace_listings');
}

export async function deleteMarketplaceListing(listingId: string): Promise<void> {
  if (!listingId) return;
  const { error } = await supabase.from('marketplace_listings').delete().eq('id', listingId);
  if (error) throw new Error(error.message);
  emitTableSync('marketplace_listings');
}

// ============================================================
// Campus Event Calendar & Exam Timetable
// ============================================================

export interface SaveCalendarEventInput {
  title: string;
  description: string;
  eventType: CalendarEventType;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  courseCode: string;
  department: string;
  level: CalendarLevel;
}

function buildIsoTimestampForDateAndTime(date: string, time: string): string {
  const safeTime = /^\d{2}:\d{2}/.test(time) ? time.slice(0, 5) : '09:00';
  const candidate = new Date(`${date}T${safeTime}:00`);
  if (Number.isFinite(candidate.getTime())) return candidate.toISOString();
  return new Date(`${date}T09:00:00Z`).toISOString();
}

export async function createCalendarEvent(
  author: AppUser,
  input: SaveCalendarEventInput
): Promise<void> {
  if (!isContentModeratorRole(author.dbRole || author.role)) {
    throw new Error('Only authorised staff and student representatives can post timetable entries.');
  }
  const title = clampStr(input.title, 140);
  const description = clampStr(input.description, 1000);
  const date = input.date.trim();
  const startTime = clampStr(input.startTime, 20);
  const endTime = clampStr(input.endTime, 20);
  const venue = clampStr(input.venue, 100);
  const courseCode = clampStr(input.courseCode.toUpperCase(), 20);
  const requestedDept = clampStr(input.department || '', 80);
  const department =
    isAdminRole(author.dbRole || author.role)
      ? requestedDept || 'All GSU'
      : requestedDept.toLowerCase() === 'all gsu'
        ? 'All GSU'
        : clampStr(author.department, 80);

  if (title.length < 2) throw new Error('Title must be at least 2 characters.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Please choose a valid date.');
  if (startTime.length < 1) throw new Error('Please provide a start time.');
  if (venue.length < 1) throw new Error('Please provide a venue or hall.');
  if (department.length < 2) throw new Error('Please choose a department.');

  const startIso = buildIsoTimestampForDateAndTime(date, startTime);
  const endIso = endTime ? buildIsoTimestampForDateAndTime(date, endTime) : startIso;
  const encodedDesc = encodeEnvelope({
    __gsu: 1,
    kind: 'calendar',
    description,
    eventType: input.eventType,
    date,
    startTime,
    endTime,
    courseCode,
    level: input.level,
    authorId: author.uid,
    authorName: clampStr(author.fullName, 100),
    authorRole: appRoleToDbRole(author.dbRole || author.role),
  });

  const { error } = await supabase.from('events').insert({
    title,
    description: encodedDesc,
    department,
    venue,
    start_time: startIso,
    end_time: endIso,
  });
  if (error) throw new Error(error.message);
  emitTableSync('events');
}

export async function updateCalendarEvent(
  author: AppUser,
  eventId: string,
  input: SaveCalendarEventInput
): Promise<void> {
  if (!isContentModeratorRole(author.dbRole || author.role)) {
    throw new Error('Only authorised staff and student representatives can update timetable entries.');
  }
  const title = clampStr(input.title, 140);
  const description = clampStr(input.description, 1000);
  const date = input.date.trim();
  const startTime = clampStr(input.startTime, 20);
  const endTime = clampStr(input.endTime, 20);
  const venue = clampStr(input.venue, 100);
  const courseCode = clampStr(input.courseCode.toUpperCase(), 20);
  const requestedDept = clampStr(input.department || '', 80);
  const department =
    isAdminRole(author.dbRole || author.role)
      ? requestedDept || 'All GSU'
      : requestedDept.toLowerCase() === 'all gsu'
        ? 'All GSU'
        : clampStr(author.department, 80);

  if (title.length < 2) throw new Error('Title must be at least 2 characters.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Please choose a valid date.');
  if (startTime.length < 1) throw new Error('Please provide a start time.');
  if (venue.length < 1) throw new Error('Please provide a venue or hall.');
  if (department.length < 2) throw new Error('Please choose a department.');

  const startIso = buildIsoTimestampForDateAndTime(date, startTime);
  const endIso = endTime ? buildIsoTimestampForDateAndTime(date, endTime) : startIso;
  const encodedDesc = encodeEnvelope({
    __gsu: 1,
    kind: 'calendar',
    description,
    eventType: input.eventType,
    date,
    startTime,
    endTime,
    courseCode,
    level: input.level,
    authorId: author.uid,
    authorName: clampStr(author.fullName, 100),
    authorRole: appRoleToDbRole(author.dbRole || author.role),
  });

  const { error } = await supabase
    .from('events')
    .update({
      title,
      description: encodedDesc,
      department,
      venue,
      start_time: startIso,
      end_time: endIso,
    })
    .eq('id', eventId);
  if (error) throw new Error(error.message);
  emitTableSync('events');
}

export async function deleteCalendarEvent(eventId: string): Promise<void> {
  if (!eventId) throw new Error('Entry not found.');
  const { data, error } = await supabase.from('events').delete().eq('id', eventId).select('id');
  if (error) throw new Error(error.message);
  if (!Array.isArray(data) || data.length !== 1) {
    throw new Error('Nothing was deleted. This entry may be gone or you may not have permission.');
  }
  emitTableSync('events');
}

// ============================================================
// Campus Status / 24-Hour Updates (Issue #7: `chat-media` bucket)
// ============================================================

export interface CreateCampusStatusInput {
  type: StatusType;
  text: string;
  bgColor?: string;
  imageFile?: Blob | File | null;
}

export async function createCampusStatus(
  author: AppUser,
  input: CreateCampusStatusInput
): Promise<void> {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const expiresIso = new Date(now + STATUS_TTL_MS).toISOString();

  let content = '';
  let bgColor: string | null = null;
  let mediaUrl: string | null = null;

  if (input.type === 'text') {
    const cleanText = clampStr(input.text, 400);
    if (!cleanText) throw new Error('Status message cannot be empty.');
    content = cleanText;
    bgColor =
      input.bgColor && /^#[0-9a-fA-F]{6}$/.test(input.bgColor)
        ? input.bgColor
        : STATUS_BG_COLORS[0].hex;
  } else {
    if (!input.imageFile || input.imageFile.size < 1) {
      throw new Error('Please choose a status photo to upload.');
    }
    if (input.imageFile.size > MAX_STATUS_IMAGE_BYTES) {
      throw new Error('Status photo exceeds the 10 MB limit.');
    }
    const ext = input.imageFile.type === 'image/png' ? 'png' : 'jpg';
    const path = `${author.uid}/${crypto.randomUUID()}_status.${ext}`;
    const storedMedia = await storeCampusMedia(
      path,
      input.imageFile,
      input.imageFile.type || 'image/jpeg'
    );
    mediaUrl = storedMedia.stored;
    content = clampStr(input.text || '', 250);
  }

  const { error } = await supabase.from('statuses').insert({
    id: crypto.randomUUID(),
    user_id: author.uid,
    content,
    media_url: mediaUrl,
    bg_color: bgColor,
    expires_at: expiresIso,
    created_at: nowIso,
    viewed_by: [],
  });
  if (error) throw new Error(error.message);
  emitTableSync('statuses');
}

export async function markCampusStatusViewed(
  statusId: string,
  viewerUid: string
): Promise<void> {
  if (!statusId || !viewerUid) return;
  const { data } = await supabase
    .from('statuses')
    .select('viewed_by')
    .eq('id', statusId)
    .maybeSingle();
  const existing = Array.isArray((data as StatusRow | null)?.viewed_by)
    ? ((data as StatusRow).viewed_by as string[])
    : [];
  if (existing.includes(viewerUid)) return;

  const { error } = await supabase
    .from('statuses')
    .update({ viewed_by: [...existing, viewerUid] })
    .eq('id', statusId);
  if (error) console.warn('markCampusStatusViewed warning:', error.message);
  emitTableSync('statuses');
}

export async function deleteCampusStatus(statusId: string): Promise<void> {
  if (!statusId) return;
  const { error } = await supabase.from('statuses').delete().eq('id', statusId);
  if (error) throw new Error(error.message);
  emitTableSync('statuses');
}

// ============================================================
// Voice Calls & WebRTC Signaling (calls + Broadcast)
// ============================================================

function serializeUserAvatar(user: AppUser): string {
  if (user.photoURL && user.photoURL.length <= 600) {
    return user.photoURL;
  }
  if (user.avatarId) {
    return `preset:${clampStr(user.avatarId, 32)}`;
  }
  return '';
}

const activeCallBroadcastChannels = new Map<string, RealtimeChannel>();

function getOrCreateCallBroadcastChannel(callId: string): RealtimeChannel {
  let ch = activeCallBroadcastChannels.get(callId);
  if (!ch) {
    ch = supabase.channel(`call-rtc:${callId}`, {
      config: { broadcast: { self: false } },
    });
    ch.subscribe();
    activeCallBroadcastChannels.set(callId, ch);
  }
  return ch;
}

export interface CallHistoryEntry {
  id: string;
  callerId: string;
  receiverId: string;
  status: VoiceCallStatus;
  createdAt: number;
  startedAt: number | null;
  endedAt: number | null;
  durationSec: number;
}

/** Recent voice calls where `uid` was caller or receiver (covered by "calls read" RLS). */
export async function fetchRecentCallHistory(uid: string, limit = 40): Promise<CallHistoryEntry[]> {
  if (!uid) return [];
  const { data, error } = await supabase
    .from('calls')
    .select('id, caller_id, receiver_id, status, created_at, started_at, ended_at')
    .or(`caller_id.eq.${uid},receiver_id.eq.${uid}`)
    .order('created_at', { ascending: false })
    .limit(Math.max(1, Math.min(limit, 100)));
  if (error || !data) return [];

  return (data as Record<string, unknown>[]).map((row) => {
    const createdAt = toMillis(row.created_at as string | null);
    const startedAt = row.started_at ? toMillis(row.started_at as string) : null;
    const endedAt = row.ended_at ? toMillis(row.ended_at as string) : null;
    const rawStatus = String(row.status || 'ended');
    const status: VoiceCallStatus =
      rawStatus === 'ringing' ||
      rawStatus === 'accepted' ||
      rawStatus === 'declined' ||
      rawStatus === 'missed'
        ? rawStatus
        : 'ended';
    const durationSec =
      startedAt && endedAt && endedAt > startedAt
        ? Math.round((endedAt - startedAt) / 1000)
        : 0;
    return {
      id: String(row.id),
      callerId: String(row.caller_id || ''),
      receiverId: String(row.receiver_id || ''),
      status,
      createdAt,
      startedAt,
      endedAt,
      durationSec,
    };
  });
}

export async function createCallSession(
  caller: AppUser,
  receiver: AppUser,
  offerJson?: string
): Promise<VoiceCallSession> {
  if (caller.uid === receiver.uid) {
    throw new Error('You cannot call your own account.');
  }
  if (isBlockedBetweenUsers(caller, receiver)) {
    throw new Error('Voice calls are disabled while this conversation is blocked.');
  }

  let dmChatId = getCachedDmChatId(caller.uid, receiver.uid);
  if (!dmChatId) {
    dmChatId = await openOrCreateDmChat(caller, receiver);
  }

  const callId = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  const parsedOffer = offerJson ? safeJsonParse<Record<string, unknown>>(offerJson) : null;

  const { error } = await supabase.from('calls').insert({
    id: callId,
    caller_id: caller.uid,
    receiver_id: receiver.uid,
    status: 'ringing',
    offer: parsedOffer,
    answer: null,
    caller_candidates: [],
    receiver_candidates: [],
    created_at: nowIso,
  });
  if (error) throw new Error(error.message);

  emitTableSync('calls', callId);

  return {
    id: callId,
    callerId: caller.uid,
    callerName: clampStr(caller.fullName, 100) || 'GSU Member',
    callerAvatar: serializeUserAvatar(caller),
    callerDepartment: clampStr(caller.department || '', 80),
    receiverId: receiver.uid,
    receiverName: clampStr(receiver.fullName, 100) || 'GSU Member',
    receiverAvatar: serializeUserAvatar(receiver),
    receiverDepartment: clampStr(receiver.department || '', 80),
    dmChatId,
    status: 'ringing',
    offer: offerJson,
    createdAt: toAppTimestamp(nowIso),
    updatedAt: toAppTimestamp(nowIso),
  };
}

export async function updateCallSession(
  callId: string,
  updates: {
    status?: VoiceCallStatus;
    offer?: string;
    answer?: string;
    setAcceptedAt?: boolean;
  }
): Promise<void> {
  if (!callId) return;
  const payload: Record<string, unknown> = {};
  if (updates.status) {
    payload.status = updates.status;
    if (
      updates.status === 'ended' ||
      updates.status === 'declined' ||
      updates.status === 'missed'
    ) {
      payload.ended_at = new Date().toISOString();
    }
  }
  if (updates.offer !== undefined) {
    payload.offer = safeJsonParse(updates.offer) ?? updates.offer.slice(0, 16000);
  }
  if (updates.answer !== undefined) {
    payload.answer = safeJsonParse(updates.answer) ?? updates.answer.slice(0, 16000);
  }
  if (updates.setAcceptedAt) {
    payload.started_at = new Date().toISOString();
  }

  const { error } = await supabase.from('calls').update(payload).eq('id', callId);
  if (error) throw new Error(error.message);

  try {
    const ch = getOrCreateCallBroadcastChannel(callId);
    ch.send({
      type: 'broadcast',
      event: 'call_update',
      payload: { callId, ...updates },
    }).catch(() => undefined);
  } catch {
    // Ignore broadcast failure
  }
  emitTableSync('calls', callId);
}

export async function addCallCandidate(
  callId: string,
  role: 'caller' | 'receiver',
  senderId: string,
  candidateJson: string
): Promise<void> {
  if (!callId || !senderId || !candidateJson) return;
  const candidateItem = {
    id: crypto.randomUUID(),
    senderId,
    candidate: candidateJson.slice(0, 4000),
  };

  try {
    const ch = getOrCreateCallBroadcastChannel(callId);
    await ch.send({
      type: 'broadcast',
      event: 'ice_candidate',
      payload: { role, ...candidateItem },
    });
  } catch {
    // Ignore broadcast failure
  }

  const col = role === 'caller' ? 'caller_candidates' : 'receiver_candidates';
  const { data } = await supabase.from('calls').select(col).eq('id', callId).maybeSingle();
  const currentList = Array.isArray((data as Record<string, unknown> | null)?.[col])
    ? ((data as Record<string, unknown>)[col] as unknown[])
    : [];
  const nextList = [...currentList.slice(-24), candidateItem];
  await supabase
    .from('calls')
    .update({ [col]: nextList })
    .eq('id', callId)
    .then(() => undefined);
}

export async function logVoiceCallMessage(params: {
  callId: string;
  dmChatId: string;
  peerId?: string;
  actor: AppUser;
  outcome: CallLogOutcome;
  durationSec?: number;
}): Promise<void> {
  const { callId, peerId, actor, outcome, durationSec = 0 } = params;
  let dmChatId = params.dmChatId;
  if (!callId || !actor.uid) return;

  if (!dmChatId && peerId) {
    dmChatId = getCachedDmChatId(actor.uid, peerId) || '';
    if (!dmChatId) {
      const { data: rpcId } = await supabase.rpc('start_dm', { other: peerId });
      if (typeof rpcId === 'string' && rpcId) {
        dmChatId = rpcId;
        cacheDmChatPair(actor.uid, peerId, dmChatId);
      }
    }
  }
  if (!dmChatId) return;

  if (peerId && actor.blockedUsers?.includes(peerId)) return;

  const safeDuration = Math.max(0, Math.round(Number.isFinite(durationSec) ? durationSec : 0));
  const text =
    outcome === 'completed'
      ? `Voice call • ${formatCallLogDuration(safeDuration)}`
      : outcome === 'declined'
        ? 'Declined voice call'
        : outcome === 'cancelled'
          ? 'Cancelled voice call'
          : 'Missed voice call';

  const msgId = `call_log_${callId}`;
  const deterministicMsgUuid = crypto.randomUUID();
  const { data: recentMsgs } = await supabase
    .from('messages')
    .select('id, content')
    .eq('chat_id', dmChatId)
    .order('created_at', { ascending: false })
    .limit(10);

  const alreadyLogged = (recentMsgs || []).some((m) => {
    const { meta } = decodeEnvelope<MessageMetaEnvelope & { callLogKey?: string }>(
      (m as MessageRow).content
    );
    return meta?.callLogKey === msgId;
  });
  if (alreadyLogged) return;

  await insertMessageAndUpdateChat({
    id: deterministicMsgUuid,
    chatId: dmChatId,
    sender: actor,
    envelope: {
      text,
      senderName: clampStr(actor.fullName, 50) || 'GSU Member',
      senderRole: appRoleToDbRole(actor.dbRole || actor.role),
      messageType: 'call',
      callOutcome: outcome,
      ...(outcome === 'completed' ? { callDurationSec: safeDuration } : {}),
      callLogKey: msgId,
    } as MessageMetaEnvelope & { callLogKey: string },
  });
}

// ============================================================
// Live Class Radar & Exam Countdown
// ============================================================

export interface UpdateChatLiveRadarInput {
  radarStatus: RadarStatusType;
  radarCourseCode?: string;
  radarVenue?: string;
  radarNote?: string;
  radarExamTitle?: string;
  radarExamAt?: string;
}

export async function updateChatLiveRadar(
  chatId: string,
  actor: AppUser,
  input: UpdateChatLiveRadarInput
): Promise<void> {
  if (!chatId || !actor.uid) return;
  if (!isContentModeratorRole(actor.dbRole || actor.role)) {
    throw new Error('Only authorised staff and student representatives can broadcast live radar updates.');
  }

  const courseCode = clampStr((input.radarCourseCode || '').toUpperCase(), 24);
  const venue = clampStr(input.radarVenue || '', 100);
  const note = clampStr(input.radarNote || '', 200);
  const examTitle = clampStr(input.radarExamTitle || '', 120);
  const examAt = clampStr(input.radarExamAt || '', 32);

  if (input.radarStatus === 'exam_countdown' && (!examTitle || !examAt)) {
    throw new Error('Please enter both the exam/test title and date & time.');
  }

  await updateChatMetadata(chatId, () => ({
    radarStatus: input.radarStatus,
    radarCourseCode: courseCode || undefined,
    radarVenue: venue || undefined,
    radarNote: note || undefined,
    radarExamTitle: examTitle || undefined,
    radarExamAt: examAt || undefined,
    radarUpdatedBy: actor.uid,
    radarUpdatedByName: clampStr(actor.fullName, 60) || 'Moderator',
    radarUpdatedByRole: appRoleToDbRole(actor.dbRole || actor.role),
    radarUpdatedAt: new Date().toISOString(),
  }));
}

export async function clearChatLiveRadar(chatId: string): Promise<void> {
  if (!chatId) return;
  await updateChatMetadata(chatId, () => ({
    radarStatus: undefined,
    radarCourseCode: undefined,
    radarVenue: undefined,
    radarNote: undefined,
    radarExamTitle: undefined,
    radarExamAt: undefined,
    radarUpdatedBy: undefined,
    radarUpdatedByName: undefined,
    radarUpdatedByRole: undefined,
    radarUpdatedAt: undefined,
  }));
}

// ============================================================
// Off-Campus (Tumfure) Ride & Errand Share Board
// ============================================================

export interface CreateRideErrandInput {
  postType: RideErrandType;
  title: string;
  details: string;
  origin: string;
  destination: string;
  departureTime: string;
  seatsOrSlots: number;
  costSplitNaira: number;
}

export interface UpdateRideErrandInput {
  title: string;
  details: string;
  origin: string;
  destination: string;
  departureTime: string;
  seatsOrSlots: number;
  costSplitNaira: number;
}

export async function createRideErrand(
  author: AppUser,
  input: CreateRideErrandInput
): Promise<void> {
  const title = clampStr(input.title, 140);
  const details = clampStr(input.details, 500);
  const origin = clampStr(input.origin, 80);
  const destination = clampStr(input.destination, 80);
  const departureTime = clampStr(input.departureTime, 60);
  const seatsOrSlots = Math.max(1, Math.min(20, Math.round(input.seatsOrSlots || 1)));
  const costSplitNaira = Math.max(0, Math.min(1_000_000, Math.round(input.costSplitNaira || 0)));

  if (title.length < 2) throw new Error('Title must be at least 2 characters.');
  if (origin.length < 2 || destination.length < 2) {
    throw new Error('Please specify both pickup/origin and destination.');
  }
  if (departureTime.length < 1) throw new Error('Please enter a departure or pickup time.');

  const nowIso = new Date().toISOString();
  const note = encodeEnvelope({
    __gsu: 1,
    title,
    details,
    costSplitNaira,
    status: 'open' as RideErrandStatus,
    authorId: author.uid,
    authorName: clampStr(author.fullName, 100) || 'GSU Member',
    authorDepartment: clampStr(author.department, 80) || 'General',
    authorLevel: author.is_alumni ? 'Alumni' : clampStr(author.level, 20) || '100',
    authorRole: appRoleToDbRole(author.dbRole || author.role),
    updatedAt: nowIso,
  });

  const { error } = await supabase.from('rides_errands').insert({
    id: crypto.randomUUID(),
    post_type: input.postType,
    origin,
    destination,
    departure_time: departureTime,
    seats_available: seatsOrSlots,
    note,
    posted_by: author.uid,
    created_at: nowIso,
  });
  if (error) throw new Error(error.message);
  emitTableSync('rides_errands');
}

export async function updateRideErrand(
  postId: string,
  input: UpdateRideErrandInput
): Promise<void> {
  if (!postId) return;
  const title = clampStr(input.title, 140);
  const details = clampStr(input.details, 500);
  const origin = clampStr(input.origin, 80);
  const destination = clampStr(input.destination, 80);
  const departureTime = clampStr(input.departureTime, 60);
  const seatsOrSlots = Math.max(1, Math.min(20, Math.round(input.seatsOrSlots || 1)));
  const costSplitNaira = Math.max(0, Math.min(1_000_000, Math.round(input.costSplitNaira || 0)));

  if (title.length < 2) throw new Error('Title must be at least 2 characters.');
  if (origin.length < 2 || destination.length < 2) {
    throw new Error('Please specify both pickup/origin and destination.');
  }
  if (departureTime.length < 1) throw new Error('Please enter a departure or pickup time.');

  const { data: existing } = await supabase
    .from('rides_errands')
    .select('note')
    .eq('id', postId)
    .maybeSingle();
  const { meta } = decodeEnvelope<RideErrandMetaEnvelope>((existing as RideErrandRow | null)?.note);
  const note = encodeEnvelope({
    ...(meta || {}),
    __gsu: 1,
    title,
    details,
    costSplitNaira,
    updatedAt: new Date().toISOString(),
  });

  const { error } = await supabase
    .from('rides_errands')
    .update({
      origin,
      destination,
      departure_time: departureTime,
      seats_available: seatsOrSlots,
      note,
    })
    .eq('id', postId);
  if (error) throw new Error(error.message);
  emitTableSync('rides_errands');
}

export async function updateRideErrandStatus(
  postId: string,
  status: RideErrandStatus
): Promise<void> {
  if (!postId) return;
  const { data: existing } = await supabase
    .from('rides_errands')
    .select('note')
    .eq('id', postId)
    .maybeSingle();
  const { meta } = decodeEnvelope<RideErrandMetaEnvelope>((existing as RideErrandRow | null)?.note);
  const note = encodeEnvelope({
    ...(meta || {}),
    __gsu: 1,
    status,
    updatedAt: new Date().toISOString(),
  });

  const { error } = await supabase.from('rides_errands').update({ note }).eq('id', postId);
  if (error) throw new Error(error.message);
  emitTableSync('rides_errands');
}

export async function deleteRideErrand(postId: string): Promise<void> {
  if (!postId) return;
  const { error } = await supabase.from('rides_errands').delete().eq('id', postId);
  if (error) throw new Error(error.message);
  emitTableSync('rides_errands');
}

// ============================================================
// Anonymous GSU Confessions & Gist (Moderated)
// ============================================================

export async function createConfession(
  author: AppUser,
  category: ConfessionCategory,
  rawText: string,
  postAs: 'anonymous' | 'named' = 'anonymous',
  mediaUrl?: string | null,
  poll?: PollDraft | null,
  audience: PostAudience = 'everyone'
): Promise<ConfessionStatus> {
  // Whispers offer no audience choice. One left over from a named draft would
  // tell readers which department the author is in.
  if (postAs !== 'named') audience = 'everyone';
  const text = clampStr(rawText, 800);
  // A poll carries its question in poll_question, so its caption may be empty.
  if (text.length < 4 && !poll) {
    throw new Error('Confession or gist must be at least 4 characters.');
  }

  let validatedPoll: PollDraft | null = null;
  if (poll) {
    const checked = validatePollDraft(poll.question, poll.options);
    if (!checked.draft) throw new Error(checked.error || 'Check your poll options.');
    validatedPoll = checked.draft;
  }

  // Campus posts appear immediately. Reports are what send a post to review.
  const initialStatus: ConfessionStatus = 'approved';
  const nowIso = new Date().toISOString();

  const content = encodeEnvelope({
    __gsu: 1,
    category,
    text,
    updatedAt: nowIso,
    // 'everyone' is the default and stays out of the envelope so existing rows
    // decode identically; only a narrowed audience costs bytes.
    ...(audience !== 'everyone' ? { audience } : {}),
  });

  const { error } = await supabase.from('confessions').insert({
    id: crypto.randomUUID(),
    // The database derives author_id from the authenticated session.
    content,
    status: initialStatus,
    created_at: nowIso,
    // The name is stored only for a named post; anonymous rows keep it NULL and
    // a database constraint refuses a name on an anonymous row.
    post_as: postAs,
    author_name: postAs === 'named' ? clampStr(author.fullName, 80) : null,
    media_url: mediaUrl || null,
    media_type: mediaUrl ? 'image' : null,
    // Signed posts stay on Pulse; whispers leave the feed after 7 days. The
    // BEFORE INSERT trigger also enforces this server-side.
    expires_at: postAs === 'named' ? null : new Date(Date.now() + 7 * 86400000).toISOString(),
    poll_question: validatedPoll?.question ?? null,
    poll_options: validatedPoll ? validatedPoll.options : null,
    poll_ends_at: validatedPoll ? new Date(Date.now() + POLL_DURATION_MS).toISOString() : null,
    // The audience lives in its own column so a row-level policy can enforce it
    // (migration 20261253). The envelope copy is kept for older clients, but it
    // is no longer what decides who may read the post.
    audience,
  });
  if (error) throw new Error(error.message);
  emitTableSync('confessions');
  return initialStatus;
}

/**
 * Cast this student's single vote on a Pulse poll (migration 20261244).
 * Returns the server-authoritative poll state so bars animate straight to the
 * real tally without waiting for a refetch.
 */
export async function voteOnPostPoll(
  post: Pick<CampusConfession, 'id' | 'poll'>,
  optionIndex: number
): Promise<NonNullable<CampusConfession['poll']>> {
  if (!post.poll) throw new Error('This post is not a poll.');
  const { data, error } = await supabase.rpc('vote_on_post_poll', {
    p_post_id: post.id,
    p_option_index: optionIndex,
  });
  if (error) throw new Error(error.message);
  const tallies = buildPollTallies(data as PollTallyRow[] | null, post.poll.options.length);
  const next = buildPostPoll({
    question: post.poll.question,
    options: post.poll.options,
    endsAt: post.poll.endsAt,
    tallies: tallies.map((vote_count, option_index) => ({ option_index, vote_count })),
    myVote: optionIndex,
  });
  if (!next) throw new Error('Could not read poll results.');
  emitTableSync('confessions');
  return next;
}

export async function uploadCampusMedia(
  file: File,
  kind: 'image' | 'video',
  ownerId: string
): Promise<string> {
  const ext = (file.name.split('.').pop() || (kind === 'video' ? 'webm' : 'jpg')).toLowerCase();
  // The uploader's own folder is always the first path segment: the presign
  // route only signs objects inside the caller's folder, and the URL saved on
  // the row is built from this same path.
  const path = `${ownerId}/campus/${crypto.randomUUID()}.${ext}`;
  const stored = await storeCampusMedia(path, file, file.type || undefined);
  return stored.stored;
}

/* ------------------------------------------------------------------ reshare
 * Rows 92, 93 and 94 (The Door Book, chapters/04-home.md). The two-arrows button on a
 * card does not open Share — it asks how: reshare as it is, add your own words, or send
 * it somewhere else. Both of the first two write a REAL post whose
 * `parent_confession_id` (migration 20261344) points at the post it carries, so the
 * reshare appears on the resharer's profile, reaches their connections, and disappears
 * when the original is deleted rather than surviving as a frozen copy.
 *
 * A reshare is always published as the person who shared it. The frame's whole point is
 * the line "Ibrahim Musa reshared" above the original, and an anonymous reshare has no
 * such line to draw — which is also what PostShareSheet already says about whispers
 * ("never leave Pulse as attributed reposts").
 */
export interface ReshareSummary {
  /** How many reshares this reader's own read can see. Not a server-side tally: it is
   *  the count of rows the policy handed over, which is the honest number to print. */
  count: number;
  /** The reader's own reshare of that post, if they have one. Undo needs the row id,
   *  and the sheet's first row changes to "Undo reshare" because of it. */
  mine: string | null;
}

export async function createResharePost(
  author: AppUser,
  parentId: string,
  quoteText: string,
  category: ConfessionCategory,
  audience: PostAudience = 'everyone',
): Promise<{ id: string }> {
  const text = clampStr(quoteText.trim(), 800);
  const id = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  const content = encodeEnvelope({
    __gsu: 1,
    category,
    // A plain reshare has no words of its own. The envelope keeps the empty string so a
    // reader decodes a post with nothing in it rather than a malformed row.
    text,
    updatedAt: nowIso,
  });
  const { error } = await supabase.from('confessions').insert({
    id,
    content,
    status: 'approved',
    created_at: nowIso,
    post_as: 'named',
    author_name: clampStr(author.fullName, 80),
    media_url: null,
    media_type: null,
    expires_at: null,
    audience,
    parent_confession_id: parentId,
  });
  if (error) throw new Error(error.message);
  emitTableSync('confessions');
  return { id };
}

/**
 * Take the reader's own reshare back off the wall. A HARD delete, deliberately: the soft
 * path (`deleteConfession`, 20261343) exists so a post's comments and likes survive in
 * Recently deleted for thirty days, and a plain reshare has no words, no comments and
 * nothing to restore — leaving one in Recently deleted would be a row of blank paper
 * labelled as somebody's lost post. `confessions delete` (20261126102053) already lets an
 * author delete their own row, and a reshare is an ordinary row the reader authored.
 */
export async function undoResharePost(reshareId: string): Promise<void> {
  const { error } = await supabase.from('confessions').delete().eq('id', reshareId);
  if (error) throw new Error(error.message);
  emitTableSync('confessions');
}

/**
 * Every reshare the current reader may see, grouped by the post it carries, in ONE
 * request. The feed's cards ask for their reshare counts off this map rather than
 * issuing a read per card — forty cards would be forty round trips on campus wifi.
 *
 * A project that has not run 20261344 answers this with "column ... does not exist";
 * the map comes back empty, no card prints a count and the sheet's Reshare row refuses
 * with its own sentence. That is the true state of an unmigrated project, and it is the
 * reason the read is wrapped rather than folded into the feed query, where a missing
 * column would take the whole feed down.
 */
export async function fetchReshareSummaries(
  viewerId: string,
): Promise<Map<string, ReshareSummary>> {
  const out = new Map<string, ReshareSummary>();
  if (!viewerId) return out;
  const { data, error } = await supabase
    .from('confessions')
    .select('id, parent_confession_id, named_author_id, status')
    .not('parent_confession_id', 'is', null)
    .order('created_at', { ascending: false })
    .limit(1000);
  if (error) return out;
  for (const row of (data || []) as Array<{
    id: string;
    parent_confession_id?: string | null;
    named_author_id?: string | null;
  }>) {
    const parent = row.parent_confession_id;
    if (!parent) continue;
    const current = out.get(parent) || { count: 0, mine: null };
    current.count += 1;
    if (!current.mine && row.named_author_id && row.named_author_id === viewerId) current.mine = row.id;
    out.set(parent, current);
  }
  return out;
}

/* Rows 86, 87 and 88 (The Door Book, chapter 04): the attachments a post carries.
 *
 * `confession_media` (migration 20261345) is one row per attachment with its own position,
 * kind, duration and alt text, which is why a post with three photos is three storage
 * objects rather than one array to read-modify-write. The read is a SINGLE request for the
 * whole page of cards — twenty posts is one round trip, not twenty — and it is wrapped
 * rather than folded into the feed query for the same reason the reshare count is: on a
 * project that has not run 20261345 the table is absent, and a failed read on a table the
 * database does not have would otherwise take the feed down with it. Here it returns an
 * empty map, no card draws a carousel, and the feed is whole.
 */
const TEXT_CARD_STYLES: TextCardStyle[] = ['violet', 'rose', 'amber', 'green', 'blue', 'ink'];

export interface PostMediaItem {
  url: string;
  /** A stored still for a video, so the feed can show a poster without downloading the clip.
   *  Null on rows written before 20261345 grew the column, and on photos and voice notes. */
  posterUrl: string | null;
  kind: 'image' | 'video' | 'audio';
  durationSeconds: number | null;
  transcript: string | null;
  altText: string | null;
}

export async function fetchPostGallery(
  postIds: string[],
): Promise<Map<string, PostMediaItem[]>> {
  const out = new Map<string, PostMediaItem[]>();
  const ids = Array.from(new Set(postIds.filter(Boolean))).slice(0, 200);
  if (ids.length === 0) return out;
  const { data, error } = await supabase
    .from('confession_media')
    .select('confession_id, url, poster_url, kind, position, duration_seconds, transcript, alt_text')
    .in('confession_id', ids)
    .order('position', { ascending: true })
    .limit(2000);
  if (error) return out;
  for (const row of (data || []) as Array<{
    confession_id: string;
    url: string;
    poster_url?: string | null;
    kind?: string | null;
    position?: number | null;
    duration_seconds?: number | null;
    transcript?: string | null;
    alt_text?: string | null;
  }>) {
    const kind = row.kind === 'video' || row.kind === 'audio' ? row.kind : 'image';
    const list = out.get(row.confession_id) || [];
    list.push({
      url: row.url,
      posterUrl: row.poster_url ?? null,
      kind,
      durationSeconds: typeof row.duration_seconds === 'number' ? row.duration_seconds : null,
      transcript: row.transcript ?? null,
      altText: row.alt_text ?? null,
    });
    out.set(row.confession_id, list);
  }
  /* The read is ordered by position, and insertion keeps that order per key. */
  return out;
}

export async function reportCampusPost(postId: string, reason: string): Promise<void> {
  const { error } = await supabase.rpc('report_confession', {
    p_post: postId,
    p_reason: reason,
  });
  if (error) throw new Error(error.message);
}

export interface CampusReportRow {
  id: string;
  postId: string;
  postText: string;
  postStatus: string;
  reason: string;
  reportCount: number;
  createdAt?: string | null;
}

export async function fetchCampusReports(): Promise<CampusReportRow[]> {
  const { data, error } = await supabase.rpc('list_confession_reports');
  if (error) throw new Error(error.message);
  const rows = Array.isArray(data) ? data : [];
  return (rows as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id || ''),
    postId: String(row.post_id || ''),
    postText: (() => {
      const { meta, plainText } = decodeEnvelope<ConfessionMetaEnvelope>(String(row.post_text || ''));
      return meta?.text ?? plainText ?? '';
    })(),
    postStatus: String(row.post_status || ''),
    reason: String(row.reason || 'other'),
    reportCount: Number(row.report_count || 0),
    createdAt: row.created_at ? String(row.created_at) : null,
  }));
}

export async function reviewCampusPost(postId: string, decision: 'approve' | 'remove'): Promise<void> {
  const { error } = await supabase.rpc('review_confession', {
    p_post: postId,
    p_decision: decision,
  });
  if (error) throw new Error(error.message);
  emitTableSync('confessions');
}

export async function fetchMoments(limit = 30): Promise<Moment[]> {
  const { data, error } = await supabase
    .from('moments')
    .select('id, author_id, media_url, poster_url, duration_seconds, created_at, expires_at')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  const rows = Array.isArray(data) ? data : [];
  const ids = Array.from(new Set(rows.map((r) => String((r as Record<string, unknown>).author_id || '')))).filter(Boolean);
  const people = ids.length ? await resolveProfilesByIds(ids) : {};
  return rows.map((r) => {
    const row = r as Record<string, unknown>;
    const authorId = String(row.author_id || '');
    return {
      id: String(row.id || ''),
      authorId,
      authorName: people[authorId]?.fullName || 'GSU Student',
      authorPhotoURL: people[authorId]?.photoURL,
      authorAvatarId: people[authorId]?.avatarId,
      mediaUrl: String(row.media_url || ''),
      posterUrl: row.poster_url ? String(row.poster_url) : null,
      durationSeconds: Number(row.duration_seconds || 0),
      createdAt: toAppTimestamp(row.created_at as string | null),
      expiresAt: toAppTimestamp(row.expires_at as string | null),
    } satisfies Moment;
  });
}

export async function createMoment(input: {
  mediaUrl: string;
  durationSeconds: number;
  posterUrl?: string | null;
}): Promise<void> {
  const { error } = await supabase.from('moments').insert({
    id: crypto.randomUUID(),
    media_url: input.mediaUrl,
    poster_url: input.posterUrl || null,
    duration_seconds: Math.min(Math.max(Math.round(input.durationSeconds), 0), 60),
    status: 'approved',
  });
  if (error) throw new Error(error.message);
}

export async function deleteMoment(momentId: string): Promise<void> {
  if (!momentId) throw new Error('Moment not found.');
  const { data, error } = await supabase.from('moments').delete().eq('id', momentId).select('id');
  if (error) throw new Error(error.message);
  if (!Array.isArray(data) || data.length !== 1) throw new Error('Moment not deleted or not permitted.');
  emitTableSync('moments');
}

/** Single post read for the pushed Post screen when opened from a shared ?post= link. */
export async function fetchConfessionById(confessionId: string): Promise<CampusConfession | null> {
  if (!confessionId) return null;
  const one = async (columns: string) => {
    const res = await supabase
      .from('confessions')
      .select(columns)
      .eq('id', confessionId)
      .maybeSingle();
    return { data: (res.data ?? null) as ConfessionRow | null, error: res.error };
  };
  let read = await one(PUBLIC_CONFESSION_COLUMNS);
  if (read.error) {
    const alt = dropMissingSelectColumn(PUBLIC_CONFESSION_COLUMNS, read.error);
    if (alt) read = await one(alt);
  }
  const { data, error } = read;
  if (error) throw new Error(error.message);
  if (!data) return null;
  const [mapped] = await mapConfessionRowsWithUpvotes([data as ConfessionRow]);
  return mapped ?? null;
}

export async function fetchMyConfessions(): Promise<CampusConfession[]> {
  const { data, error } = await supabase.rpc('my_confessions');
  if (error) throw new Error(error.message);
  const rows = Array.isArray(data) ? (data as ConfessionRow[]) : [];
  return mapConfessionRowsWithUpvotes(rows);
}

export type ConfessionSafetyReason = 'credible_threat' | 'harassment_or_doxxing' | 'minor_safety' | 'other_serious_safety';

export async function fetchConfessionAuthor(cid: string, reason: ConfessionSafetyReason): Promise<AppUser | null> {
  if (!cid) return null;
  // Requires the audited lookup migration; never fall back to the legacy RPC.
  const { data, error } = await supabase.rpc('reveal_confession_author', { cid, safety_reason: reason });
  if (error) throw new Error(error.message);
  if (!data) return null;

  const first = Array.isArray(data) ? data[0] : data;
  if (!first) return null;

  if (typeof first === 'string') {
    const resolved = await resolveProfilesByIds([first]);
    return resolved[first] || null;
  }

  if (typeof first === 'object') {
    const rec = first as Record<string, unknown>;
    const candidateId =
      (typeof rec.id === 'string' && rec.id) ||
      (typeof rec.author_id === 'string' && rec.author_id) ||
      (typeof rec.confession_author === 'string' && rec.confession_author) ||
      '';
    if (typeof rec.full_name === 'string' && candidateId) {
      const mapped = mapProfileRowToAppUser(rec as unknown as ProfileRow);
      profileCache.set(mapped.uid, mapped);
      return mapped;
    }
    if (candidateId) {
      const resolved = await resolveProfilesByIds([candidateId]);
      return resolved[candidateId] || null;
    }
  }

  return null;
}

export async function moderateConfession(
  confessionId: string,
  moderatorUid: string,
  decision: 'approved' | 'rejected'
): Promise<void> {
  if (!confessionId || !moderatorUid) return;
  const { data: existing } = await supabase
    .from('confessions')
    .select('content')
    .eq('id', confessionId)
    .maybeSingle();
  const { meta, plainText } = decodeEnvelope<ConfessionMetaEnvelope>(
    (existing as ConfessionRow | null)?.content
  );
  const content = encodeEnvelope({
    ...(meta || { text: plainText }),
    __gsu: 1,
    moderatedBy: moderatorUid,
    updatedAt: new Date().toISOString(),
  });

  const { error } = await supabase
    .from('confessions')
    .update({ status: decision, content })
    .eq('id', confessionId);
  if (error) throw new Error(error.message);
  emitTableSync('confessions');
}

// Toggles the caller's upvote via the security-definer RPC.
// Returns the server-authoritative state so the UI can update immediately.
export async function toggleConfessionUpvote(
  confessionId: string
): Promise<{ upvoted: boolean; upvoteCount: number }> {
  if (!confessionId) return { upvoted: false, upvoteCount: 0 };
  const { data, error } = await supabase.rpc('toggle_confession_upvote', {
    p_confession_id: confessionId,
  });
  if (error) throw new Error(error.message);
  const row = Array.isArray(data)
    ? (data as Array<{ upvoted?: boolean; upvote_count?: number | string }>)[0]
    : (data as { upvoted?: boolean; upvote_count?: number | string } | null);
  emitTableSync('confessions');
  return {
    upvoted: Boolean(row?.upvoted),
    upvoteCount: Number(row?.upvote_count) || 0,
  };
}

/** How long a deleted post waits in Recently deleted (design p.98, p.99). */
export const RECENTLY_DELETED_DAYS = 30;

/**
 * Delete a post (Chapter 04 row 98). This is a SOFT delete: design p.98 promises
 * "you can restore it from Recently deleted for 30 days" and p.99 draws that list,
 * so the app stamps `deleted_at` instead of dropping the row.
 *
 * Hiding is the database's job, not the caller's: 20261343 adds
 * `and c.deleted_at is null` to the public-reader branch of
 * `can_read_confession()`, which is what the `confessions read` policy runs, so the
 * post leaves every reader's feed, search and deep link at the moment this write
 * lands — including readers who already have the feed open. `deleted_by` is not
 * sent: the migration's trigger overwrites that column with auth.uid() on any
 * change to deleted_at, so a client cannot name somebody else as the one who
 * deleted it.
 *
 * As with every own-row write, RLS filters a no-permission update to zero rows
 * without raising an error, so the id is asked for back and counted.
 */
export async function deleteConfession(confessionId: string): Promise<void> {
  if (!confessionId) throw new Error('Post not found.');
  const { data, error } = await supabase
    .from('confessions')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', confessionId)
    .select('id');
  if (error) throw new Error(error.message);
  if (!Array.isArray(data) || data.length !== 1) {
    throw new Error('This post was not deleted. It may already be gone, or you may not have permission.');
  }
  emitTableSync('confessions');
}

/**
 * Put a deleted post back (design p.99's Restore). Clears both columns: the post is
 * live again and the record of who deleted it goes with the deletion. Comments and
 * likes were never touched by the delete, so restoring needs no re-count — that is
 * what makes the design's promise true rather than a redraw.
 */
export async function restoreConfession(confessionId: string): Promise<void> {
  if (!confessionId) throw new Error('Post not found.');
  const { data, error } = await supabase.rpc('restore_own_confession', { p_post: confessionId });
  if (error) throw new Error(error.message);
  if (data !== true) {
    throw new Error('That post could not be restored. It may have been deleted for good.');
  }
  emitTableSync('confessions');
}

/**
 * Days a deleted post has left, counting up from the stamp (design p.99 prints
 * "26 days left"). Clamped: a row the prune job has not reached yet must never
 * print a negative countdown, and a missing stamp is not a deleted post at all.
 */
export function recentlyDeletedDaysLeft(deletedAt: AppTimestamp | string | null | undefined): number {
  const millis = typeof deletedAt === 'string' ? Date.parse(deletedAt) : (deletedAt?.toMillis?.() ?? NaN);
  if (!Number.isFinite(millis)) return RECENTLY_DELETED_DAYS;
  const elapsedDays = Math.floor((Date.now() - millis) / 86400000);
  return Math.max(0, RECENTLY_DELETED_DAYS - elapsedDays);
}

/**
 * The author's own three settings on one of their posts (Chapter 04 row 97,
 * migration 20261343): pinned to their profile, archived out of the feed, and
 * whether strangers may still reply.
 *
 * Column authority, not row authority, keeps this safe. A policy cannot stop an
 * author who owns the row from also writing `status`, so the migration puts a
 * trigger on `confessions` that refuses every other column and every status
 * write from a caller who is not a moderator: `confessions_status_check` admits
 * pending, approved and rejected, so an author who wants a post gone deletes the
 * row (see `deleteConfession`) rather than demoting it. The
 * write asks for the id back for the same reason `deleteConfession` does: RLS
 * answers a filtered update with no error and no rows.
 */
export async function setConfessionFlags(
  confessionId: string,
  flags: { pinned?: boolean; archived?: boolean; commentsLocked?: boolean }
): Promise<void> {
  if (!confessionId) throw new Error('Post not found.');
  const patch: Record<string, unknown> = {};
  if (flags.pinned !== undefined) {
    patch.pinned_at = flags.pinned ? new Date().toISOString() : null;
  }
  if (flags.archived !== undefined) {
    patch.archived_at = flags.archived ? new Date().toISOString() : null;
  }
  if (flags.commentsLocked !== undefined) {
    patch.comments_locked = flags.commentsLocked;
  }
  if (Object.keys(patch).length === 0) return;
  const { data, error } = await supabase
    .from('confessions')
    .update(patch)
    .eq('id', confessionId)
    .select('id');
  if (error) throw new Error(error.message);
  if (!Array.isArray(data) || data.length !== 1) {
    throw new Error('That change did not save. Check that this is your own post.');
  }
  emitTableSync('confessions');
}

/** How long an author may still change a post's own words (row 97's Edit). */
export const POST_EDIT_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Milliseconds left in the edit window; 0 once it has passed. */
export function confessionEditMillisLeft(post: Pick<CampusConfession, 'createdAt'>): number {
  const created = toAppTimestamp(post.createdAt as unknown as string | null);
  if (!created) return 0;
  return Math.max(0, POST_EDIT_WINDOW_MS - (Date.now() - created.toMillis()));
}

/** True while the author is inside the edit window. The server enforces the
    same 24 hours; this only decides whether the menu offers the row. */
export function canEditConfession(post: Pick<CampusConfession, 'createdAt'>): boolean {
  return confessionEditMillisLeft(post) > 0;
}

/**
 * Rewrite an approved post's words, category and audience in place (Chapter 04
 * row 97's Edit). The picture stays: swapping media on a post that others have
 * already screenshotted is a different job from correcting what you wrote.
 * `updated_at` rides inside the content envelope, which is where the "Edited"
 * label on the card reads it from.
 */
export async function editConfession(
  confessionId: string,
  category: ConfessionCategory,
  rawText: string,
  audience: PostAudience = 'everyone'
): Promise<void> {
  if (!confessionId) throw new Error('Post not found.');
  const text = clampStr(rawText.trim(), 800);
  if (text.length < 4) throw new Error('Write a little more before saving.');
  const { error } = await supabase
    .from('confessions')
    .update({
      content: encodeEnvelope({ __gsu: 1, category, text, updatedAt: new Date().toISOString(), ...(audience !== 'everyone' ? { audience } : {}) }),
    })
    .eq('id', confessionId);
  if (error) throw new Error(error.message);
  emitTableSync('confessions');
}

// ============================================================
// Supabase Realtime Subscriptions
// ============================================================

export function subscribeToPublicDirectory(
  canReadDepartments: boolean,
  handlers: {
    onDepartments: (items: DepartmentItem[], seeded: boolean) => void;
    onAllowedDomain: (domain: string, exists: boolean) => void;
  }
): () => void {
  let active = true;

  const load = async () => {
    try {
      const settingPromise = supabase
        .from('app_settings')
        .select('key, value')
        .eq('key', 'allowed_email_domain')
        .maybeSingle();

      const deptPromise = canReadDepartments
        ? supabase.from('departments').select('*').order('name', { ascending: true })
        : supabase.rpc('list_departments');

      const [{ data: deptData }, { data: settingRow }] = await Promise.all([
        deptPromise,
        settingPromise,
      ]);
      if (!active) return;

      const domainValue = (settingRow as AppSettingRow | null)?.value;
      handlers.onAllowedDomain(
        domainValue ? normalizeEmailDomain(domainValue) : DEFAULT_ALLOWED_EMAIL_DOMAIN,
        Boolean(domainValue)
      );

      if (Array.isArray(deptData) && deptData.length > 0) {
        handlers.onDepartments(
          (deptData as DepartmentRow[]).map((d) => ({
            id: d.id || slugify(d.name),
            name: d.name,
            faculty: d.faculty,
            durationYears: d.duration_years ?? 4,
            createdAt: d.created_at ? toAppTimestamp(d.created_at) : null,
            updatedAt: d.updated_at
              ? toAppTimestamp(d.updated_at)
              : d.created_at
                ? toAppTimestamp(d.created_at)
                : null,
          })),
          true
        );
      } else {
        handlers.onDepartments([], false);
      }
    } catch {
      if (!active) return;
      handlers.onAllowedDomain(DEFAULT_ALLOWED_EMAIL_DOMAIN, false);
      handlers.onDepartments([], false);
    }
  };

  load();

  let ch = supabase
    .channel(`public-directory:${canReadDepartments ? 'approved' : 'guest'}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'app_settings' }, () => load());

  if (canReadDepartments) {
    ch = ch.on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'departments' },
      () => load()
    );
  }
  ch.subscribe();

  const unsubSync = onSyncSignal(
    canReadDepartments ? ['departments', 'config'] : ['config'],
    () => {
      load();
    }
  );

  return () => {
    active = false;
    unsubSync();
    supabase.removeChannel(ch);
  };
}

export function subscribeToOwnProfile(
  uid: string,
  onProfile: (user: AppUser | null) => void,
  onError?: (message: string) => void
): () => void {
  let active = true;

  const load = async () => {
    const { profile, error } = await loadOwnProfile(uid);
    if (!active) return;
    onProfile(profile);
    // A cached profile still renders the app; only report when nothing is shown.
    if (error && !profile) onError?.(error);
  };

  load();

  const channel = supabase
    .channel(`profile:${uid}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'chat_members', filter: `user_id=eq.${uid}` },
      () => load()
    )
    .subscribe();

  const unsubSync = onSyncSignal(['profiles', 'chat_members'], (scopeId) => {
    if (!scopeId || scopeId === uid) load();
  });

  return () => {
    active = false;
    unsubSync();
    supabase.removeChannel(channel);
  };
}

export interface WorkspaceRealtimeHandlers {
  onChats: (chats: ChatThread[]) => void;
  onApprovedUsers: (users: AppUser[]) => void;
  onPendingUsers: (users: AppUser[]) => void;
  onAllUsers: (users: AppUser[]) => void;
  /** 'cache' is the last saved list shown before the network answers; 'network' is live. */
  onAnnouncements: (items: Announcement[], source?: 'cache' | 'network') => void;
  onResources: (items: AcademicResource[]) => void;
  onMarketplace: (items: MarketplaceListing[]) => void;
  onCalendarEvents: (items: CalendarEvent[]) => void;
  onStatuses: (items: CampusStatus[]) => void;
  onRideErrands: (items: RideErrandPost[]) => void;
  onConfessions: (items: CampusConfession[]) => void;
  onStarredMessages: (items: StarredMessage[]) => void;
  onUnreadCounts: (counts: Record<string, number>, readFloors: Record<string, number>) => void;
  onReports: (items: ModerationReport[]) => void;
  onIncomingCalls: (calls: VoiceCallSession[]) => void;
  onPaginationState?: (state: WorkspacePaginationState) => void;
  onError?: (errorMessage: string | null, scope?: WorkspaceErrorScope) => void;
}

/**
 * Redeems a class invite code through the public RPC. Sign-up itself sends the
 * code in auth metadata so handle_new_user redeems it in the same transaction.
 */
export async function redeemInviteCode(
  code: string
): Promise<{ department: string; level: string; inviterName: string } | null> {
  const { data, error } = await withTimeout(
    supabase.rpc('redeem_invite_code', { p_code: code.trim().toUpperCase() })
  );
  if (error) throw new Error(error.message);
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  return {
    department: String((row as { department?: unknown }).department || ''),
    level: String((row as { level?: unknown }).level || ''),
    inviterName: String((row as { inviter_name?: unknown }).inviter_name || ''),
  };
}

export function subscribeToWorkspaceData(
  currentUser: AppUser,
  activeChatIdGetter: () => string | null,
  handlers: WorkspaceRealtimeHandlers
): WorkspaceDataHandle {
  let active = true;
  const uid = currentUser.uid;
  const role = currentUser.role;
  const userDept = currentUser.department;
  const userLevel = currentUser.level;
  const adminRole = isAdminRole(currentUser.dbRole || role);
  const isReviewer = isApproverRole(currentUser.dbRole || role);

  const latestUsersMap = new Map<string, AppUser>();
  profileCache.forEach((u, k) => latestUsersMap.set(k, u));
  latestUsersMap.set(currentUser.uid, currentUser);
  profileCache.set(currentUser.uid, currentUser);

  let latestChatRows: ChatRow[] = [];
  let latestMemberRows: ChatMemberRow[] = [];
  let latestDmParticipants = new Map<string, string[]>();
  let latestChatsMap = new Map<string, ChatThread>();

  let currentApprovedUsers: AppUser[] = [];
  let currentPendingUsers: AppUser[] = [];
  let currentAllUsers: AppUser[] = [];
  let currentAnnouncements: AnnouncementRow[] = [];
  let currentEventRows: EventRow[] = [];
  let currentResourceRows: ResourceRow[] = [];
  let currentMarketplaceRows: MarketplaceRow[] = [];
  let currentStatusRows: StatusRow[] = [];
  let currentRideErrandRows: RideErrandRow[] = [];
  let currentConfessionRows: ConfessionRow[] = [];
  let currentReportRows: MessageReportRow[] = [];

  const paginationState: WorkspacePaginationState = {
    hasMoreApprovedUsers: false,
    hasMorePendingUsers: false,
    hasMoreAllUsers: false,
    hasMoreAnnouncements: false,
    hasMoreCalendarEvents: false,
    hasMoreResources: false,
    hasMoreMarketplace: false,
    hasMoreStatuses: false,
    hasMoreRideErrands: false,
    hasMoreConfessions: false,
    hasMoreReports: false,
  };

  const emitPagination = () => {
    if (!active) return;
    handlers.onPaginationState?.({ ...paginationState });
  };

  const reportError = (msg: string | null, scope?: WorkspaceErrorScope) => {
    if (!active) return;
    handlers.onError?.(friendlyWorkspaceError(msg), scope);
  };

  const absorbProfiles = (users: AppUser[]) => {
    cacheUsers(users);
    for (const u of users) {
      latestUsersMap.set(u.uid, u);
    }
  };

  const ensureProfilesLoaded = async (ids: string[]): Promise<boolean> => {
    const missing = ids.filter((id) => id && !latestUsersMap.has(id));
    if (missing.length === 0) return false;
    const resolved = await resolveProfilesByIds(missing);
    if (!active) return false;
    const values = Object.values(resolved);
    if (values.length === 0) return false;
    absorbProfiles(values);
    return true;
  };

  let dmGroupMsgChannel: RealtimeChannel | null = null;
  let lastDmGroupIdsKey = '';
  let lastChatFetchAt = 0;
  let chatDebounceTimer: number | null = null;

  const reviewQueue = () => supabase.from('entry_review_queue')
    .select(`${PUBLIC_PROFILE_COLUMNS},invited,proof_method,proof_detail,last_reminder_at`)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true });

  const refreshProfiles = async () => {
    try {
      const approvedPromise = supabase
        .from('public_profiles')
        .select(PUBLIC_PROFILE_COLUMNS)
        .eq('status', 'approved')
        .order('full_name', { ascending: true })
        .limit(USERS_PAGE_SIZE);

      const pendingPromise = isReviewer
        ? reviewQueue().limit(PENDING_PAGE_SIZE)
        : Promise.resolve({ data: [] as ProfileRow[], error: null });

      const allUsersPromise =
        adminRole
          ? supabase
              .from('public_profiles')
              .select(PUBLIC_PROFILE_COLUMNS)
              .order('created_at', { ascending: false })
              .limit(USERS_PAGE_SIZE)
          : Promise.resolve({ data: [] as ProfileRow[], error: null });

      const [approvedRes, pendingRes, allRes] = await Promise.all([
        approvedPromise,
        pendingPromise,
        allUsersPromise,
      ]);
      if (!active) return;

      if (approvedRes.error) {
        reportError(`Unable to load campus members: ${approvedRes.error.message}`, 'members');
      } else {
        reportError(null);
      }

      if (Array.isArray(approvedRes.data)) {
        const mapped = (approvedRes.data as ProfileRow[]).map((r) => mapProfileRowToAppUser(r));
        absorbProfiles(mapped);
        currentApprovedUsers = mapped;
        paginationState.hasMoreApprovedUsers = mapped.length === USERS_PAGE_SIZE;
        handlers.onApprovedUsers(currentApprovedUsers);
      }

      if (Array.isArray(pendingRes.data)) {
        const mapped = (pendingRes.data as ProfileRow[]).map((r) => mapProfileRowToAppUser(r));
        absorbProfiles(mapped);
        currentPendingUsers = mapped;
        paginationState.hasMorePendingUsers = isReviewer && mapped.length === PENDING_PAGE_SIZE;
        handlers.onPendingUsers(currentPendingUsers);
      }

      if (adminRole && Array.isArray(allRes.data)) {
        const mapped = (allRes.data as ProfileRow[]).map((r) => mapProfileRowToAppUser(r));
        absorbProfiles(mapped);
        currentAllUsers = mapped;
        paginationState.hasMoreAllUsers = mapped.length === USERS_PAGE_SIZE;
        handlers.onAllUsers(currentAllUsers);
      } else if (!adminRole) {
        currentAllUsers = [];
        paginationState.hasMoreAllUsers = false;
        handlers.onAllUsers([]);
      }

      emitPagination();
    } catch (err) {
      if (!active) return;
      reportError(
        err instanceof Error
          ? `Unable to load campus members: ${err.message}`
          : 'Unable to load campus members.',
        'members'
      );
    }
  };

  let elevatedView = false;
  const cachedChatsStorageKey = `gsu_cached_chats_${uid}`;

  const hydrateCachedChats = () => {
    const cached = readLocalStorage<Array<Record<string, unknown>>>(cachedChatsStorageKey, []);
    if (!Array.isArray(cached) || cached.length === 0) return;
    const restored: ChatThread[] = cached
      .filter((c) => c && typeof c === 'object' && typeof c.id === 'string')
      .map((c) => ({
        ...(c as unknown as ChatThread),
        lastMessageAt: toAppTimestamp(c.lastMessageAt as string | null),
        createdAt: toAppTimestamp(c.createdAt as string | null),
        updatedAt: toAppTimestamp(c.updatedAt as string | null),
        pinnedAt: toAppTimestamp(c.pinnedAt as string | null),
        radarUpdatedAt: toAppTimestamp(c.radarUpdatedAt as string | null),
      }));
    if (restored.length > 0 && active) {
      latestChatsMap = new Map(restored.map((c) => [c.id, c]));
      handlers.onChats(restored);
    }
  };

  const persistCachedChats = (visibleChats: ChatThread[]) => {
    if (elevatedView) return; // Never persist exceptional access in the offline chat cache.
    writeLocalStorage(
      cachedChatsStorageKey,
      visibleChats.map((c) => ({
        ...c,
        lastMessageAt: c.lastMessageAt?.toISOString() ?? null,
        createdAt: c.createdAt?.toISOString() ?? null,
        updatedAt: c.updatedAt?.toISOString() ?? null,
        pinnedAt: c.pinnedAt?.toISOString() ?? null,
        radarUpdatedAt: c.radarUpdatedAt?.toISOString() ?? null,
      }))
    );
  };

  const computeAndEmitChats = () => {
    if (!active) return;
    const memberChatIds = new Set(latestMemberRows.map((m) => m.chat_id));
    const accessKeys = new Set(getCustomGroupAccessKeys(userDept, userLevel));

    const visibleChats: ChatThread[] = [];
    const nextChatMap = new Map<string, ChatThread>();

    for (const row of latestChatRows) {
      const mapped = mapChatRowToChatThread(row, latestDmParticipants);
      // Group chats have no participantIds, so record membership explicitly:
      // the list filter cannot otherwise tell a channel I belong to from one
      // I merely have elevated read access to.
      mapped.isMember = memberChatIds.has(mapped.id);
      nextChatMap.set(mapped.id, mapped);

      let include = false;
      if (elevatedView || row.group_type === 'general' || mapped.type === 'general') {
        include = true;
      } else if (row.group_type === 'announcement') {
        include = true;
      } else if (
        row.group_type === 'department' ||
        row.group_type === 'level' ||
        mapped.type === 'department'
      ) {
        include =
          adminRole ||
          (mapped.department === userDept && (!mapped.level || mapped.level === userLevel)) ||
          memberChatIds.has(mapped.id);
      } else if (mapped.type === 'dm') {
        include =
          memberChatIds.has(mapped.id) ||
          mapped.participantIds.includes(uid) ||
          mapped.createdBy === uid;
      } else if (adminRole) {
        include = true;
      } else if (mapped.accessKey && accessKeys.has(mapped.accessKey)) {
        include = true;
      } else {
        include = memberChatIds.has(mapped.id);
      }

      if (include) visibleChats.push(mapped);
    }

    latestChatsMap = nextChatMap;
    handlers.onChats(visibleChats);
    persistCachedChats(visibleChats);

    const localReads = readLocalStorage<Record<string, number>>(`gsu_chat_reads_${uid}`, {});
    const unreadMap: Record<string, number> = {};
    const openChatId = activeChatIdGetter();

    for (const chat of visibleChats) {
      if (openChatId === chat.id) {
        unreadMap[chat.id] = 0;
        continue;
      }
      const memberRow = latestMemberRows.find((m) => m.chat_id === chat.id);
      const dbUnread = Number(memberRow?.unread_count || 0);
      const readMs = localReads[chat.id] ?? 0;
      const lastMs = chat.lastMessageAt?.toMillis() ?? 0;

      // A thread only counts as unread when it actually holds a message.
      // Empty chats keep chats.last_message_at = now() at creation time, which
      // used to surface a phantom "1 unread" on threads showing "No messages".
      const hasRealMessage = Boolean((chat.lastMessageText || '').trim());
      if (dbUnread > 0 && hasRealMessage) {
        unreadMap[chat.id] = dbUnread;
      } else if (hasRealMessage && lastMs > readMs && chat.lastMessageSender !== currentUser.fullName) {
        unreadMap[chat.id] = 1;
      } else {
        unreadMap[chat.id] = 0;
      }
      if (memberRow?.muted) unreadMap[chat.id] = 0;
    }
    handlers.onUnreadCounts(unreadMap, localReads);
  };

  const applyLocalMessageInsertToChatList = (row: MessageRow) => {
    if (!active || !row?.chat_id) return;
    const { meta, plainText } = decodeEnvelope<MessageMetaEnvelope>(row.content);
    const sender = latestUsersMap.get(row.sender_id);
    const senderName = meta?.senderName || sender?.fullName || 'GSU Member';
    const previewText = row.is_deleted
      ? DELETED_MESSAGE_PLACEHOLDER
      : meta?.text ?? plainText ?? 'New message';
    const nowIso = row.created_at || new Date().toISOString();

    let updatedAny = false;
    latestChatRows = latestChatRows.map((c) => {
      if (c.id !== row.chat_id) return c;
      updatedAny = true;
      const { meta: existingChatMeta } = decodeEnvelope<ChatMetaEnvelope>(c.last_message);
      const nextMeta: ChatMetaEnvelope = {
        ...(existingChatMeta || {}),
        __gsu: 1,
        lastMessageText: clampStr(sanitizeChatPreviewText(previewText), 180),
        lastMessageSender: clampStr(senderName, 60),
        updatedAt: nowIso,
      };
      return {
        ...c,
        last_message: encodeEnvelope(nextMeta as Record<string, unknown>),
        last_message_at: nowIso,
      };
    });

    if (row.sender_id !== uid && activeChatIdGetter() !== row.chat_id) {
      latestMemberRows = latestMemberRows.map((m) =>
        m.chat_id === row.chat_id
          ? { ...m, unread_count: Number(m.unread_count || 0) + 1 }
          : m
      );
    }

    // Sending a message must never leave its own thread badged as unread.
    // The local read floor is what the unread fallback compares against, so
    // advance it to the moment we sent.
    if (row.sender_id === uid) {
      const sentMs = Date.parse(nowIso) || Date.now();
      const reads = readLocalStorage<Record<string, number>>(`gsu_chat_reads_${uid}`, {});
      if (sentMs > (reads[row.chat_id] ?? 0)) {
        reads[row.chat_id] = sentMs;
        writeLocalStorage(`gsu_chat_reads_${uid}`, reads);
      }
    }

    if (updatedAny) {
      computeAndEmitChats();
    }
    if (row.sender_id && !latestUsersMap.has(row.sender_id)) {
      ensureProfilesLoaded([row.sender_id]).catch(() => undefined);
    }
  };

  const rebuildDmGroupMsgChannel = () => {
    if (!active) return;
    const memberChatIds = new Set(latestMemberRows.map((m) => m.chat_id));
    const eligibleIds = latestChatRows
      .filter((r) => {
        const isBroadcast =
          r.group_type === 'general' ||
          r.group_type === 'announcement' ||
          r.group_type === 'department' ||
          r.group_type === 'level';
        if (isBroadcast) return false;
        if (r.is_group === false || r.group_type === 'custom') {
          return memberChatIds.has(r.id) || r.created_by === uid;
        }
        return false;
      })
      .map((r) => r.id)
      .sort()
      .slice(0, 100);

    const nextKey = eligibleIds.join(',');
    if (nextKey === lastDmGroupIdsKey) return;
    lastDmGroupIdsKey = nextKey;

    if (dmGroupMsgChannel) {
      supabase.removeChannel(dmGroupMsgChannel);
      dmGroupMsgChannel = null;
    }

    if (eligibleIds.length === 0) return;

    dmGroupMsgChannel = supabase
      .channel(`dm-group-msgs:${uid}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `chat_id=in.(${eligibleIds.join(',')})`,
        },
        (payload) => {
          if (!active || !payload.new) return;
          applyLocalMessageInsertToChatList(payload.new as MessageRow);
        }
      )
      .subscribe();
  };

  const refreshChatsImmediate = async () => {
    lastChatFetchAt = Date.now();
    try {
      const [chatsRes, membersRes, access] = await Promise.all([
        supabase.from('chats').select('*').limit(150),
        supabase.from('chat_members').select('*').eq('user_id', uid).limit(150),
        adminRole ? supabase.rpc('elevated_workspace_access') : Promise.resolve({data:false}),
      ]);
      elevatedView = access.data === true;
      if (!active) return;

      if (chatsRes.error) {
        reportError(`Unable to load chats: ${chatsRes.error.message}`, 'chats');
        if (latestChatRows.length === 0) hydrateCachedChats();
        return;
      }
      reportError(null);

      if (Array.isArray(chatsRes.data)) latestChatRows = chatsRes.data as ChatRow[];
      if (Array.isArray(membersRes.data)) latestMemberRows = membersRes.data as ChatMemberRow[];

      const dmIds = latestChatRows.filter((c) => c.is_group === false).map((c) => c.id);
      const dmParticipantsMap = new Map<string, string[]>();
      const dmPeerIds: string[] = [];
      if (dmIds.length > 0) {
        const { data: dmMemberRows } = await supabase
          .from('chat_members')
          .select('chat_id, user_id')
          .in('chat_id', dmIds);
        if (Array.isArray(dmMemberRows)) {
          for (const r of dmMemberRows as { chat_id: string; user_id: string }[]) {
            const list = dmParticipantsMap.get(r.chat_id) || [];
            if (!list.includes(r.user_id)) list.push(r.user_id);
            dmParticipantsMap.set(r.chat_id, list);
            if (r.user_id !== uid) dmPeerIds.push(r.user_id);
          }
          for (const [chatId, userIds] of dmParticipantsMap.entries()) {
            if (userIds.length >= 2) {
              cacheDmChatPair(userIds[0], userIds[1], chatId);
            }
          }
        }
      }
      latestDmParticipants = dmParticipantsMap;
      computeAndEmitChats();
      rebuildDmGroupMsgChannel();
      if (dmPeerIds.length > 0) {
        ensureProfilesLoaded(dmPeerIds)
          .then((changed) => {
            if (changed && active) computeAndEmitChats();
          })
          .catch(() => undefined);
      }
    } catch (err) {
      if (!active) return;
      if (latestChatRows.length === 0) hydrateCachedChats();
      reportError(
        err instanceof Error
          ? `Unable to load chats: ${err.message}`
          : 'Unable to load chats.',
        'chats'
      );
    }
  };

  const forceRefreshChats = () => {
    if (!active) return;
    if (chatDebounceTimer !== null) {
      window.clearTimeout(chatDebounceTimer);
      chatDebounceTimer = null;
    }
    refreshChatsImmediate().catch(() => undefined);
  };
  forceChatsRefresh = forceRefreshChats;

  const refreshChatsDebounced = () => {
    if (!active) return;
    const elapsed = Date.now() - lastChatFetchAt;
    if (elapsed >= CHAT_REFRESH_DEBOUNCE_MS) {
      if (chatDebounceTimer !== null) {
        window.clearTimeout(chatDebounceTimer);
        chatDebounceTimer = null;
      }
      refreshChatsImmediate().catch(() => undefined);
      return;
    }
    if (chatDebounceTimer === null) {
      chatDebounceTimer = window.setTimeout(() => {
        chatDebounceTimer = null;
        if (active) {
          refreshChatsImmediate().catch(() => undefined);
        }
      }, CHAT_REFRESH_DEBOUNCE_MS - elapsed);
    }
  };

  const emitAnnouncements = () => {
    if (!active) return;
    const mapped = currentAnnouncements.map((r) => mapAnnouncementRow(r, latestUsersMap));
    writeCachedAnnouncements(uid, mapped);
    handlers.onAnnouncements(mapped, 'network');
  };

  const refreshAnnouncements = async () => {
    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(ANNOUNCEMENTS_PAGE_SIZE);
    if (!active) return;
    if (error) {
      reportError(`Unable to load announcements: ${error.message}`, 'notices');
      return;
    }
    if (Array.isArray(data)) {
      currentAnnouncements = data as AnnouncementRow[];
      paginationState.hasMoreAnnouncements = data.length === ANNOUNCEMENTS_PAGE_SIZE;
      emitAnnouncements();
      emitPagination();
      const ids = currentAnnouncements.map((r) => r.author_id || '').filter(Boolean);
      ensureProfilesLoaded(ids).then((changed) => changed && emitAnnouncements());
    }
  };

  const emitCalendarEvents = () => {
    if (!active) return;
    const calendar = currentEventRows.map((r) =>
      mapEventRowToCalendarEvent(r, latestUsersMap)
    );
    calendar.sort((a, b) => a.date.localeCompare(b.date));
    writeCachedCalendarEvents(uid, calendar);
    handlers.onCalendarEvents(calendar);
  };

  const refreshCalendarEvents = async () => {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(EVENTS_PAGE_SIZE);
    if (!active) return;
    if (error) {
      reportError(`Unable to load calendar events: ${error.message}`, 'calendar');
      return;
    }
    if (Array.isArray(data)) {
      currentEventRows = data as EventRow[];
      paginationState.hasMoreCalendarEvents = data.length === EVENTS_PAGE_SIZE;
      emitCalendarEvents();
      emitPagination();
      ensureProfilesLoaded(currentEventRows.map((r) => r.created_by || '').filter(Boolean)).then(
        (changed) => changed && emitCalendarEvents()
      );
    }
  };

  const refreshResources = async () => {
    const { data, error } = await supabase
      .from('resources')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(RESOURCES_PAGE_SIZE);
    if (!active) return;
    if (error) {
      reportError(`Unable to load repository resources: ${error.message}`, 'library');
      return;
    }
    if (Array.isArray(data)) {
      currentResourceRows = data as ResourceRow[];
      paginationState.hasMoreResources = data.length === RESOURCES_PAGE_SIZE;
      handlers.onResources(currentResourceRows.map((r) => mapResourceRow(r, latestUsersMap)));
      emitPagination();
      const profileIds = currentResourceRows
        .flatMap((r) => [r.uploaded_by || '', r.reviewed_by || ''])
        .filter(Boolean);
      if (profileIds.length > 0) {
        void ensureProfilesLoaded(profileIds).then(
          (changed) =>
            changed &&
            handlers.onResources(
              currentResourceRows.map((r) => mapResourceRow(r, latestUsersMap))
            )
        );
      }
    }
  };

  const emitMarketplace = () => {
    if (!active) return;
    handlers.onMarketplace(
      currentMarketplaceRows.map((r) => mapMarketplaceRow(r, latestUsersMap))
    );
  };

  const refreshMarketplace = async () => {
    const { data, error } = await supabase
      .from('marketplace_listings')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(MARKETPLACE_PAGE_SIZE);
    if (!active) return;
    if (error) {
      reportError(`Unable to load marketplace listings: ${error.message}`, 'market');
      return;
    }
    if (Array.isArray(data)) {
      currentMarketplaceRows = data as MarketplaceRow[];
      paginationState.hasMoreMarketplace = data.length === MARKETPLACE_PAGE_SIZE;
      emitMarketplace();
      emitPagination();
      ensureProfilesLoaded(currentMarketplaceRows.map((r) => r.seller_id)).then(
        (changed) => changed && emitMarketplace()
      );
    }
  };

  const emitStatuses = () => {
    if (!active) return;
    handlers.onStatuses(currentStatusRows.map((r) => mapStatusRow(r, latestUsersMap)));
  };

  const refreshStatuses = async () => {
    const { data, error } = await supabase
      .from('statuses')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(STATUSES_PAGE_SIZE);
    if (!active) return;
    if (error) {
      reportError(`Unable to load campus statuses: ${error.message}`, 'statuses');
      return;
    }
    if (Array.isArray(data)) {
      currentStatusRows = data as StatusRow[];
      paginationState.hasMoreStatuses = data.length === STATUSES_PAGE_SIZE;
      emitStatuses();
      emitPagination();
      ensureProfilesLoaded(currentStatusRows.map((r) => r.user_id)).then(
        (changed) => changed && emitStatuses()
      );
    }
  };

  const emitRideErrands = () => {
    if (!active) return;
    handlers.onRideErrands(
      currentRideErrandRows.map((row) => mapRideErrandRow(row, latestUsersMap))
    );
  };

  const refreshRideErrands = async () => {
    const { data, error } = await supabase
      .from('rides_errands')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(RIDES_PAGE_SIZE);
    if (!active) return;
    if (error) {
      reportError(`Unable to load rides and errands: ${error.message}`, 'rides');
      return;
    }
    if (Array.isArray(data)) {
      currentRideErrandRows = data as RideErrandRow[];
      paginationState.hasMoreRideErrands = data.length === RIDES_PAGE_SIZE;
      emitRideErrands();
      emitPagination();
      ensureProfilesLoaded(currentRideErrandRows.map((r) => r.posted_by || '').filter(Boolean)).then(
        (changed) => changed && emitRideErrands()
      );
    }
  };

  const refreshConfessions = async () => {
    const page = async (columns: string) => {
      const res = await supabase
        .from('confessions')
        .select(columns)
        .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
        .order('created_at', { ascending: false })
        .limit(CONFESSIONS_PAGE_SIZE);
      return { data: (res.data ?? null) as ConfessionRow[] | null, error: res.error };
    };
    let read = await page(PUBLIC_CONFESSION_COLUMNS);
    if (read.error) {
      const alt = dropMissingSelectColumn(PUBLIC_CONFESSION_COLUMNS, read.error);
      if (alt) read = await page(alt);
    }
    const { data, error } = read;
    if (!active) return;
    if (error) {
      reportError(`Unable to load confessions: ${error.message}`, 'confessions');
      return;
    }
    if (Array.isArray(data)) {
      currentConfessionRows = data as ConfessionRow[];
      paginationState.hasMoreConfessions = data.length === CONFESSIONS_PAGE_SIZE;
      mapConfessionRowsWithUpvotes(currentConfessionRows).then((items) => {
        if (!active) return;
        handlers.onConfessions(items);
      });
      emitPagination();
    }
  };

  const refreshStarred = async () => {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .contains('starred_by', [uid])
      .order('created_at', { ascending: false })
      .limit(50);
    if (!active || !Array.isArray(data)) return;
    const rows = data as MessageRow[];
    await ensureProfilesLoaded(rows.map((r) => r.sender_id)).catch(() => undefined);
    if (!active) return;

    const starred: StarredMessage[] = rows.map((r) => {
      const msg = mapMessageRowToChatMessage(r, latestUsersMap);
      const chat = latestChatsMap.get(msg.chatId);
      return {
        messageId: msg.id,
        chatId: msg.chatId,
        chatName: chat?.name || 'GSU Chat',
        chatType: chat?.type || ('custom' as ChatType),
        senderId: msg.senderId,
        senderName: msg.senderName,
        senderRole: msg.senderRole,
        text: msg.text,
        messageType: msg.messageType || 'text',
        fileName: msg.fileName,
        eventTitle: msg.eventTitle,
        eventDate: msg.eventDate,
        pollQuestion: msg.pollQuestion,
        contactName: msg.contactName,
        messageCreatedAt: msg.createdAt,
        starredAt: msg.createdAt,
      };
    });
    handlers.onStarredMessages(starred);
  };

  const emitReports = () => {
    if (!active) return;
    handlers.onReports(
      currentReportRows.map((r) => mapReportRow(r, latestUsersMap, latestChatsMap))
    );
  };

  const refreshReports = async () => {
    if (!adminRole) {
      if (active) {
        currentReportRows = [];
        paginationState.hasMoreReports = false;
        handlers.onReports([]);
        emitPagination();
      }
      return;
    }
    const { data, error } = await supabase
      .from('message_reports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(REPORTS_PAGE_SIZE);
    if (!active) return;
    if (error) {
      reportError(`Unable to load moderation reports: ${error.message}`, 'reports');
      return;
    }
    if (Array.isArray(data)) {
      currentReportRows = data as MessageReportRow[];
      paginationState.hasMoreReports = data.length === REPORTS_PAGE_SIZE;
      emitReports();
      emitPagination();
      const ids = currentReportRows.flatMap((r) => [...(r.reported_user_id ? [r.reported_user_id] : []), r.reporter_id]);
      ensureProfilesLoaded(ids).then((changed) => changed && emitReports());
    }
  };

  const refreshIncomingCalls = async () => {
    const { data } = await supabase
      .from('calls')
      .select('*')
      .eq('receiver_id', uid)
      .order('created_at', { ascending: false })
      .limit(15);
    if (!active || !Array.isArray(data)) return;
    const rows = data as CallRow[];
    await ensureProfilesLoaded(rows.map((r) => r.caller_id)).catch(() => undefined);
    if (!active) return;
    handlers.onIncomingCalls(rows.map((r) => mapCallRowToVoiceCallSession(r, latestUsersMap)));
  };

  const loadMore = async (key: keyof WorkspacePaginationState): Promise<void> => {
    if (!active) return;
    const mergeById = <T extends { id: string }>(prev: T[], incoming: T[]): T[] => {
      const seen = new Set(prev.map((item) => item.id));
      const merged = [...prev];
      for (const item of incoming) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          merged.push(item);
        }
      }
      return merged;
    };

    if (key === 'hasMoreApprovedUsers') {
      const from = currentApprovedUsers.length;
      const { data, error } = await supabase
        .from('public_profiles')
        .select(PUBLIC_PROFILE_COLUMNS)
        .eq('status', 'approved')
        .order('full_name', { ascending: true })
        .range(from, from + USERS_PAGE_SIZE - 1);
      if (error) throw new Error(error.message);
      if (!active || !Array.isArray(data)) return;
      const nextUsers = (data as ProfileRow[]).map((r) => mapProfileRowToAppUser(r));
      absorbProfiles(nextUsers);
      const seen = new Set(currentApprovedUsers.map((u) => u.uid));
      currentApprovedUsers = [
        ...currentApprovedUsers,
        ...nextUsers.filter((u) => !seen.has(u.uid)),
      ];
      paginationState.hasMoreApprovedUsers = nextUsers.length === USERS_PAGE_SIZE;
      handlers.onApprovedUsers(currentApprovedUsers);
      emitPagination();
      return;
    }

    if (key === 'hasMorePendingUsers' && isReviewer) {
      const from = currentPendingUsers.length;
      const q = reviewQueue().range(from, from + PENDING_PAGE_SIZE - 1);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      if (!active || !Array.isArray(data)) return;
      const nextUsers = (data as ProfileRow[]).map((r) => mapProfileRowToAppUser(r));
      absorbProfiles(nextUsers);
      const seen = new Set(currentPendingUsers.map((u) => u.uid));
      currentPendingUsers = [
        ...currentPendingUsers,
        ...nextUsers.filter((u) => !seen.has(u.uid)),
      ];
      paginationState.hasMorePendingUsers = nextUsers.length === PENDING_PAGE_SIZE;
      handlers.onPendingUsers(currentPendingUsers);
      emitPagination();
      return;
    }

    if (key === 'hasMoreAllUsers' && adminRole) {
      const from = currentAllUsers.length;
      const { data, error } = await supabase
        .from('public_profiles')
        .select(PUBLIC_PROFILE_COLUMNS)
        .order('created_at', { ascending: false })
        .range(from, from + USERS_PAGE_SIZE - 1);
      if (error) throw new Error(error.message);
      if (!active || !Array.isArray(data)) return;
      const nextUsers = (data as ProfileRow[]).map((r) => mapProfileRowToAppUser(r));
      absorbProfiles(nextUsers);
      const seen = new Set(currentAllUsers.map((u) => u.uid));
      currentAllUsers = [
        ...currentAllUsers,
        ...nextUsers.filter((u) => !seen.has(u.uid)),
      ];
      paginationState.hasMoreAllUsers = nextUsers.length === USERS_PAGE_SIZE;
      handlers.onAllUsers(currentAllUsers);
      emitPagination();
      return;
    }

    if (key === 'hasMoreAnnouncements') {
      const from = currentAnnouncements.length;
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .range(from, from + ANNOUNCEMENTS_PAGE_SIZE - 1);
      if (error) throw new Error(error.message);
      if (!active || !Array.isArray(data)) return;
      const rows = data as AnnouncementRow[];
      currentAnnouncements = mergeById(currentAnnouncements, rows);
      paginationState.hasMoreAnnouncements = rows.length === ANNOUNCEMENTS_PAGE_SIZE;
      await ensureProfilesLoaded(rows.map((r) => r.author_id || '').filter(Boolean));
      emitAnnouncements();
      emitPagination();
      return;
    }

    if (key === 'hasMoreCalendarEvents') {
      const from = currentEventRows.length;
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .order('created_at', { ascending: false })
        .range(from, from + EVENTS_PAGE_SIZE - 1);
      if (error) throw new Error(error.message);
      if (!active || !Array.isArray(data)) return;
      const rows = data as EventRow[];
      currentEventRows = mergeById(currentEventRows, rows);
      paginationState.hasMoreCalendarEvents = rows.length === EVENTS_PAGE_SIZE;
      await ensureProfilesLoaded(rows.map((r) => r.created_by || '').filter(Boolean));
      emitCalendarEvents();
      emitPagination();
      return;
    }

    if (key === 'hasMoreResources') {
      const from = currentResourceRows.length;
      const { data, error } = await supabase
        .from('resources')
        .select('*')
        .order('created_at', { ascending: false })
        .range(from, from + RESOURCES_PAGE_SIZE - 1);
      if (error) throw new Error(error.message);
      if (!active || !Array.isArray(data)) return;
      const rows = data as ResourceRow[];
      currentResourceRows = mergeById(currentResourceRows, rows);
      paginationState.hasMoreResources = rows.length === RESOURCES_PAGE_SIZE;
      await ensureProfilesLoaded(
        rows.flatMap((r) => [r.uploaded_by || '', r.reviewed_by || '']).filter(Boolean)
      );
      handlers.onResources(currentResourceRows.map((r) => mapResourceRow(r, latestUsersMap)));
      emitPagination();
      return;
    }

    if (key === 'hasMoreMarketplace' && featureEnabled('marketplace')) {
      const from = currentMarketplaceRows.length;
      const { data, error } = await supabase
        .from('marketplace_listings')
        .select('*')
        .order('created_at', { ascending: false })
        .range(from, from + MARKETPLACE_PAGE_SIZE - 1);
      if (error) throw new Error(error.message);
      if (!active || !Array.isArray(data)) return;
      const rows = data as MarketplaceRow[];
      currentMarketplaceRows = mergeById(currentMarketplaceRows, rows);
      paginationState.hasMoreMarketplace = rows.length === MARKETPLACE_PAGE_SIZE;
      await ensureProfilesLoaded(rows.map((r) => r.seller_id));
      emitMarketplace();
      emitPagination();
      return;
    }

    if (key === 'hasMoreStatuses') {
      const from = currentStatusRows.length;
      const { data, error } = await supabase
        .from('statuses')
        .select('*')
        .order('created_at', { ascending: false })
        .range(from, from + STATUSES_PAGE_SIZE - 1);
      if (error) throw new Error(error.message);
      if (!active || !Array.isArray(data)) return;
      const rows = data as StatusRow[];
      currentStatusRows = mergeById(currentStatusRows, rows);
      paginationState.hasMoreStatuses = rows.length === STATUSES_PAGE_SIZE;
      await ensureProfilesLoaded(rows.map((r) => r.user_id));
      emitStatuses();
      emitPagination();
      return;
    }

    if (key === 'hasMoreRideErrands' && featureEnabled('rides_errands')) {
      const from = currentRideErrandRows.length;
      const { data, error } = await supabase
        .from('rides_errands')
        .select('*')
        .order('created_at', { ascending: false })
        .range(from, from + RIDES_PAGE_SIZE - 1);
      if (error) throw new Error(error.message);
      if (!active || !Array.isArray(data)) return;
      const rows = data as RideErrandRow[];
      currentRideErrandRows = mergeById(currentRideErrandRows, rows);
      paginationState.hasMoreRideErrands = rows.length === RIDES_PAGE_SIZE;
      await ensureProfilesLoaded(rows.map((r) => r.posted_by || '').filter(Boolean));
      emitRideErrands();
      emitPagination();
      return;
    }

    if (key === 'hasMoreConfessions' && LAUNCH_SCOPE.anonymousFeed) {
      const from = currentConfessionRows.length;
      const next = async (columns: string) => {
        const res = await supabase
          .from('confessions')
          .select(columns)
          .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
          .order('created_at', { ascending: false })
          .range(from, from + CONFESSIONS_PAGE_SIZE - 1);
        return { data: (res.data ?? null) as ConfessionRow[] | null, error: res.error };
      };
      let read = await next(PUBLIC_CONFESSION_COLUMNS);
      if (read.error) {
        const alt = dropMissingSelectColumn(PUBLIC_CONFESSION_COLUMNS, read.error);
        if (alt) read = await next(alt);
      }
      const { data, error } = read;
      if (error) throw new Error(error.message);
      if (!active || !Array.isArray(data)) return;
      const rows = data as ConfessionRow[];
      currentConfessionRows = mergeById(currentConfessionRows, rows);
      paginationState.hasMoreConfessions = rows.length === CONFESSIONS_PAGE_SIZE;
      const items = await mapConfessionRowsWithUpvotes(currentConfessionRows);
      if (!active) return;
      handlers.onConfessions(items);
      emitPagination();
      return;
    }

    if (key === 'hasMoreReports' && adminRole) {
      const from = currentReportRows.length;
      const { data, error } = await supabase
        .from('message_reports')
        .select('*')
        .order('created_at', { ascending: false })
        .range(from, from + REPORTS_PAGE_SIZE - 1);
      if (error) throw new Error(error.message);
      if (!active || !Array.isArray(data)) return;
      const rows = data as MessageReportRow[];
      currentReportRows = mergeById(currentReportRows, rows);
      paginationState.hasMoreReports = rows.length === REPORTS_PAGE_SIZE;
      await ensureProfilesLoaded(rows.flatMap((r) => [...(r.reported_user_id ? [r.reported_user_id] : []), r.reporter_id]));
      emitReports();
      emitPagination();
    }
  };

  const runAllInitial = () => {
    reportError(null);
    refreshProfiles()
      .then(() => {
        if (!active) return;
        refreshChatsImmediate()
          .then(() => {
            if (!active) return;
            void refreshStarred().catch(() => undefined);
            void refreshReports().catch(() => undefined);
            if (featureEnabled('voice_calls')) {
              void refreshIncomingCalls().catch(() => undefined);
            }
          })
          .catch(() => undefined);
        void refreshAnnouncements().catch(() => undefined);
        void refreshCalendarEvents().catch(() => undefined);
        void refreshResources().catch(() => undefined);
        if (featureEnabled('marketplace')) void refreshMarketplace().catch(() => undefined);
        void refreshStatuses().catch(() => undefined);
        if (featureEnabled('rides_errands')) void refreshRideErrands().catch(() => undefined);
        if (LAUNCH_SCOPE.anonymousFeed) void refreshConfessions().catch(() => undefined);
      })
      .catch(() => undefined);
  };

  hydrateCachedChats();
  // Keep the last-loaded Campus schedule and notices visible when the next
  // refresh fails (for example, opening Campus while offline).
  try {
    const cachedCampus = readCampusCache(uid);
    if (cachedCampus.calendarEvents.length > 0) handlers.onCalendarEvents(cachedCampus.calendarEvents);
    if (cachedCampus.announcements.length > 0) handlers.onAnnouncements(cachedCampus.announcements, 'cache');
  } catch {
    // A broken cache must never block the workspace from loading.
  }
  runAllInitial();

  const workspaceChannel = supabase
    .channel(`workspace:${uid}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'chat_members', filter: `user_id=eq.${uid}` },
      () => refreshChatsDebounced()
    )
    // A chat row can be created or renamed without a chat_members change for
    // this user (provisioned cohorts, admin edits), so watch the table itself
    // or the list stays stale until the next navigation.
    .on('postgres_changes', { event: '*', schema: 'public', table: 'chats' }, () =>
      refreshChatsDebounced()
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, () =>
      refreshAnnouncements()
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, () =>
      refreshCalendarEvents()
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'resources' }, () =>
      refreshResources()
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'marketplace_listings' }, () => {
      if (featureEnabled('marketplace')) refreshMarketplace();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'statuses' }, () =>
      refreshStatuses()
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'rides_errands' }, () => {
      if (featureEnabled('rides_errands')) refreshRideErrands();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'confessions' }, () => {
      if (LAUNCH_SCOPE.anonymousFeed) refreshConfessions();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'confession_upvotes' }, () => {
      if (LAUNCH_SCOPE.anonymousFeed) refreshConfessions();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'poll_votes' }, () => {
      if (LAUNCH_SCOPE.anonymousFeed) refreshConfessions();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'message_reports' }, () =>
      refreshReports()
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'calls', filter: `receiver_id=eq.${uid}` },
      () => {
        if (featureEnabled('voice_calls')) refreshIncomingCalls();
      }
    )
    .subscribe();

  const unsubSync = onSyncSignal(
    [
      'profiles',
      'chats',
      'chat_members',
      'chat_reads',
      'announcements',
      'events',
      'resources',
      'marketplace_listings',
      'statuses',
      'rides_errands',
      'confessions',
      'poll_votes',
      'starred',
      'reports',
      'calls',
      'messages',
    ],
    (_scopeId, table) => {
      switch (table) {
        case 'profiles':
          refreshProfiles();
          break;
        case 'chats':
        case 'chat_members':
          refreshChatsDebounced();
          break;
        case 'chat_reads':
          computeAndEmitChats();
          break;
        case 'announcements':
          refreshAnnouncements();
          break;
        case 'events':
          refreshCalendarEvents();
          break;
        case 'resources':
          refreshResources();
          break;
        case 'marketplace_listings':
          if (featureEnabled('marketplace')) refreshMarketplace();
          break;
        case 'statuses':
          refreshStatuses();
          break;
        case 'rides_errands':
          if (featureEnabled('rides_errands')) refreshRideErrands();
          break;
        case 'confessions':
        case 'poll_votes':
          if (LAUNCH_SCOPE.anonymousFeed) refreshConfessions();
          break;
        case 'starred':
          refreshStarred();
          break;
        case 'reports':
          refreshReports();
          break;
        case 'calls':
          if (featureEnabled('voice_calls')) refreshIncomingCalls();
          break;
        case 'messages':
          break;
        default:
          break;
      }
    }
  );

  return {
    unsubscribe: () => {
      active = false;
      if (chatDebounceTimer !== null) {
        window.clearTimeout(chatDebounceTimer);
        chatDebounceTimer = null;
      }
      if (forceChatsRefresh === forceRefreshChats) forceChatsRefresh = null;
      unsubSync();
      supabase.removeChannel(workspaceChannel);
      if (dmGroupMsgChannel) {
        supabase.removeChannel(dmGroupMsgChannel);
        dmGroupMsgChannel = null;
      }
    },
    refreshBroadcastChats: () => refreshChatsDebounced(),
    refreshCalendarEvents: () => {
      void refreshCalendarEvents().catch(() => undefined);
    },
    retryAll: () => runAllInitial(),
    loadMore,
  };
}

export function subscribeToChatRoom(
  chatId: string,
  currentUser: AppUser,
  userMap: Map<string, AppUser>,
  handlers: {
    onMessages: (msgs: ChatMessage[]) => void;
    onReadReceipts: (receipts: ChatReadReceipt[]) => void;
    onTypingStatuses: (typing: ChatTypingStatus[]) => void;
    onHasMoreOlder?: (hasMore: boolean) => void;
    /** Called only when the room's first load fails; later refreshes stay quiet. */
    onError?: (message: string) => void;
  }
): ChatRoomHandle {
  let active = true;
  const messageRowsMap = new Map<string, MessageRow>();
  const memberRowsMap = new Map<string, { last_read_at?: string | null; typing_at?: string | null }>();
  let oldestCreatedAt: string | null = null;
  let hasMoreOlder = false;
  let loadingOlder = false;

  const getSenderMap = (): Map<string, AppUser> => {
    if (profileCache.size === 0) return userMap;
    const merged = new Map<string, AppUser>(profileCache);
    userMap.forEach((u, id) => merged.set(id, u));
    return merged;
  };

  const emitMessagesFromMap = () => {
    if (!active) return;
    const sortedRows = Array.from(messageRowsMap.values()).sort((a, b) =>
      (a.created_at || '').localeCompare(b.created_at || '')
    );
    oldestCreatedAt = sortedRows[0]?.created_at || oldestCreatedAt;
    const mergedUsers = getSenderMap();
    const list = sortedRows.map((r) => mapMessageRowToChatMessage(r, mergedUsers));
    handlers.onMessages(list);
    handlers.onHasMoreOlder?.(hasMoreOlder);

    const unknownSenderIds = sortedRows
      .map((r) => r.sender_id)
      .filter((id) => id && !mergedUsers.has(id));
    if (unknownSenderIds.length > 0) {
      resolveProfilesByIds(unknownSenderIds)
        .then((resolved) => {
          if (active && Object.keys(resolved).length > 0) {
            const refreshedUsers = getSenderMap();
            const refreshedList = Array.from(messageRowsMap.values())
              .sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''))
              .map((r) => mapMessageRowToChatMessage(r, refreshedUsers));
            handlers.onMessages(refreshedList);
          }
        })
        .catch(() => undefined);
    }
  };

  const emitReadState = () => {
    if (!active) return;
    const mergedUsers = getSenderMap();
    const receipts: ChatReadReceipt[] = [];
    const typing: ChatTypingStatus[] = [];
    memberRowsMap.forEach((row, uid) => {
      const fullName = mergedUsers.get(uid)?.fullName || 'GSU Member';
      if (row.last_read_at) {
        const ms = Date.parse(row.last_read_at);
        if (Number.isFinite(ms)) {
          receipts.push({
            uid,
            fullName,
            lastReadAt: AppTimestamp.fromMillis(ms),
            updatedAt: AppTimestamp.fromMillis(ms),
          });
        }
      }
      if (uid !== currentUser.uid && row.typing_at) {
        const ms = Date.parse(row.typing_at);
        if (Number.isFinite(ms)) {
          typing.push({ uid, fullName, lastTypedAt: AppTimestamp.fromMillis(ms) });
        }
      }
    });
    handlers.onReadReceipts(receipts);
    handlers.onTypingStatuses(typing);
  };
  const emitReadReceipts = emitReadState;

  const loadLatestMessages = async (reportFailure = false) => {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('chat_id', chatId)
        .order('created_at', { ascending: false })
        .limit(CHAT_MESSAGES_PAGE_SIZE);

      if (!active) return;
      if (error) {
        console.warn('Error loading chat messages:', error.message);
        if (messageRowsMap.size === 0) {
          handlers.onMessages([]);
          handlers.onHasMoreOlder?.(false);
          if (reportFailure) handlers.onError?.('Could not load this conversation.');
        }
        return;
      }

      const rows = (data as MessageRow[]) || [];
      for (const row of rows) {
        messageRowsMap.set(row.id, row);
      }
      if (messageRowsMap.size <= CHAT_MESSAGES_PAGE_SIZE) {
        hasMoreOlder = rows.length === CHAT_MESSAGES_PAGE_SIZE;
      }
      emitMessagesFromMap();
    } catch (err) {
      if (!active) return;
      console.warn('Network error loading chat messages:', err);
      if (messageRowsMap.size === 0) {
        handlers.onMessages([]);
        handlers.onHasMoreOlder?.(false);
        if (reportFailure) handlers.onError?.('Could not load this conversation.');
      }
    }
  };

  const loadOlderMessages = async (): Promise<boolean> => {
    if (!active || loadingOlder || !hasMoreOlder || !oldestCreatedAt) return false;
    loadingOlder = true;
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('chat_id', chatId)
        .lt('created_at', oldestCreatedAt)
        .order('created_at', { ascending: false })
        .limit(CHAT_MESSAGES_PAGE_SIZE);
      if (error) throw new Error(error.message);
      if (!active || !Array.isArray(data)) return false;

      const rows = data as MessageRow[];
      hasMoreOlder = rows.length === CHAT_MESSAGES_PAGE_SIZE;
      for (const row of rows) {
        messageRowsMap.set(row.id, row);
      }
      emitMessagesFromMap();
      return rows.length > 0;
    } finally {
      loadingOlder = false;
    }
  };

  loadLatestMessages(true);
  emitReadReceipts();

  const dbChannel = supabase
    .channel(`room-db:${chatId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'messages', filter: `chat_id=eq.${chatId}` },
      (payload) => {
        if (!active) return;
        if (payload.eventType === 'DELETE') {
          const oldId = (payload.old as { id?: string } | null)?.id;
          if (oldId && messageRowsMap.delete(oldId)) {
            emitMessagesFromMap();
          } else {
            loadLatestMessages();
          }
          return;
        }
        const nextRow = payload.new as MessageRow | undefined;
        if (nextRow?.id) {
          messageRowsMap.set(nextRow.id, nextRow);
          emitMessagesFromMap();
        } else {
          loadLatestMessages();
        }
      }
    )
    .subscribe();

  // Receipts and typing come from the member rows themselves, so the actor is
  // the row's user_id, which the policy pins to the session.
  const loadReadState = async () => {
    const { data, error } = await supabase
      .from('chat_members')
      .select('user_id, last_read_at, typing_at')
      .eq('chat_id', chatId);
    if (!active) return;
    if (error) {
      console.warn('Could not load chat read state:', error.message);
      return;
    }
    memberRowsMap.clear();
    for (const row of (data || []) as Array<{
      user_id: string;
      last_read_at?: string | null;
      typing_at?: string | null;
    }>) {
      memberRowsMap.set(row.user_id, {
        last_read_at: row.last_read_at,
        typing_at: row.typing_at,
      });
    }
    emitReadState();
    const unknown = Array.from(memberRowsMap.keys()).filter((id) => !getSenderMap().has(id));
    if (unknown.length > 0) {
      resolveProfilesByIds(unknown)
        .then(() => {
          if (active) emitReadState();
        })
        .catch(() => undefined);
    }
  };

  const memberChannel = supabase
    .channel(`room-members:${chatId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'chat_members', filter: `chat_id=eq.${chatId}` },
      (payload) => {
        if (!active) return;
        if (payload.eventType === 'DELETE') {
          const oldId = (payload.old as { user_id?: string } | null)?.user_id;
          if (oldId && memberRowsMap.delete(oldId)) {
            emitReadState();
          } else {
            void loadReadState();
          }
          return;
        }
        const row = payload.new as
          | { user_id?: string; last_read_at?: string | null; typing_at?: string | null }
          | undefined;
        if (row?.user_id) {
          memberRowsMap.set(row.user_id, {
            last_read_at: row.last_read_at,
            typing_at: row.typing_at,
          });
          emitReadState();
        } else {
          void loadReadState();
        }
      }
    )
    .subscribe();

  void loadReadState();

  const syncUnsub = onSyncSignal(['messages', 'chat_reads'], (scopeId) => {
    if (!scopeId || scopeId === chatId) {
      loadLatestMessages();
      emitReadReceipts();
    }
  });

  // Back online: refresh the open thread without waiting for a tap.
  const refreshOnReconnect = () => {
    void loadLatestMessages(messageRowsMap.size === 0);
    void loadReadState();
  };
  window.addEventListener('online', refreshOnReconnect);

  return {
    unsubscribe: () => {
      active = false;
      syncUnsub();
      window.removeEventListener('online', refreshOnReconnect);
      supabase.removeChannel(dbChannel);
      supabase.removeChannel(memberChannel);
    },
    loadOlderMessages,
  };
}

export function subscribeToGroupMembers(
  chatId: string,
  userMap: Map<string, AppUser>,
  onMembers: (members: ChatMember[]) => void,
  onError?: (message: string) => void
): () => void {
  let active = true;

  const mapRows = (rows: ChatMemberRow[]): ChatMember[] =>
    rows.map((row) => {
      const u = userMap.get(row.user_id) || profileCache.get(row.user_id);
      return {
        uid: row.user_id,
        fullName: u?.fullName || 'GSU Member',
        idNumber: u?.idNumber || 'N/A',
        department: u?.department || 'General',
        level: u?.is_alumni ? 'Alumni' : u?.level || '100',
        role: u?.role || 'student',
        joinedAt: toAppTimestamp(row.joined_at),
      };
    });

  const load = async () => {
    try {
      const { data, error } = await supabase
        .from('chat_members')
        .select('*')
        .eq('chat_id', chatId)
        .limit(MAX_GROUP_MEMBERS);
      if (!active) return;
      if (error) throw error;
      if (!Array.isArray(data)) throw new Error('Could not load room members.');

      const rows = data as ChatMemberRow[];
      onMembers(mapRows(rows));

      const unknownIds = rows
        .map((r) => r.user_id)
        .filter((id) => id && !userMap.has(id) && !profileCache.has(id));
      if (unknownIds.length > 0) {
        resolveProfilesByIds(unknownIds)
          .then((resolved) => {
            if (active && Object.keys(resolved).length > 0) {
              onMembers(mapRows(rows));
            }
          })
          .catch(() => undefined);
      }
    } catch (err) {
      if (active) onError?.(err instanceof Error ? err.message : 'Could not load room members. Try again.');
    }
  };

  load();

  const ch = supabase
    .channel(`members:${chatId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'chat_members', filter: `chat_id=eq.${chatId}` },
      () => load()
    )
    .subscribe();

  const unsubSync = onSyncSignal(['chat_members'], () => load());

  return () => {
    active = false;
    unsubSync();
    supabase.removeChannel(ch);
  };
}

export function subscribeToVoiceCall(
  callId: string,
  currentUserUid: string,
  isCaller: boolean,
  handlers: {
    onCallUpdate: (session: VoiceCallSession) => void;
    onRemoteCandidate: (candidateId: string, candidateJson: string) => void;
  }
): () => void {
  let active = true;
  const remoteCandidateCol = isCaller ? 'receiver_candidates' : 'caller_candidates';

  const processCallRow = (row: CallRow) => {
    if (!active) return;
    const offerStr =
      typeof row.offer === 'string'
        ? row.offer
        : row.offer && typeof row.offer === 'object'
          ? JSON.stringify(row.offer)
          : undefined;
    const answerStr =
      typeof row.answer === 'string'
        ? row.answer
        : row.answer && typeof row.answer === 'object'
          ? JSON.stringify(row.answer)
          : undefined;

    handlers.onCallUpdate({
      id: row.id,
      callerId: row.caller_id,
      callerName: 'GSU Member',
      receiverId: row.receiver_id,
      receiverName: 'GSU Member',
      dmChatId: getCachedDmChatId(row.caller_id, row.receiver_id) || '',
      status: ((row.status as VoiceCallStatus) || 'ringing'),
      offer: offerStr,
      answer: answerStr,
      acceptedAt: toAppTimestamp(row.started_at),
      createdAt: toAppTimestamp(row.created_at),
      updatedAt: toAppTimestamp(row.ended_at || row.started_at || row.created_at),
    });

    const remoteCandidates = Array.isArray(row[remoteCandidateCol])
      ? (row[remoteCandidateCol] as { id?: string; senderId?: string; candidate?: string }[])
      : [];
    for (const item of remoteCandidates) {
      if (item?.id && item?.candidate && item.senderId !== currentUserUid) {
        handlers.onRemoteCandidate(item.id, item.candidate);
      }
    }
  };

  const loadCall = async () => {
    const { data } = await supabase.from('calls').select('*').eq('id', callId).maybeSingle();
    if (data) processCallRow(data as CallRow);
  };

  loadCall();

  const dbChannel = supabase
    .channel(`call-db:${callId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'calls', filter: `id=eq.${callId}` },
      (payload) => {
        if (payload.new) {
          processCallRow(payload.new as CallRow);
        } else {
          loadCall();
        }
      }
    )
    .subscribe();

  const rtcBroadcast = supabase
    .channel(`call-rtc:${callId}`, {
      config: { broadcast: { self: false } },
    })
    .on('broadcast', { event: 'ice_candidate' }, (msg) => {
      if (!active) return;
      const p = (msg.payload || {}) as {
        id?: string;
        role?: 'caller' | 'receiver';
        senderId?: string;
        candidate?: string;
      };
      if (p.id && p.candidate && p.senderId !== currentUserUid) {
        handlers.onRemoteCandidate(p.id, p.candidate);
      }
    })
    .on('broadcast', { event: 'call_update' }, () => {
      loadCall();
    })
    .subscribe();

  activeCallBroadcastChannels.set(callId, rtcBroadcast);

  const unsubSync = onSyncSignal(['calls'], (scopeId) => {
    if (!scopeId || scopeId === callId) loadCall();
  });

  return () => {
    active = false;
    unsubSync();
    activeCallBroadcastChannels.delete(callId);
    supabase.removeChannel(dbChannel);
    supabase.removeChannel(rtcBroadcast);
  };
}

/* ------------------------------------------------------------------ deals
 *
 * Design p.89's deal tile (The Door Book, chapter 04) and the page it opens,
 * p.626. `sponsored_posts` is dark at launch, so this read runs only behind the
 * switch in the interface — but it still has to survive a project that has not
 * applied 20261349, which is why a missing `deals` table is an empty list here
 * rather than an error: Home is one screen, and a feature nobody has turned on
 * yet must not be able to break it. The same argument is why `text_style` sits in
 * OPTIONAL_CONFESSION_COLUMNS two hundred lines up.
 *
 * Reads are filtered by RLS (`status = 'live' and valid_until > now()`), so this
 * function deliberately does not re-filter on the client: a second copy of the
 * rule in TypeScript is a rule that drifts.
 */

interface DealRow {
  id: string;
  partner: string;
  partner_slug: string;
  partner_verified: boolean;
  title: string;
  category: string;
  discount: string;
  blurb: string | null;
  terms: string | null;
  image_url: string | null;
  hours: string | null;
  distance_m: number | null;
  location_text: string | null;
  maps_url: string | null;
  qr_root: string;
  valid_until: string;
}

const DEAL_SELECT = [
  'id', 'partner', 'partner_slug', 'partner_verified', 'title', 'category', 'discount',
  'blurb', 'terms', 'image_url', 'hours', 'distance_m', 'location_text', 'maps_url',
  'qr_root', 'valid_until',
].join(',');

const DEAL_CATEGORIES: DealCategory[] = ['food', 'print', 'transport', 'data', 'retail', 'services'];

function mapDealRow(row: DealRow): Deal {
  return {
    id: row.id,
    partner: row.partner || 'Partner',
    partnerSlug: row.partner_slug,
    partnerVerified: Boolean(row.partner_verified),
    title: row.title,
    // Anything the CHECK constraint no longer knows about draws as 'food', the
    // category the tile's icon and label were designed for. It is never sent back.
    category: (DEAL_CATEGORIES as string[]).includes(row.category) ? (row.category as DealCategory) : 'food',
    discount: row.discount,
    blurb: row.blurb ?? '',
    terms: row.terms ?? '',
    imageUrl: row.image_url ?? '',
    hours: row.hours ?? '',
    distanceM: Number.isFinite(Number(row.distance_m)) && row.distance_m !== null ? Number(row.distance_m) : null,
    locationText: row.location_text ?? '',
    mapsUrl: row.maps_url ?? '',
    qrRoot: row.qr_root,
    validUntil: toAppTimestamp(row.valid_until),
  };
}

export async function fetchDeals(): Promise<Deal[]> {
  const { data, error } = await supabase
    .from('deals')
    .select(DEAL_SELECT)
    .order('valid_until', { ascending: true })
    .limit(20);

  if (error) {
    // 42P01 / PGRST205: the table is not there yet. Not a failure the student can
    // act on, and not one worth a toast: there is simply no deal to show.
    if (/deals|does not exist|Could not find the table/i.test(error.message)) return [];
    throw new Error(error.message);
  }
  return ((data ?? []) as unknown as DealRow[]).map(mapDealRow);
}

/**
 * The student's current redemption code. `deal_code` returns the code it already
 * issued unless that one has expired, so calling this again on a re-render or a
 * failed countdown is safe — it cannot invalidate the code in the student's hand.
 */
export async function issueDealCode(dealId: string): Promise<DealCode> {
  const { data, error } = await supabase.rpc('deal_code', { p_deal: dealId });
  if (error) throw new Error(error.message);
  const row = Array.isArray(data) ? data[0] : data;
  const expiresAt = row?.expires_at ? toAppTimestamp(String(row.expires_at)) : null;
  if (!row?.code || !expiresAt) throw new Error('No redemption code came back for that deal.');
  return {
    dealId: String(row.deal_id ?? dealId),
    code: String(row.code),
    qrValue: String(row.qr_value ?? ''),
    expiresAt,
  };
}

/** Writes to phase1_private.deal_reports through a definer function. */
export async function reportDeal(dealId: string, reason: DealReportReason): Promise<void> {
  const { error } = await supabase.rpc('report_deal', { p_deal: dealId, p_reason: reason });
  if (error) throw new Error(error.message);
}

// Kept as a re-export so existing imports keep working; the implementation
// lives in entryConfig.ts so the entry chunk does not drag the workspace in.
export { fetchEntryConfig, fetchSessionEndYear, type EntryConfig } from './entryConfig';
