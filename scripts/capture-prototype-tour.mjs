// Interaction atlas of the preserved executable, never the production backend.
// Every frame is actual source rendering; fixture traversal is explicitly bounded
// by unique control/context equivalence, not infinite possible user-entered data.
import {AsyncLocalStorage} from 'node:async_hooks';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright-core';
const OUT=process.env.PROTOTYPE_TOUR_OUT||'qa-tour/prototype';
const MAX=Number(process.env.PROTOTYPE_MAX_CAPTURES||5000);
const html=await readFile('tests/reference/original-a.html');await mkdir(OUT,{recursive:true});
const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end(html);});server.listen(0,'127.0.0.1');await once(server,'listening');
const base=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
const context=await browser.newContext({viewport:{width:1280,height:1000},deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
const defaultPage=await context.newPage();defaultPage.setDefaultTimeout(1800);
const locals=new AsyncLocalStorage();const page=new Proxy({}, {get(_,key){const p=locals.getStore()?.page||defaultPage;const v=p[key];return typeof v==='function'?v.bind(p):v;}});
const manifest=[],failures=[],edges=new Map(),queue=[],processed=new Set(),seenViews=new Set();
const actionKeys=new Set(),sheetKeys=new Set(),screenKeys=new Set(),menuKeys=new Set(),liveKeys=new Set(),gateKeys=new Set();
let defaultErrors=[];let fileNumber=0;function errors(){return locals.getStore()?.errors||defaultErrors;}defaultPage.on('pageerror',e=>defaultErrors.push(e.message));
let resumed=false;const recoveries=[];
const report={kind:'prototype',source:'tests/reference/original-a.html',sha256:createHash('sha256').update(html).digest('hex'),capturedAt:new Date().toISOString(),viewport:'Preserved 393×852 phone frame, 1× pixels',scope:'Registered atlas + interaction traversal. Actual clicks, input, long press, context click, double click, scroll, swipe-action reveal, drag-dismiss and Escape. Unique context/control equivalence, not every possible input or infinite repeat. Prototype successes are simulations, not app/backend capabilities.',manifest,failures};
async function save(){report.coverage={screens:[...screenKeys].sort(),sheets:[...sheetKeys].sort(),actions:[...actionKeys].sort(),menus:[...menuKeys].sort(),liveInputs:[...liveKeys].sort(),gates:[...gateKeys].sort(),uniqueControlEdges:edges.size,completedEdges:processed.size,pending:queue.length};await writeFile(`${OUT}/manifest.json`,JSON.stringify(report,null,2)+'\n');await writeFile(`${OUT}/queue.json`,JSON.stringify({queue,edges:[...edges],processed:[...processed],seenViews:[...seenViews]})+'\n');}
async function open(seed){
 if(locals.getStore())locals.getStore().errors=[];else defaultErrors=[];
 await page.goto(base,{waitUntil:'load'});
 await page.evaluate(({seed})=>{
  // Skip only repeated boot overlay waits. A dedicated boot frame is captured separately.
  document.querySelector('.splash')?.remove();
  window.__tourInvoked={actions:[],menus:[],liveInputs:[]};
  for(const [registry,key]of [[ACT,'actions'],[MENUS,'menus'],[LIVE,'liveInputs']])for(const name of Object.keys(registry)){
   const original=registry[name];registry[name]=function(...args){window.__tourInvoked[key].push(name);return original.apply(this,args);};
  }
  st.theme=seed.variant?.dark?'dark':'light';st.ts=seed.variant?.xl?1.25:1;
  st.data=seed.variant?.data||'normal';applyCfg();
  if(seed.prepare)for(const [k,v]of Object.entries(seed.prepare))st.ui[k]=v;
  atlasGo(seed.kind,seed.arg);
  if(seed.variant?.offline)setOnline(false);
 },{seed});
 await page.waitForTimeout(seed.kind==='menu'||seed.arg?.startsWith('attach')?580:seed.kind==='nav'||seed.kind==='gate'||seed.kind==='acct'?140:80);
 await settle();if(seed.prepare)await page.evaluate(()=>rerender());
}
async function settle(){await page.waitForFunction(()=>!document.querySelector('#phone .push-in,#phone .pop-out,#phone .closing'),undefined,{timeout:2400});}
async function inspect(){return page.evaluate(()=>{
 const vis=e=>!!e&&e.getClientRects().length&&!e.closest('[hidden]')&&getComputedStyle(e).visibility!=='hidden';
 const layer=document.querySelector('#alertw')||document.querySelector('#menuw')||document.querySelector('#sheetw')||document.querySelector('#coverw')||(!gateEl.hidden?gateEl.lastElementChild:topEl());
 const attrs=['data-go','data-act','data-a','data-sheet','data-set','data-toggle','data-bind','data-live','data-enter','data-back','data-tab','data-menu','data-like2','aria-label','placeholder','type'];
 const selector='button,input,textarea,select,a,[data-go],[data-act],[data-sheet],[data-set],[data-toggle],[data-menu],[data-like2]';
 const elements=[...layer.querySelectorAll(selector)].filter(vis);
 if(!st.sheet&&!st.menu&&!st.cover&&gateEl.hidden)elements.push(...[...tabbarEl.querySelectorAll('button'),fabEl].filter(vis));
 const result=elements.map((e,i)=>({options:e.tagName==='SELECT'?[...e.options].map(o=>o.value):undefined,tag:e.tagName.toLowerCase(),attrs:Object.fromEntries(attrs.filter(a=>e.hasAttribute(a)).map(a=>[a,e.getAttribute(a)])),text:(e.getAttribute('aria-label')||e.getAttribute('placeholder')||e.innerText||e.title||'Unlabelled '+e.tagName).replace(/\s+/g,' ').trim().slice(0,160),disabled:!!e.disabled||e.classList.contains('dis'),selected:e.classList.contains('on')||e.getAttribute('aria-pressed')==='true',type:e.type||'',index:i}));
 const route=layer._r||st.stacks[st.tab]?.at(-1)||{};
 const contextKey=JSON.stringify({account:st.account,theme:st.theme,data:st.data,online:st.online,xl:st.ts,layer:layer.id||'screen',route:st.sheet||st.menu||st.cover?undefined:[route.r,route.p],sheet:st.sheet,menu:st.menu?[...layer.querySelectorAll('[data-a]')].map(e=>e.dataset.a):undefined,cover:st.cover?layer.querySelector('.cam')?'camera-'+U('camStage','live'):layer.querySelector('.mv')?'moment-'+st.mvI:'focus-'+U('focusStage','idle'):undefined,gate:!gateEl.hidden?st.gate:undefined});
 return {contextKey,controls:result,text:layer.innerText.slice(0,18000),route:route.r,sheet:st.sheet?.name,gate:!gateEl.hidden?st.gate:null,scrolls:[...layer.querySelectorAll('.scroll,.sb,.stories,.chips')].map((e,i)=>({index:i,vertical:e.scrollHeight>e.clientHeight+30,horizontal:e.scrollWidth>e.clientWidth+30}))};
 });}
// Environmental variants are screenshot fixtures, not a factorial replay of identical controls.
function canonical(key){return key.replace(/,\"(?:theme|data)\":\"[^\"]*\"/g,'').replace(/,\"online\":(?:true|false)/g,'').replace(/,\"xl\":[0-9.]+/g,'');}
function keyFor(c){return JSON.stringify({tag:c.tag,attrs:c.attrs,text:c.text.replace(/\b\d+[\d:,.%]*\b/g,'#'),selected:c.selected,disabled:c.disabled});}
async function mark(desc){return page.evaluate(desc=>{
 document.querySelectorAll('[data-tour-target]').forEach(e=>e.removeAttribute('data-tour-target'));
 const vis=e=>e.getClientRects().length&&!e.closest('[hidden]')&&getComputedStyle(e).visibility!=='hidden';
 const layer=document.querySelector('#alertw')||document.querySelector('#menuw')||document.querySelector('#sheetw')||document.querySelector('#coverw')||(!gateEl.hidden?gateEl.lastElementChild:topEl());
 const all=[...layer.querySelectorAll('button,input,textarea,select,a,[data-go],[data-act],[data-sheet],[data-set],[data-toggle],[data-menu],[data-like2]')].filter(vis);
 if(!st.sheet&&!st.menu&&!st.cover&&gateEl.hidden)all.push(...[...tabbarEl.querySelectorAll('button'),fabEl].filter(vis));
 const matches=all.filter(e=>e.tagName.toLowerCase()===desc.tag&&Object.entries(desc.attrs).every(([a,v])=>e.getAttribute(a)===v));
 const target=matches.find(e=>(e.getAttribute('aria-label')||e.getAttribute('placeholder')||e.innerText||e.title||'Unlabelled '+e.tagName).replace(/\s+/g,' ').trim().slice(0,160)===desc.text)||matches[0];
 if(!target)return false;target.setAttribute('data-tour-target','yes');return true;
 },desc);}
async function execute(step){
 if(step.kind==='escape'){await page.keyboard.press('Escape');await page.waitForTimeout(460);return;}
 if(step.kind==='scroll'){
  await page.evaluate(({index,fraction})=>{const layer=document.querySelector('#sheetw')||document.querySelector('#coverw')||(!gateEl.hidden?gateEl.lastElementChild:topEl());const e=layer.querySelectorAll('.scroll,.sb,.stories,.chips')[index];if(e){e.scrollTop=(e.scrollHeight-e.clientHeight)*fraction;e.scrollLeft=(e.scrollWidth-e.clientWidth)*fraction;}},step);await page.waitForTimeout(180);return;
 }
 if(step.kind==='swipe'){
  if(!await mark(step.control))throw Error('Swipe row not found');
  await page.locator('[data-tour-target]').evaluate(e=>{e.scrollLeft=e.scrollWidth;});await page.waitForTimeout(280);return;
 }
 if(step.kind==='drag'){
  const grab=page.locator('#sheetw .grab');await grab.scrollIntoViewIfNeeded();const box=await grab.boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2,box.y+175,{steps:14});await page.mouse.up();await page.waitForTimeout(380);return;
 }
 if(!await mark(step.control))throw Error('Control no longer reachable: '+step.control.text);
 const loc=page.locator('[data-tour-target]');await loc.scrollIntoViewIfNeeded().catch(()=>{});
 if(step.kind==='fill'){await loc.fill(step.value);if(step.control.attrs['data-enter'])await loc.press('Enter');}
 else if(step.kind==='longpress'){const b=await loc.boundingBox();await page.mouse.move(b.x+Math.min(22,b.width/2),b.y+b.height/2);await page.mouse.down();await page.waitForTimeout(510);await page.mouse.up();}
 else if(step.kind==='contextmenu')await loc.click({button:'right',position:{x:8,y:8}});
 else if(step.kind==='doubleclick')await loc.dblclick({delay:85});
 else if(step.kind==='select')await loc.selectOption(step.value);
 else if(step.control.disabled){await loc.evaluate(e=>e.click());}
 else await loc.click({timeout:1800});
 const action=step.control?.attrs['data-act']||step.control?.attrs['data-a']||'';
 await page.waitForTimeout(step.control?.attrs['data-back']!==undefined||/close|submit|blockOk|leaveOk|makeGroup|gateOut/i.test(action)?420:step.kind==='fill'?70:110);await settle();
}
async function capture(seed,path,title,description,status='captured'){
 const file=`prototype-${String(++fileNumber).padStart(5,'0')}`;
 await page.locator('#phone').screenshot({path:`${OUT}/${file}.jpg`,type:'jpeg',quality:84,animations:'disabled'});
 const invoked=await page.evaluate(()=>window.__tourInvoked||{actions:[],menus:[],liveInputs:[]});for(const x of invoked.actions)actionKeys.add(x);for(const x of invoked.menus)menuKeys.add(x);for(const x of invoked.liveInputs)liveKeys.add(x);
 const view=await inspect();if(view.route)screenKeys.add(view.route);if(view.sheet)sheetKeys.add(view.sheet);if(view.gate)gateKeys.add(view.gate);
 const entry={file,chapter:seed.group||'Additional interactions',title,description,seed:seed.name,path,status,errors:[...errors()],text:view.text};manifest.push(entry);
 if(errors().length)failures.push({file,type:'source-runtime',messages:[...errors()]});
 return view;
}
function sample(c){const b=c.attrs['data-bind']||'',t=c.type;if(/pw|pass/i.test(b)||t==='password')return 'Campus123!';if(/email|mail/i.test(b)||t==='email')return 'tour@example.test';if(/id$|matric/i.test(b))return 'UG25/QAT/9101';if(/ncq|sq|search/i.test(b))return 'CSC';if(t==='number'||/unit|credit/i.test(b))return '3';if(t==='date')return '2026-12-07';if(/cti/.test(b))return '4:00 PM';if(/name|_n$/.test(b))return 'Tour Example';return 'Tour example';}
function enqueue(seed,path,view){
 for(const control of view.controls){
  const kinds=control.tag==='input'||control.tag==='textarea'?['fill']:control.tag==='select'?['select']:['click'];
  if(control.attrs['data-menu'])kinds.push('longpress','contextmenu');
  if(control.attrs['data-like2'])kinds.push('doubleclick');
  if(control.attrs['data-menu']?.startsWith('chat:'))kinds.push('swipe');

  for(const kind of kinds){
   const key=canonical(view.contextKey+'|'+kind+'|'+keyFor(control));
   if(edges.has(key))continue;
   const step={kind,control};if(kind==='fill')step.value=sample(control);if(kind==='select')step.value=control.options.find(Boolean)||'';
   edges.set(key,{seed:seed.name,kind,control:control.text,status:'queued'});queue.push({key,seed,path:[...path,step]});
  }
 }
 if(view.sheet){for(const kind of ['drag','escape']){const key=canonical(view.contextKey+'|'+kind);if(!edges.has(key)){edges.set(key,{seed:seed.name,kind,status:'queued'});queue.push({key,seed,path:[...path,{kind}]});}}}
}
try{
 if(process.env.PROTOTYPE_RESUME==='1'){
  const old=JSON.parse(await readFile(`${OUT}/manifest.json`,'utf8')),checkpoint=JSON.parse(await readFile(`${OUT}/queue.json`,'utf8'));
  manifest.push(...old.manifest);fileNumber=Math.max(...manifest.map(x=>Number(x.file.split('-').at(-1))),0);failures.push(...old.failures.filter(f=>!f.message?.includes('browser has been closed')));recoveries.push(...old.failures.filter(f=>f.type==='interaction'&&f.path&&f.message?.includes('browser has been closed')));
  for(const [k,v]of checkpoint.edges)edges.set(k,v);queue.push(...checkpoint.queue);
  for(const k of checkpoint.processed)if(edges.get(k)?.status!=='queued')processed.add(k);for(const k of checkpoint.seenViews)seenViews.add(k);
  for(const [set,key]of [[screenKeys,'screens'],[sheetKeys,'sheets'],[actionKeys,'actions'],[menuKeys,'menus'],[liveKeys,'liveInputs'],[gateKeys,'gates']])for(const k of old.coverage[key])set.add(k);
  report.capturedAt=old.capturedAt;resumed=true;console.log('RESUME',manifest.length,'frames; pending',queue.length);
 }
 await page.goto(base);await page.waitForFunction(()=>typeof ATLAS!=='undefined');
 report.registry=await page.evaluate(()=>({atlas:ATLAS,screens:Object.keys(R),sheets:Object.keys(SHEETS),actions:Object.keys(ACT),menus:Object.keys(MENUS),liveInputs:Object.keys(LIVE),gates:Object.keys(GATE)}));
 const seeds=report.registry.atlas.flatMap(([group,items])=>items.map(([name,kind,arg])=>({group,name,kind,arg})));
 for(const tab of ['pulse','chats','campus','explore'])for(const [name,variant]of Object.entries({dark:{dark:true},xl:{xl:true},loading:{data:'loading'},empty:{data:'empty'},error:{data:'error'},offline:{offline:true}}))seeds.push({group:'System variants',name:tab+' · '+name,kind:'tab',arg:tab,variant});
 // Filled forms expose enabled actions and validation success; the normal atlas
 // preserves their blank/error/disabled equivalents.
 for(const kind of ['post','whisper','poll','notice','radar','sell','ride','file','ask'])seeds.push({group:'Filled composer scenarios',name:'Filled '+kind,kind:'sheet',arg:'composer:'+kind,prepare:{f_text:'Tour example content',f_q:'Which study slot?',f_o1:'Morning',f_o2:'Evening',f_title:'Tour example',f_price:'5000',f_course:'CSC 205',f_from:'Campus Gate',f_to:'Library'}});
 seeds.push({group:'Filled forms',name:'Named group + member',kind:'nav',arg:'newgroup',prepare:{ngName:'Tour study group',ngSel:['ibrahim']}});
 seeds.push({group:'Filled forms',name:'Sign in with wrong password',kind:'gate',arg:'signin',prepare:{si_id:'UG25/QAT/9101',si_pw:'wrong'}});
 seeds.push({group:'Filled forms',name:'Sign in valid demo',kind:'gate',arg:'signin',prepare:{si_id:'UG25/QAT/9101',si_pw:'Campus123!'}});
 if(resumed){
  const merged=new Map();for(const [key,value]of edges){const k=canonical(key),old=merged.get(k);if(!old||old.status==='queued'||value.status==='captured')merged.set(k,value);}edges.clear();for(const [k,v]of merged)edges.set(k,v);
  const done=[...processed].map(canonical);processed.clear();for(const k of done)processed.add(k);
  const oldQueue=queue.splice(0),queued=new Set();for(const task of oldQueue){task.key=canonical(task.key);if(processed.has(task.key)||queued.has(task.key))continue;queued.add(task.key);queue.push(task);}
  const views=[...seenViews].map(canonical);seenViews.clear();for(const k of views)seenViews.add(k);
  console.log('Canonical visible-control graph pending:',queue.length,'edges:',edges.size);
 }
 if(resumed){
  const pendingKeys=new Set(queue.map(t=>t.key));
  for(const [key,edge]of edges){if(edge.status!=='queued'||pendingKeys.has(key))continue;
   for(const seed of seeds.filter(s=>s.name===edge.seed)){
    await open(seed);const view=await inspect();const control=view.controls.find(c=>canonical(view.contextKey+'|'+edge.kind+'|'+keyFor(c))===key);if(!control)continue;
    const step={kind:edge.kind,control};if(edge.kind==='fill')step.value=sample(control);if(edge.kind==='select')step.value=control.options.find(Boolean)||'';
    processed.delete(key);queue.push({key,seed,path:[step]});pendingKeys.add(key);console.log('Recovered checkpoint in-flight control:',edge.seed,edge.control);break;
   }
  }
 }
 report.equivalence='Control graph shares identical controls across theme, text-size, online and data-mode variants. Those environments are separately captured as source fixtures; explicit offline send/submit and filled-form outcomes supplement the graph. It does not replay every environmental combination.';
 if(recoveries.length){
  const lookup=new Map(seeds.map(s=>[s.name,s]));
  for(const f of recoveries){
   const seed=lookup.get(f.seed),last=f.path.at(-1);if(!seed)continue;
   const match=[...edges].find(([key,e])=>e.status==='queued'&&!queue.some(t=>t.key===key)&&e.seed===seed.name&&e.kind===last.kind&&e.control===last.control?.text);
   const key=match?.[0]||'recovered|'+JSON.stringify([seed.name,f.path]);
   if(!match)edges.set(key,{seed:seed.name,kind:last.kind,control:last.control?.text,status:'queued'});
   queue.push({key,seed,path:f.path});
  }
  console.log('Recovered interrupted, never-captured cases:',queue.length);
 }
 for(const seed of resumed?[]:seeds){
  try{
   await open(seed);
   const view=await capture(seed,[],seed.name,'Open the registered prototype destination. '+JSON.stringify(seed.variant||{})+'. Prototype-only synthetic UI.');
   if(!seed.variant)enqueue(seed,[],view);
   for(const sc of view.scrolls){if(sc.vertical||sc.horizontal){await execute({kind:'scroll',index:sc.index,fraction:1});await capture(seed,[{kind:'scroll',index:sc.index,fraction:1}],seed.name+' · scroll to end','Scroll the '+(sc.vertical?'vertical':'horizontal')+' content to expose every below-fold control and compact header.');}}
   console.log('SEED',seed.name,'queued',queue.length);
  }catch(error){failures.push({seed:seed.name,type:'seed',message:error.message});}
  await save();
 }
 async function worker(){while(queue.length&&manifest.length<MAX){
  const task=queue.shift();if(processed.has(task.key))continue;processed.add(task.key);
  const last=task.path.at(-1);let status='captured',message='';
  try{
   await open(task.seed);
   for(const step of task.path)await execute(step);
  }catch(error){if(!browser.isConnected()||page.isClosed()){processed.delete(task.key);queue.unshift(task);await save();throw error;}status='interaction-error';message=error.message.split('\n').slice(0,5).join(' ');failures.push({seed:task.seed.name,path:task.path,type:'interaction',message});}
  const title=(last.control?.text||last.kind)+' · '+last.kind;
  const description=`${task.seed.name} → ${task.path.map(s=>(s.kind==='fill'?'Enter '+s.value+' in ':s.kind+' ')+(s.control?.text||'')).join(' → ')}. ${last.control?.disabled?'Control is disabled in this state. ':''}${message}`;
  try{
   const view=await capture(task.seed,task.path,title,description,status);
   edges.get(task.key).status=status;
   if(status==='captured'&&task.path.length<8){
    // A view fingerprint prevents replaying every equivalent path through cycles.
    const fp=canonical(view.contextKey+'|'+view.controls.map(keyFor).join('|'));
    if(!seenViews.has(fp)){seenViews.add(fp);enqueue(task.seed,task.path,view);}
   }
  }catch(error){if(!browser.isConnected()||page.isClosed()){processed.delete(task.key);queue.unshift(task);await save();throw error;}failures.push({seed:task.seed.name,type:'capture',message:error.message});}
  const workerState=locals.getStore();if(workerState&&++workerState.count%70===0){const previous=workerState.page;workerState.page=await context.newPage();workerState.page.setDefaultTimeout(1800);workerState.page.on('pageerror',e=>workerState.errors.push(e.message));await previous.close();}
  if(manifest.length%10===0){await save();console.log('CAPTURE',manifest.length,'remaining',queue.length,'failures',failures.length);}
 }
 }
 await Promise.all(Array.from({length:Number(process.env.PROTOTYPE_WORKERS||3)},async()=>{const workerPage=await context.newPage();workerPage.setDefaultTimeout(1800);const state={page:workerPage,errors:[],count:0};workerPage.on('pageerror',e=>state.errors.push(e.message));try{await locals.run(state,worker);}finally{await state.page.close();}}));
 report.unattemptedEdges=[...edges.values()].filter(e=>e.status==='queued');report.traversalLimitReached=queue.length>0||report.unattemptedEdges.length>0;report.unvisitedRegistry={screens:report.registry.screens.filter(x=>!screenKeys.has(x)),sheets:report.registry.sheets.filter(x=>!sheetKeys.has(x)),actions:report.registry.actions.filter(x=>!actionKeys.has(x)),menus:report.registry.menus.filter(x=>!menuKeys.has(x)),liveInputs:report.registry.liveInputs.filter(x=>!liveKeys.has(x)),gates:report.registry.gates.filter(x=>!gateKeys.has(x))};
 await save();await writeFile(`${OUT}/edges.json`,JSON.stringify([...edges.values()],null,2)+'\n');console.log('DONE',manifest.length,'screenshots',failures.length,'failures',JSON.stringify(report.unvisitedRegistry));
}finally{await browser.close();server.close();}
