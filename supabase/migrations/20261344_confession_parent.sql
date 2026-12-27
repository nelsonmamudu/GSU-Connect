-- Chapter 04, rows 93 and 94: quoting and resharing a post.
--
-- A quote is a new confession whose parent_confession_id points at the post it
-- carries. A plain reshare is the same column with an empty body. Self-reference
-- is allowed at the database level on purpose: it is harmless, and refusing it in
-- a check constraint would make the column non-null only for quotes, which is a
-- rule the client can bend without breaking anything.
--
-- RLS: no new policies. A quote is a confession and is governed by the
-- confessions policies that already exist: the author reads it, the audience
-- rules decide who else may. The parent is *not* copied into the new row, so a
-- parent the reader cannot see cannot be leaked through the child — the client
-- joins the parent and the parent's own row policy applies, which means a post
-- removed after being quoted stops rendering rather than staying visible as a
-- frozen copy.
alter table public.confessions
  add column if not exists parent_confession_id uuid
    references public.confessions(id) on delete set null;

create index if not exists confessions_parent_idx
  on public.confessions (parent_confession_id)
  where parent_confession_id is not null;
