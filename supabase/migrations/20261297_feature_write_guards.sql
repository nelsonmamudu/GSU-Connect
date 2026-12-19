-- Authenticated feature writes stay bound to the actual owner, even if an
-- existing permissive elevated-management policy would otherwise grant access.
grant insert,update,delete on public.marketplace_listings to authenticated;
grant insert,update on public.rides_errands to authenticated;
create policy marketplace_insert_owner on public.marketplace_listings as restrictive for insert to authenticated with check (seller_id=auth.uid());
create policy marketplace_update_owner on public.marketplace_listings as restrictive for update to authenticated using (seller_id=auth.uid()) with check (seller_id=auth.uid());
create policy marketplace_delete_owner on public.marketplace_listings as restrictive for delete to authenticated using (seller_id=auth.uid());
create policy rides_insert_owner on public.rides_errands as restrictive for insert to authenticated with check (posted_by=auth.uid());
create policy rides_update_owner on public.rides_errands as restrictive for update to authenticated using (posted_by=auth.uid()) with check (posted_by=auth.uid());

-- Callers and receivers may update only their own SDP/ICE fields and the
-- documented call lifecycle. Neither side may resurrect a terminal call.
grant update on public.calls to authenticated;
create policy calls_update_participant on public.calls as restrictive for update to authenticated
 using (auth.uid() in (caller_id,receiver_id)) with check (auth.uid() in (caller_id,receiver_id));
create or replace function public.guard_call_update() returns trigger language plpgsql set search_path='' as $fn$
declare v_uid uuid:=auth.uid();
begin
 if current_user not in ('authenticated','anon') then return new; end if;
 if v_uid is null or v_uid not in (old.caller_id,old.receiver_id) then raise exception 'Call participant required' using errcode='42501'; end if;
 if new.id is distinct from old.id or new.caller_id is distinct from old.caller_id or new.receiver_id is distinct from old.receiver_id or new.created_at is distinct from old.created_at then raise exception 'Immutable call fields' using errcode='42501'; end if;
 if old.status in ('ended','declined','missed') and new is distinct from old then raise exception 'Call has already ended' using errcode='42501'; end if;
 if v_uid=old.caller_id and (new.answer is distinct from old.answer or new.receiver_candidates is distinct from old.receiver_candidates or new.started_at is distinct from old.started_at) then raise exception 'Receiver call fields are protected' using errcode='42501'; end if;
 if v_uid=old.receiver_id and (new.offer is distinct from old.offer or new.caller_candidates is distinct from old.caller_candidates) then raise exception 'Caller call fields are protected' using errcode='42501'; end if;
 if new.status is distinct from old.status then
   if not ((old.status='ringing' and new.status='accepted' and v_uid=old.receiver_id)
        or (old.status='ringing' and new.status='declined' and v_uid=old.receiver_id)
        or (old.status='ringing' and new.status='missed' and v_uid=old.caller_id)
        or (old.status in ('ringing','accepted') and new.status='ended')) then
      raise exception 'Invalid call status transition' using errcode='42501';
   end if;
 end if;
 if new.started_at is distinct from old.started_at and not (v_uid=old.receiver_id and old.status='ringing' and new.status='accepted') then raise exception 'Invalid call start' using errcode='42501'; end if;
 if new.ended_at is distinct from old.ended_at and not (new.status is distinct from old.status and new.status in ('ended','declined','missed')) then raise exception 'Invalid call end' using errcode='42501'; end if;
 return new;
end $fn$;

-- Browser uploads can only supply content and their own identity. Scoped
-- approval computes scope server-side; review RPCs remain SECURITY DEFINER.
revoke insert,update on public.resources from authenticated;
grant insert (title,course_code,department,level,file_url,file_type,uploaded_by) on public.resources to authenticated;
grant update (title,course_code,department,level,file_url,file_type) on public.resources to authenticated;
create function phase1_private.resource_force_pending() returns trigger language plpgsql set search_path='' as $fn$
begin
 if current_user in ('authenticated','anon') then
  new.approval_status:='pending'; new.reviewed_by:=null; new.reviewed_at:=null; new.rejection_reason:=null;
 end if;
 return new;
end $fn$;
revoke all on function phase1_private.resource_force_pending() from public,anon,authenticated;
create trigger zzzz_resource_force_pending before insert on public.resources for each row execute function phase1_private.resource_force_pending();
-- Preserve existing staging/replay review implementations while prohibiting
-- even an otherwise-authorised reviewer from approving their own material.
do $migration$
declare r record; patched text;
begin
 select p.prosrc,pg_get_functiondef(p.oid) as def into r from pg_proc p where p.oid='public.review_scoped_item(text,uuid,text,text)'::regprocedure;
 patched:=regexp_replace(r.prosrc,'\mbegin\M', 'begin if p_kind=''resource'' and p_decision=''approve'' and exists(select 1 from public.resources where id=p_id and uploaded_by=auth.uid()) then raise exception ''You cannot approve your own resource'' using errcode=''42501''; end if; ', 'i');
 if patched=r.prosrc or position(r.prosrc in r.def)=0 then raise exception 'Unexpected resource review function'; end if;
 execute replace(r.def,r.prosrc,patched);
end $migration$;

-- Events get identity and creation time from the database, not the client.
revoke insert,update on public.events from authenticated;
grant insert (title,description,venue,department,start_time,end_time) on public.events to authenticated;
grant update (title,description,venue,department,start_time,end_time) on public.events to authenticated;
create function phase1_private.event_assign_creator() returns trigger language plpgsql set search_path='' as $fn$
begin
 if current_user in ('authenticated','anon') then new.id:=gen_random_uuid(); new.created_by:=auth.uid(); new.created_at:=now(); end if;
 return new;
end $fn$;
revoke all on function phase1_private.event_assign_creator() from public,anon,authenticated;
create trigger aa_event_assign_creator before insert on public.events for each row execute function phase1_private.event_assign_creator();

-- All new status timestamps are anchored to server time; clients may shorten
-- expiry but never extend it, and no row may exceed the 24-hour boundary.
create function phase1_private.status_lifetime() returns trigger language plpgsql set search_path='' as $fn$
begin
 if tg_op='INSERT' and current_user in ('authenticated','anon') then new.created_at:=now(); end if;
 if new.created_at is null or new.expires_at is null or new.expires_at > new.created_at+interval '24 hours' then raise exception 'Status lifetime cannot exceed 24 hours' using errcode='42501'; end if;
 if tg_op='UPDATE' and current_user in ('authenticated','anon') and new.expires_at>old.expires_at then raise exception 'Status expiry cannot be extended' using errcode='42501'; end if;
 return new;
end $fn$;
revoke all on function phase1_private.status_lifetime() from public,anon,authenticated;
create trigger status_lifetime_guard before insert or update on public.statuses for each row execute function phase1_private.status_lifetime();

-- The push worker uses service_role; clients can only mark their own row read.
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;
notify pgrst, 'reload schema';
