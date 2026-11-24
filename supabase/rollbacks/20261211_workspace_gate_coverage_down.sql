-- Rollback for 20261211_workspace_gate_coverage.sql
-- Restores chat_invites to its previous policy set: no workspace gate.
drop policy if exists workspace_gate on public.chat_invites;
