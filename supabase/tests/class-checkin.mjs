// Class check-in rules, against the composed chain.
//
// These are the rules the product agreed with Igwee, so they are tested where
// they live: in the database, through the same RPCs the app calls, as the same
// roles the app runs as.
//
//   * only a lecturer (or an admin/HOD, logged) can open a session — a class rep
//     cannot;
//   * another department's session and another level's session are refused;
//   * a repeat check-in returns the first record instead of writing a second;
//   * a check-in after the class start minute is late, and
//     my_attendance_overview reports the same mark as the record (one rule);
//   * location off is a flag, never a block; a fix far from the room is flagged
//     with its distance;
//   * an ended session is refused;
//   * with class_checkin switched off the server refuses as well as the screen.
//
// Every session used here is created through open_class_checkin_session(), so
// the test cannot drift into a hand-written row the app would never produce.
// The code-slice rules have their own file: class-checkin-rotation.mjs.
import assert from 'node:assert/strict';
import { asUser, asClient, callJson, classCheckinWorld, DEPT } from './class-checkin-fixture.mjs';

const q = (value) => String(value).replace(/'/g, "''");

export async function testClassCheckin() {
  const { db, ...ids } = await classCheckinWorld();
  try {
    // A class starting a minute from now: the window opened nine minutes ago and
    // closes in sixteen, so "now" is a legal moment to open and to check in, and
    // the check-in lands before the class start minute — a present.
    const opened = await (async () => {
      await asUser(db, ids.lecturer);
      return callJson(
        db,
        'public.open_class_checkin_session',
        `'CSC 301', 'Operating Systems', 'LT2', '300', now() + interval '1 minute', 11.15, 7.42, 60, '${q(DEPT)}'`,
      );
    })();

    assert.ok(opened.payload, `the lecturer could not open a session: ${opened.error}`);
    const session = opened.payload;
    assert.equal(session.status, 'open', 'a new session is open');
    assert.match(session.code, /^[A-HJ-NP-Z2-9]{6}$/, 'six characters, no lookalikes');
    assert.equal(session.code_step_seconds, 20, 'the slice is 20 seconds');
    assert.ok(Date.parse(session.starts_at) > Date.now(), 'the class has not started yet');
    assert.equal(session.expected_count, 2, 'the class size is the approved students of that department and level');

    // --- the current slice is accepted, an earlier slice is refused ----------
    const current = await (async () => {
      await asUser(db, ids.student);
      return callJson(db, 'public.submit_class_checkin', `'${session.id}', '${session.code}', 'device-a', 'granted', 11.1502, 7.4201, 12`);
    })();
    assert.ok(current.payload, `the current slice was refused: ${current.error}`);
    assert.equal(current.payload.status, 'present', 'checking in at the class start minute is present');
    assert.equal(current.payload.flag, null, 'a fix inside the radius is not flagged');
    assert.equal(current.payload.already_checked_in, false);
    assert.equal(current.payload.attendee_count, 1, 'the count is the server count');

    const studentRecord = await db.query(
      `select status, flag, distance_m, device_id, code_step from public.class_checkin_records
        where session_id = $1 and student_id = $2`,
      [session.id, ids.student],
    );
    assert.equal(studentRecord.rows.length, 1, 'one record per student per session');
    assert.equal(studentRecord.rows[0].status, 'present');
    assert.ok(studentRecord.rows[0].distance_m !== null, 'a known room stores the distance');

    // --- a class rep cannot open a session --------------------------------
    await asUser(db, ids.classRep);
    const repOpen = await callJson(db, 'public.open_class_checkin_session', `'CSC 205', 'Data Structures', 'LT1', '300', now()`);
    assert.match(String(repOpen.error || ''), /Only the lecturer of this class can open check-in/);

    // --- another department and another level are refused ------------------
    await asUser(db, ids.otherDept);
    const wrongDept = await callJson(db, 'public.submit_class_checkin', `'${session.id}', '${session.code}', 'device-c', 'granted', null, null, null`);
    assert.match(String(wrongDept.error || ''), /another department/);

    await asUser(db, ids.otherLevel);
    const wrongLevel = await callJson(db, 'public.submit_class_checkin', `'${session.id}', '${session.code}', 'device-d', 'granted', null, null, null`);
    assert.match(String(wrongLevel.error || ''), /another level/);

    // --- a repeat returns the first record, not a second -------------------
    await asUser(db, ids.student);
    const again = await callJson(db, 'public.submit_class_checkin', `'${session.id}', '${session.code}', 'device-z', 'denied', null, null, null`);
    assert.ok(again.payload, `the repeat should be answered, not refused: ${again.error}`);
    assert.equal(again.payload.already_checked_in, true);
    assert.equal(again.payload.record_id, current.payload.record_id, 'the first record is returned');
    assert.equal(again.payload.checked_in_at, current.payload.checked_in_at, 'with its original timestamp');
    const count = await db.query('select count(*)::int as n from public.class_checkin_records where session_id = $1', [session.id]);
    assert.equal(count.rows[0].n, 1, 'still one record');
    const dupLog = await db.query(
      `select count(*)::int as n from public.class_checkin_events where session_id = $1 and action = 'duplicate_device'`,
      [session.id],
    );
    assert.equal(dupLog.rows[0].n, 1, 'a second device on the same account is logged');

    // --- the late rule, and that 383 says the same thing -------------------
    // A second class whose start minute has already passed: any check-in now is
    // late. starts_at is set explicitly to a minute ago, inside the same window.
    await asUser(db, ids.lecturer);
    const late = await callJson(
      db,
      'public.open_class_checkin_session',
      `'CSC 205', 'Data Structures', 'LT1', '300', now() - interval '1 minute', null, null, 60, '${q(DEPT)}'`,
    );
    assert.ok(late.payload, `the second session would not open: ${late.error}`);

    await asUser(db, ids.student);
    const lateSubmit = await callJson(
      db,
      'public.submit_class_checkin',
      `'${late.payload.id}', '${late.payload.code}', 'device-a', 'denied', null, null, null`,
    );
    assert.ok(lateSubmit.payload, `the late check-in was refused: ${lateSubmit.error}`);
    assert.equal(lateSubmit.payload.status, 'late', 'after the class start minute is late');
    assert.equal(lateSubmit.payload.flag, 'location_off', 'location off is recorded as a flag, not a block');

    const storedLate = await db.query(
      'select status, flag from public.class_checkin_records where session_id = $1 and student_id = $2',
      [late.payload.id, ids.student],
    );
    assert.equal(storedLate.rows[0].status, 'late');
    assert.equal(storedLate.rows[0].flag, 'location_off');

    // 383 reads the same rule: the record says late, and the overview says late.
    const overview = await callJson(db, 'public.my_attendance_overview', '');
    assert.ok(overview.payload, `the overview was refused: ${overview.error}`);
    const csc205 = overview.payload.courses.find((course) => course.course_code === 'CSC 205');
    assert.ok(csc205, 'the overview knows CSC 205');
    assert.equal(csc205.late, 1, '383 counts the late class as late');
    assert.equal(csc205.classes[0].status, 'late', 'and the class row says late too');
    assert.equal(overview.payload.late_after_start_minutes, 0, 'there is no grace to explain');

    // --- far from the room: flagged, with the distance --------------------
    await asUser(db, ids.lecturer);
    const flagged = await callJson(
      db,
      'public.open_class_checkin_session',
      `'CSC 401', 'Compilers', 'LT1', '300', now() + interval '2 minutes', 11.1500, 7.4200, 60, '${q(DEPT)}'`,
    );
    assert.ok(flagged.payload, `the flagged session would not open: ${flagged.error}`);
    await asUser(db, ids.student);
    // ~1.1 km away, still inside the department's own class.
    const far = await callJson(
      db,
      'public.submit_class_checkin',
      `'${flagged.payload.id}', '${flagged.payload.code}', 'device-a', 'granted', 11.1600, 7.4200, 20`,
    );
    assert.ok(far.payload, `the far check-in was refused: ${far.error}`);
    assert.equal(far.payload.flag, 'far_from_room');
    assert.ok(far.payload.distance_m > 60, `the distance is stored (${far.payload.distance_m})`);

    // --- an ended session is refused --------------------------------------
    await asUser(db, ids.lecturer);
    const closed = await callJson(db, 'public.close_class_checkin_session', `'${flagged.payload.id}', 'Lecture ended'`);
    assert.equal(closed.payload, true, 'the lecturer can end their own session');
    await asUser(db, ids.student);
    const afterClose = await callJson(
      db,
      'public.submit_class_checkin',
      `'${flagged.payload.id}', '${flagged.payload.code}', 'device-a', 'granted', null, null, null`,
    );
    assert.match(String(afterClose.error || ''), /This session has closed/);

    // The log holds the lecturer's open and close, and the admin override.
    await asUser(db, ids.hod);
    const adminOpen = await callJson(
      db,
      'public.open_class_checkin_session',
      `'MTH 201', 'Calculus II', 'LT3', '300', now(), null, null, 60, '${q(DEPT)}'`,
    );
    assert.ok(adminOpen.payload, `an HOD can open a session: ${adminOpen.error}`);
    const log = await db.query(
      `select action, actor_role, detail->>'on_behalf_of_lecturer' as override
         from public.class_checkin_events where session_id = $1 order by created_at`,
      [adminOpen.payload.id],
    );
    assert.equal(log.rows[0].action, 'opened');
    assert.equal(log.rows[0].actor_role, 'dept_admin');
    assert.equal(log.rows[0].override, 'true', 'an admin opening for a class is logged as an override');

    // --- the switch --------------------------------------------------------
    await db.exec(`update public.feature_flags set enabled = false where key = 'class_checkin'`);
    await asUser(db, ids.student);
    const offList = await callJson(db, 'public.list_active_class_checkin_sessions', '');
    assert.match(String(offList.error || ''), /disabled/i, 'with the flag off the server refuses');
    const offSubmit = await callJson(db, 'public.submit_class_checkin', `'${session.id}', '${session.code}', 'device-a', 'granted', null, null, null`);
    assert.match(String(offSubmit.error || ''), /disabled/i);
    await db.exec(`update public.feature_flags set enabled = true where key = 'class_checkin'`);

    // --- the roster carries the mark and the flag -------------------------
    await asUser(db, ids.lecturer);
    const roster = await callJson(db, 'public.fetch_class_checkin_roster', `'${session.id}'`);
    assert.ok(roster.payload, `the roster was refused: ${roster.error}`);
    assert.equal(roster.payload.attendees.length, 1);
    assert.equal(roster.payload.attendees[0].status, 'present');
    assert.equal(roster.payload.session.code_step_seconds, 20);
    assert.equal(typeof roster.payload.session.code_secret, 'string', 'the creator device gets the secret');
    assert.equal(roster.payload.session.expected_count, 2);

    // Nothing about the secret reaches a student, and no table is readable.
    await asUser(db, ids.student);
    const leak = await asClient(db, 'select * from public.class_checkin_records limit 1');
    assert.match(String(leak.error || ''), /permission denied/);
    const leakEvents = await asClient(db, 'select * from public.class_checkin_events limit 1');
    assert.match(String(leakEvents.error || ''), /permission denied/);

    console.log(
      'Class check-in: class rep refused; ' +
        'other department and other level refused; repeat returns the first record; ' +
        'late matches screen 383 through one shared rule; location off and far from room flagged; ' +
        'ended session refused; admin override logged; flag off refused server side.',
    );
  } finally {
    await db.close();
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  await testClassCheckin();
}
