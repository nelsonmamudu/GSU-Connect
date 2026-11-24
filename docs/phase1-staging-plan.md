# Phase 1 — staging build plan

Status: **built.** Staging is up and matches the exported baseline, with all
thirteen `2026120x` migrations applied. Production remains read-only.

Phase 0's nine steps are merged to `main`, but steps 3–6 are **not applied to
production** (verified: the migration ledger's newest entry predates them, and the
objects they create are absent). Phase 1 exists to test them against a real
database before they touch production.

### Build log — 2026-11-23

Project `rdtlgmxlvhpxfhnadfoq` (`supabase-fuchsia-dog`, us-east-1, PG 17.12.0).

**Baseline replay.** `01` through `14` applied in order, each verified by count:

| check | expected | staging |
| --- | --- | --- |
| public / `phase1_private` tables | 27 / 21 | 27 / 21 |
| public table columns | 243 | 243 |
| constraints (public / private) | 85 / 55 | 85 / 55 |
| indexes (public / private) | 59 / 37 | 59 / 37 |
| policies | 110 | 110 |
| functions (public / private) | 123 / 52 | 123 / 52 |
| views | 3 | 3 |
| storage buckets / policies | 5 / 23 | 5 / 23 |
| realtime publication members | 12 | 12 |
| cron jobs | 1 | 1 |
| grants: anon / authenticated execute | 32 / 92 | 32 / 92 |

The RLS enable on all 27 public tables is present. `10_grants.sql` could not be
replayed as text — its function-grant sections are bare name lists, not
statements — so the grants were rebuilt from the file's parsed lists. Those lists
give **92 authenticated / 32 anon**, while the file's prose says 93/29; the lists
are what was applied.

**Migration ledger.** Seeded with production's 37 rows through
`20261121214301`, then extended as each `2026120x` file was applied. Now 50 rows,
newest `20261213`.

**What was actually unapplied.** The ledger's absence of `2026120x` rows does not
mean those objects are missing: the baseline export already contains the objects
from `20261201`–`20261211`. Checked object by object against the live database
before applying anything.

- `20261201`–`20261209`, `20261211`: objects already present. Ledger rows added;
  `20261211`'s twelfth gate policy (`chat_invites`) was missing and was applied.
- `20261210`: publication membership was exported but **`replica identity full`
  was not** — both tables came up `relreplident = 'd'`. Applied the two `alter
  table ... replica identity full` statements and the two table comments.
- `20261212`, `20261213`: genuinely absent. Applied in full.

### Step 5 verdict — the `security_invoker` problem is real

Tested on staging with five synthetic accounts and a pending applicant whose
proof object exists in `id-cards`. Baseline (`security_invoker` off):
`public_profiles` returns **4 rows** to an approved student.

With `security_invoker = true` on `public_profiles`: **4 → 1**. The caller's RLS on
`public.profiles` (`id = auth.uid()` plus the admin clause) now applies, so the
member directory collapses to the caller's own row. Confirmed by measurement, not
by reading the policy.

With `security_invoker = true` on `entry_review_queue`: **`42501: permission denied
for table entry_referrals`**. `authenticated` holds no privilege on
`phase1_private.entry_referrals` (`relacl = {postgres=arwdDxtm/postgres}`), and
invoker rights check the caller against every table the view names. Isolated by
turning invoker on for that view alone with `public_profiles` left owner-rights:
the queue then returned its row normally, which confirms the permission check is
the blocker and not the data.

