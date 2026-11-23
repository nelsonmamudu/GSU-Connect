-- Pending notices expire after 7 days without a reviewer decision (build spec 5.1).
-- Applied to production on 2026-11-23. Rollback: supabase/rollbacks/20261204_notice_expiry_down.sql

create or replace function public.expire_stale_notices()
returns integer language plpgsql security definer set search_path = public as $$
declare v_count integer;
begin
  if not public.is_approved() then return 0; end if;
  update public.announcements
  set status = 'declined',
      decided_at = now(),
      decline_reason = 'No reviewer decision within 7 days, so it expired. Send it again if it still matters.'
  where status = 'pending'
    and submitted_at < now() - interval '7 days';
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

grant execute on function public.expire_stale_notices() to authenticated;
