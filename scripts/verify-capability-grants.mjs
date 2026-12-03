#!/usr/bin/env node
// Runs the capability-grants migration against a real Postgres (PGlite, in
// memory), on the sliver of schema it touches, and exercises the behaviour the
// migration promises. Nothing here reaches the live project.
//
//   npm install --no-save @electric-sql/pglite
//   node scripts/verify-capability-grants.mjs
//
// It builds the pre-migration schema (profiles, departments, is_approved,
// can_manage_user and today's five can_* functions), applies the migration,
// checks ~35 behaviours, re-applies the migration, rolls it back and applies it
// again. Exit code 1 on any failure.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let PGlite;
try {
  ({ PGlite } = await import('@electric-sql/pglite'));
} catch {
  console.error('This harness needs a scratch Postgres: npm install --no-save @electric-sql/pglite');
  process.exit(2);
}

const SLIVER = `
-- The sliver of the live schema the capability migration touches.
create role anon nologin;
create role authenticated nologin;

create schema auth;
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

grant usage on schema public to anon, authenticated;

create table public.profiles (
  id uuid primary key,
  full_name text,
  role text not null default 'student'
    check (role in ('founder','faculty_admin','lecturer','dept_admin','class_rep','student','alumni')),
  status text not null default 'pending'
    check (status in ('pending','approved','rejected','suspended')),
  faculty text,
  department text,
  level text,
  grad_year integer,
  is_alumni boolean default false,
  expires_at timestamptz
);

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  faculty text not null,
  duration_years integer
);

grant select on public.profiles to authenticated;
grant select on public.departments to authenticated;

create function public.active_app_session() returns boolean
  language sql stable as $$ select true $$;

create function public.is_approved() returns boolean
  language sql stable security definer set search_path = '' as $function$
  select public.active_app_session() and exists(
    select 1 from public.profiles
     where id = auth.uid() and status = 'approved'
       and (expires_at is null or expires_at > now())
  )
$function$;

create function public.can_manage_user(actor_id uuid, target_id uuid) returns boolean
  language sql stable security definer set search_path = '' as $function$
  select case
    when actor_id is null or target_id is null or actor_id = target_id then false
    else exists (
      select 1
        from public.profiles actor
        join public.profiles target on target.id = target_id
       where actor.id = actor_id
         and actor.status = 'approved'
         and case actor.role
               when 'founder' then true
               when 'faculty_admin' then
                 target.role in ('lecturer','dept_admin','class_rep','student','alumni')
                 and nullif(btrim(actor.faculty), '') is not null
                 and lower(btrim(actor.faculty)) = lower(btrim(coalesce(target.faculty, '')))
               when 'dept_admin' then
                 target.role in ('class_rep','student','alumni')
                 and nullif(btrim(actor.department), '') is not null
                 and lower(btrim(actor.department)) = lower(btrim(coalesce(target.department, '')))
               when 'class_rep' then
                 target.role = 'student'
                 and target.status = 'pending'
                 and nullif(btrim(actor.department), '') is not null
                 and nullif(btrim(actor.level), '') is not null
                 and lower(btrim(actor.department)) = lower(btrim(coalesce(target.department, '')))
                 and lower(btrim(actor.level)) = lower(btrim(coalesce(target.level, '')))
               else false
             end
    )
  end
$function$;

-- The five functions exactly as production has them today.
create function public.can_submit_notice() returns boolean
  language sql stable security definer set search_path = '' as $function$
  select public.is_approved() and exists (
    select 1 from public.profiles p
     where p.id = auth.uid()
       and p.status = 'approved'
       and p.role in ('founder', 'faculty_admin', 'lecturer', 'dept_admin', 'class_rep')
  )
$function$;

create function public.scoped_publish_instant(
  p_actor uuid, p_tier text, p_faculty text, p_department text, p_level text
) returns boolean language sql stable security definer set search_path = '' as $function$
  select case
    when p_actor is null or p_tier is null then false
    else exists (
      select 1 from public.profiles a
       where a.id = p_actor and a.status = 'approved'
         and case a.role
               when 'founder' then p_tier in ('global','faculty','department','level')
               when 'faculty_admin' then
                 p_tier in ('faculty','department','level')
                 and nullif(btrim(a.faculty), '') is not null
                 and lower(btrim(a.faculty)) = lower(btrim(coalesce(p_faculty, '')))
               when 'dept_admin' then
                 p_tier in ('department','level')
                 and nullif(btrim(a.department), '') is not null
                 and lower(btrim(a.department)) = lower(btrim(coalesce(p_department, '')))
               when 'lecturer' then
                 p_tier in ('department','level')
                 and nullif(btrim(a.department), '') is not null
                 and lower(btrim(a.department)) = lower(btrim(coalesce(p_department, '')))
               when 'class_rep' then
                 p_tier = 'level'
                 and nullif(btrim(a.department), '') is not null
                 and nullif(btrim(a.level), '') is not null
                 and lower(btrim(a.department)) = lower(btrim(coalesce(p_department, '')))
                 and lower(btrim(a.level)) = lower(btrim(coalesce(p_level, '')))
               else false
             end
    )
  end
$function$;

create function public.can_review_scoped_item(
  p_tier text, p_faculty text, p_department text, p_level text
) returns boolean language sql stable security definer set search_path = '' as $function$
  select public.scoped_publish_instant(auth.uid(), p_tier, p_faculty, p_department, p_level)
$function$;

create function public.can_review_notice(p_kind text, p_value text, p_author_department text)
returns boolean language plpgsql stable security definer set search_path = public as $function$
declare me record;
begin
  if not public.is_approved() then return false; end if;
  select role, department, level into me from public.profiles where id = auth.uid();
  if me.role in ('admin', 'lecturer', 'staff') then return true; end if;
  if me.role = 'dept_helper' then
    if coalesce(p_kind, '') = 'department' then return p_value = me.department; end if;
    if coalesce(p_kind, '') = 'level' then return p_author_department = me.department; end if;
    return false;
  end if;
  if me.role = 'class_rep' then
    return coalesce(p_kind, '') = 'level'
      and p_value = me.level
      and p_author_department = me.department;
  end if;
  return false;
end;
$function$;

create function public.can_moderate_user(actor_id uuid, target_id uuid) returns boolean
  language sql stable security definer set search_path = '' as $function$
  select public.can_manage_user(actor_id, target_id)
      or exists (
        select 1
          from public.profiles actor
          join public.profiles target on target.id = target_id
         where actor.id = actor_id
           and actor.status = 'approved'
           and actor.role = 'class_rep'
           and nullif(btrim(actor.department), '') is not null
           and lower(btrim(actor.department)) = lower(btrim(coalesce(target.department, '')))
           and nullif(btrim(actor.level), '') is not null
           and lower(btrim(actor.level)) = lower(btrim(coalesce(target.level, '')))
      )
$function$;
`;

