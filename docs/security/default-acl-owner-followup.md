# Default ACL owner follow-up (not applied)

On staging `rdtlgmxlvhpxfhnadfoq`, the SQL connector runs as `postgres`, which is not a member of `supabase_admin`. A rolled-back attempt to change that role's public-table defaults failed with PostgreSQL `42501` (permission denied to change default privileges). No exception was suppressed and no `supabase_admin` defaults were changed.

Ask Supabase support or an appropriately privileged project administrator to review the managed-role defaults before changing them. The affected default ACL entries are for objects created by `supabase_admin` in each of `public`, `graphql`, and `graphql_public`: tables (`r`), functions (`f`), and sequences (`S`), where both `anon` and `authenticated` currently receive rights. Service-role grants must remain intact. The project owner should also review the `postgres` defaults in `public` (tables, sequences and functions). Existing objects and function `PUBLIC` privileges must be audited separately: changing default privileges is not retroactive.

Do not run the following until the owner and Supabase have confirmed the managed GraphQL integration will continue working and have planned explicit grants:

```sql
alter default privileges for role supabase_admin in schema public revoke all on tables from anon, authenticated;
alter default privileges for role supabase_admin in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role supabase_admin in schema public revoke execute on functions from anon, authenticated;
alter default privileges for role supabase_admin in schema graphql revoke all on tables from anon, authenticated;
alter default privileges for role supabase_admin in schema graphql revoke all on sequences from anon, authenticated;
alter default privileges for role supabase_admin in schema graphql revoke execute on functions from anon, authenticated;
alter default privileges for role supabase_admin in schema graphql_public revoke all on tables from anon, authenticated;
alter default privileges for role supabase_admin in schema graphql_public revoke all on sequences from anon, authenticated;
alter default privileges for role supabase_admin in schema graphql_public revoke execute on functions from anon, authenticated;
```

After any change, inspect `pg_default_acl`, check inherited and PUBLIC privileges, create and drop disposable objects as each permitted creating role, and verify required client and service-role paths. Avoid recording a failed privilege change as applied.
