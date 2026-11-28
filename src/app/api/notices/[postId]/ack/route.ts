import { getSessionState } from '@/lib/auth';
import { ApiError, handleRouteError, jsonOk } from '@/lib/http';
import { toggleNoticeAcknowledgement } from '@/lib/notices';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST /api/notices/[postId]/ack
 *
 * Toggles the caller's acknowledgement for a must-read notice and returns the
 * refreshed cohort read-rate counters.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ postId: string }> }
) {
  try {
    const { postId } = await params;
    const session = await getSessionState();

    if (session.status === 'unauthenticated') {
      throw new ApiError(
        'UNAUTHENTICATED',
        'Sign in to acknowledge official notices. Preview mode keeps the toggle local.'
      );
    }

    if (session.status === 'profile_required') {
      throw new ApiError(
        'PROFILE_REQUIRED',
        'Your Supabase account has no GSU Connect profile yet.'
      );
    }

    const result = await toggleNoticeAcknowledgement(session, postId);
    return jsonOk(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
