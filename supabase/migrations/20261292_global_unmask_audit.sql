-- Global-scoped admin grants may read this audit; scoped grants cannot.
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
  if not public.is_approved() or not (
    coalesce(public.is_founder(), false)
    or exists (select 1 from public.profiles me where me.id=auth.uid() and me.role='admin')
    or public.has_capability('admin.panel.access','global',null)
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

comment on function public.gist_unmask_log(integer) is 'Read-only unmask audit for active founder or global admin; never returns anonymous author.';
notify pgrst, 'reload schema';
