-- Multi-school foundation: school scoping in the database.
--
-- One school exists today, with the text id 'gsu'. Nothing user-visible
-- changes: every existing row takes the default 'gsu', and current_school_id()
-- falls back to 'gsu' whenever the JWT has no valid school_id claim.
--
-- 1. Add school_id text not null default 'gsu' to every base table in public
--    and phase1_private. The loop covers existing and future tables without a
--    hand-written list; ADD COLUMN with a constant default is metadata only.
-- 2. Add <table>_school_id_idx for each of those tables.
-- 3. Add public.current_school_id() (stable, security invoker, safe on a
--    missing or malformed request.jwt.claims).
-- 4. Make the simple row-local policies school aware. Policies that use joins,
--    subqueries, private helper tables, security definer helper functions or
--    feature-guard triggers stay unchanged for a follow-up.

-- ---------------------------------------------------------------- columns ---
do $school_columns$
declare
  t record;
  col_exists boolean;
begin
  for t in
    select schemaname, tablename
      from pg_tables
     where schemaname in ('public', 'phase1_private')
     order by schemaname, tablename
  loop
    select exists (
      select 1
        from pg_attribute a
        join pg_class c on c.oid = a.attrelid
        join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = t.schemaname
         and c.relname = t.tablename
         and a.attname = 'school_id'
         and a.attnum > 0
         and not a.attisdropped
    ) into col_exists;

    if not col_exists then
      execute format(
        'alter table %I.%I add column if not exists school_id text not null default %L',
        t.schemaname, t.tablename, 'gsu'
      );
    end if;
  end loop;
end
$school_columns$;

-- ----------------------------------------------------------------- indexes ---
do $school_indexes$
declare
  t record;
  idx_name text;
  idx_exists boolean;
begin
  for t in
    select schemaname, tablename
      from pg_tables
     where schemaname in ('public', 'phase1_private')
     order by schemaname, tablename
  loop
    idx_name := t.tablename || '_school_id_idx';

    select exists (
      select 1
        from pg_class c
        join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = t.schemaname
         and c.relname = idx_name
         and c.relkind = 'i'
    ) into idx_exists;

    if not idx_exists then
      execute format(
        'create index %I on %I.%I (school_id)',
        idx_name, t.schemaname, t.tablename
      );
    end if;
  end loop;
end
$school_indexes$;

-- ------------------------------------------------------------------ helper ---
create or replace function public.current_school_id()
returns text
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $school_fn$
declare
  raw text;
  claims jsonb;
  value text;
begin
  raw := current_setting('request.jwt.claims', true);
  if raw is null or btrim(raw) = '' then
    return 'gsu';
  end if;

  claims := raw::jsonb;
  if claims is null or jsonb_typeof(claims) <> 'object' then
    return 'gsu';
  end if;

  value := btrim(coalesce(claims ->> 'school_id', ''));
  if value = '' then
    return 'gsu';
  end if;
  -- School ids are lowercase slugs, e.g. 'gsu'. Anything else is malformed.
  if value !~ '^[a-z0-9][a-z0-9_-]{0,63}$' then
    return 'gsu';
  end if;

  return value;
exception
  when others then
    return 'gsu';
end
$school_fn$;

-- The helper is called from RLS policy expressions, so signed-in clients need
-- EXECUTE. It is not exposed to anon: no anon policy calls it in this change.
revoke execute on function public.current_school_id() from public, anon;
grant execute on function public.current_school_id() to authenticated, service_role;

-- ------------------------------------------------------- school-aware RLS ---
-- Only simple row-local policies are changed here. Each predicate is the
-- original predicate AND school_id = public.current_school_id(). With the
-- default 'gsu' claim (or no claim), every existing row still matches.

alter policy "Users read own recovery email" on public.account_recovery
  using ((user_id = (select auth.uid())) and school_id = public.current_school_id());

alter policy "calls delete" on public.calls
  using (((caller_id = (select auth.uid())) or (receiver_id = (select auth.uid()))) and school_id = public.current_school_id());

alter policy "calls read" on public.calls
  using (((caller_id = (select auth.uid())) or (receiver_id = (select auth.uid()))) and school_id = public.current_school_id());

