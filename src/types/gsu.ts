export type NavTabId = "home" | "academics" | "campus" | "inbox" | "me";

export type ScopeFilter = "All" | "Official" | "Comp Sci" | "300L" | "Clubs";

export type AuthorRole =
  | "Student"
  | "Course Rep"
  | "Lecturer"
  | "HOD"
  | "Management";

export type PublishRole = "Course Rep" | "HOD" | "Management";

export type PriorityLevel = "Urgent" | "Official" | "Standard";

export interface OfficialNotice {
  id: string;
  title: string;
  summary: string;
  body: string;
  authorName: string;
  authorTitle: string;
  role: PublishRole;
  departmentScope: string;
  scopeTags: Exclude<ScopeFilter, "All">[];
  timestamp: string;
  priority: "Urgent" | "Official";
  venue?: string;
  acknowledgedCount: number;
  totalTargetStudents: number;
  acknowledgedByMe: boolean;
  referenceCode: string;
}

export interface FeedComment {
  id: string;
  authorName: string;
  authorRole: AuthorRole;
  level?: string;
  content: string;
  timestamp: string;
}

export interface FeedPost {
  id: string;
  authorName: string;
  authorHandle: string;
  authorRole: AuthorRole;
  authorMeta: string;
  avatarInitials: string;
  scopeTags: Exclude<ScopeFilter, "All">[];
  courseTag?: string;
  content: string;
  timestamp: string;
  isAcademicEssential: boolean;
  kudosCount: number;
  kudosByMe: boolean;
  helpfulCount: number;
  helpfulByMe: boolean;
  commentsCount: number;
  comments: FeedComment[];
  attachment?: {
    title: string;
    type: "PDF" | "Slide Deck" | "Schedule" | "Code Lab";
    size: string;
  };
}

export interface CourseUpdate {
  id: string;
  title: string;
  body: string;
  author: string;
  role: AuthorRole;
  timestamp: string;
  pinned?: boolean;
}

export interface CourseMaterial {
  id: string;
  title: string;
  week: string;
  fileType: "PDF" | "Slides" | "Lab Sheet" | "Past Q";
  fileSize: string;
  uploadedBy: string;
  downloaded?: boolean;
}

export interface CourseTask {
  id: string;
  title: string;
  dueDate: string;
  weight: string;
  type: "Assignment" | "Lab" | "Continuous Assessment" | "Group Project";
  completed: boolean;
  submissionMode: string;
}

export interface CourseQuestion {
  id: string;
  question: string;
  askedBy: string;
  timestamp: string;
  upvotes: number;
  resolved: boolean;
  lecturerReply?: {
    responder: string;
    role: "Lecturer" | "Course Rep";
    answer: string;
    timestamp: string;
  };
}

export interface CourseHubItem {
  code: string;
  title: string;
  units: number;
  lecturer: string;
  schedule: string;
  venue: string;
  progressPercent: number;
  attendancePercent: number;
  nextClassIn: string;
  updates: CourseUpdate[];
  materials: CourseMaterial[];
  tasks: CourseTask[];
  qa: CourseQuestion[];
}

export interface CampusSpace {
  id: string;
  name: string;
  shortName: string;
  category: "Academic Society" | "Tech Hub" | "Faculty" | "Student Life";
  membersCount: number;
  verified: boolean;
  description: string;
  meetingSpot: string;
  joined: boolean;
  unreadPosts: number;
}

export interface CampusEvent {
  id: string;
  title: string;
  organizer: string;
  dateLabel: string;
  timeLabel: string;
  venue: string;
  category: "Seminar" | "Hackathon" | "Faculty" | "Orientation";
  rsvpCount: number;
  going: boolean;
  official?: boolean;
}

export interface InboxItem {
  id: string;
  category: "Official" | "Course" | "Direct" | "Mention";
  sender: string;
  senderRole: AuthorRole;
  subject: string;
  preview: string;
  timestamp: string;
  unread: boolean;
  urgent?: boolean;
  courseCode?: string;
}

export interface StudentProfile {
  fullName: string;
  matricNumber: string;
  faculty: string;
  department: string;
  level: string;
  campus: string;
  semester: string;
  cgpaBand: string;
  verified: boolean;
  activeScopes: PublishRole[];
  selectedPublishRole: PublishRole;
}
