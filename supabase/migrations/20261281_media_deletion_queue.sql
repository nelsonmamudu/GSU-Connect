-- Internal deletion queue foundation. This migration does not enqueue any
-- existing user content. Producers and provider worker must be reviewed and
-- enabled together; client roles never receive access to arbitrary paths.
create table phase1_private.media_deletion_queue (
  id bigint generated always as identity primary key,
  provider text not null check (provider in ('b2','supabase')),
  bucket text not null check (bucket in ('avatars','chat-media','resources','chat-files','notice-attachments','id-cards')),
  object_key text not null check (length(object_key) between 1 and 1024 and left(object_key,1) <> '/' and position(chr(92) in object_key)=0 and position('..' in object_key)=0),
  state text not null default 'pending' check (state in ('pending','leased','done','dead')),
  attempts integer not null default 0 check (attempts >= 0),
  next_attempt_at timestamptz not null default now(),
  lease_id uuid,
  lease_until timestamptz,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  unique(provider,bucket,object_key),
  check ((state='leased') = (lease_id is not null and lease_until is not null)),
  check (provider <> 'b2' or bucket in ('avatars','chat-media','resources'))
);
alter table phase1_private.media_deletion_queue enable row level security;
revoke all on phase1_private.media_deletion_queue from public, anon, authenticated;
revoke all on sequence phase1_private.media_deletion_queue_id_seq from public, anon, authenticated;
create index media_deletion_queue_ready_idx on phase1_private.media_deletion_queue(next_attempt_at,id) where state in ('pending','leased');

-- This private helper is deliberately unavailable to browser roles. Its callers
-- must establish ownership and prove the key is no longer referenced before use.
create function phase1_private.enqueue_media_deletion(p_provider text,p_bucket text,p_key text)
returns void language plpgsql security definer set search_path='' as $fn$
begin
  insert into phase1_private.media_deletion_queue(provider,bucket,object_key)
  values(p_provider,p_bucket,p_key) on conflict(provider,bucket,object_key) do nothing;
end $fn$;
revoke all on function phase1_private.enqueue_media_deletion(text,text,text) from public, anon, authenticated;

create function public.claim_media_deletions(p_limit integer default 25)
returns table(id bigint, provider text, bucket text, object_key text, lease_id uuid)
language plpgsql security definer set search_path='' as $fn$
begin
 return query
 with candidates as (
   select q.id from phase1_private.media_deletion_queue q
   where (q.state='pending' and q.next_attempt_at<=now()) or (q.state='leased' and q.lease_until<=now())
   order by q.next_attempt_at,q.id for update skip locked limit greatest(1,least(coalesce(p_limit,25),50))
 )
 update phase1_private.media_deletion_queue q set state='leased',lease_id=gen_random_uuid(),lease_until=now()+interval '5 minutes',attempts=q.attempts+1
 from candidates c where q.id=c.id
 returning q.id,q.provider,q.bucket,q.object_key,q.lease_id;
end $fn$;
revoke all on function public.claim_media_deletions(integer) from public, anon, authenticated;
grant execute on function public.claim_media_deletions(integer) to service_role;

create function public.finish_media_deletion(p_id bigint,p_lease uuid,p_success boolean)
returns boolean language plpgsql security definer set search_path='' as $fn$
declare n integer;
begin
 if p_success is null or p_lease is null then raise exception 'Invalid completion' using errcode='22023'; end if;
 update phase1_private.media_deletion_queue q
 set state=case when p_success then 'done' when q.attempts>=10 then 'dead' else 'pending' end,
     next_attempt_at=case when p_success then q.next_attempt_at else now()+make_interval(secs => least(86400,60 * power(2,least(q.attempts-1,10))::integer)) end,
     finished_at=case when p_success or q.attempts>=10 then now() else null end,
     lease_id=null,lease_until=null
 where q.id=p_id and q.state='leased' and q.lease_id=p_lease and q.lease_until>now();
 get diagnostics n=row_count; return n=1;
end $fn$;
revoke all on function public.finish_media_deletion(bigint,uuid,boolean) from public, anon, authenticated;
grant execute on function public.finish_media_deletion(bigint,uuid,boolean) to service_role;
