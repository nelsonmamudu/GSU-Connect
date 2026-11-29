'use client';

import type {
  AcknowledgementResponse,
  CreateReportRequest,
  CreateReportResponse,
  FeedResponse,
  FeedScope,
  PublishNoticeRequest,
  PublishNoticeResponse,
} from '@/types/api';

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error: { code: string; message: string } | null;
}

class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
  }
}

async function callApi<T>(
  path: string,
  init?: RequestInit
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(path, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
      cache: 'no-store',
      credentials: 'same-origin',
    });

    const text = await response.text();
    const payload: unknown = text ? JSON.parse(text) : null;

    if (!response.ok) {
      const error = extractError(payload);
      return {
        ok: false,
        status: response.status,
        data: null,
        error: error ?? {
          code: 'HTTP_ERROR',
          message: `Request failed with status ${response.status}.`,
        },
      };
    }

    return { ok: true, status: response.status, data: payload as T, error: null };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: {
        code: 'NETWORK_ERROR',
        message:
          error instanceof Error
            ? error.message
            : 'Could not reach the GSU Connect API.',
      },
    };
  }
}

function extractError(
  payload: unknown
): { code: string; message: string } | null {
  if (
    typeof payload === 'object' &&
    payload !== null &&
    'error' in payload &&
    typeof (payload as { error: unknown }).error === 'object'
  ) {
    const raw = (payload as { error: { code?: unknown; message?: unknown } })
      .error;
    if (raw && typeof raw.code === 'string' && typeof raw.message === 'string') {
      return { code: raw.code, message: raw.message };
    }
  }
  return null;
}

export function fetchFeed(scope: FeedScope): Promise<ApiResult<FeedResponse>> {
  const params = new URLSearchParams({ scope });
  return callApi<FeedResponse>(`/api/feed?${params.toString()}`);
}

export function acknowledgeNotice(
  postId: string
): Promise<ApiResult<AcknowledgementResponse>> {
  return callApi<AcknowledgementResponse>(
    `/api/notices/${encodeURIComponent(postId)}/ack`,
    { method: 'POST' }
  );
}

export function publishNotice(
  input: PublishNoticeRequest
): Promise<ApiResult<PublishNoticeResponse>> {
  return callApi<PublishNoticeResponse>('/api/notices', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function submitReport(
  input: CreateReportRequest
): Promise<ApiResult<CreateReportResponse>> {
  return callApi<CreateReportResponse>('/api/reports', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export { ApiRequestError };
