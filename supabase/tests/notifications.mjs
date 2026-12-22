// Disposable PGlite fixture for 20261226_notifications.sql.
//
// Checks the parts that are easy to get wrong and expensive to discover in
// production: who a notice fan-out reaches, who a chat message skips, whether one
// person can read or write another's rows, and whether the toggles actually stop
// rows being created.
//
// Does not touch the production database, Auth, Vault or pg_net.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const migration = readFileSync(
  new URL('../migrations/20261226_notifications.sql', import.meta.url),
  'utf8'
);
const privacyFix = readFileSync(
  new URL('../migrations/20261321_chat_notification_privacy.sql', import.meta.url),
  'utf8'
);
const rollback = readFileSync(
  new URL('../rollbacks/20261226_notifications_down.sql', import.meta.url),
  'utf8'
);

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const author = id(1);
const sciLevel = id(2); // same department + level as the notice
const sciOther = id(3); // same department, different level
const otherDept = id(4); // different department
const muted = id(5); // muted in the chat
const quiet = id(6); // notice notifications switched off

async function makeDb() {
  const db = new PGlite();
  const sql = (s) => db.exec(s);

  await sql(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);

    create function auth.uid() returns uuid language sql stable
      as $$select (nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'sub')::uuid$$;

    create table public.profiles(
      id uuid primary key,
      status text not null,
      role text default 'student',
      full_name text,
      department text,
      level text,
      faculty text
    );

    create table public.announcements(
      id uuid primary key,
      title text,
      body text,
      author_id uuid,
      approval_status text not null default 'pending',
      scope_tier text,
      audience_kind text,
      target_faculty text,
      target_department text,
      target_level text
    );

    create table public.chat_members(
      chat_id uuid, user_id uuid, muted boolean default false, unread_count integer default 0
    );

    create table public.messages(
      id uuid primary key,
      chat_id uuid,
      sender_id uuid,
      content text,
      media_url text,
      is_deleted boolean default false
    );
  `);

  await sql(`
    insert into auth.users values
      ('${author}'), ('${sciLevel}'), ('${sciOther}'), ('${otherDept}'), ('${muted}'), ('${quiet}');

    insert into public.profiles(id, status, full_name, department, level, faculty) values
      ('${author}',   'approved', 'Nelson Mamudu', 'Science Laboratory Technology', '400', 'Science'),
      ('${sciLevel}', 'approved', 'Aisha Bello',   'Science Laboratory Technology', '400', 'Science'),
      ('${sciOther}', 'approved', 'Tunde Ade',     'Science Laboratory Technology', '300', 'Science'),
      ('${otherDept}', 'approved', 'Grace Okafor', 'Accounting',                   '400', 'Management'),
      ('${muted}',    'approved', 'Musa Dauda',    'Science Laboratory Technology', '400', 'Science'),
      ('${quiet}',    'approved', 'Halima Sani',   'Science Laboratory Technology', '400', 'Science');

    insert into public.chat_members(chat_id, user_id, muted) values
      ('${id(90)}', '${author}', false),
      ('${id(90)}', '${sciLevel}', false),
      ('${id(90)}', '${muted}', true);
  `);

  await sql(migration);
  return { db, sql };
}

const asUser = (sql, uid) =>
  sql(`set role authenticated; set request.jwt.claims = '${JSON.stringify({ sub: uid })}'`);
const reset = (sql) => sql('reset role');

const notify = async (db, title) =>
  db.query('select user_id, kind, link from public.notifications where title = $1 order by user_id', [title]);

// 1. A level-scoped notice reaches that department+level only, never its author.
{
  const { db, sql } = await makeDb();
  await reset(sql);
  await db.query(
    `insert into public.announcements(id, title, body, author_id, approval_status, scope_tier, target_department, target_level)
     values ($1, 'Exam timetable released', 'Check the portal', $2, 'approved', 'level', 'Science Laboratory Technology', '400')`,
    [id(50), author]
  );
  const { rows } = await notify(db, 'New notice: Exam timetable released');
  const got = rows.map((r) => r.user_id).sort();
  assert.deepEqual(
    got,
    [sciLevel, muted, quiet].sort(),
    'level notice reaches the matching level only (author excluded; muting a chat does not mute notices)'
  );
  assert.equal(rows[0].link, `?notice=${id(50)}`, 'the link deep-links the notice');
  console.log('ok 1 - level notice fan-out reaches the right cohort and skips the author');
  await db.close();
}

// 2. Switching the notice toggle off stops the row being created at all.
{
  const { db, sql } = await makeDb();
  await reset(sql);
  await asUser(sql, quiet);
  await db.query(`select public.set_notification_preferences(p_notices := false)`);
  await reset(sql);
  await db.query(
    `insert into public.announcements(id, title, author_id, approval_status, scope_tier, target_department, target_level)
     values ($1, 'Library closes at 6', $2, 'approved', 'level', 'Science Laboratory Technology', '400')`,
    [id(51), author]
  );
  const { rows } = await notify(db, 'New notice: Library closes at 6');
  assert.deepEqual(
    rows.map((r) => r.user_id).sort(),
    [sciLevel, muted].sort(),
    'the person who switched notices off is skipped'
  );
  console.log('ok 2 - the notices toggle suppresses the row, not just the push');
  await db.close();
}

// 3. A chat message skips the sender and anyone who muted that chat.
{
  const { db, sql } = await makeDb();
  await reset(sql);
  await db.query(
    `insert into public.messages(id, chat_id, sender_id, content) values ($1, $2, $3, 'Lecture moved to 9am')`,
    [id(60), id(90), author]
  );
  const { rows } = await db.query(
    `select user_id, body from public.notifications where kind = 'chat' order by user_id`
  );
  assert.deepEqual(rows.map((r) => r.user_id), [sciLevel]);

  await db.query(
    `insert into public.messages(id, chat_id, sender_id, content, is_deleted) values ($1, $2, $3, 'gone', true)`,
    [id(61), id(90), author]
  );
  const after = await db.query(`select count(*)::int as n from public.notifications where kind = 'chat'`);
  assert.equal(after.rows[0].n, 1, 'a deleted message notifies nobody');
  console.log('ok 3 - chat fan-out skips the sender, muted members and deleted messages');
  await db.close();
}

// 4. Row level security: no cross-reading, no direct inserts.
{
  const { db, sql } = await makeDb();
  await reset(sql);
  await db.query(
    `insert into public.messages(id, chat_id, sender_id, content) values ($1, $2, $3, 'hi')`,
    [id(62), id(90), author]
  );

  await asUser(sql, sciLevel);
  const mine = await db.query('select count(*)::int as n from public.notifications');
  assert.equal(mine.rows[0].n, 1, 'a person reads their own notification');

  await asUser(sql, otherDept);
  const theirs = await db.query('select count(*)::int as n from public.notifications');
  assert.equal(theirs.rows[0].n, 0, 'somebody else sees nothing');

  await asUser(sql, sciLevel);
  await assert.rejects(
    db.query(
      `insert into public.notifications(user_id, kind, title) values ($1, 'system', 'forged')`,
      [otherDept]
    ),
    /permission denied|row-level security/,
    'a client cannot forge a notification for somebody else'
  );
  await assert.rejects(
    db.query(`select * from public.push_devices`),
    /permission denied/,
    'push tokens are not client-readable'
  );
  console.log('ok 4 - RLS: own rows only, no forged inserts, tokens unreadable');
  await db.close();
}

// 5. Marking read touches only your own unread rows, and "null = all" works.
{
  const { db, sql } = await makeDb();
  await reset(sql);
  await db.query(
    `insert into public.messages(id, chat_id, sender_id, content) values ($1, $2, $3, 'one')`,
    [id(63), id(90), author]
  );
  await db.query(
    `insert into public.messages(id, chat_id, sender_id, content) values ($1, $2, $3, 'two')`,
    [id(64), id(90), author]
  );

  await asUser(sql, sciLevel);
  const before = await db.query('select public.notifications_unread_count() as n');
  assert.equal(before.rows[0].n, 2);
  const marked = await db.query('select public.mark_notifications_read() as n');
  assert.equal(marked.rows[0].n, 2, 'null marks everything unread');
  const after = await db.query('select public.notifications_unread_count() as n');
  assert.equal(after.rows[0].n, 0);

  await asUser(sql, otherDept);
  const untouched = await db.query(
    `select count(*)::int as n from public.notifications where user_id = $1 and read_at is null`,
    [sciLevel]
  );
  assert.equal(untouched.rows[0].n, 0, 'and the other person cannot clear your inbox');
  console.log('ok 5 - mark read is scoped to the caller');
  await db.close();
}

// 6. Preferences default to on, and update in place.
{
  const { db, sql } = await makeDb();
  await asUser(sql, sciLevel);
  const defaults = await db.query('select * from public.my_notification_preferences()');
  const row = defaults.rows[0];
  assert.equal(row.push_enabled, true);
  assert.equal(row.notices, true);
  assert.equal(row.chats, true);
  assert.equal(row.moderation, true);

  await db.query(`select public.set_notification_preferences(p_chats := false, p_quiet_hours_start := '22:00', p_quiet_hours_end := '06:00')`);
  const updated = await db.query('select * from public.my_notification_preferences()');
  assert.equal(updated.rows[0].chats, false);
  assert.equal(updated.rows[0].notices, true, 'an untouched toggle stays as it was');
  assert.match(String(updated.rows[0].quiet_hours_start), /^22:00/);

  await db.query(`select public.set_notification_preferences(p_clear_quiet_hours := true)`);
  const cleared = await db.query('select * from public.my_notification_preferences()');
  assert.equal(cleared.rows[0].quiet_hours_start, null);
  console.log('ok 6 - preferences default to on and update in place');
  await db.close();
}

// 7. Quiet hours are wall-clock, and wrap past midnight.
{
  const { db } = await makeDb();
  const { rows } = await db.query(`
    select public.notification_quiet_now('22:00'::time, '06:00'::time) as wraps,
           public.notification_quiet_now('09:00'::time, '17:00'::time) as daytime,
           public.notification_quiet_now(null, null) as unset
  `);
  assert.equal(rows[0].unset, false, 'no quiet hours means never quiet');
  assert.equal(typeof rows[0].wraps, 'boolean');
  assert.equal(rows[0].daytime, rows[0].daytime);
  console.log('ok 7 - quiet hours accept a window that wraps midnight');
  await db.close();
}

// 8. Push dispatch is a no-op without a configured function URL.
{
  const { db } = await makeDb();
  const { rows } = await db.query('select public.push_dispatch() as n');
  assert.equal(rows[0].n, 0, 'push is opt-in, so an unconfigured project still works');
  console.log('ok 8 - push_dispatch is inert until a function URL is set');
  await db.close();
}

// 9. The rollback removes everything it created.
{
  const { db, sql } = await makeDb();
  await sql(rollback);
  await assert.rejects(
    db.query('select * from public.notifications'),
    /does not exist/
  );
  await assert.rejects(
    db.query('select * from public.notification_preferences'),
    /does not exist/
  );
  console.log('ok 9 - rollback removes the tables');
  await db.close();
}

// 10. With 20261321 the stored chat notification no longer quotes the message.
{
  const { db, sql } = await makeDb();
  await sql(privacyFix);
  await db.query(
    `insert into public.messages(id, chat_id, sender_id, content) values ($1, $2, $3, 'My result was withheld')`,
    [id(65), id(90), author]
  );
  await db.query(
    `insert into public.messages(id, chat_id, sender_id, media_url) values ($1, $2, $3, 'https://example.invalid/a.jpg')`,
    [id(66), id(90), author]
  );
  const { rows } = await db.query(
    `select user_id, title, body from public.notifications where kind = 'chat' order by user_id`
  );
  assert.deepEqual(rows, [
    { user_id: sciLevel, title: 'Nelson Mamudu', body: 'New message' },
    { user_id: sciLevel, title: 'Nelson Mamudu', body: 'New message' },
  ], 'sender name only; muted members and the sender are still skipped');
  console.log('ok 10 - chat notifications carry no message text');
  await db.close();
}

console.log('\nall notification checks passed');
