-- Pulse signed posts, department scoping and server-side poll votes (§07).
--
-- public.confessions is already the campus post table behind upvotes, reports,
-- moderation, audited unmasking and comments. Rather than forking a second post
-- stack and splitting moderation in two, this gives that table what the signed
-- Pulse feed needs:
--
--   1. Signed posts (post_as = 'named') persist on Pulse: expires_at becomes
--      nullable and is set to NULL for named posts, while anonymous whispers
--      keep their 7-day feed expiry (now() + interval '7 days').
--   2. author_department is stamped from public.profiles by a BEFORE INSERT
--      trigger on named posts only. Anonymous rows always store NULL so a
--      whisper never narrows down its author, and a client cannot spoof a
--      department. "My dept" becomes an exact department match instead of a
--      client-side display-name guess.
--   3. First-class poll columns (poll_question, poll_options, poll_ends_at)
--      with shape checks, plus public.poll_votes (one vote per approved
--      student per poll). Voter rows are readable only by their owner; counts
--      and voting go through security-definer RPCs, mirroring
--      confession_upvotes / toggle_confession_upvote.
--
-- Rollback: supabase/rollbacks/20261244_pulse_signed_posts_and_poll_votes_down.sql

-- 1. Columns and shape checks ----------------------------------------------

alter table public.confessions
  add column if not exists author_department text,
  add column if not exists poll_question text,
  add column if not exists poll_options jsonb,
  add column if not exists poll_ends_at timestamptz;

alter table public.confessions
  alter column expires_at drop not null;

