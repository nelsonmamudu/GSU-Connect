// The lecturer side of class check-in, and who may open a session.
//
// 20261336 adds the one fact the rules could not answer — which lecturer teaches
// which course — and the reads and writes the lecturer screens need. These tests
// are the acceptance criteria for that, run against the composed chain with the
// same roles the app uses.
//
//   * the assigned lecturer opens their course; an unassigned lecturer in the
//     same department is refused, and a course nobody is assigned to can only be
//     opened by an admin or HOD, logged as an override;
//   * the default room radius is 150 m;
//   * the board is present / flagged / absent, with counts, and only for people
//     who may manage the session;
//   * a flag can be accepted (record stays, tag leaves 383) or refused (record is
//     removed, so it leaves 383 too);
//   * a student can be added by hand, once;
//   * ending the session freezes every one of those writes;
//   * courses are assigned and removed by an admin or HOD, in their own
//     department, and every assignment is logged;
//   * with class_checkin off, all of it is refused.
import assert from 'node:assert/strict';
import { asUser, callJson, classCheckinWorld, DEPT, OTHER_DEPT } from './class-checkin-fixture.mjs';

const q = (value) => String(value).replace(/'/g, "''");

export async function testClassCheckinLecturer() {
  const { db, ...ids } = await classCheckinWorld();
  try {
    // --- the assigned lecturer opens their own course ---------------------
    await asUser(db, ids.lecturer);
    const opened = await callJson(
      db,
      'public.open_class_checkin_session',
      `'CSC 301', 'Operating Systems', 'LT2', '300', now() + interval '1 minute', 11.15, 7.42, 150, '${q(DEPT)}'`,
    );
    assert.ok(opened.payload, `the assigned lecturer could not open: ${opened.error}`);
    const session = opened.payload;
    assert.equal(session.radius_m, 150, 'the room radius the sheet sends is kept');

    // --- an unassigned lecturer in the same department is refused --------
    // CSC 205 is assigned to the other lecturer, so this attempts a real class
    // nobody has given them (a course with an open session would report the
    // duplicate first, which is the happy-path check and is tested elsewhere).
    await asUser(db, ids.otherLecturer);
    const unassigned = await callJson(
      db,
      'public.open_class_checkin_session',
      `'CSC 205', 'Data Structures', 'LT1', '300', now() + interval '1 minute', null, null, 150, '${q(DEPT)}'`,
    );
    assert.match(
      String(unassigned.error || ''),
      /Only the lecturer assigned to this course can open check-in/,
      `an unassigned lecturer must be refused, got: ${unassigned.error}`,
    );

    // --- a course nobody is assigned to: lecturer no, HOD yes (logged) ---
    await asUser(db, ids.lecturer);
    const orphan = await callJson(
      db,
      'public.open_class_checkin_session',
      `'MTH 201', 'Calculus II', 'LT3', '300', now() + interval '1 minute', null, null, 150, '${q(DEPT)}'`,
    );
    assert.match(String(orphan.error || ''), /assigned to this course/);

    await asUser(db, ids.hod);
    const byHod = await callJson(
      db,
      'public.open_class_checkin_session',
      `'MTH 201', 'Calculus II', 'LT3', '300', now() + interval '1 minute', null, null, 150, '${q(DEPT)}'`,
    );
    assert.ok(byHod.payload, `an HOD must be able to open an unassigned course: ${byHod.error}`);
    const override = await db.query(
      `select action, actor_role, detail->>'on_behalf_of_lecturer' as override
         from public.class_checkin_events where session_id = $1`,
      [byHod.payload.id],
    );
    assert.equal(override.rows[0].action, 'opened');
    assert.equal(override.rows[0].override, 'true', 'the HOD opening is logged as an override');

    // --- the radius default the column carries ---------------------------
    const radiusDefault = await db.query(
      `select column_default from information_schema.columns
        where table_schema = 'public' and table_name = 'class_checkin_sessions' and column_name = 'radius_m'`,
    );
    assert.match(String(radiusDefault.rows[0].column_default), /150/, 'the room radius defaults to 150 m');

    // --- the lecturer's own list of classes -------------------------------
    await asUser(db, ids.lecturer);
    const mine = await callJson(db, 'public.list_my_course_assignments', 'current_date');
    assert.ok(Array.isArray(mine.payload), `the assignment list failed: ${mine.error}`);
    const codes = mine.payload.map((row) => row.course_code).sort();
    assert.deepEqual(codes, ['CSC 205', 'CSC 301', 'CSC 401'], 'only the courses assigned to this lecturer');
    assert.ok(mine.payload.every((row) => row.is_mine), 'all of them are theirs');
    const csc301 = mine.payload.find((row) => row.course_code === 'CSC 301');
    assert.equal(csc301.open_session_id, session.id, 'the open session is reported on the row');

    // An admin sees the department's courses, including ones they do not teach.
    await asUser(db, ids.hod);
    const deptList = await callJson(db, 'public.list_my_course_assignments', 'current_date');
    assert.ok(deptList.payload.length >= 3);

    // A student has no teaching list at all.
    await asUser(db, ids.student);
    const studentList = await callJson(db, 'public.list_my_course_assignments', 'current_date');
    assert.match(String(studentList.error || ''), /Only a lecturer can start attendance/);

    // --- a student sorts into present, then a far one into flagged --------
    await asUser(db, ids.student);
    const present = await callJson(
      db,
      'public.submit_class_checkin',
      `'${session.id}', '${session.code}', 'device-a', 'granted', 11.1502, 7.4201, 12`,
    );
    assert.ok(present.payload, `the first check-in failed: ${present.error}`);

    await asUser(db, ids.classRep);
    const far = await callJson(
      db,
      'public.submit_class_checkin',
      `'${session.id}', '${session.code}', 'device-b', 'granted', 11.1600, 7.4200, 20`,
    );
    assert.ok(far.payload, `the far check-in failed: ${far.error}`);
    assert.equal(far.payload.flag, 'far_from_room');

    // --- the board --------------------------------------------------------
    await asUser(db, ids.lecturer);
    const board = await callJson(db, 'public.fetch_class_checkin_board', `'${session.id}'`);
    assert.ok(board.payload, `the board failed: ${board.error}`);
    assert.equal(board.payload.present.length, 1, 'one present');
    assert.equal(board.payload.flagged.length, 1, 'one flagged');
    assert.equal(board.payload.present[0].full_name, 'Amina Bello');
    assert.equal(board.payload.flagged[0].flag, 'far_from_room');
    assert.ok(board.payload.flagged[0].distance_m > 60, 'the flagged row keeps its distance');
    assert.equal(board.payload.session.attendee_count, 2, 'the count is present + flagged');
    assert.equal(board.payload.session.flagged_count, 1);
    assert.equal(board.payload.session.expected_count, 2, 'the class size is the approved students of that level');
    assert.equal(board.payload.absent.length, 0, 'nobody is missing once both are in');
    assert.match(board.payload.session.code, /^[A-HJ-NP-Z2-9]{6}$/, 'the board shows the current code');

    // The other lecturer cannot read it; the student cannot either.
    await asUser(db, ids.otherLecturer);
    const wrongLecturerBoard = await callJson(db, 'public.fetch_class_checkin_board', `'${session.id}'`);
    assert.match(String(wrongLecturerBoard.error || ''), /Not permitted|assigned|roster/i);
    await asUser(db, ids.student);
    const studentBoard = await callJson(db, 'public.fetch_class_checkin_board', `'${session.id}'`);
    assert.match(String(studentBoard.error || ''), /Not permitted to view this roster/);

    // --- 383 tags the flagged class, and only that row --------------------
    await asUser(db, ids.classRep);
    const tagged = await callJson(db, 'public.my_attendance_overview', '');
    const taggedCourse = tagged.payload.courses.find((course) => course.course_code === 'CSC 301');
    assert.equal(taggedCourse.classes[0].flagged, true, '383 says the class is flagged');
    assert.equal(taggedCourse.classes[0].flag, 'far_from_room', 'and with which flag');

    await asUser(db, ids.student);
    const clean = await callJson(db, 'public.my_attendance_overview', '');
    const cleanCourse = clean.payload.courses.find((course) => course.course_code === 'CSC 301');
    assert.equal(cleanCourse.classes[0].flagged, false, 'a clean record carries no tag');

    // --- accept the flag: record stays, tag leaves 383 --------------------
    await asUser(db, ids.lecturer);
    const accepted = await callJson(db, 'public.accept_class_checkin_flag', `'${far.payload.record_id}'`);
    assert.ok(accepted.payload, `accepting the flag failed: ${accepted.error}`);
    assert.equal(accepted.payload.flag, null);

    const afterAccept = await callJson(db, 'public.fetch_class_checkin_board', `'${session.id}'`);
    assert.equal(afterAccept.payload.flagged.length, 0, 'the flagged list is empty');
    assert.equal(afterAccept.payload.present.length, 2, 'and both records are present');

    await asUser(db, ids.classRep);
    const untagged = await callJson(db, 'public.my_attendance_overview', '');
    const untaggedCourse = untagged.payload.courses.find((course) => course.course_code === 'CSC 301');
    assert.equal(untaggedCourse.classes[0].flagged, false, 'the tag is gone once accepted');
    assert.equal(untaggedCourse.classes[0].status, 'present', 'and the record is still attendance');

    const acceptedLog = await db.query(
      `select action, detail->>'flag' as flag from public.class_checkin_events
        where session_id = $1 and action = 'accepted'`,
      [session.id],
    );
    assert.equal(acceptedLog.rows.length, 1, 'accepting a flag is logged');
    assert.equal(acceptedLog.rows[0].flag, 'far_from_room', 'with what was accepted');

    // --- refuse: the record is removed and leaves 383 ---------------------
    await asUser(db, ids.lecturer);
    const refused = await callJson(
      db,
      'public.refuse_class_checkin_record',
      `'${present.payload.record_id}', 'Not in the room'`,
    );
    assert.ok(refused.payload, `refusing failed: ${refused.error}`);
    assert.equal(refused.payload.removed, true);

    await asUser(db, ids.student);
    const afterRefuse = await callJson(db, 'public.my_attendance_overview', '');
    const refusedCourse = afterRefuse.payload.courses.find((course) => course.course_code === 'CSC 301');
    // The session is still open and this student now holds no record, so the
    // class is not counted at all yet — nothing of the refused check-in shows.
    assert.ok(
      !refusedCourse || !refusedCourse.classes.some((row) => row.session_id === session.id),
      'a refused record leaves 383',
    );

    const refusedLog = await db.query(
      `select detail->>'reason' as reason from public.class_checkin_events
        where session_id = $1 and action = 'refused'`,
      [session.id],
    );
    assert.equal(refusedLog.rows.length, 1);
    assert.match(refusedLog.rows[0].reason, /Not in the room/);

    // --- add a student by hand, once -------------------------------------
    await asUser(db, ids.lecturer);
    const added = await callJson(
      db,
      'public.add_class_checkin_by_hand',
      `'${session.id}', '${ids.student}', 'present', 'Was in the lab'`,
    );
    assert.ok(added.payload, `adding by hand failed: ${added.error}`);
    assert.equal(added.payload.student_id, ids.student);

    const addedAgain = await callJson(
      db,
      'public.add_class_checkin_by_hand',
      `'${session.id}', '${ids.student}', 'late', 'Corrected'`,
    );
    assert.ok(addedAgain.payload, `the second hand-add should update, not duplicate: ${addedAgain.error}`);
    assert.equal(addedAgain.payload.record_id, added.payload.record_id, 'the same record is updated');

    const handCount = await db.query(
      'select count(*)::int as n from public.class_checkin_records where session_id = $1 and student_id = $2',
      [session.id, ids.student],
    );
    assert.equal(handCount.rows[0].n, 1, 'one record per student');

    const afterAdd = await callJson(db, 'public.fetch_class_checkin_board', `'${session.id}'`);
    assert.equal(afterAdd.payload.absent.length, 0, 'the added student is no longer absent');

    await asUser(db, ids.student);
    const reAdded = await callJson(db, 'public.my_attendance_overview', '');
    const reAddedCourse = reAdded.payload.courses.find((course) => course.course_code === 'CSC 301');
    assert.equal(reAddedCourse.classes[0].status, 'present', 'the hand-added record is attendance again');

    // A student from another department cannot be added.
    await asUser(db, ids.lecturer);
    const wrongStudent = await callJson(
      db,
      'public.add_class_checkin_by_hand',
      `'${session.id}', '${ids.otherDept}', 'present', null`,
    );
    assert.match(String(wrongStudent.error || ''), /another department/);

    // --- ending freezes every write --------------------------------------
    const ended = await callJson(db, 'public.close_class_checkin_session', `'${session.id}', 'Lecture over'`);
    assert.equal(ended.payload, true);

    const lateAdd = await callJson(
      db,
      'public.add_class_checkin_by_hand',
      `'${session.id}', '${ids.otherLevel}', 'present', null`,
    );
    assert.match(String(lateAdd.error || ''), /frozen|ended/i);

    const lateRefuse = await callJson(db, 'public.refuse_class_checkin_record', `'${added.payload.record_id}', 'too late'`);
    assert.match(String(lateRefuse.error || ''), /frozen|ended/i);

    const lateSubmit = await asUser(db, ids.otherLevel).then(() =>
      callJson(db, 'public.submit_class_checkin', `'${session.id}', '${session.code}', 'device-c', 'granted', null, null, null`),
    );
    assert.match(String(lateSubmit.error || ''), /This session has closed/);

    // --- assignments: who may make them, and to whom ----------------------
    await asUser(db, ids.hod);
    const management = await callJson(db, 'public.list_course_lecturers', `'${q(DEPT)}'`);
    assert.ok(management.payload, `the admin list failed: ${management.error}`);
    assert.equal(management.payload.department, DEPT);
    assert.equal(management.payload.assignments.length, 3);
    assert.ok(management.payload.staff.some((person) => person.id === ids.lecturer), 'the picker lists the department staff');

    const assigned = await callJson(
      db,
      'public.assign_course_lecturer',
      `'${q(DEPT)}', '200', 'CSC 201', '${ids.otherLecturer}'`,
    );
    assert.ok(assigned.payload, `assigning failed: ${assigned.error}`);
    assert.equal(assigned.payload.course_code, 'CSC 201');

    // The newly assigned lecturer can now open that course.
    await asUser(db, ids.otherLecturer);
    const nowAssigned = await callJson(
      db,
      'public.open_class_checkin_session',
      `'CSC 201', 'Programming I', 'LT1', '200', now() + interval '1 minute', null, null, 150, '${q(DEPT)}'`,
    );
    assert.ok(nowAssigned.payload, `the newly assigned lecturer could not open: ${nowAssigned.error}`);
    const closedAgain = await callJson(
      db,
      'public.close_class_checkin_session',
      `'${nowAssigned.payload.id}', 'Done'`,
    );
    assert.equal(closedAgain.payload, true, 'the lecturer can end their own session');

    // An HOD cannot assign into another department, and a student cannot assign.
    await asUser(db, ids.hod);
    const otherDeptAssign = await callJson(
      db,
      'public.assign_course_lecturer',
      `'${q(OTHER_DEPT)}', '300', 'MAC 301', '${ids.lecturer}'`,
    );
    assert.match(String(otherDeptAssign.error || ''), /own department|choose a lecturer/i);

    await asUser(db, ids.student);
    const studentAssign = await callJson(
      db,
      'public.assign_course_lecturer',
      `'${q(DEPT)}', '300', 'CSC 999', '${ids.lecturer}'`,
    );
    assert.match(String(studentAssign.error || ''), /Only an admin or HOD/);

    // Removing an assignment is logged and takes the right away.
    await asUser(db, ids.hod);
    const removed = await callJson(db, 'public.remove_course_lecturer', `'${assigned.payload.id}'`);
    assert.equal(removed.payload, true);
    await asUser(db, ids.otherLecturer);
    const afterRemove = await callJson(
      db,
      'public.open_class_checkin_session',
      `'CSC 201', 'Programming I', 'LT1', '200', now() + interval '1 minute', null, null, 150, '${q(DEPT)}'`,
    );
    assert.match(String(afterRemove.error || ''), /assigned to this course/);

    const assignmentLog = await db.query(
      `select count(*)::int as n from public.class_checkin_events where action = 'assignment'`,
    );
    assert.ok(assignmentLog.rows[0].n >= 2, 'assigning and removing are logged');

    // --- the switch -------------------------------------------------------
    await db.exec(`update public.feature_flags set enabled = false where key = 'class_checkin'`);
    await asUser(db, ids.lecturer);
    const offBoard = await callJson(db, 'public.fetch_class_checkin_board', `'${session.id}'`);
    assert.match(String(offBoard.error || ''), /disabled/i);
    const offList = await callJson(db, 'public.list_my_course_assignments', 'current_date');
    assert.match(String(offList.error || ''), /disabled/i);
    await asUser(db, ids.hod);
    const offAssign = await callJson(
      db,
      'public.assign_course_lecturer',
      `'${q(DEPT)}', '300', 'CSC 111', '${ids.lecturer}'`,
    );
    assert.match(String(offAssign.error || ''), /disabled/i);
    await db.exec(`update public.feature_flags set enabled = true where key = 'class_checkin'`);

    console.log(
      'Class check-in lecturer: the assigned lecturer opens, an unassigned one is refused, an ' +
        'unassigned course needs an admin/HOD and is logged as an override; the board splits ' +
        'present/flagged/absent; 383 tags only the flagged class; accepting a flag clears the tag, ' +
        'refusing removes the record from 383; a hand-added student is one record; ending freezes ' +
        'every write; assignments are admin-only, department-scoped and logged; the switch refuses all of it.',
    );
  } finally {
    await db.close();
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  await testClassCheckinLecturer();
}
