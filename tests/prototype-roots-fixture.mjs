// Source-derived local-only records for root-screen evidence. Never a live seed.
import {seedReferenceDiscovery} from './prototype-discovery-fixture.mjs';
export const rootsEpoch='2026-12-07T09:41:00.000Z';
const envelope=meta=>JSON.stringify({__gsu:1,...meta});
export function seedReferenceRoots(state,ref){
 const corpus=seedReferenceDiscovery(state,ref);
 state.tableRows.confessions=ref.posts.filter(p=>!['notice','event'].includes(p.kind)).map((p,i)=>({id:p.id,
  content:p.text||'',post_as:p.kind==='whisper'?'anonymous':'named',status:'approved',author_name:p.kind==='whisper'?null:ref.people[p.who]?.n,
  author_department:p.kind==='whisper'?null:ref.people[p.who]?.dept||'General',
  poll_question:p.kind==='poll'?p.q:null,poll_options:p.kind==='poll'?p.opts.map(o=>o.l):null,
  created_at:new Date(Date.parse(rootsEpoch)-(i+1)*3600000).toISOString()}));
 const notice=ref.posts.find(p=>p.kind==='notice');
 state.tableRows.announcements=state.tableRows.announcements.map(n=>n.id===notice.id?{...n,audience_kind:'school',audience_value:null}:n);
 state.tableRows.events=[...ref.timetable.Mon.map((c,i)=>{
  const [kind,venue]=c[3].split(' · ');
  return {id:`source-class-${i}`,title:kind,description:envelope({eventType:'campus_event',date:'2026-12-07',startTime:c[0],endTime:c[1],courseCode:c[2],authorName:c[4],authorRole:'lecturer',level:'200'}),department:'Environmental Management',venue,
   created_by:c[4].includes('Okafor')?'u-okafor':c[4].includes('Mshelia')?'u-mshelia':null,start_time:`2026-12-07T${c[0]}:00Z`,end_time:`2026-12-07T${c[1]}:00Z`,created_at:'2026-12-01T09:00:00Z'};
 }),...ref.events.filter(e=>e.k!=='class').map((e,i)=>({id:`source-upcoming-${i}`,title:e.t,description:envelope({eventType:e.k==='due'?'deadline':e.k==='exam'?'exam':'seminar',date:`2026-12-${String(e.d).padStart(2,'0')}`,startTime:e.k==='due'?'16:00':'14:00',courseCode:'',level:'All'}),department:'Environmental Management',venue:e.m.split(' · ').at(-1),created_by:'u-mshelia',start_time:`2026-12-${String(e.d).padStart(2,'0')}T14:00:00Z`,created_at:'2026-12-01T09:00:00Z'}))];
 state.tableRows.moments=ref.moments.filter(m=>!m.add).map((m,i)=>({id:m.id,author_id:`u-${m.who}`,media_url:'/__synthetic-moment-unavailable.webm',duration_seconds:8,created_at:new Date(Date.parse(rootsEpoch)-i*60000).toISOString(),expires_at:'2026-12-08T09:41:00Z'}));
 return {...corpus,limitations:[...corpus.limitations,
  'Root clock is explicitly Monday Dec 7 at 09:41 UTC, not today. Source marks its 08:00–10:00 class done at 09:41; actual correctly shows that ongoing class with 19 minutes left instead of a false next-class countdown.',
  'Moments have source author identities but no real media equivalent: synthetic video URL is unavailable. Capture only compares the root rail, not successful playback.',
  'The source official post says School-wide while its notice detail says Faculty; root fixture uses its feed audience and does not manufacture a second notice post.',
  'Poll options/text are source-derived; live server vote/like/reply totals are not fabricated from source display counts.',
  'Source photo/file post media are simulated emoji/documents with no real asset; these remain absent, not invented successful uploads.',
  'Actual event insert position and Coming up selection derive from the current app data model and still differ from the source curated feed/list.',
 ]};
}
