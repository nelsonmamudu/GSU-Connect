import {
  and,
  desc,
  eq,
  gt,
  inArray,
  isNull,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import {
  acknowledgements,
  db,
  notices,
  posts,
  roleAssignments,
  spaces,
  units,
  users,
} from '@/db';
import type { AppRole, NoticeAudience, SpaceKind } from '@/db/schema';
import type {
  AuthorRole,
  FeedPost,
  OfficialNotice,
  PublishRole,
  ScopeFilter,
} from '@/types/gsu';
import type { FeedResponse, FeedScope, FeedSpace } from '@/types/api';

type ScopeTag = Exclude<ScopeFilter, 'All'>;

export interface FeedViewer {
  userId: string;
  fullName: string;
  roles: AppRole[];
}

const OFFICIAL_ROLES: ReadonlySet<AppRole> = new Set<AppRole>([
  'founder',
  'ict_admin',
  'management',
  'dean',
  'hod',
]);

const DEFAULT_REACH: Record<SpaceKind, number> = {
  campus: 2150,
  faculty: 620,
  dept: 620,
  cohort: 168,
  course: 180,
  community: 120,
  group: 120,
};

export function authorRoleFor(appRole: AppRole | null | undefined): AuthorRole {
  switch (appRole) {
    case 'founder':
    case 'ict_admin':
    case 'management':
      return 'Management';
    case 'dean':
    case 'hod':
      return 'HOD';
    case 'lecturer':
      return 'Lecturer';
    case 'course_rep':
      return 'Course Rep';
    default:
      return 'Student';
  }
}

export function publishRoleFor(appRole: AppRole | null | undefined): PublishRole {
  switch (appRole) {
    case 'course_rep':
      return 'Course Rep';
    case 'hod':
    case 'dean':
    case 'lecturer':
      return 'HOD';
    default:
      return 'Management';
  }
}

export function formatRelativeTime(value: Date | string | null): string {
  if (!value) return 'Just now';
  const date = value instanceof Date ? value : new Date(value);
  const diffMs = Date.now() - date.getTime();

  if (Number.isNaN(diffMs)) return 'Just now';
  if (diffMs < 60_000) return 'Just now';

  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}

function initialsFor(name: string): string {
  const parts = name
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return 'GS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function handleFor(name: string, fallbackId: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 18);
  return `@${slug || fallbackId.slice(0, 8)}`;
}

export function deriveScopeTags(input: {
  spaceSlug: string;
  spaceKind: SpaceKind;
  unitCode: string | null;
  role: AppRole | null;
  isNotice: boolean;
}): ScopeTag[] {
  const tags = new Set<ScopeTag>();
  const slug = input.spaceSlug;

  if (input.isNotice || (input.role && OFFICIAL_ROLES.has(input.role))) {
    tags.add('Official');
  }

  if (
    input.unitCode === 'CSC' ||
    slug.startsWith('csc-') ||
    slug.includes('computer-science')
  ) {
    tags.add('Comp Sci');
  }

  if (slug === 'csc-300l') {
    tags.add('300L');
  }

  if (input.spaceKind === 'community' || input.spaceKind === 'group') {
    tags.add('Clubs');
  }

  return Array.from(tags);
}

function fallbackHeadline(body: string): string {
  const firstLine = body.split('\n').find((line) => line.trim().length > 0);
  const candidate = (firstLine ?? body).trim();
  if (candidate.length <= 90) return candidate;
  return `${candidate.slice(0, 87).trimEnd()}...`;
}

function buildAudienceTags(audience: NoticeAudience | null): ScopeTag[] {
  const tags = new Set<ScopeTag>(['Official']);
  if (audience?.levels?.includes(300)) tags.add('300L');
  return Array.from(tags);
}

function attachmentLabel(
  attachments: Array<{ name: string; mimeType?: string }>
): FeedPost['attachment'] {
  const first = attachments[0];
  if (!first) return undefined;

  const lower = `${first.name} ${first.mimeType ?? ''}`.toLowerCase();
  const type: NonNullable<FeedPost['attachment']>['type'] = lower.includes('pdf')
    ? 'PDF'
    : lower.includes('ppt') || lower.includes('slide')
      ? 'Slide Deck'
      : 'Schedule';

  return {
    title: first.name,
    type,
    size: 'Attached',
  };
}

/**
 * Reads the pilot feed straight from Postgres, scoped to the requested chip.
 * Returns UI-ready shapes so the Phase 1 shell components stay untouched.
 */
export async function getFeed(params: {
  scope: FeedScope;
  viewer: FeedViewer | null;
}): Promise<FeedResponse> {
  const { scope, viewer } = params;

  const spaceRows = await db
    .select({
      id: spaces.id,
      slug: spaces.slug,
      name: spaces.name,
      kind: spaces.kind,
      description: spaces.description,
      visibility: spaces.visibility,
      postingPolicy: spaces.postingPolicy,
      unitId: spaces.unitId,
      unitCode: units.code,
      unitName: units.name,
    })
    .from(spaces)
    .leftJoin(units, eq(spaces.unitId, units.id))
    .orderBy(spaces.name);

  const feedSpaces: FeedSpace[] = spaceRows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    kind: row.kind,
    description: row.description,
    visibility: row.visibility,
    postingPolicy: row.postingPolicy,
    unitId: row.unitId,
    unitCode: row.unitCode,
    unitName: row.unitName,
  }));

  const noticeRows = await db
    .select({
      postId: posts.id,
      body: posts.body,
      createdAt: posts.createdAt,
      pinnedUntil: posts.pinnedUntil,
      requireAck: notices.requireAck,
      audience: notices.audience,
      reachEstimate: notices.reachEstimate,
      spaceId: spaces.id,
      spaceSlug: spaces.slug,
      spaceName: spaces.name,
      spaceKind: spaces.kind,
      unitCode: units.code,
      role: roleAssignments.role,
      authorName: users.fullName,
    })
    .from(posts)
    .innerJoin(notices, eq(notices.postId, posts.id))
    .innerJoin(spaces, eq(posts.spaceId, spaces.id))
    .innerJoin(users, eq(posts.authorId, users.id))
    .leftJoin(units, eq(spaces.unitId, units.id))
    .leftJoin(roleAssignments, eq(posts.postedAsRoleId, roleAssignments.id))
    .where(
      and(
        isNull(posts.deletedAt),
        or(isNull(posts.expiresAt), gt(posts.expiresAt, sql`now()`)),
        scopeCondition(scope, 'notice')
      )
    )
    .orderBy(sql`${posts.pinnedUntil} DESC NULLS LAST`, desc(posts.createdAt))
    .limit(25);

  const postRows = await db
    .select({
      postId: posts.id,
      body: posts.body,
      attachments: posts.attachments,
      type: posts.type,
      createdAt: posts.createdAt,
      spaceSlug: spaces.slug,
      spaceName: spaces.name,
      spaceKind: spaces.kind,
      unitCode: units.code,
      role: roleAssignments.role,
      authorName: users.fullName,
    })
    .from(posts)
    .innerJoin(spaces, eq(posts.spaceId, spaces.id))
    .innerJoin(users, eq(posts.authorId, users.id))
    .leftJoin(units, eq(spaces.unitId, units.id))
    .leftJoin(roleAssignments, eq(posts.postedAsRoleId, roleAssignments.id))
    .where(
      and(
        isNull(posts.deletedAt),
        or(isNull(posts.expiresAt), gt(posts.expiresAt, sql`now()`)),
        sql`${posts.type} <> 'notice'`,
        scopeCondition(scope, 'post')
      )
    )
    .orderBy(desc(posts.createdAt))
    .limit(40);

  const postIds = [
    ...noticeRows.map((row) => row.postId),
    ...postRows.map((row) => row.postId),
  ];

  const { ackCounts, myAcks } = await loadAcknowledgementState(
    postIds,
    viewer?.userId ?? null
  );

  const feedNotices: OfficialNotice[] = noticeRows.map((row) => {
    const audience = row.audience ?? {};
    const ackCount = ackCounts.get(row.postId) ?? 0;
    const total = row.reachEstimate ?? DEFAULT_REACH[row.spaceKind] ?? 168;
    const role = publishRoleFor(row.role);

    return {
      id: row.postId,
      title: audience.headline ?? fallbackHeadline(row.body),
      summary:
        audience.summary ??
        (row.body.length > 120 ? `${row.body.slice(0, 117).trimEnd()}...` : row.body),
      body: row.body,
      authorName: row.authorName,
      authorTitle:
        role === 'Course Rep'
          ? `${row.spaceName} Course Representative`
          : role === 'HOD'
            ? `Head of Department · ${row.spaceName}`
            : 'Gombe State University Management',
      role,
      departmentScope: row.spaceName,
      scopeTags: mergeTags(
        deriveScopeTags({
          spaceSlug: row.spaceSlug,
          spaceKind: row.spaceKind,
          unitCode: row.unitCode,
          role: row.role,
          isNotice: true,
        }),
        buildAudienceTags(audience)
      ),
      timestamp: formatRelativeTime(row.createdAt),
      priority: audience.priority ?? (row.requireAck ? 'Urgent' : 'Official'),
      venue: audience.venue ?? undefined,
      acknowledgedCount: ackCount,
      totalTargetStudents: Math.max(total, ackCount, 1),
      acknowledgedByMe: myAcks.has(row.postId),
      referenceCode:
        audience.referenceCode ??
        `GSU/${row.unitCode ?? 'REG'}/${row.postId.slice(0, 6).toUpperCase()}`,
    };
  });

  const feedPosts: FeedPost[] = postRows.map((row) => {
    const role = authorRoleFor(row.role);
    const isAcademicSpace =
      row.spaceKind === 'dept' ||
      row.spaceKind === 'faculty' ||
      row.spaceKind === 'cohort' ||
      row.spaceKind === 'course';

    return {
      id: row.postId,
      authorName: row.authorName,
      authorHandle: handleFor(row.authorName, row.postId),
      authorRole: role,
      authorMeta: `${role} · ${row.spaceName}`,
      avatarInitials: initialsFor(row.authorName),
      scopeTags: deriveScopeTags({
        spaceSlug: row.spaceSlug,
        spaceKind: row.spaceKind,
        unitCode: row.unitCode,
        role: row.role,
        isNotice: false,
      }),
      content: row.body,
      timestamp: formatRelativeTime(row.createdAt),
      isAcademicEssential:
        isAcademicSpace || role === 'Lecturer' || role === 'HOD',
      // Reactions and threaded replies arrive in a later phase; the schema has
      // no reactions/comments tables yet, so counters start at zero.
      kudosCount: 0,
      kudosByMe: false,
      helpfulCount: 0,
      helpfulByMe: false,
      commentsCount: 0,
      comments: [],
      attachment: attachmentLabel(row.attachments ?? []),
    };
  });

  return {
    authenticated: Boolean(viewer),
    viewer: {
      userId: viewer?.userId ?? null,
      fullName: viewer?.fullName ?? null,
      roles: viewer?.roles ?? [],
    },
    scope,
    notices: feedNotices,
    posts: feedPosts,
    spaces: feedSpaces,
    meta: {
      noticeCount: feedNotices.length,
      postCount: feedPosts.length,
      generatedAt: new Date().toISOString(),
    },
  };
}

