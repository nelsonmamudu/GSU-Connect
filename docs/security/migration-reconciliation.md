# Migration reconciliation — incomplete; do not deploy

This is a partial inventory, not authorization to repair or replay any ledger. Production data was not read in this session. The owner reports 147 production ledger rows (latest 20261266) and roughly 52 versions not present in the staging ledger; exact production-only rows, object effects, and whether each is still needed have **not** been independently compared. The connected Supabase project available in this session is staging `rdtlgmxlvhpxfhnadfoq`.

## Confirmed problems

- Staging has historical duplicate repository prefixes; a Supabase ledger version cannot describe two differently named files with the same version. `20261215` is recorded on staging as `password_reset_account_return_types`, not `policy_tightening`. The latter's key policy effects were reasserted in `20261270`; the entire older file was not replayed. Do not infer that all of its other effects are present.
- The owner reports 20261267, 20261268 and 20261269 were applied manually without ledger rows. Object-by-object verification is still needed before recording anything. Files after 20261240 also lack corresponding staging ledger rows despite many effects being live.
- 20261270–20261276 are on draft PR #279, not main. They were applied to staging and recorded there. No production migration from this set has been applied in this session.
- **Production preflight required:** 20261271 explicitly references `confessions.upvotes`. Staging has that column, but `docs/phase1-baseline/03_tables.sql` does not, and `20261117_launch_security_hardening.sql` contains a drop of the legacy column. The local migration-chain replay therefore stops at 20261271. We do not know from the available staging-only connector whether production currently has the column. Before any production rollout, the owner must provide a current read-only schema inventory and the migration must be reconciled without rewriting applied staging history. Do not mark this as fixed by adding a fictitious column to the test baseline.
- `scripts/emit-function-grants.mjs --check` currently stops at the same replay failure and cannot confirm the grant list. Previously it reported stale generated lists and missing trigger functions as well.

## Required completion

Inventory each repository file with its SHA-256, exact ledger version and name in both projects, object-level effects and observed definitions, and a decision for every production-only entry. Capture the current production schema and the complete ledger read-only, compare with staging without copying production data, then plan additive corrections and ledger changes. Never blindly replay production migrations or fabricate applied-state rows.
