-- Who acknowledged a notice.
--
-- The count says a notice landed; this says who read it, which is what a class rep
-- or a department admin actually needs when a deadline is missed.
--
-- Readable only by someone who reviews that notice: the same scope test the review
-- queue uses, so a class rep sees their level's receipts and nobody else's. Students
-- are not given a view of their classmates' names here.
--
-- Rollback: supabase/rollbacks/20261224_notice_acknowledgers_down.sql

create or replace function public.notice_acknowledgers(p_notice uuid)
returns table (
  user_id uuid,
  full_name text,
  role text,
  department text,
  acknowledged_at timestamptz
)
language plpgsql stable security definer
set search_path = ''
as $function$
begin
  if not coalesce(public.is_approved(), false) then
    raise exception 'Only approved accounts can read acknowledgements' using errcode = '42501';
  end if;

  if not exists (
    select 1
      from public.announcements a
     where a.id = p_notice
       and public.can_review_scoped_item(
             a.scope_tier, a.target_faculty, a.target_department, a.target_level
           )
  ) then
    raise exception 'Not authorized to read these acknowledgements' using errcode = '42501';
  end if;

  return query
    select na.user_id,
           coalesce(nullif(btrim(p.full_name), ''), 'Deleted account') as full_name,
           coalesce(p.role, 'unknown') as role,
           coalesce(p.department, '') as department,
           na.acknowledged_at
      from public.notice_acknowledgements na
      left join public.profiles p on p.id = na.user_id
     where na.notice_id = p_notice
     order by na.acknowledged_at desc;
end
$function$;

revoke all on function public.notice_acknowledgers(uuid) from public, anon;
grant execute on function public.notice_acknowledgers(uuid) to authenticated;
