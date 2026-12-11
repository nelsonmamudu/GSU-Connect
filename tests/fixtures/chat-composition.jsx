// Production composers with synthetic identities. Not an application route.
import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/index.css';
import {NewChatSheet} from '../../src/components/chats/NewChatSheet';
import {CreateGroupModal} from '../../src/components/CreateGroupModal';
import {GlassSheet} from '../../src/components/ui/Glass';
import {SheetPicker} from '../../src/components/ui/SheetPicker';

const me={uid:'u-me',fullName:'Amina Bello Musa',idNumber:'UG25/QAT/9101',role:'student',status:'approved',level:'200',department:'Environmental Management',faculty:'Science',blockedUsers:[]};
const ibrahim={...me,uid:'u-ibrahim',fullName:'Ibrahim Sani',idNumber:'UG25/SCI/2210',department:'Computer Science'};
const departments=[{id:'env',name:me.department,faculty:'Science'},{id:'cs',name:ibrahim.department,faculty:'Science'}];
function Fixture(){
  const params=new URLSearchParams(location.search);
  const [swapped,setSwapped]=useState(false);
  const user=swapped?{...me,uid:'u-other',fullName:'Other test account'}:params.has('admin')?{...me,role:'founder'}:me;
  const [sheet,setSheet]=useState(null),[query,setQuery]=useState(''),[busy,setBusy]=useState(null),[result,setResult]=useState(''),[sort,setSort]=useState('newest');
  const close=()=>{setSheet(null);setQuery('')};
  return <main className="mx-auto max-w-[720px] space-y-4 p-4">
    <h1 className="text-[24px] font-bold">Composition fixture</h1>
    <div className="flex flex-wrap gap-2">
      {['New chat','New group','Nested sheet'].map(name=><button key={name} type="button" onClick={()=>setSheet(name)} className="min-h-[44px] rounded-full bg-surface px-4 text-[16px]">{name}</button>)}
    </div>
    {params.has('account-swap') && <button type="button" className="min-h-[44px] px-4" onClick={()=>setSwapped(true)}>Switch test account</button>}
    <output aria-label="Navigation result">{result}</output>
    {sheet==='New chat' && <NewChatSheet open currentUser={user} newChatQuery={query} onQueryChange={setQuery} newChatPeople={!query || ibrahim.fullName.toLowerCase().includes(query.toLowerCase())?[ibrahim]:[]} newChatBusyUid={busy} onBusyUidChange={setBusy} canPostNotice={false} onOpenCreateGroup={()=>setSheet('New group')} onBrowsePeople={()=>setResult('People directory')} onSelectChat={id=>setResult(`Opened ${id}`)} onClose={close}/>}
    {sheet==='New group' && <CreateGroupModal presentation={params.has('page')?'page':'sheet'} currentUser={user} departments={departments} approvedUsers={[ibrahim]} onClose={close} onCreated={id=>{close();setResult(`Created ${id}`)}}/>}
    <GlassSheet open={sheet==='Nested sheet'} onClose={close} title="Composer fixture">
      <SheetPicker label="Choose sort" value={sort} onChange={setSort} options={[{value:'newest',label:'Newest'},{value:'oldest',label:'Oldest'}]}/>
      <button type="button" className="min-h-[44px] px-4" onClick={close}>Done</button>
    </GlassSheet>
  </main>
}
createRoot(document.getElementById('root')).render(<Fixture/>);
