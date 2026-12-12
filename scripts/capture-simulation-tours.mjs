// Dedicated execution traversal for Refined and Original B in the supplied ZIP.
// Run the observation-only Vite host first (serve-three-simulation-tour.mjs).
import {chromium} from 'playwright-core';import{canonicalEdge,recipeKey}from'./simulation-tour-equivalence.mjs';import{readFile,writeFile,mkdir,rename}from'node:fs/promises';import{createHash}from'node:crypto';
const kind=process.argv[2];if(!['refined','b'].includes(kind))throw Error('Choose refined or b');
const maxFrames=Number(process.env.SIMULATION_MAX_FRAMES||10000);
const base=process.env.SIMULATION_URL||'http://127.0.0.1:4190';const out=`qa-tour/simulation-${kind}`;await mkdir(out,{recursive:true});
const hash=s=>createHash('sha256').update(s).digest('hex');const phone=kind==='b'?'[data-tour-phone]':'.ios';
const sourceFile=`qa-tour/simulation-source/src/${kind==='b'?'assets/original-b.html':'proto/Phone.tsx'}`;
const report={kind:'prototype',simulation:kind,title:kind==='b'?'Original B · interaction atlas':'Refined · interaction atlas',capturedAt:new Date().toISOString(),sourceArchive:{repository:'nelsonmamudu/Temp',blob:'c2a423db7ea3c22d24ec2da49abee76b9fd6f627',bytes:2373510},source:sourceFile,sha256:hash(await readFile(sourceFile)),viewport:'Actual supplied phone at 1×; browser viewport 1440 × 1100',scope:'Separate execution of '+(kind==='b'?'Original B':'Refined')+'. Source fixtures prepare routes; all subsequent interactions use browser input. Traversal is bounded by unique route / available-control-set / control equivalence and depth 10; not every possible string, permutation or repeated addition. Remote image requests are unavailable in this sandbox and blocked, not replaced. Static atlas previews are labelled. No production services or native hardware certification.',equivalence:'An edge is a route and modal family, available control-label set, and control/event descriptor. Numeric counters and arbitrary entered strings are normalized. Each observed control is attempted once per such context; toggles are captured on first activation rather than enumerating all combinations. Different fixture record IDs are distinct contexts. Gesture targets are discovered from actual React DOM event properties without invoking handlers directly.',manifest:[],failures:[],runtimeErrors:[],blockedRequests:[],seeds:[],coverage:{},finished:false};
const queue=[],edges=new Map(),processed=new Set(),contexts=new Set(),seedDone=new Set();let counter=0,active=0,checkpoint=Promise.resolve();
try{const old=JSON.parse(await readFile(`${out}/checkpoint.json`,'utf8'));Object.assign(report,old.report);queue.push(...old.queue);for(const x of old.edges)edges.set(...x);for(const x of old.processed)processed.add(x);for(const x of old.contexts)contexts.add(x);for(const x of old.seedDone)seedDone.add(x);counter=old.counter;console.log('RESUMED',kind,counter,queue.length);}catch(e){if(e.code!=='ENOENT')throw e;}
// Migrate observed legacy duplicates only with a parent screenshot as evidence.
// Aliases are explicitly recorded as equivalent, never called separate executions.
if((report.graphVersion||1)<2&&edges.size){
 const parents=new Map(report.manifest.filter(e=>e.status==='captured'||e.status==='disabled').map(e=>[recipeKey(e.seed,e.path),e]));
 const oldEdges=[...edges],oldProcessed=new Set(processed),migrated=new Map(),aliases=[];
 const frames=new Map();for(const e of report.manifest)if(e.edgeKey){if(!frames.has(e.edgeKey))frames.set(e.edgeKey,[]);frames.get(e.edgeKey).push(e.file);}
 for(const [oldKey,job]of oldEdges){const parent=parents.get(recipeKey(job.seed,job.path.slice(0,-1)));const key=parent?canonicalEdge(parent.observed,job.path.at(-1)):oldKey;
 if(!migrated.has(key))migrated.set(key,{...job,key});if(oldProcessed.has(oldKey))processed.add(key);
 aliases.push({originalKey:oldKey,canonicalKey:key,individuallyAttempted:oldProcessed.has(oldKey),witnessFrames:frames.get(oldKey)||[],parentFrame:parent?.file});}
 edges.clear();for(const pair of migrated)edges.set(...pair);queue.length=0;for(const [key,job]of edges)if(!processed.has(key))queue.push(job);
 report.graphMigrations??=[];report.graphMigrations.push({from:report.graphVersion||1,to:2,at:new Date().toISOString(),previousEdges:oldEdges.length,canonicalEdges:edges.size,equivalenceMap:'equivalence-migration-v2.json',note:'Identical controls share a graph across background tab, role, unrelated button-set changes. Record IDs, menu families, field validity classes, target labels and unnamed-target panel contexts remain distinct. Aliases without individual execution are disclosed, not marked separately attempted.'});
 await atomicJSON(`${out}/equivalence-migration-v2.json`,aliases);
}
report.graphVersion=Math.max(report.graphVersion||2,2);
report.equivalence='Version 2: per-route/record, modal family, field validity class and target/event equivalence. Background-tab origin, unrelated controls and role alone do not force a factorial replay; separate entry/environment fixtures retain those appearances. Named controls retain distinct labels, occurrences and disabled states; unnamed controls also retain a local panel-text discriminator. Menu families retain their text. Legacy duplicate mappings retain witness/parent screenshot IDs and explicitly identify paths not individually executed. Not every permutation, arbitrary string or repeated addition.';
if(kind==='b')report.equivalence+=' For GPA only: all five source rows and the first added row remain distinct; later copies share the added-row control/validity-class equivalence. Their aliases and prior actual screenshots remain disclosed. This excludes endless repeated row additions, not any source control.';
if(kind==='refined')report.equivalence+=' Replay-generated post/group timestamp IDs share their generated-record family; original fixture IDs stay distinct. Migration aliases preserve actual executions and parent/screenshot witnesses. Generated timestamps are not separate UI scenarios.';
const browser=await chromium.launch({handleSIGTERM:false,handleSIGINT:false,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
const context=await browser.newContext({viewport:{width:1440,height:1100},deviceScaleFactor:1,serviceWorkers:'block',acceptDownloads:false});
const blocked=new Set(report.blockedRequests);await context.route('**/*',r=>{if(new URL(r.request().url()).origin===new URL(base).origin)return r.continue();blocked.add(r.request().url());return r.abort();});
async function atomicJSON(file,value){await writeFile(file+'.tmp',JSON.stringify(value,null,file.endsWith('/manifest.json')?2:0)+'\n');await rename(file+'.tmp',file);}
function save(){checkpoint=checkpoint.then(async()=>{report.blockedRequests=[...blocked];report.coverage={seeds:report.seeds.length,capturedSeeds:seedDone.size,uniqueContexts:contexts.size,discoveredEdges:edges.size,completedEdges:[...edges.keys()].filter(k=>processed.has(k)).length,attemptedJobs:report.manifest.length+report.failures.filter(f=>!report.manifest.some(e=>e.edgeKey===f.key)).length,pending:queue.length,active,depthLimit:10,depthLimited:report.depthLimited?.length||0,frames:report.manifest.length};await atomicJSON(`${out}/manifest.json`,report);await atomicJSON(`${out}/checkpoint.json`,{report,queue,edges:[...edges],processed:[...processed],contexts:[...contexts],seedDone:[...seedDone],counter});});return checkpoint;}
async function createPage(){const p=await context.newPage();p.setDefaultTimeout(4500);p.on('pageerror',e=>{p._tourErrors??=[];p._tourErrors.push(e.message);report.runtimeErrors.push({message:e.message,time:new Date().toISOString(),seed:p._tourJob?.seed?.title,path:p._tourJob?.path});});return p;}
async function open(p,seed,path=[]){p._tourErrors=[];const url=base+(kind==='b'?'/original-b':'/refined');if(p.url()===url&&await p.evaluate(()=>typeof window.__tourReset==='function')){
 await p.evaluate(()=>{window.__simTour=undefined;window.__tourReset();});
 try{await p.waitForFunction(k=>window.__simTour?.kind===k,kind,{timeout:2000});}
 catch{report.fixtureResetFallbacks??=[];report.fixtureResetFallbacks.push({at:new Date().toISOString(),seed:seed.title,reason:'Remount hook no longer live after source unmount; fresh navigation'});await p.goto(url,{waitUntil:'domcontentloaded',timeout:30000});}
 }else await p.goto(url,{waitUntil:'domcontentloaded',timeout:30000});await p.waitForFunction(k=>window.__simTour?.kind===k,kind,{timeout:20000});
 await p.evaluate(async({seed,kind})=>{const t=window.__simTour,a=t.app;if(kind==='refined'){
 for(const[k,v]of Object.entries(seed.prefs||{}))a.setPref(k,v);
 if(seed.atlas!==undefined)window.__simRefAtlas[seed.atlas][2](a);
 if(seed.tab)a.setTab(seed.tab);if(seed.route)a.push(seed.route,seed.props);if(seed.sheet)a.openSheet(seed.sheet,seed.props);if(seed.cover)a.openCover(seed.cover,seed.props);
 }else{if(seed.enter!==false)t.enter(true);if(seed.tab)a.setTab(seed.tab);if(seed.route)a.push({type:seed.route,...seed.props});if(seed.sheet)a.sheet({type:seed.sheet,...seed.props});if(seed.dark&&!a.dark)a.toggleDark();}
 },{seed,kind});await p.waitForTimeout(seed.atlas!==undefined?590:330);await p.locator(phone).scrollIntoViewIfNeeded();
 for(const step of path)await perform(p,step,true);
}
// Enumerate topmost executable layer. DOM React props are read only to discover
// unlabelled divs and non-click gesture targets, never called by the harness.
async function inspect(p){return p.evaluate(({phone,kind})=>{
 const root=document.querySelector(phone);if(!root)throw Error('Source phone unmounted; check captured runtime errors');const t=window.__simTour,a=t.app;
 // IDs describe only this observation's top layer. Clear old IDs first: nodes
 // retained behind overlays or filtered out of a new result must not alias it.
 for(const e of [root,...root.querySelectorAll('[data-tour-control],[data-tour-scroll]')]){e.removeAttribute('data-tour-control');e.removeAttribute('data-tour-scroll');}
 const shown=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[aria-hidden="true"],[hidden]');
 const layers=[...root.querySelectorAll('[data-tour-layer]')].filter(shown);
 let layer;if(kind==='refined'){layer=['alert','menu','cover','sheet'].map(k=>layers.find(e=>e.dataset.tourLayer===k)).find(Boolean)||layers.filter(e=>e.dataset.tourLayer==='page').at(-1)||layers.find(e=>e.dataset.tourLayer==='root')||root;}
 else layer=root.querySelector('[role="dialog"]')?.parentElement||layers.filter(e=>e.dataset.tourLayer==='page').at(-1)||layers.find(e=>e.dataset.tourLayer==='root'&&e.dataset.tourTab===t.tab)||root;
 const all=[layer,...layer.querySelectorAll('*')];if(layer.dataset.tourLayer==='root')all.push(...[...root.querySelectorAll('*')].filter(e=>!e.closest('[data-tour-layer]')&&shown(e)));
 const props=e=>e[Object.keys(e).find(k=>k.startsWith('__reactProps$'))]||{};
 const norm=s=>String(s||'').replace(/\s+/g,' ').trim();const counts={};const controls=[];
 for(const e of [...new Set(all)]){if(!shown(e))continue;const pr=props(e),handlers=Object.keys(pr).filter(k=>/^on[A-Z]/.test(k)&&typeof pr[k]==='function');if(!handlers.length&&!e.matches('button,input,textarea,select,a[href]'))continue;
 const text=norm(e.getAttribute('aria-label')||e.getAttribute('placeholder')||e.getAttribute('title')||e.innerText||e.querySelector('svg')?.getAttribute('class')||e.tagName).slice(0,130);
 const sig=norm([e.tagName,e.getAttribute('type'),e.getAttribute('aria-label'),e.getAttribute('placeholder'),text,handlers.join(',')].join('|'));const nth=counts[sig]||0;counts[sig]=nth+1;
 const id=controls.length;e.setAttribute('data-tour-control',String(id));controls.push({id,sig,nth,text,tag:e.tagName,type:e.type||'',handlers,disabled:!!e.disabled,checked:e.checked,value:e.value,options:e.tagName==='SELECT'?[...e.options].map(o=>o.value):undefined});
 }
 const scrolls=[];for(const e of new Set(all)){if(!shown(e)||e.clientHeight<20||e.clientWidth<20)continue;const css=getComputedStyle(e);const v=e.scrollHeight>e.clientHeight+35&&/(auto|scroll)/.test(css.overflowY);const h=e.scrollWidth>e.clientWidth+35&&/(auto|scroll)/.test(css.overflowX);if(v||h){const id=scrolls.length;e.setAttribute('data-tour-scroll',String(id));scrolls.push({id,v,h,height:e.scrollHeight,client:e.clientHeight,width:e.scrollWidth});}}
 const stack=kind==='refined'?a.stack.map(s=>[s.id,s.props]):t.stack.map(s=>[s.type,s.id,s.index]);
 const route={tab:t.tab,route:stack.at(-1),layer:kind==='refined'?a.alert?'alert':a.menu?'menu':a.cover?.id||a.sheet?.id||layer.dataset.tourLayer: t.sheet?.type||layer.dataset.tourLayer,account:a.prefs?.account,role:a.prefs?.role};
 const text=norm(layer.innerText).slice(0,18000);const fields=controls.filter(c=>['INPUT','TEXTAREA','SELECT'].includes(c.tag));
 return {route,controls,scrolls,text,title:norm(layer.querySelector('h1,h2')?.innerText)||text.slice(0,80),fields,context:JSON.stringify({route,labels:controls.map(c=>[c.sig.replace(/\d+/g,'#'),c.nth,c.disabled]),filled:fields.map(c=>!!c.value)})};
 },{phone,kind});}
function actions(s){const result=[];for(const c of s.controls){if(c.disabled){result.push({kind:'disabled',target:c,label:c.text});continue;}if(['INPUT','TEXTAREA','SELECT'].includes(c.tag))continue;
 if(c.handlers.includes('onClick')||c.tag==='BUTTON'||c.tag==='A')result.push({kind:'click',target:c,label:c.text});
 if(c.handlers.includes('onDoubleClick'))result.push({kind:'doubleclick',target:c,label:c.text});
 if(c.handlers.includes('onContextMenu'))result.push({kind:'contextclick',target:c,label:c.text});
 if(c.handlers.includes('onPointerDown')||c.handlers.includes('onTouchStart')||c.handlers.includes('onMouseDown')){result.push({kind:'longpress',target:c,label:c.text});result.push({kind:'swipe-left',target:c,label:c.text});result.push({kind:'swipe-right',target:c,label:c.text});}
 }
 if(s.fields.length){result.push({kind:'fill',label:'Complete all form fields · valid sample',mode:'valid'});if(s.fields.some(c=>c.type!=='range'&&c.type!=='checkbox')){result.push({kind:'fill',label:'Clear form / required fields',mode:'empty'});result.push({kind:'fill',label:'Short invalid form values',mode:'invalid'});}}
 for(const c of s.fields.filter(c=>c.type==='checkbox'||c.type==='range'||c.tag==='SELECT'))result.push({kind:'field-change',target:c,label:c.text});
 for(const s1 of s.scrolls){if(s1.v)for(const to of ['middle','end'])result.push({kind:'scroll',scroll:s1.id,to,axis:'y',label:`Scroll region ${s1.id} · ${to}`});if(s1.h)result.push({kind:'scroll',scroll:s1.id,to:'end',axis:'x',label:`Horizontal swipe / scroll region ${s1.id}`});}
 result.push({kind:'escape',label:'Escape / dismiss'});return result;}
async function target(p,step){const s=await inspect(p),c=s.controls.find(c=>c.sig===step.target.sig&&c.nth===step.target.nth);if(!c)throw Error('Control disappeared: '+step.target.text);return p.locator(`${phone} [data-tour-control="${c.id}"]`);}
async function perform(p,step,replay=false){if(step.kind==='fill'){
 const s=await inspect(p);let n=0;for(const c of s.fields){const loc=await target(p,{target:c});if(c.disabled||['range','checkbox','radio','file','hidden','button','submit'].includes(c.type))continue;if(c.tag==='SELECT'){if(step.mode==='valid'&&c.options?.length>1)await loc.selectOption(c.options[1]);continue;}
 let value=step.mode==='empty'?'':step.mode==='invalid'?'x':c.type==='password'?'TourSample42!':c.type==='email'?'tour@example.invalid':c.type==='number'?'3':c.type==='date'?'2026-12-10':c.type==='time'?'10:30':/matric|staff|23\/|22\//i.test(c.text)?'23/ENV/0142':/phone/i.test(c.text)?'08000000000':/option/i.test(c.text)?'Sample option '+(++n):'Prototype tour sample '+(++n);await loc.fill(value,{timeout:4500});}
 }else if(step.kind==='scroll'){await inspect(p);await p.locator(`${phone} [data-tour-scroll="${step.scroll}"]`).evaluate((e,s)=>{if(s.axis==='x')e.scrollLeft=e.scrollWidth;else e.scrollTop=s.to==='middle'?(e.scrollHeight-e.clientHeight)/2:e.scrollHeight;},step);
 }else if(step.kind==='escape'){await p.keyboard.press('Escape');}
 else{const loc=await target(p,step);await loc.scrollIntoViewIfNeeded();if(step.kind==='disabled')return;
 if(step.kind==='click')await loc.click({timeout:4500});if(step.kind==='doubleclick')await loc.dblclick({delay:80,timeout:4500});if(step.kind==='contextclick')await loc.click({button:'right',timeout:4500});
 if(step.kind==='field-change'){const c=step.target;if(c.type==='range'){await loc.focus();await p.keyboard.press('End');}else if(c.tag==='SELECT')await loc.selectOption(c.options.at(-1));else await loc.click();}
 if(['longpress','swipe-left','swipe-right'].includes(step.kind)){await loc.click({trial:true,timeout:4500});const box=await loc.boundingBox();if(!box)throw Error('No pointer box');const x=box.x+box.width*.5,y=box.y+Math.min(box.height*.5,80);await p.mouse.move(x,y);await p.mouse.down();if(step.kind==='longpress')await p.waitForTimeout(750);else{await p.mouse.move(x+(step.kind==='swipe-left'?-130:130),y,{steps:14});await p.waitForTimeout(80);}await p.mouse.up();}
 }
 await p.waitForTimeout(replay?330:420);
}
async function capture(p,job,s,status='captured',extra={}){const id=++counter,file=`${kind}-${String(id).padStart(5,'0')}`;const screenshotTarget=await p.locator(phone).count()?p.locator(phone):p;await screenshotTarget.screenshot({path:`${out}/${file}.jpg`,type:'jpeg',quality:83,timeout:15000});const label=job.path.at(-1)?.label||'Source fixture';report.manifest.push({file,edgeKey:job.key,title:`${job.seed.title} · ${label}`,chapter:job.seed.chapter||'Screens and interactions',description:`${job.seed.title} → ${job.path.map(s=>`${s.kind}: ${s.label}`).join(' → ')||'Fixture entry'}. Observed: ${s.title}. ${status==='disabled'?'Disabled in source; activation not forced.':''}`,status,seed:job.seed,path:job.path,observed:{route:s.route,title:s.title,text:s.text.slice(0,1400),controlCount:s.controls.length,fields:s.fields.map(c=>({text:c.text,type:c.type,value:c.value})),scrolls:s.scrolls}, ...extra});}
function discover(job,s){const ctx=hash(s.context);contexts.add(ctx);const list=actions(s);if(job.path.length>=10){report.depthLimited??=[];for(const action of list){const key=canonicalEdge(s,action);if(!edges.has(key)&&!report.depthLimited.some(x=>x.key===key))report.depthLimited.push({key,seed:job.seed.title,path:job.path,action});}return;}
 for(const action of list){const key=canonicalEdge(s,action);if(edges.has(key))continue;const next={key,seed:job.seed,path:[...job.path,action]};edges.set(key,next);queue.push(next);}}

const setup=await createPage();await open(setup,{title:'Initial',enter:false});
if(!report.seeds.length){
 if(kind==='refined'){
 const atlas=await setup.evaluate(()=>window.__simRefAtlas.map(([chapter,title],atlas)=>({atlas,title,chapter})));
 report.seeds.push(...atlas.map(s=>({...s,staticPreview:s.title==='Message menu (long press)'})));
 const data=await setup.evaluate(async()=>{const d=await import('/src/proto/data.ts');return{people:Object.keys(d.PEOPLE),posts:d.POSTS.map(x=>x.id),chats:d.CHATS.map(x=>x.id),notices:d.NOTICES.map(x=>x.id),listings:d.LISTINGS?.map(x=>x.id)||[]};});report.sourceRegistry=data;
 for(const [family,route]of [['people','person'],['posts','post'],['chats','thread'],['notices','notice'],['listings','listing']])for(const id of data[family])report.seeds.push({title:`${route} · ${id}`,chapter:'Record-specific screens',route,props:{id}});
 for(const account of ['signedout','pending','rejected','suspended'])report.seeds.push({title:`Account · ${account}`,chapter:'Account and permissions',prefs:{account}});
 for(const role of ['rep','lecturer','admin'])for(const tab of ['pulse','chats','campus','explore'])report.seeds.push({title:`${role} · ${tab}`,chapter:'Account and permissions',prefs:{role},tab});
 }else{
 const data=await setup.evaluate(()=>{const t=window.__simTour;return{people:Object.keys(t.registry.people),chats:t.registry.chats.map(x=>x.id),listings:t.registry.listings.map(x=>x.id),feed:t.feed.map(x=>x.id),moments:t.moments.map((_,index)=>index)};});report.sourceRegistry=data;
 report.seeds.push({title:'Welcome and sign in',chapter:'Account',enter:false});
 for(const tab of ['pulse','chats','campus','explore'])report.seeds.push({title:tab,tab,chapter:'Main tabs'});
 for(const route of ['notices','library','calendar','gpa','focus','calls'])report.seeds.push({title:route,route,chapter:'Campus and calls'});
 for(const [family,route]of [['people','profile'],['chats','thread']])for(const id of data[family])report.seeds.push({title:`${route} · ${id}`,route,props:{id},chapter:'Record-specific screens'});
 for(const index of data.moments)report.seeds.push({title:`Moment · ${index+1}`,route:'story',props:{index},chapter:'Moments'});
 for(const id of data.listings)report.seeds.push({title:`Listing · ${id}`,sheet:'listing',props:{id},chapter:'Market'});
 for(const id of data.feed)report.seeds.push({title:`Comments · ${id}`,sheet:'comments',props:{id},chapter:'Pulse comments'});
 for(const sheet of ['create','notifs'])report.seeds.push({title:sheet,sheet,chapter:'Overlays'});
 for(const composerKind of ['post','poll','whisper','moment'])report.seeds.push({title:`Compose ${composerKind}`,sheet:'composer',props:{kind:composerKind},chapter:'Create'});
 }
 for(const [i,seed]of report.seeds.entries())queue.push({key:`seed-${i}`,seed,path:[]});await save();
}
// Reconcile pending work after interrupted runs and retry transient harness failures.
const queued=new Set(queue.map(j=>j.key));
if(process.env.SIMULATION_RETRY_FAILURES_FROM!==undefined){for(const f of report.failures.slice(Number(process.env.SIMULATION_RETRY_FAILURES_FROM))){const job=edges.get(f.key);if(job&&!queued.has(f.key)){processed.delete(f.key);queue.unshift(job);queued.add(f.key);}}}
for(const f of report.failures){if(!report.manifest.some(e=>e.edgeKey===f.key)&&!queued.has(f.key)){processed.delete(f.key);queue.unshift({key:f.key,seed:f.seed,path:f.path});queued.add(f.key);}}
for(const [i,seed]of report.seeds.entries()){const key=`seed-${i}`;if(!seedDone.has(key)&&!queued.has(key)){processed.delete(key);queue.unshift({key,seed,path:[]});queued.add(key);}}
for(const [key,job]of edges)if(!processed.has(key)&&!queued.has(key)){queue.push(job);queued.add(key);}
for(const tab of ['pulse','chats','campus','explore']){const title='Chrome coverage · '+tab;if(!report.seeds.some(s=>s.title===title)){const seed={title,tab,chapter:'System chrome and navigation'};const key=`seed-${report.seeds.length}`;report.seeds.push(seed);queue.push({key,seed,path:[]});}}
report.captureSessions??=[];report.captureSessions.push({startedAt:new Date().toISOString(),runnerSHA256:hash(await readFile('scripts/capture-simulation-tours.mjs')),hostSHA256:hash(await readFile('scripts/serve-three-simulation-tour.mjs')),fixtureReset:'Original component remount via observation hook; navigation fallback. Reset parity checked separately.'});
report.finished=false;
await setup.close();let stopping=false;process.on('SIGTERM',()=>{stopping=true;});process.on('SIGINT',()=>{stopping=true;});process.on('SIGUSR2',()=>{stopping=true;});
async function worker(id){let p=await createPage(),jobsOnPage=0;while(queue.length&&!stopping&&counter<maxFrames){if(jobsOnPage++>=8){await p.close();p=await createPage();jobsOnPage=0;}const job=queue.shift();if(processed.has(job.key))continue;active++;p._tourJob=job;let s;
 try{await open(p,job.seed,job.path.slice(0,-1));let before;if(job.path.length){before=await inspect(p);await perform(p,job.path.at(-1));}s=await inspect(p);const recovered=report.failures.filter(f=>f.key===job.key);if(recovered.length){report.recoveredHarnessAttempts??=[];report.recoveredHarnessAttempts.push(...recovered.map(f=>({...f,resolvedAt:new Date().toISOString()})));report.failures=report.failures.filter(f=>f.key!==job.key);}const transition=before?{textChanged:before.text!==s.text,routeChanged:JSON.stringify(before.route)!==JSON.stringify(s.route),controlsChanged:before.context!==s.context}:undefined;await capture(p,job,s,job.path.at(-1)?.kind==='disabled'?'disabled':'captured',{transition});if(!job.path.length)seedDone.add(job.key);discover(job,s);}
 catch(e){const error=String(e.message).slice(0,2200);report.failures.push({key:job.key,seed:job.seed,path:job.path,error});try{try{s=await inspect(p);}catch{if(!(p._tourErrors?.length)||await p.locator(phone).count())throw e;s={route:{sourceUnmounted:true},title:'Source runtime crash',text:p._tourErrors.join('; '),controls:[],fields:[],scrolls:[]};}await capture(p,job,s,'blocked',{error,runtimeErrors:p._tourErrors||[]});}catch{}}
 processed.add(job.key);active--;if(processed.size%15===0){console.log(kind,'worker',id,'frames',counter,'attempted',processed.size,'pending',queue.length,'failures',report.failures.length);await save();}
 }
 await p.close();}
await Promise.all(Array.from({length:Number(process.env.SIMULATION_WORKERS||3)},(_,i)=>worker(i+1)));
report.finished=!queue.length;report.completedAt=new Date().toISOString();report.traversalLimitReached=!!queue.length||!!report.depthLimited?.length;await save();await browser.close();console.log(report.finished?'FINISHED':'PAUSED',kind,JSON.stringify(report.coverage));
