import { eq } from 'drizzle-orm';
import { auditLog, db, reports } from '@/db';
import type { ReadySession } from '@/lib/auth';
import { ApiError } from '@/lib/http';
import { authorizeAction } from '@/lib/permissions';
import type {
  CreateReportRequest,
  CreateReportResponse,
} from '@/types/api';

const REASON_MAX_LENGTH = 200;
const DETAILS_MAX_LENGTH = 2000;

export async function createAnonymizedReport(
  session: ReadySession,
  input: CreateReportRequest
): Promise<CreateReportResponse> {
  const decision = authorizeAction(session.context, 'report:create', {
    unitId: session.permissionUser.departmentId,
  });

  if (!decision.allowed) {
    throw new ApiError('FORBIDDEN', decision.reason);
  }

  const [created] = await db
    .insert(reports)
    .values({
      reporterId: session.userId,
      targetType: input.targetType ?? 'post',
      targetId: input.targetId,
      reason: input.reason.slice(0, REASON_MAX_LENGTH),
      details: input.details?.slice(0, DETAILS_MAX_LENGTH) ?? null,
    })
    .returning();

  await db.insert(auditLog).values({
    actorId: session.userId,
    action: 'report:create',
    targetType: 'report',
    targetId: created.id,
    metadata: {
      // The report body is deliberately excluded from the audit trail so the
      // anonymised safety queue is the only place its contents live.
      reportedTargetType: created.targetType,
      reportedTargetId: created.targetId,
      reason: created.reason,
    },
  });

  return {
    id: created.id,
    status: 'open',
    receiptCode: `RPT-${created.id.slice(0, 8).toUpperCase()}`,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function listOpenReports(session: ReadySession) {
  const decision = authorizeAction(session.context, 'report:review', {});
  if (!decision.allowed) {
    throw new ApiError('FORBIDDEN', decision.reason);
  }

  return db.select().from(reports).where(eq(reports.status, 'open')).limit(100);
}
