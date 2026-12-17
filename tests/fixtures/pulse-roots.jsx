// Real root component; synthetic records and navigation callbacks, not shell evidence.
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/index.css';
import {PulseView} from '../../src/components/shell/PulseView';
import {ToastProvider} from '../../src/components/system/Toast';
import {AppTimestamp} from '../../src/types';
import {toggleEventRsvp} from '../../src/services/campusPhase4';
const params=new URLSearchParams(location.search);
const me={uid:'u-me',fullName:'Amina Bello Musa',role:'student',status:'approved',department:'Environmental Management',faculty:'Science',level:'200',blockedUsers:[]};
const date=AppTimestamp.fromMillis(Date.parse('2026-12-10T08:00:00Z'));
const base={category:'Campus Gist',status:'approved',createdAt:date,upvoteCount:0};
const posts=[{...base,id:'p-law',text:'A campus-wide Law update',postAs:'named',authorName:'Fatima Abdullahi',authorDepartment:'Law'},{...base,id:'p-env',text:'Environmental Management study group',postAs:'named',authorName:'Ibrahim Sani',authorDepartment:me.department},{...base,id:'w-1',category:'Confession',text:'A genuinely anonymous campus whisper',postAs:'anonymous'},{...base,id:'p-private',text:'Private Law-only update',postAs:'named',authorName:'Fatima Abdullahi',authorDepartment:'Law',audience:'dept'},{...base,id:'w-pending',text:'Pending whisper must not leak',postAs:'anonymous',status:'pending'}];
const longPost={...base,id:'p-long',text:'A long campus update about the Environmental Management field practical, the meeting point, the equipment list, the report deadline and the questions students keep asking about the rescheduled lab session. '.repeat(4),postAs:'named',authorName:'Ibrahim Sani',authorDepartment:me.department};
const feedPosts=params.has('one')?[posts[1]]:params.has('long')?[longPost,...posts]:posts;
const notice={id:'n1',title:'School-wide notice',body:'Bring your signed course form.',authorName:'Registrar',audienceKind:params.has('notice-other')?'department':'school',audienceValue:params.has('notice-other')?'Law':null,status:'approved',createdAt:date};
const event={id:'e1',title:'Wetlands seminar',eventType:'seminar',date:'2026-12-11',startTime:'14:00',endTime:'16:00',venue:'Block D Auditorium',department:me.department,authorName:'Dr. Grace Mshelia',createdAt:date};
function Fixture(){
 const [result,setResult]=useState('');
 return <main className="mx-auto max-w-[720px] px-4 pb-16 pt-4">
  {result&&<output role="status" aria-label="Fixture result">{result}</output>}
  <PulseView currentUser={me} approvedUsers={[]} chats={[]} announcements={params.has('empty')?[]:[notice]} calendarEvents={params.has('empty')?[]:[event]} confessions={params.has('empty')?[]:feedPosts} isFounder={false} hasMoreConfessions={params.has('more')} loadingMoreConfessions={false} onLoadMoreConfessions={()=>setResult('Load older')} composeIntent={null} momentAddNonce={0} onOpenChat={id=>setResult('Chat '+id)} onOpenNotice={id=>setResult('Notice '+id)} onOpenCalendar={()=>setResult('Calendar')} onExplore={()=>setResult('Explore')} onOpenPost={id=>setResult('Post '+id)} onOpenOwnProfile={()=>setResult('Profile')} onToggleRsvp={params.has('no-rsvp')?undefined:toggleEventRsvp}/>
 </main>;
}
createRoot(document.getElementById('root')).render(<ToastProvider><Fixture/></ToastProvider>);
