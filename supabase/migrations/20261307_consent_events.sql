-- No backfill: a historical version string is not evidence of exact bytes.
-- Populate a version/hash only after the owner verifies the published document.
create table phase1_private.policy_document_hashes (
 policy_version text primary key,
 document_hash text not null check(document_hash ~ '^[0-9a-f]{64}$')
);
create table phase1_private.consent_events (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 policy_version text not null,
 document_hash text check(document_hash is null or document_hash ~ '^[0-9a-f]{64}$'),
 acceptance_type text not null check(acceptance_type in ('age_confirmation','terms_privacy')),
 accepted_at timestamptz not null
);
alter table phase1_private.policy_document_hashes enable row level security;
alter table phase1_private.consent_events enable row level security;
revoke all on phase1_private.policy_document_hashes,phase1_private.consent_events from public,anon,authenticated;

create function phase1_private.guard_consent_event_immutable() returns trigger
language plpgsql set search_path='' as $fn$
begin
 -- A real account deletion may cascade; direct changes are not allowed.
 if tg_op='DELETE' and pg_trigger_depth()>1 then return old; end if;
 raise exception 'Consent events are append-only';
end $fn$;
create trigger consent_event_immutable before update or delete on phase1_private.consent_events
for each row execute function phase1_private.guard_consent_event_immutable();

create function phase1_private.record_signup_consent_events() returns trigger
language plpgsql security definer set search_path='' as $fn$
declare v_hash text;
begin
 -- The deleted-account sentinel is not a real person's acceptance.
 if exists(select 1 from auth.users where id=new.user_id and deleted_at is not null) then return new; end if;
 select document_hash into v_hash from phase1_private.policy_document_hashes where policy_version=new.policy_version;
 insert into phase1_private.consent_events(user_id,policy_version,document_hash,acceptance_type,accepted_at)
 values (new.user_id,new.policy_version,v_hash,'age_confirmation',new.age_confirmed_at),
        (new.user_id,new.policy_version,v_hash,'terms_privacy',new.terms_accepted_at);
 return new;
end $fn$;
revoke all on function phase1_private.record_signup_consent_events() from public,anon,authenticated;
revoke all on function phase1_private.guard_consent_event_immutable() from public,anon,authenticated;
create trigger signup_consent_events after insert on phase1_private.signup_consent
for each row execute function phase1_private.record_signup_consent_events();