Both views were reverted to `security_invoker = false` (production's behaviour)
and the 4-row directory was re-confirmed afterwards. Neither should be adopted
without the design work `20261212` describes: a `SECURITY DEFINER` helper for the
referral lookup, and a directory-specific read policy on `profiles`.

**Auth.** `site_url` and the redirect allow-list point at preview URLs only; no
localhost and no production domain.

**Data.** Synthetic only — five invented accounts, deleted after the test. The
database is empty of users and profiles. One orphan object
(`id-cards/a15e0000-…-000000000005/proof.jpg`) remains in the bucket because
Supabase blocks direct `storage.objects` deletes; remove it from the dashboard.

### Decision taken 2026-11-23: column narrowing only

**Adopt the column narrowing. Do not adopt `security_invoker`.** `20261212` ships
section 1 (the narrowed `public_profiles`) and section 2 (the anon revokes and
their drift assertions), and both are applied on staging. The `ALTER VIEW ... SET
(security_invoker = true)` half is rejected on the evidence above, and both views
keep production's owner-rights behaviour.

Rejected rather than deferred-as-cheap: making either view work under invoker
rights needs a new `SECURITY DEFINER` helper for the referral lookup *and* a
directory-specific read policy on `profiles` that is narrower than the raw table.
That is a change to the access model, not a hardening toggle.

**Post-launch task — "directory access redesign".** Not in Phase 1, not before
launch. Scope, in the order it has to happen:

1. Write a `profiles` read policy scoped to "approved account reading another
   approved account's public fields", distinct from the owner row and the admin
   clause. Without it, invoker rights collapse the directory 4 → 1.
2. Replace the inline `phase1_private.entry_referrals` subquery in
   `entry_review_queue` with a `SECURITY DEFINER` function, so invoker rights do
   not demand a privilege `authenticated` is deliberately denied.
3. Re-run `supabase/tests/view-invoker.mjs` and repeat the staging measurement
   (4 rows baseline, then flip invoker and re-count) before changing either view.
4. Only then consider `security_invoker = true`.

Until step 4, the security property is unchanged from production: these views run
as their owner, so **the grant on the view is the whole access boundary**. That is
why section 2's `revoke ... from anon` and its `has_table_privilege` assertions
matter — they are the only thing keeping anon out, and they now fail loudly on
drift instead of silently.

### Outstanding before anything reaches production

**Grants: 92/32 versus 93/29 is unresolved.** The applied staging counts (92
authenticated, 32 anon) come from parsing `10_grants.sql`'s name lists. The file's
own prose, and the export notes, claim 93/29. One of the two is wrong and the file
disagrees with itself. **Do not apply grants to production from the file until
this is settled.** The resolution is a read-only `proacl` comparison:

```sql
-- run against production and staging when production is reachable again
select n.nspname as schema,
       p.proname,
       pg_get_function_identity_arguments(p.oid) as args,
       coalesce(array_to_string(p.proacl, ' '), '(default: owner only)') as acl
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname in ('public', 'phase1_private')
order by 1, 2, 3;
```

Diff the two outputs by `(schema, proname, args)`. The delta answers three things
at once: which of 92/93 is right, whether production carries grants the export
missed, and whether `PUBLIC` still holds `EXECUTE` anywhere (staging had to
`revoke ... from public` because Supabase grants it by default, which is invisible
if you only check `anon` and `authenticated`).

**Nothing is applied to production until the operator says so, and a backup comes
first.**

---

## 0. Which project, and what I need to see it

Resolved: staging is `rdtlgmxlvhpxfhnadfoq`, reachable through the connected
Supabase app. The text below is kept for the record.

**What I need from you — either one:**

**Option A (preferred): change the connection.** Re-authorise the Supabase app so
the account behind it has access to the other organisation. If staging lives under
a different Supabase *account* (not just a different org), the connection must be
made with that account, since access tokens are per-account.

**Option B: tell me the project ref + org slug**, and confirm that the connected
account can reach it. I will call `get_project` on the ref and report what I see.
If it returns "not found", the connection is the limit, not the ref.

**What I will NOT need, and must never be given in chat:** database password, JWT
secret, service-role key, anon key, or any personal access token. I never print
secret values either — only key types, refs and status codes.

**What I still need after access exists** (these are configuration, not secrets I
ask you to paste — we set them as project secrets or dashboard values together):

| item | for |
| --- | --- |
| staging project ref | every call below |
| confirmation staging is on a plan that allows it | branching/pausing behaviour |
| a decision on whether staging shares the production auth realm | synthetic accounts must not be able to sign into production |

---

## 1. Preconditions — verified before anything is built

Read-only checks against the real staging project, reported back to you:

- **Engine version matches production.** Production runs PostgreSQL **17.11**.
  `supabase/config.toml` previously pinned `major_version = 15`; corrected to 17
  in this change, because testing migrations on a different major version is not
  testing them.
- **Baseline catalog matches what the repo expects.** The repo has 33+ migrations
  but the production ledger's newest entry is `20261121214301`, and several
  catalog objects are not described by any repo migration (found in step 5:
  `entry_review_queue.last_reminder_at`, the `entry_referrals` view). Staging
  must be built from the **repo baseline**, and the resulting catalog diff
  against production is itself a Phase 1 deliverable.
- **Extensions and roles** the migrations assume (`pgcrypto`, `supabase_realtime`
  publication, `authenticated`/`anon` roles) are present.
- **Storage buckets and their public flags** match production's five buckets.

## 2. Build order

1. Create the project in the staging organisation (only after you name it).
2. Apply the repo's migration set in order, including Phase 0 steps 3–6.
3. Apply the rollback for each Phase 0 migration **once**, on staging, and
   re-apply it — the rollbacks are shipped and have never been executed.
4. Run the PGlite harnesses against the real database where they can be adapted;
   the harnesses cover the trigger logic but not grants, RLS-as-a-real-role,
   or Realtime.
5. Seed synthetic accounts: pending student, approved student, class rep, admin,
   rejected applicant. No real student data.

## 3. The tests Phase 0 could not run

These are the reason Phase 1 exists. Each was blocked by "no staging yet":

**Step 3 — Realtime publication.** Subscribe to each newly published table from a
second client and confirm a change arrives. Publication membership is necessary,
not sufficient: RLS applies to the initial payload and to `postgres_changes`
INSERT/UPDATE, but **not to DELETE**. Confirm a member sees their own group's
events and a non-member sees none.

**Step 4 — workspace gate coverage.** With a real session per seeded role, confirm
`chat_invites` is gated exactly like the other workspace tables.

**Step 5 — view column narrowing.** Step 5 narrowed columns rather than adopting
`security_invoker`, because adopting it collapsed the directory (4 → 1 visible
profile) and broke `entry_review_queue`. On staging, re-test the
`security_invoker` variant with realistic data to confirm the collapse was a data
artefact or a real policy gap, then decide. This is the open design question from
step 5 and it should not ship unresolved.

**Step 6 — `id_card_path` guard.** The trigger logic is unit-tested in PGlite.
Staging adds the parts PGlite cannot: a real `storage.objects` row, a real
`authenticated` role, and the actual upload flow from the app. Confirm an
applicant can still upload and approve; confirm a client cannot point the path at
another account's object.

**Step 7 — the media flag.** `VITE_PRIVATE_CAMPUS_MEDIA` must stay **off** until
this test passes:

> A status posted by one approved account renders for a *different* approved
> account while the bytes live in the private `chat-files` bucket.

`chat-files` read policies key on the chat id in the first path segment, so today
that read fails for everyone but the author. Enabling the flag before an
approved-account read policy exists would silently break broadcast media. Phase 1
also settles the final B2 design deferred from step 7.

**Step 8 — Edge function CORS.** Deploy all three functions **to staging only**
and exercise one real round trip per function from the staging origin. This is
where the `www` origin question and the preview-origin pattern get proven.

**Step 9 — deployment guard.** On a staging deployment with
`VERCEL_ENV=preview`, confirm both API routes answer `503 non_production_deployment`.

## 4. Explicitly out of scope for Phase 1

- Anything applied to production. Steps 3–6 reach production only after you
  review staging results, and `docs/phase1-rollout.md` governs that release.
- `docs/before-launch-checklist/` is a different document and does not govern
  this.
- Creating a second Vercel project, or pointing preview deployments at staging,
  until the staging origin exists.

## 5. What I need to proceed

1. **Which project** — the ref, or re-authorised access (Option A/B above).
2. **Confirmation that staging's auth is separate from production's**, so
   synthetic accounts cannot sign into the live app.
3. **A go-ahead** to begin at step 1 above.

Until then I do nothing against production, and nothing at all against any
Supabase project.