alter policy "calls update" on public.calls
  using (((caller_id = (select auth.uid())) or (receiver_id = (select auth.uid()))) and school_id = public.current_school_id())
  with check (((caller_id = (select auth.uid())) or (receiver_id = (select auth.uid()))) and school_id = public.current_school_id());

alter policy "calls_update_participant" on public.calls
  using (((auth.uid() = caller_id) or (auth.uid() = receiver_id)) and school_id = public.current_school_id())
  with check (((auth.uid() = caller_id) or (auth.uid() = receiver_id)) and school_id = public.current_school_id());

alter policy "Read own badges" on public.campus_badges
  using ((user_id = (select auth.uid())) and school_id = public.current_school_id());

alter policy "Read own activity" on public.campus_daily_activity
  using ((user_id = (select auth.uid())) and school_id = public.current_school_id());

alter policy "Read own points" on public.campus_points
  using ((user_id = (select auth.uid())) and school_id = public.current_school_id());

alter policy "Read own streak" on public.campus_streaks
  using ((user_id = (select auth.uid())) and school_id = public.current_school_id());

alter policy "Capability catalog is readable" on public.capabilities
  using (true and school_id = public.current_school_id());

alter policy "Capability roles are readable" on public.capability_roles
  using (true and school_id = public.current_school_id());

alter policy "invitee or inviter reads" on public.chat_invites
  using (((user_id = (select auth.uid())) or (invited_by = (select auth.uid()))) and school_id = public.current_school_id());

alter policy "members clear own focus presence" on public.focus_presence
  using ((user_id = auth.uid()) and school_id = public.current_school_id());

alter policy "funnel_events_insert_own" on public.funnel_events
  with check (((user_id is null) or (user_id = auth.uid())) and school_id = public.current_school_id());

alter policy "media_assets_insert_own" on public.media_assets
  with check (((owner = auth.uid()) and (key ~~ (('%/'::text || (auth.uid())::text) || '/%'::text))) and school_id = public.current_school_id());

alter policy "media_assets_read" on public.media_assets
  using ((owner = (select auth.uid())) and school_id = public.current_school_id());

alter policy "mutes are private to their owner" on public.muted_users
  using ((user_id = (select auth.uid())) and school_id = public.current_school_id())
  with check (((user_id = (select auth.uid())) and (user_id <> muted_user_id)) and school_id = public.current_school_id());

alter policy "Read own notice acknowledgements" on public.notice_acknowledgements
  using ((user_id = (select auth.uid())) and school_id = public.current_school_id());

alter policy "Read own notification preferences" on public.notification_preferences
  using ((user_id = (select auth.uid())) and school_id = public.current_school_id());

alter policy "Read own notifications" on public.notifications
  using ((user_id = (select auth.uid())) and school_id = public.current_school_id());

alter policy "Update own notifications" on public.notifications
  using ((user_id = (select auth.uid())) and school_id = public.current_school_id())
  with check ((user_id = (select auth.uid())) and school_id = public.current_school_id());

alter policy "own poll vote read" on public.poll_votes
  using (((select auth.uid()) = user_id) and school_id = public.current_school_id());

alter policy "post reactions are private to their owner" on public.post_reactions
  using ((user_id = (select auth.uid())) and school_id = public.current_school_id())
  with check ((user_id = (select auth.uid())) and school_id = public.current_school_id());

alter policy "profiles read" on public.profiles
  using ((id = (select auth.uid())) and school_id = public.current_school_id());

alter policy "profiles update own" on public.profiles
  using ((id = (select auth.uid())) and school_id = public.current_school_id())
  with check ((id = (select auth.uid())) and school_id = public.current_school_id());

alter policy "Role capabilities are readable" on public.role_capabilities
  using (true and school_id = public.current_school_id());

alter policy "saved posts are private to their owner" on public.saved_posts
  using ((user_id = (select auth.uid())) and school_id = public.current_school_id())
  with check ((user_id = (select auth.uid())) and school_id = public.current_school_id());

alter policy "participants read study partner invites" on public.study_partner_invites
  using (((sender_id = auth.uid()) or (recipient_id = auth.uid())) and school_id = public.current_school_id());
