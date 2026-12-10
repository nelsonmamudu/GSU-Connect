-- 20261250_revoke_recovery_and_staff_rpcs.sql
--
-- CRITICAL / defence in depth. public.request_recovery_email() and
-- public.confirm_recovery_email() take the account id as an argument and never
-- compared it with auth.uid(). Their only access control was the EXECUTE grant,
-- and 20261225_anon_execute_lockdown.sql handed EXECUTE to `authenticated` on
-- every public function outside its six-name pre-auth list — undoing the
-- deliberate `revoke ... from authenticated` in 20261125_verified_recovery_email.sql.
-- Nothing between 20261226 and 20261249 revoked it again, so any signed-in
-- account could bind its own inbox as an arbitrary user's verified recovery
-- address, receive that user's reset link, and take the account over. Account
-- ids are not secret: public.public_profiles exposes them to signed-in users.
--
-- This was closed on the live project by hand; this file is the repository
-- catching up. It is written to be a no-op-if-already-applied: revoke/grant are
-- idempotent, and `create or replace` simply re-asserts the same bodies.
--
-- Two things, on purpose:
--
--   1. Revoke these by NAME, after 20261225, and do not try to out-vote the
--      blanket loop with another blanket loop. A loop that grants to
--      `authenticated` must never be the last word on a function that is not a
--      client entry point: it has already undone one deliberate revoke, and it
--      will undo the next one too. Any future blanket-grant migration has to
--      exempt this list:
--        request_recovery_email, confirm_recovery_email,
--        issue_staff_email, consume_staff_email, has_verified_recovery,
--        consume_password_reset_rate_limit, claim_review_decision_emails,
--        complete_review_decision_email, review_decision_email_stats,
--        anonymize_expired_accounts
--      (plus resolve_password_reset_recovery_email, already revoked by
--      20261248). These are called only by Edge Functions and cron, which run as
--      service_role.
--
--   2. Add the account-id check inside the functions themselves, so a stray
--      grant in the future is no longer enough to re-create the primitive. The
--      recovery-email and staff-email Edge Functions call these as service_role,
--      where auth.uid() is null, so the guard keys on the JWT role: service_role
--      passes, a signed-in caller passes only for their own id.
--
-- The same stray grant re-opened three more functions that only Edge Functions
-- call. They are revoked here for the same reason:
--   * issue_staff_email(u, mail, token) and consume_staff_email(u, token) let a
--     signed-in caller mint and then confirm a gsu.edu.ng staff address against
--     someone else's pending staff account.
--   * has_verified_recovery(u) discloses whether any account has a verified
--     recovery inbox.
--   * consume_password_reset_rate_limit(...) lets the caller choose the hashes
--     it charges, so a signed-in account could drive a named student's
--     identifier bucket to its limit from anywhere and keep it there. The
--     password-reset Edge Function calls it as service_role.
--
-- Four more were open the same way, and are just as bad as the recovery RPCs:
--   * claim_review_decision_emails(limit) returns up to 50 applicants' verified
--     recovery email, full name, identifier and decision to whoever calls it. A
--     signed-in student could read the review queue.
--   * complete_review_decision_email(claim, status, error) lets the caller mark
--     one claimed as done, which suppresses that applicant's decision email.
--   * review_decision_email_stats() is the queue's counters.
--   * anonymize_expired_accounts() is the expiry worker, invokable on demand.
-- All four are called only by the review-decision-email Edge Function or by
-- cron, both as service_role.
--
-- Two disclosure-only RPCs take an account id as well: effective_roles(p_user)
-- and actor_scope(p_user) return another account's roles and reach when handed
-- its id. They keep their client grant — RLS policies and the capability
-- predicates call them — so they get the account check instead of a revoke.
--
-- ROLLBACK: restore the pre-guard bodies from 20261125_verified_recovery_email.sql
-- and 20261125_security_hardening.sql, then
--   grant execute on function public.request_recovery_email(uuid, text, text, text) to authenticated;
--   grant execute on function public.confirm_recovery_email(uuid, text) to authenticated;
--   grant execute on function public.issue_staff_email(uuid, text, text) to authenticated;
--   grant execute on function public.consume_staff_email(uuid, text) to authenticated;
--   grant execute on function public.has_verified_recovery(uuid) to authenticated;
--   grant execute on function public.consume_password_reset_rate_limit(text, text, integer, integer, integer) to authenticated;
--   grant execute on function public.claim_review_decision_emails(integer) to authenticated;
--   grant execute on function public.complete_review_decision_email(bigint, text, text) to authenticated;
--   grant execute on function public.review_decision_email_stats() to authenticated;
--   grant execute on function public.anonymize_expired_accounts() to authenticated;
-- and restore effective_roles/actor_scope from 20261220_capability_grants.sql.
-- Do not roll back without also restoring the guards' absence deliberately: the
-- grant alone re-creates the cross-account primitive.

