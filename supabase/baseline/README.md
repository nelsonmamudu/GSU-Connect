# Production schema baseline

`production-schema.sql` is a `pg_dump --schema-only` of the production database
(project `wctkyqydjoepgmlhfsiw`), covering `public`, `auth`, `storage`,
`phase1_private` and `supabase_migrations`. It contains no rows, no owners and
no privileges — the file is DDL only.

`production-ledger.csv` is the matching `supabase_migrations.schema_migrations`
content: every version the database has applied, with its name and time.

Both files are written by the manual **DB schema baseline** workflow
(`.github/workflows/db-baseline.yml`), which pushes them to the
`schema-baseline` branch. Re-run it after a structural change and merge the
branch so the pair stays current.

## Why it exists

Before this, the repository could not rebuild production: the migrations under
`supabase/migrations/` start mid-history, and `supabase_migrations` in
production only held a repaired subset of versions. A fresh environment built
from the repo alone was not the schema the app runs on.

## How to use it

To create a new environment that matches production:

1. Create an empty Supabase project.
2. Apply `production-schema.sql` (psql, or the SQL editor).
3. Do **not** replay `supabase/migrations/` on top of it — every version in the
   ledger is already recorded, so `supabase db push` is a no-op.
4. Apply only migrations newer than the newest version in
   `production-ledger.csv`.

The dump is a reference, not a migration: it is never read by the Supabase CLI,
so it cannot be applied by accident with `db push`.
