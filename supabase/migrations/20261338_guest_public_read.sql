-- Chapter 01, screen 5: "Just looking around".
--
-- The guest door opens screen 6 (guest-home) with real posts. A guest has no
-- account, so the only thing the app can show is what the database lets an
-- anonymous reader see — and today that is nothing: every confessions row is
-- gated by public.can_read_confession(), which asks public.is_approved(), and
-- anon never is. 20261271 also revoked every confessions privilege from anon.
--
-- This opens one deliberately narrow window, and nothing else:
--   * approved posts only,
--   * authored as a named student (post_as = 'named') — a whisper is never
--     visible to a guest,
--   * audience = 'everyone' — department- and class-scoped posts stay inside,
--   * still in the feed (expires_at null or future),
--   * nine columns. author_id is not one of them, so a guest cannot learn who
--     wrote anything, and cannot read reactions, polls, replies or comments
--     through this grant.
--
-- Guests stay read-only: no insert, update or delete grant is added, and the
-- guard_confession_update trigger from 20261271 still refuses anonymous writes.
--
-- Applied by Buffy. Nothing in this repository applies it.
-- Rollback: supabase/rollbacks/20261338_guest_public_read_down.sql

begin;

grant select (
  id, content, status, post_as, author_name, author_department,
  created_at, media_url, media_type
) on public.confessions to anon;

drop policy if exists "confessions guest read" on public.confessions;
create policy "confessions guest read" on public.confessions
  for select
  to anon
  using (
    status = 'approved'
    and post_as = 'named'
    and audience = 'everyone'
    and (expires_at is null or expires_at > now())
    and coalesce(btrim(content), '') <> ''
  );

comment on policy "confessions guest read" on public.confessions is
  'Signed-out guests see approved, everyone-audience posts written with a name. Anonymous posts, scoped posts and expired posts never reach a guest, and no author_id is granted to anon.';

commit;
