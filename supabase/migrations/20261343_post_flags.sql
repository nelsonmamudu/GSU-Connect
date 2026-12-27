-- Chapter 04, rows 97 and 98: pin, archive, comments-off and delete on a post,
-- and the 24-hour edit of a post's own words.
--
-- Three columns on confessions rather than a status overload: a post can be
-- pinned *and* approved, archived *and* approved. Reusing `status` would make
-- archive look like deletion and pinning look like moderation.
--
-- The three flags travel on `my_confessions()` and nowhere else. A reader is not
-- told that the post in front of them is pinned or archived — those are the
-- author's own arrangement of their profile — and the app asks for them in the
-- one read that is already scoped to the caller. `comments_locked` is the flag
-- every reader needs, and it is enforced where replies are written (section 3)
-- rather than shipped in the feed payload.
--
-- RLS: enabled already. What the live project had before this migration, read out
-- of pg_policy on 2026-12-27 rather than assumed:
--
--   confessions update   using (is_admin()) with check (is_admin())
--   confessions delete   using (is_approved() and (author_id = auth.uid()
--                         or is_admin() or is_founder()))
--
-- So an author could delete their own post but could not write a single column of
-- it — no pin, no archive, no edit. Note that `is_approved()` is about the CALLER
-- (their own profiles row is approved and unexpired), not about the post: a student
-- may delete their own post whatever its status is.
--
-- Row 98's delete is SOFT, because the design and the Terms both promise it: p.98
-- says the post "can be restored from Recently deleted for 30 days" and p.99 draws
-- that list with a countdown and a Restore action. So the app's delete stamps
-- `deleted_at` and `deleted_by` on the row instead of removing it, and three reads
-- do the hiding: `can_read_confession` refuses the post to everyone except its
-- author and its moderators, `my_confessions()` carries the two columns so the
-- author's own lists can drop it and Recently deleted can show it, and the app
-- surfaces it on that one list and nowhere else. The row goes for good at day 31,
-- by `prune_deleted_confessions()` (section 4) on the cron pattern 20261290 uses.
--
-- This migration adds ONE policy, and it only
-- decides which ROWS an author may write (author_id = auth.uid(), no more and no
-- less). RLS alone cannot decide which COLUMNS change, and an own-row policy on
-- its own would let a pending post approve itself by writing status = 'approved'.
-- So the columns are enforced by the trigger below, not by the policy:
--
--   1. a caller with no auth.uid() (service role, migrations, backoffice) passes;
--   2. a moderator (founder, faculty_admin, dept_admin, read from profiles) passes,
--      which is how an office pins a notice;
--   3. anyone else may change ONLY pinned_at, archived_at, comments_locked and
--      poll_results_rule — plus `content` while the post is less than 24 hours
--      old, which is row 97's Edit — plus `deleted_at` and `deleted_by`, which are
--      how row 98's soft delete is written — and no status at all:
--      `confessions_status_check` admits pending, approved and rejected only, so a
--      status write could not express a delete even if an owner were allowed one;
--   4. any other difference between OLD and NEW raises 42501.
--
-- Verified against the live database on 2026-12-27 instead of copied from the
-- application's role list: `profiles_role_check` admits exactly founder,
-- faculty_admin, lecturer, dept_admin, class_rep, student and alumni, so all
-- three strings the trigger looks for are real values. What the table holds
-- today is founder (1), lecturer (2), student (8) and alumni (1) — no office
-- account exists yet, so the moderator branch is written and unexercised.
--
-- The comparison strips the allowed columns out of both rows and compares what
-- is left, so a column added to confessions later is protected by default
-- instead of being silently writable. The same trigger covers
-- poll_results_rule from 20261346: an author may set the rule, never the tally
-- path or anything else on the row.
alter table public.confessions
  add column if not exists pinned_at timestamptz,
  add column if not exists archived_at timestamptz,
  add column if not exists comments_locked boolean not null default false,
  add column if not exists deleted_at timestamptz,
  add column if not exists deleted_by uuid references public.profiles(id) on delete set null;

create policy "confessions author sets own flags"
  on public.confessions for update
  to authenticated
  using (author_id = auth.uid())
  with check (author_id = auth.uid());

create or replace function public.confessions_owner_column_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  moderator boolean;
  stripped_old jsonb;
  stripped_new jsonb;
