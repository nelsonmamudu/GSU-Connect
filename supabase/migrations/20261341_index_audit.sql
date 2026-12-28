-- 20261341_index_audit.sql
--
-- Read-only audit of query shapes in src/ against the schema baseline and all
-- migrations through 20261340. Adds only indexes that cover a real filter or
-- sort order the app runs on a hot path. No existing index is duplicated and
-- nothing is dropped.
--
-- Audit source: supabase/baseline/production-schema.sql (production dump at
-- 20261240) plus every later migration in supabase/migrations. No live
-- database was queried. Migration runner sends one transaction, so plain
-- CREATE INDEX (no CONCURRENTLY).
--
-- Rollback: drop the seven indexes created below.

begin;

-- 1. Campus notices feed:
--    select * from announcements
--    where expires_at > now() order by created_at desc limit/range.
--    announcements had only its primary-key index.
create index if not exists announcements_created_at_desc_idx
  on public.announcements (created_at desc);

-- 2. Pulse feed (and trending_topics' 7-day window):
--    select ... from confessions
--    where (expires_at is null or expires_at > now())
--    order by created_at desc limit/range.
--    The only non-author index was the partial named/department one.
create index if not exists confessions_created_at_desc_idx
  on public.confessions (created_at desc);

-- 3. Review queue and admin account list:
--    entry_review_queue filters status = 'pending' and the client orders by
--    created_at asc, id asc; the admin list orders profiles by created_at desc.
--    profiles had no index on status or created_at.
create index if not exists profiles_status_created_at_idx
  on public.profiles (status, created_at);

-- 4. Approved member directory:
--    select ... from public_profiles where status = 'approved'
--    order by full_name asc limit/range (and the same for pagination).
create index if not exists profiles_status_full_name_idx
  on public.profiles (status, full_name);

-- 5. Admin moderation report list:
--    select * from message_reports order by created_at desc limit/range.
--    message_reports had only its primary-key index.
create index if not exists message_reports_created_at_desc_idx
  on public.message_reports (created_at desc);

-- 6. Moments strip:
--    select ... from moments where expires_at > now()
--    order by created_at desc limit.
--    moments had only its primary-key index.
create index if not exists moments_created_at_desc_idx
  on public.moments (created_at desc);

-- 7. Active class check-in sessions:
--    list_active_class_checkin_sessions() filters
--    lower(btrim(department)) = lower(btrim(v_profile.department)),
--    active = true and expires_at > now(), ordered by created_at desc.
--    The existing class_checkin_sessions_dept_active_idx is on the raw
--    department column, so the normalized equality cannot use it.
create index if not exists class_checkin_sessions_dept_norm_active_idx
  on public.class_checkin_sessions (lower(btrim(department)), active, expires_at desc);

commit;