begin;

-- ---------------------------------------------------------------------------
-- 1. request_recovery_email — unchanged except for the account check.
-- ---------------------------------------------------------------------------
create or replace function public.request_recovery_email(u uuid, mail text, token_hash text, ip_hash text default ''::text)
returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare m text; k text; ip text;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and u is distinct from auth.uid() then
    raise exception 'You can only change your own recovery email' using errcode = '42501';
  end if;
  m := phase1_private.normalize_recovery_email(mail);
  if length(m) > 254 or m !~ '^[a-z0-9][a-z0-9._+-]*@[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$' then
    raise exception 'Invalid email address';
  end if;
  if token_hash is null or token_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'Invalid token';
  end if;
  k := phase1_private.recovery_email_key(m);
  ip := lower(btrim(coalesce(ip_hash, '')));
  if length(ip) > 64 then
    raise exception 'Invalid request';
  end if;
  perform pg_advisory_xact_lock(hashtext('recovery-global'));
  perform pg_advisory_xact_lock(hashtext('recovery-user:' || u::text));
  perform pg_advisory_xact_lock(hashtext('recovery-mail:' || k));
  delete from phase1_private.recovery_mail_limits where sent_at < now() - interval '1 day';
  if (select count(*) from phase1_private.recovery_mail_limits
        where sent_at > now() - interval '1 day') >= 100 then
    raise exception 'Verification mail limit reached';
  end if;
  if (select count(*) from phase1_private.recovery_mail_limits
        where destination = k and sent_at > now() - interval '1 day') >= 3 then
    raise exception 'Too many verification requests for this address';
  end if;
  if ip <> '' and (select count(*) from phase1_private.recovery_mail_limits l
                     where l.ip_hash = ip and l.sent_at > now() - interval '1 day') >= 20 then
    raise exception 'Too many verification requests from this network';
  end if;
  if exists(select from phase1_private.recovery_mail_limits
              where user_id = u and sent_at > now() - interval '1 minute')
     or (select count(*) from phase1_private.recovery_mail_limits
           where user_id = u and sent_at > now() - interval '1 day') >= 4 then
    raise exception 'Email request limit reached';
  end if;
  insert into phase1_private.recovery_mail_limits (user_id, destination, ip_hash) values (u, k, ip);
  update phase1_private.recovery_challenges set consumed_at = now()
    where user_id = u and consumed_at is null;
  insert into phase1_private.recovery_challenges (user_id, email, token_digest, expires_at)
    values (u, m, token_hash, now() + interval '60 minutes');
end $fn$;

