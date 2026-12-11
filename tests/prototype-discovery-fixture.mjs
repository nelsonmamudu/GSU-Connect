// Reference-derived synthetic records for actual signed-in app captures only.
import {seedReferenceMessaging} from './prototype-messaging-fixture.mjs';
export function seedReferenceDiscovery(state, reference) {
  const corpus=seedReferenceMessaging(state,reference);
  const date='2026-12-05T15:49:00Z';
  state.tableRows={
    announcements:reference.notices.map((n,i)=>({id:n.id,title:n.title,body:n.body,scope:n.scope,
      audience_kind:({Faculty:'faculty',Level:'level',Dept:'department'})[n.scope]||'school',
      audience_value:n.scope==='Faculty'?'Science':n.scope==='University'?null:'Environmental Management',
      scope_tier:'school',author_id:n.by.includes('Okafor')?'u-okafor':'u-mshelia',author_name:n.by,
      author_role:n.role==='Lecturer'?'lecturer':'dept_admin',created_at:new Date(Date.parse(date)-i*3600000).toISOString(),approval_status:'approved'})),
    resources:reference.library.map(l=>({id:l.id,title:JSON.stringify({__gsu:1,title:l.t,category:({'Past questions':'Past Questions',Handouts:'Handouts'})[l.kind]||'Lecture Notes',
      fileName:l.t+'.txt',mimeType:'text/plain',fileSizeBytes:32}),file_url:'data:text/plain;base64,'+Buffer.from('Synthetic QA resource: '+l.t).toString('base64'),course_code:l.t.match(/^[A-Z]{3} \d{3}/)?.[0]||'ENV',
      uploaded_by:'u-ibrahim',department:'Environmental Management',level:'200',scope_tier:'school',approval_status:'approved',created_at:date})),
    confessions:reference.posts.map(p=>({id:p.id,content:p.text||p.title||p.q||'',post_as:p.kind==='whisper'?'anonymous':'named',status:'approved',author_name:reference.people[p.who]?.n,
      author_department:reference.people[p.who]?.dept||'General',created_at:date})),
  };
  return {...corpus,limitations:[...corpus.limitations,
    'Reference trending terms have no live analytics endpoint. The app explicitly says they are unavailable; no popularity or account history is fabricated.',
    'Notices/posts/resources share source titles/text but use actual application schemas; dates, file types/sizes, scope labels and visibility metadata may differ.',
    'File bytes are explicitly synthetic text resources, not the source’s pretend PDF/DOCX downloads.',
    'Explore buddy ranking uses real shared courses; the source’s curated sample order and presence counters are not production truth.',
  ]};
}
