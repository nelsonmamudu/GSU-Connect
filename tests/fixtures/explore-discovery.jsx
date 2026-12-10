// Production components with synthetic content and fixture-only navigation callbacks.
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/index.css';
import {ExploreView} from '../../src/components/shell/ExploreView';
import {SearchScreen} from '../../src/components/SearchScreen';
import {CreateSheet} from '../../src/components/CreateSheet';
import {AppTimestamp} from '../../src/types';
const params=new URLSearchParams(location.search);
const me={uid:'u-me',fullName:'Amina Bello Musa',role:'student',status:'approved',level:'200',department:'Environmental Management',faculty:'Science',blockedUsers:[],studyCourses:['ENV 203','CSC 205'],studySpot:'Library'};
const people=[{...me,uid:'u-ibrahim',fullName:'Ibrahim Sani',role:'class_rep',studyCourses:['CSC 205'],idNumber:'UG25/SCI/2210'},{...me,uid:'u-yusuf',fullName:'Yusuf Adamu',level:'300',studyCourses:['ENV 203']},{...me,uid:'u-fatima',fullName:'Fatima Abdullahi',department:'Law',faculty:'Law',level:'100',studyCourses:['LAW 301']},{...me,uid:'u-okafor',fullName:'Dr. Emeka Okafor',role:'lecturer',accountType:'staff',level:'Staff',studyCourses:[]}];
const stamp=AppTimestamp.fromMillis(new Date('2026-12-10T08:00:00Z').getTime());
const announcements=[{id:'notice-csc',title:'CSC 205 revision timetable',body:'Revision this Friday.',audienceKind:'department',department:me.department,authorName:'Dr. Grace Mshelia',authorId:'u-staff',createdAt:stamp,status:'approved'},{id:'pending-notice',title:'CSC private pending notice',body:'Pending',status:'pending',createdAt:stamp}];
const confessions=[{id:'post-csc',text:'CSC 205 revision notes are ready',authorName:'Ibrahim Sani',authorDepartment:me.department,postAs:'named',status:'approved',createdAt:stamp},{id:'post-private',text:'CSC department-private post',authorDepartment:'Law',audience:'dept',postAs:'named',status:'approved',createdAt:stamp},{id:'post-expired',text:'CSC expired post',postAs:'named',status:'approved',expiresAt:AppTimestamp.fromMillis(1),createdAt:stamp},{id:'post-whisper',text:'CSC anonymous whisper',postAs:'anonymous',status:'approved',createdAt:stamp},{id:'post-pending',text:'CSC pending post',postAs:'named',status:'pending',createdAt:stamp}];
const resources=[{id:'file-csc',title:'CSC 205 Past Questions',courseCode:'CSC 205',category:'Past Questions',department:me.department,approvalStatus:'approved'},{id:'file-pending',title:'CSC pending material',courseCode:'CSC 205',approvalStatus:'pending'}];
function Fixture(){
 const [user,setUser]=useState(me),[segment,setSegment]=useState(params.get('segment')||'people'),[search,setSearch]=useState(params.get('screen')==='search'),[filters,setFilters]=useState(params.has('filters')),[active,setActive]=useState(false),[create,setCreate]=useState(params.has('create')),[result,setResult]=useState(''),[picks,setPicks]=useState(0);
 const pick=action=>{setPicks(n=>n+1);if(action==='sell'||action==='ride'){setSegment(action==='sell'?'market':'rides');setSearch(false)}else setResult(action)};
 return <main className="mx-auto max-w-[760px] pb-10">
  <nav aria-label="Fixture controls" className="flex flex-wrap gap-1 px-4 pt-3"><button type="button" className="min-h-[44px] rounded-full bg-fill px-3 text-[12px] text-ink" onClick={()=>setUser({...me,uid:'u-other-account'})}>Switch fixture account</button><output aria-label="Create picks">{picks}</output></nav>
  {result&&<p role="status" aria-label="Fixture result">{result}</p>}
  <div hidden={search}>
    <header className="mb-4 flex items-center justify-between gap-3 px-4 pt-3"><div><h1 className="text-[34px] font-bold leading-tight text-ink">Explore</h1><p className="text-sm text-ink-2">People and campus discovery</p></div><div className="flex gap-1"><button type="button" aria-label="Faculty and role filters" aria-expanded={filters} data-active-filters={active} onClick={()=>setFilters(v=>!v)} className="glass min-h-[44px] min-w-[44px] rounded-full px-3 text-sm text-ink">Filters</button><button type="button" aria-label="Create" onClick={()=>setCreate(true)} className="glass grid h-11 w-11 place-items-center rounded-full text-xl text-brand">+</button></div></header>
    <div className="px-4"><ExploreView currentUser={user} approvedUsers={params.has('empty')||params.has('error')||params.has('loading')?[]:people} loading={params.has('loading')} error={params.has('error')?'Synthetic directory failure':null} onRetry={()=>setResult('Retry directory')} chats={[]} nowMs={new Date('2026-12-10T09:40:00Z').getTime()} onlineUserIds={new Set(['u-ibrahim'])} hasMore onLoadMore={()=>setResult('More directory members')} onStartDm={id=>setResult('DM '+id)} filtersOpen={filters} onFiltersOpenChange={setFilters} onActiveFiltersChange={setActive} segment={segment} onSegmentChange={setSegment} onOpenSearch={params.has('inline')?undefined:()=>setSearch(true)} onOpenStudyPartners={()=>setResult('Study partners')}/></div>
  </div>
  {search&&<SearchScreen currentUser={user} approvedUsers={people} announcements={announcements} confessions={confessions} resources={resources} chats={[]} nowMs={new Date('2026-12-10T09:40:00Z').getTime()} onlineUserIds={new Set(['u-ibrahim'])} initialQuery={params.get('q')||''} onBack={()=>setSearch(false)} onOpenNotice={id=>setResult('Notice '+id)} onOpenPost={id=>setResult('Post '+id)} onOpenLibrary={()=>setResult('Library')} onStartDm={id=>setResult('DM '+id)}/>}
  <CreateSheet open={create} onClose={()=>setCreate(false)} canPublishNotice={params.has('staff')} canBroadcastRadar={params.has('staff')} onPick={pick}/>
 </main>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
