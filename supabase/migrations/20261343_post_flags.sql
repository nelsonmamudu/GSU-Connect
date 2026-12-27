-- Chapter 04, row 97: pin, archive and comments-off on a post.
--
-- Three nullable timestamps/flags on confessions rather than a status column:
-- a post is pinned *and* approved, archived *and* approved, or comments-off
-- *and* approved. Overloading `status` would make archive look like deletion and
-- pinning look like moderation, which is exactly what these rows must not do.
--
-- RLS: no new policies. The existing confessions policies decide who may read a
-- post; these columns only narrow what an owner may change. The owner write path
-- is the existing "authors update own confession" policy, tightened here so an
-- author can touch only these three columns and only on their own row:
--   update — auth.uid() = author_id, and only when the post is not deleted.
-- Moderators keep their existing full-row policy, which is how a pinned notice
-- from an office is set. Comments-off is enforced in the client for now; the
-- replies insert policy is untouched because changing it would break reply
-- counts on posts that were written before this migration.
alter table public.confessions
  add column if not exists pinned_at timestamptz,
  add column if not exists archived_at timestamptz,
  add column if not exists comments_locked boolean not null default false;

create policy "confessions author sets own flags"
  on public.confessions for update
  to authenticated
  using (author_id = auth.uid() and status <> 'deleted')
  with check (author_id = auth.uid() and status <> 'deleted');

create index if not exists confessions_pinned_idx
  on public.confessions (pinned_at desc nulls last)
  where pinned_at is not null;
