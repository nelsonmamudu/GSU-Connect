-- Ephemeral, approved-member-only presence for the Focus room. Expiry bounds
-- stale sessions when a browser closes before it can remove its own row.
create table if not exists public.focus_presence (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  course_code text,
  expires_at timestamptz not null,
  constraint focus_presence_course_length check (course_code is null or length(course_code) <= 20)
);

alter table public.focus_presence enable row level security;

create policy "approved members read live focus presence"
  on public.focus_presence for select to authenticated
  using (user_id = auth.uid() or (public.is_approved() and expires_at > now()));

create policy "members publish own live focus presence"
  on public.focus_presence for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.is_approved()
    and expires_at > now()
    and expires_at <= now() + interval '2 minutes'
  );

create policy "members refresh own live focus presence"
  on public.focus_presence for update to authenticated
  using (user_id = auth.uid() and public.is_approved())
  with check (
    user_id = auth.uid()
    and public.is_approved()
    and expires_at > now()
    and expires_at <= now() + interval '2 minutes'
  );

create policy "members clear own focus presence"
  on public.focus_presence for delete to authenticated
  using (user_id = auth.uid());

grant select, insert, update, delete on public.focus_presence to authenticated;
revoke all on public.focus_presence from anon;

create index if not exists focus_presence_expires_at_idx
  on public.focus_presence (expires_at);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'focus_presence'
  ) then
    alter publication supabase_realtime add table public.focus_presence;
  end if;
end $$;
