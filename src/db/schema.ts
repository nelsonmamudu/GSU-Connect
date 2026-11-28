import { sql, relations } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';

// ============================================================================
// PostgreSQL Enums
// ============================================================================

export const unitTypeEnum = pgEnum('unit_type', [
  'university',
  'college',
  'faculty',
  'department',
  'school',
  'directorate',
]);

export const campusEnum = pgEnum('campus', [
  'Tudun Wada',
  'Dukku',
  'Malam Sidi',
  'Other',
]);

export const userKindEnum = pgEnum('user_kind', [
  'student',
  'staff',
  'alumni',
  'applicant',
]);

export const userStatusEnum = pgEnum('user_status', [
  'pending',
  'verified',
  'suspended',
]);

export const appRoleEnum = pgEnum('app_role', [
  'founder',
  'ict_admin',
  'management',
  'dean',
  'hod',
  'lecturer',
  'course_rep',
  'club_exec',
  'moderator',
  'student',
  'alumni_applicant',
]);

export const spaceKindEnum = pgEnum('space_kind', [
  'campus',
  'faculty',
  'dept',
  'cohort',
  'course',
  'community',
  'group',
]);

export const spaceVisibilityEnum = pgEnum('space_visibility', [
  'open',
  'request',
  'private',
]);

export const postingPolicyEnum = pgEnum('posting_policy', [
  'officials',
  'staff_and_reps',
  'members',
]);

export const spaceMemberRoleEnum = pgEnum('space_member_role', [
  'member',
  'exec',
  'owner',
]);

export const membershipSourceEnum = pgEnum('membership_source', [
  'auto',
  'joined',
  'invited',
]);

export const postTypeEnum = pgEnum('post_type', [
  'post',
  'notice',
  'poll',
  'question',
  'event',
]);

export const escalationChannelEnum = pgEnum('escalation_channel', [
  'email',
  'sms',
  'whatsapp',
]);

export const reportTargetTypeEnum = pgEnum('report_target_type', [
  'post',
  'user',
  'space',
  'comment',
]);

export const reportStatusEnum = pgEnum('report_status', [
  'open',
  'actioned',
  'dismissed',
]);

// ============================================================================
// JSONB Payload Types
// ============================================================================

export interface UserPrivacySettings {
  showEmail?: boolean;
  showPhone?: boolean;
  showMatricOrStaffNo?: boolean;
  allowDirectMessages?: 'everyone' | 'department' | 'none';
  searchable?: boolean;
}

export interface PostAttachment {
  id: string;
  kind: 'image' | 'pdf' | 'document' | 'link';
  url: string;
  name: string;
  mimeType?: string;
  sizeBytes?: number;
}

export interface NoticeAudience {
  campusWide?: boolean;
  unitIds?: string[];
  spaceIds?: string[];
  userKinds?: Array<'student' | 'staff' | 'alumni' | 'applicant'>;
  levels?: number[];
  /**
   * Presentation metadata captured by the Phase 1 notice composer.
   * Stored inside the existing `audience` jsonb payload, so no extra columns
   * (or migrations) are needed to round-trip a composed memo.
   */
  headline?: string;
  summary?: string;
  venue?: string;
  priority?: 'Official' | 'Urgent';
  referenceCode?: string;
}

// ============================================================================
// 1. Units (Self-Referencing Organizational Tree)
// ============================================================================

export const units = pgTable(
  'units',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    parentId: uuid('parent_id').references((): AnyPgColumn => units.id, {
      onDelete: 'restrict',
    }),
    type: unitTypeEnum('type').notNull(),
    name: text('name').notNull(),
    code: text('code').notNull().unique(),
    campus: campusEnum('campus').notNull().default('Tudun Wada'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index('units_parent_id_idx').on(table.parentId),
    index('units_type_idx').on(table.type),
    index('units_campus_idx').on(table.campus),
    index('units_is_active_idx').on(table.isActive),
  ]
);

