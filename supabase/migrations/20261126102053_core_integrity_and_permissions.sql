-- Close the last client-side write holes before the UI polish pass.
--
-- 1. Materials may enter approved only through a scoped reviewer or the
--    security-definer review flow.
-- 2. Poll options/tallies are immutable to direct authenticated UPDATEs;
--    vote_on_poll remains the write path.
-- 3. Anonymous identity disclosure (and anonymous-comment moderation, where
--    that optional pilot is installed) is founder-only.
-- 4. Campus authors may delete their own posts.
-- 5. Only the notice-author roles exposed by the composer may insert notices.

-- ---------------------------------------------------------------------------
-- 1. Resource approval transition guard
-- ---------------------------------------------------------------------------
create or replace function public.guard_resource_approval_transition()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  -- apply_scoped_approval runs first (zz_scoped_approval), so an INSERT has
  -- already been resolved to pending/approved from the uploader's real scope.
  -- A direct reviewer UPDATE is also allowed; review_scoped_item executes as
  -- its definer and therefore reaches this trigger as a trusted server flow.
  if current_user in ('authenticated', 'anon')
     and new.approval_status = 'approved'
     and (tg_op = 'INSERT' or old.approval_status is distinct from 'approved')
     and not coalesce(public.can_review_scoped_item(
       new.scope_tier,
       new.target_faculty,
       new.target_department,
       new.target_level
     ), false) then
    raise exception 'Only a scoped reviewer can approve this material'
      using errcode = '42501';
  end if;
  return new;
end
$function$;

drop trigger if exists zzz_resources_approval_guard on public.resources;
create trigger zzz_resources_approval_guard
before insert or update of approval_status, scope_tier, target_faculty, target_department, target_level
on public.resources
for each row execute function public.guard_resource_approval_transition();

-- ---------------------------------------------------------------------------
-- 2. Poll integrity (legacy polls table and the active message envelope)
-- ---------------------------------------------------------------------------
create or replace function public.guard_poll_update()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if current_user in ('authenticated', 'anon') then
    -- to_jsonb keeps this guard compatible with deployments that also have a
    -- dedicated votes column, while the baseline stores tallies in options.
    if (to_jsonb(new) -> 'options') is distinct from (to_jsonb(old) -> 'options')
       or (to_jsonb(new) -> 'votes') is distinct from (to_jsonb(old) -> 'votes') then
      raise exception 'Poll choices and votes can only change through an authorized poll RPC'
        using errcode = '42501';
    end if;
    if new.id is distinct from old.id
       or new.chat_id is distinct from old.chat_id
       or new.created_by is distinct from old.created_by
       or new.created_at is distinct from old.created_at then
      raise exception 'You cannot change these poll fields' using errcode = '42501';
    end if;
    if old.created_by is distinct from auth.uid()
       and (new.question is distinct from old.question
            or new.message_id is distinct from old.message_id) then
      raise exception 'Only the poll author can edit poll metadata' using errcode = '42501';
    end if;
  end if;
  return new;
end
$function$;

drop trigger if exists polls_guard on public.polls;
create trigger polls_guard before update on public.polls
for each row execute function public.guard_poll_update();

-- Remove the old broad "any chat member may update" path. Authors may still
-- edit non-tally metadata, but no client role receives UPDATE(options/votes).
drop policy if exists "polls vote" on public.polls;
drop policy if exists "polls edit metadata" on public.polls;
create policy "polls edit metadata" on public.polls
for update to authenticated
using (created_by = (select auth.uid()) and public.can_access_chat(chat_id))
with check (created_by = (select auth.uid()) and public.can_access_chat(chat_id));

revoke update on public.polls from authenticated, anon;
grant update (question, message_id) on public.polls to authenticated;

do $optional_votes_privilege$
begin
  if exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'polls' and column_name = 'votes'
  ) then
    execute 'revoke update (votes) on public.polls from authenticated, anon';
  end if;
end
$optional_votes_privilege$;
revoke update (options) on public.polls from authenticated, anon;

-- Active polls are encoded in messages. A sender used to be able to edit the
-- JSON and forge pollOptions/pollVotes because content is also the text-edit
-- field. Compare the two envelopes before applying the normal edit guard.
create or replace function public.guard_message_update()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
  v_old jsonb := '{}'::jsonb;
  v_new jsonb := '{}'::jsonb;
