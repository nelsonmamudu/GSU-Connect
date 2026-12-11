-- Explicit conversation reports: never fabricate a message or blame a group owner.
-- Append-only repository migration sequence; application is a separate release step.
begin;
alter table public.message_reports add column if not exists target_kind text not null default 'message';
alter table public.message_reports alter column message_id drop not null;
alter table public.message_reports alter column reported_user_id drop not null;
alter table public.message_reports add constraint message_reports_target_shape check (
  (target_kind = 'message' and message_id is not null and reported_user_id is not null)
  or (target_kind = 'member' and message_id is null and reported_user_id is not null)
  or (target_kind = 'conversation' and message_id is null and reported_user_id is null)
);

-- Cached older moderation clients must not mark a group report as if a
-- nonexistent message had been deleted or a nonexistent sender suspended.
alter table public.message_reports add constraint message_reports_resolution_target check (
  (resolution_action <> 'message_deleted' or target_kind = 'message')
  and (resolution_action <> 'user_suspended' or reported_user_id is not null)
);

-- Ordinary clients retain the message-report insert path only. Non-message
-- targets go through the RPC, which derives reporter/peer/chat snapshot itself.
drop policy if exists "Approved users can file reports" on public.message_reports;
create policy "Approved users can file reports" on public.message_reports
for insert to authenticated with check (
  public.is_approved() and reporter_id = (select auth.uid())
  and target_kind = 'message'
  and exists (select 1 from public.messages m where m.id = message_reports.message_id
    and m.chat_id = message_reports.chat_id and m.sender_id = message_reports.reported_user_id
    and public.can_access_chat(m.chat_id))
);

create or replace function public.submit_chat_safety_report(p_chat uuid, p_reason text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  room public.chats%rowtype;
  peer uuid;
  report_id uuid;
begin
  if me is null or not public.is_approved() or not public.can_access_chat(p_chat) then
    raise exception 'You cannot report this conversation.' using errcode='42501';
  end if;
  if p_reason is null or p_reason not in ('Spam or scam','Harassment or bullying','Misinformation','Inappropriate content','Something else') then
    raise exception 'Choose a report reason.' using errcode='22023';
  end if;
  select * into room from public.chats where id = p_chat for share;
  if not found then raise exception 'Conversation not found.' using errcode='22023'; end if;
  if not coalesce(room.is_group, false) then
    -- A DM report names the actual other member, not a client-supplied user id.
    if not public.is_chat_member(p_chat) then
      raise exception 'You are not a member of this direct conversation.' using errcode='42501';
    end if;
    select user_id into peer from public.chat_members where chat_id=p_chat and user_id<>me;
    if peer is null or (select count(*) from public.chat_members where chat_id=p_chat and user_id<>me) <> 1 then
      raise exception 'This direct conversation has no unique recipient.' using errcode='22023';
    end if;
  end if;
  insert into public.message_reports(chat_id,message_id,message_text,reported_user_id,reporter_id,reason,target_kind)
  values (p_chat,null,coalesce(room.name, 'Direct conversation'),peer,me,p_reason,
    case when coalesce(room.is_group,false) then 'conversation' else 'member' end)
  returning id into report_id;
  return report_id;
end;
$$;
revoke all on function public.submit_chat_safety_report(uuid,text) from public, anon;
grant execute on function public.submit_chat_safety_report(uuid,text) to authenticated;

create or replace function public.leave_custom_chat(p_chat uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); room public.chats%rowtype; removed integer;
begin
  if me is null or not public.is_approved() then
    raise exception 'An approved account is required.' using errcode='42501';
  end if;
  select * into room from public.chats where id=p_chat for update;
  if not found or not public.can_access_chat(p_chat) then
    raise exception 'Conversation not found or unavailable.' using errcode='42501';
  end if;
  -- Explicit server metadata only: never infer permission from a room name.
  if not coalesce(room.is_group,false) or room.group_type is distinct from 'custom' then
    raise exception 'This room is managed by GSU. Mute it instead.' using errcode='42501';
  end if;
  delete from public.chat_members where chat_id=p_chat and user_id=me;
  get diagnostics removed = row_count;
  if removed <> 1 then raise exception 'You are not a member of this group.' using errcode='42501'; end if;
  return true;
end;
$$;
revoke all on function public.leave_custom_chat(uuid) from public, anon;
grant execute on function public.leave_custom_chat(uuid) to authenticated;
commit;
