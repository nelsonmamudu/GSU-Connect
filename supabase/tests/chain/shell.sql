-- The Supabase platform, as far as the migration chain can tell.
--
-- The chain is written against a managed project: it expects `anon`,
-- `authenticated` and `service_role` to exist, an `auth` schema with `uid()`
-- and `jwt()`, a `storage` schema with buckets/objects and `foldername()`, a
-- `realtime` publication, and `cron`/`net`/`vault` for the scheduled jobs.
--
-- None of that is application schema, and none of it is what the grant checks
-- look at. This file provides it so `run-chain.mjs` can replay
-- supabase/migrations/ in order in a scratch database.
--
-- Hard rule: nothing here may define or grant an application function. If a
-- migration fails because this file lacks something, add the *platform* piece
-- it needs; do not add an app object to make a failing migration pass, and do
-- not skip the migration.

create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
-- Present on every Supabase project; a few hardening migrations reference it.
create role supabase_admin nologin superuser;
create role authenticator noinherit login;

grant usage on schema public to anon, authenticated, service_role;

-- ---------------------------------------------------------------- auth -------
create schema auth;

create function auth.jwt() returns jsonb
  language sql stable
  as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb) $$;
create function auth.uid() returns uuid
  language sql stable
  as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
create function auth.role() returns text
  language sql stable
  as $$ select auth.jwt() ->> 'role' $$;
create function auth.email() returns text
  language sql stable
  as $$ select auth.jwt() ->> 'email' $$;

create table auth.users (
  instance_id uuid,
  id uuid primary key default gen_random_uuid(),
  aud text default 'authenticated',
  role text default 'authenticated',
  email text,
  email_confirmed_at timestamptz,
  phone text,
  encrypted_password text,
  raw_app_meta_data jsonb default '{}'::jsonb,
  raw_user_meta_data jsonb default '{}'::jsonb,
  is_super_admin boolean default false,
  is_sso_user boolean default false,
  is_anonymous boolean default false,
  banned_until timestamptz,
  deleted_at timestamptz,
  last_sign_in_at timestamptz,
  confirmation_sent_at timestamptz,
  recovery_sent_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table auth.identities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  provider text not null default 'email',
  provider_id text,
  identity_data jsonb default '{}'::jsonb,
  last_sign_in_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table auth.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  aal text default 'aal1',
  not_after timestamptz
);

create table auth.refresh_tokens (
  id bigserial primary key,
  token text unique,
  user_id text,
  session_id uuid references auth.sessions(id) on delete cascade,
  revoked boolean default false,
  parent text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table auth.mfa_factors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  friendly_name text,
  factor_type text default 'totp',
  status text default 'unverified',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table auth.one_time_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  token_type text,
  token_hash text,
  relates_to text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ------------------------------------------------------------- storage -------
create schema storage;

create table storage.buckets (
  id text primary key,
  name text not null,
  owner uuid,
  public boolean default false,
  avif_autodetection boolean default false,
  file_size_limit bigint,
  allowed_mime_types text[],
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets(id),
  name text,
  owner uuid,
  owner_id text,
  version text,
  metadata jsonb,
  user_metadata jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  last_accessed_at timestamptz,
  path_tokens text[] generated always as (string_to_array(name, '/')) stored
);

create function storage.foldername(name text) returns text[]
  language plpgsql immutable
  as $$
  declare parts text[];
  begin
    parts := string_to_array(name, '/');
    return parts[1:array_length(parts, 1) - 1];
  end $$;

create function storage.filename(name text) returns text
  language sql immutable
  as $$ select (string_to_array(name, '/'))[array_length(string_to_array(name, '/'), 1)] $$;

create function storage.extension(name text) returns text
  language sql immutable
  as $$ select split_part(storage.filename(name), '.', 2) $$;

alter table storage.objects enable row level security;
alter table storage.buckets enable row level security;

-- ------------------------------------------------------------ realtime -------
create publication supabase_realtime;

-- ----------------------------------------------------------- scheduler -------
create schema cron;

create table cron.job (
  jobid bigserial primary key,
  schedule text,
  command text,
  nodename text default 'localhost',
  nodeport integer default 5432,
  database text,
  username text,
  active boolean default true,
  jobname text
);

create function cron.schedule(job_name text, schedule text, command text)
  returns bigint language sql as $$ select 1::bigint $$;
create function cron.schedule(schedule text, command text)
  returns bigint language sql as $$ select 1::bigint $$;
create function cron.alter_job(job_id bigint, schedule text default null, command text default null, database text default null, username text default null, active boolean default null)
  returns void language sql as $$ select $$;
create function cron.unschedule(job_name text)
  returns boolean language sql as $$ select true $$;
create function cron.unschedule(job_id bigint)
  returns boolean language sql as $$ select true $$;

-- --------------------------------------------------------------- net/http ----
create schema net;
create function net.http_post(url text, body jsonb default '{}'::jsonb, params jsonb default '{}'::jsonb,
  headers jsonb default '{}'::jsonb, timeout_milliseconds integer default 5000)
  returns bigint language sql as $$ select 1::bigint $$;

-- ----------------------------------------------------------------- vault -----
create schema vault;
create table vault.secrets (
  id uuid primary key default gen_random_uuid(),
  name text,
  description text,
  secret text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create view vault.decrypted_secrets as
  select id, name, description, secret as decrypted_secret, created_at, updated_at from vault.secrets;

-- ------------------------------------------------------------- extensions ----
-- pgcrypto lives in the `extensions` schema in production. PGlite does not
-- bundle it, and the replay never needs real cryptography — only for these
-- names to resolve so a migration body can be created and a default can
-- evaluate. They are deterministic on purpose; nothing here is used as a
-- secret, and nothing here is in `public`.
create schema extensions;

-- Supabase grants these; the app's own functions and policies call auth.uid().
grant usage on schema auth, storage, extensions to anon, authenticated, service_role;

create function extensions.gen_random_bytes(n integer) returns bytea
  language sql volatile as $$ select decode(repeat('a5', n), 'hex') $$;
create function extensions.digest(t text, algo text) returns bytea
  language sql immutable as $$ select decode(md5(t), 'hex') $$;
create function extensions.digest(b bytea, algo text) returns bytea
  language sql immutable as $$ select decode(md5(encode(b, 'hex')), 'hex') $$;
create function extensions.hmac(t text, key text, algo text) returns bytea
  language sql immutable as $$ select decode(md5(key || ':' || t), 'hex') $$;
create function extensions.hmac(b bytea, key text, algo text) returns bytea
  language sql immutable as $$ select decode(md5(key || ':' || encode(b, 'hex')), 'hex') $$;
create function extensions.gen_random_uuid() returns uuid
  language sql volatile as $$ select gen_random_uuid() $$;
create function extensions.crypt(pw text, salt text) returns text
  language sql immutable as $$ select 'x' || md5(salt || pw) $$;
create function extensions.gen_salt(algo text) returns text
  language sql immutable as $$ select 'salt' $$;
