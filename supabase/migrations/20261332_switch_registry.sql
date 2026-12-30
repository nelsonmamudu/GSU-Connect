-- Switch registry: one key list for the client and the server.
--
-- Adds the missing voice_calls switch (seeded off, matching the client
-- fallback), guards public.calls while voice calls are off, makes the anonymous
-- comment read functions return nothing while anonymous comments are off, and
-- adds a client-callable read of the current switch values. Existing flag values
-- are not changed. The migration fails if public.feature_flags keys drift from
-- src/config/featureRegistry.ts.

insert into public.feature_flags (key, label, description, enabled) values
  ('voice_calls', 'Voice calls', 'One-to-one voice calls.', false)
on conflict (key) do nothing;

-- Voice calls: every API write is refused while the switch is off. Turning the
-- switch on passes the write to the normal RLS policies. Insert and delete
-- grants were revoked in 20261232; update was restored in 20261297.
drop trigger if exists feature_guard_calls on public.calls;
create trigger feature_guard_calls
  before insert or update or delete
  on public.calls
  for each row execute function phase1_private.enforce_feature_flag('voice_calls');

grant insert, delete on public.calls to authenticated;

-- Anonymous comment reads return nothing while the switch is off. The table
-- trigger feature_guard_anonymous_comments still refuses anonymous writes; named
-- replies and moderation stay available.
create or replace function public.list_anonymous_comments(
  p_post uuid,
  p_before_time timestamptz default null,
  p_before_id uuid default null
)
returns table (
  id uuid,
  body text,
  status text,
  created_at timestamptz,
  alias text,
  parent_id uuid,
  parent_alias text,
  mine boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  if not phase1_private.feature_enabled('anonymous_comments') then return; end if;
  if not public.can_read_confession(p_post) then return; end if;
  return query
    with base as (
      select c.id, c.body, c.status, c.created_at, c.author_id, c.parent_id
      from phase1_private.confession_comments c
      where c.post_id = p_post and c.status = 'approved'
        and not exists (
          select 1
          from public.muted_users m
          where m.user_id = auth.uid()
            and m.muted_user_id = c.author_id
        )
    ), firsts as (
      select b.author_id, min(b.created_at) as first_at from base b group by b.author_id
    ), ranked as (
      select f.author_id, row_number() over (order by f.first_at, f.author_id) as n from firsts f
    )
    select b.id, b.body, b.status, b.created_at, 'Anonymous ' || r.n::text,
           b.parent_id,
           case when pb.id is null then null else 'Anonymous ' || pr.n::text end,
           b.author_id = auth.uid()
    from base b
    join ranked r on r.author_id = b.author_id
    left join base pb on pb.id = b.parent_id
    left join ranked pr on pr.author_id = pb.author_id
    where (p_before_time is null or (b.created_at, b.id) < (p_before_time, coalesce(p_before_id, '00000000-0000-0000-0000-000000000000'::uuid)))
    order by b.created_at desc, b.id desc
    limit 50;
end
$function$;

create or replace function public.confession_comment_counts(p_posts uuid[])
returns table (post_id uuid, approved_count bigint)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  if not phase1_private.feature_enabled('anonymous_comments') then return; end if;
  return query
    select c.post_id, count(*)::bigint
    from phase1_private.confession_comments c
    where c.post_id = any(p_posts) and c.status = 'approved'
      and public.can_read_confession(c.post_id)
      and not exists (
        select 1
        from public.muted_users m
        where m.user_id = auth.uid()
          and m.muted_user_id = c.author_id
      )
    group by c.post_id;
end
$function$;

-- Client read of every switch. The table itself stays admin-only; this exposes
-- only the key and boolean state to a signed-in account.
create or replace function public.app_feature_flags()
returns table (key text, enabled boolean)
language sql
stable
security definer
set search_path = ''
as $function$
  select f.key, f.enabled
  from public.feature_flags f
  order by f.key;
$function$;

revoke all on function public.app_feature_flags() from public, anon, authenticated;
grant execute on function public.app_feature_flags() to authenticated;

-- Server registry check: the table must contain exactly the client keys.
create or replace function phase1_private.assert_feature_registry()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_registry constant text[] := array[
    'anonymous_chat',
    'anonymous_comments',
    'campus_clash',
    'class_checkin',
    'confessions',
    'creator_tips',
    'daily_drop',
    'gsu_plus',
    'live_rooms',
    'marketplace',
    'moments',
    'paid_tickets',
    'partner_portal',
    'rides',
    'rides_errands',
    'security_captcha_enabled',
    'sponsored_posts',
    'spotlight',
    'stickers',
    'streaks_points',
    'voice_calls',
    'wrapped'
  ];
  v_actual text[];
begin
  select coalesce(array_agg(f.key order by f.key), '{}'::text[])
    into v_actual
    from public.feature_flags f;
  if v_actual is distinct from v_registry then
    raise exception 'feature_flags keys (%) do not match the client registry (%)',
      array_to_string(v_actual, ', '), array_to_string(v_registry, ', ')
      using errcode = 'P0001';
  end if;
end;
$function$;

revoke all on function phase1_private.assert_feature_registry() from public, anon, authenticated;

do $check$
begin
  perform phase1_private.assert_feature_registry();
end
$check$;

notify pgrst, 'reload schema';
