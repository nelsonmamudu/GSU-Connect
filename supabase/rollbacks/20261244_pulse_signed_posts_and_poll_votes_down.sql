-- Rollback: remove Pulse poll voting and department stamping.
--
-- Signed posts keep their content and stay on the author's profile. Before
-- restoring NOT NULL on expires_at, any named post that had NULL gets the old
-- 7-day window measured from its created_at (or now() + 7 days if that window
-- already passed, so restoring NOT NULL cannot silently hide existing posts).

do $do$
begin
  if exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'poll_votes'
  ) then
    alter publication supabase_realtime drop table public.poll_votes;
  end if;
end
$do$;

drop function if exists public.vote_on_post_poll(uuid, integer);
drop function if exists public.get_post_poll_results(uuid[]);
drop function if exists phase1_private.vote_on_post_poll(uuid, integer);
drop function if exists phase1_private.get_post_poll_results(uuid[]);
drop table if exists public.poll_votes;

drop function if exists public.my_confessions();
create function public.my_confessions()
returns table (
  id uuid,
  content text,
  status text,
  created_at timestamptz,
  post_as text,
  media_url text,
  media_type text,
  expires_at timestamptz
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
           c.media_url, c.media_type, c.expires_at
    from public.confessions c
    where c.author_id = auth.uid()
    order by c.created_at desc;
end;
$function$;
revoke all on function public.my_confessions() from public, anon;
grant execute on function public.my_confessions() to authenticated;

drop trigger if exists confessions_prepare_insert on public.confessions;
drop function if exists public.prepare_confession_insert();

alter table public.confessions
  drop constraint if exists confessions_poll_shape,
  drop constraint if exists confessions_author_department_named_only,
  drop column if exists author_department,
  drop column if exists poll_question,
  drop column if exists poll_options,
  drop column if exists poll_ends_at;

drop function if exists phase1_private.valid_poll_options(jsonb);
drop index if exists public.confessions_named_dept_created_idx;

update public.confessions
   set expires_at = greatest(coalesce(created_at, now()) + interval '7 days', now() + interval '7 days')
 where expires_at is null;

alter table public.confessions
  alter column expires_at set not null;

create or replace function public.guard_confession_update()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if current_user in ('authenticated','anon') and not public.is_admin() then
    if new.id is distinct from old.id or new.content is distinct from old.content or new.status is distinct from old.status
       or new.author_id is distinct from old.author_id or new.created_at is distinct from old.created_at then
      raise exception 'You can only upvote confessions';
    end if;
  end if;
  return new;
end;
$function$;

drop policy if exists "confessions read" on public.confessions;
create policy "confessions read" on public.confessions
  for select using (
    public.is_approved() and (
      ((status = 'approved') and (expires_at > now()))
      or public.is_admin()
      or (author_id = (select auth.uid()))
    )
  );
