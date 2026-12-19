-- Direct RPC access must enforce the same capability boundary as the RLS policy.
create or replace function public.can_access_role_grant_scope(p_user uuid,p_tier text,p_value text)
returns boolean language plpgsql stable security definer set search_path='' as $fn$
declare v_scope record;
begin
 if not phase1_private.review_session_active() or p_user is null or p_tier is null
    or not (public.has_capability('users.assign_role') or public.has_capability('roles.view')) then return false; end if;
 select * into v_scope from public.actor_scope() limit 1;
 if v_scope.tier is null or not public.scope_covers(v_scope.tier,v_scope.value,p_tier,p_value) then return false; end if;
 if v_scope.tier='global' then return true; end if;
 if p_tier='self' then return public.can_manage_user(auth.uid(),p_user); end if;
 if p_tier='level' then
   -- The current grant model carries a level but no department; refuse to
   -- infer authority across departments even when scope_covers says true.
   if v_scope.tier <> 'level' or nullif(btrim(coalesce(v_scope.value,'')),'') is null or nullif(btrim(coalesce(p_value,'')),'') is null then return false; end if;
   return exists(select 1 from public.profiles a join public.profiles t on t.id=p_user
     where a.id=auth.uid() and nullif(btrim(coalesce(a.department,'')),'') is not null
       and lower(btrim(a.department))=lower(btrim(coalesce(t.department,'')))
       and lower(btrim(coalesce(t.level,'')))=lower(btrim(p_value)));
 end if;
 if p_tier in ('department','faculty','institution') and nullif(btrim(coalesce(p_value,'')),'') is null then return false; end if;
 if v_scope.tier in ('department','faculty','institution') and nullif(btrim(coalesce(v_scope.value,'')),'') is null then return false; end if;
 return true;
end $fn$;
