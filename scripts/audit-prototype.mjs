// Read-only prototype inventory. Runs the preserved supplied HTML, never the
// production app/backend. Captures observed controls, not an exhaustive graph.
import {createServer} from 'node:http';
import {once} from 'node:events';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright-core';
const sourcePath='tests/reference/original-a.html';
const source=await readFile(sourcePath);
const out='docs/prototype-parity';
await mkdir(out,{recursive:true});
const server=createServer((req,res)=>{res.writeHead(200,{'content-type':'text/html'});res.end(source);});
server.listen(0,'127.0.0.1');await once(server,'listening');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
 const page=await browser.newPage({viewport:{width:1440,height:1100},reducedMotion:'reduce'});
 await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 const base=`http://127.0.0.1:${server.address().port}`;
 async function reset(){await page.goto(base);await page.waitForFunction(()=>typeof ATLAS!=='undefined');await page.locator('.splash').waitFor({state:'detached'});}
 await reset();
 const registry=await page.evaluate(()=>({atlas:ATLAS, screens:Object.keys(R),sheets:Object.keys(SHEETS),actions:Object.keys(ACT),menus:Object.keys(MENUS),liveInputs:Object.keys(LIVE),gates:Object.keys(GATE)}));
 const entries=registry.atlas.flatMap(([group,items])=>items.map(([name,kind,arg])=>({group,name,kind,arg})));
 const states=[];
 async function observe(id,entry,variant={}){
  await reset();
  await page.evaluate(({entry,variant})=>{
   if(variant.dark)st.theme='dark';if(variant.xl)st.ts=1.25;
   applyCfg();atlasGo(entry.kind,entry.arg);
   if(variant.data){st.data=variant.data;rerender();}
   if(variant.offline)setOnline(false);
  },{entry,variant});
  // Prototype itself delays attach and context-menu mounts by 450/500ms.
  if(entry.kind==='sheet')await page.locator('#sheetw .sheet').waitFor();
  if(entry.kind==='menu')await page.locator('#menuw .menu').waitFor();
  if(entry.kind==='act')await page.waitForTimeout(100);
  const observed=await page.locator('#phone').evaluate(root=>{
   const visible=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[hidden]');
   const attributes=['data-go','data-sheet','data-act','data-menu','data-ui','data-bind','data-live','data-enter','data-back','data-tab','href'];
   const controls=Array.from(root.querySelectorAll('button,input,textarea,select,a,[data-go],[data-act],[data-sheet],[data-menu],[data-bind]')).filter(visible).map((e,index)=>({index,tag:e.tagName.toLowerCase(),role:e.getAttribute('role'),label:e.getAttribute('aria-label'),text:(e.innerText||'').replace(/\s+/g,' ').trim(),placeholder:e.getAttribute('placeholder'),type:e.getAttribute('type'),disabled:e.disabled||e.getAttribute('aria-disabled')==='true',handlers:Object.fromEntries(attributes.filter(a=>e.hasAttribute(a)).map(a=>[a,e.getAttribute(a)]))}));
   return {text:root.innerText,controls};
  });
  states.push({id,...entry,variant,...observed});
 }
 for(const [i,e]of entries.entries()){await observe(`a-${String(i+1).padStart(2,'0')}`,e);console.log('Observed',i+1,e.name);}
 for(const tab of ['pulse','chats','campus','explore'])for(const [name,variant]of Object.entries({dark:{dark:true},xl:{xl:true},loading:{data:'loading'},empty:{data:'empty'},error:{data:'error'},offline:{offline:true}}))await observe(`${tab}-${name}`,{name:tab,kind:'tab',arg:tab},variant);
 const report={reference:sourcePath,sha256:createHash('sha256').update(source).digest('hex'),scope:'Observed atlas states + root dark/XL/loading/empty/error/offline variants. Not exhaustive tap graph. Hardware frame is reference-only.',registry,states};
 await writeFile(`${out}/reference-inventory.json`,JSON.stringify(report,null,2)+'\n');
 const quote=x=>'"'+String(x??'').replaceAll('"','""')+'"';
 const rows=[['state','screen','variant','control_index','element','label','text','placeholder','handlers','status']];
 for(const state of states)for(const c of state.controls)rows.push([state.id,state.name,JSON.stringify(state.variant),c.index,c.tag,c.label,c.text,c.placeholder,JSON.stringify(c.handlers),'observed reference; implementation not certified']);
 await writeFile(`${out}/reference-controls.csv`,rows.map(r=>r.map(quote).join(',')).join('\n')+'\n');
 console.log('Observed states',states.length,'control occurrences',rows.length-1);
} finally {await browser.close();server.close();}
