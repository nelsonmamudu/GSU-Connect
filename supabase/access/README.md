# Who may execute a public function

`function-grants.json` is the reviewed allow-list for `EXECUTE` on the functions
in `public`. It is generated from the composed migration chain, and it is applied
by the append-only `supabase/migrations/20261259_public_function_allow_list.sql`
refresh, after `20261258_chat_safety_actions.sql`. The original
`20261255_public_function_allow_list.sql` and rollback are preserved unchanged.

## Why this exists

`20261225_anon_execute_lockdown.sql` closed `anon` on every public function by
looping over `pg_proc` and granting `EXECUTE` to `authenticated` on everything
outside a six-name list. Two things followed from that shape:

- every function added afterwards was granted by default, without anybody
  deciding it should be client-callable; and
- it revoked `EXECUTE` from `PUBLIC` and re-granted it to `authenticated` on
  functions that `20261125_verified_recovery_email.sql` had deliberately made
  `service_role`-only — `request_recovery_email`, `confirm_recovery_email`, and
  later `issue_staff_email`, `consume_staff_email`, `has_verified_recovery` and
  `consume_password_reset_rate_limit`. Their only access control was the grant,
  so any signed-in account could act on another account's recovery or staff
  email.

The allow-list inverts the default: a function that is not in this file gets no
client grant at all. Exposing one is a manifest row — a review.

## The three checks

| command | what it proves |
|---|---|
| `npm run check:grants` | no migration after 20261255 grants to `PUBLIC`, builds a grant with `format()`, or grants a function that is not in this file; the six recovery/staff RPCs are never marked client-callable |
| `npm run test:grants` | applies the **whole chain** to a scratch Postgres (`supabase/tests/chain/`), applies the allow-list, and asserts the final `proacl` of every function in `public` against this file — including that no function is left on the default `PUBLIC` grant, that re-applying changes nothing, that the rollback restores the previous grants, and that the trigger functions revoked here still fire for the role that can no longer execute them |
| `node scripts/emit-function-grants.mjs --check` | this file, the migration and the rollback still agree with a fresh generation of the chain |

## Adding a client-callable function

1. Add the function in a migration. Do **not** grant `EXECUTE` to `anon` or
   `authenticated` there — `check:grants` will reject it.
2. Run `node scripts/emit-function-grants.mjs --write`. Its row appears with
   `anon: false, authenticated: false` and a note under `questions`.
3. Decide, in the manifest: set `anon`/`authenticated`, and write the `guard`
   field — what stops a caller using it on somebody else's account. A function
   that takes another account's id and does not compare it with `auth.uid()` is
   `service_role`-only, with the account check inside it.
4. Run `node scripts/emit-function-grants.mjs --write` again to render the
   migration, then `npm run test:grants`.

## Why the lists look the way they do

- **`anon` (7).** Every one has a call site in code that runs before sign-in:
  `resolve_login` and `identifier_available` (sign-in / sign-up), the sign-up
  pickers (`list_departments`, `entry_config`, `session_end_year`),
  `entry_invite_department` (an invite link opened signed-out) and
  `record_funnel_events` (the funnel is the signed-out surface). A function that
  is only reached through an Edge Function does not belong here: the Edge
  Function holds a `service_role` key.
- **`authenticated`.** A function stays callable if the client calls it
  (`rpc('name')` in `src/`), or if a row level security policy or a
  `security_invoker` view references it. A policy expression runs as the
  querying role, so revoking a function it calls turns "no rows" into
  `permission denied for function` — a lockout, not a nice error.
- **`serviceRole`.** Never widened here. `revoke ... from PUBLIC` would take
  the inherited grant away from the Edge Functions, so the migration re-grants
  exactly what each function already had.
- **Internal.** Trigger bodies, scheduled workers and pure helpers. They are
  revoked from both client roles. A trigger function's `EXECUTE` is checked when
  the trigger is created, not when it fires, and `test:grants` proves the work
  still happens.

## The scratch database

`supabase/tests/chain/shell.sql` provides the platform (roles, `auth`, `storage`,
the `supabase_realtime` publication, `cron`/`net`/`vault`, deterministic
`extensions.*` crypto stand-ins) and `run-chain.mjs` applies
`docs/phase1-baseline/*.sql` (the captured production schema, in load order) and
then every migration, one file at a time, snapshotting grants after each. The
snapshot history is what lets a failure name the migration that introduced a
grant, not just the function.
