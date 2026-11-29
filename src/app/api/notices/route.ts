import { getSessionState } from '@/lib/auth';
import {
  ApiError,
  handleRouteError,
  isRecord,
  jsonOk,
  optionalBoolean,
  optionalEnum,
  optionalString,
  readJsonObject,
  requiredString,
} from '@/lib/http';
import { publishOfficialNotice } from '@/lib/notices';
import type { PublishNoticeRequest } from '@/types/api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const PUBLISH_ROLES = ['Course Rep', 'HOD', 'Management'] as const;
const PRIORITIES = ['Official', 'Urgent'] as const;
const CHANNELS = ['email', 'sms', 'whatsapp'] as const;

function parseRequest(payload: Record<string, unknown>): PublishNoticeRequest {
  const role = optionalEnum(payload.role, 'role', PUBLISH_ROLES);
  if (!role) {
    throw new ApiError(
      'BAD_REQUEST',
      '"role" is required and must be one of: Course Rep, HOD, Management.'
    );
  }

  const title = requiredString(payload.title, 'title', 160);
  const body = requiredString(payload.body, 'body', 5000);
  const venue = optionalString(payload.venue, 'venue', 200);
  const priority = optionalEnum(payload.priority, 'priority', PRIORITIES);

  let scopeTags: string[] | undefined;
  if (payload.scopeTags !== undefined && payload.scopeTags !== null) {
    if (
      !Array.isArray(payload.scopeTags) ||
      payload.scopeTags.some((tag) => typeof tag !== 'string')
    ) {
      throw new ApiError('BAD_REQUEST', '"scopeTags" must be an array of strings.');
    }
    scopeTags = payload.scopeTags as string[];
  }

  let escalateAfterHours: number | null | undefined;
  if (payload.escalateAfterHours !== undefined && payload.escalateAfterHours !== null) {
    if (
      typeof payload.escalateAfterHours !== 'number' ||
      !Number.isInteger(payload.escalateAfterHours) ||
      payload.escalateAfterHours < 1 ||
      payload.escalateAfterHours > 168
    ) {
      throw new ApiError(
        'BAD_REQUEST',
        '"escalateAfterHours" must be an integer between 1 and 168.'
      );
    }
    escalateAfterHours = payload.escalateAfterHours;
  }

  return {
    role,
    title,
    body,
    venue,
    priority,
    scopeTags,
    requireAck: optionalBoolean(payload.requireAck, 'requireAck') ?? true,
    escalateAfterHours,
    escalationChannel: optionalEnum(payload.escalationChannel, 'escalationChannel', CHANNELS),
  };
}

/**
 * POST /api/notices
 *
 * Publishes a scoped official notice. Authorisation runs through
 * `authorizeAction` (management / dean / hod / course_rep / founder), the post
 * and notice metadata are written in one transaction, and the action is
 * appended to `audit_log`.
 */
export async function POST(request: Request) {
  try {
    const session = await getSessionState();

    if (session.status === 'unauthenticated') {
      throw new ApiError(
        'UNAUTHENTICATED',
        'Sign in with your GSU account to publish a notice. Preview mode is read-only.'
      );
    }

    if (session.status === 'profile_required') {
      throw new ApiError(
        'PROFILE_REQUIRED',
        'Your Supabase account has no GSU Connect profile yet, so it cannot hold a scoped role.'
      );
    }

    const payload = await readJsonObject(request);
    if (!isRecord(payload)) {
      throw new ApiError('BAD_REQUEST', 'Request body must be a JSON object.');
    }

    const input = parseRequest(payload);
    const result = await publishOfficialNotice(session, input);

    return jsonOk(result, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
