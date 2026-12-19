# Lecturer radar write path (2026-12-19)

The checked-in `src`, `api`, `android`, `cloudflare`, and `supabase/functions`
contain no lecturer-radar table or RPC writer. There is no shipped client write
path to trace. The database table is `public.lecturer_radars` (baseline schema):
`id`, `chat_id`, `department`, `level`, `course_code`, `status_text`, `venue`,
`exam_time`, `updated_by`, `expires_at`, and `created_at`. Foreign keys link
`chat_id` to chats with cascade on deletion, and `updated_by` to profiles.

Migration `20261233_revoke_unused_feature_writes.sql` revoked INSERT, UPDATE,
and DELETE from authenticated and anon, leaving reads. On staging, direct table
privileges show authenticated SELECT only, and service_role has write grants;
there are no non-internal table triggers. The existing write RLS policies remain:
`radars create` requires privileged status and `updated_by = auth.uid()`;
`radars update` and `radars delete` permit admin or privileged row owner;
`elevated_management` is an additional permissive policy; `workspace_gate` is a
restrictive approved-account gate. These policies do not themselves grant table
privileges. Service-role/backend writes remain possible. The privileged account
deletion function (`20261256`) updates `updated_by` to null when removing an
account, preserving the row. Chat cascade is another database-side deletion path.
No permission was changed by this trace. Findings describe the repository and
staging snapshot, not an independent production inspection.
