// Production views, synthetic data and navigation callbacks; never a product route.
import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/index.css';
import {CampusView} from '../../src/components/CampusView';
import {AnnouncementsView} from '../../src/components/AnnouncementsView';
import {AppTimestamp} from '../../src/types';
const params=new URLSearchParams(location.search);
const staff=params.has('staff');
const me={uid:'u-me',fullName:'Amina Bello Musa',role:params.has('admin')?'founder':staff?'lecturer':'student',status:'approved',level:staff?'Staff':'200',department:'Environmental Management',faculty:'Science',blockedUsers:[]};
const classChats=params.has('no-class')?[{id:'other',type:'department',department:'Law',level:'200'}]:params.has('several')?[{id:'class-chat',type:'department',department:me.department,level:me.level},{id:'class-chat-2',type:'department',department:me.department,level:me.level,name:'200L Environmental Management'},{id:'class-chat-3',type:'department',department:me.department,level:'100',name:'100L Environmental Management'}]:[{id:'class-chat',type:'department',department:me.department,level:me.level}];
// Live class check-in is server-owned now. This synthetic fixture answers only the two
// check-in RPCs so the real CampusView -> StudentCheckinPage flow can render and submit.
const liveCheckin = params.has('live');
if (liveCheckin) {
  const realFetch = globalThis.fetch.bind(globalThis);
  const nowIso = () => new Date().toISOString();
  const activeSession = {
    id: 'sess-env203', course_code: 'ENV 203', course_title: 'Practical', venue: 'Block C Laboratory',
    venue_lat: null, venue_lng: null, radius_m: 150, uses_location: false,
    department: me.department, level: me.level,
    session_date: nowIso().slice(0, 10), starts_at: nowIso(), opens_at: nowIso(),
    expires_at: new Date(Date.now() + 20 * 60 * 1000).toISOString(), status: 'open', seconds_left: 900,
    created_by: 'u-lecturer', creator_name: 'Dr. Grace Mshelia', is_creator: false,
    attendee_count: 0, expected_count: 42, my_record: null,
  };
  globalThis.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    if (url.includes('/rest/v1/rpc/list_active_class_checkin_sessions')) return json(200, [activeSession]);
    if (url.includes('/rest/v1/rpc/submit_class_checkin')) {
      const body = JSON.parse(init?.body || '{}');
      if (body.p_code !== 'ABC123') return json(400, { message: 'That code has changed. Look at the board for the new one.' });
      return json(200, {
        session_id: activeSession.id, record_id: 'rec-env203', status: 'present', flag: 'location_off',
        distance_m: null, checked_in_at: nowIso(), already_checked_in: false,
        course_code: 'ENV 203', course_title: 'Practical', venue: 'Block C Laboratory', starts_at: activeSession.starts_at,
        attendee_count: 1, expected_count: 42,
      });
    }
    if (url.includes('/rest/v1/rpc/get_my_attendance_overview')) return json(200, { courses: [] });
    return realFetch(input, init);
  };
}
const stamp=AppTimestamp.fromMillis(new Date('2026-12-10T08:00:00Z').getTime());
const departments=[{id:'env',name:me.department,faculty:'Science'}];
const notices=[
 {id:'n-school',title:'Semester registration closes on Friday',body:'Complete your semester registration before Friday at 4 PM.\n\nBring your signed course form to the department office. Keep a copy for your own records.\n\n'+ 'This synthetic notice includes the full registration instructions. '.repeat(8),scope:'School-wide',audienceKind:'school',scopeTier:'global',authorId:'u-admin',authorName:'Dr. Grace Mshelia',authorRole:'dept_admin',status:'approved',createdAt:stamp},
 {id:'n-dept',title:'ENV 203 laboratory preparation',body:'Read the safety checklist and bring a lab coat. The attached PDF contains the preparation notes.',scope:me.department,audienceKind:'department',audienceValue:me.department,scopeTier:'department',targetDepartment:me.department,authorId:'u-lecturer',authorName:'Dr. Grace Mshelia',authorRole:'lecturer',status:'approved',createdAt:stamp,mediaType:'pdf',mediaUrl:'data:application/pdf;base64,JVBERi0xLjQK'},
 {id:'n-own',title:'My pending study notice',body:'This submission is waiting for a reviewer.',scope:me.department,audienceKind:'department',scopeTier:'department',targetDepartment:me.department,authorId:'u-me',authorName:me.fullName,authorRole:'student',status:'pending',createdAt:stamp},
 {id:'n-private',title:'Another student pending notice',body:'Not visible to ordinary students.',scope:me.department,audienceKind:'department',scopeTier:'department',targetDepartment:me.department,authorId:'u-other',authorName:'Ibrahim Sani',authorRole:'student',status:'pending',createdAt:stamp},
];
const baseEvent={authorId:'u-lecturer',authorName:'Dr. Grace Mshelia',authorRole:'lecturer',scope:'Department',eventType:'campus_event',date:'2026-12-10',venue:'Block C Laboratory',approvalStatus:'approved',createdAt:stamp};
const events=[{...baseEvent,id:'class-1',title:'Practical',courseCode:'ENV 203',startTime:'10:00',endTime:'12:00'},{...baseEvent,id:'class-2',title:'Environmental policy and assessment',courseCode:'ENV 205',startTime:'14:00',endTime:'16:00'},{...baseEvent,id:'due-1',title:'Lab report deadline',eventType:'deadline',date:'2026-12-11',startTime:'16:00'}];
function Fixture(){
 const [user,setUser]=useState(me);
 const [screen,setScreen]=useState(params.has('notices')?'notices':'campus'),[result,setResult]=useState('');
 const nav=section=>setResult(section);
 return <main className="mx-auto min-h-screen w-full max-w-[760px] px-4 pb-12 pt-4">
  {params.has('accounts')&&<button type="button" onClick={()=>setUser({...me,uid:'u-next'})}>Switch Campus account</button>}
  {result&&<p role="status" aria-label="Navigation result">{result}</p>}
  {screen==='campus'?<CampusView currentUser={user} calendarEvents={params.has('empty')||params.has('loading')||params.has('error')?[]:events} loading={params.has('loading')} error={params.has('error')?'Synthetic schedule failure':null} onRetry={()=>nav('Retry schedule')} unreadNotices={2} resourceCount={4} chats={classChats} onOpenNotices={()=>setScreen('notices')} onOpenAcademics={section=>nav(section)} onOpenCalendar={()=>nav('calendar')} onBrowsePeople={()=>nav('people')} onOpenChat={id=>nav(id)} onOpenFocusRoom={()=>nav('focus')} streakDays={3}/>:<>
    <header className="mb-4"><button type="button" onClick={()=>setScreen('campus')} className="min-h-[44px] rounded-full px-3 text-brand">Back to Campus</button><h1 className="text-[34px] font-bold tracking-tight text-ink">Notice board</h1><p className="text-sm text-ink-2">For your faculty, department and level</p></header>
    <div className="flex flex-wrap"><button className="min-h-[44px] px-3" onClick={()=>setUser({...me,uid:"u-next",role:"student"})}>Switch fixture account</button><button className="min-h-[44px] px-3" onClick={()=>setUser(u=>({...u,role:"student"}))}>Remove fixture role</button></div><AnnouncementsView focusNoticeId={params.get("focus")} currentUser={user} announcements={params.has('empty')?[]:notices} departments={departments}/>
  </>}
 </main>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
