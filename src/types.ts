export class AppTimestamp {
  private readonly ms: number;

  constructor(ms: number) {
    this.ms = Number.isFinite(ms) ? ms : Date.now();
  }

  toMillis(): number {
    return this.ms;
  }

  toDate(): Date {
    return new Date(this.ms);
  }

  toISOString(): string {
    return new Date(this.ms).toISOString();
  }

  static now(): AppTimestamp {
    return new AppTimestamp(Date.now());
  }

  static fromMillis(ms: number): AppTimestamp {
    return new AppTimestamp(ms);
  }

  static fromDate(date: Date): AppTimestamp {
    return new AppTimestamp(date.getTime());
  }

  static fromISO(iso: string): AppTimestamp | null {
    if (!iso) return null;
    const parsed = Date.parse(iso);
    if (!Number.isFinite(parsed)) return null;
    return new AppTimestamp(parsed);
  }
}

export type Timestamp = AppTimestamp;

export function toAppTimestamp(
  value?: string | number | Date | AppTimestamp | { toMillis?: () => number } | null
): AppTimestamp | null {
  if (value === null || value === undefined) return null;
  if (value instanceof AppTimestamp) return value;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? new AppTimestamp(value) : null;
  }
  if (value instanceof Date) {
    return Number.isFinite(value.getTime()) ? new AppTimestamp(value.getTime()) : null;
  }
  if (typeof value === 'string') {
    return AppTimestamp.fromISO(value);
  }
  if (typeof value === 'object' && typeof value.toMillis === 'function') {
    return new AppTimestamp(value.toMillis());
  }
  return null;
}

export function toMillis(
  value?: string | number | Date | AppTimestamp | { toMillis?: () => number } | null,
  fallback: number = 0
): number {
  const ts = toAppTimestamp(value);
  return ts ? ts.toMillis() : fallback;
}

export const USER_ROLES = [
  'founder',
  'faculty_admin',
  'dept_admin',
  'class_rep',
  'lecturer',
  'student',
  'alumni',
] as const;

/** Canonical application role. It intentionally preserves every live DB role. */
export type UserRole = (typeof USER_ROLES)[number];

/** Old values may still exist in cached envelopes or pre-migration rows. */
export type LegacyUserRole = 'admin' | 'classRep' | 'deptHelper' | 'staff' | 'dept_helper';
export type DbUserRole = UserRole | LegacyUserRole;

/** Roles an administrator may assign. Founder is server-owned; alumni is lifecycle-derived. */
export const ASSIGNABLE_USER_ROLES: readonly UserRole[] = [
  'faculty_admin',
  'dept_admin',
  'class_rep',
  'lecturer',
  'student',
] as const;
export type RequestedRole = 'student' | 'lecturer';
export type UserStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type AccountLifecycleStatus = 'active' | 'alumni' | 'verify_pending' | 'expired' | 'no_profile';
export interface MyAccountStatus {
  status: AccountLifecycleStatus;
  is_alumni: boolean;
  is_exempt: boolean;
  verify_deadline: string | null;
  alumni_verified_at: string | null;
  expires_at: string | null;
}
export type AccountType = 'student' | 'staff';
/** Cohort label for a graduate applicant, e.g. "Class of 2026". */
export type GraduateLevel = `Class of ${number}`;
export type AcademicLevel =
  | '100'
  | '200'
  | '300'
  | '400'
  | '500'
  | '600'
  | 'Staff'
  | GraduateLevel;
export type ChatType = 'general' | 'department' | 'custom' | 'dm';
export type CustomGroupScope = 'all' | 'department' | 'deptLevel' | 'invited';
export type ReportReason =
  | 'Spam'
  | 'Harassment'
  | 'Misinformation'
  | 'Inappropriate Content'
  | 'Other';

