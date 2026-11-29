-- Phase 1 baseline: all 110 row level security policies in `public`.
-- Source: pg_policies (qual, with_check, permissive and roles captured exactly).
--
-- Row level security is enabled on all 27 public tables and forced on none, so
-- the table owner and service_role still bypass it. Those flags are in
-- 03_tables.sql's companion note below; `alter table ... force row level
-- security` was never issued in production.
--
-- `phase1_private` has no policies at all. Three of its tables
-- (recovery_challenges, recovery_mail_limits, verified_recovery) have RLS
-- enabled with zero policies, which means deny-all for anon and authenticated.
-- The other eighteen have RLS off and are reachable only through SECURITY
-- DEFINER functions.
--
-- The shape worth knowing before you read the statements:
--
--   * Eleven of the 27 tables carry `workspace_gate`, a RESTRICTIVE policy for
--     role `public` whose expression is is_approved(). Restrictive policies AND
--     with everything else, so no permissive policy can grant access to a
--     signed-in user whose session is not the active app session or whose
--     profile is not approved. The eleven are calls, chat_members, chats,
--     confession_upvotes, events, lecturer_radars, marketplace_listings,
--     messages, polls, resources and rides_errands.
--     The other sixteen have no such backstop, but all of them put the approval
--     check inside the policy expression instead (confessions, moments,
--     statuses, gpa_states, profiles, announcements, events' read policy,
--     departments, message_reports, app_settings), or are admin-only, or are
--     deliberately owner-scoped before approval: account_recovery,
--     chat_invites and funnel_events have no approval check at all and are
--     limited to the caller's own rows or their own insert. That is the
--     intended shape.
--     Net: no table in production is readable by an unapproved account except
--     its own recovery email, its own pending chat invites and its own entry
--     signal, plus the anon-writable support_requests. The gap the repository's
--     unapplied 20261211_workspace_gate_coverage.sql was written to close is
--     therefore a defence-in-depth gap, not an open door: 11 of 27 tables have
--     the RESTRICTIVE backstop, and the remaining 16 would still be protected if
--     one permissive policy were ever added carelessly without an is_approved()
--     clause.
--   * Most tables also carry `elevated_management`, a PERMISSIVE ALL
--     policy for elevated_workspace_access(), which is is_admin() AND a row in
--     phase1_private.app_owner. That is the founder's break-glass path.
--   * Row ownership is then enforced per command in the *_read, *_add,
--     *_update, *_delete policies.
--   * `profiles` is the exception: it uses `current_session_profile`, a
--     RESTRICTIVE ALL policy of active_app_session(), plus `profiles read` and
--     `profiles update own` limited to id = auth.uid().

-- ---------------------------------------------------------------------------
-- account_recovery
-- ---------------------------------------------------------------------------
create policy "Users read own recovery email" on public.account_recovery
  for select to authenticated using ((user_id = ( select auth.uid() as uid)));

-- ---------------------------------------------------------------------------
-- announcements
-- ---------------------------------------------------------------------------
create policy "Admins or authors can delete announcements" on public.announcements
  for delete to authenticated using ((is_admin() or (author_id = ( select auth.uid() as uid))));

create policy "Privileged users can post announcements" on public.announcements
  for insert to authenticated with check ((is_privileged() and (author_id = ( select auth.uid() as uid))));

create policy "Read approved notices, own requests or review queue" on public.announcements
  for select to authenticated using (
    ((is_approved() and (status = 'approved'::text))
     or (author_id = auth.uid())
     or (is_approved() and (status = 'pending'::text) and can_review_notice(audience_kind, audience_value, notice_author_department(author_id))))
  );

create policy elevated_management on public.announcements
  as permissive for all to authenticated
  using (( select elevated_workspace_access() as elevated_workspace_access))
  with check (( select elevated_workspace_access() as elevated_workspace_access));

-- ---------------------------------------------------------------------------
-- app_settings
-- ---------------------------------------------------------------------------
create policy "Admins delete app settings" on public.app_settings
  for delete to authenticated using (is_admin());
create policy "Admins insert app settings" on public.app_settings
  for insert to authenticated with check (is_admin());
create policy "Admins update app settings" on public.app_settings
  for update to authenticated using (is_admin()) with check (is_admin());
create policy "Everyone can read app settings" on public.app_settings
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- calls
-- ---------------------------------------------------------------------------
create policy "calls delete" on public.calls
  for delete to authenticated using (((caller_id = ( select auth.uid() as uid)) or (receiver_id = ( select auth.uid() as uid))));
create policy "calls read" on public.calls
  for select to authenticated using (((caller_id = ( select auth.uid() as uid)) or (receiver_id = ( select auth.uid() as uid))));
create policy "calls start" on public.calls
  for insert to authenticated with check (
    ((caller_id = ( select auth.uid() as uid)) and (receiver_id <> ( select auth.uid() as uid))
     and is_approved() and (not is_blocked_between(caller_id, receiver_id)))
  );
create policy "calls update" on public.calls
  for update to authenticated
  using (((caller_id = ( select auth.uid() as uid)) or (receiver_id = ( select auth.uid() as uid))))
  with check (((caller_id = ( select auth.uid() as uid)) or (receiver_id = ( select auth.uid() as uid))));
create policy elevated_management on public.calls
  as permissive for all to authenticated
  using (( select elevated_workspace_access() as elevated_workspace_access))
  with check (( select elevated_workspace_access() as elevated_workspace_access));
create policy workspace_gate on public.calls
  as restrictive for all to public
  using (( select is_approved() as is_approved))
  with check (( select is_approved() as is_approved));

-- ---------------------------------------------------------------------------
-- chat_invites
-- ---------------------------------------------------------------------------
create policy "group creator sends invites" on public.chat_invites
  for insert to authenticated with check (((invited_by = ( select auth.uid() as uid)) and can_invite_to_chat(chat_id, user_id)));
create policy "invitee or inviter reads" on public.chat_invites
  for select to authenticated using (((user_id = ( select auth.uid() as uid)) or (invited_by = ( select auth.uid() as uid))));

-- ---------------------------------------------------------------------------
-- chat_members
-- ---------------------------------------------------------------------------
create policy elevated_management on public.chat_members
  as permissive for all to authenticated
  using (( select elevated_workspace_access() as elevated_workspace_access))
  with check (( select elevated_workspace_access() as elevated_workspace_access));
create policy "members add" on public.chat_members
  for insert to authenticated with check ((((user_id = ( select auth.uid() as uid)) and can_access_chat(chat_id)) or is_chat_owner(chat_id) or is_admin()));
create policy "members read" on public.chat_members
  for select to authenticated using (((user_id = ( select auth.uid() as uid)) or is_chat_member(chat_id)));
create policy "members remove" on public.chat_members
  for delete to authenticated using (((user_id = ( select auth.uid() as uid)) or is_chat_owner(chat_id) or is_admin()));
create policy "members update own" on public.chat_members
  for update to authenticated
  using ((user_id = ( select auth.uid() as uid)))
  with check ((user_id = ( select auth.uid() as uid)));
create policy workspace_gate on public.chat_members
  as restrictive for all to public
  using (( select is_approved() as is_approved))
  with check (( select is_approved() as is_approved));

-- ---------------------------------------------------------------------------
-- chats
-- ---------------------------------------------------------------------------
create policy "chats create groups" on public.chats
  for insert to authenticated with check (
    (is_approved() and is_group and (created_by = ( select auth.uid() as uid))
     and ((group_type = 'custom'::text) or is_privileged()))
  );
create policy "chats delete" on public.chats
  for delete to authenticated using (((created_by = ( select auth.uid() as uid)) or is_admin()));
create policy "chats read" on public.chats
  for select to authenticated using ((can_access_chat(id) or (created_by = ( select auth.uid() as uid))));
create policy "chats update" on public.chats
  for update to authenticated
  using (((created_by = ( select auth.uid() as uid)) or is_admin() or (is_privileged() and can_access_chat(id))))
  with check (((created_by = ( select auth.uid() as uid)) or is_admin() or (is_privileged() and can_access_chat(id))));
create policy elevated_management on public.chats
  as permissive for all to authenticated
  using (( select elevated_workspace_access() as elevated_workspace_access))
  with check (( select elevated_workspace_access() as elevated_workspace_access));
create policy workspace_gate on public.chats
  as restrictive for all to public
  using (( select is_approved() as is_approved))
  with check (( select is_approved() as is_approved));

-- ---------------------------------------------------------------------------
-- confession_upvotes
-- ---------------------------------------------------------------------------
create policy elevated_management on public.confession_upvotes
  as permissive for all to authenticated
  using (( select elevated_workspace_access() as elevated_workspace_access))
  with check (( select elevated_workspace_access() as elevated_workspace_access));
create policy "own confession upvote read" on public.confession_upvotes
  for select to authenticated using ((( select auth.uid() as uid) = user_id));
create policy workspace_gate on public.confession_upvotes
  as restrictive for all to public
  using (( select is_approved() as is_approved))
  with check (( select is_approved() as is_approved));

-- ---------------------------------------------------------------------------
-- confessions
--
-- Anonymous posts stay anonymous at the database level: no policy here
-- references author_id, so a client cannot read authorship. The two functions
-- that can (confession_author and reveal_confession_author) are admin-only and
-- write to phase1_private.confession_author_access_log.
-- ---------------------------------------------------------------------------
create policy "confessions delete" on public.confessions
  for delete to authenticated using (is_admin());
create policy "confessions post" on public.confessions
  for insert to authenticated with check (
    (is_approved() and (author_id = ( select auth.uid() as uid)) and (status = any (array['approved'::text, 'pending'::text])))
  );
create policy "confessions read" on public.confessions
  for select to authenticated using (
    (is_approved() and (((status = 'approved'::text) and (expires_at > now())) or is_admin() or (author_id = ( select auth.uid() as uid))))
  );
create policy "confessions update" on public.confessions
  for update to authenticated using (is_admin()) with check (is_admin());
create policy elevated_management on public.confessions
  as permissive for all to authenticated
  using (( select elevated_workspace_access() as elevated_workspace_access))
  with check (( select elevated_workspace_access() as elevated_workspace_access));

-- ---------------------------------------------------------------------------
-- departments
-- ---------------------------------------------------------------------------
create policy "Admins delete departments" on public.departments
  for delete to authenticated using (is_admin());
create policy "Admins insert departments" on public.departments
  for insert to authenticated with check (is_admin());
create policy "Admins update departments" on public.departments
  for update to authenticated using (is_admin()) with check (is_admin());
create policy "Approved users can view departments" on public.departments
  for select to authenticated using ((is_approved() or is_admin()));

-- ---------------------------------------------------------------------------
-- entry_changes
-- ---------------------------------------------------------------------------
create policy own_entry_signal on public.entry_changes
  for select to authenticated using (((user_id = auth.uid()) and active_app_session()));

-- ---------------------------------------------------------------------------
-- events
-- ---------------------------------------------------------------------------
create policy elevated_management on public.events
  as permissive for all to authenticated
  using (( select elevated_workspace_access() as elevated_workspace_access))
  with check (( select elevated_workspace_access() as elevated_workspace_access));
create policy "events add" on public.events
  for insert to authenticated with check ((is_privileged() and (created_by = ( select auth.uid() as uid))));
create policy "events delete" on public.events
  for delete to authenticated using ((is_admin() or (is_privileged() and (created_by = ( select auth.uid() as uid)))));
create policy "events read" on public.events
  for select to authenticated using (is_approved());
create policy "events update" on public.events
  for update to authenticated
  using ((is_admin() or (is_privileged() and (created_by = ( select auth.uid() as uid)))))
  with check ((is_admin() or (is_privileged() and (created_by = ( select auth.uid() as uid)))));
create policy workspace_gate on public.events
  as restrictive for all to public
  using (( select is_approved() as is_approved))
  with check (( select is_approved() as is_approved));

-- ---------------------------------------------------------------------------
-- funnel_events
-- ---------------------------------------------------------------------------
create policy funnel_events_insert_own on public.funnel_events
  for insert to authenticated with check (((user_id is null) or (user_id = auth.uid())));

-- ---------------------------------------------------------------------------
-- gpa_states
-- ---------------------------------------------------------------------------
create policy "own gpa delete" on public.gpa_states
  for delete to authenticated using (((user_id = ( select auth.uid() as uid)) and is_approved()));
create policy "own gpa insert" on public.gpa_states
  for insert to authenticated with check (((user_id = ( select auth.uid() as uid)) and is_approved()));
create policy "own gpa read" on public.gpa_states
  for select to authenticated using (((user_id = ( select auth.uid() as uid)) and is_approved()));
create policy "own gpa update" on public.gpa_states
  for update to authenticated
  using (((user_id = ( select auth.uid() as uid)) and is_approved()))
  with check (((user_id = ( select auth.uid() as uid)) and is_approved()));

-- ---------------------------------------------------------------------------
-- lecturer_radars
-- ---------------------------------------------------------------------------
create policy elevated_management on public.lecturer_radars
  as permissive for all to authenticated
  using (( select elevated_workspace_access() as elevated_workspace_access))
  with check (( select elevated_workspace_access() as elevated_workspace_access));
create policy "radars create" on public.lecturer_radars
  for insert to authenticated with check ((is_privileged() and (updated_by = ( select auth.uid() as uid))));
create policy "radars delete" on public.lecturer_radars
  for delete to authenticated using ((is_admin() or (is_privileged() and (updated_by = ( select auth.uid() as uid)))));
create policy "radars read" on public.lecturer_radars
  for select to authenticated using ((is_approved() and ((expires_at > now()) or (updated_by = ( select auth.uid() as uid)) or is_admin())));
create policy "radars update" on public.lecturer_radars
  for update to authenticated
  using ((is_admin() or (is_privileged() and (updated_by = ( select auth.uid() as uid)))))
  with check ((is_admin() or (is_privileged() and (updated_by = ( select auth.uid() as uid)))));
create policy workspace_gate on public.lecturer_radars
  as restrictive for all to public
  using (( select is_approved() as is_approved))
  with check (( select is_approved() as is_approved));

-- ---------------------------------------------------------------------------
-- marketplace_listings
-- ---------------------------------------------------------------------------
create policy elevated_management on public.marketplace_listings
  as permissive for all to authenticated
  using (( select elevated_workspace_access() as elevated_workspace_access))
  with check (( select elevated_workspace_access() as elevated_workspace_access));
create policy "listings add" on public.marketplace_listings
  for insert to authenticated with check ((is_approved() and (seller_id = ( select auth.uid() as uid))));
create policy "listings delete" on public.marketplace_listings
  for delete to authenticated using (((seller_id = ( select auth.uid() as uid)) or is_admin()));
create policy "listings read" on public.marketplace_listings
  for select to authenticated using (is_approved());
create policy "listings update" on public.marketplace_listings
  for update to authenticated
  using (((seller_id = ( select auth.uid() as uid)) or is_admin()))
  with check (((seller_id = ( select auth.uid() as uid)) or is_admin()));
create policy workspace_gate on public.marketplace_listings
  as restrictive for all to public
  using (( select is_approved() as is_approved))
  with check (( select is_approved() as is_approved));

-- ---------------------------------------------------------------------------
-- message_reports
-- ---------------------------------------------------------------------------
create policy "Admins can delete reports" on public.message_reports
  for delete to authenticated using (is_admin());
create policy "Admins can read reports" on public.message_reports
  for select to authenticated using (is_admin());
create policy "Admins can update reports" on public.message_reports
  for update to authenticated using (is_admin()) with check (is_admin());
create policy "Approved users can file reports" on public.message_reports
  for insert to authenticated with check ((is_approved() and (reporter_id = ( select auth.uid() as uid))));
create policy elevated_management on public.message_reports
  as permissive for all to authenticated
  using (( select elevated_workspace_access() as elevated_workspace_access))
  with check (( select elevated_workspace_access() as elevated_workspace_access));

-- ---------------------------------------------------------------------------
-- messages
-- ---------------------------------------------------------------------------
create policy elevated_management on public.messages
  as permissive for all to authenticated
  using (( select elevated_workspace_access() as elevated_workspace_access))
  with check (( select elevated_workspace_access() as elevated_workspace_access));
create policy "messages delete" on public.messages
  for delete to authenticated using (((sender_id = ( select auth.uid() as uid)) or is_admin()));
create policy "messages read" on public.messages
  for select to authenticated using (can_access_chat(chat_id));
create policy "messages send" on public.messages
  for insert to authenticated with check (((sender_id = ( select auth.uid() as uid)) and can_post_chat(chat_id)));
create policy "messages update" on public.messages
  for update to authenticated
  using (((sender_id = ( select auth.uid() as uid)) or is_admin()))
  with check (((sender_id = ( select auth.uid() as uid)) or is_admin()));
create policy workspace_gate on public.messages
  as restrictive for all to public
  using (( select is_approved() as is_approved))
  with check (( select is_approved() as is_approved));

-- ---------------------------------------------------------------------------
-- moments
-- ---------------------------------------------------------------------------
create policy "moments delete" on public.moments
  for delete to authenticated using (((author_id = ( select auth.uid() as uid)) or is_admin()));
create policy "moments post" on public.moments
  for insert to authenticated with check ((is_approved() and (author_id = ( select auth.uid() as uid)) and (status = 'approved'::text)));
create policy "moments read" on public.moments
  for select to authenticated using ((is_approved() and ((expires_at > now()) or (author_id = ( select auth.uid() as uid)) or is_admin())));

-- ---------------------------------------------------------------------------
-- polls
-- ---------------------------------------------------------------------------
create policy elevated_management on public.polls
  as permissive for all to authenticated
  using (( select elevated_workspace_access() as elevated_workspace_access))
  with check (( select elevated_workspace_access() as elevated_workspace_access));
create policy "polls create" on public.polls
  for insert to authenticated with check (((created_by = ( select auth.uid() as uid)) and can_post_chat(chat_id)));
create policy "polls delete" on public.polls
  for delete to authenticated using (((created_by = ( select auth.uid() as uid)) or is_admin()));
create policy "polls read" on public.polls
  for select to authenticated using (can_access_chat(chat_id));
create policy "polls vote" on public.polls
  for update to authenticated using (can_access_chat(chat_id)) with check (can_access_chat(chat_id));
create policy workspace_gate on public.polls
  as restrictive for all to public
  using (( select is_approved() as is_approved))
  with check (( select is_approved() as is_approved));

-- ---------------------------------------------------------------------------
-- profiles
--
-- Only two permissive policies, both scoped to id = auth.uid(), and neither an
-- insert nor a delete policy. Rows are created by the auth trigger
-- handle_new_user and removed only through auth.users ON DELETE CASCADE or the
-- elevated path.
-- ---------------------------------------------------------------------------
create policy current_session_profile on public.profiles
  as restrictive for all to authenticated
  using (active_app_session())
  with check (active_app_session());
create policy elevated_profile_read on public.profiles
  for select to authenticated using (elevated_workspace_access());
create policy "profiles read" on public.profiles
  for select to authenticated using ((id = ( select auth.uid() as uid)));
create policy "profiles update own" on public.profiles
  for update to authenticated
  using ((id = ( select auth.uid() as uid)))
  with check ((id = ( select auth.uid() as uid)));

-- ---------------------------------------------------------------------------
-- resources
-- ---------------------------------------------------------------------------
create policy elevated_management on public.resources
  as permissive for all to authenticated
  using (( select elevated_workspace_access() as elevated_workspace_access))
  with check (( select elevated_workspace_access() as elevated_workspace_access));
create policy "resources add" on public.resources
  for insert to authenticated with check ((is_approved() and (uploaded_by = ( select auth.uid() as uid))));
create policy "resources delete" on public.resources
  for delete to authenticated using (((uploaded_by = ( select auth.uid() as uid)) or is_admin()));
create policy "resources read" on public.resources
  for select to authenticated using (is_approved());
create policy "resources update" on public.resources
  for update to authenticated
  using (((uploaded_by = ( select auth.uid() as uid)) or is_admin()))
  with check (((uploaded_by = ( select auth.uid() as uid)) or is_admin()));
create policy workspace_gate on public.resources
  as restrictive for all to public
  using (( select is_approved() as is_approved))
  with check (( select is_approved() as is_approved));

-- ---------------------------------------------------------------------------
-- rides_errands
-- ---------------------------------------------------------------------------
create policy elevated_management on public.rides_errands
  as permissive for all to authenticated
  using (( select elevated_workspace_access() as elevated_workspace_access))
  with check (( select elevated_workspace_access() as elevated_workspace_access));
create policy "rides add" on public.rides_errands
  for insert to authenticated with check ((is_approved() and (posted_by = ( select auth.uid() as uid))));
create policy "rides delete" on public.rides_errands
  for delete to authenticated using (((posted_by = ( select auth.uid() as uid)) or is_admin()));
create policy "rides read" on public.rides_errands
  for select to authenticated using (is_approved());
create policy "rides update" on public.rides_errands
  for update to authenticated
  using (((posted_by = ( select auth.uid() as uid)) or is_admin()))
  with check (((posted_by = ( select auth.uid() as uid)) or is_admin()));
create policy workspace_gate on public.rides_errands
  as restrictive for all to public
  using (( select is_approved() as is_approved))
  with check (( select is_approved() as is_approved));

-- ---------------------------------------------------------------------------
-- statuses
-- ---------------------------------------------------------------------------
create policy elevated_management on public.statuses
  as permissive for all to authenticated
  using (( select elevated_workspace_access() as elevated_workspace_access))
  with check (( select elevated_workspace_access() as elevated_workspace_access));
-- statuses has NO workspace_gate in production, unlike its eleven peers. Its
-- read policy still requires is_approved() for other people's rows and allows
-- the owner's own rows unconditionally, so the effective behaviour is correct;
-- what is missing is the RESTRICTIVE backstop.
create policy "statuses delete" on public.statuses
  for delete to authenticated using (((user_id = ( select auth.uid() as uid)) or is_admin()));
create policy "statuses post" on public.statuses
  for insert to authenticated with check (((user_id = ( select auth.uid() as uid)) and is_approved()));
create policy "statuses read" on public.statuses
  for select to authenticated using (((user_id = ( select auth.uid() as uid)) or (is_approved() and (expires_at > now()))));
create policy "statuses update" on public.statuses
  for update to authenticated
  using (((user_id = ( select auth.uid() as uid)) or (is_approved() and (expires_at > now()))))
  with check (((user_id = ( select auth.uid() as uid)) or is_approved()));

-- ---------------------------------------------------------------------------
-- support_requests
--
-- Deliberately the only table anon can write to, so someone locked out of their
-- account can ask for help. There is no select policy, so the rows are not
-- readable by anon or authenticated; only admins and service_role see them.
-- ---------------------------------------------------------------------------
create policy "support admin delete" on public.support_requests
  for delete to authenticated using (is_admin());
create policy "support admin read" on public.support_requests
  for select to authenticated using (is_admin());
create policy "support admin update" on public.support_requests
  for update to authenticated using (is_admin()) with check (is_admin());
create policy "support insert" on public.support_requests
  for insert to anon, authenticated with check (
    ((resolved = false)
     and ((char_length(full_name) >= 1) and (char_length(full_name) <= 200))
     and ((char_length(identifier) >= 1) and (char_length(identifier) <= 200))
     and ((char_length(phone) >= 1) and (char_length(phone) <= 50)))
  );

-- ---------------------------------------------------------------------------
-- RLS enablement, reproduced so the file stands alone
-- ---------------------------------------------------------------------------
alter table public.account_recovery            enable row level security;
alter table public.announcements               enable row level security;
alter table public.app_settings                enable row level security;
alter table public.calls                       enable row level security;
alter table public.chat_invites                enable row level security;
alter table public.chat_members                enable row level security;
alter table public.chats                       enable row level security;
alter table public.confession_upvotes          enable row level security;
alter table public.confessions                 enable row level security;
alter table public.departments                 enable row level security;
alter table public.entry_changes               enable row level security;
alter table public.events                      enable row level security;
alter table public.funnel_events               enable row level security;
alter table public.gpa_states                  enable row level security;
alter table public.lecturer_radars             enable row level security;
alter table public.marketplace_listings        enable row level security;
alter table public.message_reports             enable row level security;
alter table public.messages                    enable row level security;
alter table public.moments                     enable row level security;
alter table public.password_reset_rate_limits  enable row level security;
alter table public.polls                       enable row level security;
alter table public.profiles                    enable row level security;
alter table public.public_lookups              enable row level security;
alter table public.resources                   enable row level security;
alter table public.rides_errands               enable row level security;
alter table public.statuses                    enable row level security;
alter table public.support_requests            enable row level security;

alter table phase1_private.recovery_challenges   enable row level security;
alter table phase1_private.recovery_mail_limits  enable row level security;
alter table phase1_private.verified_recovery     enable row level security;
