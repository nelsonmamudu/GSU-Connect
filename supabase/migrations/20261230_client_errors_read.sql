-- Reading crash reports from inside the app.
--
-- public.client_errors has row level security on and no policy at all: it is
-- written only by /api/crash with the service role, and no browser can read it
-- directly. That kept reports private, but it also meant they could only be read
-- in the SQL editor. This adds one narrow, read-only door for the founder.
--
-- What it returns is what the reporter sent: the message, the stack, the route
-- with its query string already stripped by the API route, the release, the kind
-- and the user agent. No account identifier is stored, so none can be returned.
--
-- Rollback: supabase/rollbacks/20261230_client_errors_read_down.sql

create or replace function public.client_errors_recent(p_limit integer default 50)
returns table (
  id bigint,
  created_at timestamptz,
  kind text,
  message text,
  stack text,
  route text,
  release text,
  user_agent text
)
language plpgsql stable security definer
set search_path = ''
as $function$
begin
  if not coalesce(public.is_founder(), false) then
    raise exception 'Not authorized to read crash reports' using errcode = '42501';
  end if;

  return query
    select e.id, e.created_at, e.kind, e.message, e.stack, e.route, e.release, e.user_agent
      from public.client_errors e
     order by e.created_at desc, e.id desc
     limit least(greatest(coalesce(p_limit, 50), 1), 200);
end
$function$;

revoke all on function public.client_errors_recent(integer) from public, anon;
grant execute on function public.client_errors_recent(integer) to authenticated;

comment on function public.client_errors_recent(integer) is
  'Read-only view of public.client_errors for the founder only. Holds no account identifiers.';
