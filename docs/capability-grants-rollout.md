# Capability grants — rollout and verification

One migration, one rollback, and a set of queries that say whether it worked.
Applied to the GSU Connect project (`wctkyqydjoepgmlhfsiw`) as tracked migration
`capability_grants` on 2026-11-30.

## Order

1. **Back up.** A logical dump (`supabase db dump`) or a dashboard backup. The
   migration only creates objects and replaces five functions, but the functions
   are on the notice and moderation path.

2. **Apply the migration.**

   ```bash
   # Supabase CLI, against the linked project
   supabase db push --include-all

   # or one file, with psql
   psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 \
     -f supabase/migrations/20261220_capability_grants.sql
   ```

   Through the dashboard: SQL Editor → paste the file → Run. It is idempotent;
   running it twice is harmless.

3. **Verify before anyone uses it.** Run `scripts/verify-capability-grants.sql`
   (below). Every row should match the expected value.

4. **Smoke test with two accounts.** Sign in as an admin, Admin → Access, grant
   `Moderator` to a student scoped to their faculty for one term. That student
   reloads: their Access tab gains the trust capabilities and the report queue
   opens. Revoke it and reload: it is gone.

5. **Only then** rely on grants in production. Stored-role behaviour is
   unchanged either way, which is why the migration is safe to apply first and
   use later.

## Verification

```sql
-- 1. Objects
select to_regclass('public.role_grants')            as grants_table,
       to_regprocedure('public.has_capability(text,text,text,uuid)') as has_capability,
       to_regprocedure('public.grant_role(uuid,text,text,text,timestamptz,text)') as grant_role,
       to_regprocedure('public.revoke_role_grant(uuid,text)') as revoke_role_grant;

-- 2. Seed: 29 capabilities, 12 roles, 162 matrix rows
select (select count(*) from public.capabilities)      as capabilities,   -- 29
       (select count(*) from public.capability_roles)  as roles,          -- 12
       (select count(*) from public.role_capabilities) as matrix_rows;    -- 162

-- 3. Per-role shape
select role, count(*) from public.role_capabilities group by role order by role;
-- founder 29, institution_admin 28, faculty_admin 23, dept_admin 21, lecturer 13,
-- class_rep 14, student 6, alumni 6, moderator 8, office_staff 8, org_lead 6

-- 4. Guards and policies
select tablename, count(*) from pg_policies
 where schemaname = 'public'
   and tablename in ('capabilities','capability_roles','role_capabilities','role_grants')
 group by tablename;                       -- one policy per table, RLS on
select count(*) from pg_trigger where tgname = 'guard_role_grant';  -- 1
```

Behaviour is only callable as `authenticated` (the helpers are revoked from
`anon` and `public`), so the functional checks run from the app, not the SQL
editor's read-only role:

```sql
-- as a signed-in user
select public.has_capability('gist.post');                       -- true for students
select public.has_capability('notice.publish.global');           -- founder only
select * from public.effective_roles();                          -- stored role + live grants
```

## Rollback

```bash
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 \
  -f supabase/rollbacks/20261220_capability_grants_down.sql
```

It restores the five replaced functions, then drops the tables and helpers in
dependency order (RPCs before `role_grants`, tables before `has_capability()`).
Grants are lost on rollback; the stored roles are untouched.

## Notes

- Expiry is read-time: a grant stops counting when `expires_at` passes. There is
  no cleanup job, and none is needed — the row stays as the record.
- `reveal_confession_author()` is grant-aware as of `20261221_gist_unmask_capability`:
  the founder or any holder of `gist.moderate` may unmask for a serious safety
  reason, and every lookup is written to `phase1_private.confession_author_access_log`.
  The grant's scope deliberately does not narrow the lookup (see the header comment
  in that migration).
- The table ACLs are `select` only for `authenticated`; writes go through
  `grant_role()` and `revoke_role_grant()`, which are `security definer`.
- The unmask access log lives in `phase1_private` and is written only by
  `reveal_confession_author()`. `20261222_gist_unmask_log_read.sql` adds
  `gist_unmask_log(limit)`, a read-only door for the founder, admin-panel holders
  and `gist.moderate` holders. It never returns the anonymous author.
- `anon` can execute only six functions after `20261225_anon_execute_lockdown.sql`
  (`resolve_login`, `identifier_available`, `list_departments`, `session_end_year`,
  `entry_config`, `entry_invite_department`). Any new client-callable function must
  revoke from `public, anon` and grant to `authenticated`.
- Notice acknowledgements: `notice_ack_state()` for counts, `acknowledge_notice()`
  to record a read, `notice_acknowledgers()` for the names of who read it (same
  scope as review, not the pending status).
- The Gist reported queue (`ConfessionsView`, "Reported" tab) is open to
  `gist.moderate` holders as well as admins, and each reported card shows who has
  already looked up that author, with the reason and date.
