import { getSessionState } from '@/lib/auth';
import { getFeed, type FeedViewer } from '@/lib/feed';
import {
  ApiError,
  handleRouteError,
  jsonOk,
  jsonError,
} from '@/lib/http';
import type { FeedResponse, FeedScope } from '@/types/api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ALLOWED_SCOPES: readonly FeedScope[] = [
  'All',
  'Official',
  'Comp Sci',
  '300L',
  'Clubs',
];

/**
 * GET /api/feed?scope=All|Official|Comp Sci|300L|Clubs
 *
 * Returns pilot spaces, pinned official notices (with cohort read-rate and the
 * caller's acknowledgement state) and scoped feed posts.
 *
 * Unauthenticated callers still receive public content, flagged with
 * `authenticated: false`, so the Phase 1 shell can stay in preview mode.
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const scopeParam = url.searchParams.get('scope');

    if (scopeParam && !ALLOWED_SCOPES.includes(scopeParam as FeedScope)) {
      return jsonError(
        'BAD_REQUEST',
        `"scope" must be one of: ${ALLOWED_SCOPES.join(', ')}.`
      );
    }

    const scope = (scopeParam as FeedScope | null) ?? 'All';
    const session = await getSessionState();

    if (session.status === 'profile_required') {
      throw new ApiError(
        'PROFILE_REQUIRED',
        'Your Supabase account has no GSU Connect profile yet. Ask ICT to import your registry record.'
      );
    }

    const viewer: FeedViewer | null =
      session.status === 'ready'
        ? {
            userId: session.userId,
            fullName: session.fullName,
            roles: session.activeRoles,
          }
        : null;

    const feed: FeedResponse = await getFeed({ scope, viewer });
    return jsonOk(feed);
  } catch (error) {
    return handleRouteError(error);
  }
}
