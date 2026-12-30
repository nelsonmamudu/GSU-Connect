// The check-in code: one slice, twenty seconds, nothing behind it.
//
// The rule the product agreed is that only the current slice is valid. A code
// read off the board a moment ago, screenshotted, or passed on is refused, and
// so is one from the future. That is what this file tests, against the composed
// chain rather than the two files that first introduced the feature, so it
// asserts the rules the app actually ships.
//
// The shell's HMAC stub is md5(key || ':' || text) taking the first six bytes,
// which is what the SQL and the JS mirror below both read. That the client's
// WebCrypto HMAC-SHA256 derivation agrees with the SQL one is proved separately
// in tests/class-checkin.test.ts, against node:crypto rather than a stub.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  ALPHABET,
  asClient,
  asUser,
  callJson,
  classCheckinWorld,
  DEPT,
  ids,
} from './class-checkin-fixture.mjs';

const stepNow = () => Math.floor(Date.now() / 1000 / 20);

function stubCode(secret, step) {
  const bytes = createHash('md5').update(`${secret}:${step}`).digest();
  let code = '';
  for (let i = 0; i < 6; i += 1) code += ALPHABET[bytes[i] % ALPHABET.length];
  return code;
}

export async function testClassCheckinRotation() {
  const { db } = await classCheckinWorld();
  try {
    // Start near the beginning of a fresh 20 second window, so a derivation made
    // in JS and compared with one made in SQL cannot straddle a turn.
    const into = Date.now() % 20000;
    if (into > 12000) await new Promise((resolve) => setTimeout(resolve, 20000 - into + 300));

    await asUser(db, ids.lecturer);
    const opened = await callJson(
      db,
      'public.open_class_checkin_session',
      `'CSC 205', 'Data Structures', 'Hall B', '300', now() + interval '1 minute', null, null, 60, '${DEPT}'`,
    );
    assert.ok(opened.payload, `the session would not open: ${opened.error}`);
    const session = opened.payload;
    const secret = session.code_secret;

    assert.equal(typeof secret, 'string', 'the creator receives the session secret');
    assert.equal(secret.length, 64, 'a 32 byte secret');
    assert.equal(session.code_step_seconds, 20);
    assert.match(session.code, /^[A-HJ-NP-Z2-9]{6}$/);
    assert.notEqual(session.code, secret, 'the code is never the secret');
    assert.equal(session.code, stubCode(secret, session.code_step), 'open returns the current slice code');
    assert.ok(Math.abs(session.server_now_ms - Date.now()) < 5000, 'server_now_ms anchors the client clock');

    // The current slice is accepted.
    await asUser(db, ids.student);
    const current = await callJson(db, 'public.submit_class_checkin', `'${session.id}', '${session.code}', 'device-a', 'granted', null, null, null`);
    assert.ok(current.payload, `the current slice was refused: ${current.error}`);
    assert.equal(current.payload.already_checked_in, false);

    // One slice back — the code from twenty seconds ago — is refused, and says
    // so in words a student understands. Entered loosely, as someone would type
    // it off a photo.
    await asUser(db, ids.classRep);
    const previous = stubCode(secret, stepNow() - 1);
    assert.notEqual(previous, session.code, 'the previous slice is a different code');
    const oneBack = await asClient(db, `select public.submit_class_checkin('${session.id}', '${previous.toLowerCase().replace(/(.{3})/, '$1 ')}', 'device-b', 'granted', null, null, null)`);
    assert.ok(oneBack.error, 'a code from the previous slice must be refused');
    assert.match(oneBack.error, /has changed|not the one on the board/);

    // Two slices back and a future slice are simply wrong.
    await asUser(db, ids.classRep);
    const twoBack = await asClient(db, `select public.submit_class_checkin('${session.id}', '${stubCode(secret, stepNow() - 2)}', 'device-b', 'granted', null, null, null)`);
    assert.match(String(twoBack.error || ''), /has changed|not the one on the board/);

    const futureCode = stubCode(secret, stepNow() + 1);
    const known = new Set([session.code, previous, futureCode]);
    if (!known.has(futureCode)) {
      const future = await asClient(db, `select public.submit_class_checkin('${session.id}', '${futureCode}', 'device-b', 'granted', null, null, null)`);
      assert.match(String(future.error || ''), /not the one on the board/);
    }

    // A plain wrong entry gets the plain answer, not "that code has changed".
    const wrong = ['ZZZZZZ', 'QQQQQQ', 'XXXXXX'].find((code) => !known.has(code));
    const wrongAttempt = await asClient(db, `select public.submit_class_checkin('${session.id}', '${wrong}', 'device-b', 'granted', null, null, null)`);
    assert.match(String(wrongAttempt.error || ''), /not the one on the board/);

    // The roster: the creator gets the secret, another lecturer in the
    // department gets the code but never the secret, and the student list
    // carries neither.
    await asUser(db, ids.lecturer);
    const roster = await callJson(db, 'public.fetch_class_checkin_roster', `'${session.id}'`);
    assert.ok(roster.payload, `the roster was refused: ${roster.error}`);
    assert.deepEqual(Object.keys(roster.payload).sort(), ['attendees', 'session']);
    assert.equal(roster.payload.session.code_secret, secret);
    assert.equal(roster.payload.session.code, stubCode(secret, roster.payload.session.code_step));

    await asUser(db, ids.otherLecturer);
    const otherRoster = await callJson(db, 'public.fetch_class_checkin_roster', `'${session.id}'`);
    assert.equal(otherRoster.payload.session.code_secret, null, 'a non-creator gets no secret');
    assert.match(otherRoster.payload.session.code, /^[A-HJ-NP-Z2-9]{6}$/);

    await asUser(db, ids.student);
    const list = await callJson(db, 'public.list_active_class_checkin_sessions', '');
    assert.ok(Array.isArray(list.payload) && list.payload.length >= 1);
    for (const row of list.payload) {
      assert.equal('code' in row, false, 'the student list carries no code');
      assert.equal('code_secret' in row, false);
      assert.doesNotMatch(JSON.stringify(row), new RegExp(secret));
    }

    // Anon cannot execute the RPCs at all.
    await db.exec(`reset role`);
    await db.exec(`set request.jwt.claims = '{"role":"anon"}'`);
    await db.exec('begin');
    await db.exec('set local role anon');
    await assert.rejects(
      db.query(`select public.submit_class_checkin('${session.id}', '${session.code}', 'device-a', 'granted', null, null, null)`),
      /permission denied/i,
    );
    await db.exec('rollback');

    console.log(
      'class check-in rotation checks passed: the current slice accepted, the slice before it ' +
        'refused with "that code has changed", two slices back and a future slice refused, a wrong ' +
        'entry answered plainly, the SQL code equal to the JS mirror, secret creator-only, the ' +
        'student list leaking nothing, anon denied.',
    );
  } finally {
    await db.close();
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  await testClassCheckinRotation();
}
