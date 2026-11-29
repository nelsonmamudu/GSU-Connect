-- Phase 1 baseline: all 37 row triggers in `public` (33 distinct triggers,
-- 4 of which fire on more than one event, hence 37 catalogue rows).
-- Source: pg_get_triggerdef. Statement-level and internal triggers: none; every
-- trigger here is FOR EACH ROW.
--
-- Reads and writes go through the api layer, so this list is the real
-- enforcement surface. Where a trigger function is named without a schema it
-- lives in `public`; phase1_private functions are shown qualified.

-- ---------------------------------------------------------------------------
-- announcements
-- ---------------------------------------------------------------------------
CREATE TRIGGER announcements_audience_guard BEFORE INSERT OR UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION guard_announcement_audience();
CREATE TRIGGER announcements_prepare BEFORE INSERT ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION prepare_announcement();

-- ---------------------------------------------------------------------------
-- calls
-- ---------------------------------------------------------------------------
CREATE TRIGGER calls_guard BEFORE UPDATE ON public.calls
  FOR EACH ROW EXECUTE FUNCTION guard_call_update();

-- ---------------------------------------------------------------------------
-- chat_members
-- ---------------------------------------------------------------------------
CREATE TRIGGER guard_group_capacity BEFORE INSERT ON public.chat_members
  FOR EACH ROW EXECUTE FUNCTION guard_group_capacity();

-- ---------------------------------------------------------------------------
-- chats
-- ---------------------------------------------------------------------------
CREATE TRIGGER chats_add_creator AFTER INSERT ON public.chats
  FOR EACH ROW EXECUTE FUNCTION add_creator_as_member();
CREATE TRIGGER guard_custom_group_creation BEFORE INSERT ON public.chats
  FOR EACH ROW EXECUTE FUNCTION guard_custom_group_creation();

-- ---------------------------------------------------------------------------
-- confessions
-- ---------------------------------------------------------------------------
CREATE TRIGGER confessions_guard BEFORE UPDATE ON public.confessions
  FOR EACH ROW EXECUTE FUNCTION guard_confession_update();

-- ---------------------------------------------------------------------------
-- events
-- ---------------------------------------------------------------------------
CREATE TRIGGER events_department_guard BEFORE INSERT OR UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION guard_event_department();

-- ---------------------------------------------------------------------------
-- messages
-- ---------------------------------------------------------------------------
CREATE TRIGGER messages_after_insert AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION on_message_insert();
CREATE TRIGGER messages_guard BEFORE UPDATE ON public.messages
  FOR EACH ROW EXECUTE FUNCTION guard_message_update();
CREATE TRIGGER messages_prepare BEFORE INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION prepare_message();

-- ---------------------------------------------------------------------------
-- moments
-- ---------------------------------------------------------------------------
CREATE TRIGGER moments_guard BEFORE INSERT ON public.moments
  FOR EACH ROW EXECUTE FUNCTION guard_moment_insert();

-- ---------------------------------------------------------------------------
-- polls
-- ---------------------------------------------------------------------------
CREATE TRIGGER polls_guard BEFORE UPDATE ON public.polls
  FOR EACH ROW EXECUTE FUNCTION guard_poll_update();

-- ---------------------------------------------------------------------------
-- profiles (19 triggers, the densest table in the schema)
-- ---------------------------------------------------------------------------
CREATE TRIGGER batch2_rejected_edit BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION phase1_private.guard_rejected_edit();
CREATE TRIGGER entry_changed AFTER UPDATE OF status, id_card_path, department, level ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION phase1_private.entry_changed();
CREATE TRIGGER entry_dept_changed AFTER UPDATE OF department ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION phase1_private.clear_referral();
CREATE TRIGGER entry_identity_edit AFTER UPDATE OF full_name, matric_no, staff_id ON public.profiles
  FOR EACH ROW WHEN (((new.status = 'pending'::text) AND ((old.full_name IS DISTINCT FROM new.full_name) OR (old.matric_no IS DISTINCT FROM new.matric_no) OR (old.staff_id IS DISTINCT FROM new.staff_id))))
  EXECUTE FUNCTION phase1_private.invalidate_identity_confirmation();
