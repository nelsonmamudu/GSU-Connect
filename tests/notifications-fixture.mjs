import {C1} from './chats-list-fixture.mjs';
export const NOTICE_ID='00000000-0000-4000-8000-0000000000a1';
export const POST_ID='00000000-0000-4000-8000-0000000000b1';
export const notificationEpoch='2026-12-10T12:00:00.000Z';
export function seedNotifications(state, source = null, epoch = notificationEpoch) {
  const now=Date.parse(epoch), ago=min=>new Date(now-min*60000).toISOString();
  const examples=source || [
    {t:'New notice: CSC 205 moves to Lecture Hall B',s:'Dr. Emeka Okafor posted a notice for Science faculty.',u:1},
    {t:'Ibrahim Sani sent a message',s:'See you at the library at 6.',u:1},
    {t:'Halima and 12 others liked your post',s:'"Looking for a CSC 205 study partner…"',u:1},
    {t:'Your account is approved',s:'Welcome to GSU Connect. Find your classmates in Campus.',u:0},
  ];
  state.notificationRows=examples.map((n,i)=>({id:`00000000-0000-4000-8000-${String(i+1).padStart(12,'0')}`,kind:['notice','chat','system','system'][i],title:n.t,body:n.s,link:[`/?notice=${NOTICE_ID}`,`/?chat=${C1}`,`/?post=${POST_ID}`,null][i],entity_id:null,read_at:n.u?null:ago(1000),created_at:[ago(53),ago(23),ago(18),'2026-11-04T12:00:00.000Z'][i]}));
  state.notificationError=false;state.notificationDelayMs=0;state.notificationReadError=false;state.notificationReadDelayMs=0;state.notificationWrites=[];
}
