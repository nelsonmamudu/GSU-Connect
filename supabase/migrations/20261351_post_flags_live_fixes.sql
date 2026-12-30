-- Live fixes for 20261343_post_flags.sql, found by testing on staging 2026-12-29.
-- Apply AFTER 20261343. Applied to staging and production on 2026-12-29.

-- 1. Grants the app needs for direct PostgREST updates of its own post flags.
--    Without these, authenticated gets "permission denied for table confessions".
grant select (id) on public.confessions to authenticated;
grant update (pinned_at, archived_at, comments_locked, content, deleted_at, deleted_by)
  on public.confessions to authenticated;

-- 2. The old guard_confession_update() trigger blocked every author content
--    update, which contradicts the 24-hour edit rule in 20261343. It now uses
--    the same allowed-column set as confessions_owner_column_guard(), which is
--    what enforces the 24-hour window, own-row RLS and the deleted_by stamp.
create or replace function public.guard_confession_update()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if current_user in ('authenticated', 'anon') and auth.uid() is not null and not exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role in ('founder', 'faculty_admin', 'dept_admin', 'admin')
  ) then
    if (to_jsonb(new) - 'pinned_at' - 'archived_at' - 'comments_locked' - 'poll_results_rule' - 'content' - 'deleted_at' - 'deleted_by' - 'updated_at')
       is distinct from
       (to_jsonb(old) - 'pinned_at' - 'archived_at' - 'comments_locked' - 'poll_results_rule' - 'content' - 'deleted_at' - 'deleted_by' - 'updated_at') then
      raise exception 'Confession updates require moderator authority' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$function$;

-- 3. Restore through a security definer RPC. PostgreSQL applies the SELECT
--    policy to rows read by UPDATE, and can_read_confession() hides deleted
--    posts from everyone including the author, so the app's direct
--    .update({deleted_at: null}) matches 0 rows. This RPC bypasses RLS safely:
--    it only clears deleted_at on the caller's own deleted post.
create or replace function public.restore_own_confession(p_post uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  n integer;
begin
  if auth.uid() is null then
    raise exception 'Sign in again' using errcode = '42501';
  end if;
  update public.confessions
     set deleted_at = null, deleted_by = null
   where id = p_post
     and author_id = auth.uid()
     and deleted_at is not null;
  get diagnostics n = row_count;
  return n = 1;
end;
$function$;
revoke all on function public.restore_own_confession(uuid) from public, anon;
grant execute on function public.restore_own_confession(uuid) to authenticated;