// ============================================================================
// 2. Users (Profiles & Verification Status)
// ============================================================================

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    authUserId: uuid('auth_user_id').notNull().unique(),
    kind: userKindEnum('kind').notNull(),
    fullName: text('full_name').notNull(),
    email: text('email').notNull().unique(),
    phone: text('phone'),
    matricOrStaffNo: text('matric_or_staff_no').unique(),
    status: userStatusEnum('status').notNull().default('pending'),
    departmentId: uuid('department_id').references(() => units.id, {
      onDelete: 'set null',
    }),
    level: integer('level'),
    privacySettings: jsonb('privacy_settings')
      .$type<UserPrivacySettings>()
      .notNull()
      .default({
        showEmail: false,
        showPhone: false,
        showMatricOrStaffNo: false,
        allowDirectMessages: 'department',
        searchable: true,
      }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check(
      'users_level_range_check',
      sql`${table.level} IS NULL OR (${table.level} >= 100 AND ${table.level} <= 600)`
    ),
    index('users_department_id_idx').on(table.departmentId),
    index('users_kind_idx').on(table.kind),
    index('users_status_idx').on(table.status),
    index('users_dept_level_idx').on(table.departmentId, table.level),
  ]
);

// ============================================================================
// 3. Spaces (Campfire Spaces)
// ============================================================================

export const spaces = pgTable(
  'spaces',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    kind: spaceKindEnum('kind').notNull(),
    unitId: uuid('unit_id').references(() => units.id, {
      onDelete: 'set null',
    }),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    description: text('description'),
    visibility: spaceVisibilityEnum('visibility').notNull().default('open'),
    postingPolicy: postingPolicyEnum('posting_policy')
      .notNull()
      .default('members'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index('spaces_kind_idx').on(table.kind),
    index('spaces_unit_id_idx').on(table.unitId),
    index('spaces_visibility_idx').on(table.visibility),
  ]
);

// ============================================================================
// 4. Role Assignments (Scoped RBAC)
// ============================================================================

export const roleAssignments = pgTable(
  'role_assignments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: appRoleEnum('role').notNull(),
    scopeUnitId: uuid('scope_unit_id').references(() => units.id, {
      onDelete: 'cascade',
    }),
    scopeSpaceId: uuid('scope_space_id').references(() => spaces.id, {
      onDelete: 'cascade',
    }),
    grantedBy: uuid('granted_by').references(() => users.id, {
      onDelete: 'set null',
    }),
    startsAt: timestamp('starts_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    endsAt: timestamp('ends_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index('role_assignments_user_id_idx').on(table.userId),
    index('role_assignments_role_idx').on(table.role),
    index('role_assignments_scope_unit_id_idx').on(table.scopeUnitId),
    index('role_assignments_scope_space_id_idx').on(table.scopeSpaceId),
    index('role_assignments_user_role_idx').on(table.userId, table.role),
  ]
);

// ============================================================================
// 5. Memberships (Space Membership)
// ============================================================================

