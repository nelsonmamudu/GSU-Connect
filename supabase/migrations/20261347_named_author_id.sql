-- Chapter 04, row 83: the one identity a post is allowed to carry to a reader.
--
-- p.83's card promises "She won't be able to message you or see your posts." The
-- second half of that sentence needs the feed to know WHO wrote a post, and the
-- app has never shipped it: PUBLIC_CONFESSION_COLUMNS leaves `author_id` out on
-- purpose — "anonymous whispers must never ship their author key" — so every
-- named post on screen is a name with no account behind it. Row 78's Mute works
-- around this by keying on the printed name and department (lib/postMute), which
-- is a device preference, not a block: it cannot stop a message, and it cannot be
-- shown as a list of people in Settings. So Block cannot be built on the read
-- path as it stands, and this migration is the smallest thing that lets it be.
--
-- ONE generated column, computed by the row itself:
--
--   named_author_id = the author's key, when and only when post_as = 'named'.
--
-- Generated rather than a plain column, because the rule has to hold for every
-- row including ones written before this file runs, and because a client must not
-- be able to put somebody's key on a whisper. `add column ... generated always as
-- (...) stored` rewrites the table and backfills it, so an existing named post
-- carries its author the moment this applies and an existing whisper never does.
--
-- Why keying on post_as is the right cut, read off the live project on
-- 2026-12-27 rather than assumed:
--
--   confessions_post_as_valid          CHECK (post_as IN ('anonymous','named'))
--   confessions_anonymous_has_no_name  CHECK (post_as <> 'anonymous' OR author_name IS NULL)
--   confessions_author_department_named_only CHECK (post_as = 'named' OR author_department IS NULL)
--   confessions_author_id_fkey         FOREIGN KEY (author_id) REFERENCES profiles(id) ON DELETE SET NULL
--
--   post_as is NOT NULL, default 'anonymous'; author_id is nullable, default auth.uid().
--   Of the two rows the live table holds, one is anonymous and STILL has an
--   author_id: the column is filled at insert for every post and the anonymity is
--   a property of what is *shown*. That row is the whole reason this column is
--   derived instead of a rename: shipping `author_id` would unmask it.
--
--   post_as = 'named' is exactly the condition the table already enforces for the
--   author's NAME, so this adds no new rule — it makes the account key obey the
--   rule the name already obeys.
--
-- What it costs: a named post's author key is now readable by anyone who can read
-- the post. That is the design's own position — a post published as named is
-- published with the person's identity attached (p.96 opens their profile) — and
-- the key is not a secret in the way a whisper's is. Nothing here lets a client
-- write anything, and the column cannot be updated (Postgres rejects a write to a
-- generated column), so 20261343's owner-guard needs no change and this file adds
-- no policy, no grant and no function.
--
-- Blocking itself is not stored here. It is `profiles.blocked_users`, the uuid[]
-- column the app already writes (services/supabaseService.ts toggleBlockUser) and
-- that 20261118_prelaunch_hardening's messaging gate already reads in both
-- directions, so blocking the author of a post from the feed and blocking them
-- from their profile are the same fact in the same place. 20261342 proposes moving
-- that list into its own table; it is unapplied and unread by any code, and until
-- it is adopted the array stays the store — see the row note in the comparison.
alter table public.confessions
  add column if not exists named_author_id uuid generated always as (
    case when post_as = 'named'::text then author_id else null end
  ) stored;

comment on column public.confessions.named_author_id is
  'The author''s account key, or NULL when the post was published anonymously. Derived from post_as so a whisper cannot expose its author; readable wherever the post is readable. Blocking reads this and writes profiles.blocked_users.';
