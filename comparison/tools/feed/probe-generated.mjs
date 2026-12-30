import { PGlite } from '@electric-sql/pglite';
const db = await PGlite.create();
await db.exec(`
create table profiles (id uuid primary key);
create table confessions (
  id uuid primary key default gen_random_uuid(),
  content text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  author_id uuid references profiles(id) on delete set null,
  post_as text not null default 'anonymous' check (post_as in ('anonymous','named')),
  author_name text,
  author_department text,
  constraint confessions_anonymous_has_no_name check (post_as <> 'anonymous' or author_name is null),
  constraint confessions_author_department_named_only check (post_as = 'named' or author_department is null)
);
insert into profiles(id) values ('11111111-1111-1111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');
-- existing rows: one named with author, one anonymous WITH an author (the live shape)
insert into confessions(content, author_id, post_as, author_name, author_department)
 values ('named post','11111111-1111-1111-8111-111111111111','named','Ibrahim Sani','Computer Science');
insert into confessions(content, author_id, post_as)
 values ('whisper with a key','22222222-2222-4222-8222-222222222222','anonymous');
`);
const sql = `alter table public.confessions
  add column if not exists named_author_id uuid generated always as (
    case when post_as = 'named'::text then author_id else null end
  ) stored;`;
try { await db.exec(sql); console.log('DDL: ok'); }
catch (e) { console.log('DDL FAILED:', e.message); process.exit(1); }
const rows = await db.query(`select post_as, author_id is not null as has_key, named_author_id is not null as ships_key from confessions order by post_as`);
console.log('backfill:', JSON.stringify(rows.rows));
try {
  await db.exec(`update confessions set named_author_id = '11111111-1111-1111-8111-111111111111' where id is not null`);
  console.log('write to generated column: ACCEPTED (bad)');
} catch (e) { console.log('write to generated column: rejected ->', e.message.split('\n')[0]); }
// does ON DELETE SET NULL flow through?
await db.exec(`delete from profiles where id='11111111-1111-1111-8111-111111111111'`);
const after = await db.query(`select post_as, author_id, named_author_id from confessions`);
console.log('after account deletion:', JSON.stringify(after.rows));
// flipping a post to anonymous re-derives it?
await db.exec(`update confessions set post_as='named', author_name='X' where post_as='anonymous'`);
const flip = await db.query(`select post_as, named_author_id is not null as ships from confessions`);
console.log('after flip to named:', JSON.stringify(flip.rows));