const migration = readFileSync(
  path.join(repoRoot, 'supabase/migrations/20261220_capability_grants.sql'),
  'utf8'
);
const rollback = readFileSync(
  path.join(repoRoot, 'supabase/rollbacks/20261220_capability_grants_down.sql'),
  'utf8'
);

const db = new PGlite();
let pass = 0;
const failures = [];

const q = async (sql, params = []) => (await db.query(sql, params)).rows;

const check = async (name, fn) => {
  try {
    const ok = await fn();
    if (ok) {
      pass += 1;
      console.log(`  ok  ${name}`);
    } else {
      failures.push(name);
      console.log(`FAIL  ${name}`);
    }
  } catch (err) {
    failures.push(`${name} — threw: ${err.message}`);
    console.log(`FAIL  ${name} — ${err.message}`);
  }
};

const scalar = async (sql, params = []) => {
  const rows = await q(sql, params);
  return rows.length ? Object.values(rows[0])[0] : undefined;
};

const asUser = async (id) => {
  await db.query('select set_config($1, $2, false)', ['request.jwt.claim.sub', id]);
};

const refused = async (sql, params = []) => {
  try {
    await db.query(sql, params);
    return false;
  } catch {
    return true;
  }
};

const ids = {
  founder: '00000000-0000-0000-0000-00000000000f',
  facultyAdmin: '00000000-0000-0000-0000-0000000000fa',
  deptAdmin: '00000000-0000-0000-0000-0000000000da',
  lecturer: '00000000-0000-0000-0000-000000000001',
  classRep: '00000000-0000-0000-0000-0000000000c1',
  student: '00000000-0000-0000-0000-0000000000a1',
  pending: '00000000-0000-0000-0000-0000000000a2',
  lawStudent: '00000000-0000-0000-0000-0000000000a3',
  moderator: '00000000-0000-0000-0000-0000000000b1',
  office: '00000000-0000-0000-0000-0000000000b2',
  moderator2: '00000000-0000-0000-0000-0000000000b3',
};

