-- Chapter 04, row 88: the coloured big-type text post.
--
-- p.88 draws two looks that the feed cannot produce today. One is a voice note
-- (that rides on 20261345's `confession_media`, kind 'audio', with its
-- duration and transcript already there). The other is a post whose body IS the
-- artwork: a full-bleed colour card with the words set in large bold type, no
-- photo box, no plain text run. The design's own reason is in its purpose line —
-- "Posts made in Create show their own look" — so the look has to be a property
-- of the post, chosen when it was written, not something the reader's device
-- decides.
--
-- Which rules out the obvious shortcuts:
--
--   the reader's accent (`gsu_accent`, src/lib/displayPrefs.ts) — that is an
--   accessibility preference, and a post painted in the viewer's accent would
--   change colour between two students looking at the same screen;
--
--   `media_type` — the column means "what kind of file `media_url` points at"
--   ('image', 'pdf'), and a text card has no file. Reusing it would make every
--   `media_type === 'image'` test in the read path a liar;
--
--   `confession_media` — a text card carries no attachment, and 20261345's rows
--   are files. Storing a colour as a fake media row would put a lie in the
--   gallery read that row 86's strip depends on.
--
-- So: one nullable column on the post, checked against the set the composer can
-- offer, defaulting to NULL. NULL is the ordinary card, which is what every row
-- written so far is, so this migration changes nothing about how the existing
-- feed looks — a post only becomes a colour card when a writer asks for it.
--
-- The six names are the app's existing accent vocabulary (src/lib/displayPrefs
-- .ts: green, blue, violet, rose, orange) plus amber, which the gold notice ring
-- already uses, and 'ink' for the dark card the design does not draw but the
-- composer's palette needs to round out. Gradient endpoints live in the
-- component, not here: a colour value in the database is a token a designer can
-- retune without a migration.
--
-- RLS: none. No new policies, grants or functions — the column is readable
-- wherever the post is readable and it is written only at insert by the author,
-- so 20261343's author-update policy and its owner-column guard are untouched.
-- The mock double refuses an author PATCH that tries to change it, because the
-- composer sets the look before the post exists and nothing in the app offers a
-- way to restyle a post afterwards; if that becomes a feature it needs its own
-- rule, not a silent widening of the guard.
alter table public.confessions
  add column if not exists text_style text
    check (text_style in ('violet', 'rose', 'amber', 'green', 'blue', 'ink'));

comment on column public.confessions.text_style is
  'A post whose body is drawn as a large-type colour card: the card name, or NULL for the ordinary card. Set by the composer at insert and never mutated; gradients live in the component.';
