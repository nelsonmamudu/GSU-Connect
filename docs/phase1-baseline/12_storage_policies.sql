-- Phase 1 baseline: the 23 policies on storage.objects.
-- Source: pg_policies where schemaname = 'storage' and tablename = 'objects'.
--
-- These are app policies living in a Supabase-owned schema, so they have to be
-- reproduced explicitly on any new project. They are the second half of the
-- access model: RLS on storage.objects decides what a signed-in user can upload,
-- read and delete, and phase1_private.evidence() later re-reads storage.objects
-- metadata to decide whether an applicant's proof is credible.
--
-- The shape mirrors the public tables: permissive per-command policies that
-- describe who may do what, plus one RESTRICTIVE policy, workspace_storage_gate,
-- that ANDs is_approved() onto everything else. Note that id-cards is carved out
-- of the gate for pending and rejected applicants, so someone who has not been
-- approved can still upload and see their own proof document. That is the point
-- of the carve-out: verification happens before approval.

-- ---------------------------------------------------------------------------
-- avatars (public bucket, 2 MiB, image only)
-- ---------------------------------------------------------------------------
create policy "upload own avatar" on storage.objects
  for insert to authenticated
  with check (((bucket_id = 'avatars'::text) and is_approved() and ((storage.foldername(name))[1] = (( select auth.uid() as uid))::text)));

create policy "replace own avatar" on storage.objects
  for update to authenticated
  using (((bucket_id = 'avatars'::text) and ((storage.foldername(name))[1] = (( select auth.uid() as uid))::text)))
  with check (((bucket_id = 'avatars'::text) and ((storage.foldername(name))[1] = (( select auth.uid() as uid))::text)));

create policy "delete own avatar" on storage.objects
  for delete to authenticated
  using (((bucket_id = 'avatars'::text) and ((storage.foldername(name))[1] = (( select auth.uid() as uid))::text)));

-- ---------------------------------------------------------------------------
-- chat-media (public bucket, 25 MiB, image/audio/video/PDF)
-- ---------------------------------------------------------------------------
create policy "upload own chat media" on storage.objects
  for insert to authenticated
  with check (((bucket_id = 'chat-media'::text) and is_approved() and ((storage.foldername(name))[1] = (( select auth.uid() as uid))::text)));

create policy "replace own chat media" on storage.objects
  for update to authenticated
  using (((bucket_id = 'chat-media'::text) and ((storage.foldername(name))[1] = (( select auth.uid() as uid))::text)))
  with check (((bucket_id = 'chat-media'::text) and ((storage.foldername(name))[1] = (( select auth.uid() as uid))::text)));

create policy "delete own chat media" on storage.objects
  for delete to authenticated
  using (((bucket_id = 'chat-media'::text) and ((storage.foldername(name))[1] = (( select auth.uid() as uid))::text)));