create or replace function phase1_private.valid_poll_options(opts jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $function$
  select jsonb_typeof(opts) = 'array'
    and jsonb_array_length(opts) between 2 and 4
    and not exists (
      select 1 from pg_catalog.jsonb_array_elements(opts) opt
      where not (
        pg_catalog.jsonb_typeof(opt) = 'string'
        and pg_catalog.char_length(pg_catalog.btrim(opt #>> '{}')) between 1 and 60
      )
    );
$function$;

revoke all on function phase1_private.valid_poll_options(jsonb) from public, anon;
grant execute on function phase1_private.valid_poll_options(jsonb) to authenticated;

do $do$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'confessions_poll_shape'
      and conrelid = 'public.confessions'::regclass
  ) then
    alter table public.confessions
      add constraint confessions_poll_shape check (
        (poll_question is null and poll_options is null)
        or (
          poll_question is not null
          and char_length(btrim(poll_question)) between 1 and 160
          and phase1_private.valid_poll_options(poll_options)
        )
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'confessions_author_department_named_only'
      and conrelid = 'public.confessions'::regclass
  ) then
    alter table public.confessions
      add constraint confessions_author_department_named_only check (
        post_as = 'named' or author_department is null
      );
  end if;
end
$do$;

create index if not exists confessions_named_dept_created_idx
  on public.confessions (author_department, created_at desc)
  where post_as = 'named' and status = 'approved';

-- 2. Insert normalization ---------------------------------------------------

create or replace function public.prepare_confession_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_department text;
begin
  if new.post_as = 'named' then
    -- Signed posts stay on Pulse and on the author's profile.
    new.expires_at := null;
    select nullif(btrim(p.department), '') into v_department
      from public.profiles p
      where p.id = new.author_id;
    new.author_department := left(v_department, 120);
  else
    new.post_as := 'anonymous';
    new.author_name := null;
    new.author_department := null;
    new.expires_at := coalesce(new.expires_at, now() + interval '7 days');
  end if;

  if new.poll_options is not null then
    new.poll_question := btrim(new.poll_question);
    new.poll_ends_at := coalesce(new.poll_ends_at, now() + interval '72 hours');
  else
    new.poll_question := null;
    new.poll_ends_at := null;
  end if;
  return new;
end;
$function$;

revoke all on function public.prepare_confession_insert() from public, anon, authenticated;

drop trigger if exists confessions_prepare_insert on public.confessions;
create trigger confessions_prepare_insert
  before insert on public.confessions
  for each row execute function public.prepare_confession_insert();

-- 3. Update guard -----------------------------------------------------------
-- Same rule as before (only admins update a row directly), now also covering
-- the poll and department columns.

create or replace function public.guard_confession_update()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if current_user in ('authenticated','anon') and not public.is_admin() then
    if new.id is distinct from old.id
       or new.content is distinct from old.content
       or new.status is distinct from old.status
       or new.author_id is distinct from old.author_id
       or new.created_at is distinct from old.created_at
       or new.post_as is distinct from old.post_as
       or new.author_name is distinct from old.author_name
       or new.author_department is distinct from old.author_department
       or new.poll_question is distinct from old.poll_question
       or new.poll_options is distinct from old.poll_options
       or new.poll_ends_at is distinct from old.poll_ends_at
       or new.expires_at is distinct from old.expires_at then
      raise exception 'You can only upvote confessions';
    end if;
  end if;
  return new;
end;
$function$;

-- 4. Read policy: NULL expires_at means a signed post stays visible ----------

drop policy if exists "confessions read" on public.confessions;
create policy "confessions read" on public.confessions
  for select using (
    public.is_approved() and (
      ((status = 'approved') and (expires_at is null or expires_at > now()))
      or public.is_admin()
      or (author_id = (select auth.uid()))
    )
  );

drop function if exists public.my_confessions();
create function public.my_confessions()
returns table (
  id uuid,
  content text,
  status text,
  created_at timestamptz,
  post_as text,
  author_name text,
  author_department text,
  media_url text,
  media_type text,
  expires_at timestamptz,
  poll_question text,
  poll_options jsonb,
  poll_ends_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  return query
    select c.id, c.content, c.status, c.created_at, c.post_as,
           c.author_name, c.author_department,
           c.media_url, c.media_type, c.expires_at,
           c.poll_question, c.poll_options, c.poll_ends_at
    from public.confessions c
    where c.author_id = auth.uid()
    order by c.created_at desc;
end;
$function$;

revoke all on function public.my_confessions() from public, anon;
grant execute on function public.my_confessions() to authenticated;

-- 5. Poll votes -------------------------------------------------------------

create table if not exists public.poll_votes (
  post_id uuid not null references public.confessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  option_index smallint not null check (option_index between 0 and 3),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

alter table public.poll_votes enable row level security;

revoke all on table public.poll_votes from public, anon;
grant select on table public.poll_votes to authenticated;
revoke insert, update, delete on table public.poll_votes from authenticated, anon;

drop policy if exists "own poll vote read" on public.poll_votes;
create policy "own poll vote read" on public.poll_votes
  for select to authenticated
  using ((select auth.uid()) = user_id);

create or replace function phase1_private.get_post_poll_results(p_post_ids uuid[] default null::uuid[])
returns table (post_id uuid, option_index smallint, vote_count bigint)
language sql
stable
security definer
set search_path = ''
as $function$
  select v.post_id, v.option_index, count(*)::bigint as vote_count
  from public.poll_votes v
  join public.confessions c
    on c.id = v.post_id
   and c.status = 'approved'
  where public.is_approved()
    and (c.expires_at is null or c.expires_at > now())
    and (p_post_ids is null or v.post_id = any(p_post_ids))
  group by v.post_id, v.option_index;
$function$;

create or replace function public.get_post_poll_results(p_post_ids uuid[] default null::uuid[])
returns table (post_id uuid, option_index smallint, vote_count bigint)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  return query select * from phase1_private.get_post_poll_results(p_post_ids);
end;
$function$;

create or replace function phase1_private.vote_on_post_poll(p_post_id uuid, p_option_index integer)
returns table (option_index smallint, vote_count bigint)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_options_len int;
  v_ends_at timestamptz;
begin
  if v_uid is null then
    raise exception 'Not signed in';
  end if;
  if not public.is_approved() then
    raise exception 'Account not approved';
  end if;

  select jsonb_array_length(c.poll_options), c.poll_ends_at
    into v_options_len, v_ends_at
    from public.confessions c
   where c.id = p_post_id
     and c.status = 'approved'
     and (c.expires_at is null or c.expires_at > now())
     for update;

  if not found or v_options_len is null then
    raise exception 'That poll is no longer available';
  end if;
  if p_option_index is null or p_option_index < 0 or p_option_index >= v_options_len then
    raise exception 'Invalid poll option';
  end if;

  -- Vote once while the poll is open. An existing voter can still read the
  -- tally after it closes; nobody can cast or change a vote after closing.
  if v_ends_at is not null and v_ends_at <= now() then
    if not exists (
      select 1 from public.poll_votes v
      where v.post_id = p_post_id and v.user_id = v_uid
    ) then
      raise exception 'Voting has closed on this poll';
    end if;
  else
    insert into public.poll_votes (post_id, user_id, option_index)
    values (p_post_id, v_uid, p_option_index)
    on conflict (post_id, user_id) do nothing;
  end if;

  return query
    select v.option_index, count(*)::bigint
    from public.poll_votes v
    where v.post_id = p_post_id
    group by v.option_index
    order by v.option_index;
end;
$function$;

create or replace function public.vote_on_post_poll(p_post_id uuid, p_option_index integer)
returns table (option_index smallint, vote_count bigint)
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  return query select * from phase1_private.vote_on_post_poll(p_post_id, p_option_index);
end;
$function$;

revoke all on function phase1_private.get_post_poll_results(uuid[]) from public, anon, authenticated;
revoke all on function phase1_private.vote_on_post_poll(uuid, integer) from public, anon, authenticated;
revoke all on function public.get_post_poll_results(uuid[]) from public, anon;
revoke all on function public.vote_on_post_poll(uuid, integer) from public, anon;
grant execute on function public.get_post_poll_results(uuid[]) to authenticated;
grant execute on function public.vote_on_post_poll(uuid, integer) to authenticated;

do $do$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'poll_votes'
     ) then
    alter publication supabase_realtime add table public.poll_votes;
  end if;
end
$do$;
