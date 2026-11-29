# Supabase-related environment variables — keys and targets only

Inventory read from Vercel project `prj_jrFxznDNrfOGnJQpg8GeQGut60gT`
(`gsu-connect`, team `team_PXlJHqga5eo8U50bJW7UrMjG`) on 2026-11-23.
**No secret values appear in this file** — names and targets only.

`list_env_vars` returns this project's list truncated mid-payload, so the
inventory is assembled from `list_env_vars` plus per-variable `get_env_var` reads
for the rows that matter. Treat the table as the set that was verified, not as
proof that no other row exists.

## The variables

Rows are listed once per key; a key with two rows has two different targets.

| # | key | target(s) | reads |
| --- | --- | --- | --- |
| 1 | `VITE_SUPABASE_URL` | `production` (prod project) / `preview`,`development` (staging project) | `src/lib/supabase.ts`, `api/media/presign.js:109` |
| 2 | `VITE_SUPABASE_ANON_KEY` | `production` / `preview`,`development` (staging) | `src/lib/supabase.ts`, `api/media/presign.js:109` |
| 3 | `VITE_MEDIA_BASE_URL` | `production`, `preview`, `development` | client media URLs |
| 4 | `MEDIA_PUBLIC_BASE_URL` | `production`, `preview`, `development` | media base |
| 5 | `VITE_TURNSTILE_SITE_KEY` | `production`, `preview` | public site key, not a secret |
| 6 | `SUPABASE_PUBLISHABLE_KEY` | `production`, `preview`, `development` | **nothing reads it** |
| 7 | `POSTGRES_DATABASE` | `production`, `preview`, `development` | **nothing reads it** |
| 8 | `POSTGRES_URL_NON_POOLING` | `production`, `preview`, `development` | **nothing reads it** |
| 9 | `GSU_SUPABASE_SECRET_KEY` | `production` | `api/proof-cleanup.js:81`, `scripts/provision-qa-review.mjs:78` |
| 10 | `CRON_SECRET` | `production` | cron route auth |
| 11 | `API_KEY` | `production`, `preview`, `development` | **nothing reads it** |
| 12 | `B2_ENDPOINT`, `B2_REGION`, `B2_BUCKET_NAME`, `B2_PUBLIC_BASE_URL` | `production` | media storage |
| 13 | `B2_KEY_ID`, `B2_APPLICATION_KEY`, `B2_WRITE_ACCESS_KEY_ID`, `B2_WRITE_SECRET_ACCESS_KEY` | `production` | media signing (secrets) |

## The question asked

Which of `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_JWT_SECRET`,
`API_KEY`, `POSTGRES_*` does the code actually read?

| name | read by this codebase? | detail |
| --- | --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | **no longer, as of 2026-11-23** | `api/proof-cleanup.js` used to read it as a fallback when `GSU_SUPABASE_SECRET_KEY` was unset. That fallback is gone: the route now reads `GSU_SUPABASE_SECRET_KEY` by name and nothing else. Remaining textual hits are `scripts/proof-cleanup-e2e.mjs:18` (local test script, not shipped) and three edge functions (`password-reset`, `recovery-email`, `staff-email`) where Supabase injects it into its own runtime. |
| `SUPABASE_SECRET_KEY` | **no** | Zero hits. The three textual matches are the substring inside `GSU_SUPABASE_SECRET_KEY`, which is a different name. |
| `SUPABASE_JWT_SECRET` | **no** | Zero hits anywhere. |
| `API_KEY` | **no** | Zero hits as a whole variable name. The near-miss is `BREVO_API_KEY`, which nothing in `src/`, `api/` or `scripts/` reads either. |
| `POSTGRES_*` | **no** | Zero hits in `src/`, `api/`, `scripts/`, `supabase/`. The only matches are inside the git-ignored `dist/` build output. |

So: of the five, **none is read by the Vercel code any more.** The one that was —
`SUPABASE_SERVICE_ROLE_KEY`, as a fallback — was removed on 2026-11-23, which is
what makes disconnecting the Supabase integration safe for
`/api/proof-cleanup`.

That was a deliberate removal, not an observation. While the fallback existed,
deleting the integration would have made the route fall through to a variable the
integration was no longer supplying — failing closed, but for a confusing reason,
and any *other* environment that still had the integration's key would have kept
working by accident. Now a missing `GSU_SUPABASE_SECRET_KEY` is unambiguously a
configuration error, reported as `Server not configured`.

Regression guard: `tests/deployment-guard.test.ts` asserts that
`process.env.SUPABASE_SERVICE_ROLE_KEY` does not appear in `api/proof-cleanup.js`
at all.

