-- Workspace gate coverage (build spec phase 0, step 4).
--
-- 20261119 created `workspace_gate`, a RESTRICTIVE policy requiring
-- public.is_approved() on eleven workspace tables. It never covered
-- `chat_invites`, so an account that loses approval (suspended, expired,
-- rejected after joining a group) keeps read access to the invitations it sent
-- and received. `chat_invites` rows carry the chat id and both user ids, which
-- is the same relationship chat_members and chats already gate.
--
-- The other five tables without the gate stay without it on purpose:
--   gpa_states      every policy already requires is_approved().
--   moments         every policy already requires is_approved().
--   account_recovery, entry_changes
--                   read by the pending/rejected status screens before the
--                   account is approved. A gate here would break signup for
--                   exactly the people it is meant to help.
--   support_requests, funnel_events
--                   written before signup (roles include anon), so they are not
--                   workspace tables.
--
-- Additive only: no policy is dropped. 20261130 deliberately dropped the
-- permissive ALL gate from announcements, confessions, statuses and
-- message_reports because it let any approved account update or delete rows;
-- that decision is untouched here.

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'chat_invites'
      and policyname = 'workspace_gate'
  ) then
    create policy workspace_gate on public.chat_invites
      as restrictive for all to public
      using ((select public.is_approved()))
      with check ((select public.is_approved()));
  end if;
end $$;