begin
  if current_user in ('authenticated', 'anon') then
    begin
      v_old := old.content::jsonb;
      if jsonb_typeof(v_old) is distinct from 'object' then v_old := '{}'::jsonb; end if;
    exception when others then
      v_old := '{}'::jsonb;
    end;
    begin
      v_new := new.content::jsonb;
      if jsonb_typeof(v_new) is distinct from 'object' then v_new := '{}'::jsonb; end if;
    exception when others then
      v_new := '{}'::jsonb;
    end;

    if (v_old -> 'pollOptions') is distinct from (v_new -> 'pollOptions')
       or (v_old -> 'pollVotes') is distinct from (v_new -> 'pollVotes') then
      raise exception 'Poll choices and votes can only change through vote_on_poll'
        using errcode = '42501';
    end if;

    if not public.is_admin() then
      if new.id is distinct from old.id
         or new.chat_id is distinct from old.chat_id
         or new.sender_id is distinct from old.sender_id
         or new.created_at is distinct from old.created_at
         or new.media_url is distinct from old.media_url
         or new.media_type is distinct from old.media_type
         or new.file_name is distinct from old.file_name
         or new.is_view_once is distinct from old.is_view_once
         or new.viewed_by is distinct from old.viewed_by
         or new.reply_to_id is distinct from old.reply_to_id
         or new.starred_by is distinct from old.starred_by
         or new.reactions is distinct from old.reactions
         or new.is_deleted is distinct from old.is_deleted then
        raise exception 'Direct message updates are limited to editing the text of your own message';
      end if;
    end if;
  end if;
  return new;
end
$function$;

drop trigger if exists messages_guard on public.messages;
create trigger messages_guard before update on public.messages
for each row execute function public.guard_message_update();

-- ---------------------------------------------------------------------------
-- 3. Founder-only anonymous identity access
-- ---------------------------------------------------------------------------
create or replace function public.reveal_confession_author(cid uuid, safety_reason text)
returns uuid
language plpgsql volatile security definer
set search_path = ''
as $function$
declare author uuid;
begin
  if not coalesce(public.is_founder(), false) then
    raise exception 'Founder authorization required' using errcode = '42501';
  end if;
  if safety_reason is null or safety_reason not in (
    'credible_threat', 'harassment_or_doxxing', 'minor_safety', 'other_serious_safety'
  ) then
    raise exception 'Select a serious safety reason' using errcode = '22023';
  end if;
  select c.author_id into author from public.confessions c where c.id = cid;
  if not found or author is null then return null; end if;
  insert into phase1_private.confession_author_access_log
    (confession_id, reviewer_id, reason)
  values (cid, auth.uid(), safety_reason);
  return author;
end
$function$;
revoke all on function public.reveal_confession_author(uuid, text) from public, anon, authenticated;
grant execute on function public.reveal_confession_author(uuid, text) to authenticated;

-- Anonymous comments are an optional pilot in some deployments. Preserve the
-- installed implementation exactly and narrow its existing admin predicate;
-- this avoids replacing newer reply/alias logic with an older draft body.
do $optional_anonymous_comment_guards$
declare
  v_signature text;
  v_definition text;
begin
  foreach v_signature in array array[
    'public.review_anonymous_comment(uuid,text)',
    'public.reveal_anonymous_comment_author(uuid,text)'
  ] loop
    if to_regprocedure(v_signature) is not null then
      select pg_get_functiondef(to_regprocedure(v_signature)) into v_definition;
      v_definition := replace(v_definition, 'public.is_admin()', 'public.is_founder()');
      execute v_definition;
    end if;
  end loop;
end
$optional_anonymous_comment_guards$;

-- ---------------------------------------------------------------------------
-- 4. Campus post author delete
-- ---------------------------------------------------------------------------
drop policy if exists "confessions delete" on public.confessions;
create policy "confessions delete" on public.confessions
for delete to authenticated
using (
  public.is_approved()
  and (
    author_id = (select auth.uid())
    or public.is_admin()
    or public.is_founder()
  )
);
grant delete on public.confessions to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Notice composer/server role alignment
-- ---------------------------------------------------------------------------
create or replace function public.can_submit_notice()
returns boolean
language sql stable security definer
set search_path = ''
as $function$
  select public.is_approved() and exists (
    select 1 from public.profiles p
     where p.id = auth.uid()
       and p.status = 'approved'
       and p.role in ('founder', 'faculty_admin', 'lecturer', 'dept_admin', 'class_rep')
  )
$function$;
revoke all on function public.can_submit_notice() from public, anon;
grant execute on function public.can_submit_notice() to authenticated;

drop policy if exists "Verified users can submit announcements" on public.announcements;
drop policy if exists "Privileged users can post announcements" on public.announcements;
drop policy if exists "Authorized roles can submit announcements" on public.announcements;
create policy "Authorized roles can submit announcements" on public.announcements
for insert to authenticated
with check (
  public.can_submit_notice()
  and author_id = (select auth.uid())
);
