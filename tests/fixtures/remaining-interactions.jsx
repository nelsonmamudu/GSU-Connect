// Production views with synthetic identities; navigation controls are fixture-only.
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/index.css';
import {AnnouncementsView} from '../../src/components/AnnouncementsView';
import {LiveRadarModal} from '../../src/components/chats/LiveRadarModal';
import {BootScreen} from '../../src/components/ui/BootScreen';
import {SkeletonRows,OfflinePill} from '../../src/components/ui/DataState';
import {StateBlock} from '../../src/components/ui/StateBlock';
import {PostScreen} from '../../src/components/PostScreen';
import {ConfessionsView} from '../../src/components/ConfessionsView';
import {ToastProvider} from '../../src/components/system/Toast';
import {MomentsStrip} from '../../src/components/MomentsStrip';
import {NotificationsScreen} from '../../src/components/NotificationCentre';
import {ReviewView} from '../../src/components/ReviewView';
import {AppTimestamp} from '../../src/types';
const q=new URLSearchParams(location.search),screen=q.get('screen')||'post';
if(q.has('dark')) document.documentElement.classList.add('dark');
const me={uid:'u-me',fullName:'Amina Bello Musa',role:['review','notice-composer'].includes(screen)?'dept_admin':'student',status:'approved',level:'200',department:'Environmental Management',faculty:'Science',blockedUsers:[]};
const post={id:'post-1',authorId:'u-ibrahim',authorName:'Ibrahim Sani',authorRole:'student',text:'Where should we revise for ENV 203? Bring your lab notes on Friday.',postAs:screen==='whisper'?'anonymous':'named',status:'approved',upvoteCount:3,createdAt:AppTimestamp.fromMillis(Date.now()-3600000),...(screen==='poll'?{poll:{question:'Revision venue?',options:['Library','Science courtyard'],counts:[0,0],totalVotes:0,myVote:null,endsAt:AppTimestamp.fromMillis(Date.now()+3600000)}}:{})};
const pending={...me,uid:'u-pending',fullName:'Yusuf Adamu',role:'student',status:'pending',accountType:'student',idCardPath:'u-pending/proof.jpg',proofMethod:'document',idNumber:'UG25/QAT/9102'};
function Fixture(){const [user,setUser]=useState(me),[result,setResult]=useState(''),[count,setCount]=useState(0),[radarOpen,setRadarOpen]=useState(true),[radarStatus,setRadarStatus]=useState('lecturer_in_class'),[radarCourse,setRadarCourse]=useState('ENV 203'),[radarVenue,setRadarVenue]=useState('Block C'),[radarNote,setRadarNote]=useState(''),[radarTitle,setRadarTitle]=useState(''),[radarAt,setRadarAt]=useState('');return <>
<nav aria-label="Fixture controls" className="flex min-h-[44px] gap-3"><button className="min-h-[44px] px-4" onClick={()=>setUser({...me,uid:'u-next',fullName:'New Account'})}>Switch fixture account</button><output aria-label="Fixture result">{result}</output></nav>
<main className="mx-auto max-w-[720px] px-4 pb-10">
{['post','poll','whisper','remote'].includes(screen)&&<PostScreen currentUser={user} postId="post-1" initialPost={screen==='remote'?null:post} authorDirectory={[me]} onReplyCountChange={(_id,n)=>setCount(n)} replyCount={count}/>}
{['feed','composer','whisper-composer'].includes(screen)&&<ConfessionsView currentUser={user} authorDirectory={[me]} confessions={[post]} room={screen==='whisper-composer'?'anonymous':'named'} hideScopeSwitcher composeIntent={screen==='feed'?null:{id:'fixture',postAs:screen==='whisper-composer'?'anonymous':'named'}}/>}
{screen==='moments'&&<MomentsStrip currentUserId={user.uid} currentUser={user}/>}
{screen==='notifications'&&<NotificationsScreen user={user} onOpenLink={link=>setResult(link||'No destination')} onBack={()=>setResult('Back')} onOpenProfile={()=>setResult('Profile')}/>}
{screen==='notice-composer'&&<AnnouncementsView currentUser={user} announcements={[]} departments={[{id:'env',name:me.department,faculty:'Science'}]} composeNonce={1}/>}
{screen==='radar'&&radarOpen&&<LiveRadarModal activeChat={{id:'class-chat',type:'department'}} displayTitle="Environmental Management 200L" radarStatusDraft={radarStatus} onStatusChange={setRadarStatus} radarCourseDraft={radarCourse} onCourseChange={setRadarCourse} radarVenueDraft={radarVenue} onVenueChange={setRadarVenue} radarNoteDraft={radarNote} onNoteChange={setRadarNote} radarExamTitleDraft={radarTitle} onExamTitleChange={setRadarTitle} radarExamAtDraft={radarAt} onExamAtChange={setRadarAt} radarFormError={null} radarSaving={q.has('busy')} onSave={e=>{e.preventDefault();setResult('fixture-only save callback')}} onClear={()=>setResult('fixture-only clear callback')} onClose={()=>setRadarOpen(false)}/>}
{screen==='boot'&&<BootScreen/>}
{screen==='loading'&&<SkeletonRows label="Loading feed…" rows={3} variant="feed"/>}
{screen==='offline'&&<><StateBlock title="Saved content" body="Connect to refresh your campus feed."/><OfflinePill/></>}
{screen==='empty'&&<StateBlock title="Nothing here yet" body="New campus posts will appear here."/>}
{screen==='error'&&<StateBlock kind="error" title="Couldn’t load this" body="Check your connection and try again." actionLabel="Try again" onAction={()=>setResult('Retry requested')}/>}
{screen==='review' &&<ReviewView currentUser={user} pendingUsers={[pending]} onDecided={(uid,decision)=>setResult(uid+' '+decision)}/>}
</main></>};createRoot(document.getElementById('root')).render(<ToastProvider><Fixture/></ToastProvider>);
