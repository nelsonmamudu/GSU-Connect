import 'dotenv/config';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';
import {
  spaces,
  units,
  type Campus,
  type NewSpace,
  type NewUnit,
  type Unit,
  type UnitType,
} from './schema';

type SeedDb = NodePgDatabase<typeof schema>;

interface UnitSeedInput {
  code: string;
  name: string;
  type: UnitType;
  campus: Campus;
  parentCode: string | null;
  isActive?: boolean;
}

const UNIT_SEED_DATA: UnitSeedInput[] = [
  // Root University
  {
    code: 'GSU',
    name: 'Gombe State University',
    type: 'university',
    campus: 'Tudun Wada',
    parentCode: null,
  },

  // Campuses & Core Directorates / Schools
  {
    code: 'CAMPUS-TW',
    name: 'Tudun Wada Main Campus',
    type: 'directorate',
    campus: 'Tudun Wada',
    parentCode: 'GSU',
  },
  {
    code: 'CAMPUS-DUK',
    name: 'Dukku Campus',
    type: 'directorate',
    campus: 'Dukku',
    parentCode: 'GSU',
  },
  {
    code: 'CAMPUS-MS',
    name: 'Malam Sidi Campus',
    type: 'directorate',
    campus: 'Malam Sidi',
    parentCode: 'GSU',
  },
  {
    code: 'DIR-ICT',
    name: 'Directorate of Information and Communication Technology',
    type: 'directorate',
    campus: 'Tudun Wada',
    parentCode: 'GSU',
  },
  {
    code: 'SPGS',
    name: 'School of Postgraduate Studies',
    type: 'school',
    campus: 'Tudun Wada',
    parentCode: 'GSU',
  },

  // 7 Faculties + College of Medical Sciences
  {
    code: 'FAC-SCI',
    name: 'Faculty of Science',
    type: 'faculty',
    campus: 'Tudun Wada',
    parentCode: 'GSU',
  },
  {
    code: 'FAC-ASS',
    name: 'Faculty of Arts and Social Sciences',
    type: 'faculty',
    campus: 'Tudun Wada',
    parentCode: 'GSU',
  },
  {
    code: 'FAC-EDU',
    name: 'Faculty of Education',
    type: 'faculty',
    campus: 'Tudun Wada',
    parentCode: 'GSU',
  },
  {
    code: 'FAC-LAW',
    name: 'Faculty of Law',
    type: 'faculty',
    campus: 'Tudun Wada',
    parentCode: 'GSU',
  },
  {
    code: 'FAC-PHA',
    name: 'Faculty of Pharmaceutical Sciences',
    type: 'faculty',
    campus: 'Tudun Wada',
    parentCode: 'GSU',
  },
  {
    code: 'FAC-AGR',
    name: 'Faculty of Agriculture',
    type: 'faculty',
    campus: 'Dukku',
    parentCode: 'GSU',
  },
  {
    code: 'FAC-ENV',
    name: 'Faculty of Environmental Sciences',
    type: 'faculty',
    campus: 'Malam Sidi',
    parentCode: 'GSU',
  },
  {
    code: 'COLMED',
    name: 'College of Medical Sciences',
    type: 'college',
    campus: 'Tudun Wada',
    parentCode: 'GSU',
  },

  // College of Medical Sciences -> Faculties
  {
    code: 'FAC-BMS',
    name: 'Faculty of Basic Medical Sciences',
    type: 'faculty',
    campus: 'Tudun Wada',
    parentCode: 'COLMED',
  },
  {
    code: 'FAC-BCS',
    name: 'Faculty of Basic Clinical Sciences',
    type: 'faculty',
    campus: 'Tudun Wada',
    parentCode: 'COLMED',
  },
  {
    code: 'FAC-CLS',
    name: 'Faculty of Clinical Sciences',
    type: 'faculty',
    campus: 'Tudun Wada',
    parentCode: 'COLMED',
  },

  // Departments: Faculty of Science (Phase 1 Pilot Priority)
  {
    code: 'CSC',
    name: 'Department of Computer Science',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-SCI',
  },
  {
    code: 'MTH',
    name: 'Department of Mathematics',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-SCI',
  },
  {
    code: 'STA',
    name: 'Department of Statistics',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-SCI',
  },
  {
    code: 'PHY',
    name: 'Department of Physics',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-SCI',
  },
  {
    code: 'CHM',
    name: 'Department of Chemistry',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-SCI',
  },
  {
    code: 'BIO',
    name: 'Department of Biological Sciences',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-SCI',
  },
  {
    code: 'BCH',
    name: 'Department of Biochemistry',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-SCI',
  },
  {
    code: 'MCB',
    name: 'Department of Microbiology',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-SCI',
  },
  {
    code: 'GLY',
    name: 'Department of Geology',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-SCI',
  },

  // Departments: Faculty of Arts and Social Sciences
  {
    code: 'ECO',
    name: 'Department of Economics',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-ASS',
  },
  {
    code: 'ENG',
    name: 'Department of English',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-ASS',
  },
  {
    code: 'GEO',
    name: 'Department of Geography',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-ASS',
  },
  {
    code: 'HIS',
    name: 'Department of History',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-ASS',
  },
  {
    code: 'POL',
    name: 'Department of Political Science',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-ASS',
  },
  {
    code: 'SOC',
    name: 'Department of Sociology',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-ASS',
  },
  {
    code: 'ACC',
    name: 'Department of Accounting',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-ASS',
  },
  {
    code: 'BUS',
    name: 'Department of Business Administration',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-ASS',
  },
  {
    code: 'PUB',
    name: 'Department of Public Administration',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-ASS',
  },
  {
    code: 'ISL',
    name: 'Department of Islamic Studies',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-ASS',
  },
  {
    code: 'CRS',
    name: 'Department of Christian Religious Studies',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-ASS',
  },

  // Departments: Faculty of Education
  {
    code: 'EDF',
    name: 'Department of Educational Foundations',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-EDU',
  },
  {
    code: 'SED',
    name: 'Department of Science Education',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-EDU',
  },
  {
    code: 'AED',
    name: 'Department of Arts and Social Science Education',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-EDU',
  },

  // Departments: Faculty of Law
  {
    code: 'PBL',
    name: 'Department of Public Law',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-LAW',
  },
  {
    code: 'PPL',
    name: 'Department of Private and Property Law',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-LAW',
  },
  {
    code: 'SHL',
    name: 'Department of Islamic Law',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-LAW',
  },

  // Departments: Faculty of Pharmaceutical Sciences
  {
    code: 'PCP',
    name: 'Department of Clinical Pharmacy and Pharmacy Practice',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-PHA',
  },
  {
    code: 'PCL',
    name: 'Department of Pharmacology and Toxicology',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-PHA',
  },
  {
    code: 'PCT',
    name: 'Department of Pharmaceutics and Pharmaceutical Technology',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-PHA',
  },
  {
    code: 'PMC',
    name: 'Department of Pharmaceutical and Medicinal Chemistry',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-PHA',
  },
  {
    code: 'PCG',
    name: 'Department of Pharmacognosy and Drug Development',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-PHA',
  },

  // Departments: Faculty of Agriculture (Dukku Campus)
  {
    code: 'AGE',
    name: 'Department of Agricultural Economics and Extension',
    type: 'department',
    campus: 'Dukku',
    parentCode: 'FAC-AGR',
  },
  {
    code: 'ANS',
    name: 'Department of Animal Science',
    type: 'department',
    campus: 'Dukku',
    parentCode: 'FAC-AGR',
  },
  {
    code: 'CPS',
    name: 'Department of Crop Science',
    type: 'department',
    campus: 'Dukku',
    parentCode: 'FAC-AGR',
  },
  {
    code: 'SLS',
    name: 'Department of Soil Science',
    type: 'department',
    campus: 'Dukku',
    parentCode: 'FAC-AGR',
  },

  // Departments: Faculty of Environmental Sciences (Malam Sidi Campus)
  {
    code: 'ARC',
    name: 'Department of Architecture',
    type: 'department',
    campus: 'Malam Sidi',
    parentCode: 'FAC-ENV',
  },
  {
    code: 'BLD',
    name: 'Department of Building',
    type: 'department',
    campus: 'Malam Sidi',
    parentCode: 'FAC-ENV',
  },
  {
    code: 'ESM',
    name: 'Department of Estate Management',
    type: 'department',
    campus: 'Malam Sidi',
    parentCode: 'FAC-ENV',
  },
  {
    code: 'URP',
    name: 'Department of Urban and Regional Planning',
    type: 'department',
    campus: 'Malam Sidi',
    parentCode: 'FAC-ENV',
  },

  // Departments: College of Medical Sciences
  {
    code: 'ANA',
    name: 'Department of Human Anatomy',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-BMS',
  },
  {
    code: 'PHS',
    name: 'Department of Human Physiology',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-BMS',
  },
  {
    code: 'MBM',
    name: 'Department of Medical Biochemistry',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-BMS',
  },
  {
    code: 'CHP',
    name: 'Department of Chemical Pathology',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-BCS',
  },
  {
    code: 'HAE',
    name: 'Department of Haematology and Blood Transfusion',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-BCS',
  },
  {
    code: 'MMP',
    name: 'Department of Medical Microbiology and Parasitology',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-BCS',
  },
  {
    code: 'MED',
    name: 'Department of Medicine',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-CLS',
  },
  {
    code: 'SUR',
    name: 'Department of Surgery',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-CLS',
  },
  {
    code: 'PAE',
    name: 'Department of Paediatrics',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-CLS',
  },
  {
    code: 'OBG',
    name: 'Department of Obstetrics and Gynaecology',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-CLS',
  },
  {
    code: 'CMM',
    name: 'Department of Community Medicine',
    type: 'department',
    campus: 'Tudun Wada',
    parentCode: 'FAC-CLS',
  },
];

