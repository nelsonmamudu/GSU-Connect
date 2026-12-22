-- 20261322_anonymous_posts_no_photo.sql
--
-- A photo's address contains the uploader's account id (<uid>/campus/...), and
-- signed-in students can read confessions.media_url although not author_id. A
-- photo on an anonymous post therefore names its author.
--
-- The composer no longer offers photos on anonymous posts. This enforces the
-- same rule for installed apps and tabs opened before that change, and for
-- direct API writes. Named posts are not affected.
--
-- ROLLBACK: drop constraint confessions_anonymous_has_no_photo, then restore
-- prepare_confession_insert() from 20261261.

begin;

-- Anonymous posts that already carry a photo lose the link to it. The file stays
-- in storage, but no post points to it.
update public.confessions
   set media_url = null, media_type = null
 where post_as = 'anonymous' and media_url is not null;

alter table public.confessions
  add constraint confessions_anonymous_has_no_photo
  check (post_as <> 'anonymous' or media_url is null);

-- The body from 20261261 with one addition: the anonymous branch refuses a
-- photo, so an older app shows a readable reason instead of a constraint name.
create or replace function public.prepare_confession_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_department text;
  v_name text;
begin
  if new.post_as = 'named' then
    -- Signed posts stay on Pulse and on the author's profile.
    new.expires_at := null;
    select nullif(btrim(p.full_name), ''), nullif(btrim(p.department), '')
      into v_name, v_department
      from public.profiles p
      where p.id = new.author_id;
    if found then
      -- Attribution comes from the profile, never from the request body.
      new.author_name := coalesce(v_name, 'GSU Member');
    end if;
    new.author_department := left(v_department, 120);
  else
    if new.media_url is not null then
      raise exception 'Anonymous posts can''t include a photo. Remove the photo and post again.'
        using errcode = 'check_violation';
    end if;
    new.post_as := 'anonymous';
    new.author_name := null;
    new.author_department := null;
    new.expires_at := coalesce(new.expires_at, now() + interval '7 days');
  end if;

  if new.poll_options is not null then
    new.poll_question := btrim(new.poll_question);
    new.poll_ends_at := coalesce(new.poll_ends_at, now() + interval '72 hours');
  else
    new.poll_question := null;
    new.poll_ends_at := null;
  end if;
  return new;
end
$function$;

revoke all on function public.prepare_confession_insert() from public, anon, authenticated;

commit;
