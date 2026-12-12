-- Attribution follow-ups from the security review of main (2026-12-12)
--
-- Three gaps were still open after 20261260 and 20261261:
--
--   1. Announcements kept the client's decided_by / decided_by_name /
--      decided_by_role / decided_at on the auto-approved branch, so the card
--      could print "Approved by <someone who never saw it>".
--   2. Calendar events carry the author name in a client-written envelope in
--      public.events.description. No trigger rewrote it.
--   3. The resource name rewrite merged into the raw title inside a blanket
--      exception handler, so a title JSON.parse accepts but ::jsonb rejects
--      kept the caller's authorName.

-- ---------------------------------------------------------------------------
-- 1. Notices: reviewer attribution is set by review_announcement() only
-- ---------------------------------------------------------------------------
create or replace function public.prepare_announcement()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- Nobody but the review function may fill the decision columns.
  new.decided_by := null;
  new.decided_by_name := null;
  new.decided_by_role := null;
  new.decided_at := null;
  new.decline_reason := null;

  if public.notice_needs_review(new.author_role, new.audience_kind) then
    new.status := 'pending';
    new.submitted_at := coalesce(new.submitted_at, now());
  else
    new.status := 'approved';
  end if;
  return new;
end;
$$;

-- Repair endorsement lines stored before this rule. Before this migration every
-- decision column came from the insert body, so a non-null decided_by is not
-- proof of a real review. Keep a row only when its stored name and role match
-- the profile behind decided_by.
update public.announcements a
   set decided_by = null,
       decided_by_name = null,
       decided_by_role = null,
       decided_at = null
 where a.status = 'approved'
   and (a.decided_by is null
        or not exists (
          select 1
            from public.profiles p
           where p.id = a.decided_by
             and btrim(coalesce(p.full_name, '')) = btrim(coalesce(a.decided_by_name, ''))
             and p.role = a.decided_by_role
        ));

-- ---------------------------------------------------------------------------
-- 2. Calendar events: derive the envelope author from the poster's profile
-- ---------------------------------------------------------------------------
create or replace function public.prepare_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_prefix constant text := '__GSU_META__:';
  v_name text;
  v_role text;
  v_body jsonb;
begin
  if new.description is null then
    return new;
  end if;

  select nullif(btrim(p.full_name), ''), p.role
    into v_name, v_role
    from public.profiles p
   where p.id = new.created_by;
  if not found then
    -- System rows and deleted accounts keep what they have.
    return new;
  end if;

  if left(new.description, 13) = v_prefix then
    -- Fail closed: a body the browser can parse but jsonb cannot must not keep
    -- the caller's author fields.
    v_body := substr(new.description, 14)::jsonb;
    if v_body ? '__gsu' then
      new.description := v_prefix || (
        v_body || jsonb_build_object(
          'authorName', coalesce(v_name, 'GSU Member'),
          'authorRole', v_role
        )
      )::text;
    end if;
  elsif left(new.description, 1) = '{' then
    begin
      v_body := new.description::jsonb;
    exception when others then
      v_body := null;
    end;
    if v_body is not null and v_body ? '__gsu' then
      new.description := (
        v_body || jsonb_build_object(
          'authorName', coalesce(v_name, 'GSU Member'),
          'authorRole', v_role
        )
      )::text;
    end if;
  end if;
  return new;
end
$function$;

revoke all on function public.prepare_event() from public, anon, authenticated;

drop trigger if exists events_prepare on public.events;
create trigger events_prepare
before insert or update on public.events
for each row execute function public.prepare_event();

-- Repair stored envelopes that still carry a caller-chosen author name.
update public.events
   set description = description
 where created_by is not null
   and description like '%"authorName"%';

-- ---------------------------------------------------------------------------
-- 3. Repository files: rebuild the envelope instead of merging into raw text
-- ---------------------------------------------------------------------------
-- This trigger is named so it runs before zz_scoped_approval on the same row.
-- It writes valid JSON, so the later rewrite has nothing to fail on.
create or replace function public.prepare_resource_author()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_prefix constant text := '__GSU_META__:';
  v_name text;
  v_role text;
  v_body jsonb;
begin
  if new.title is null then
    return new;
  end if;

  select nullif(btrim(p.full_name), ''), p.role
    into v_name, v_role
    from public.profiles p
   where p.id = new.uploaded_by;
  if not found then
    return new;
  end if;

  if left(new.title, 13) = v_prefix then
    -- Fail closed: an unparsable envelope stops the write.
    v_body := substr(new.title, 14)::jsonb;
    if not (v_body ? '__gsu') then
      return new;
    end if;
    new.title := v_prefix || (
      v_body || jsonb_build_object(
        'authorName', coalesce(v_name, 'GSU Member'),
        'authorRole', v_role
      )
    )::text;
  elsif left(new.title, 1) = '{' then
    begin
      v_body := new.title::jsonb;
    exception when others then
      v_body := null;
    end;
    if v_body is not null and v_body ? '__gsu' then
      new.title := (
        v_body || jsonb_build_object(
          'authorName', coalesce(v_name, 'GSU Member'),
          'authorRole', v_role
        )
      )::text;
    end if;
  end if;
  return new;
end
$function$;

revoke all on function public.prepare_resource_author() from public, anon, authenticated;

drop trigger if exists aa_resource_author on public.resources;
create trigger aa_resource_author
before insert or update on public.resources
for each row execute function public.prepare_resource_author();
