-- Chat read state on the membership row (security review, 2026-12-12)
--
-- Typing and read receipts were published on a public broadcast topic, and the
-- payload carried the uid and the display name. Any client with the anon key
-- and a chat id could publish "Read by <lecturer>" or "<name> is typing", and
-- could watch a conversation it did not belong to.
--
-- The state now lives on the caller's own chat_members row. The row's user_id
-- is written by the session (the update policy pins user_id = auth.uid()), so
-- the actor cannot be chosen by the client. The old broadcast topic is no
-- longer used.

alter table public.chat_members
  add column if not exists last_read_at timestamp with time zone,
  add column if not exists typing_at timestamp with time zone;

comment on column public.chat_members.last_read_at is
  'Stamped by the member when they open the chat. Readers show "Read by" from this and the joined profile.';
comment on column public.chat_members.typing_at is
  'Refreshed while the member types. Readers show the indicator only while this is recent.';

-- The member list is already published to Realtime with replica identity full.
