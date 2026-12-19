-- apply_scoped_approval normalises legacy scopes during ordinary content edits.
-- For browser writes it must not accidentally turn that normalisation into a
-- moderation decision or silently change stored scope.
create or replace function phase1_private.resource_force_pending() returns trigger
language plpgsql set search_path='' as $fn$
begin
 if current_user in ('authenticated','anon') then
   if tg_op='INSERT' then
     new.approval_status:='pending'; new.reviewed_by:=null; new.reviewed_at:=null; new.rejection_reason:=null;
   else
     new.approval_status:=old.approval_status; new.reviewed_by:=old.reviewed_by;
     new.reviewed_at:=old.reviewed_at; new.rejection_reason:=old.rejection_reason;
     new.scope_tier:=old.scope_tier; new.target_faculty:=old.target_faculty;
     new.target_department:=old.target_department; new.target_level:=old.target_level;
   end if;
 end if;
 return new;
end $fn$;
drop trigger zzzz_resource_force_pending on public.resources;
create trigger zzzz_resource_force_pending before insert or update on public.resources
for each row execute function phase1_private.resource_force_pending();
