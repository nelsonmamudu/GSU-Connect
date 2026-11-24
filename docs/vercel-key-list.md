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
| `SUPABASE_SERVICE_ROLE_KEY` | **only as a fallback, and only in places Vercel does not run** | `api/proof-cleanup.js:81` reads it **if** `GSU_SUPABASE_SECRET_KEY` is unset — so it is a live fallback for a Vercel function. Elsewhere it appears in `scripts/proof-cleanup-e2e.mjs:18` (local test) and in three edge functions (`password-reset`, `recovery-email`, `staff-email`) where Supabase injects it itself. |
| `SUPABASE_SECRET_KEY` | **no** | Zero hits. The three textual matches are the substring inside `GSU_SUPABASE_SECRET_KEY`, which is a different name. |
| `SUPABASE_JWT_SECRET` | **no** | Zero hits anywhere. |
| `API_KEY` | **no** | Zero hits as a whole variable name. The near-miss is `BREVO_API_KEY`, which nothing in `src/`, `api/` or `scripts/` reads either. |
| `POSTGRES_*` | **no** | Zero hits in `src/`, `api/`, `scripts/`, `supabase/`. The only matches are inside the git-ignored `dist/` build output. |

So: of the five, the code reads **one** — `SUPABASE_SERVICE_ROLE_KEY` — and even
that is a second-choice branch for a Vercel function that prefers
`GSU_SUPABASE_SECRET_KEY`.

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
