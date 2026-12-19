-- Narrow, paginated export of the caller's own records. Never reveal other
-- anonymous authors, report targets, device tokens, message bodies or viewers.
create function public.export_own_category(p_category text,p_offset integer default 0,p_limit integer default 500)
returns setof jsonb language plpgsql stable security definer set search_path='' as $fn$
declare u uuid:=auth.uid(); n integer:=greatest(1,least(coalesce(p_limit,500),500)); o integer:=greatest(0,coalesce(p_offset,0));
begin
 if u is null or not public.is_approved() then raise exception 'Approved active session required'; end if;
 case p_category
 when 'marketplace' then return query select jsonb_build_object('title',x.title,'description',x.description,'price',x.price,'type',x.listing_type,'category',x.category,'condition',x.condition,'location',x.location,'images',x.images,'sold',x.is_sold,'created_at',x.created_at) from public.marketplace_listings x where x.seller_id=u order by x.created_at,x.id offset o limit n;
 when 'statuses' then return query select jsonb_build_object('content',x.content,'media_url',x.media_url,'background',x.bg_color,'created_at',x.created_at,'expires_at',x.expires_at) from public.statuses x where x.user_id=u order by x.created_at,x.id offset o limit n;
 when 'moments' then return query select jsonb_build_object('media_url',x.media_url,'poster_url',x.poster_url,'duration_seconds',x.duration_seconds,'status',x.status,'created_at',x.created_at,'expires_at',x.expires_at) from public.moments x where x.author_id=u order by x.created_at,x.id offset o limit n;
 when 'confessions' then return query select jsonb_build_object('content',x.content,'status',x.status,'created_at',x.created_at,'post_as',x.post_as,'media_url',x.media_url,'media_type',x.media_type,'audience',x.audience,'expires_at',x.expires_at) from public.confessions x where x.author_id=u order by x.created_at,x.id offset o limit n;
 when 'comments' then return query select jsonb_build_object('body',x.body,'status',x.status,'created_at',x.created_at) from phase1_private.confession_comments x where x.author_id=u order by x.created_at,x.id offset o limit n;
 when 'reports' then return query select jsonb_build_object('reason',x.reason,'status',x.status,'target_kind',x.target_kind,'created_at',x.created_at) from public.message_reports x where x.reporter_id=u order by x.created_at,x.id offset o limit n;
 when 'confession_votes' then return query select jsonb_build_object('confession_id',x.confession_id,'created_at',x.created_at) from public.confession_upvotes x where x.user_id=u order by x.created_at,x.confession_id offset o limit n;
 when 'poll_votes' then return query select jsonb_build_object('post_id',x.post_id,'option_index',x.option_index,'created_at',x.created_at) from public.poll_votes x where x.user_id=u order by x.created_at,x.post_id offset o limit n;
 when 'reactions' then return query select jsonb_build_object('message_id',x.id,'reaction',x.reactions->>u::text,'message_created_at',x.created_at) from public.messages x where not coalesce(x.is_deleted,false) and x.reactions ? u::text order by x.created_at,x.id offset o limit n;
 when 'notification_preferences' then return query select jsonb_build_object('push_enabled',x.push_enabled,'notices',x.notices,'chats',x.chats,'moderation',x.moderation,'mentions_replies',x.mentions_replies,'class_reminders',x.class_reminders,'study_streaks',x.study_streaks,'quiet_hours_start',x.quiet_hours_start,'quiet_hours_end',x.quiet_hours_end,'updated_at',x.updated_at) from public.notification_preferences x where x.user_id=u offset o limit n;
 when 'devices' then return query select jsonb_build_object('platform',x.platform,'enabled',x.enabled,'created_at',x.created_at,'last_seen_at',x.last_seen_at) from public.push_devices x where x.user_id=u order by x.created_at,x.token offset o limit n;
 when 'consent' then return query select c.data from (
  select jsonb_build_object('policy_version',x.policy_version,'document_hash',x.document_hash,'acceptance_type',x.acceptance_type,'accepted_at',x.accepted_at) data,x.accepted_at t,x.id::text k from phase1_private.consent_events x where x.user_id=u
  union all select jsonb_build_object('policy_version',x.policy_version,'document_hash',null,'acceptance_type','age_confirmation','accepted_at',x.age_confirmed_at,'source','legacy') ,x.age_confirmed_at,'legacy-age' from phase1_private.signup_consent x where x.user_id=u and not exists(select 1 from phase1_private.consent_events e where e.user_id=u)
  union all select jsonb_build_object('policy_version',x.policy_version,'document_hash',null,'acceptance_type','terms_privacy','accepted_at',x.terms_accepted_at,'source','legacy'),x.terms_accepted_at,'legacy-terms' from phase1_private.signup_consent x where x.user_id=u and not exists(select 1 from phase1_private.consent_events e where e.user_id=u)
 ) c order by c.t,c.k offset o limit n;
 else raise exception 'Unknown export category'; end case;
end $fn$;
revoke all on function public.export_own_category(text,integer,integer) from public,anon,authenticated;
grant execute on function public.export_own_category(text,integer,integer) to authenticated;
