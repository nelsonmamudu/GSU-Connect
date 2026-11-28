import { getSessionState } from '@/lib/auth';
import {
  ApiError,
  handleRouteError,
  jsonOk,
  optionalEnum,
  optionalString,
  readJsonObject,
  requiredString,
} from '@/lib/http';
import { createAnonymizedReport } from '@/lib/reports';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const TARGET_TYPES = ['post', 'user', 'space', 'comment'] as const;

/**
 * POST /api/reports
 *
 * Files an anonymised trust & safety report. The reporter's identity is stored
 * for moderation only and never returned to the reported author; an audit_log
 * entry records the action without copying the report body.
 */
export async function POST(request: Request) {
  try {
    const session = await getSessionState();

    if (session.status === 'unauthenticated') {
      throw new ApiError(
        'UNAUTHENTICATED',
        'Sign in to file a report. Preview mode does not submit anything.'
      );
    }

    if (session.status === 'profile_required') {
      throw new ApiError(
        'PROFILE_REQUIRED',
        'Your Supabase account has no GSU Connect profile yet.'
      );
    }

    const payload = await readJsonObject(request);

    const targetId = requiredString(payload.targetId, 'targetId', 200);
    const reason = requiredString(payload.reason, 'reason', 200);
    const details = optionalString(payload.details, 'details', 2000);
    const targetType = optionalEnum(payload.targetType, 'targetType', TARGET_TYPES);

    const result = await createAnonymizedReport(session, {
      targetType,
      targetId,
      reason,
      details,
    });

    return jsonOk(result, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
