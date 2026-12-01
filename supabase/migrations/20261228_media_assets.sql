-- Media metadata: the key, the dimensions, the bytes and the blur placeholder
-- for every image uploaded through the app.
--
-- Rows are written by the uploader right after the bytes land in B2, and read by
-- the app to reserve an image's box before it arrives (no layout shift) and to
-- choose the 400px thumbnail instead of the 1080px original on a phone.
--
-- The object key is the primary key: it already carries the bucket and the
-- owner's id, and it is what a public media URL turns into.

create table if not exists public.media_assets (
  key text primary key,
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  bucket text not null,
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  bytes integer not null default 0 check (bytes >= 0),
  blur text,
  thumb_key text,
  created_at timestamptz not null default now()
);

create index if not exists media_assets_owner_idx on public.media_assets (owner, created_at desc);

alter table public.media_assets enable row level security;

-- Signed-in readers need the metadata of anything they can already see: it holds
-- no private information, only how big a photo is and where its thumbnail lives.
drop policy if exists media_assets_read on public.media_assets;
create policy media_assets_read
  on public.media_assets
  for select
  to authenticated
  using (true);

-- Only the owner may record an object, and the key must sit in their own folder,
-- which is the same rule the presign route enforces.
drop policy if exists media_assets_insert_own on public.media_assets;
create policy media_assets_insert_own
  on public.media_assets
  for insert
  to authenticated
  with check (owner = auth.uid() and key like '%/' || auth.uid()::text || '/%');

-- No update or delete policy on purpose: a row follows its object, and objects
-- are deleted with the account. Removing a photo leaves an unreferenced row,
-- which costs a few hundred bytes and cannot be used to make anything visible.

grant select, insert on public.media_assets to authenticated;
revoke all on public.media_assets from anon;
