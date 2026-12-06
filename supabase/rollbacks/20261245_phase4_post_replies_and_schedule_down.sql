-- Rollback for 20261245_phase4_post_replies_and_schedule.sql
drop function if exists public.delete_personal_schedule_entry(uuid);
drop function if exists public.add_personal_schedule_entry(text, text, text, date, text, text, text);
drop function if exists public.list_personal_schedule();
drop table if exists phase1_private.personal_schedule_entries;

drop function if exists public.toggle_event_rsvp(uuid);
drop function if exists public.event_rsvp_counts(uuid[]);
drop function if exists public.my_event_rsvps();
drop table if exists phase1_private.event_rsvps;

drop function if exists public.toggle_post_reply_like(uuid);
drop function if exists public.submit_post_reply(uuid, text);
drop function if exists public.list_post_replies(uuid);
drop function if exists public.post_reply_counts(uuid[]);
drop function if exists phase1_private.named_reply_post(uuid);
drop table if exists phase1_private.post_reply_likes;