CREATE TRIGGER entry_invited AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION phase1_private.tag_invited_applicant();
CREATE TRIGGER entry_proof_link BEFORE UPDATE OF id_card_path ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION phase1_private.validate_proof_link();
CREATE TRIGGER phase1_invalidate AFTER UPDATE OF level, department, id_card_path, status ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION phase1_private.invalidate_confirmation();
CREATE TRIGGER phase1_suspend AFTER UPDATE OF status ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION phase1_private.revoke_suspended_sessions();
CREATE TRIGGER profiles_clear_id_card_on_approval BEFORE UPDATE OF status ON public.profiles
  FOR EACH ROW WHEN (((new.status = 'approved'::text) AND (old.status IS DISTINCT FROM 'approved'::text)))
  EXECUTE FUNCTION clear_id_card_on_approval();
CREATE TRIGGER profiles_dept_chat AFTER INSERT OR UPDATE OF status, department, level ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION ensure_dept_chat();
CREATE TRIGGER profiles_guard BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION guard_profile_update();
CREATE TRIGGER profiles_sync_cohort BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION sync_profile_cohort();
CREATE TRIGGER profiles_touch BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER protect_founder_account BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION protect_founder_account();
CREATE TRIGGER protect_owner BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION phase1_private.protect_owner();
CREATE TRIGGER record_proof_audit AFTER UPDATE OF status ON public.profiles
  FOR EACH ROW WHEN (((new.status = 'approved'::text) AND (old.status IS DISTINCT FROM 'approved'::text)))
  EXECUTE FUNCTION phase1_private.record_proof_audit();
CREATE TRIGGER staff_approval BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION phase1_private.guard_staff_approval();
CREATE TRIGGER staff_identity_change AFTER UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION phase1_private.reset_staff();
CREATE TRIGGER staff_starts_pending BEFORE INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION phase1_private.staff_starts_pending();

-- ---------------------------------------------------------------------------
-- statuses
-- ---------------------------------------------------------------------------
CREATE TRIGGER statuses_guard BEFORE UPDATE ON public.statuses
  FOR EACH ROW EXECUTE FUNCTION guard_status_update();

-- ---------------------------------------------------------------------------
-- auth.users
--
-- This is the one trigger outside the app's own schemas that the baseline must
-- reproduce, because it is what creates a profile row on signup.
-- ---------------------------------------------------------------------------
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ---------------------------------------------------------------------------
-- phase1_private
--
-- Both are statement level. notify_proof_worker uses a transition table, so it
-- fires once per insert statement regardless of row count.
-- ---------------------------------------------------------------------------
CREATE TRIGGER immutable_owner BEFORE DELETE OR UPDATE OR TRUNCATE ON phase1_private.app_owner
  FOR EACH STATEMENT EXECUTE FUNCTION phase1_private.immutable_owner();
CREATE TRIGGER notify_proof_worker AFTER INSERT ON phase1_private.proof_cleanup
  REFERENCING NEW TABLE AS inserted_jobs
  FOR EACH STATEMENT EXECUTE FUNCTION phase1_private.dispatch_proof_cleanup();

-- ---------------------------------------------------------------------------
-- Not present in production, despite existing in the repository
-- ---------------------------------------------------------------------------
-- The repository migration 20261213_id_card_path_guard.sql creates
-- guard_id_card_path and guard_id_card_path_insert along with triggers on
-- profiles. Production has neither function nor trigger: the equivalent
-- protection lives in phase1_private.validate_proof_link (entry_proof_link)
-- above, plus the private_media_path check constraint on messages. Phase 1
-- should decide which of the two implementations is canonical before either is
-- applied to staging.
--
-- The same is true of the workspace-gate and realtime-publication migrations in
-- the repository (see 11_realtime.sql and NOT-EXPORTED.md).
