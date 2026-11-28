import { NextResponse } from 'next/server';

export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHENTICATED'
  | 'PROFILE_REQUIRED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'DATABASE_UNAVAILABLE'
  | 'INTERNAL';

const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  BAD_REQUEST: 400,
  UNAUTHENTICATED: 401,
  PROFILE_REQUIRED: 403,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  DATABASE_UNAVAILABLE: 503,
  INTERNAL: 500,
};

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: ApiErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = STATUS_BY_CODE[code];
    this.details = details;
  }
}

const NO_STORE = {
  'Cache-Control': 'no-store, max-age=0',
} as const;

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status, headers: NO_STORE });
}

export function jsonError(
  code: ApiErrorCode,
  message: string,
  details?: unknown
): NextResponse {
  return NextResponse.json(
    { error: { code, message, ...(details === undefined ? {} : { details }) } },
    { status: STATUS_BY_CODE[code], headers: NO_STORE }
  );
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function readJsonObject(
  request: Request
): Promise<Record<string, unknown>> {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    throw new ApiError('BAD_REQUEST', 'Request body must be valid JSON.');
  }

  if (!isRecord(payload)) {
    throw new ApiError('BAD_REQUEST', 'Request body must be a JSON object.');
  }

  return payload;
}

export function optionalString(
  value: unknown,
  field: string,
  maxLength = 4000
): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') {
    throw new ApiError('BAD_REQUEST', `"${field}" must be a string.`);
  }
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > maxLength) {
    throw new ApiError(
      'BAD_REQUEST',
      `"${field}" must be ${maxLength} characters or fewer.`
    );
  }
  return trimmed;
}

export function requiredString(
  value: unknown,
  field: string,
  maxLength = 4000
): string {
  const parsed = optionalString(value, field, maxLength);
  if (!parsed) {
    throw new ApiError('BAD_REQUEST', `"${field}" is required.`);
  }
  return parsed;
}

export function optionalBoolean(
  value: unknown,
  field: string
): boolean | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'boolean') {
    throw new ApiError('BAD_REQUEST', `"${field}" must be a boolean.`);
  }
  return value;
}

export function optionalEnum<T extends string>(
  value: unknown,
  field: string,
  allowed: readonly T[]
): T | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    throw new ApiError(
      'BAD_REQUEST',
      `"${field}" must be one of: ${allowed.join(', ')}.`
    );
  }
  return value as T;
}

const DATABASE_ENV_PATTERN =
  /DATABASE_URL|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|Connection terminated|password authentication failed|does not exist|relation .* does not exist/i;

/**
 * Translates driver/Supabase connectivity failures into a 503 so the UI can fall
 * back to preview data instead of rendering a hard error.
 */
export function isDatabaseError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.message.startsWith('DATABASE_URL is not set')) return true;
  return DATABASE_ENV_PATTERN.test(error.message);
}

export function handleRouteError(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return jsonError(error.code, error.message, error.details);
  }

  if (isDatabaseError(error)) {
    console.error('[api] database unavailable:', (error as Error).message);
    return jsonError(
      'DATABASE_UNAVAILABLE',
      'The GSU Connect database is not reachable right now. Preview data will be used.'
    );
  }

  console.error('[api] unhandled error:', error);
  return jsonError('INTERNAL', 'Unexpected server error.');
}
