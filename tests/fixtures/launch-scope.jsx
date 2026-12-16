import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/index.css';
import {UserProfileModal} from '../../src/components/UserProfileModal';
import {ConfessionsView} from '../../src/components/ConfessionsView';
import {ToastProvider} from '../../src/components/system/Toast';

const me = {uid:'fixture-a', fullName:'Test Student', role:'student', status:'approved', level:'200', department:'Test', blockedUsers:[]};
const peer = {...me,uid:'fixture-b',fullName:'Test Classmate'};
const fixturePost = {id:'00000000-0000-4000-8000-000000000001',category:'Confession',text:'Synthetic post',status:'approved',upvoteCount:0,upvotedByMe:false};
function Fixture() {
  const [section,setSection]=useState('shell');
  const [modal,setModal]=useState(false);
  const [enabled,setEnabled]=useState(false);
  const [message,setMessage]=useState('');
  return <main>
    <nav><button onClick={()=>setSection('shell')}>Fixture shell</button><button onClick={()=>setSection('feed')}>Fixture hidden feed</button><button onClick={()=>setSection('combined')}>Fixture combined feed</button><button onClick={()=>setSection('whispers')}>Fixture whispers room</button><button onClick={()=>setSection('admin-feed')}>Fixture admin feed</button><button onClick={()=>setModal(true)}>Open fixture profile</button><button onClick={()=>setEnabled(v=>!v)}>Toggle test-only calling</button></nav>
    <output aria-label="Fixture result">{message}</output>
    {section==='feed' ? <ConfessionsView currentUser={me} confessions={[]} room="named" hideScopeSwitcher/> : section==='combined' ? <ConfessionsView currentUser={me} confessions={[]}/> : section==='whispers' ? <ConfessionsView currentUser={me} confessions={[]} room="anonymous" hideScopeSwitcher/> : section==='admin-feed' ? <ConfessionsView currentUser={{...me,role:'admin'}} confessions={[fixturePost]} room="anonymous" hideScopeSwitcher/> : null}
    {modal && <UserProfileModal currentUser={me} targetUser={peer} onClose={()=>setModal(false)} onMessage={()=>setMessage('message')} onVoiceCall={enabled?()=>setMessage('call'):undefined}/>}
  </main>;
}
createRoot(document.getElementById('root')).render(<ToastProvider><Fixture/></ToastProvider>);
