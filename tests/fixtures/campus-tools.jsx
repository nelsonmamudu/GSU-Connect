// Production components. Fixture navigation/data/callbacks are not shell-route evidence.
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/index.css';
import {GpaCalculatorScreen} from '../../src/components/GpaCalculatorScreen';
import {FocusRoomScreen} from '../../src/components/FocusRoomScreen';
import {PeopleView} from '../../src/components/PeopleView';
import {RepositoryView} from '../../src/components/RepositoryView';
import {CalendarView} from '../../src/components/CalendarView';
import {toggleEventRsvp} from '../../src/services/campusPhase4';
import {AppTimestamp} from '../../src/types';
const params=new URLSearchParams(location.search);
if(params.has('dark')) document.documentElement.classList.add('dark');
const me={uid:'u-me',fullName:'Amina Bello Musa',role:'student',status:'approved',accountType:'student',level:'200',department:'Environmental Management',faculty:'Science',blockedUsers:[],studyCourses:['ENV 203','CSC 205'],studySpot:'Library, 2nd floor'};
const people=[{...me,uid:'u-ib',fullName:'Ibrahim Sani',role:'class_rep',studyCourses:['ENV 203'],studySpot:'LT2 reading room'},{...me,uid:'u-yusuf',fullName:'Yusuf Aliyu',studyCourses:['CSC 205'],studySpot:''},{...me,uid:'u-fatima',fullName:'Fatima Abdullahi',department:'Law',studyCourses:['LAW 301'],studySpot:'Law library'}];
const base={description:'Synthetic schedule',eventType:'seminar',date:'2026-12-10',startTime:'09:00',endTime:'11:00',venue:'Block C Laboratory',courseCode:'ENV 203',department:me.department,level:'200',authorId:'u-other',authorName:'Dr. Grace Mshelia',authorRole:'lecturer'};
const events=[{...base,id:'e1',title:'Wetlands and urban drainage seminar'},{...base,id:'e2',title:'Department study workshop',startTime:'12:00',endTime:'13:00',courseCode:'CSC 205'}];
const longName='ENV 203 field practical report — final corrected version with appendices and laboratory photographs.pdf';
const extraResources=[{id:'r3',title:'Hydrology field practical report',courseCode:'ENV 305',department:me.department,category:'Lab Manual',authorId:'u-other',authorName:'Musa Danjuma',fileName:longName,mimeType:'application/pdf',fileData:'data:application/pdf;base64,JVBERi0xLjQK',authorRole:'student',downloadCount:12,fileSizeBytes:2841123},{id:'r4',title:'Course outline, no extension',courseCode:'GST 201',department:'General Studies',category:'Lecture Note',authorId:'u-other',authorName:'Registry',fileName:'course-outline',mimeType:'',fileData:'data:text/plain;base64,T3V0bGluZQ==',authorRole:'admin',downloadCount:0,fileSizeBytes:1024},{id:'r5',title:'Pending past questions',courseCode:'LAW 301',department:'Law',category:'Past Questions',authorId:'u-other',authorName:'Fatima Abdullahi',fileName:'law-questions.pdf',mimeType:'application/pdf',fileData:'data:application/pdf;base64,JVBERi0xLjQK',authorRole:'student',downloadCount:0,fileSizeBytes:51200,approvalStatus:'pending'}];
const resources=[{id:'r1',title:'ENV 203 Laboratory notes',courseCode:'ENV 203',department:me.department,category:'Lecture Note',authorId:'u-me',authorName:me.fullName,fileName:'environmental-notes.txt',mimeType:'text/plain',fileData:'data:text/plain;base64,RW52aXJvbm1lbnRhbCBzdHVkeSBub3Rlcy4='},{id:'r2',title:'CSC 205 Past Questions',courseCode:'CSC 205',department:'Computer Science',category:'Past Questions',authorId:'u-other',authorName:'Ibrahim Sani',fileName:'questions.txt',mimeType:'text/plain',fileData:'data:text/plain;base64,U3ludGhldGljIHBhc3QgcXVlc3Rpb25zLg=='}].map(r=>({...r,description:'Synthetic fixture material',faculty:'Science',level:'200',approvalStatus:'approved',authorRole:'student',downloadCount:5,fileSizeBytes:26,createdAt:AppTimestamp.now()}));
const resourcesAll=[...resources,...extraResources.map(r=>({...r,description:'Synthetic fixture material',faculty:'Science',level: r.courseCode==='GST 201'?'General':'200',approvalStatus: r.approvalStatus||'approved',createdAt:AppTimestamp.now()}))];
const titles={gpa:'GPA calculator',partners:'Study partners',library:'Library',calendar:'Calendar',focus:'Focus room'};
function Fixture(){
 const [section,setSection]=useState(params.get('tool')||'gpa'),[focus,setFocus]=useState(params.get('tool')==='focus'),[nonce,setNonce]=useState(0),[result,setResult]=useState(''),[online,setOnline]=useState(true),[rsvps,setRsvps]=useState({}),[user,setUser]=useState(me);
 return <main className="mx-auto max-w-[760px] px-4 pb-10 pt-4">
  <nav aria-label="Fixture tools" className="mb-4 flex flex-wrap gap-1">{Object.keys(titles).map(key=><button type="button" key={key} onClick={()=>{setSection(key);if(key==='focus')setFocus(true)}} className="min-h-[44px] rounded-full bg-fill px-3 text-[13px] text-ink">{key}</button>)}</nav>
  <header className="mb-4 flex items-center justify-between gap-3"><div className="min-w-0"><h1 className="text-[34px] font-bold leading-tight text-ink">{titles[section]}</h1><p className="text-sm text-ink-2">Campus tools · synthetic fixture</p></div>{['gpa','library','calendar'].includes(section)&&<button type="button" aria-label="Add entry" onClick={()=>setNonce(n=>n+1)} className="glass grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl text-brand">+</button>}</header>
  {result&&<p role="status" aria-label="Fixture result">{result}</p>}
  {section==='gpa'&&<><button type="button" className="min-h-[44px] rounded-full bg-fill px-3 text-sm text-ink" onClick={()=>setUser({...me,uid:'u-other-account'})}>Switch fixture account</button><GpaCalculatorScreen userId={user.uid} userName={user.fullName} courseCodes={['ENV 203','CSC 205']} hideBackButton addCourseNonce={nonce}/></>}
  {section==='partners'&&<PeopleView currentUser={user} approvedUsers={params.has('empty')||params.has('error')||params.has('loading')?[]:people} initialSegment="study" variant="partners" loading={params.has('loading')} error={params.has('error')?'Synthetic directory failure':null} onRetry={()=>setResult('Retry people')} onStartDm={id=>setResult('DM '+id)} onlineUserIds={new Set(['u-ib'])}/>}
  {section==='library'&&<><button type="button" className="mb-3 min-h-[44px] rounded-full bg-fill px-3 text-sm text-ink" onClick={()=>setOnline(v=>!v)}>{online?'Go offline':'Go online'}</button><RepositoryView currentUser={me} resources={params.has('empty')?[]:params.has('many')?resourcesAll:resources} departments={[{id:'env',name:me.department,faculty:'Science'},{id:'cs',name:'Computer Science',faculty:'Science'}]} isOnline={online} composeNonce={nonce}/></>}
  {section==='calendar'&&<CalendarView currentUser={me} events={events.map(e=>({...e,rsvpGoing:Boolean(rsvps[e.id])}))} departments={[]} composeNonce={nonce} hasMore onLoadMore={()=>setResult('Load calendar page')} onToggleRsvp={async id=>{const going=await toggleEventRsvp(id);setRsvps(old=>({...old,[id]:going}));return going}}/>}
  {section==='focus'&&!focus&&<button type="button" className="min-h-[44px] rounded-full bg-tint-bg px-4 font-semibold text-brand" onClick={()=>setFocus(true)}>Open focus room</button>}
  {focus&&<FocusRoomScreen userId={me.uid} calendarEvents={events} streak={{current:2,longest:4,activeToday:false,activeDays:[]}} onClose={()=>{setFocus(false);setResult('Focus closed')}}/>}
 </main>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
