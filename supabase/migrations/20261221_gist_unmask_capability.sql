-- Gist unmasking is a capability, not a job title.
--
-- The blueprint allows an anonymous author to be identified "only to investigate
-- harm, under our written policy". That policy does not name the founder; it
-- names a trust-and-safety duty. So the check becomes: hold gist.moderate, pick a
-- serious safety reason, and the lookup is written to the access log.
--
-- Policy note on scope: the grant's scope does not narrow the lookup. A Gist post
-- carries no department the moderator can see before unmasking, so scoping the
-- lookups would mean scoping by a fact they only learn afterwards. The grant
-- holder is either trusted with anonymous identity or is not; every use is logged
-- and attributable to a named reviewer.
--
-- Rollback: supabase/rollbacks/20261221_gist_unmask_capability_down.sql

create or replace function public.reveal_confession_author(cid uuid, safety_reason text)
returns uuid
language plpgsql volatile security definer
set search_path = ''
as $function$
declare author uuid;
begin
  if not (coalesce(public.is_founder(), false) or public.has_capability('gist.moderate')) then
    raise exception 'Moderator authorization required' using errcode = '42501';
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

comment on function public.reveal_confession_author(uuid, text) is
  'Identifies an anonymous Gist author for a logged serious-safety reason. Held by the founder and by anyone granted gist.moderate; every use is written to phase1_private.confession_author_access_log.';