console.log('building the sliver schema');
await db.exec(SLIVER);

await db.exec(`
insert into public.departments (name, faculty) values
  ('Physics', 'Science'), ('Chemistry', 'Science'), ('Law', 'Law');

insert into public.profiles (id, full_name, role, status, faculty, department, level) values
  ('${ids.founder}', 'Founder', 'founder', 'approved', 'Science', 'Physics', null),
  ('${ids.facultyAdmin}', 'Faculty admin', 'faculty_admin', 'approved', 'Science', 'Biology', null),
  ('${ids.deptAdmin}', 'Dept admin', 'dept_admin', 'approved', 'Science', 'Physics', null),
  ('${ids.lecturer}', 'Lecturer', 'lecturer', 'approved', 'Science', 'Physics', null),
  ('${ids.classRep}', 'Class rep', 'class_rep', 'approved', 'Science', 'Physics', '300'),
  ('${ids.student}', 'Student', 'student', 'approved', 'Science', 'Physics', '300'),
  ('${ids.pending}', 'Pending student', 'student', 'pending', 'Science', 'Physics', '300'),
  ('${ids.lawStudent}', 'Law student', 'student', 'approved', 'Law', 'Law', '200'),
  ('${ids.moderator}', 'Moderator', 'student', 'approved', 'Science', 'Chemistry', '200'),
  ('${ids.office}', 'Office staff', 'student', 'approved', 'Science', 'Physics', null),
  ('${ids.moderator2}', 'Second moderator', 'student', 'approved', 'Science', 'Physics', '200');
`);

console.log('applying the migration');
await db.exec(migration);

console.log('\ncatalog');
await check('12 roles, 29 capabilities, 162 matrix rows', async () => {
  const roles = await scalar('select count(*) from public.capability_roles');
  const caps = await scalar('select count(*) from public.capabilities');
  const pairs = await scalar('select count(*) from public.role_capabilities');
  return Number(roles) === 12 && Number(caps) === 29 && Number(pairs) === 162;
});
await check('grant-only roles are exactly the four non-storable ones', async () => {
  const rows = await q("select role from public.capability_roles where grant_only order by role");
  return JSON.stringify(rows.map((r) => r.role)) ===
    JSON.stringify(['institution_admin', 'moderator', 'office_staff', 'org_lead']);
});
await check('founder holds the global publish capability', async () =>
  (await scalar("select public.has_capability('notice.publish.global', null, null, $1)", [ids.founder])) === true);
await check('a student holds no notice capability', async () =>
  (await scalar("select public.has_capability('notice.publish.global', null, null, $1)", [ids.student])) === false);
await check('an unapproved account resolves to no roles at all', async () =>
  Number(await scalar('select count(*) from public.effective_roles($1)', [ids.pending])) === 0);

console.log('\ngrants');
await asUser(ids.founder);
await check('founder grants a moderator for the Science faculty', async () => {
  const rows = await q(
    "select * from public.grant_role($1, 'moderator', 'faculty', 'Science', null, 'semester cover')",
    [ids.moderator]
  );
  return rows.length === 1 && rows[0].role === 'moderator' && rows[0].scope_tier === 'faculty';
});
await check('the grant reaches inside its faculty', async () =>
  (await scalar("select public.has_capability('reports.review', 'faculty', 'Science', $1)", [ids.moderator])) === true);
await check('the grant stops at the faculty edge', async () =>
  (await scalar("select public.has_capability('reports.review', 'faculty', 'Law', $1)", [ids.moderator])) === false);
await check('a faculty grant covers a department inside it', async () =>
  (await scalar("select public.has_capability('chat.moderate', 'department', 'Physics', $1)", [ids.moderator])) === true);
await check('moderator can action a student in scope', async () =>
  (await scalar('select public.can_moderate_user($1, $2)', [ids.moderator, ids.student])) === true);
