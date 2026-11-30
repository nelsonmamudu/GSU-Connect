-- Reading the unmask log.
--
-- phase1_private.confession_author_access_log has no RLS access for clients: it is
-- written only by reveal_confession_author(), which is security definer. That
-- keeps the log tamper-proof, but it also meant nobody could review it. This adds
-- one narrow, read-only door.
--
-- Who may look: the founder, an admin-panel holder, and the moderators themselves.
-- Seeing who unmasked whom is part of being trusted with the unmask; a log only the
-- founder can read is not accountability for anyone else.
--
-- What it does not return: the author. The question this screen answers is "who
-- looked somebody up, and why", not "who wrote this post". The author's identity
-- stays behind a fresh, logged lookup.
--
-- Rollback: supabase/rollbacks/20261222_gist_unmask_log_read_down.sql

create or replace function public.gist_unmask_log(p_limit integer default 50)
returns table (
  id bigint,
  confession_id uuid,
  reviewer_id uuid,
  reviewer_name text,
  reviewer_role text,
  reviewer_department text,
  reason text,
  accessed_at timestamptz
)
language plpgsql stable security definer
set search_path = ''
as $function$
begin
  if not (
    coalesce(public.is_founder(), false)
    or public.has_capability('gist.moderate')
    or public.has_capability('admin.panel.access')
  ) then
    raise exception 'Not authorized to read the unmask log' using errcode = '42501';
  end if;

  return query
    select l.id,
           l.confession_id,
           l.reviewer_id,
           coalesce(nullif(btrim(p.full_name), ''), 'Deleted account') as reviewer_name,
           coalesce(p.role, 'unknown') as reviewer_role,
           coalesce(p.department, '') as reviewer_department,
           l.reason,
           l.accessed_at
      from phase1_private.confession_author_access_log l
      left join public.profiles p on p.id = l.reviewer_id
     order by l.accessed_at desc, l.id desc
     limit least(greatest(coalesce(p_limit, 50), 1), 200);
end
$function$;

revoke all on function public.gist_unmask_log(integer) from public, anon;
grant execute on function public.gist_unmask_log(integer) to authenticated;

comment on function public.gist_unmask_log(integer) is
  'Read-only view of phase1_private.confession_author_access_log for the founder, admin-panel holders and gist.moderate holders. Never returns the anonymous author.';
