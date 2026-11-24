# Vercel environment hygiene

Phase 0, step 9. Two parts: what the dashboard must change (operator), and the
guard in code that holds even if it does not.

## The problem

The project's environment variables are attached to **production, preview and
development** indiscriminately. A preview deployment is a build of whatever
branch someone pushes, served on a public URL. Where that build holds a
long-lived credential, so does anyone who can reach it.

Two variables make this concrete:

| variable | sensitivity | why it matters on a preview |
| --- | --- | --- |
| `B2_WRITE_ACCESS_KEY_ID`, `B2_WRITE_SECRET_ACCESS_KEY` | B2 application key | signs uploads into the live `gsu-connect-media` bucket — a preview could write into production storage |
| `GSU_SUPABASE_SECRET_KEY` | Supabase secret / service-role | bypasses RLS on the live database — the highest-value credential in the project |

Neither should be readable by a build of an unmerged branch.

## Part 1 — the dashboard changes (operator)

For every variable below, **remove the `preview` and `development` targets** and
leave `production` only. Removing a target is not deleting the variable.

Remove `preview` + `development` from:

- `B2_WRITE_ACCESS_KEY_ID`
- `B2_WRITE_SECRET_ACCESS_KEY`
- `B2_KEY_ID`
- `B2_APPLICATION_KEY`
- `B2_ENDPOINT`
- `B2_REGION`
- `B2_BUCKET_NAME`
- `B2_PUBLIC_BASE_URL`
- `MEDIA_PUBLIC_BASE_URL`
- `API_KEY`  ← check what reads this first; nothing in the repo does, so it is
  probably a leftover. If so, delete it.
- `GSU_SUPABASE_SECRET_KEY`
- `CRON_SECRET`

Then review, but they are not in the same class:

- `VITE_MEDIA_BASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` — public
  by design (shipped in the client bundle), but they point previews at the
  **production** Supabase project. Keeping them makes previews usable; dropping
  them makes a preview fail at sign-in. Decision required, see below.
- `VITE_TURNSTILE_SITE_KEY` — public site key; already production+preview only.

> **Do not change this from the agent side.** Deletion is irreversible from the
> API, and the inventory came back truncated: the middle of the list was not
> returned, so the set above cannot be guaranteed complete. Change targets in the
> dashboard, where the full list is visible.

### The decision this step needs

Stripping the Supabase/bucket variables from `preview` means **a preview
deployment will not work at all** — `src/lib/supabase.ts` throws at startup when
`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are missing. The approved plan
also asks for a preview build to keep working afterwards.

**Resolved 2026-11-23.** Staging now exists (`rdtlgmxlvhpxfhnadfoq`, built in
Phase 1), so previews can get their own project instead of borrowing production's.
The change is two **new** environment variables scoped to `preview` and
`development` only — `VITE_SUPABASE_URL` pointing at the staging project and
`VITE_SUPABASE_ANON_KEY` holding its publishable key. The production rows are not
touched, and no service-role or secret key is added for staging anywhere.

`update_env_var` cannot hold different values per target, which is why these are
new rows rather than edits to the existing production ones. Vercel resolves the
target-scoped row for a preview build and the production row for a production
build.

The ordering rule that made this safe still holds: the secret variables
(`B2_WRITE_*`, `GSU_SUPABASE_SECRET_KEY`, `CRON_SECRET`, and the rest) must be off
`preview` **before** a preview can reach staging, so a preview of an unmerged
branch never carries a credential that can write to live storage or bypass RLS.

## Part 2 — the guard in code (done here)

`api/_lib/deploymentGuard.js`, used by both routes:

- `api/media/presign.js` refuses with `503 non_production_deployment` **before**
  it reads either B2 write credential. A preview can no longer mint an upload URL
  even if the keys are still attached to it.
- `api/proof-cleanup.js` refuses the same way **before** it selects the
  service-role key and before anything is deleted.

`VERCEL_ENV` decides: `production` (case-insensitive, trimmed) is allowed;
`preview`, `development` and any other value are refused. An **absent**
`VERCEL_ENV` is treated as production, because that is local `vercel dev` and the
test suite — and locally the credentials are usually absent anyway, so the route
still refuses later on its own configuration check.

Refusals log `{stage, reason, env}` only — no bucket names, key ids, project refs
or request data. The response body carries a fixed message and reason code.

## Verification

`npm run test:deploy-guard` — 7/7:

- only `production` (and off-platform) may run; `preview`, `development`,
  `staging`, `qa` are refused
- the refusal body leaks no bucket/key/project identifiers
- **source order**: in `presign.js` the guard precedes the `B2_WRITE_*` read; in
  `proof-cleanup.js` it precedes both the delete call and the service-role lookup
- end-to-end through the real handler: a signed-in request on `VERCEL_ENV=preview`
  returns 503 with no `uploadUrl`; the same request on `production` is not refused
  by the guard

## Obligations

1. Make the target changes in the dashboard (Part 1).
2. **Confirm a preview build still works** after the change — a preview should
   load, sign in, and show the app; uploads will report "not configured", which is
   the intended outcome until staging exists.
3. Re-run `npm run test:all`.
