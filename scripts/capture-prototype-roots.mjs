// Actual signed-in shell vs preserved source, using source-derived local HTTP
// records. No app styles are changed; only the reference's simulated OS frame.
import {createServer as httpServer} from 'node:http';
import {once} from 'node:events';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {chatsDouble} from '../tests/chats-list-fixture.mjs';
import {seedReferenceRoots,rootsEpoch} from '../tests/prototype-roots-fixture.mjs';
const out=process.env.PARITY_ROOTS_DIR||'qa-tour/reference/parity-roots';
await mkdir(out,{recursive:true});
const source=await readFile('tests/reference/original-a.html','utf8');
const {state,handler}=chatsDouble();const api=httpServer(handler);api.listen(0,'127.0.0.1');await once(api,'listening');
const vite=await createServer({cacheDir:'node_modules/.vite-capture-roots',plugins:[{name:'preserved-reference',configureServer(s){s.middlewares.use('/__prototype',(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(source);});}}],define:{
  'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(`http://127.0.0.1:${api.address().port}`),'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('fixture-only'),
},server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
await vite.listen();const base=`http://127.0.0.1:${vite.httpServer.address().port}`;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
const results=[],errors=[];let corpus;
try {
 for(const dark of [false,true]){
  const context=await browser.newContext({viewport:{width:393,height:852},colorScheme:dark?'dark':'light',reducedMotion:'reduce',serviceWorkers:'block'});
  await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const ref=await context.newPage();await ref.goto(base+'/__prototype');await ref.locator('.splash').waitFor({state:'detached'});
  corpus=seedReferenceRoots(state,await ref.evaluate(()=>({people:PEOPLE,chats:CHATS,messages:MSGS,notices:NOTICES,posts:POSTS,library:LIB,timetable:TT,events:EVENTS,moments:MOMENTS})));
  await ref.evaluate(dark=>{st.theme=dark?'dark':'light';st.ui.recents=[];applyCfg();switchTab('pulse');},dark);
  await ref.addStyleTag({content:'#stage{padding:0} .panel,.ctl-toggle,.status,.island,.hind{display:none!important} #phone{width:393px;height:852px;max-height:none;border-radius:0;box-shadow:none} .nav{height:44px;padding:0 14px} .scroll{padding-top:44px}'});
  const app=await context.newPage();app.setDefaultTimeout(20000);app.on('pageerror',e=>errors.push(e.message));
  await app.clock.setFixedTime(new Date(rootsEpoch));await app.addInitScript(dark=>localStorage.setItem('gsu_theme',dark?'dark':'light'),dark);
  await app.goto(base);await app.getByRole('button',{name:'Sign in',exact:true}).click();await app.locator('#idNumber').fill('UG25/QAT/9101');await app.locator('#password').fill('Campus123');await app.locator('form button[type=submit]').click();
  const nav=app.getByRole('navigation',{name:'Primary navigation'});await nav.getByRole('button',{name:'Pulse',exact:true}).click();await app.locator('[data-pulse-post]').first().waitFor();await app.getByText('Ibrahim',{exact:true}).first().waitFor();
  async function pair(name){
    // Source transitions keep outgoing screens mounted for 370–430 ms,
    // even with prefers-reduced-motion. Capture only the settled destination.
    await ref.waitForTimeout(460);
    await app.evaluate(()=>document.fonts.ready);
    await app.screenshot({path:`${out}/${name}-${dark?'dark':'light'}-app.png`,animations:'disabled'});
    await ref.locator('#phone').screenshot({path:`${out}/${name}-${dark?'dark':'light'}-reference.png`,animations:'disabled'});
    const geometry=async(page,selector)=>page.locator(selector).evaluateAll(es=>es.slice(0,20).map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {text:e.innerText?.slice(0,90),x:r.x,y:r.y,width:r.width,height:r.height,font:s.fontSize,lineHeight:s.lineHeight}}));
    results.push({name,dark,layout:{implementation:await geometry(app,'[data-pulse-feed],.gx-story-rail,[data-campus-countdown],.gx-tl-item'),reference:await geometry(ref,'.tabroot:not([hidden]) .screen:not([hidden]) .stories,.tabroot:not([hidden]) .screen:not([hidden]) .hero,.tabroot:not([hidden]) .screen:not([hidden]) .tl .it')},implementation:await app.locator('body').innerText(),reference:await ref.locator('#phone').innerText()});console.log('Captured',name,dark?'dark':'light');
  }
  await pair('pulse-for-you');
  const tabs=app.getByRole('tablist',{name:'Pulse sections',exact:true});
  for(const [key,label] of [['dept','My dept'],['whispers','Whispers']]){
    await ref.locator(`.screen:not([hidden]) [data-set="pulseTab:${key}"]`).last().click();await tabs.getByRole('tab',{name:label,exact:true}).click();await pair('pulse-'+key);
  }
  await tabs.getByRole('tab',{name:'For you',exact:true}).click();await ref.locator('.screen:not([hidden]) [data-set="pulseTab:foryou"]').last().click();
  await app.getByRole('button',{name:/What's happening on campus\?/}).click();await app.getByRole('dialog',{name:'New post',exact:true}).waitFor();await ref.locator('.screen:not([hidden]) button[data-sheet="composer:post"]').last().click();await ref.locator('#sheetw .sheet').waitFor();await pair('pulse-composer');
  await app.keyboard.press('Escape');await ref.evaluate(()=>closeSheet(true));
  await nav.getByRole('button',{name:'Campus',exact:true}).click();await app.locator('[data-campus-countdown]').waitFor();await ref.evaluate(()=>switchTab('campus'));await pair('campus');
  await app.getByRole('button',{name:/^Check in to /}).click();await app.getByRole('dialog',{name:'Class check-in',exact:true}).waitFor();await ref.locator('.screen:not([hidden]) [data-sheet="checkin"]').last().click();await ref.locator('#sheetw .sheet').waitFor();await pair('campus-checkin');
  await app.getByRole('dialog',{name:'Class check-in',exact:true}).getByRole('button',{name:/^Check in to /}).click();await ref.locator('#sheetw [data-act="checkinDo"]').click();await app.getByRole('dialog').getByText("You're checked in",{exact:true}).waitFor();await pair('campus-checkin-local-mark');
  await app.keyboard.press('Escape');await ref.evaluate(()=>closeSheet(true));
  await app.getByRole('region',{name:'Your toolkit',exact:true}).scrollIntoViewIfNeeded();await ref.evaluate(()=>document.querySelector('.tabroot:not([hidden]) .screen:not([hidden]) .tl').scrollIntoView({block:'start'}));await pair('campus-toolkit');
  await context.close();
 }
 if(errors.length)throw Error(errors.join('\n'));
 await writeFile(`${out}/capture.json`,JSON.stringify({source:'tests/reference/original-a.html',sha256:createHash('sha256').update(source).digest('hex'),scope:'393×852 actual signed-in shell with source-derived synthetic local HTTP. No app CSS patched. Root comparison evidence, not parity certification.',limitations:corpus.limitations,results},null,2)+'\n');
}finally{await browser.close();await vite.close();api.close();}
