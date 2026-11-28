import { and, eq, sql } from 'drizzle-orm';
import {
  acknowledgements,
  auditLog,
  db,
  notices,
  posts,
  spaces,
  units,
  users,
} from '@/db';
import type { NoticeAudience, SpaceKind } from '@/db/schema';
import type { ReadySession } from '@/lib/auth';
import { defaultReachFor, formatRelativeTime } from '@/lib/feed';
import { ApiError } from '@/lib/http';
import { authorizeAction, type PermissionAction } from '@/lib/permissions';
import type { ScopeFilter } from '@/types/gsu';
import type {
  AcknowledgementResponse,
  PublishNoticeRequest,
  PublishNoticeResponse,
} from '@/types/api';

const ROLE_TARGETS: Record<
  PublishNoticeRequest['role'],
  { spaceSlug: string; action: PermissionAction; referenceSegment: string }
> = {
  'Course Rep': {
    spaceSlug: 'csc-300l',
    action: 'post:pin',
    referenceSegment: 'REP',
  },
  HOD: {
    spaceSlug: 'dept-computer-science',
    action: 'notice:publish',
    referenceSegment: 'HOD',
  },
  Management: {
    spaceSlug: 'gsu-campus',
    action: 'notice:publish',
    referenceSegment: 'REG',
  },
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const VALID_SCOPE_TAGS: ReadonlySet<string> = new Set<Exclude<ScopeFilter, 'All'>>([
  'Official',
  'Comp Sci',
  '300L',
  'Clubs',
]);

interface TargetSpace {
  id: string;
  slug: string;
  name: string;
  kind: SpaceKind;
  unitId: string | null;
  unitCode: string | null;
  visibility: 'open' | 'request' | 'private';
  postingPolicy: 'officials' | 'staff_and_reps' | 'members';
}

async function resolveTargetSpace(input: PublishNoticeRequest): Promise<TargetSpace> {
  const mapping = ROLE_TARGETS[input.role];
  const wantedSlug = mapping.spaceSlug;

  const [row] = await db
    .select({
      id: spaces.id,
      slug: spaces.slug,
      name: spaces.name,
      kind: spaces.kind,
      unitId: spaces.unitId,
      unitCode: units.code,
      visibility: spaces.visibility,
      postingPolicy: spaces.postingPolicy,
    })
    .from(spaces)
    .leftJoin(units, eq(spaces.unitId, units.id))
    .where(eq(spaces.slug, wantedSlug))
    .limit(1);

  if (!row) {
    throw new ApiError(
      'NOT_FOUND',
      `Target space "${wantedSlug}" is missing. Run the GSU registry seed (npm run db:seed) first.`
    );
  }

  return row;
}

async function estimateReach(space: TargetSpace): Promise<number> {
  const levelMatch = space.slug.match(/(\d{3})l/);
  const level = levelMatch ? Number(levelMatch[1]) : null;

  const filters = [];
  if (space.unitId) filters.push(eq(users.departmentId, space.unitId));
  if (level) filters.push(eq(users.level, level));

  const [row] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(users)
    .where(filters.length ? and(...filters) : undefined);

  const measured = Number(row?.total ?? 0);
  return measured > 0 ? measured : defaultReachFor(space.kind);
}

function buildAudience(
  space: TargetSpace,
  input: PublishNoticeRequest,
  referenceCode: string
): NoticeAudience {
  const audience: NoticeAudience = {
    headline: input.title,
    summary:
      input.body.length > 150 ? `${input.body.slice(0, 147).trimEnd()}...` : input.body,
    priority: input.priority ?? 'Official',
    referenceCode,
  };

  if (input.venue) audience.venue = input.venue;

  if (space.kind === 'campus') {
    audience.campusWide = true;
  } else {
    if (space.unitId) audience.unitIds = [space.unitId];
    audience.spaceIds = [space.id];
    const levelMatch = space.slug.match(/(\d{3})l/);
    if (levelMatch) audience.levels = [Number(levelMatch[1])];
  }

  audience.userKinds = ['student', 'staff'];
  return audience;
}

function authorTitleFor(role: PublishNoticeRequest['role'], spaceName: string): string {
  switch (role) {
    case 'Course Rep':
      return `${spaceName} Course Representative · Computer Science`;
    case 'HOD':
      return `Head of Department, ${spaceName}`;
    default:
      return 'Gombe State University Management';
  }
}

export async function publishOfficialNotice(
  session: ReadySession,
  input: PublishNoticeRequest
): Promise<PublishNoticeResponse> {
  const mapping = ROLE_TARGETS[input.role];
  const space = await resolveTargetSpace(input);

  const campusWide = space.kind === 'campus';
  const action: PermissionAction =
    input.role === 'Management'
      ? campusWide
        ? 'notice:publish_campus'
        : 'notice:publish'
      : mapping.action;

  const decision = authorizeAction(session.context, action, {
    space: {
      id: space.id,
      kind: space.kind,
      unitId: space.unitId,
      visibility: space.visibility,
      postingPolicy: space.postingPolicy,
    },
    unitId: space.unitId,
    campusWide,
  });

  if (!decision.allowed) {
    throw new ApiError(
      'FORBIDDEN',
      decision.reason ||
        `Your account is not authorised to publish as ${input.role}.`
    );
  }

  const reachEstimate = await estimateReach(space);
  const referenceCode = `GSU/${space.unitCode ?? 'REG'}/${mapping.referenceSegment}/26/${Math.floor(
    10 + Math.random() * 89
  )}`;

  const audience = buildAudience(space, input, referenceCode);
  const pinnedUntil = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const requireAck = input.requireAck ?? true;

  const result = await db.transaction(async (tx) => {
    const [createdPost] = await tx
      .insert(posts)
      .values({
        spaceId: space.id,
        authorId: session.userId,
        postedAsRoleId: decision.matchedRoleAssignmentId ?? null,
        type: 'notice',
        body: input.body,
        attachments: [],
        pinnedUntil,
      })
      .returning();

    const [createdNotice] = await tx
      .insert(notices)
      .values({
        postId: createdPost.id,
        audience,
        requireAck,
        escalateAfterHours: input.escalateAfterHours ?? null,
        escalationChannel: input.escalationChannel ?? null,
        reachEstimate,
      })
      .returning();

    // Publishing implies the author has read their own memo.
    await tx
      .insert(acknowledgements)
      .values({ postId: createdPost.id, userId: session.userId })
      .onConflictDoNothing();

    const [auditEntry] = await tx
      .insert(auditLog)
      .values({
        actorId: session.userId,
        action: 'notice:publish',
        targetType: 'post',
        targetId: createdPost.id,
        metadata: {
          requestedRole: input.role,
          matchedRole: decision.matchedRole ?? null,
          spaceSlug: space.slug,
          campusWide,
          requireAck,
          priority: audience.priority,
          referenceCode,
        },
      })
      .returning();

    return { createdPost, createdNotice, auditEntry };
  });

  const scopeTags = (input.scopeTags ?? []).filter((tag): tag is Exclude<ScopeFilter, 'All'> =>
    VALID_SCOPE_TAGS.has(tag)
  );

  return {
    postId: result.createdPost.id,
    auditLogId: result.auditEntry.id,
    space: { id: space.id, slug: space.slug, name: space.name },
    notice: {
      id: result.createdPost.id,
      title: input.title,
      summary: audience.summary ?? input.body.slice(0, 150),
      body: input.body,
      authorName: session.fullName,
      authorTitle: authorTitleFor(input.role, space.name),
      role: input.role,
      departmentScope: space.name,
      scopeTags: scopeTags.length ? scopeTags : ['Official'],
      timestamp: formatRelativeTime(result.createdPost.createdAt),
      priority: audience.priority ?? 'Official',
      venue: input.venue ?? undefined,
      acknowledgedCount: 1,
      totalTargetStudents: reachEstimate,
      acknowledgedByMe: true,
      referenceCode,
    },
  };
}

export async function toggleNoticeAcknowledgement(
  session: ReadySession,
  postId: string
): Promise<AcknowledgementResponse> {
  if (!UUID_PATTERN.test(postId)) {
    throw new ApiError(
      'BAD_REQUEST',
      'Notice ids must be UUIDs issued by /api/feed.'
    );
  }

  const [target] = await db
    .select({
      postId: posts.id,
      spaceId: posts.spaceId,
      authorId: posts.authorId,
      type: posts.type,
      deletedAt: posts.deletedAt,
      reachEstimate: notices.reachEstimate,
      spaceKind: spaces.kind,
    })
    .from(posts)
    .innerJoin(notices, eq(notices.postId, posts.id))
    .innerJoin(spaces, eq(posts.spaceId, spaces.id))
    .where(eq(posts.id, postId))
    .limit(1);

  if (!target || target.deletedAt) {
    throw new ApiError('NOT_FOUND', 'That notice no longer exists.');
  }

  const decision = authorizeAction(session.context, 'notice:acknowledge', {
    post: {
      id: target.postId,
      spaceId: target.spaceId,
      authorId: target.authorId,
      type: target.type,
    },
    spaceId: target.spaceId,
  });

  if (!decision.allowed) {
    throw new ApiError('FORBIDDEN', decision.reason);
  }

  const [existing] = await db
    .select({ postId: acknowledgements.postId })
    .from(acknowledgements)
    .where(
      and(
        eq(acknowledgements.postId, postId),
        eq(acknowledgements.userId, session.userId)
      )
    )
    .limit(1);

  let acknowledged: boolean;

  if (existing) {
    await db
      .delete(acknowledgements)
      .where(
        and(
          eq(acknowledgements.postId, postId),
          eq(acknowledgements.userId, session.userId)
        )
      );
    acknowledged = false;
  } else {
    await db
      .insert(acknowledgements)
      .values({ postId, userId: session.userId })
      .onConflictDoNothing();
    acknowledged = true;
  }

  const [countRow] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(acknowledgements)
    .where(eq(acknowledgements.postId, postId));

  const acknowledgedCount = Number(countRow?.total ?? 0);
  const totalTargetStudents =
    target.reachEstimate ?? defaultReachFor(target.spaceKind);

  return {
    postId,
    acknowledged,
    acknowledgedCount,
    totalTargetStudents,
    readRatePercent: Math.min(
      100,
      Math.round((acknowledgedCount / Math.max(totalTargetStudents, 1)) * 100)
    ),
  };
}