-- ---------------------------------------------------------------------------
-- chat-files (private bucket, 5 MiB, documents)
--
-- The first path segment is the chat id, so storage says "can this user post to
-- this chat" before the file is even accepted.
-- ---------------------------------------------------------------------------
create policy "read chat files" on storage.objects
  for select to authenticated
  using (((bucket_id = 'chat-files'::text) and
    case
      when ((storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'::text) then can_access_chat(((storage.foldername(name))[1])::uuid)
      else false
    end));

create policy "send chat files" on storage.objects
  for insert to authenticated
  with check (((bucket_id = 'chat-files'::text) and
    case
      when ((storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'::text) then can_post_chat(((storage.foldername(name))[1])::uuid)
      else false
    end));

-- ---------------------------------------------------------------------------
-- resources (public bucket, 10 MiB)
-- ---------------------------------------------------------------------------
create policy "Public read resources" on storage.objects
  for select to public
  using ((bucket_id = 'resources'::text));

create policy "Approved users upload resources" on storage.objects
  for insert to authenticated
  with check (((bucket_id = 'resources'::text) and is_approved() and ((storage.foldername(name))[1] = (auth.uid())::text)));

create policy "Delete own or admin resources" on storage.objects
  for delete to authenticated
  using (((bucket_id = 'resources'::text) and (is_admin() or ((storage.foldername(name))[1] = (auth.uid())::text))));

-- ---------------------------------------------------------------------------
-- id-cards (private bucket, 3 MiB, image/PDF)
-- ---------------------------------------------------------------------------
create policy "upload own id card" on storage.objects
  for insert to authenticated
  with check (((bucket_id = 'id-cards'::text) and ((storage.foldername(name))[1] = (auth.uid())::text)));

create policy "replace own id card" on storage.objects
  for update to authenticated
  using (((bucket_id = 'id-cards'::text) and ((storage.foldername(name))[1] = (auth.uid())::text)))
  with check (((bucket_id = 'id-cards'::text) and ((storage.foldername(name))[1] = (auth.uid())::text)));

create policy "read own id card" on storage.objects
  for select to authenticated
  using (((bucket_id = 'id-cards'::text) and ((storage.foldername(name))[1] = (auth.uid())::text)));

create policy "approvers read id cards" on storage.objects
  for select to authenticated
  using (((bucket_id = 'id-cards'::text) and
    case
      when ((storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'::text) then can_review(((storage.foldername(name))[1])::uuid)
      else false
    end));

create policy "approvers delete id cards" on storage.objects
  for delete to authenticated
  using (((bucket_id = 'id-cards'::text) and
    case
      when ((storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'::text) then can_review(((storage.foldername(name))[1])::uuid)
      else false
    end));

create policy elevated_proof_read on storage.objects
  for select to authenticated
  using (((bucket_id = 'id-cards'::text) and elevated_workspace_access()));

-- ---------------------------------------------------------------------------
-- Cross-bucket
-- ---------------------------------------------------------------------------
create policy elevated_workspace_files on storage.objects
  for all to authenticated
  using (((bucket_id = any (array['chat-files'::text, 'chat-media'::text, 'resources'::text, 'avatars'::text])) and elevated_workspace_access()))
  with check (((bucket_id = any (array['chat-files'::text, 'chat-media'::text, 'resources'::text, 'avatars'::text])) and elevated_workspace_access()));

-- ---------------------------------------------------------------------------
-- entry_proof_*: RESTRICTIVE, so they narrow everything above rather than
-- widening it. Each one excludes id-cards from its own rule and lets the
-- dedicated id-cards policies handle that bucket.
-- ---------------------------------------------------------------------------
create policy entry_proof_insert on storage.objects
  as restrictive for insert to authenticated
  with check (((bucket_id <> 'id-cards'::text) or entry_can_upload(name)));

create policy entry_proof_read on storage.objects
  as restrictive for select to authenticated
  using (((bucket_id <> 'id-cards'::text) or elevated_workspace_access() or ((split_part(name, '/'::text, 1) = (auth.uid())::text) and active_app_session() and (exists ( select
   from profiles
  where ((profiles.id = auth.uid()) and (profiles.status = any (array['pending'::text, 'rejected'::text])))))) or
    case
      when (split_part(name, '/'::text, 1) ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'::text) then (review_proof_path((split_part(name, '/'::text, 1))::uuid) = name)
      else false
    end));

create policy entry_proof_update on storage.objects
  as restrictive for update to authenticated
  using ((bucket_id <> 'id-cards'::text))
  with check ((bucket_id <> 'id-cards'::text));

create policy entry_proof_delete on storage.objects
  as restrictive for delete to authenticated
  using ((bucket_id <> 'id-cards'::text));

-- ---------------------------------------------------------------------------
-- workspace_storage_gate: the storage equivalent of workspace_gate.
--
-- Restrictive, so it ANDs onto every permissive policy above: nothing in any
-- bucket is reachable unless the account is approved, with the single exception
-- of an unapproved applicant's own id card folder while their session is live.
-- ---------------------------------------------------------------------------
create policy workspace_storage_gate on storage.objects
  as restrictive for all to public
  using ((is_approved() or ((bucket_id = 'id-cards'::text) and (split_part(name, '/'::text, 1) = (auth.uid())::text) and active_app_session() and (exists ( select
   from profiles
  where ((profiles.id = auth.uid()) and (profiles.status = any (array['pending'::text, 'rejected'::text]))))))))
  with check ((is_approved() or ((bucket_id = 'id-cards'::text) and (split_part(name, '/'::text, 1) = (auth.uid())::text) and active_app_session() and (exists ( select
   from profiles
  where ((profiles.id = auth.uid()) and (profiles.status = any (array['pending'::text, 'rejected'::text]))))))));
