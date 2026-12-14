// Production view with synthetic schedule and a fixture-only header/callbacks.
import React, {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/index.css';
import {CalendarView} from '../../src/components/CalendarView';
import {fetchPersonalScheduleEvents} from '../../src/services/campusPhase4';
const params=new URLSearchParams(location.search);
if(params.has('dark')) document.documentElement.classList.add('dark');
const me={uid:'u-me',fullName:'Amina Bello Musa',role:params.has('admin')?'founder':params.has('staff')?'lecturer':'student',status:'approved',level:'200',department:'Environmental Management',faculty:'Science',blockedUsers:[]};
const base={description:'Bring a lab coat.',eventType:'campus_event',date:'2026-12-10',startTime:'09:00',endTime:'11:00',venue:'Block C Laboratory — Environmental Management',courseCode:'ENV 203',department:me.department,level:'200',authorId:'u-me',authorName:'Dr. Grace Mshelia',authorRole:'lecturer'};
const events=[{...base,id:'class-1',title:'Practical fieldwork and laboratory preparation'},{...base,id:'class-future',title:'Next week tutorial',date:'2026-12-17',startTime:'12:00',endTime:'13:00'},{...base,id:'other-author',title:'Wednesday lecture',date:'2026-12-09',authorId:'u-other',startTime:'14:00',endTime:'16:00'}];
function Fixture(){
 const [user,setUser]=useState(me),[nonce,setNonce]=useState(0),[personal,setPersonal]=useState([]),[result,setResult]=useState('');
 useEffect(()=>{
  let active=true;const load=()=>fetchPersonalScheduleEvents(user.uid).then(rows=>{if(active)setPersonal(rows)});load();
  window.addEventListener('gsu:personal-schedule-changed',load);
  const downgrade=()=>setUser({...me,role:'student'});window.addEventListener('fixture:downgrade',downgrade);
  return()=>{active=false;window.removeEventListener('gsu:personal-schedule-changed',load);window.removeEventListener('fixture:downgrade',downgrade)};
 },[user.uid]);
 return <main className="mx-auto min-h-screen max-w-[760px] px-4 pb-10 pt-4">
  <button className="min-h-[44px] px-3" onClick={()=>setUser({...me,uid:"u-next",fullName:"New Account"})}>Switch fixture account</button>
  <header className="mb-5 flex items-center justify-between gap-3"><div><h1 className="text-[34px] font-bold text-ink">{params.has('calendar')?'Calendar':'Timetable'}</h1><p className="text-sm text-ink-2">{me.department} · 200L</p></div><button type="button" aria-label="Add schedule entry" onClick={()=>setNonce(n=>n+1)} className="gx-press glass grid h-11 w-11 shrink-0 place-items-center rounded-full text-[26px] text-brand">+</button></header>
  {result&&<p role="status" aria-label="Navigation result">{result}</p>}
  <CalendarView mode={params.has('calendar')?'calendar':'timetable'} currentUser={user} events={params.has('empty')||params.has('error')?[]:[...events,...personal]} departments={[{id:'env',name:me.department,faculty:'Science'},{id:'law',name:'Law',faculty:'Law'}]} error={params.has('error')?'Synthetic schedule failure':null} onRetry={()=>setResult('Retry schedule')} chats={[{id:'class-chat',type:'department',department:params.has('no-class')?'Law':me.department,level:'200'}]} composeNonce={nonce} onOpenChat={id=>setResult(id)}/>
 </main>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
