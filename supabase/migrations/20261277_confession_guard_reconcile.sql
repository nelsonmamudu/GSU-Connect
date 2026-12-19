-- Staging executed the original draft of 20261271, whose guard referred to a
-- legacy staging-only confessions.upvotes array. The corrected 20261271 works
-- on production's actual schema; this additive migration reconciles existing
-- staging installations without dropping the legacy column or its data.
-- Voting uses confession_upvotes and the existing count/toggle RPCs.
create or replace function public.guard_confession_update()
returns trigger language plpgsql set search_path = '' as $function$
begin
  if current_user in ('authenticated', 'anon') and not public.is_admin() then
    if new.id is distinct from old.id
       or new.content is distinct from old.content
       or new.status is distinct from old.status
       or new.author_id is distinct from old.author_id
       or new.created_at is distinct from old.created_at
       or new.post_as is distinct from old.post_as
       or new.author_name is distinct from old.author_name
       or new.author_department is distinct from old.author_department
       or new.poll_question is distinct from old.poll_question
       or new.poll_options is distinct from old.poll_options
       or new.poll_ends_at is distinct from old.poll_ends_at
       or new.expires_at is distinct from old.expires_at
       or new.media_url is distinct from old.media_url
       or new.media_type is distinct from old.media_type
       or new.audience is distinct from old.audience then
      raise exception 'Confession updates require moderator authority' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$function$;
