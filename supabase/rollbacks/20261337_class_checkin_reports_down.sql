-- Rollback for 20261337_class_checkin_reports.sql.
--
-- Removes the three report RPCs, the private session-set helper and the class
-- row's title. The wider class_checkin_events action check is left in place on
-- purpose: it only allows one more value ('warned'), and narrowing it back would
-- fail if any warning was ever logged.

begin;

drop function if exists public.notify_class_checkin_absentees(uuid, text);
drop function if exists public.course_attendance_report(uuid);
drop function if exists public.list_my_checkin_reports(integer);
drop function if exists phase1_private.checkin_course_sessions(text, text, text);

commit;
