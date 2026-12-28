-- Chapter 04, rows 86, 87 and 88: several media per post — photos in a carousel,
-- a video, and a voice note with its transcript.
--
-- One row per attachment, ordered by position, rather than a jsonb array: each
-- item needs its own storage object, kind, duration and alt text, and an array
-- would make deleting one photo a read-modify-write on the post.
--
-- RLS: enabled. Three policies:
--   read    — anyone who may read the parent post may read its media. The
--             policy defers to confessions rather than restating the audience
--             rule, so a post later made private takes its media with it.
--   insert  — the author of the parent post, and only while that post is not
--             deleted; position is the author's to set.
--   delete  — the author of the parent post, and moderators through their
--             existing confessions rights (they delete the post, cascade does
--             the rest).
-- No update policy: reordering is a delete and re-insert, which is one round
-- trip and cannot leave two items claiming position 0.
create table if not exists public.confession_media (
  id uuid primary key default gen_random_uuid(),
  confession_id uuid not null references public.confessions(id) on delete cascade,
  url text not null,
  -- A still for a video, stored alongside it. Without one the card cannot promise the poster
  -- costs less than the clip: measured on row 087's fixture, `preload="metadata"` fetched all
  -- 58,768 bytes of the file before anything was tapped, because a browser that has the header
  -- of a WebM has every reason to keep reading. A jpg is 22,604 bytes and the clip costs none
  -- until the student asks.
  poster_url text,
  kind text not null check (kind in ('image', 'video', 'audio')),
  position smallint not null default 0,
  duration_seconds smallint,
  transcript text,
  alt_text text,
  created_at timestamptz not null default now(),
  unique (confession_id, position)
);

alter table public.confession_media enable row level security;

create policy "confession_media read with parent"
  on public.confession_media for select
  to authenticated
  using (
    exists (
      select 1 from public.confessions c
      where c.id = confession_id
    )
  );

create policy "confession_media insert own"
  on public.confession_media for insert
  to authenticated
  with check (
    exists (
      select 1 from public.confessions c
      where c.id = confession_id
        and c.author_id = auth.uid()
        and c.status <> 'deleted'
    )
  );

create policy "confession_media delete own"
  on public.confession_media for delete
  to authenticated
  using (
    exists (
      select 1 from public.confessions c
      where c.id = confession_id
        and c.author_id = auth.uid()
    )
  );

create index if not exists confession_media_parent_idx
  on public.confession_media (confession_id, position);
