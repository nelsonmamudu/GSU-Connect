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

**Applied 2026-11-23.** Staging now exists (`rdtlgmxlvhpxfhnadfoq`, built in
Phase 1), so previews get their own project instead of borrowing production's.

| row | key | value | target |
| --- | --- | --- | --- |
| `vZ0vFPE5O8fK1Cl3` | `VITE_SUPABASE_URL` | production project (**unchanged value**) | `production` |
| `hOQa63AR5t79qDBy` | `VITE_SUPABASE_ANON_KEY` | production anon JWT (**unchanged value**) | `production` |
| `GOnixrkPK0q17hAi` | `VITE_SUPABASE_URL` | `https://rdtlgmxlvhpxfhnadfoq.supabase.co` | `preview`, `development` |
| `iF0e80QEoQIq7f2N` | `VITE_SUPABASE_ANON_KEY` | staging anon JWT | `preview`, `development` |

`update_env_var` cannot hold different values per target, which is why this is two
new rows rather than an edit. Order matters: Vercel rejects a new row whose key
already targets the same environment, so the existing rows had to lose `preview`
and `development` **first**, then the staging rows were created. Removing a target
from a row keeps its value — both production values were read back afterwards and
are unchanged.

Only the public anon JWT is copied to the preview scope. **No staging service-role
or secret key is in Vercel under any name**, and the connector's `create_secrets`
was not used.

The ordering rule that made this safe still holds: the secret variables
(`B2_WRITE_*`, `GSU_SUPABASE_SECRET_KEY`, `CRON_SECRET`, and the rest) must be off
`preview` **before** a preview can reach staging, so a preview of an unmerged
branch never carries a credential that can write to live storage or bypass RLS.

**Not done — needs the dashboard.** The secret variables listed in Part 1 are
still attached to `preview` + `development` where they were; narrowing them was
outside the two variables this round changed. Until that is done, a preview build
can still read those credentials even though it now points at staging.

### Confirmed by the preview build's environment, and worse than Part 1 said

`dpl_HBaCVdHy3UB7UxPKAEUaFyCFHMQ8` (preview, commit `5940d4d`) reports the
variables that were actually present in its runtime. This is measured from a
preview deployment, not inferred from the dashboard:

- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` resolved to the **staging**
  values — the split worked, and the build succeeded against them.
- The Supabase integration's `contentHint: integration-store-secret` variables
  **are** on preview: `SUPABASE_SECRET_KEY`, `SUPABASE_JWT_SECRET`,
  `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
  `POSTGRES_PASSWORD`, `POSTGRES_URL`, `POSTGRES_HOST`, `POSTGRES_USER`,
  `POSTGRES_PRISMA_URL`, plus `NEXT_PUBLIC_SUPABASE_*`.
- `SUPABASE_SECRET_KEY` and `SUPABASE_JWT_SECRET` **do not appear in
  `list_env_vars` at all.** They are injected by the integration and are invisible
  to the variable API — so Part 1's list, built from `list_env_vars`, was
  incomplete by construction. Removing them means removing the integration, not
  editing rows.
- `GSU_SUPABASE_SECRET_KEY`, `B2_WRITE_*`, `CRON_SECRET` and the other hand-made
  secrets were **not** present on this preview, so those were already off
  `preview` — Part 1's advice on them appears to have been carried out.

Net: a preview of an unmerged branch can read a credential that bypasses RLS on
the **production** database, and a JWT signing secret. That is the highest-value
remaining item, and it is not fixable from the variable API.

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
