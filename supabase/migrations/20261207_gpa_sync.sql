-- GPA sync (build spec 7): the calculator's result follows the student between
-- devices. One row per account, readable and writable only by that account.
-- Applied to production on 2026-11-23. Rollback: supabase/rollbacks/20261207_gpa_sync_down.sql

create table if not exists public.gpa_states (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  courses jsonb not null default '[]'::jsonb,
  prior_units text not null default '',
  prior_cgpa text not null default '',
  target_cgpa numeric(3,2) not null default 4.50,
  upcoming_units text not null default '',
  saved_at timestamptz not null default now()
);

alter table public.gpa_states enable row level security;

drop policy if exists "own gpa read" on public.gpa_states;
create policy "own gpa read" on public.gpa_states
  for select to authenticated
  using (user_id = (select auth.uid()) and public.is_approved());

drop policy if exists "own gpa insert" on public.gpa_states;
create policy "own gpa insert" on public.gpa_states
  for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_approved());

drop policy if exists "own gpa update" on public.gpa_states;
create policy "own gpa update" on public.gpa_states
  for update to authenticated
  using (user_id = (select auth.uid()) and public.is_approved())
  with check (user_id = (select auth.uid()) and public.is_approved());

drop policy if exists "own gpa delete" on public.gpa_states;
create policy "own gpa delete" on public.gpa_states
  for delete to authenticated
  using (user_id = (select auth.uid()) and public.is_approved());

grant select, insert, update, delete on public.gpa_states to authenticated;

comment on table public.gpa_states is
  'Private GPA calculator state, one row per account. Only the owner can read or write their row.';
