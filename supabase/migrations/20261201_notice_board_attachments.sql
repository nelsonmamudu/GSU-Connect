-- ---------------------------------------------------------------
-- Notice board: one optional attachment per notice.
--   media_url points at a public chat-media object; media_type says
--   how to render it. A row can carry a file or no file, never half.
-- ---------------------------------------------------------------
alter table public.announcements
  add column if not exists media_url text,
  add column if not exists media_type text;

alter table public.announcements
  drop constraint if exists announcements_media_type_check;
alter table public.announcements
  add constraint announcements_media_type_check
  check (media_type is null or media_type in ('image', 'pdf'));

alter table public.announcements
  drop constraint if exists announcements_media_pair_check;
alter table public.announcements
  add constraint announcements_media_pair_check
  check ((media_url is null) = (media_type is null));
