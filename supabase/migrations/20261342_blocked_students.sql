-- Chapter 04, row 83: a student's block list.
--
-- Blocking is one-sided and private: the blocker decides, the blocked student is
-- never told, and neither side may read the other's list. This is a separate
-- table rather than a flag on profiles so that unblocking is a delete and the
-- block cannot be inferred from a profile row.
--
-- RLS: enabled. Four policies, all scoped to auth.uid():
--   read    — a student sees the rows where they are the blocker;
--   insert  — a student may block as themselves only, and not themselves;
--   delete  — a student may unblock only their own rows;
--   update  — none. A block is created or removed, never edited.
-- The blocked student has no policy and therefore no access: no row, no name,
-- no count. Feed filtering reads the blocker's own rows, which is allowed.
create table if not exists public.blocked_students (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint blocked_students_not_self check (blocker_id <> blocked_id)
);

alter table public.blocked_students enable row level security;

create policy "blocked_students read own list"
  on public.blocked_students for select
  to authenticated
  using (blocker_id = auth.uid());

create policy "blocked_students block as self"
  on public.blocked_students for insert
  to authenticated
  with check (blocker_id = auth.uid() and blocked_id <> auth.uid());

create policy "blocked_students unblock own row"
  on public.blocked_students for delete
  to authenticated
  using (blocker_id = auth.uid());

create index if not exists blocked_students_blocked_idx
  on public.blocked_students (blocked_id);