`SUPABASE_PUBLISHABLE_KEY` deserves a separate mention: the Vercel/Supabase
integration created it with the `integration-store-secret` hint, and **nothing in
the repository reads it**. The client uses `VITE_SUPABASE_ANON_KEY`.

## What that means for the Supabase integration

The integration's contribution to this project's environment is
`SUPABASE_PUBLISHABLE_KEY`, `POSTGRES_DATABASE` and `POSTGRES_URL_NON_POOLING` —
all three unread, and all three currently scoped to `preview` and `development`
as well as `production`. Disconnecting it would not break a code path in this
repository as it stands.

The one thing to keep in mind before disconnecting: `POSTGRES_URL_NON_POOLING` is
the pooled-off connection string, which is the kind of value a future CLI or
migration run would want. Nothing uses it today, but removing the integration
removes the only place it exists.

`GSU_SUPABASE_SECRET_KEY` is a **hand-made** variable, not one the integration
creates, so it is unaffected either way.
## Secret-type variables, by name and target only

"No values", as asked. Types are Vercel's own: `sensitive` (write-only, never
readable back) and `encrypted` (readable, used for config that happens to be
secret-shaped).

### Hand-made, visible to `list_env_vars`

| # | key | type | targets |
| --- | --- | --- | --- |
| 1 | `GSU_SUPABASE_SECRET_KEY` | sensitive | `production` |
| 2 | `CRON_SECRET` | sensitive | `production` |
| 3 | `B2_WRITE_ACCESS_KEY_ID` | sensitive | `production` |
| 4 | `B2_WRITE_SECRET_ACCESS_KEY` | sensitive | `production` |
| 5 | `B2_KEY_ID` | sensitive | `production` |
| 6 | `B2_APPLICATION_KEY` | sensitive | `production` |
| 7 | `B2_ENDPOINT` | encrypted | `production` |
| 8 | `B2_REGION` | encrypted | `production` |
| 9 | `B2_BUCKET_NAME` | encrypted | `production` |
| 10 | `B2_PUBLIC_BASE_URL` | encrypted | `production` |
| 11 | `MEDIA_PUBLIC_BASE_URL` | encrypted | `production`, `preview`, `development` |
| 12 | `VITE_MEDIA_BASE_URL` | encrypted | `production`, `preview`, `development` |
| 13 | `API_KEY` | encrypted | `production`, `preview`, `development` |

### Injected by the Supabase integration — NOT in `list_env_vars`

These are the important ones. They do not appear in the variable API at all, so
they cannot be re-targeted or deleted as rows. On the deployed preview
`dpl_HBaCVdHy3UB7UxPKAEUaFyCFHMQ8` these were all present in the runtime:

| # | key | injected by | reached preview? |
| --- | --- | --- | --- |
| 14 | `SUPABASE_SECRET_KEY` | integration `icfg_khkxuUyOuV8Xy5xcmLIYUThy` | **yes** |
| 15 | `SUPABASE_JWT_SECRET` | same | **yes** |
| 16 | `SUPABASE_SERVICE_ROLE_KEY` | same | **yes** |
| 17 | `POSTGRES_PASSWORD` | same | **yes** |
| 18 | `POSTGRES_URL` | same | **yes** |
| 19 | `POSTGRES_URL_NON_POOLING` | same | **yes** |
| 20 | `POSTGRES_PRISMA_URL` | same | **yes** |
| 21 | `POSTGRES_HOST` | same | **yes** |
| 22 | `POSTGRES_USER` | same | **yes** |
| 23 | `SUPABASE_URL` | same | **yes** |
| 24 | `SUPABASE_ANON_KEY` | same | **yes** |
| 25 | `SUPABASE_PUBLISHABLE_KEY` | same | **yes** |
| 26 | `POSTGRES_DATABASE` | same | **yes** |
| 27 | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | same | **yes** |

### What this means for fixing targets in the dashboard

Rows **1–12** are ordinary rows: open each, remove `preview` and `development`,
keep `production`. Row **13** (`API_KEY`) has no reader in the repo — delete it
rather than re-target it.

Rows **14–27** cannot be fixed by editing targets. They come from the integration,
so the only switch is **disconnecting the Supabase integration** from the project.
That is now safe for `/api/proof-cleanup` (see the removal above), and nothing in
the repo reads any of them. Two things to expect when you do it:

- `POSTGRES_URL_NON_POOLING` disappears with it. Nothing reads it today, but it is
  the only copy of the non-pooled connection string in Vercel.
- `SUPABASE_SERVICE_ROLE_KEY` is still used by three Supabase **edge functions**
  (`password-reset`, `recovery-email`, `staff-email`), which run inside Supabase and
  get the key injected there. Disconnecting the Vercel integration does not affect
  them.