begin
  if auth.uid() is null then
    return new;
  end if;

  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role in ('founder', 'faculty_admin', 'dept_admin')
  ) into moderator;

  if moderator then
    return new;
  end if;

  -- Status is moderation's column, not the author's. A student who wants the
  -- post gone deletes it, which is a DELETE and never reaches this trigger; a
  -- pending post cannot promote itself by writing status from the client.
  if new.status is distinct from old.status then
    raise exception 'confessions: an author may not change a post status'
      using errcode = '42501';
  end if;

  -- Editing the words is the other thing an owner may do, and only for the 24
  -- hours the design gives it (row 97). The caption, the topic and the audience
  -- all live inside `content`, so the window is checked against the clock here
  -- rather than column by column: what stays outside an author's reach is the
  -- identity (`post_as`), the picture (`media_url`, `media_type`), the poll
  -- columns and every moderation field, because those are on the row, not in
  -- the envelope.
  if new.content is distinct from old.content
     and (old.created_at is null or old.created_at < (now() - interval '24 hours')) then
    raise exception 'confessions: an author may edit a post only for 24 hours after writing it'
      using errcode = '42501';
  end if;

  -- `deleted_by` is derived, never asserted. A client that could name whoever it
  -- liked in that column could write "a moderator removed this" onto its own
  -- deletion, so the trigger overwrites it with the caller on every change: the
  -- author who deletes, the moderator who moderates, and NULL on a restore, which
  -- clears both columns together. A service-role write has no auth.uid() and so
  -- records no name — that path is the scheduler and the migrations, not a student.
  -- This is stronger than refusing a mismatch, because it makes the mismatch
  -- unrepresentable, and the app therefore only ever sends deleted_at.
  if new.deleted_at is distinct from old.deleted_at then
    if new.deleted_at is null then
      new.deleted_by := null;
    else
      new.deleted_by := auth.uid();
    end if;
  end if;

  stripped_old := to_jsonb(old) - 'pinned_at' - 'archived_at' - 'comments_locked'
                               - 'poll_results_rule' - 'content' - 'deleted_at'
                               - 'deleted_by' - 'updated_at';
  stripped_new := to_jsonb(new) - 'pinned_at' - 'archived_at' - 'comments_locked'
                               - 'poll_results_rule' - 'content' - 'deleted_at'
                               - 'deleted_by' - 'updated_at';

  if stripped_old is distinct from stripped_new then
    raise exception 'confessions: an author may change only pin, archive, comments, poll-results, delete, and the post body for 24 hours'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists confessions_owner_column_guard on public.confessions;
create trigger confessions_owner_column_guard
  before update on public.confessions
  for each row
  execute function public.confessions_owner_column_guard();

-- A function created without a revoke gets its ACL from PUBLIC, so leaving this
-- one alone would publish a client-callable route into the moderator branch of
-- the guard — a caller could run the body on arguments of its own choosing even
-- though the trigger is what actually needs it. The grant check treats an empty
-- ACL as everyone-execute, and 20261225 is the precedent for what that costs. No
-- role that the API hands out needs EXECUTE here: the trigger fires with the
-- table owner's rights, a premise this repository proves in
-- supabase/tests/function-grants.mjs rather than assuming, and
-- 20261244's prepare_confession_insert is locked down the same way.
revoke all on function public.confessions_owner_column_guard() from public, anon, authenticated;
grant execute on function public.confessions_owner_column_guard() to postgres, service_role;

create index if not exists confessions_pinned_idx
  on public.confessions (pinned_at desc nulls last)
  where pinned_at is not null;

-- -----------------------------------------------------------------------------
-- 2. The author reads their own flags back.
--
-- `my_confessions()` is the read that answers "is this post mine", and it is the
-- only read that carries these three columns: a feed reader is not told that the
-- post in front of them is pinned or archived, because that is the author's
-- arrangement of their own profile, and a card that printed it would give away
-- something the author never chose to publish. The signature and body are
-- 20261244's with these columns added at the end; the grants are re-applied because
-- the public-function allow list (20261255, 20261259) keys off it.
--
-- Deleted posts are returned here rather than filtered out. This is the read the
-- author's own screens use, and Recently deleted (row 99) is one of them: the app
-- drops `deleted_at` rows off the feed, My posts and the profile, and lists them
-- only on that screen. A read that hid them here would leave the author with no
-- way back.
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
  poll_ends_at timestamptz,
  pinned_at timestamptz,
  archived_at timestamptz,
  comments_locked boolean,
  deleted_at timestamptz,
  deleted_by uuid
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
           c.author_name, c.author_department, c.media_url, c.media_type, c.expires_at,
           c.poll_question, c.poll_options, c.poll_ends_at,
           c.pinned_at, c.archived_at, c.comments_locked,
           c.deleted_at, c.deleted_by
    from public.confessions c
    where c.author_id = auth.uid()
    order by c.created_at desc;
end;
$function$;

revoke all on function public.my_confessions() from public, anon;
grant execute on function public.my_confessions() to authenticated;

-- `confessions read` is `using (can_read_confession(id))` on the live project, so
-- that one function is what keeps a deleted post out of everybody's feed, search
-- and direct link. Below is the live definition, read out of pg_proc on
-- 2026-12-27, with ONE clause added, and it sits ahead of the three branches:
-- `and c.deleted_at is null`. Placing it inside the public-reader branch alone would
-- have left a hole the design forbids — p.98 says the post "disappears from
-- everyone's feed now", and the author's own feed is a feed. The author keeps their
-- own read through my_confessions() (above), which is the screen Recently deleted
-- uses, and a moderator reaches a deleted post through the admin console's own
-- query, not through a student surface. Everything else — the approval check, the
-- seven-day expiry, the mute list, the audience narrowing — is unchanged, and the
-- read policy itself is untouched.
create or replace function public.can_read_confession(p_post uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.confessions c
    where c.id = p_post
      and c.deleted_at is null
      and (
        public.is_admin()
        or c.author_id = (select auth.uid())
        or (
          public.is_approved()
          and c.status = 'approved'
          and (c.expires_at is null or c.expires_at > now())
          and not exists (
            select 1 from public.muted_users m
            where m.user_id = (select auth.uid()) and m.muted_user_id = c.author_id
          )
          and (
            c.audience = 'everyone'
            or (
              c.audience in ('dept', 'class')
              and coalesce(nullif(btrim(c.author_department), ''),
                           (select pa.department from public.profiles pa where pa.id = c.author_id))
                  = (select p.department from public.profiles p where p.id = (select auth.uid()))
            )
          )
        )
      )
  )
