-- Realtime publication coverage (build spec phase 0, step 3).
--
-- The client subscribes to postgres_changes on more tables than the publication
-- covers. A subscription to an unpublished table is accepted but never delivers
-- anything, so the app silently falls back to refetch-on-navigation and looks
-- "almost live": chat invitations and a member's own membership changes only
-- appear after a reload. This adds the missing tables.
--
-- Tables the client subscribes to but that are deliberately NOT added:
--   profiles    removed on purpose in 20261116_launch_hardening (heavy traffic,
--               client uses its own refresh path).
--   chats       same migration; the client does not subscribe to it.
--   departments, app_settings
--               not published and not subscribed; the directory and settings
--               refresh through their own load() paths.
--
-- Membership only. Row Level Security still applies to every streamed row, so a
-- subscriber receives a change only for rows its policies already allow it to
-- select. Adding a table here does not widen who can see what.
--
-- Publication settings can only be changed by a replication-capable role; on
-- hosted Supabase that is the migration role, not service_role.

do $$
declare
  target text;
  missing text[] := array[
    'confessions',
    'confession_upvotes',
    'events',
    'resources',
    'chat_invites',
    'chat_members'
  ];
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    raise exception 'supabase_realtime publication is missing; enable Realtime before applying this migration';
  end if;

  foreach target in array missing loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = target
    ) then
      execute format('alter publication supabase_realtime add table public.%I', target);
      raise notice 'added public.% to supabase_realtime', target;
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Filtered DELETE streams need the old row identity.
--
-- 20261116/20261117 drop profiles and chats from the publication, and this
-- migration drops departures from the workspace stream, so DELETE is the event
-- that would otherwise go missing:
--   * chat_members  - a member is removed from a group and the remaining
--                     members keep seeing them until they reload.
--   * chat_invites  - a declined invite stops appearing only on reload.
--
-- Supabase does not apply RLS to DELETE payloads, because Postgres cannot check
-- access to a row that no longer exists. With RLS enabled on these tables the
-- old record carries the primary key only even when replica identity is full,
-- so this buys row identity for filtering rather than row contents. It does not
-- reveal anything the subscriber could not already read.
-- ---------------------------------------------------------------------------
alter table public.chat_members replica identity full;
alter table public.chat_invites replica identity full;

comment on table public.chat_members is
  'Chat membership. Realtime: published with replica identity full so departures reach other members.';
comment on table public.chat_invites is
  'Pending/accepted/declined invitations to private groups. Only the invitee and the inviter can see a row. Realtime: published with replica identity full so declines and withdrawals reach the invitee.';