await check('moderator can action a class rep in scope', async () =>
  (await scalar('select public.can_moderate_user($1, $2)', [ids.moderator, ids.classRep])) === true);
await check('moderator cannot action an admin', async () =>
  (await scalar('select public.can_moderate_user($1, $2)', [ids.moderator, ids.deptAdmin])) === false);
await check('moderator cannot action outside the faculty', async () =>
  (await scalar('select public.can_moderate_user($1, $2)', [ids.moderator, ids.lawStudent])) === false);
await check('a class rep still verifies a pending classmate', async () =>
  (await scalar('select public.can_moderate_user($1, $2)', [ids.classRep, ids.pending])) === true);

console.log('\ngrant boundaries');
await check('a grant to yourself is refused', async () =>
  refused("select public.grant_role($1, 'moderator', 'faculty', 'Science')", [ids.founder]));
await check('a role that is not grant-only is refused', async () =>
  refused("select public.grant_role($1, 'class_rep', 'level', '300')", [ids.moderator2]));
await asUser(ids.facultyAdmin);
await check('a faculty admin cannot grant beyond the faculty', async () =>
  refused("select public.grant_role($1, 'moderator', 'faculty', 'Law')", [ids.moderator2]));
await check('a faculty admin can grant inside the faculty', async () => {
  const rows = await q(
    "select * from public.grant_role($1, 'office_staff', 'department', 'Physics', null, 'desk cover')",
    [ids.office]
  );
  return rows.length === 1;
});
await check('a student cannot grant anything', async () => {
  await asUser(ids.student);
  return refused("select public.grant_role($1, 'moderator', 'department', 'Physics')", [ids.moderator2]);
});

console.log('\ncapability paths in the can_* functions');
await check('the granted office staffer may publish in that department', async () =>
  (await scalar("select public.scoped_publish_instant($1, 'department', 'Science', 'Physics', null)", [ids.office])) === true);
await check('but not in another department', async () =>
  (await scalar("select public.scoped_publish_instant($1, 'department', 'Science', 'Chemistry', null)", [ids.office])) === false);
await check('a dept admin still publishes in their own department only', async () =>
  (await scalar("select public.scoped_publish_instant($1, 'department', 'Science', 'Physics', null)", [ids.deptAdmin])) === true &&
  (await scalar("select public.scoped_publish_instant($1, 'department', 'Science', 'Chemistry', null)", [ids.deptAdmin])) === false);
await check('a student still cannot submit a notice', async () => {
  await asUser(ids.student);
  return (await scalar('select public.can_submit_notice()')) === false;
});
await check('a class rep still can submit one', async () => {
  await asUser(ids.classRep);
  return (await scalar('select public.can_submit_notice()')) === true;
});
await asUser(ids.moderator);
await check('a moderator reviews notices inside the faculty', async () =>
  (await scalar("select public.can_review_notice('faculty', 'Science', null)")) === true);
await check('and is refused outside it', async () =>
  (await scalar("select public.can_review_notice('faculty', 'Law', null)")) === false);

console.log('\nthe stored-role review ladder');
await asUser(ids.founder);
await check('a founder reviews a campus notice', async () =>
  (await scalar("select public.can_review_notice('school', null, null)")) === true);
await asUser(ids.facultyAdmin);
await check('a faculty admin reviews inside their faculty', async () =>
  (await scalar("select public.can_review_notice('faculty', 'Science', null)")) === true);
await check('a faculty admin is refused another faculty', async () =>
  (await scalar("select public.can_review_notice('faculty', 'Law', null)")) === false);
await check('a faculty admin reviews a department inside the faculty', async () =>
  (await scalar("select public.can_review_notice('department', 'Physics', null)")) === true);
await check('a faculty admin is refused a campus notice', async () =>
  (await scalar("select public.can_review_notice('school', null, null)")) === false);
await asUser(ids.deptAdmin);
await check('a department admin reviews their own department', async () =>
  (await scalar("select public.can_review_notice('department', 'Physics', null)")) === true);
await check('a department admin is refused another department', async () =>
  (await scalar("select public.can_review_notice('department', 'Chemistry', null)")) === false);
await check('a department admin is refused a campus notice', async () =>
  (await scalar("select public.can_review_notice('school', null, null)")) === false);
