// The reports a lecturer keeps after the class (screens 386 and 395).
//
// 20261337 adds three things and no more: the list of past sessions with their
// counts, one course's report with the students under 75 percent, and the
// warning that goes to the students who were not there. The acceptance criteria
// these tests hold it to:
//
//   * the list is the lecturer's own classes (their own session, or the course
//     they are assigned) — a colleague who teaches something else sees nothing,
//     and a student is refused outright;
//   * counts are real: present, late and absent add up to the class size, and a
//     student with no record is the one counted absent;
//   * the course report counts every session of that course, averages them, and
//     lists only the students under 75 percent, with attended-of-total;
//   * the warning reaches exactly the absent students, needs a real message, is
//     refused to anyone who does not manage the class, and is logged as warned;
//   * with class_checkin off, all three are refused.
import assert from 'node:assert/strict';
import { asUser, callJson, classCheckinWorld, DEPT } from './class-checkin-fixture.mjs';

const q = (value) => String(value).replace(/'/g, "''");

/** A third student in the class, so a session can have someone absent. */
const absentee = '11111111-1111-4111-8111-111111111199';

export async function testClassCheckinReports() {
  const { db, ...ids } = await classCheckinWorld();
  try {
    await db.exec('set session_replication_role = replica');
    await db.exec(`insert into auth.users (id, email) values ('${absentee}', '${absentee}@gsu.edu.ng') on conflict (id) do nothing`);
    await db.exec(`
      insert into public.profiles (id, full_name, role, status, department, level, matric_no, email)
      values ('${absentee}', 'Sani Garba', 'student', 'approved', '${DEPT}', '300', 'GSU/2024/999', '${absentee}@gsu.edu.ng')
      on conflict (id) do update set status = 'approved'
    `);
    await db.exec('set session_replication_role = origin');

    // --- sessions that have already happened -----------------------------
    // A report is read after the window has closed, and no client path can open
    // a session in the past (the rules refuse it, correctly). These rows are
    // fixtures: the sessions and their records as an earlier week left them.
    const insertSession = async (id, daysAgo) => {
      await db.exec(`
        insert into public.class_checkin_sessions (
          id, created_by, department, level, course_code, course_title, venue,
          session_date, code_secret, active, expires_at, starts_at, opens_at,
          status, radius_m, venue_lat, venue_lng
        ) values (
          '${id}', '${ids.lecturer}', '${q(DEPT)}', '300', 'CSC 301', 'Operating Systems', 'LT2',
          (now() - interval '${daysAgo} days')::date, repeat('a', 64), false,
          now() - interval '${daysAgo} days' + interval '15 minutes',
          now() - interval '${daysAgo} days',
          now() - interval '${daysAgo} days' - interval '10 minutes',
          'closed', 150, 11.15, 7.42
        )
      `);
    };
    const insertRecord = async (sessionId, student, daysAgo, status) => {
      await db.exec(`
        insert into public.class_checkin_records (
          session_id, student_id, checked_in_at, status, distance_m
        ) values (
          '${sessionId}', '${student}', now() - interval '${daysAgo} days', '${status}', 12
        )
        on conflict (session_id, student_id) do nothing
      `);
    };

    const firstId = '22222222-2222-4222-8222-222222222201';
    const secondId = '22222222-2222-4222-8222-222222222202';
    await db.exec('set session_replication_role = replica');
    await insertSession(firstId, 3);
    await insertSession(secondId, 1);
    for (const student of [ids.student, ids.classRep]) {
      await insertRecord(firstId, student, 3, 'present');
    }
    await insertRecord(firstId, ids.student, 3, 'late'); // one row only, the first wins
    for (const student of [ids.student, ids.classRep, absentee]) {
      await insertRecord(secondId, student, 1, 'present');
    }
    await db.exec('set session_replication_role = origin');

    const first = { id: firstId };

    // --- 386: the lecturer's own list ------------------------------------
    await asUser(db, ids.lecturer);
    const list = await callJson(db, 'public.list_my_checkin_reports', '40');
    assert.ok(list.payload, `the report list failed: ${list.error}`);
    assert.equal(list.payload.length, 2, 'two past sessions');
    const row = list.payload[1];
    assert.equal(row.session_id, first.id, 'the older session is last');
    assert.equal(row.course_code, 'CSC 301');
    assert.equal(row.present, 2, 'two students came');
    assert.equal(row.late, 0);
    assert.equal(row.absent, 1, 'the third never checked in');
    assert.equal(row.expected, 3, 'the class size is the three approved students');
    assert.equal(row.present + row.late + row.absent, row.expected, 'the counts add up');

    // A colleague who teaches a different course cannot see it.
    await asUser(db, ids.otherLecturer);
    const colleague = await callJson(db, 'public.list_my_checkin_reports', '40');
    assert.equal(colleague.payload.length, 0, 'another lecturer does not see this class');

    // Students never get reports.
    await asUser(db, ids.student);
    const asStudent = await callJson(db, 'public.list_my_checkin_reports', '40');
    assert.match(String(asStudent.error || ''), /Only the lecturer or an admin/);

    // The HOD of the department does.
    await asUser(db, ids.hod);
    const asHod = await callJson(db, 'public.list_my_checkin_reports', '40');
    assert.equal(asHod.payload.length, 2, 'the HOD sees their department’s classes');
    assert.equal(asHod.payload[1].present, 2);

    // --- 395: one course, every session, who is under 75% ----------------
    await asUser(db, ids.lecturer);
    const report = await callJson(db, 'public.course_attendance_report', `'${first.id}'`);
    assert.ok(report.payload, `the course report failed: ${report.error}`);
    assert.equal(report.payload.course_code, 'CSC 301');
    assert.equal(report.payload.session_count, 2, 'both sessions of the course are in it');
    assert.equal(report.payload.sessions.length, 2);
    // The report lists the sessions oldest first.
    assert.equal(report.payload.sessions[0].present, 2);
    assert.equal(report.payload.sessions[0].percentage, 67, 'two of three is 67 percent');
    assert.equal(report.payload.sessions[1].present, 3);
    assert.equal(report.payload.sessions[1].percentage, 100, 'everyone came to the recent class');
    assert.equal(report.payload.average_percentage, 84, 'the two sessions average 84');

    const attention = report.payload.needs_attention;
    assert.equal(attention.length, 1, 'only the student who was not there is under 75');
    assert.equal(attention[0].student_id, absentee);
    assert.equal(attention[0].attended, 1);
    assert.equal(attention[0].total, 2);
    assert.equal(attention[0].percentage, 50);

    // Another lecturer cannot open the report of a course they do not teach.
    await asUser(db, ids.otherLecturer);
    const otherReport = await callJson(db, 'public.course_attendance_report', `'${first.id}'`);
    assert.match(String(otherReport.error || ''), /Not permitted/);

    // --- 386: the warning -------------------------------------------------
    // Only the student with no record on that session gets one.
    await asUser(db, ids.lecturer);
    const empty = await callJson(db, 'public.notify_class_checkin_absentees', `'${first.id}', '  '`);
    assert.match(String(empty.error || ''), /short message/);

    const warned = await callJson(
      db,
      'public.notify_class_checkin_absentees',
      `'${first.id}', 'You missed CSC 301. Come and see me after the next class.'`,
    );
    assert.ok(warned.payload, `the warning failed: ${warned.error}`);
    assert.equal(warned.payload.sent, 1, 'one student was absent');

    const notifications = await db.query(
      `select user_id, kind, title, body from public.notifications where entity_id = '${first.id}'`,
    );
    assert.equal(notifications.rows.length, 1);
    assert.equal(notifications.rows[0].user_id, absentee);
    assert.equal(notifications.rows[0].kind, 'system');
    assert.match(String(notifications.rows[0].title), /Missed CSC 301/);
    assert.match(String(notifications.rows[0].body), /Come and see me/);

    const warningLog = await db.query(
      `select detail from public.class_checkin_events where action = 'warned' and session_id = '${first.id}'`,
    );
    assert.equal(warningLog.rows.length, 1, 'the warning is logged');
    assert.equal(warningLog.rows[0].detail.students, 1);

    // Nobody else can send it: not a student, not the colleague.
    await asUser(db, ids.student);
    const studentWarn = await callJson(db, 'public.notify_class_checkin_absentees', `'${first.id}', 'Hello'`);
    assert.match(String(studentWarn.error || ''), /Not permitted/);
    await asUser(db, ids.otherLecturer);
    const colleagueWarn = await callJson(db, 'public.notify_class_checkin_absentees', `'${first.id}', 'Hello'`);
    assert.match(String(colleagueWarn.error || ''), /Not permitted/);

    // --- the switch -------------------------------------------------------
    await db.exec(`update public.feature_flags set enabled = false where key = 'class_checkin'`);
    await asUser(db, ids.lecturer);
    const offList = await callJson(db, 'public.list_my_checkin_reports', '40');
    assert.match(String(offList.error || ''), /disabled/i);
    const offReport = await callJson(db, 'public.course_attendance_report', `'${first.id}'`);
    assert.match(String(offReport.error || ''), /disabled/i);
    const offWarn = await callJson(db, 'public.notify_class_checkin_absentees', `'${first.id}', 'Hello'`);
    assert.match(String(offWarn.error || ''), /disabled/i);
    await db.exec(`update public.feature_flags set enabled = true where key = 'class_checkin'`);

    console.log(
      'Class check-in reports: the past-session list carries real present/late/absent counts and the ' +
        'class size they add up to; only the course lecturer, their HOD and the founder see it; the ' +
        'course report counts every session of that course, averages them and lists only the students ' +
        'under 75 percent; the warning reaches exactly the absent students, needs a real message, is ' +
        'refused to everyone else and is logged as warned; the switch refuses all three.',
    );
  } finally {
    await db.close();
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  await testClassCheckinReports();
}
