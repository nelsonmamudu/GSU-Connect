# Phase 1 baseline: production schema export

This directory is a read-only snapshot of the **structure** of the production
database, taken before the Supabase connection moves to staging. It exists so
that Phase 1 can be compared against what production actually runs, rather than
against what the repository migrations describe.

Project: `wctkyqydjoepgmlhfsiw` (GSU Connect, eu-west-1, PostgreSQL 17.11).

## What is here

| File | Contents |
| --- | --- |
| `01_extensions.sql` | Installed extensions and schema placement |
| `02_storage_buckets.sql` | The five storage buckets and their settings |
| `03_tables.sql` | All 27 `public` tables and all 21 `phase1_private` tables, column by column |
| `04_constraints.sql` | Primary keys, foreign keys, unique and check constraints |
| `05_indexes.sql` | Every index in `public` and `phase1_private` |
| `06_policies.sql` | All 110 `public` row level security policies |
| `07_functions_public.sql` | All 123 `public` functions, verbatim |
| `07_functions_private.sql` | All 52 `phase1_private` functions, verbatim |
| `08_triggers.sql` | All 33 row triggers |
| `09_views.sql` | The three views |
| `10_grants.sql` | Table and function privileges for `anon`, `authenticated` and `service_role` |
| `11_realtime.sql` | Realtime publication membership |
| `12_storage_policies.sql` | The 23 `storage.objects` policies |
| `13_scheduled_jobs.sql` | The single `pg_cron` job |
| `14_migrations.sql` | The 37 migration ledger rows |
| `NOT-EXPORTED.md` | What is missing and why |

## Counts, to check against a rebuild

| Object | public | phase1_private |
| --- | --- | --- |
| Tables | 27 | 21 |
| Columns | 243 | 99 |
| Constraints | 85 | 55 |
| Indexes | 59 | 37 |
| Policies | 110 | 0 (3 tables have RLS on with no policies) |
| Functions | 123 | 52 |
| Triggers | 37 rows, 33 distinct | 2 |
| Views | 3 | 0 |

Plus 5 storage buckets, 23 storage policies, 7 extensions, 12 realtime tables,
1 cron job and 37 ledger rows.

## One thing the export establishes

`workspace_gate`, the RESTRICTIVE `is_approved()` policy, exists on 11 of 27
tables. The rest carry the approval check inside individual policy expressions,
or are owner-scoped before approval. So no table is readable by an unapproved
account today, but 16 tables have no RESTRICTIVE backstop, which is exactly what
the repository's unapplied `20261211_workspace_gate_coverage.sql` adds. This is
defence in depth, not an open door. Details in `06_policies.sql` and
`NOT-EXPORTED.md`.

## Order of application, if this is ever replayed

`01` extensions, `02` buckets, `03` tables, `04` constraints, `05` indexes and
sequences, `06` policies, then `07_functions_private.sql` **before**
`07_functions_public.sql` (the public wrappers reference it), then `08`
triggers, `09` views, `10` grants, `11` realtime, `12` storage policies, `13`
cron job.

Two ordering constraints inside that: `phase1_private.staff(p profiles)` takes a
`public.profiles` row as its argument, so `public.profiles` must exist first; and
the trigger functions in `07_functions_public.sql` must exist before `08`.


Every statement below was a read of the system catalogs
(`pg_proc`, `pg_class`, `pg_attribute`, `pg_constraint`, `pg_index`,
`pg_policies`, `pg_trigger`, `pg_extension`, `pg_sequences`,
`pg_publication_tables`, `information_schema`). Three statements read a table
rather than a catalog, and none of them is user data:

- `storage.buckets` gives bucket names, public flags, size limits and MIME
  allowlists. This is bucket configuration, not files.
- `supabase_migrations.schema_migrations` gives migration version numbers and
  names.
- `pg_publication_tables` is itself a view over the catalog.

No `select` was ever run against a `public` or `phase1_private` table with row
data, including `profiles`, `messages`, `confessions`, `account_recovery`,
`public_lookups` and `password_reset_rate_limits`. No `storage.objects` row was
read. No email address, phone number, matric number, staff id, message body,
confession or id card path appears anywhere in this directory. The only literal
values that do appear are defaults, check-constraint literals, and the identifiers
that make up the schema itself.

The export was taken with `SELECT` only. Nothing was created, altered or dropped
in production.
