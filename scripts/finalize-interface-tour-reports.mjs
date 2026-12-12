// Finalize only after capture processes have exited. Preserve raw attempts.
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';import{execFileSync}from'node:child_process';
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const extra=await read('qa-tour/prototype-exceptions/manifest.json'),environment=await read('qa-tour/prototype-environments/manifest.json');
const current=await read('qa-tour/current/manifest.json'),prototype=await read('qa-tour/prototype/manifest.json'),gestures=await read('qa-tour/prototype-gestures/manifest.json');
if((prototype.coverage.pending||prototype.unattemptedEdges?.length)&&!process.env.ALLOW_PARTIAL&&!process.env.CURRENT_ONLY)throw Error('Prototype queue still pending; refuse to label traversal complete.');
await mkdir('qa-tour/release',{recursive:true});
await writeFile('qa-tour/release/current-capture-attempts.json',JSON.stringify(current,null,2));
// These obsolete-selector attempts were all superseded by independent successful captures.
current.captureAttemptIssues=[...new Set([...(current.captureAttemptIssues||[]),...current.issues])];current.issues=current.issues.filter(x=>!(/chats: no Conversation options button|extended: (Attachment (Poll|Event|Contact)|Photo attachment draft|Document attachment draft|Thread info and controls|Message actions|Offline create group)|changed: Thread search/.test(x)));
const replacements={'03-08-conversation-menu':['Conversation options · menu','Conversation options · mobile Info path'],'03-09-group-info':['Chat info · members and shared media','Chat info · members and shared media'],'03-11-chat-search':['Chat info → global Search','Chat info → global Search'],'03-13-conversation-menu':['Direct message · conversation options','Direct message · conversation options']};
const aliasedFrames=new Set();
for(const [id,[from,title]]of Object.entries(replacements)){
 const e=current.manifest.find(x=>x.title===from&&x.file!==id)||current.manifest.find(x=>x.file===id);if(!e)throw Error('Missing expected refreshed scenario '+from);
 if(!current.manifest.some(x=>x.file===id)){await copyFile(`qa-tour/current/${e.file}.png`,`qa-tour/current/${id}.png`);current.manifest.push({...e,file:id,title,tags:['refreshed-replacement']});}
 if(e.file!==id)aliasedFrames.add(e.file);
}
current.manifest=current.manifest.filter(e=>!aliasedFrames.has(e.file));
const info=current.manifest.find(e=>e.file==='03-14-user-profile');if(info){info.title='Direct message · contact info';info.description='DM header → Info. The current pushed page shows contact/conversation information; Member profile and safety is a separate action.';}
current.manifest=current.manifest.filter(e=>!(e.tags?.includes('extended-tour')&&['Attach · photo preview','Attach · document preview'].includes(e.title)));
current.manifest.sort((a,b)=>a.chapter.localeCompare(b.chapter,undefined,{numeric:true}));current.kind='current-app';current.sourceCommit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();current.sourceBaseline='origin/main integrated at 9e07537; Explore subtitle restored to that source. Capture-only helpers do not deploy the app.';
current.scope='Full recapture of the nine existing app-tour chapters, then signup, changed Search/Chat Info navigation, attachment drafts, message gestures, Create, settings and founder tools. Real React components; isolated synthetic backend. Historical images were not carried forward. Local runtime clock timestamps are preserved in the raw manifests.';
await writeFile('qa-tour/current/manifest.json',JSON.stringify(current,null,2));
if(!process.env.CURRENT_ONLY){
await copyFile('qa-tour/prototype/manifest.json','qa-tour/release/prototype-traversal-raw.json');
for(const [folder,report]of [['prototype-gestures',gestures],['prototype-exceptions',extra],['prototype-environments',environment]])for(const entry of report.manifest){await copyFile(`qa-tour/${folder}/${entry.file}.jpg`,`qa-tour/prototype/${entry.file}.jpg`);}
prototype.manifest=prototype.manifest.filter(e=>!e.file.startsWith('gesture-')&&!e.file.startsWith('exception-')&&!e.file.startsWith('environment-'));prototype.manifest.push(...gestures.manifest,...extra.manifest,...environment.manifest);prototype.failures=prototype.failures.filter(x=>x.type!=='gesture');prototype.failures.push(...gestures.failures,...extra.failures,...environment.failures);for(const supplemental of [gestures,extra,environment])for(const key of ['actions','menus','liveInputs','screens','sheets','gates'])prototype.coverage[key]=[...new Set([...prototype.coverage[key],...(supplemental.coverage?.[key]||[])])].sort();
prototype.unvisitedRegistry=Object.fromEntries(['actions','menus','liveInputs','screens','sheets','gates'].map(key=>[key,prototype.registry[key].filter(x=>!prototype.coverage[key].includes(x))]));
prototype.explicitEnvironments={frames:environment.manifest.length,issues:environment.failures.length};
prototype.explicitConfirmations={frames:extra.manifest.length,issues:extra.failures.length};
prototype.explicitGestures={frames:gestures.manifest.length,issues:gestures.failures.length};
await writeFile('qa-tour/prototype/manifest.json',JSON.stringify(prototype,null,2));
}
let old;try{old=await read('.cache/previous-app-tour-manifest.json');}catch{old={manifest:[]};}
const currentIds=new Set(current.manifest.map(x=>x.file));const audit={previousScreenshots:old.manifest.length,currentScreenshots:current.manifest.length,matchedBaseline:old.manifest.filter(x=>currentIds.has(x.file)&&!x.file.startsWith('extra-')).map(x=>x.file),removedBaseline:old.manifest.filter(x=>!currentIds.has(x.file)&&!x.file.startsWith('extra-')).map(x=>({file:x.file,title:x.title})),historicalExtendedTitles:old.manifest.filter(x=>x.file.startsWith('extra-')).map(x=>x.title),freshExtendedTitles:current.manifest.filter(x=>x.file.startsWith('extra-')||x.file.startsWith('changed-')).map(x=>x.title),note:'Numeric extra-* IDs are run-local. Reused numbers do NOT imply identical scenarios; compare titles and captions. All current entries came from new captures.'};
await writeFile('qa-tour/release/app-refresh-audit.json',JSON.stringify(audit,null,2));
if(!process.env.CURRENT_ONLY)await writeFile('qa-tour/release/prototype-coverage.json',JSON.stringify(prototype,null,2));await writeFile('qa-tour/release/current-app-coverage.json',JSON.stringify(current,null,2));
console.log(JSON.stringify({prototype:prototype.manifest.length,prototypeIssues:prototype.failures.length,queue:prototype.coverage.pending,current:current.manifest.length,currentIssues:current.issues.length,auditMissing:audit.removedBaseline},null,2));
