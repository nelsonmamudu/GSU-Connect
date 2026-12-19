-- Conservative interim model: a currently approved founder in an active app
-- session can list/review and reveal. Delegated moderator access is not widened.
-- Disclosure requires a serious reason and a transactional audit entry.
create or replace function public.list_confession_reports()
returns table(id uuid, post_id uuid, reason text, details text, status text, created_at timestamptz, report_count bigint, post_text text, post_status text)
language plpgsql stable security definer set search_path = '' as $fn$
begin
 if not coalesce(public.is_founder(),false) or not coalesce(public.active_app_session(),false) then raise exception 'Founder authorization required' using errcode='42501'; end if;
 return query select r.id,r.post_id,r.reason,r.details,r.status,r.created_at,count(*) over(partition by r.post_id),c.content,c.status from phase1_private.confession_reports r join public.confessions c on c.id=r.post_id where r.status='open' order by r.created_at desc;
end $fn$;
create or replace function public.review_confession(p_post uuid,p_decision text)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
 if not coalesce(public.is_founder(),false) or not coalesce(public.active_app_session(),false) then raise exception 'Founder authorization required' using errcode='42501'; end if;
 if p_decision is null or p_decision not in ('approve','remove') then raise exception 'Unknown decision' using errcode='22023'; end if;
 update public.confessions set status=case when p_decision='approve' then 'approved' else 'removed' end where id=p_post;
 update phase1_private.confession_reports set status='resolved' where post_id=p_post and status='open';
end $fn$;
create or replace function public.reveal_confession_author(cid uuid,safety_reason text)
returns uuid language plpgsql security definer set search_path = '' as $fn$
declare author uuid;
begin
 if not coalesce(public.is_founder(),false) or not coalesce(public.active_app_session(),false) then raise exception 'Founder authorization required' using errcode='42501'; end if;
 if safety_reason is null or safety_reason not in ('credible_threat','harassment_or_doxxing','minor_safety','other_serious_safety') then raise exception 'Select a serious safety reason' using errcode='22023'; end if;
 select c.author_id into author from public.confessions c where c.id=cid;
 if not found or author is null then return null; end if;
 insert into phase1_private.confession_author_access_log(confession_id,reviewer_id,reason) values(cid,auth.uid(),safety_reason);
 return author;
end $fn$;
create or replace function public.list_anonymous_comment_review(p_post uuid default null)
returns table(id uuid,post_id uuid,body text,status text,created_at timestamptz,open_reports bigint,report_reasons text[])
language plpgsql stable security definer set search_path = '' as $fn$
begin
 if not coalesce(public.is_founder(),false) or not coalesce(public.active_app_session(),false) then raise exception 'Founder authorization required' using errcode='42501'; end if;
 return query with reports as (select rep.comment_id,count(*) as open_reports,array_agg(distinct rep.reason) as reasons from phase1_private.confession_comment_reports rep group by rep.comment_id)
 select c.id,c.post_id,c.body,c.status,c.created_at,coalesce(reports.open_reports,0)::bigint,coalesce(reports.reasons,'{}'::text[]) from phase1_private.confession_comments c left join reports on reports.comment_id=c.id where (p_post is null or c.post_id=p_post) and (c.status<>'approved' or reports.comment_id is not null) order by c.created_at asc limit 100;
end $fn$;
create or replace function public.review_anonymous_comment(p_comment uuid,p_decision text)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
 if not coalesce(public.is_founder(),false) or not coalesce(public.active_app_session(),false) then raise exception 'Founder authorization required' using errcode='42501'; end if;
 if p_decision is null or p_decision not in ('approve','reject','remove','dismiss_reports') then raise exception 'Unknown decision' using errcode='22023'; end if;
 if p_decision='dismiss_reports' then delete from phase1_private.confession_comment_reports r where r.comment_id=p_comment; return; end if;
 update phase1_private.confession_comments c set status=case p_decision when 'approve' then 'approved' else 'rejected' end,reviewed_by=auth.uid(),reviewed_at=now() where c.id=p_comment;
 if p_decision in ('reject','remove') then delete from phase1_private.confession_comment_reports r where r.comment_id=p_comment; end if;
end $fn$;
create or replace function public.reveal_anonymous_comment_author(p_comment uuid,p_reason text)
returns uuid language plpgsql security definer set search_path = '' as $fn$
declare v_author uuid;
begin
 if not coalesce(public.is_founder(),false) or not coalesce(public.active_app_session(),false) then raise exception 'Founder authorization required' using errcode='42501'; end if;
 if p_reason is null or p_reason not in ('credible_threat','harassment_or_doxxing','minor_safety','other_serious_safety') then raise exception 'Select a serious safety reason' using errcode='22023'; end if;
 select c.author_id into v_author from phase1_private.confession_comments c where c.id=p_comment;
 if v_author is null then raise exception 'Comment not found'; end if;
 insert into phase1_private.confession_comment_reveals(comment_id,admin_id,reason) values(p_comment,auth.uid(),p_reason);
 return v_author;
end $fn$;
