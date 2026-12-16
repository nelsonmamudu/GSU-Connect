// Production components, synthetic data and explicitly fixture-only navigation.
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/index.css';
import {ProfileView} from '../../src/components/ProfileView';
import {SettingsView} from '../../src/components/SettingsView';
import {UserProfileModal} from '../../src/components/UserProfileModal';
import {ToastProvider} from '../../src/components/system/Toast';
import {supabase} from '../../src/lib/supabase';
import {AppTimestamp} from '../../src/types';
const q=new URLSearchParams(location.search);
if(q.has('dark')) document.documentElement.classList.add('dark');
if(q.has('session')) await supabase.auth.signInWithPassword({email:'amina.musa@gsu.edu.ng',password:'Campus123'});
const me={uid:'u-me',fullName:q.has('long')?'Abdulrahman Muhammad Sani Bello':'Amina Bello Musa',idNumber:'UG25/QAT/9101',role:q.has('admin')?'dept_admin':'student',status:'approved',level:'200',department:q.has('long')?'Environmental Management and Toxicology (Science Laboratory Technology)':'Environmental Management',faculty:'Science',blockedUsers:['u-yusuf'],studyBio:'Looking for a CSC 205 study partner. Evenings at the library.',studyCourses:['ENV 203','CSC 205'],studySpot:'Library, 2nd floor'};
const person={...me,uid:'u-ibrahim',fullName:q.has('lecturer')?'Dr. Emeka Okafor':'Ibrahim Sani',level:q.has('lecturer')?'Staff':'200',accountType:q.has('lecturer')?'staff':'student',role:q.has('lecturer')?'lecturer':'class_rep',department:'Computer Science',idNumber:'UG25/SCI/2210',phone:'08000000000',blockedUsers:[]};
const stamp=AppTimestamp.fromMillis(Date.now()-3600000);
const posts=[{id:'saved-post',text:'Revision notes for CSC 205',authorId:'u-ibrahim',authorName:'Ibrahim Sani',status:'approved',postAs:'named',createdAt:stamp}];
function Fixture(){
 const [user,setUser]=useState(me),[page,setPage]=useState(q.get('page')||'profile'),[publicOpen,setPublic]=useState(page==='public'),[result,setResult]=useState(''),[refresh,setRefresh]=useState(0),[theme,setTheme]=useState('auto');
 const updated=()=>{setRefresh(n=>n+1);setUser(u=>({...u}))};
 const navigate=tab=>setPage(tab==='settings'?'root':tab.replace('settings/',''));
 return <main className="mx-auto max-w-[760px] px-4 pb-12">
 <nav aria-label="Fixture controls" className="flex flex-wrap gap-1 py-3"><button className="min-h-[44px] rounded-full bg-fill px-3 text-[12px]" onClick={()=>setUser({...me,uid:'u-other',fullName:'New Account',studyBio:'',studySpot:''})}>Switch fixture account</button><button className="min-h-[44px] rounded-full bg-fill px-3 text-[12px]" onClick={updated}>Refresh fixture profile</button><output aria-label="Profile refreshes">{refresh}</output></nav>
 {result&&<p role="status" aria-label="Fixture result">{result}</p>}
 <header className="mb-5 flex flex-wrap items-center justify-between gap-2"><h1 className="text-[32px] font-bold capitalize text-ink">{page==='root'?'Settings':page==='public'?'People':page}</h1><button className="min-h-[44px] rounded-full bg-fill px-4" onClick={()=>setPage('root')}>Settings</button></header>
 {page==='profile'?<ProfileView currentUser={user} stats={{connections:4}} confessions={posts} onProfileUpdated={updated} onComposePost={()=>setResult('Compose post')} onAddMoment={()=>setResult('Add moment')} onOpenPost={id=>setResult('Post '+id)} onOpenStudyPartners={()=>setResult('Study partners')}/>:page==='public'?<>{publicOpen?<UserProfileModal currentUser={user} targetUser={person} onClose={()=>setPublic(false)} onMessage={()=>setResult('Message '+person.uid)}/>:<button className="min-h-[44px] rounded-full bg-fill px-4" onClick={()=>setPublic(true)}>Open contact</button>}</>:<SettingsView page={page} currentUser={user} theme={theme==='dark'?'dark':'light'} themePreference={theme} onSelectTheme={setTheme} onToggleTheme={()=>{}} onNavigate={navigate} onProfileUpdated={updated} onOpenStudyPartners={()=>setResult('Study partners')} canReview={q.has('admin')} canAccessAdmin={q.has('admin')} canPublishNotice={q.has('admin')} onOpenReview={()=>setResult('Review')} onOpenAdminPanel={()=>setResult('Admin')} onComposeNotice={()=>setResult('Notice')} onOpenNotices={()=>setResult('Notices')} approvedUsers={[person,{...person,uid:'u-yusuf',fullName:'Yusuf Adamu'}]} confessions={posts} starredMessages={[{messageId:'m1',chatId:'c1',senderName:'Yusuf Adamu',chatName:'Study group',text:'Bring your notes tomorrow'}]} onJumpToMessage={(c,m)=>setResult('Message '+c+'/'+m)} onOpenPost={id=>setResult('Post '+id)}/>}
 </main>;
}
createRoot(document.getElementById('root')).render(<ToastProvider><Fixture/></ToastProvider>);
