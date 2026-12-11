// Reference-derived synthetic messaging corpus. Only used by local QA/tests.
import {PROFILES} from './chats-list-fixture.mjs';
export const messagingEpoch = '2026-12-07T17:00:00.000Z';
const uid = id => id === 'me' ? 'u-me' : `u-${id}`;
const envelope = value => JSON.stringify({__gsu:1,...value});
export function seedReferenceMessaging(state, reference) {
  const base=PROFILES()[0];
  state.profiles=Object.entries(reference.people).filter(([,p])=>!p.official&&p.n!=='Anonymous').map(([id,p])=>({
    ...base,id:uid(id),full_name:p.n,role:({'Class Rep':'class_rep','Lecturer':'lecturer','Dept Admin':'dept_admin'})[p.role]||'student',
    department:p.dept,level:p.lvl.replace(/L$/,''),study_courses:p.courses||[],study_bio:p.bio||null,
    last_seen:p.on?messagingEpoch:null,matric_no:id==='me'?'UG25/QAT/9101':null,
    staff_id:p.lvl==='Staff'?`FIXTURE-${id}`:null,
  }));
  state.chats=[];state.chatMembers=[];state.messages=[];
  const chatIds={},messageIds={};
  for (const [i,c] of reference.chats.entries()) {
    // Self/saved messages has no equivalent authorized self-DM in the current
    // service. Record the omission; never fabricate a membership bypass.
    if(c.kind==='self')continue;
    const id=`10000000-0000-4000-8000-${String(i+1).padStart(12,'0')}`;
    chatIds[c.id]=id;
    const members=c.kind==='direct'?['me',c.who]:[...new Set(['me',...(c.members||['okafor'])])];
    const sender=(c.last||'').match(/^([^:]+):\s*/)?.[1]||'';
    state.chats.push({id,name:c.name||null,is_group:c.kind!=='direct',group_type:({class:'class',official:'faculty',group:'custom',direct:'dm'})[c.kind],
      department:c.kind==='class'?'Environmental Management':c.kind==='official'?'Science':'',level:c.kind==='class'?'200':'',
      last_message:envelope({lastMessageText:sender?c.last.slice(sender.length+1).trim():c.last||'',lastMessageSender:sender,type:c.kind==='class'?'department':c.kind==='direct'?'dm':'custom'}),
      last_message_at:`2026-12-07T${c.time==='Yesterday'?'06:44':c.id==='cls200'?'16:19':c.id==='sci'?'15:49':c.id==='fatima'?'14:01':'11:31'}:00Z`,
      created_at:'2026-12-01T08:00:00Z',created_by:'u-me'});
    for(const member of members)state.chatMembers.push({user_id:uid(member),chat_id:id,is_pinned:member==='me'&&Boolean(c.pin),unread_count:member==='me'?c.unread||0:0,joined_at:'2026-12-01T08:00:00Z'});
    for(const [index,m] of (reference.messages[c.id]||[]).entries()) {
      if(m.d)continue;
      const match=m.t.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
      const hour=match?(Number(match[1])%12)+(match[3].toUpperCase()==='PM'?12:0):9;
      const minute=match?match[2]:'41';
      const mid=`reference-${c.id}-${index}`;messageIds[`${c.id}:${index}`]=mid;
      state.messages.push({id:mid,chat_id:id,sender_id:uid(m.f),content:envelope({text:m.x||'',senderName:reference.people[m.f]?.n||'GSU Member',messageType:m.file?'document':'text',fileName:m.file?.n,fileSizeBytes:m.file?184*1024:undefined}),
        file_name:m.file?.n,media_url:m.file?'data:application/octet-stream;base64,UmVmZXJlbmNlIGZpeHR1cmU=':null,
        created_at:`2026-12-07T${String(hour).padStart(2,'0')}:${minute}:00Z`,
        starred_by:m.star?['u-me']:[],reactions:m.rx?{'u-me':m.rx}:{}});
    }
  }
  return {chatIds,messageIds,limitations:[
    'Self/saved-messages conversation is omitted: no equivalent authorized service route yet.',
    'Reference class/group subtitle member totals differ from its own short member arrays; actual app derives totals from the arrays.',
    'Fixture file contains synthetic bytes, not a real uploaded document; delivery/read/typing are not fabricated.',
    'Unread aggregation/presence and real role badges may differ from the source snapshot; no counts are patched in production.',
  ]};
}