interface SpaceSeedInput {
  slug: string;
  name: string;
  kind: NewSpace['kind'];
  unitCode: string | null;
  description: string;
  visibility: NonNullable<NewSpace['visibility']>;
  postingPolicy: NonNullable<NewSpace['postingPolicy']>;
}

const SPACE_SEED_DATA: SpaceSeedInput[] = [
  {
    slug: 'gsu-campus',
    name: 'GSU Campus',
    kind: 'campus',
    unitCode: 'GSU',
    description:
      'Official Gombe State University campus-wide announcements, academic calendar updates, and university notices.',
    visibility: 'open',
    postingPolicy: 'officials',
  },
  {
    slug: 'tudun-wada-campus',
    name: 'Tudun Wada Campus',
    kind: 'campus',
    unitCode: 'CAMPUS-TW',
    description:
      'Announcements, facility updates, and campus life for Tudun Wada Main Campus.',
    visibility: 'open',
    postingPolicy: 'officials',
  },
  {
    slug: 'dukku-campus',
    name: 'Dukku Campus',
    kind: 'campus',
    unitCode: 'CAMPUS-DUK',
    description:
      'Updates, transport notices, and community threads for GSU Dukku Campus.',
    visibility: 'open',
    postingPolicy: 'officials',
  },
  {
    slug: 'malam-sidi-campus',
    name: 'Malam Sidi Campus',
    kind: 'campus',
    unitCode: 'CAMPUS-MS',
    description:
      'Updates and academic notices for GSU Malam Sidi Campus.',
    visibility: 'open',
    postingPolicy: 'officials',
  },
  {
    slug: 'faculty-of-science',
    name: 'Faculty of Science',
    kind: 'faculty',
    unitCode: 'FAC-SCI',
    description:
      'Official Faculty of Science noticeboard, exam timetables, and faculty-wide academic discussions.',
    visibility: 'open',
    postingPolicy: 'staff_and_reps',
  },
  {
    slug: 'dept-computer-science',
    name: 'Department of Computer Science',
    kind: 'dept',
    unitCode: 'CSC',
    description:
      'Department of Computer Science notices, lab schedules, SIWES briefings, and seminar updates.',
    visibility: 'open',
    postingPolicy: 'staff_and_reps',
  },
  {
    slug: 'csc-100l',
    name: '100L Computer Science',
    kind: 'cohort',
    unitCode: 'CSC',
    description:
      'Cohort space for 100 Level Computer Science students — course updates, timetables, and peer Q&A.',
    visibility: 'request',
    postingPolicy: 'members',
  },
  {
    slug: 'csc-200l',
    name: '200L Computer Science',
    kind: 'cohort',
    unitCode: 'CSC',
    description:
      'Cohort space for 200 Level Computer Science students — course updates, lab sessions, and peer Q&A.',
    visibility: 'request',
    postingPolicy: 'members',
  },
  {
    slug: 'csc-300l',
    name: '300L Computer Science',
    kind: 'cohort',
    unitCode: 'CSC',
    description:
      'Cohort space for 300 Level Computer Science students — coursework, SIWES prep, and peer discussions.',
    visibility: 'request',
    postingPolicy: 'members',
  },
  {
    slug: 'csc-400l',
    name: '400L Computer Science',
    kind: 'cohort',
    unitCode: 'CSC',
    description:
      'Cohort space for 400 Level Computer Science finalists — project supervision updates, seminars, and clearance.',
    visibility: 'request',
    postingPolicy: 'members',
  },
  {
    slug: 'gsu-tech-community',
    name: 'GSU Computing & Tech Community',
    kind: 'community',
    unitCode: 'CSC',
    description:
      'Open student-led community for software engineering, AI, hackathons, and study groups at GSU.',
    visibility: 'open',
    postingPolicy: 'members',
  },
];

