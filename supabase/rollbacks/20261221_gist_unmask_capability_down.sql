-- Rollback for 20261221_gist_unmask_capability.sql: founder-only again.

create or replace function public.reveal_confession_author(cid uuid, safety_reason text)
returns uuid
language plpgsql volatile security definer
set search_path = ''
as $function$
declare author uuid;
begin
  if not coalesce(public.is_founder(), false) then
    raise exception 'Founder authorization required' using errcode = '42501';
  end if;
  if safety_reason is null or safety_reason not in (
    'credible_threat', 'harassment_or_doxxing', 'minor_safety', 'other_serious_safety'
  ) then
    raise exception 'Select a serious safety reason' using errcode = '22023';
  end if;
  select c.author_id into author from public.confessions c where c.id = cid;
  if not found or author is null then return null; end if;
  insert into phase1_private.confession_author_access_log
    (confession_id, reviewer_id, reason)
  values (cid, auth.uid(), safety_reason);
  return author;
end
$function$;

revoke all on function public.reveal_confession_author(uuid, text) from public, anon, authenticated;
grant execute on function public.reveal_confession_author(uuid, text) to authenticated;