export const memberships = pgTable(
  'memberships',
  {
    spaceId: uuid('space_id')
      .notNull()
      .references(() => spaces.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    roleInSpace: spaceMemberRoleEnum('role_in_space')
      .notNull()
      .default('member'),
    source: membershipSourceEnum('source').notNull().default('joined'),
    isMuted: boolean('is_muted').notNull().default(false),
    joinedAt: timestamp('joined_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.spaceId, table.userId] }),
    index('memberships_user_id_idx').on(table.userId),
    index('memberships_space_role_idx').on(table.spaceId, table.roleInSpace),
  ]
);

// ============================================================================
// 6. Posts (Feed Items)
// ============================================================================

export const posts = pgTable(
  'posts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    spaceId: uuid('space_id')
      .notNull()
      .references(() => spaces.id, { onDelete: 'cascade' }),
    authorId: uuid('author_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    postedAsRoleId: uuid('posted_as_role_id').references(
      () => roleAssignments.id,
      { onDelete: 'set null' }
    ),
    type: postTypeEnum('type').notNull().default('post'),
    body: text('body').notNull(),
    attachments: jsonb('attachments')
      .$type<PostAttachment[]>()
      .notNull()
      .default([]),
    pinnedUntil: timestamp('pinned_until', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index('posts_space_created_at_idx').on(table.spaceId, table.createdAt),
    index('posts_author_id_idx').on(table.authorId),
    index('posts_type_idx').on(table.type),
    index('posts_pinned_until_idx').on(table.pinnedUntil),
    index('posts_deleted_at_idx').on(table.deletedAt),
  ]
);

// ============================================================================
// 7. Notices (Metadata for Official / Scoped Notices)
// ============================================================================

export const notices = pgTable(
  'notices',
  {
    postId: uuid('post_id')
      .primaryKey()
      .references(() => posts.id, { onDelete: 'cascade' }),
    audience: jsonb('audience').$type<NoticeAudience>().notNull(),
    requireAck: boolean('require_ack').notNull().default(false),
    escalateAfterHours: integer('escalate_after_hours'),
    escalationChannel: escalationChannelEnum('escalation_channel'),
    reachEstimate: integer('reach_estimate'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index('notices_require_ack_idx').on(table.requireAck)]
);

// ============================================================================
// 8. Acknowledgements (Must-Read Notice Tracking)
// ============================================================================

export const acknowledgements = pgTable(
  'acknowledgements',
  {
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    acknowledgedAt: timestamp('acknowledged_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.postId, table.userId] }),
    index('acknowledgements_user_id_idx').on(table.userId),
    index('acknowledgements_acknowledged_at_idx').on(table.acknowledgedAt),
  ]
);

// ============================================================================
// 9. Reports (Moderation & Safety Reports)
// ============================================================================

export const reports = pgTable(
  'reports',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    reporterId: uuid('reporter_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    targetType: reportTargetTypeEnum('target_type').notNull(),
    targetId: text('target_id').notNull(),
    reason: text('reason').notNull(),
    details: text('details'),
    status: reportStatusEnum('status').notNull().default('open'),
    reviewedBy: uuid('reviewed_by').references(() => users.id, {
      onDelete: 'set null',
    }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index('reports_status_idx').on(table.status),
    index('reports_target_idx').on(table.targetType, table.targetId),
    index('reports_reporter_id_idx').on(table.reporterId),
    index('reports_reviewed_by_idx').on(table.reviewedBy),
  ]
);

// ============================================================================
// 10. Audit Log (Append-Only Action Log)
// ============================================================================

export const auditLog = pgTable(
  'audit_log',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    actorId: uuid('actor_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    action: text('action').notNull(),
    targetType: text('target_type').notNull(),
    targetId: text('target_id').notNull(),
    metadata: jsonb('metadata')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('audit_log_actor_id_idx').on(table.actorId),
    index('audit_log_action_idx').on(table.action),
    index('audit_log_target_idx').on(table.targetType, table.targetId),
    index('audit_log_created_at_idx').on(table.createdAt),
  ]
);

// ============================================================================
// Drizzle Relations
// ============================================================================

export const unitsRelations = relations(units, ({ one, many }) => ({
  parent: one(units, {
    fields: [units.parentId],
    references: [units.id],
    relationName: 'unit_hierarchy',
  }),
  children: many(units, { relationName: 'unit_hierarchy' }),
  users: many(users),
  spaces: many(spaces),
  scopedRoleAssignments: many(roleAssignments),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  department: one(units, {
    fields: [users.departmentId],
    references: [units.id],
  }),
  roleAssignments: many(roleAssignments, { relationName: 'user_roles' }),
  grantedRoleAssignments: many(roleAssignments, {
    relationName: 'granted_roles',
  }),
  memberships: many(memberships),
  posts: many(posts),
  acknowledgements: many(acknowledgements),
  filedReports: many(reports, { relationName: 'reporter_reports' }),
  reviewedReports: many(reports, { relationName: 'reviewer_reports' }),
  auditEntries: many(auditLog),
}));

export const spacesRelations = relations(spaces, ({ one, many }) => ({
  unit: one(units, {
    fields: [spaces.unitId],
    references: [units.id],
  }),
  memberships: many(memberships),
  posts: many(posts),
  scopedRoleAssignments: many(roleAssignments),
}));

export const roleAssignmentsRelations = relations(
  roleAssignments,
  ({ one, many }) => ({
    user: one(users, {
      fields: [roleAssignments.userId],
      references: [users.id],
      relationName: 'user_roles',
    }),
    grantedByUser: one(users, {
      fields: [roleAssignments.grantedBy],
      references: [users.id],
      relationName: 'granted_roles',
    }),
    scopeUnit: one(units, {
      fields: [roleAssignments.scopeUnitId],
      references: [units.id],
    }),
    scopeSpace: one(spaces, {
      fields: [roleAssignments.scopeSpaceId],
      references: [spaces.id],
    }),
    posts: many(posts),
  })
);

export const membershipsRelations = relations(memberships, ({ one }) => ({
  space: one(spaces, {
    fields: [memberships.spaceId],
    references: [spaces.id],
  }),
  user: one(users, {
    fields: [memberships.userId],
    references: [users.id],
  }),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
  space: one(spaces, {
    fields: [posts.spaceId],
    references: [spaces.id],
  }),
  author: one(users, {
    fields: [posts.authorId],
    references: [users.id],
  }),
  postedAsRole: one(roleAssignments, {
    fields: [posts.postedAsRoleId],
    references: [roleAssignments.id],
  }),
  notice: one(notices, {
    fields: [posts.id],
    references: [notices.postId],
  }),
  acknowledgements: many(acknowledgements),
}));

export const noticesRelations = relations(notices, ({ one }) => ({
  post: one(posts, {
    fields: [notices.postId],
    references: [posts.id],
  }),
}));

export const acknowledgementsRelations = relations(
  acknowledgements,
  ({ one }) => ({
    post: one(posts, {
      fields: [acknowledgements.postId],
      references: [posts.id],
    }),
    user: one(users, {
      fields: [acknowledgements.userId],
      references: [users.id],
    }),
  })
);

export const reportsRelations = relations(reports, ({ one }) => ({
  reporter: one(users, {
    fields: [reports.reporterId],
    references: [users.id],
    relationName: 'reporter_reports',
  }),
  reviewer: one(users, {
    fields: [reports.reviewedBy],
    references: [users.id],
    relationName: 'reviewer_reports',
  }),
}));

export const auditLogRelations = relations(auditLog, ({ one }) => ({
  actor: one(users, {
    fields: [auditLog.actorId],
    references: [users.id],
  }),
}));

// ============================================================================
// Inferred TypeScript Types ($inferSelect / $inferInsert)
// ============================================================================

export type Unit = typeof units.$inferSelect;
export type NewUnit = typeof units.$inferInsert;

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type RoleAssignment = typeof roleAssignments.$inferSelect;
export type NewRoleAssignment = typeof roleAssignments.$inferInsert;

export type Space = typeof spaces.$inferSelect;
export type NewSpace = typeof spaces.$inferInsert;

export type Membership = typeof memberships.$inferSelect;
export type NewMembership = typeof memberships.$inferInsert;

export type Post = typeof posts.$inferSelect;
export type NewPost = typeof posts.$inferInsert;

export type Notice = typeof notices.$inferSelect;
export type NewNotice = typeof notices.$inferInsert;

export type Acknowledgement = typeof acknowledgements.$inferSelect;
export type NewAcknowledgement = typeof acknowledgements.$inferInsert;

export type Report = typeof reports.$inferSelect;
export type NewReport = typeof reports.$inferInsert;

export type AuditLogEntry = typeof auditLog.$inferSelect;
export type NewAuditLogEntry = typeof auditLog.$inferInsert;

// Enum union helper types
export type UnitType = (typeof unitTypeEnum.enumValues)[number];
export type Campus = (typeof campusEnum.enumValues)[number];
export type UserKind = (typeof userKindEnum.enumValues)[number];
export type UserStatus = (typeof userStatusEnum.enumValues)[number];
export type AppRole = (typeof appRoleEnum.enumValues)[number];
export type SpaceKind = (typeof spaceKindEnum.enumValues)[number];
export type SpaceVisibility = (typeof spaceVisibilityEnum.enumValues)[number];
export type PostingPolicy = (typeof postingPolicyEnum.enumValues)[number];
export type SpaceMemberRole = (typeof spaceMemberRoleEnum.enumValues)[number];
export type MembershipSource = (typeof membershipSourceEnum.enumValues)[number];
export type PostType = (typeof postTypeEnum.enumValues)[number];
export type EscalationChannel =
  (typeof escalationChannelEnum.enumValues)[number];
export type ReportTargetType = (typeof reportTargetTypeEnum.enumValues)[number];
export type ReportStatus = (typeof reportStatusEnum.enumValues)[number];