await asUser(ids.lecturer);
await check('a lecturer reviews their own department', async () =>
  (await scalar("select public.can_review_notice('department', 'Physics', null)")) === true);
await check('a lecturer is refused a campus notice', async () =>
  (await scalar("select public.can_review_notice('school', null, null)")) === false);
await asUser(ids.classRep);
await check('a class rep reviews their own level only', async () =>
  (await scalar("select public.can_review_notice('level', '300', 'Physics')")) === true &&
  (await scalar("select public.can_review_notice('level', '400', 'Physics')")) === false);

console.log('\nexpiry, revoke, unapproved');
await db.exec(`
insert into public.role_grants (user_id, role, scope_tier, scope_value, granted_by, granted_at, expires_at)
values ('${ids.moderator2}', 'moderator', 'faculty', 'Science', '${ids.founder}', now() - interval '2 days', now() - interval '1 day');
`);
await check('an expired grant stops counting', async () =>
  (await scalar("select public.has_capability('reports.review', 'faculty', 'Science', $1)", [ids.moderator2])) === false);
await check('an unapproved account holds nothing even with a live grant', async () => {
  await asUser(ids.founder);
  await db.query("select public.grant_role($1, 'moderator', 'faculty', 'Science')", [ids.pending]);
  return (await scalar("select public.has_capability('reports.review', 'faculty', 'Science', $1)", [ids.pending])) === false &&
    Number(await scalar('select count(*) from public.effective_roles($1)', [ids.pending])) === 0;
});
await check('revoking keeps the row and drops the capability', async () => {
  const grantId = await scalar(
    "select id from public.role_grants where user_id = $1 and revoked_at is null",
    [ids.moderator]
  );
  await db.query('select public.revoke_role_grant($1, $2)', [grantId, 'cover ended']);
  const still = await scalar('select count(*) from public.role_grants where id = $1', [grantId]);
  const cap = await scalar("select public.has_capability('reports.review', 'faculty', 'Science', $1)", [ids.moderator]);
  const revoked = await scalar('select revoked_at is not null from public.role_grants where id = $1', [grantId]);
  return Number(still) === 1 && revoked === true && cap === false;
});

console.log('\nRLS');
await asUser(ids.student);
await check('a student sees no grants but their own', async () => {
  await db.exec('set role authenticated');
  const total = await scalar('select count(*) from public.role_grants');
  await db.exec('reset role');
  return Number(total) === 0;
});
await asUser(ids.founder);
await check('a granter sees every grant', async () => {
  await db.exec('set role authenticated');
  const total = await scalar('select count(*) from public.role_grants');
  await db.exec('reset role');
  return Number(total) > 0;
});

console.log('\nre-run and rollback');
await check('the migration applies twice without error', async () => {
  await db.exec(migration);
  const pairs = await scalar('select count(*) from public.role_capabilities');
  return Number(pairs) === 162;
});
await check('the rollback applies cleanly', async () => {
  await db.exec(rollback);
  const gone = await scalar(
    "select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('has_capability','role_grants'::text)"
  );
  const tables = await scalar(
    "select count(*) from information_schema.tables where table_schema = 'public' and table_name in ('capabilities','capability_roles','role_capabilities','role_grants')"
  );
  return Number(tables) === 0 && gone !== undefined;
});
await check('after rollback the old behaviour is back', async () => {
  await asUser(ids.founder);
  const founder = await scalar('select public.can_submit_notice()');
  // The pre-migration body keyed on 'admin'/'staff'/'dept_helper', so a founder
  // was refused; the rollback must restore exactly that.
  const founderReview = await scalar("select public.can_review_notice('faculty', 'Science', null)");
  await asUser(ids.student);
  const student = await scalar('select public.can_submit_notice()');
  const hasCap = await scalar("select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'has_capability'");
  return founder === true && student === false && Number(hasCap) === 0 && founderReview === false;
});
await check('and the migration can be applied again', async () => {
  await db.exec(migration);
  return (
    Number(await scalar('select count(*) from public.role_capabilities')) === 162 &&
    (await scalar("select public.has_capability('roles.view', null, null, $1)", [ids.founder])) === true
  );
});

console.log(`\n${pass} passed, ${failures.length} failed`);
if (failures.length) {
  for (const failure of failures) console.log('  -', failure);
  process.exit(1);
}
