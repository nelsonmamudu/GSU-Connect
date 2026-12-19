-- A worker can crash after leasing without reporting failure. Expired tenth
-- leases must reach the same terminal state as ten explicit failures.
create or replace function public.claim_media_deletions(p_limit integer default 25)
returns table(id bigint, provider text, bucket text, object_key text, lease_id uuid)
language plpgsql security definer set search_path='' as $fn$
begin
 update phase1_private.media_deletion_queue q set state='dead',lease_id=null,lease_until=null,finished_at=now()
 where q.state='leased' and q.lease_until<=now() and q.attempts>=10;
 return query
 with candidates as (
   select q.id from phase1_private.media_deletion_queue q
   where ((q.state='pending' and q.next_attempt_at<=now()) or (q.state='leased' and q.lease_until<=now())) and q.attempts<10
   order by q.next_attempt_at,q.id for update skip locked limit greatest(1,least(coalesce(p_limit,25),50))
 )
 update phase1_private.media_deletion_queue q set state='leased',lease_id=gen_random_uuid(),lease_until=now()+interval '5 minutes',attempts=q.attempts+1
 from candidates c where q.id=c.id returning q.id,q.provider,q.bucket,q.object_key,q.lease_id;
end $fn$;
