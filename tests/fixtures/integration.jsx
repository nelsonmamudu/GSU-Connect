// Production components, synthetic data. This is not a product route.
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/index.css';
import {PostScreen} from '../../src/components/PostScreen';
import {ConfessionsView} from '../../src/components/ConfessionsView';
import {ToastProvider} from '../../src/components/system/Toast';
import {AppTimestamp} from '../../src/types';
const q=new URLSearchParams(location.search);
const me={uid:'u-me',fullName:'Amina Bello Musa',role:q.has('admin')?'faculty_admin':'student',status:'approved',department:'Environmental Management',faculty:'Science',level:'200',blockedUsers:[]};
const post={id:'00000000-0000-4000-8000-0000000000a1',authorId:'u-ibrahim',authorName:'Ibrahim Sani',category:'Campus Gist',text:'Bring your ENV 203 lab manual on Friday.',postAs:q.has('whisper')?'anonymous':'named',status:'approved',createdAt:AppTimestamp.fromMillis(Date.now()-3600000),upvoteCount:12};
const chats=[{id:'00000000-0000-4000-8000-0000000000c3',type:'dm',name:'Ibrahim Sani',isMember:true},{id:'00000000-0000-4000-8000-0000000000c5',type:'group',name:'Study group',isMember:true},{id:'not-a-member',type:'group',name:'Unavailable group',isMember:false}];
function Fixture(){const [user,setUser]=useState(me),[detail,setDetail]=useState(!q.has('feed')),[note,setNote]=useState('');return <main className="mx-auto max-w-[720px] px-4 pb-24">
<nav className="flex flex-wrap gap-2" aria-label="Fixture controls"><button className="min-h-[44px] px-3" onClick={()=>setUser({...me,uid:'u-next',fullName:'New Account'})}>Switch fixture account</button><button className="min-h-[44px] px-3" onClick={()=>setUser(u=>({...u,role:'student'}))}>Remove fixture role</button><button className="min-h-[44px] px-3" onClick={()=>setDetail(d=>!d)}>Switch fixture view</button><output>{note}</output></nav>
{detail?<PostScreen currentUser={user} postId={post.id} initialPost={post} chats={chats}/>:<ConfessionsView currentUser={user} confessions={[post]} authorDirectory={[me]} room={q.has('whisper')?'anonymous':'named'} hideScopeSwitcher chats={chats} onOpenPost={()=>setDetail(true)} onPostUpvoteChange={()=>setNote('Like confirmed')}/>}
</main>};createRoot(document.getElementById('root')).render(<ToastProvider><Fixture/></ToastProvider>);