function mergeTags(primary: ScopeTag[], secondary: ScopeTag[]): ScopeTag[] {
  return Array.from(new Set([...primary, ...secondary]));
}

function scopeCondition(
  scope: FeedScope,
  kind: 'notice' | 'post'
): SQL | undefined {
  switch (scope) {
    case 'Official':
      return kind === 'post'
        ? inArray(roleAssignments.role, [
            'management',
            'dean',
            'hod',
            'lecturer',
            'founder',
            'ict_admin',
          ])
        : undefined;
    case 'Comp Sci':
      return eq(units.code, 'CSC');
    case '300L':
      return eq(spaces.slug, 'csc-300l');
    case 'Clubs':
      return inArray(spaces.kind, ['community', 'group']);
    default:
      return undefined;
  }
}

async function loadAcknowledgementState(
  postIds: string[],
  viewerId: string | null
): Promise<{ ackCounts: Map<string, number>; myAcks: Set<string> }> {
  const ackCounts = new Map<string, number>();
  const myAcks = new Set<string>();

  if (postIds.length === 0) return { ackCounts, myAcks };

  const rows = await db
    .select({
      postId: acknowledgements.postId,
      total: sql<number>`count(*)::int`,
    })
    .from(acknowledgements)
    .where(inArray(acknowledgements.postId, postIds))
    .groupBy(acknowledgements.postId);

  for (const row of rows) {
    ackCounts.set(row.postId, Number(row.total));
  }

  if (viewerId) {
    const mine = await db
      .select({ postId: acknowledgements.postId })
      .from(acknowledgements)
      .where(
        and(
          eq(acknowledgements.userId, viewerId),
          inArray(acknowledgements.postId, postIds)
        )
      );

    for (const row of mine) {
      myAcks.add(row.postId);
    }
  }

  return { ackCounts, myAcks };
}

export function defaultReachFor(kind: SpaceKind): number {
  return DEFAULT_REACH[kind] ?? 168;
}