export function normalizeUserRole(role?: string | null): UserRole | null {
  const normalized = (role || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  switch (normalized) {
    case 'founder':
    case 'owner':
      return 'founder';
    case 'faculty_admin':
    case 'facultyadmin':
    case 'admin':
      return 'faculty_admin';
    case 'dept_admin':
    case 'deptadmin':
    case 'dept_helper':
    case 'depthelper':
      return 'dept_admin';
    case 'class_rep':
    case 'classrep':
      return 'class_rep';
    case 'staff':
    case 'lecturer':
      return 'lecturer';
    case 'alumni':
      return 'alumni';
    case 'student':
      return 'student';
    default:
      return null;
  }
}

/**
 * Convert database and legacy role values into the canonical app role without
 * flattening Founder, Faculty Admin, Department Admin, Alumni, or Class Rep.
 */
export function dbRoleToAppRole(role?: string | null): UserRole {
  return normalizeUserRole(role) || 'student';
}

export function appRoleToDbRole(role: UserRole | LegacyUserRole): UserRole {
  return normalizeUserRole(role) || 'student';
}

export function roleForUser(user?: Pick<AppUser, 'role' | 'dbRole'> | null): UserRole {
  return dbRoleToAppRole(user?.dbRole || user?.role);
}

/** Founder and Faculty Admin replace the old flattened `admin` app role. */
export function isAdminRole(role?: string | null): boolean {
  const canonical = normalizeUserRole(role);
  return canonical === 'founder' || canonical === 'faculty_admin';
}

export function isAdminUser(user?: Pick<AppUser, 'role' | 'dbRole'> | null): boolean {
  const role = roleForUser(user);
  return role === 'founder' || role === 'faculty_admin';
}

export function isApproverRole(role?: string | null): boolean {
  const canonical = normalizeUserRole(role);
  return (
    canonical === 'founder' ||
    canonical === 'faculty_admin' ||
    canonical === 'dept_admin' ||
    canonical === 'class_rep'
  );
}

export function isNoticePublisherRole(role?: string | null): boolean {
  const canonical = normalizeUserRole(role);
  return Boolean(canonical && !['student', 'alumni'].includes(canonical));
}

export function isContentModeratorRole(role?: string | null): boolean {
  const canonical = normalizeUserRole(role);
  return Boolean(
    canonical &&
      ['founder', 'faculty_admin', 'dept_admin', 'class_rep', 'lecturer'].includes(canonical)
  );
}

export function canViewMemberIdNumber(
  viewer: Pick<AppUser, 'uid' | 'role' | 'dbRole'>,
  targetUid?: string | null
): boolean {
  if (targetUid && viewer.uid === targetUid) return true;
  return isApproverRole(roleForUser(viewer));
}

export type AppTheme = 'light' | 'dark';

export interface AppUser {
  invited?: boolean;
  proofMethod?: string;
  proofDetail?: string;
  lastReminderAt?: Timestamp | null;
  uid: string;
  fullName: string;
  idNumber: string;
  idNumberNormalized: string;
  accountType: AccountType;
  faculty?: string | null;
  /** Age band from the date of birth, set by the database. Used for under-18 locks. */
  ageBand?: 'under16' | '16-17' | '18-24' | '25+' | null;
  department: string;
  level: AcademicLevel;
  grad_year?: number | null;
  /** Raw database role retained for compatibility checks and exact writes. */
  dbRole?: DbUserRole;
  /** Canonical role; unlike the legacy model this never flattens Founder/Admin tiers. */
  role: UserRole;
  /** Live grant-only roles (moderator, office staff, ...) resolved from role_grants. */
  grants?: string[];
  requestedRole?: RequestedRole;
  email?: string;
  status: UserStatus;
  rejectionReason?: string;
  idCardPath?: string;
  blockedUsers?: string[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  lastSeen?: Timestamp | null;
  pinnedChatIds?: string[];
  photoURL?: string;
  avatarId?: string;
  studyCourses?: string[];
  studySpot?: string;
  studyBio?: string;
  is_alumni?: boolean;
  is_exempt?: boolean;
  verify_deadline?: string | null;
  alumni_verified_at?: string | null;
  expires_at?: string | null;
}

export type UserProfile = AppUser;

export type VoiceCallStatus = 'ringing' | 'accepted' | 'declined' | 'ended' | 'missed';
export type CallLogOutcome = 'completed' | 'missed' | 'declined' | 'cancelled';

export interface VoiceCallSession {
  id: string;
  callerId: string;
  callerName: string;
  callerAvatar?: string;
  callerDepartment?: string;
  receiverId: string;
  receiverName: string;
  receiverAvatar?: string;
  receiverDepartment?: string;
  dmChatId: string;
  status: VoiceCallStatus;
  offer?: string;
  answer?: string;
  acceptedAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AuthConfig {
  allowedEmailDomain: string;
  updatedAt?: Timestamp | null;
}

export type RadarStatusType =
  | 'lecturer_in_class'
  | 'venue_changed'
  | 'class_cancelled'
  | 'attendance_ongoing'
  | 'exam_countdown';

export const RADAR_STATUS_LABELS: Record<RadarStatusType, string> = {
  lecturer_in_class: 'Lecturer is in class',
  venue_changed: 'Venue changed',
  class_cancelled: 'Class Cancelled',
  attendance_ongoing: 'Attendance ongoing',
  exam_countdown: 'Exam Countdown',
};

export interface ChatThread {
  id: string;
  /** Raw server group type, retained for display only; not an authorization flag. */
  sourceGroupType?: string;
  type: ChatType;
  name: string;
  department: string;
  level: string;
  accessKey?: string;
  createdBy?: string;
  participantIds: string[];
  /**
   * True when the signed-in user has a chat_members row for this thread.
   * Group chats carry no participantIds, so membership is the only way to tell
   * a channel you belong to from one that merely exists.
   */
  isMember?: boolean;
  /**
   * Graduation year a cohort room belongs to. A "level" chat is keyed by this,
   * not by level, so the level shown to the reader is derived from it each
   * session rather than frozen at creation.
   */
  gradYear?: number | null;
  lastMessageText: string;
  lastMessageSender: string;
  lastMessageAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  pinnedMessageId?: string;
  pinnedMessageText?: string;
  pinnedMessageSender?: string;
  pinnedBy?: string;
  pinnedByName?: string;
  pinnedAt?: Timestamp | null;
  radarStatus?: RadarStatusType;
  radarCourseCode?: string;
  radarVenue?: string;
  radarNote?: string;
  radarExamTitle?: string;
  radarExamAt?: string;
  radarUpdatedBy?: string;
  radarUpdatedByName?: string;
  radarUpdatedByRole?: UserRole;
  radarUpdatedAt?: Timestamp | null;
}

export interface ChatMember {
  uid: string;
  fullName: string;
  idNumber: string;
  department: string;
  level: string;
  role: UserRole;
  joinedAt?: Timestamp | null;
}

export interface JoinedGroup {
  chatId: string;
  name: string;
  addedBy: string;
  joinedAt?: Timestamp | null;
}

export interface ChatRead {
  chatId: string;
  lastReadAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ChatReadReceipt {
  uid: string;
  fullName: string;
  lastReadAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ChatTypingStatus {
  uid: string;
  fullName: string;
  lastTypedAt?: Timestamp | null;
}

export type MessageType =
  | 'text'
  | 'voice'
  | 'poll'
  | 'image'
  | 'document'
  | 'event'
  | 'contact'
  | 'call';

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  createdAt?: Timestamp | null;
  reactions?: Record<string, string>;
  messageType?: MessageType;
  audioData?: string;
  audioDurationSec?: number;
  pollQuestion?: string;
  pollOptions?: string[];
  pollVotes?: Record<string, number>;
  mediaData?: string;
  fileName?: string;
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
  contactRole?: UserRole;
  callOutcome?: CallLogOutcome;
  callDurationSec?: number;
  replyToMessageId?: string;
  replyToSenderName?: string;
  replyToSnippet?: string;
  replyToMessageType?: MessageType;
  /** Set when this bubble carries someone else's message (WhatsApp/Telegram). */
  isForwarded?: boolean;
  /** Who wrote it originally, so the credit survives the hop. */
  forwardedFromName?: string;
  editedAt?: Timestamp | null;
  deletedAt?: Timestamp | null;
  deletedBy?: string;
  deletedByName?: string;
  isViewOnce?: boolean;
  viewOnceOpenedAt?: Timestamp | null;
  viewOnceOpenedBy?: string;
}

export interface ReplyTarget {
  messageId: string;
  senderName: string;
  snippet: string;
  messageType: MessageType;
}

export interface StarredMessage {
  messageId: string;
  chatId: string;
  chatName: string;
  chatType: ChatType;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  messageType: MessageType;
  fileName?: string;
  eventTitle?: string;
  eventDate?: string;
  pollQuestion?: string;
  contactName?: string;
  messageCreatedAt?: Timestamp | null;
  starredAt?: Timestamp | null;
}

export type AnnouncementAudience = 'school' | 'faculty' | 'department' | 'level';

export const ANNOUNCEMENT_AUDIENCE_LABELS: Record<AnnouncementAudience, string> = {
  school: 'School-wide',
  faculty: 'My faculty',
  department: 'My department',
  level: 'My level',
};

export interface Announcement {
  id: string;
  title: string;
  body: string;
  scope: string;
  /** Who the notice is addressed to. Every student sees all four tiers. */
  audienceKind?: AnnouncementAudience;
  audienceValue?: string | null;
  /** Shared scope columns, identical to AcademicResource. */
  scopeTier?: ScopeTier;
  targetFaculty?: string | null;
  targetDepartment?: string | null;
  targetLevel?: string | null;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  createdAt?: Timestamp | null;
  /** Notices stop showing after this; the row is kept. */
  expiresAt?: Timestamp | null;
  /** One optional attachment: a photo or a PDF. */
  mediaUrl?: string | null;
  mediaType?: 'image' | 'pdf' | null;
  /** Notices above a poster's direct scope wait for a reviewer. */
  status?: 'pending' | 'approved' | 'declined';
  approvalStatus?: ScopedApprovalStatus;
  reviewedBy?: string | null;
  reviewedByName?: string | null;
  reviewedByRole?: string | null;
  reviewedAt?: Timestamp | null;
  rejectionReason?: string | null;
  decidedByName?: string | null;
  decidedByRole?: string | null;
  decidedAt?: Timestamp | null;
  declineReason?: string | null;
}

export type ScopeTier = 'global' | 'faculty' | 'department' | 'level';
export type ScopedApprovalStatus = 'approved' | 'pending' | 'rejected';

export interface ModerationReport {
  targetKind?: 'message' | 'member' | 'conversation';
  id: string;
  chatId: string;
  chatName: string;
  messageId: string | null;
  messageText: string;
  reportedUserId: string | null;
  reportedUserName: string;
  reporterId: string;
  reporterName: string;
  reason: ReportReason | 'Spam or scam' | 'Harassment or bullying' | 'Inappropriate content' | 'Something else';
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  resolutionAction: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DepartmentItem {
  id: string;
  name: string;
  faculty: string;
  durationYears?: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type ResourceCategory =
  | 'Past Questions'
  | 'Lecture Handout'
  | 'Lab Manual'
  | 'Lecture Notes'
  | 'Study Guide';

export type ResourceLevel = '100' | '200' | '300' | '400' | '500' | 'General';

export interface AcademicResource {
  id: string;
  title: string;
  description: string;
  category: ResourceCategory;
  faculty: string;
  department: string;
  level: ResourceLevel;
  courseCode: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  fileData: string;
  downloadCount: number;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  /** Exact same scope + review fields as announcements. */
  scopeTier?: ScopeTier;
  targetFaculty?: string | null;
  targetDepartment?: string | null;
  targetLevel?: string | null;
  approvalStatus?: ScopedApprovalStatus;
  reviewedBy?: string | null;
  reviewedByName?: string | null;
  reviewedByRole?: string | null;
  reviewedAt?: Timestamp | null;
  rejectionReason?: string | null;
}

export type MarketplaceCategory =
  | 'Textbooks'
  | 'Calculators'
  | 'Solar Kits'
  | 'Electronics'
  | 'Lodge / Accommodation'
  | 'Other';

export type MarketplaceListingType = 'Sell' | 'Swap' | 'Vacancy';

export type MarketplaceCondition =
  | 'Brand New'
  | 'Like New'
  | 'Fairly Used'
  | 'Available';

export type MarketplaceStatus = 'available' | 'sold';

export interface MarketplaceListing {
  id: string;
  title: string;
  description: string;
  category: MarketplaceCategory;
  listingType: MarketplaceListingType;
  priceNaira: number;
  condition: MarketplaceCondition;
  location: string;
  imageData?: string;
  status: MarketplaceStatus;
  sellerId: string;
  sellerName: string;
  sellerDepartment: string;
  sellerLevel: string;
  sellerRole: UserRole;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

/* Design p.89's deal tile and p.626's deal page (The Door Book, chapter 04/21).
 *
 * The row is a published offer from a business near campus. `qrRoot` is stored
 * rather than built in the client because the partner app is told to expect that
 * exact address, and the code is appended to it by the server when a student asks
 * for one. `validUntil` is the only expiry there is: a deal past it reads as
 * nothing, so `Deal` never carries a status — a student cannot be holding a live
 * deal that the database has already closed.
 *
 * `code`, `qrValue` and `expiresAt` are NOT on this type. They come from
 * `issueDealCode()`, they belong to one student, and putting them on the shared
 * card would invite a second read path that thinks codes are public. */
export type DealCategory = 'food' | 'print' | 'transport' | 'data' | 'retail' | 'services';

export interface Deal {
  id: string;
  partner: string;
  partnerSlug: string;
  partnerVerified: boolean;
  title: string;
  category: DealCategory;
  /** What the student gets, in the partner's own words: '15% off', 'Free delivery'. */
  discount: string;
  blurb: string;
  terms: string;
  imageUrl: string;
  /** Opening hours line, exactly as the partner wrote it: 'open until 9 PM'. */
  hours: string;
  distanceM: number | null;
  locationText: string;
  mapsUrl: string;
  qrRoot: string;
  /** The database column is NOT NULL; null here means the row arrived unreadable. */
  validUntil: Timestamp | null;
}

/** A code handed to one student for one deal. `expiresAt` is the server's clock. */
export interface DealCode {
  dealId: string;
  code: string;
  qrValue: string;
  /** Never null: the service refuses a response without it. */
  expiresAt: Timestamp;
}

export type DealReportReason = 'expired' | 'refused' | 'misleading' | 'location' | 'other';

export type CalendarEventType = 'exam' | 'seminar' | 'deadline' | 'campus_event';
export type CalendarLevel = 'All' | '100' | '200' | '300' | '400' | '500';

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  eventType: CalendarEventType;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  venue: string;
  courseCode: string;
  department: string;
  level: CalendarLevel;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  /** Personal timetable/study block from list_personal_schedule (id = personal:…). */
  personal?: boolean;
  /** Signed-in user tapped RSVP / Going on this event. */
  rsvpGoing?: boolean;
}

export type StatusType = 'text' | 'image';

export interface CampusStatus {
  id: string;
  authorId: string;
  authorName: string;
  authorDepartment: string;
  authorLevel: string;
  authorRole: UserRole;
  type: StatusType;
  text: string;
  bgColor?: string;
  imageData?: string;
  viewedBy: Record<string, boolean>;
  createdAt?: Timestamp | null;
}

export type RideErrandType = 'ride' | 'errand';
export type RideErrandStatus = 'open' | 'fulfilled';

export interface RideErrandPost {
  id: string;
  postType: RideErrandType;
  title: string;
  details: string;
  origin: string;
  destination: string;
  departureTime: string;
  seatsOrSlots: number;
  costSplitNaira: number;
  status: RideErrandStatus;
  authorId: string;
  authorName: string;
  authorDepartment: string;
  authorLevel: string;
  authorRole: UserRole;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type ConfessionCategory =
  | 'Confession'
  | 'Campus Gist'
  | 'Lecture Hall'
  | 'Off-Campus (Tumfure)'
  | 'Shoutout';

export type ConfessionStatus = 'pending' | 'approved' | 'rejected' | 'hidden' | 'removed';

/**
 * Who a Pulse post is addressed to. The prototype's composer offers
 * Everyone · My dept · My class; the choice is stamped on the post and the
 * feed honours it, so 'My class' really is narrower than 'Everyone'.
 */
export type PostAudience = 'everyone' | 'dept' | 'class';

export interface CampusConfession {
  id: string;
  category: ConfessionCategory;
  text: string;
  /** Defaults to 'everyone' for posts written before audiences existed. */
  audience?: PostAudience;
  status: ConfessionStatus;
  upvoteCount: number;
  upvotedByMe: boolean;
  /** How the author chose to appear on this post. */
  postAs?: 'anonymous' | 'named';
  authorName?: string | null;
  /** Stamped from profiles on named posts only; always null on whispers. */
  authorDepartment?: string | null;
  /** The author's account key, present only on a post published as named — and
      only for readers of the public feed read. `author_id` itself is never
      selected (an anonymous row still carries one: the column is filled at insert
      for every post and anonymity is a property of what is shown), so
      20261347 derives this from `post_as` inside the row. Block (design p.83)
      needs it: without a key there is no person to block, only a name. */
  authorId?: string | null;
  /** Rows 93/94 (migration 20261344): the post this one reproduces — a quote with
      `text` as the student's own words, or a plain reshare with an empty `text`. */
  parentId?: string | null;
  /** Server-backed poll (20261244) with per-option tallies and own vote. */
  poll?: import('./lib/postPolls').PostPoll | null;
  moderatedBy?: string;
  /** One optional picture attached to a write-up. */
  mediaUrl?: string | null;
  /** Row 088: a feed card can carry a voice note as its own media, so the column's 'voice' has
   *  to survive the read; every other value stays collapsed to null exactly as before. */
  mediaType?: 'image' | 'voice' | null;
  /** Row 88 (migration 20261348): the post's body is drawn as a large-type colour card.
      NULL is the ordinary card, which is every post written before that migration. */
  textStyle?: TextCardStyle | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  /** Feed posts leave the feed after 7 days but stay on the author's profile. */
  expiresAt?: Timestamp | null;
  /** Owner settings (migration 20261343). They travel on `my_confessions` only:
      a reader is not told that the post they are looking at is pinned or has
      comments off, because the flag itself is not secret but who set it is. */
  pinnedAt?: Timestamp | null;
  archivedAt?: Timestamp | null;
  commentsLocked?: boolean;
  /** Soft delete (row 98). Set on the row, not the status: 20261343's
      `confessions_status_check` has no deleted value, and a post can be deleted
      while it is still pending review. */
  deletedAt?: Timestamp | null;
  /** The account that deleted it, derived by the trigger from auth.uid(). */
  deletedBy?: string | null;
}

/** The six names 20261348 allows in `confessions.text_style`. The gradient each one
    paints lives in the component, so retuning a colour is a CSS change and not a
    migration. */
export type TextCardStyle = 'violet' | 'rose' | 'amber' | 'green' | 'blue' | 'ink';

export interface Moment {
  authorPhotoURL?: string;
  authorAvatarId?: string;
  id: string;
  authorId: string;
  authorName: string;
  mediaUrl: string;
  posterUrl?: string | null;
  durationSeconds: number;
  createdAt?: Timestamp | null;
  expiresAt?: Timestamp | null;
}

export const MOMENT_MAX_SECONDS = 60;

export const CONFESSION_CATEGORIES: ConfessionCategory[] = [
  'Confession',
  'Campus Gist',
  'Lecture Hall',
  'Off-Campus (Tumfure)',
  'Shoutout',
];

export type GsuGradeLetter = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export const GSU_GRADE_POINTS: Record<GsuGradeLetter, number> = {
  A: 5,
  B: 4,
  C: 3,
  D: 2,
  E: 1,
  F: 0,
};

export interface GpaCourseEntry {
  id: string;
  code: string;
  units: number;
  grade: GsuGradeLetter;
}

export const STATUS_TTL_MS = 24 * 60 * 60 * 1000;
export const MAX_STATUS_IMAGE_BYTES = 10 * 1024 * 1024;
export const STATUS_BG_COLORS: { hex: string; label: string }[] = [
  { hex: '#047857', label: 'GSU Emerald' },
  { hex: '#0f172a', label: 'Midnight Slate' },
  { hex: '#1d4ed8', label: 'Academic Blue' },
  { hex: '#7c3aed', label: 'Royal Violet' },
  { hex: '#be123c', label: 'Crimson' },
  { hex: '#b45309', label: 'Savannah Amber' },
];

export const GSU_FACULTIES: string[] = [
  'Science',
  'Arts & Social Sciences',
  'Management Sciences',
  'Education',
  'Environmental Sciences',
  'Law',
  'Agriculture',
  'Pharmaceutical Sciences',
  'Basic Medical Sciences',
  'Clinical Sciences',
];

export const DEFAULT_GSU_DEPARTMENTS: { name: string; faculty: string; durationYears: number }[] = [
  // Faculty of Agriculture (7)
  { name: 'Agricultural Economics', faculty: 'Agriculture', durationYears: 5 },
  { name: 'Agricultural Extension', faculty: 'Agriculture', durationYears: 5 },
  { name: 'Agriculture', faculty: 'Agriculture', durationYears: 5 },
  { name: 'Animal Science', faculty: 'Agriculture', durationYears: 5 },
  { name: 'Fisheries & Aquaculture', faculty: 'Agriculture', durationYears: 5 },
  { name: 'Horticulture & Landscape Management', faculty: 'Agriculture', durationYears: 5 },
  { name: 'Soil Science', faculty: 'Agriculture', durationYears: 5 },

  // Faculty of Management Sciences (4)
  { name: 'Accounting', faculty: 'Management Sciences', durationYears: 4 },
  { name: 'Banking & Finance', faculty: 'Management Sciences', durationYears: 4 },
  { name: 'Business Administration', faculty: 'Management Sciences', durationYears: 4 },
  { name: 'Logistics & Supply Chain Management', faculty: 'Management Sciences', durationYears: 4 },

  // Faculty of Arts & Social Sciences (10)
  { name: 'Christian Religious Studies', faculty: 'Arts & Social Sciences', durationYears: 4 },
  { name: 'Economics', faculty: 'Arts & Social Sciences', durationYears: 4 },
  { name: 'English', faculty: 'Arts & Social Sciences', durationYears: 4 },
  { name: 'History', faculty: 'Arts & Social Sciences', durationYears: 4 },
  { name: 'International Relations', faculty: 'Arts & Social Sciences', durationYears: 4 },
  { name: 'Islamic Studies', faculty: 'Arts & Social Sciences', durationYears: 4 },
  { name: 'Peace & Conflict Resolution', faculty: 'Arts & Social Sciences', durationYears: 4 },
  { name: 'Political Science', faculty: 'Arts & Social Sciences', durationYears: 4 },
  { name: 'Public Administration', faculty: 'Arts & Social Sciences', durationYears: 4 },
  { name: 'Sociology', faculty: 'Arts & Social Sciences', durationYears: 4 },

  // College of Medical Sciences (7)
  { name: 'Human Anatomy', faculty: 'Basic Medical Sciences', durationYears: 4 },
  { name: 'Human Nutrition & Dietetics', faculty: 'Basic Medical Sciences', durationYears: 4 },
  { name: 'Medicine', faculty: 'Clinical Sciences', durationYears: 6 },
  { name: 'Nursing', faculty: 'Basic Medical Sciences', durationYears: 5 },
  { name: 'Pharmacology', faculty: 'Basic Medical Sciences', durationYears: 4 },
  { name: 'Human Physiology', faculty: 'Basic Medical Sciences', durationYears: 4 },
  { name: 'Public Health', faculty: 'Clinical Sciences', durationYears: 4 },

  // Faculty of Education (13)
  { name: 'Christian Religious Education', faculty: 'Education', durationYears: 4 },
  { name: 'Computer Science Education', faculty: 'Education', durationYears: 4 },
  { name: 'Economics Education', faculty: 'Education', durationYears: 4 },
  { name: 'Islamic Education', faculty: 'Education', durationYears: 4 },
  { name: 'Mathematics Education', faculty: 'Education', durationYears: 4 },
  { name: 'Physics Education', faculty: 'Education', durationYears: 4 },
  { name: 'Political Science Education', faculty: 'Education', durationYears: 4 },
  { name: 'Biology Education', faculty: 'Education', durationYears: 4 },
  { name: 'Chemistry Education', faculty: 'Education', durationYears: 4 },
  { name: 'English Education', faculty: 'Education', durationYears: 4 },
  { name: 'Geography Education', faculty: 'Education', durationYears: 4 },
  { name: 'Educational Administration & Planning', faculty: 'Education', durationYears: 4 },
  { name: 'Library & Information Science', faculty: 'Education', durationYears: 4 },

  // Faculty of Environmental Sciences (4)
  { name: 'Architecture', faculty: 'Environmental Sciences', durationYears: 5 },
  { name: 'Building Technology', faculty: 'Environmental Sciences', durationYears: 5 },
  { name: 'Estate Management', faculty: 'Environmental Sciences', durationYears: 5 },
  { name: 'Quantity Surveying', faculty: 'Environmental Sciences', durationYears: 5 },

  // Faculty of Law (2)
  { name: 'Law', faculty: 'Law', durationYears: 5 },
  { name: 'Common & Islamic Law', faculty: 'Law', durationYears: 5 },

  // Faculty of Pharmaceutical Sciences (1)
  { name: 'Pharmacy', faculty: 'Pharmaceutical Sciences', durationYears: 5 },

  // Faculty of Science (16)
  { name: 'Biochemistry', faculty: 'Science', durationYears: 4 },
  { name: 'Biology', faculty: 'Science', durationYears: 4 },
  { name: 'Biotechnology', faculty: 'Science', durationYears: 4 },
  { name: 'Botany', faculty: 'Science', durationYears: 4 },
  { name: 'Chemistry', faculty: 'Science', durationYears: 4 },
  { name: 'Computer Science', faculty: 'Science', durationYears: 4 },
  { name: 'Environmental Chemistry & Toxicology', faculty: 'Science', durationYears: 4 },
  { name: 'Geography', faculty: 'Science', durationYears: 4 },
  { name: 'Geology', faculty: 'Science', durationYears: 4 },
  { name: 'Industrial Chemistry', faculty: 'Science', durationYears: 4 },
  { name: 'Mathematics', faculty: 'Science', durationYears: 4 },
  { name: 'Microbiology', faculty: 'Science', durationYears: 4 },
  { name: 'Physics', faculty: 'Science', durationYears: 4 },
  { name: 'Science Laboratory Technology', faculty: 'Science', durationYears: 5 },
  { name: 'Statistics', faculty: 'Science', durationYears: 4 },
  { name: 'Zoology', faculty: 'Science', durationYears: 4 },
];

export const GSU_DEPARTMENTS: string[] = DEFAULT_GSU_DEPARTMENTS.map((d) => d.name);

export const STUDENT_LEVELS: Exclude<AcademicLevel, 'Staff'>[] = [
  '100',
  '200',
  '300',
  '400',
  '500',
  // No 600L choice: the campus level list is 100L–500L + Graduate (staging
  // audit). Existing '600' rows still render via AcademicLevel/formatLevelLabel.
];

/**
 * Formats a stored level for display. Alumni accounts always show "Alumni";
 * numeric levels become "500 Level"; cohort labels such as "Class of 2026"
 * are shown as-is (never "Class of 2026 Level"); Staff stays "Staff".
 */
export function formatLevelLabel(level: string, isAlumni?: boolean): string {
  if (isAlumni) return 'Alumni';
  const v = (level || '').trim();
  if (!v || v.toLowerCase() === 'staff') return 'Staff';
  if (v.toLowerCase() === 'alumni') return 'Alumni';
  if (/^class of \d{4}$/i.test(v)) return v;
  if (/^\d{3}$/.test(v)) return `${v} Level`;
  return v;
}

/**
 * Compact level/cohort badge text (e.g. "400L", "Staff", "Class of 2026", or "Alumni").
 */
/** Display label for a faculty name. Stored names are bare ("Science") except
 * for "College of Medical Sciences"; never produce "Faculty of Faculty/College". */
export function formatFacultyLabel(faculty: string): string {
  const name = (faculty || '').trim();
  if (!name) return 'Faculty';
  return /^(faculty|college|school) of\b/i.test(name) ? name : `Faculty of ${name}`;
}

export function formatCompactLevelLabel(level: string, isAlumni?: boolean): string {
  if (isAlumni) return 'Alumni';
  const v = (level || '').trim();
  if (!v || v.toLowerCase() === 'staff') return 'Staff';
  if (v.toLowerCase() === 'alumni') return 'Alumni';
  if (/^class of \d{4}$/i.test(v)) return v;
  if (/^\d{3}$/.test(v)) return `${v}L`;
  return v;
}

/** Valid student levels for a course of the given length in years. */
export function levelsForDuration(durationYears: number): AcademicLevel[] {
  const dur = Math.min(6, Math.max(1, Math.floor(durationYears) || 4));
  const levels: AcademicLevel[] = [];
  for (let i = 1; i <= dur; i++) {
    levels.push(`${i}00` as AcademicLevel);
  }
  return levels;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  founder: 'Founder',
  faculty_admin: 'Faculty Admin',
  dept_admin: 'Department Admin',
  class_rep: 'Class Rep',
  lecturer: 'Lecturer',
  student: 'Student',
  alumni: 'Alumni',
};

export function roleLabel(role?: string | null): string {
  const canonical = normalizeUserRole(role);
  return canonical ? ROLE_LABELS[canonical] : 'Member';
}

export const REPORT_REASONS: ReportReason[] = [
  'Spam',
  'Harassment',
  'Misinformation',
  'Inappropriate Content',
  'Other',
];

/**
 * Report reasons are stored as fixed enum values, but those tokens read like
 * code when shown to a person — 'Inappropriate Content' even carries a stray
 * capital. These are the same five choices phrased the way the prototype
 * words them; the stored value never changes.
 */
export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  Harassment: 'Harassment or bullying',
  Spam: 'Spam or scam',
  Misinformation: 'Misinformation',
  'Inappropriate Content': 'Inappropriate content',
  Other: 'Something else',
};

export const MESSAGE_REACTIONS = [
  // emoji-allow: user-content
  { emoji: '\u{1F44D}', label: 'Thumbs up' },
  // emoji-allow: user-content
  { emoji: '\u{2764}\u{FE0F}', label: 'Heart' },
  // emoji-allow: user-content
  { emoji: '\u{1F602}', label: 'Laughter' },
  // emoji-allow: user-content
  { emoji: '\u{1F62E}', label: 'Surprised' },
  // emoji-allow: user-content
  { emoji: '\u{1F64F}', label: 'Thanks' },
  // emoji-allow: user-content
  { emoji: '\u{1F525}', label: 'Fire' },
] as const;

export const RESOURCE_CATEGORIES: ResourceCategory[] = [
  'Past Questions',
  'Lecture Handout',
  'Lab Manual',
  'Lecture Notes',
  'Study Guide',
];

export const RESOURCE_LEVELS: ResourceLevel[] = [
  '100',
  '200',
  '300',
  '400',
  '500',
  'General',
];

export const MAX_RESOURCE_FILE_BYTES = 10 * 1024 * 1024;

export const CALENDAR_LEVELS: CalendarLevel[] = [
  'All',
  '100',
  '200',
  '300',
  '400',
  '500',
];

export const DEFAULT_ALLOWED_EMAIL_DOMAIN = 'gsu.edu.ng';
export const ANNOUNCEMENTS_READ_KEY = 'system_announcements';

export function normalizeEmailDomain(domain: string): string {
  return domain.trim().toLowerCase().replace(/^@+/, '');
}

export function isValidEmailDomain(domain: string): boolean {
  const clean = normalizeEmailDomain(domain);
  return clean.length >= 3 && clean.length <= 80 && /^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/.test(clean);
}

export function emailMatchesDomain(email: string, allowedDomain: string): boolean {
  const cleanEmail = email.trim().toLowerCase();
  const cleanDomain = normalizeEmailDomain(allowedDomain);
  const parts = cleanEmail.split('@');
  return parts.length === 2 && parts[0].length > 0 && parts[1] === cleanDomain;
}

export function normalizeIdNumber(idNumber: string): string {
  return idNumber.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function idToInternalEmail(idNumber: string): string {
  const normalized = normalizeIdNumber(idNumber);
  return `${normalized}@gsuconnect.app`;
}

export function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function hash32(input: string, seed: number): number {
  let h = seed >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

export function deterministicUuid(seedText: string): string {
  const p0 = hash32(`s0:${seedText}`, 0x811c9dc5);
  const p1 = hash32(`s1:${seedText}`, 0x9e3779b9);
  const p2 = hash32(`s2:${seedText}`, 0x85ebca6b);
  const p3 = hash32(`s3:${seedText}`, 0xc2b2ae35);
  const bytes = new Uint8Array(16);
  const dv = new DataView(bytes.buffer);
  dv.setUint32(0, p0, false);
  dv.setUint32(4, p1, false);
  dv.setUint32(8, p2, false);
  dv.setUint32(12, p3, false);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function getCustomGroupAccessKeys(
  department: string,
  level: string
): [string, string, string] {
  return ['all', `dept:${department}`, `deptLevel:${department}|${level}`];
}

/** "9:15 am" / "1:22 pm" — lowercase am/pm, no leading zero on hours. */
export function formatClock12Lower(date: Date): string {
  const h24 = date.getHours();
  const m = String(date.getMinutes()).padStart(2, '0');
  const suffix = h24 >= 12 ? 'pm' : 'am';
  const h12 = h24 % 12 || 12;
  return `${h12}:${m} ${suffix}`;
}

export function formatShortTime(ts?: Timestamp | string | number | null): string {
  const parsed = toAppTimestamp(ts);
  if (!parsed) return 'Just now';
  const date = parsed.toDate();
  const now = new Date();
  const sameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (sameDay) {
    return formatClock12Lower(date);
  }
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/**
 * Clock time for a message bubble, always a time ("9:15 am").
 */
export function formatBubbleTime(ts?: Timestamp | string | number | null): string {
  const parsed = toAppTimestamp(ts);
  if (!parsed) return 'Just now';
  return formatClock12Lower(parsed.toDate());
}

export function formatDateTime(ts?: Timestamp | string | number | null): string {
  const parsed = toAppTimestamp(ts);
  if (!parsed) return 'Just now';
  const date = parsed.toDate();
  return `${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${formatClock12Lower(date)}`;
}

/**
 * Day label for an item in a list you read at a glance — 'Today · 9:15 am',
 * 'Yesterday', 'Mon', or a date once it is a week old.
 */
export function formatRelativeDay(ts?: Timestamp | string | number | null): string {
  const parsed = toAppTimestamp(ts);
  if (!parsed) return 'Just now';
  const date = parsed.toDate();
  const now = new Date();
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dayDiff = Math.round((startOf(now) - startOf(date)) / 86_400_000);
  const time = formatClock12Lower(date);
  if (dayDiff === 0) return `Today · ${time}`;
  if (dayDiff === 1) return 'Yesterday';
  if (dayDiff > 1 && dayDiff < 7) return date.toLocaleDateString('en-GB', { weekday: 'short' });
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export const ONLINE_WINDOW_MS = 5 * 60 * 1000;
export const TYPING_INDICATOR_WINDOW_MS = 7 * 1000;
export const MAX_VOICE_NOTE_SECONDS = 30;
export const MAX_VOICE_NOTE_BYTES = 5 * 1024 * 1024;

export function formatAudioDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatCallLogDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function isUserOnline(
  lastSeen?: Timestamp | string | number | null,
  nowMs: number = Date.now()
): boolean {
  const parsed = toAppTimestamp(lastSeen);
  if (!parsed) return false;
  return nowMs - parsed.toMillis() <= ONLINE_WINDOW_MS;
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'GS';
  // Skip purely numeric tokens (e.g. the "006" in seeded "TEST User 006")
  // so initials come from real name words.
  const meaningful = parts.filter((part) => /[^\p{N}]/u.test(part));
  const tokens = meaningful.length > 0 ? meaningful : parts;
  if (tokens.length === 1) return tokens[0].slice(0, 2).toUpperCase();
  return (tokens[0][0] + tokens[tokens.length - 1][0]).toUpperCase();
}

export function formatFileSize(bytes: number): string {
  const safe = Math.max(0, Number.isFinite(bytes) ? bytes : 0);
  if (safe < 1024) return `${safe} B`;
  if (safe < 1024 * 1024) return `${(safe / 1024).toFixed(1).replace(/\.0$/, '')} KB`;
  return `${(safe / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`;
}

/**
 * The short type badge shown on a material card: "PDF", "DOCX", "PPT".
 * Derived from the file name so it works for rows stored before any mime
 * metadata existed; falls back to a neutral label rather than guessing.
 */
export function fileTypeLabel(fileName: string): string {
  const match = /\.([a-z0-9]{1,5})$/i.exec((fileName || '').trim());
  if (!match) return 'FILE';
  const ext = match[1].toLowerCase();
  if (ext === 'jpeg') return 'JPG';
  if (ext === 'doc') return 'DOC';
  if (ext === 'xls') return 'XLS';
  return ext.toUpperCase();
}

export function formatNaira(amount: number): string {
  const safe = Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0));
  return `₦${safe.toLocaleString('en-NG')}`;
}

export interface ChatInvite {
  id: string;
  chatId: string;
  chatName: string;
  inviterName: string;
  createdAt?: Timestamp | null;
}

export const MAX_CHAT_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_MARKETPLACE_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
export const MAX_ID_CARD_BYTES = 3 * 1024 * 1024;
export const MAX_CHAT_DOCUMENT_BYTES = 5 * 1024 * 1024;
export const MAX_MESSAGE_CONTENT_LENGTH = 2000;
export const MAX_PINNED_CHATS = 3;
export const MAX_GROUP_MEMBERS = 256;
export const MESSAGE_EDIT_WINDOW_MS = 15 * 60 * 1000;
export const DELETED_MESSAGE_PLACEHOLDER = 'This message was deleted';

export interface PresetAvatarOption {
  id: string;
  label: string;
  gradientClass: string;
  iconKey:
    | 'graduation'
    | 'book'
    | 'award'
    | 'atom'
    | 'flame'
    | 'cpu'
    | 'compass'
    | 'sparkles'
    | 'shield'
    | 'heart-pulse'
    | 'scale'
    | 'zap';
  adminOnly?: boolean;
}

export const PRESET_AVATARS: PresetAvatarOption[] = [
  { id: 'emerald-crest', label: 'GSU Crest', gradientClass: 'from-emerald-600 to-teal-700', iconKey: 'graduation', adminOnly: true },
  { id: 'royal-scholars', label: 'Scholars', gradientClass: 'from-indigo-600 to-blue-700', iconKey: 'book' },
  { id: 'savanna-gold', label: 'Laurel', gradientClass: 'from-amber-500 to-orange-600', iconKey: 'award' },
  { id: 'lab-cyan', label: 'Science Lab', gradientClass: 'from-cyan-500 to-sky-600', iconKey: 'atom' },
  { id: 'crimson-debate', label: 'Campus Pulse', gradientClass: 'from-rose-500 to-red-600', iconKey: 'flame' },
  { id: 'violet-tech', label: 'Computing', gradientClass: 'from-violet-600 to-purple-700', iconKey: 'cpu' },
  { id: 'forest-campus', label: 'Explorer', gradientClass: 'from-green-600 to-emerald-700', iconKey: 'compass' },
  { id: 'sunset-arts', label: 'Arts & Humanities', gradientClass: 'from-pink-500 to-amber-500', iconKey: 'sparkles' },
  { id: 'slate-executive', label: 'Midnight', gradientClass: 'from-slate-700 to-slate-900', iconKey: 'shield', adminOnly: true },
  { id: 'teal-medical', label: 'Health Sciences', gradientClass: 'from-teal-500 to-emerald-600', iconKey: 'heart-pulse' },
  { id: 'cobalt-law', label: 'Cobalt', gradientClass: 'from-blue-600 to-indigo-800', iconKey: 'scale' },
  { id: 'ochre-engineering', label: 'Innovation', gradientClass: 'from-yellow-500 to-amber-700', iconKey: 'zap' },
];

export function getFileTypeBadge(fileName: string, mimeType?: string): string {
  const cleanName = (fileName || '').trim();
  const dotIdx = cleanName.lastIndexOf('.');
  if (dotIdx >= 0 && dotIdx < cleanName.length - 1) {
    const ext = cleanName.slice(dotIdx + 1).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (ext && ext.length <= 6) return ext;
  }
  const mime = (mimeType || '').toLowerCase();
  if (mime.includes('pdf')) return 'PDF';
  if (mime.includes('wordprocessingml') || mime.includes('msword')) return 'DOCX';
  if (mime.includes('presentationml') || mime.includes('powerpoint')) return 'PPTX';
  if (mime.includes('spreadsheetml') || mime.includes('excel')) return 'XLSX';
  if (mime.startsWith('image/')) return 'IMG';
  if (mime.includes('text/plain')) return 'TXT';
  return 'FILE';
}

const FILENAME_ONLY_PHOTO_RE = /^photo:\s*\S+\.(jpe?g|png|webp|gif|heic|bmp|avif)$/i;

/** Chat previews show a label, never a raw camera filename. */
export function sanitizeChatPreviewText(text: string): string {
  const clean = (text || '').trim();
  if (!clean) return clean;
  return FILENAME_ONLY_PHOTO_RE.test(clean) ? 'Photo' : clean;
}

export function getMessageSnippet(msg: ChatMessage): string {
  if (msg.deletedAt) return DELETED_MESSAGE_PLACEHOLDER;
  const kind = msg.messageType || 'text';
  if (msg.isViewOnce) {
    if (msg.viewOnceOpenedAt) return 'Opened';
    return kind === 'voice' ? 'View-once voice message' : 'View-once photo';
  }
  if (kind === 'voice') {
    return msg.text || `Voice note (${formatAudioDuration(msg.audioDurationSec || 1)})`;
  }
  if (kind === 'poll') {
    return msg.pollQuestion ? `Poll: ${msg.pollQuestion}` : msg.text;
  }
  if (kind === 'image') {
    const caption = msg.text && msg.text !== `Photo: ${msg.fileName}` ? msg.text.trim() : '';
    return caption ? `Photo: ${caption}` : 'Photo';
  }
  if (kind === 'document') {
    return msg.fileName ? `Document: ${msg.fileName}` : msg.text;
  }
  if (kind === 'event') {
    return msg.eventTitle
      ? `Event: ${msg.eventTitle}${msg.eventDate ? ` (${msg.eventDate})` : ''}`
      : msg.text;
  }
  if (kind === 'contact') {
    return msg.contactName ? `Contact: ${msg.contactName}` : msg.text;
  }
  if (kind === 'call') {
    return msg.text;
  }
  return msg.text;
}
