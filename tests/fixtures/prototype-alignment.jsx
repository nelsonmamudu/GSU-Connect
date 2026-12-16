// Real production views, synthetic read-only data. No demo UI ships in the app.
import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/index.css';
import {ConfessionsView} from '../../src/components/ConfessionsView';
import {ToastProvider} from '../../src/components/system/Toast';
import {RepositoryView} from '../../src/components/RepositoryView';
import {AppTimestamp} from '../../src/types';

const me = {uid:'u-me', fullName:'Amina Bello Musa', role:'student', status:'approved', level:'200', department:'Environmental Management', faculty:'Science', blockedUsers:[]};
const departments = [{id:'env',name:'Environmental Management',faculty:'Science'}, {id:'cs',name:'Computer Science',faculty:'Science'}];
const time = AppTimestamp.now();
const posts = [
  {id:'row-1',authorName:'Ibrahim Sani',text:'The lab report template is in the Library. Please submit your completed work on Friday.',postAs:'named',category:'Campus Gist',status:'approved',upvoteCount:2,createdAt:time},
  {id:'row-2',authorName:'Yusuf Adamu',text:'A longer campus update. '.repeat(24),postAs:'named',category:'Campus Gist',status:'approved',upvoteCount:1,createdAt:time},
];
const resources = [
  {id:'r1',title:'ENV 203 Lab Manual',courseCode:'ENV 203',department:me.department,faculty:'Science',level:'200',category:'Lecture Handout',authorId:'u-me',authorName:me.fullName,downloadCount:5},
  {id:'r2',title:'CSC 205 Past Questions',courseCode:'CSC 205',department:'Computer Science',faculty:'Science',level:'200',category:'Past Questions',authorId:'u-other',authorName:'Ibrahim Sani',downloadCount:12},
].map(r=>({...r,description:'Synthetic study material',approvalStatus:'approved',authorRole:'student',fileName:r.id+'.pdf',mimeType:'application/pdf',fileSizeBytes:12000,fileData:'',createdAt:time}));

function Fixture() {
  const [section,setSection]=useState('feed');
  const [result,setResult]=useState('');
  return <>
    <nav aria-label="Fixture screens" className="flex flex-wrap gap-2 p-4">
      {['feed','whispers','library'].map(s=><button key={s} className="min-h-[44px] px-4" onClick={()=>setSection(s)}>{s}</button>)}
    </nav>
    <output aria-label="Opened post">{result}</output>
    <main className="mx-auto w-full max-w-[720px] px-4 pb-20">
      {section==='feed' && <ConfessionsView currentUser={me} authorDirectory={[me]} confessions={posts} room="named" hideScopeSwitcher onOpenPost={setResult} feedSlot={i=>i===-1?<aside data-testid="official-insert" className="rounded-[24px] bg-tint-bg p-4">Official notice stays inset</aside>:null}/>}
      {section==='whispers' && <ConfessionsView currentUser={me} confessions={[{...posts[0],id:'whisper-1',postAs:'anonymous'}]} room="anonymous" hideScopeSwitcher/>}
      {section==='library' && <RepositoryView currentUser={me} departments={departments} resources={resources}/>}
    </main>
  </>;
}
createRoot(document.getElementById('root')).render(<ToastProvider><Fixture/></ToastProvider>);
