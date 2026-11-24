# Phase 1 — staging build plan

Status: **prepared, not started.** Nothing here has been executed. No Supabase
project has been created or reused, and production remains read-only.

Phase 0's nine steps are merged to `main`, but steps 3–6 are **not applied to
production** (verified: the migration ledger's newest entry predates them, and the
objects they create are absent). They are files, and their only test so far is an
in-memory SQL harness. Phase 1 exists to test them against a real database before
they touch production.

---

## 0. Which project, and what I need to see it

My current Supabase connection sees **one organisation** (`GSU Connect`) and **one
project** (`wctkyqydjoepgmlhfsiw`, production). A project in a different
organisation is invisible to me until that organisation is reachable by the same
connection.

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
