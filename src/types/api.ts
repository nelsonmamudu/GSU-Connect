import type { FeedPost, OfficialNotice, ScopeFilter } from '@/types/gsu';

export type FeedScope = ScopeFilter;

export interface FeedSpace {
  id: string;
  slug: string;
  name: string;
  kind: string;
  description: string | null;
  visibility: string;
  postingPolicy: string;
  unitId: string | null;
  unitCode: string | null;
  unitName: string | null;
}

export interface FeedResponse {
  authenticated: boolean;
  viewer: {
    userId: string | null;
    fullName: string | null;
    roles: string[];
  };
  scope: FeedScope;
  notices: OfficialNotice[];
  posts: FeedPost[];
  spaces: FeedSpace[];
  meta: {
    noticeCount: number;
    postCount: number;
    generatedAt: string;
  };
}

export interface AcknowledgementResponse {
  postId: string;
  acknowledged: boolean;
  acknowledgedCount: number;
  totalTargetStudents: number;
  readRatePercent: number;
}

export interface PublishNoticeRequest {
  role: 'Course Rep' | 'HOD' | 'Management';
  title: string;
  body: string;
  venue?: string | null;
  priority?: 'Official' | 'Urgent';
  scopeTags?: string[];
  requireAck?: boolean;
  escalateAfterHours?: number | null;
  escalationChannel?: 'email' | 'sms' | 'whatsapp' | null;
}

export interface PublishNoticeResponse {
  notice: OfficialNotice;
  postId: string;
  auditLogId: string;
  space: { id: string; slug: string; name: string };
}

export interface CreateReportRequest {
  targetType?: 'post' | 'user' | 'space' | 'comment';
  targetId: string;
  reason: string;
  details?: string | null;
}

export interface CreateReportResponse {
  id: string;
  status: 'open';
  receiptCode: string;
  createdAt: string;
}

export interface RegistryUnit {
  id: string;
  code: string;
  name: string;
  type: string;
  campus: string;
  parentId: string | null;
  isActive: boolean;
}

export interface RegistryResponse {
  university: RegistryUnit | null;
  campusOptions: string[];
  campuses: RegistryUnit[];
  colleges: RegistryUnit[];
  faculties: RegistryUnit[];
  departments: RegistryUnit[];
  counts: {
    campuses: number;
    colleges: number;
    faculties: number;
    departments: number;
  };
  generatedAt: string;
}

export interface HealthResponse {
  status: 'ok' | 'error';
  service: 'gsu-connect';
  database: 'ok' | 'error' | 'unconfigured';
  latencyMs: number | null;
  timestamp: string;
  message?: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