export async function seedGsuConnect(db: SeedDb) {
  return await db.transaction(async (tx) => {
    const unitByCode = new Map<string, Unit>();

    for (const item of UNIT_SEED_DATA) {
      const parentId = item.parentCode
        ? unitByCode.get(item.parentCode)?.id ?? null
        : null;

      if (item.parentCode && !parentId) {
        throw new Error(
          `Seed configuration error: parent unit "${item.parentCode}" must appear before "${item.code}".`
        );
      }

      const payload: NewUnit = {
        code: item.code,
        name: item.name,
        type: item.type,
        campus: item.campus,
        parentId,
        isActive: item.isActive ?? true,
      };

      const [upsertedUnit] = await tx
        .insert(units)
        .values(payload)
        .onConflictDoUpdate({
          target: units.code,
          set: {
            name: payload.name,
            type: payload.type,
            campus: payload.campus,
            parentId: payload.parentId,
            isActive: payload.isActive,
            updatedAt: new Date(),
          },
        })
        .returning();

      unitByCode.set(upsertedUnit.code, upsertedUnit);
    }

    const seededSpaces = [];

    for (const spaceItem of SPACE_SEED_DATA) {
      const unitId = spaceItem.unitCode
        ? unitByCode.get(spaceItem.unitCode)?.id ?? null
        : null;

      if (spaceItem.unitCode && !unitId) {
        throw new Error(
          `Seed configuration error: unit "${spaceItem.unitCode}" not found for space "${spaceItem.slug}".`
        );
      }

      const payload: NewSpace = {
        slug: spaceItem.slug,
        name: spaceItem.name,
        kind: spaceItem.kind,
        unitId,
        description: spaceItem.description,
        visibility: spaceItem.visibility,
        postingPolicy: spaceItem.postingPolicy,
      };

      const [upsertedSpace] = await tx
        .insert(spaces)
        .values(payload)
        .onConflictDoUpdate({
          target: spaces.slug,
          set: {
            name: payload.name,
            kind: payload.kind,
            unitId: payload.unitId,
            description: payload.description,
            visibility: payload.visibility,
            postingPolicy: payload.postingPolicy,
            updatedAt: new Date(),
          },
        })
        .returning();

      seededSpaces.push(upsertedSpace);
    }

    return {
      unitsCount: unitByCode.size,
      spacesCount: seededSpaces.length,
      rootUnitId: unitByCode.get('GSU')?.id ?? null,
      pilotFacultyId: unitByCode.get('FAC-SCI')?.id ?? null,
      pilotDepartmentId: unitByCode.get('CSC')?.id ?? null,
    };
  });
}

async function runCliSeed() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is required to run seed.');
  }

  const pool = new Pool({
    connectionString,
    ssl: /sslmode=disable/i.test(connectionString)
      ? undefined
      : { rejectUnauthorized: false },
  });
  const db = drizzle(pool, { schema });

  try {
    const summary = await seedGsuConnect(db);
    console.log('GSU Connect seed completed:', summary);
  } finally {
    await pool.end();
  }
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  (process.argv[1]?.endsWith('seed.ts') ?? false);

if (isDirectExecution) {
  runCliSeed().catch((err) => {
    console.error('GSU Connect seed failed:', err);
    process.exit(1);
  });
}