-- ---------------------------------------------------------------------------
-- 2. confirm_recovery_email — unchanged except for the account check.
-- ---------------------------------------------------------------------------
create or replace function public.confirm_recovery_email(u uuid, token_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare c phase1_private.recovery_challenges; prev text; k text;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and u is distinct from auth.uid() then
    raise exception 'You can only change your own recovery email' using errcode = '42501';
  end if;
  if token_hash is null or token_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'Link invalid or expired';
  end if;
  select * into c from phase1_private.recovery_challenges
   where user_id = u and token_digest = token_hash
   for update;
  if not found or c.consumed_at is not null or c.expires_at <= now() then
    raise exception 'Link invalid or expired';
  end if;
  k := phase1_private.recovery_email_key(c.email);
  perform pg_advisory_xact_lock(hashtext('recovery-bind:' || k));
  if exists(select 1 from phase1_private.verified_recovery
              where email_key = k and user_id <> u) then
    raise exception 'Address already linked to another account';
  end if;
  select email into prev from phase1_private.verified_recovery where user_id = u;
  insert into phase1_private.verified_recovery (user_id, email, email_key, challenge_id)
    values (u, c.email, k, c.id)
    on conflict (user_id) do update
      set email = excluded.email, email_key = excluded.email_key,
          verified_at = now(), challenge_id = excluded.challenge_id;
  update phase1_private.recovery_challenges set consumed_at = now()
    where user_id = u and consumed_at is null;
  return jsonb_build_object('previous', prev, 'current', c.email);
end $fn$;

-- ---------------------------------------------------------------------------
-- 3. issue_staff_email / consume_staff_email — same defect, same class.
-- ---------------------------------------------------------------------------
create or replace function public.issue_staff_email(u uuid, mail text, token_hash text)
returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare d text;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and u is distinct from auth.uid() then
    raise exception 'You can only use your own staff email' using errcode = '42501';
  end if;
  d := phase1_private.staff_applicant(u);
  mail := lower(trim(mail));
  if mail is null or length(mail) > 120 or mail !~ '^[a-z0-9][a-z0-9._+-]*@gsu[.]edu[.]ng$' or token_hash is null or token_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'Invalid staff address';
  end if;
  if exists(select from phase1_private.staff_email where account = u and confirmed) then
    raise exception 'Staff email already confirmed';
  end if;
  perform pg_advisory_xact_lock(hashtext(mail));
  delete from phase1_private.staff_mail_limits where sent < now() - interval '1 day';
  if exists(select from phase1_private.staff_mail_limits where (account = u or address = mail) and sent > now() - interval '1 minute')
     or (select count(*) from phase1_private.staff_mail_limits where account = u) >= 4
     or (select count(*) from phase1_private.staff_mail_limits where address = mail) >= 4 then
    raise exception 'Email request limit reached';
  end if;
  insert into phase1_private.staff_mail_limits values (u, mail, now());
  insert into phase1_private.staff_email values (u, mail, d, token_hash, now() + interval '20 minutes', false)
    on conflict (account) do update
      set address = mail, department = d, digest = token_hash,
          expires = excluded.expires, confirmed = false;
end $fn$;

create or replace function public.consume_staff_email(u uuid, token_hash text)
returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare d text;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and u is distinct from auth.uid() then
    raise exception 'You can only use your own staff email' using errcode = '42501';
  end if;
  d := phase1_private.staff_applicant(u);
  update phase1_private.staff_email
     set confirmed = true, digest = null
   where account = u and department = d and digest = token_hash and not confirmed and expires > now();
  if not found then
    raise exception 'Link expired or invalid';
  end if;
  update public.profiles set status = 'pending', rejection_reason = null where id = u and status = 'rejected';
  insert into public.entry_changes values (u, clock_timestamp())
    on conflict (user_id) do update set changed_at = excluded.changed_at;
end $fn$;

-- ---------------------------------------------------------------------------
-- 4. has_verified_recovery — read-only, but it still answers for any account.
-- ---------------------------------------------------------------------------
create or replace function public.has_verified_recovery(u uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $fn$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and u is distinct from auth.uid() then
    raise exception 'You can only check your own recovery email' using errcode = '42501';
  end if;
  return exists (select 1 from phase1_private.verified_recovery where user_id = u);
end $fn$;

-- ---------------------------------------------------------------------------
-- 5. The grants. Named, explicit, and after 20261225's loop.
-- ---------------------------------------------------------------------------
revoke all on function public.request_recovery_email(uuid, text, text, text)
  from public, anon, authenticated;
revoke all on function public.confirm_recovery_email(uuid, text)
  from public, anon, authenticated;
revoke all on function public.issue_staff_email(uuid, text, text)
  from public, anon, authenticated;
revoke all on function public.consume_staff_email(uuid, text)
  from public, anon, authenticated;
revoke all on function public.has_verified_recovery(uuid)
  from public, anon, authenticated;
revoke all on function public.consume_password_reset_rate_limit(text, text, integer, integer, integer)
  from public, anon, authenticated;

grant execute on function public.request_recovery_email(uuid, text, text, text)
  to service_role;
grant execute on function public.confirm_recovery_email(uuid, text)
  to service_role;
grant execute on function public.issue_staff_email(uuid, text, text)
  to service_role;
grant execute on function public.consume_staff_email(uuid, text)
  to service_role;
grant execute on function public.has_verified_recovery(uuid)
  to service_role;
grant execute on function public.consume_password_reset_rate_limit(text, text, integer, integer, integer)
  to service_role;

-- The review-decision-email queue and the expiry worker. Same stray grant,
-- same fix: named revokes, service_role only. No body change — these were
-- correct; only their reach was wrong.
revoke all on function public.claim_review_decision_emails(integer)
  from public, anon, authenticated;
revoke all on function public.complete_review_decision_email(bigint, text, text)
  from public, anon, authenticated;
revoke all on function public.review_decision_email_stats()
  from public, anon, authenticated;
revoke all on function public.anonymize_expired_accounts()
  from public, anon, authenticated;

grant execute on function public.claim_review_decision_emails(integer)
  to service_role;
grant execute on function public.complete_review_decision_email(bigint, text, text)
  to service_role;
grant execute on function public.review_decision_email_stats()
  to service_role;
grant execute on function public.anonymize_expired_accounts()
  to service_role;

comment on function public.request_recovery_email(uuid, text, text, text) is
  'Service-role only: issues a recovery-inbox challenge. Refuses any account id other than the caller''s unless the caller is service_role.';
comment on function public.confirm_recovery_email(uuid, text) is
  'Service-role only: binds a recovery inbox. Refuses any account id other than the caller''s unless the caller is service_role.';
comment on function public.issue_staff_email(uuid, text, text) is
  'Service-role only: issues a staff-email challenge. Refuses any account id other than the caller''s unless the caller is service_role.';
comment on function public.consume_staff_email(uuid, text) is
  'Service-role only: confirms a staff email. Refuses any account id other than the caller''s unless the caller is service_role.';
comment on function public.has_verified_recovery(uuid) is
  'Service-role only: whether an account has a verified recovery inbox. Refuses any account id other than the caller''s unless the caller is service_role.';

-- ---------------------------------------------------------------------------
-- 6. effective_roles / actor_scope — disclosure only, so guard rather than
--    revoke. Both stay executable by `authenticated` because RLS policies and
--    the capability predicates call them; both refuse an account id that is not
--    the caller's unless the caller is service_role. Same shape as section 1,
--    and the same reason: a future stray grant must not be enough.
-- ---------------------------------------------------------------------------
create or replace function public.effective_roles(p_user uuid default null)
returns table (role text, scope_tier text, scope_value text, grant_id uuid, expires_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $fn$
declare
  target uuid := coalesce(p_user, (select auth.uid()));
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and target is distinct from (select auth.uid()) then
    raise exception 'You can only read your own roles' using errcode = '42501';
  end if;
  return query
  with me as (
    select p.id, p.role, p.status
      from public.profiles p
     where p.id = target
  )
  select r.role, r.scope_tier, null::text, null::uuid, null::timestamptz
    from me
    join public.capability_roles r on r.role = me.role
   where me.status = 'approved'
  union all
  select g.role, g.scope_tier,
         nullif(lower(btrim(coalesce(g.scope_value, ''))), ''),
         g.id, g.expires_at
    from me
    join public.role_grants g on g.user_id = me.id
   where me.status = 'approved'
     and g.revoked_at is null
     and (g.expires_at is null or g.expires_at > now());
end $fn$;

create or replace function public.actor_scope(p_user uuid default null)
returns table (tier text, value text)
language plpgsql
stable
security definer
set search_path = ''
as $fn$
declare
  target uuid := coalesce(p_user, (select auth.uid()));
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and target is distinct from (select auth.uid()) then
    raise exception 'You can only read your own scope' using errcode = '42501';
  end if;
  return query
  select r.scope_tier,
         case r.scope_tier
           when 'faculty' then lower(btrim(coalesce(p.faculty, '')))
           when 'department' then lower(btrim(coalesce(p.department, '')))
           when 'level' then lower(btrim(coalesce(p.level, '')))
           else null
         end
    from public.profiles p
    join public.capability_roles r on r.role = p.role
   where p.id = target
     and p.status = 'approved'
   limit 1;
end $fn$;

comment on function public.effective_roles(uuid) is
  'Stored role plus live grants. Refuses any account id other than the caller''s unless the caller is service_role.';
comment on function public.actor_scope(uuid) is
  'The actor''s own reach. Refuses any account id other than the caller''s unless the caller is service_role.';

notify pgrst, 'reload schema';

commit;
