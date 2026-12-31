-- One switch system, seeded from the client registry in src/config/features.ts.
--
-- What this adds on top of 20261323_admin_launch_controls.sql:
--   1. every key the app knows about exists in public.feature_flags, so a switch
--      can be flipped before the feature is built;
--   2. public.feature_flags_public() lets a signed-in client read the switches in
--      one call (it was admin-only, which is useless for hiding a button);
--   3. phase1_private.require_feature() is the one-line guard for RPCs, the twin
--      of the table trigger that already exists.
--
-- Rules this migration keeps:
--   - a missing row means enabled, so an old client or a new feature is never
--     silently dark;
--   - nothing here deletes a feature or a table;
--   - every key is lower snake case, matching the table's check constraint.

insert into public.feature_flags (key, label, description, enabled) values
  ('moments', 'Moments', '24-hour photo and video Moments, and the rings on Home.', true),
  ('confessions', 'Anonymous posts', 'The anonymous campus feed, and posting into it.', true),
  ('class_checkin', 'Class check-in', 'Lecturers and class reps opening a session, and students checking in.', true),
  ('marketplace', 'Market', 'Buying and selling between students. Hidden at launch.', false),
  ('rides_errands', 'Rides & Errands', 'Finding people going the same way out of GSU and splitting the fare, and errands. Hidden at launch.', false),
  ('voice_calls', 'Voice calls', 'One-to-one calls inside a chat. Hidden at launch.', false),
  ('anonymous_comments', 'Anonymous comments', 'Comments on anonymous posts. Hidden at launch.', false),
  ('anonymous_chat', 'Anonymous chat', 'Starting a one-to-one chat without names. Later.', false),
  ('sponsored_posts', 'Sponsored posts', 'Deals from local partners inside the feed. Hidden at launch.', false),
  ('partner_portal', 'Partner portal', 'The portal a business uses to build, pay for and read a deal. Hidden at launch.', false),
  ('gsu_plus', 'GSU Connect Plus', 'The paid tier: profile themes, frames, card styles, stickers, badges and 2 streak shields a month.', true),
  ('paid_tickets', 'Paid event tickets', 'Selling tickets to events. Later.', false),
  ('live_rooms', 'Live rooms', 'Audio rooms students can join. Later.', false),
  ('wrapped', 'GSU Wrapped', 'The end-of-year summary. Later.', false),
  ('campus_clash', 'Campus Clash', 'The weekly campus vote, its hot-take poll, the photo contest and the leaderboard. Later.', false),
  ('daily_drop', 'Daily Drop', 'One puzzle and one hot take a day, with your friends’ results. Later.', false),
  ('streaks_points', 'Streaks, points and badges', 'Streaks with shields, points, badges and the pictures you share outside the app. Later.', false),
  ('stickers', 'Sticker packs', 'Sticker packs in chats and comments. Later.', false),
  ('spotlight', 'Student of the week', 'The Spotlight nomination and the winner card. Later.', false),
  ('creator_tips', 'Tips for creators', 'Sending money to a student who made a Clip. Later.', false),
  ('security_captcha_enabled', 'Quick check on sign-in', 'The slide puzzle shown before signing in when an account looks automated. Off at launch.', false)
on conflict (key) do update
  set label = excluded.label,
      description = excluded.description
  where public.feature_flags.label is distinct from excluded.label
     or public.feature_flags.description is distinct from excluded.description;

-- The client needs the switches, not the audit trail. Booleans only: no keys of
-- who changed anything, and nothing about a feature's data.
create or replace function public.feature_flags_public()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(f.key, f.enabled), '{}'::jsonb)
    from public.feature_flags f;
$$;

revoke all on function public.feature_flags_public() from public;
grant execute on function public.feature_flags_public() to anon, authenticated;

-- The RPC guard. Use inside a function that must not run while its switch is off:
--   perform phase1_private.require_feature('marketplace');
create or replace function phase1_private.require_feature(p_key text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_key is null or btrim(p_key) = '' then
    raise exception 'Feature key is required' using errcode = '22023';
  end if;
  if not phase1_private.feature_enabled(p_key) then
    raise exception 'Feature "%" is currently disabled', p_key using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function phase1_private.require_feature(text) from public, anon, authenticated;

-- Anonymous comments were hidden in the client only. The composer is this one
-- function, so the switch is enforced where the row is written: with the switch
-- off, the call fails even if the interface is bypassed. Named replies go through
-- submit_post_reply and stay available, which is why this is not a table trigger.
create or replace function public.submit_anonymous_comment(p_post uuid, p_body text, p_parent uuid default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_id uuid;
  v_body text := btrim(coalesce(p_body, ''));
  v_parent uuid;
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  perform phase1_private.require_feature('anonymous_comments');
  if char_length(v_body) < 1 or char_length(v_body) > 500 then
    raise exception 'Comment must be between 1 and 500 characters';
  end if;
  -- Same message for a post that is gone and one that is out of scope.
  if not exists (select 1 from public.confessions c where c.id = p_post and c.status = 'approved')
     or not public.can_read_confession(p_post) then
    raise exception 'This post is not open for comments';
  end if;
  if p_parent is not null then
    select coalesce(c.parent_id, c.id) into v_parent
    from phase1_private.confession_comments c
    where c.id = p_parent and c.post_id = p_post and c.status = 'approved';
    if v_parent is null then raise exception 'That comment is no longer available'; end if;
  end if;
  insert into phase1_private.confession_comments (post_id, author_id, body, status, parent_id)
  values (p_post, auth.uid(), v_body, 'approved', v_parent)
  returning id into v_id;
  return v_id;
end
$function$;

revoke all on function public.submit_anonymous_comment(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.submit_anonymous_comment(uuid, text, uuid) to authenticated;

comment on function public.feature_flags_public() is
  'The switches a client may read. One call, booleans only, safe while signed out.';
comment on table public.feature_flags is
  'Every switch in src/config/features.ts. A missing row means enabled. The written list is docs/feature-switches.md.';
