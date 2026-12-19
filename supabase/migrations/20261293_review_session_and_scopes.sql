-- Central session gate: approved, not expired, and an extant JWT session.
create function phase1_private.review_session_active() returns boolean
language sql stable security definer set search_path='' as $fn$
 select coalesce(public.is_approved(),false)
$fn$;
revoke all on function phase1_private.review_session_active() from public,anon,authenticated;

-- Preserve the actual target environment's existing authorization and review
-- implementation (staging and the frozen production snapshot differ). Insert
-- a fail-closed gate without replacing either with a weaker historic body.
do $migration$
declare f record; newbody text; def text; prefix text;
begin
 for f in select p.oid::regprocedure as sig,p.proname,p.prosrc,pg_get_functiondef(p.oid) as def
   from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' and p.proname=any(array[
     'can_manage_user','can_assign_role','review_signup','confirm_review_level',
     'nudge_pending_signup','review_scoped_item','accept_chat_invite','decline_chat_invite'])
 loop
   if f.proname in ('can_manage_user','can_assign_role') then
     prefix := ' if coalesce(auth.jwt()->>''role'','''') <> ''service_role'' and actor_id is distinct from auth.uid() then raise exception ''You can only check your own access'' using errcode=''42501''; end if; if not phase1_private.review_session_active() then return false; end if; ';
   else
     prefix := ' if not phase1_private.review_session_active() then raise exception ''Active approved session required'' using errcode=''42501''; end if; ';
   end if;
   if f.proname='review_signup' then
     prefix := prefix || ' if exists(select 1 from public.profiles where id=auth.uid() and role=''class_rep'') then perform 1 from public.profiles where id in (auth.uid(),target) order by id for update; if not exists(select 1 from public.profiles a join public.profiles t on t.id=target where a.id=auth.uid() and nullif(btrim(a.department),'''') is not null and nullif(btrim(a.level),'''') is not null and lower(btrim(a.department))=lower(btrim(coalesce(t.department,''''))) and lower(btrim(a.level))=lower(btrim(coalesce(t.level,'''')))) then raise exception ''Class representatives may only review their own department and level'' using errcode=''42501''; end if; end if; ';
   end if;
   newbody:=regexp_replace(f.prosrc, '\mbegin\M', 'begin ' || prefix, 'i');
   if newbody=f.prosrc or position(f.prosrc in f.def)=0 then raise exception 'Unexpected definition for %', f.sig; end if;
   def:=replace(f.def,f.prosrc,newbody);
   execute def;
 end loop;
 if (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname=any(array['can_manage_user','can_assign_role','review_signup','confirm_review_level','nudge_pending_signup','review_scoped_item','accept_chat_invite','decline_chat_invite']))<>8 then
   raise exception 'Missing or overloaded review functions';
 end if;
 -- Preserve can_review's existing distinct staging/replay authorization.
 select p.prosrc,pg_get_functiondef(p.oid) into f from pg_proc p where p.oid='public.can_review(uuid)'::regprocedure;
 newbody := 'select phase1_private.review_session_active() and (' || trim(trailing ';' from trim(f.prosrc)) || ')';
 execute replace(f.pg_get_functiondef,f.prosrc,newbody);
end $migration$;

create or replace function public.can_invite_to_chat(p_chat uuid,p_user uuid) returns boolean
language sql stable security definer set search_path='' as $fn$
 select phase1_private.review_session_active()
   and exists(select 1 from public.chats c where c.id=p_chat and c.created_by=auth.uid())
   and exists(select 1 from public.profiles p where p.id=p_user and p.status='approved' and (p.expires_at is null or p.expires_at>now()))
$fn$;
create or replace function public.my_chat_invites()
returns table(id uuid,chat_id uuid,chat_name text,inviter_name text,created_at timestamptz)
language sql stable security definer set search_path='' as $fn$
 select ci.id,ci.chat_id,coalesce(c.name,''),coalesce(p.full_name,''),ci.created_at
 from public.chat_invites ci left join public.chats c on c.id=ci.chat_id
 left join public.profiles p on p.id=ci.invited_by
 where phase1_private.review_session_active() and ci.user_id=auth.uid() and ci.status='pending'
 order by ci.created_at desc limit 20
$fn$;
-- staff_review_method and entry_review_queue already delegate to can_review;
-- the tightened predicate therefore applies to both without changing their output.

-- Scope checks fail closed for ambiguous cross-department level scopes, which
-- cannot safely be inferred from a level number alone.
create function public.can_access_role_grant_scope(p_user uuid,p_tier text,p_value text)
returns boolean language plpgsql stable security definer set search_path='' as $fn$
declare v_scope record;
begin
 if not phase1_private.review_session_active() or p_user is null or p_tier is null then return false; end if;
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
revoke all on function public.can_access_role_grant_scope(uuid,text,text) from public,anon;
grant execute on function public.can_access_role_grant_scope(uuid,text,text) to authenticated;

create or replace function public.revoke_role_grant(p_id uuid,p_reason text default null)
returns public.role_grants language plpgsql security definer set search_path='' as $fn$
declare v_row public.role_grants;
begin
 if not phase1_private.review_session_active() or not public.has_capability('users.assign_role') then
   raise exception 'You cannot revoke grants' using errcode='42501';
 end if;
 select * into v_row from public.role_grants where id=p_id and revoked_at is null for update;
 if not found or not public.can_access_role_grant_scope(v_row.user_id,v_row.scope_tier,v_row.scope_value) then
   raise exception 'Grant not found or outside your scope' using errcode='42501';
 end if;
 update public.role_grants set revoked_at=now(),revoked_by=auth.uid(),
   revoke_reason=coalesce(nullif(btrim(coalesce(p_reason,'')),''),revoke_reason)
 where id=p_id returning * into v_row;
 return v_row;
end $fn$;
drop policy if exists "Read own grants or all grants as a granter" on public.role_grants;
create policy "Read own grants or all grants as a granter" on public.role_grants for select to authenticated using (
 public.is_approved() and (
 user_id=auth.uid() or ((public.has_capability('users.assign_role') or public.has_capability('roles.view'))
 and public.can_access_role_grant_scope(user_id,scope_tier,scope_value)))
);
notify pgrst, 'reload schema';
