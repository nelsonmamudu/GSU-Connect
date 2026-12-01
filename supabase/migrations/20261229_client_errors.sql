-- Client crash reports.
--
-- Written only by /api/crash with the service role, which bypasses row level
-- security. No policy is defined on purpose: nothing in the browser can read or
-- write this table directly, and the reports contain no personal data — the
-- message, an error stack, the route without its query string, the release and
-- the user agent. Nothing a user typed, and no identifier.
--
-- Read them in the Supabase SQL editor, for example:
--   select created_at, release, route, message, stack
--   from public.client_errors
--   where created_at > now() - interval '7 days'
--   order by created_at desc
--   limit 100;

create table if not exists public.client_errors (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  kind text,
  message text not null,
  stack text,
  route text,
  release text,
  user_agent text
);

create index if not exists client_errors_created_at_idx
  on public.client_errors (created_at desc);

alter table public.client_errors enable row level security;

-- The API route inserts with the service role; that role still needs the table
-- privilege even though it bypasses RLS.
grant insert, select on public.client_errors to service_role;
grant usage, select on sequence public.client_errors_id_seq to service_role;
revoke all on public.client_errors from anon, authenticated;
