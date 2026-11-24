-- Phase 1 baseline: extensions installed in production.
-- Source: pg_extension joined to pg_namespace.
--
-- Note the schema placement. pgcrypto and uuid-ossp live in `extensions`, not
-- `public`, so `gen_random_uuid()` resolves from pg_catalog (PostgreSQL 13+) and
-- any `create extension ... with schema` statement on staging must match or the
-- migration ordering will differ from production.
--
-- pg_net is installed in `public`, which is why `net.http_post` works without a
-- schema qualifier inside public functions, and why `net` also has a schema.
-- supabase_vault must be created before any function that reads
-- vault.decrypted_secrets (dispatch_proof_cleanup).

create extension if not exists pgcrypto     with schema extensions;  -- 1.3
create extension if not exists "uuid-ossp"  with schema extensions;  -- 1.1
create extension if not exists pg_stat_statements with schema extensions;  -- 1.11
create extension if not exists pg_cron;                              -- 1.6.4, pg_catalog
create extension if not exists pg_net;                               -- 0.20.4, public
create extension if not exists supabase_vault;                       -- 0.3.2, vault
-- plpgsql 1.0 is installed by default in pg_catalog.
