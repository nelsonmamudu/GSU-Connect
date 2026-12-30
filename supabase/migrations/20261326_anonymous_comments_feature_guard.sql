-- Anonymous comments server-side feature guard.
--
-- The flag is seeded disabled so anonymous comments are refused at the table
-- boundary until an admin turns it on. Named replies, moderation and existing
-- comments stay available. The client launch scope keeps the feature hidden.

insert into public.feature_flags (key, label, description, enabled) values
  ('anonymous_comments', 'Anonymous comments', 'Server-side guard; the client launch scope still hides the feature.', false)
on conflict (key) do nothing;

create or replace function phase1_private.enforce_anonymous_comment_flag()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.confessions as c where c.id = new.post_id and c.post_as = 'anonymous')
     and not phase1_private.feature_enabled('anonymous_comments') then
    raise exception 'Feature "anonymous_comments" is currently disabled' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke all on function phase1_private.enforce_anonymous_comment_flag() from public, anon, authenticated;

drop trigger if exists feature_guard_anonymous_comments on phase1_private.confession_comments;
create trigger feature_guard_anonymous_comments
  before insert
  on phase1_private.confession_comments
  for each row execute function phase1_private.enforce_anonymous_comment_flag();

notify pgrst, 'reload schema';