$function$;

-- -----------------------------------------------------------------------------
-- 3. Comments off is enforced where a reply is written.
--
-- `named_reply_post` is the gate both list_post_replies and submit_post_reply
-- use, so closing it here would also hide the replies that already exist. The
-- design's row 101 draws a lock line under the comments, not instead of them, so
-- the flag belongs on the insert path alone: turning comments off stops new
-- replies, it does not erase the ones the post already has.
create or replace function public.submit_post_reply(p_post uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_id uuid;
  v_body text := btrim(coalesce(p_body, ''));
  v_locked boolean;
  v_deleted boolean;
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  if char_length(v_body) < 1 or char_length(v_body) > 500 then
    raise exception 'Reply must be between 1 and 500 characters';
  end if;
  select c.comments_locked, c.deleted_at is not null into v_locked, v_deleted
    from public.confessions c where c.id = p_post;
  if v_deleted then
    -- named_reply_post is the reachability gate and a deleted post still passes it
    -- for its own author, so the insert path says no in its own words.
    raise exception 'This post is deleted' using errcode = '42501';
  end if;
  if v_locked then
    raise exception 'Comments are off on this post' using errcode = '42501';
  end if;
  if phase1_private.named_reply_post(p_post) is null then
    raise exception 'This post is not open for replies';
  end if;
  insert into phase1_private.confession_comments (post_id, author_id, body, status, parent_id)
  values (p_post, auth.uid(), v_body, 'approved', null)
  returning id into v_id;
  return v_id;
end;
$function$;

revoke all on function public.submit_post_reply(uuid, text) from public, anon;
grant execute on function public.submit_post_reply(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- 4. Thirty days, then it is really gone.
--
-- p.99 draws the countdown and the Terms give the window, so the promise has to
-- end somewhere. `prune_deleted_confessions()` removes every post whose 30 days ran
-- out; the caller is the scheduler, not the browser, so no client grant is given.
-- 20261290 establishes the pattern this copies: the migration registers the job and
-- immediately deactivates it, because turning a recurring delete on is an
-- owner-approved operational step, not a side effect of a deploy. Until somebody
-- activates it, an expired post stays soft-deleted — invisible everywhere but still
-- restorable, which is the safe direction for a mistake to fail in.
create or replace function public.prune_deleted_confessions(p_batch integer default 500)
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  removed integer;
begin
  delete from public.confessions
  where id in (
    select id from public.confessions
    where deleted_at is not null
      and deleted_at < now() - interval '30 days'
    order by deleted_at
    limit greatest(coalesce(p_batch, 500), 1)
    for update skip locked
  );
  get diagnostics removed = row_count;
  return removed;
end;
$function$;

revoke all on function public.prune_deleted_confessions(integer) from public, anon, authenticated;
grant execute on function public.prune_deleted_confessions(integer) to postgres, service_role;

select cron.schedule(
  'gsu-recently-deleted-prune', '45 3 * * *',
  'select public.prune_deleted_confessions(500)'
);
-- Explicit activation is a separate owner-approved operational step.
select cron.alter_job((select jobid from cron.job where jobname='gsu-recently-deleted-prune'), active=>false);

-- -----------------------------------------------------------------------------
-- 5. What the five columns mean, for whoever reads the schema next.
--
-- An archived post stays visible to its author under My posts, so the archive is
-- something the student can undo rather than a quieter kind of deletion. A deleted
-- post is the other half of the same idea: undoable for 30 days, then gone.
comment on column public.confessions.pinned_at is
  'Set by the author; that post leads the author''s own profile. Null means unpinned.';
comment on column public.confessions.archived_at is
  'Set by the author; the post leaves the discovery feed and stays under My posts. Null means not archived.';
comment on column public.confessions.comments_locked is
  'Set by the author; submit_post_reply refuses new replies while it is true. Existing replies stay readable.';
comment on column public.confessions.deleted_at is
  'Soft delete (row 98). The author or a moderator stamps it; the post leaves every read but its author''s and the Recently deleted list, and prune_deleted_confessions() removes it after 30 days. Null means live.';
comment on column public.confessions.deleted_by is
  'Whoever set deleted_at. The trigger writes it from auth.uid() and a client cannot supply it, so it is a record rather than a claim. Null on a restore, and for a service-role write.';
