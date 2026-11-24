-- Rollback for 20261210_realtime_publication.sql
--
-- Only reverses what that migration adds. chat_members and confession_upvotes
-- were already published before it ran (confession_upvotes in 20261117,
-- chat_members earlier still), so dropping them here would silently regress a
-- working stream: chat membership changes would stop reaching other devices.
--
-- Replica identity is restored first, then the four newly published tables are
-- removed.

alter table public.chat_members replica identity default;
alter table public.chat_invites replica identity default;

do $$
declare
  target text;
begin
  foreach target in array array['confessions', 'events', 'resources', 'chat_invites'] loop
    if exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = target
    ) then
      execute format('alter publication supabase_realtime drop table public.%I', target);
    end if;
  end loop;
end $$;
