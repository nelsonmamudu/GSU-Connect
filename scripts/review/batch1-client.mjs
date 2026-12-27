const $=id=>document.getElementById(id);
const [matrix,config]=await Promise.all([fetch('/docs/prototype-parity/batch1/review-matrix.json').then(r=>r.json()),fetch('/__review-config').then(r=>r.json())]);
for(const row of matrix){const option=document.createElement('option');option.value=row.reference_state;option.textContent=`${row.reference_state} · ${row.name}`;$('scenario').append(option);}
let generation=0;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const visible=node=>!!node&&node.getClientRects().length>0;
async function until(fn,timeout=25000){const start=performance.now();while(performance.now()-start<timeout){const result=fn();if(result)return result;await sleep(80);}throw Error('Destination did not become available. Reset or inspect the full app.');}
function exactButton(doc,name){return [...doc.querySelectorAll('button')].find(b=>visible(b)&&(name instanceof RegExp?name.test(b.getAttribute('aria-label')||b.textContent.trim()):(b.getAttribute('aria-label')===name||b.textContent.trim()===name)));}
async function click(doc,name){const button=await until(()=>exactButton(doc,name));button.click();await sleep(170);}
// The source calls its home root "Pulse"; the app ships it as "Home". Map the
// source's root names onto the labels the app's primary navigation uses, and
// click the visible bar only — the app keeps a second, inert copy of the dock
// for its collapse animation, and clicking that one navigates nowhere.
const ROOT_LABELS={pulse:'Home'};
async function root(doc,name){const label=ROOT_LABELS[name.toLowerCase()]||name;const button=await until(()=>[...doc.querySelectorAll('nav[aria-label="Primary navigation"] button')].find(b=>visible(b)&&b.getAttribute('aria-label')===label));button.click();await sleep(200);}
async function loaded(frame,url){await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Frame did not load')),45000);frame.onload=()=>{clearTimeout(timer);resolve();};frame.src=url;});}
function defaults(){const row=matrix.find(r=>r.reference_state===$('scenario').value),variant=JSON.parse(row.variant);$('theme').value=variant.dark?'dark':'light';$('xl').checked=!!variant.xl;$('mode').value=variant.offline?'offline':variant.data||'normal';}
async function navigateApp(row,doc){
 const arg=row.argument;
 if(row.kind==='tab')return root(doc,arg[0].toUpperCase()+arg.slice(1));
 if(row.reference_state==='a-10')return click(doc,/^Notifications(?:, \d+ unread)?$/);
 if(row.reference_state==='a-11'||row.reference_state==='a-12'){
  await click(doc,'Search people and campus');
  const field=await until(()=>doc.querySelector('input[aria-label="Search campus"]'));
  if(row.reference_state==='a-12'){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(field,'CSC');field.dispatchEvent(new Event('input',{bubbles:true}));await sleep(600);}return;
 }
 if(row.reference_state==='a-38'){await root(doc,'Explore');return click(doc,'Faculty and role filters');}
 if(row.reference_state==='a-39')return click(doc,'Create');
 await root(doc,'Chats');
 if(row.reference_state==='a-18')return click(doc,'New chat');
 if(row.reference_state==='a-19'){await click(doc,'New chat');return click(doc,'New group');}
 const names={cls200:'200L Environmental Management',csc205:'CSC 205 Study Group',fatima:'Fatima Abdullahi',sci:'Science Faculty'};
 const key=arg.split(':')[1]||'cls200',name=names[key]||names.cls200;
 const chat=await until(()=>[...doc.querySelectorAll('[data-chat-row-id] button')].find(b=>visible(b)&&b.textContent.includes(name))||[...doc.querySelectorAll('button')].find(b=>visible(b)&&b.textContent.includes(name)));
 chat.click();await until(()=>doc.querySelector('textarea[aria-label="Message"]')||exactButton(doc,'Open info for '+name));await sleep(250);
 if(row.reference_state==='a-17')return click(doc,'Open info for '+name);
 if(row.reference_state==='a-20')return click(doc,'Attach');
 if(row.reference_state==='a-21'){
  const message=await until(()=>[...doc.querySelectorAll('[aria-label^="Message from you:"]')].find(visible));
  message.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:message.getBoundingClientRect().x+10,clientY:message.getBoundingClientRect().y+10}));
 }
}
async function render(){
 const current=++generation,row=matrix.find(r=>r.reference_state===$('scenario').value),theme=$('theme').value,xl=$('xl').checked,mode=$('mode').value;
 $('title').textContent=row.name;$('scope').textContent=row.implementation_status;$('gap').textContent='Still needs review: '+row.required_next_evidence;
 $('status').dataset.failed='false';$('status').textContent='Resetting the local dataset and opening both destinations…';$('reload').disabled=true;
 const width=Number($('width').value);for(const id of ['reference','implementation'])$(id).style.width=width+'px';
 const url=`/__app?theme=${theme}&xl=${xl?1:0}&reviewSession=${encodeURIComponent(config.sessionId)}`;$('full-app').href=url;
 history.replaceState(null,'','#'+row.reference_state);
 try{
  await fetch('/__review-seed',{method:'POST',headers:{'Content-Type':'application/json','X-GSU-Review-Session':config.sessionId},body:JSON.stringify({mode})}).then(r=>{if(!r.ok)throw Error('Could not reset synthetic review');});
  await Promise.all([loaded($('reference'),'/__prototype'),loaded($('implementation'),url)]);
  if(current!==generation)return;
  const ref=$('reference').contentWindow,app=$('implementation').contentWindow,doc=app.document;
  await until(()=>typeof ref.atlasGo==='function'&&!ref.document.querySelector('.splash'));
  ref.eval(`st.theme=${JSON.stringify(theme)};st.ts=${xl?1.25:1};st.data=${JSON.stringify(['empty','loading','error'].includes(mode)?mode:'normal')};applyCfg();`);
  ref.atlasGo(row.kind,row.argument);if(mode==='offline')ref.setOnline(false);
  await navigateApp(row,doc);
  if(mode==='offline'){app.__reviewOffline=true;app.dispatchEvent(new Event('offline'));}
  await sleep(500);
  $('status').textContent=`${row.reference_state} · ${width} × 852 · ${theme}${xl?' · large text':''} · ${mode}. Both panels are interactive. ${mode==='loading'?'App loading is a real 3.5 second delay; the source skeleton is static.':''}`;
  document.documentElement.dataset.reviewReady=row.reference_state;
 }catch(error){$('status').dataset.failed='true';$('status').textContent=error.message;}
 finally{$('reload').disabled=false;}
}
$('scenario').addEventListener('change',()=>{defaults();render();});for(const id of ['theme','width','mode','xl'])$(id).addEventListener('change',render);
$('reload').addEventListener('click',render);$('back').addEventListener('click',()=>{const doc=$('implementation').contentDocument;const back=[...doc.querySelectorAll('button')].find(b=>visible(b)&&/^(Back|Close)/.test(b.getAttribute('aria-label')||''));back?.click();});
const initial=location.hash.slice(1);if(matrix.some(r=>r.reference_state===initial))$('scenario').value=initial;defaults();render();
window.__batch1Review={matrix,config,render};
