import { asc, eq } from 'drizzle-orm';
import { db, units } from '@/db';
import type { Campus } from '@/db/schema';
import { handleRouteError, jsonOk } from '@/lib/http';
import type { RegistryResponse, RegistryUnit } from '@/types/api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Active GSU registry tree for pickers, verification and scoped authoring.
 * Public read: contains no personal data.
 */
export async function GET() {
  try {
    const rows = await db
      .select({
        id: units.id,
        code: units.code,
        name: units.name,
        type: units.type,
        campus: units.campus,
        parentId: units.parentId,
        isActive: units.isActive,
      })
      .from(units)
      .where(eq(units.isActive, true))
      .orderBy(asc(units.name));

    const registryUnits: RegistryUnit[] = rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      type: row.type,
      campus: row.campus,
      parentId: row.parentId,
      isActive: row.isActive,
    }));

    const campuses = registryUnits.filter(
      (unit) => unit.type === 'directorate' && unit.code.startsWith('CAMPUS-')
    );

    const campusOptions = Array.from(
      new Set(registryUnits.map((unit) => unit.campus))
    ) as Campus[];

    const colleges = registryUnits.filter((unit) => unit.type === 'college');
    const faculties = registryUnits.filter((unit) => unit.type === 'faculty');
    const departments = registryUnits.filter(
      (unit) => unit.type === 'department'
    );

    const body: RegistryResponse = {
      university: registryUnits.find((unit) => unit.type === 'university') ?? null,
      campusOptions,
      campuses,
      colleges,
      faculties,
      departments,
      counts: {
        campuses: campuses.length,
        colleges: colleges.length,
        faculties: faculties.length,
        departments: departments.length,
      },
      generatedAt: new Date().toISOString(),
    };

    return jsonOk(body);
  } catch (error) {
    return handleRouteError(error);
  }
}
