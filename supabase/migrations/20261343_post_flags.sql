-- Chapter 04, row 97: pin, archive and comments-off on a post.
--
-- Three columns on confessions rather than a status overload: a post can be
-- pinned *and* approved, archived *and* approved. Reusing `status` would make
-- archive look like deletion and pinning look like moderation.
--
-- RLS: enabled already. This migration adds ONE policy, which only decides which
-- ROWS an author may write — author_id = auth.uid() and the post is not deleted.
-- RLS alone cannot decide which COLUMNS change, and an own-row policy on its own
-- would let a pending post approve itself by writing status = 'approved'. So the
-- columns are enforced by the trigger below, not by the policy:
--
--   1. a caller with no auth.uid() (service role, migrations, backoffice) passes;
--   2. a moderator (founder, faculty_admin, dept_admin, read from profiles) passes,
--      which is how an office pins a notice;
--   3. anyone else may change ONLY pinned_at, archived_at, comments_locked and
--      poll_results_rule, plus status when the new value is 'deleted' — deleting
--      your own post is the one status move an owner is allowed;
--   4. any other difference between OLD and NEW raises 42501.
--
-- The comparison strips the four allowed columns out of both rows and compares
-- what is left, so a column added to confessions later is protected by default
-- instead of being silently writable. The same trigger covers
-- poll_results_rule from 20261346: an author may set the rule, never the tally
-- path or anything else on the row.
alter table public.confessions
  add column if not exists pinned_at timestamptz,
  add column if not exists archived_at timestamptz,
  add column if not exists comments_locked boolean not null default false;

create policy "confessions author sets own flags"
  on public.confessions for update
  to authenticated
  using (author_id = auth.uid() and status <> 'deleted')
  with check (author_id = auth.uid() and status <> 'deleted');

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

  -- Deleting your own post is a status move an owner may make. Nothing else is.
  if new.status is distinct from old.status
     and not (new.status = 'deleted' and old.status <> 'deleted') then
    raise exception 'confessions: an author may only move a post to deleted'
      using errcode = '42501';
  end if;

  stripped_old := to_jsonb(old) - 'pinned_at' - 'archived_at' - 'comments_locked'
                               - 'poll_results_rule' - 'status' - 'updated_at';
  stripped_new := to_jsonb(new) - 'pinned_at' - 'archived_at' - 'comments_locked'
                               - 'poll_results_rule' - 'status' - 'updated_at';

  if stripped_old is distinct from stripped_new then
    raise exception 'confessions: an author may change only pin, archive, comments and poll-results settings'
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

create index if not exists confessions_pinned_idx
  on public.confessions (pinned_at desc nulls last)
  where pinned_at is not null;
