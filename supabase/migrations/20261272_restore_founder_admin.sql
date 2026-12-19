-- Reassert the founder branch of is_admin() from 20261130. On staging a
-- later drifted definition checks role='admin', but the validated profile role
-- constraint no longer permits that value. Without the founder branch even the
-- designated app owner cannot review reports after blanket policies are removed.
-- No scoped department/faculty role is promoted to global administrator here.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $function$
  select (public.is_approved() and exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  )) or public.is_founder()
$function$;
