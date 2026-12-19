-- Confession identity must not be readable through PostgREST's table endpoint.
-- A creator is derived by the database, never supplied by the client.
begin;
alter table public.confessions alter column author_id set default auth.uid();

-- Table privileges subsume column revocations. Remove both table and any
-- existing per-column grants before granting the public feed projection.
revoke select, insert, update on public.confessions from public, anon, authenticated;
revoke select (id, content, status, author_id, created_at, post_as, author_name,
  expires_at, media_url, media_type, upvotes, author_department, poll_question,
  poll_options, poll_ends_at, audience) on public.confessions from public, anon, authenticated;
revoke insert (id, content, status, author_id, created_at, post_as, author_name,
  expires_at, media_url, media_type, upvotes, author_department, poll_question,
  poll_options, poll_ends_at, audience) on public.confessions from public, anon, authenticated;
revoke update (id, content, status, author_id, created_at, post_as, author_name,
  expires_at, media_url, media_type, upvotes, author_department, poll_question,
  poll_options, poll_ends_at, audience) on public.confessions from public, anon, authenticated;

grant select (id, content, status, created_at, post_as, author_name,
  author_department, media_url, media_type, expires_at, poll_question,
  poll_options, poll_ends_at) on public.confessions to authenticated;
grant insert (id, content, status, created_at, post_as, author_name,
  author_department, media_url, media_type, expires_at, poll_question,
  poll_options, poll_ends_at, audience) on public.confessions to authenticated;
-- Existing admin review client updates only these fields; all other changes
-- require a privileged function. Upvotes use toggle_confession_upvote().
grant update (content, status) on public.confessions to authenticated;

create or replace function public.guard_confession_update()
returns trigger language plpgsql set search_path = '' as $function$
begin
  if current_user in ('authenticated', 'anon') and not public.is_admin() then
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
       or new.expires_at is distinct from old.expires_at
       or new.media_url is distinct from old.media_url
       or new.media_type is distinct from old.media_type
       or new.audience is distinct from old.audience
       or new.upvotes is distinct from old.upvotes then
      raise exception 'Confession updates require moderator authority' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$function$;

-- The existing reviewer endpoint must not reveal authors as a side effect.
-- Its current admin-only gate is retained until the full moderation model is
-- aligned; do not grant delegated capabilities merely to hide this mismatch.
drop function if exists public.list_confession_reports();
create function public.list_confession_reports()
returns table(id uuid, post_id uuid, reason text, details text, status text,
  created_at timestamptz, report_count bigint, post_text text, post_status text)
language plpgsql stable security definer set search_path = '' as $function$
begin
  if not public.is_admin() then
    raise exception 'Moderator access required' using errcode = '42501';
  end if;
  return query
    select r.id, r.post_id, r.reason, r.details, r.status, r.created_at,
      count(*) over (partition by r.post_id), c.content, c.status
    from phase1_private.confession_reports r
    join public.confessions c on c.id = r.post_id
    where r.status = 'open' order by r.created_at desc;
end;
$function$;
revoke all on function public.list_confession_reports() from public, anon;
grant execute on function public.list_confession_reports() to authenticated, service_role;
revoke all on function public.confession_author(uuid) from public, anon, authenticated;
commit;
