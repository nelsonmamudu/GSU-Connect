// Actual signed-in shell vs preserved source, using source-derived local HTTP
// records. No app styles are changed; only the reference's simulated OS frame.
import {createServer as httpServer} from 'node:http';
import {once} from 'node:events';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {chatsDouble} from '../tests/chats-list-fixture.mjs';
import {seedReferenceDiscovery} from '../tests/prototype-discovery-fixture.mjs';
import {messagingEpoch} from '../tests/prototype-messaging-fixture.mjs';
const out=process.env.PARITY_DISCOVERY_DIR||'qa-tour/reference/parity-discovery';
await mkdir(out,{recursive:true});
const source=await readFile('tests/reference/original-a.html','utf8');
const {state,handler}=chatsDouble();const api=httpServer(handler);api.listen(0,'127.0.0.1');await once(api,'listening');
const vite=await createServer({cacheDir:'node_modules/.vite-capture-discovery',plugins:[{name:'preserved-reference',configureServer(s){s.middlewares.use('/__prototype',(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(source);});}}],define:{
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
  corpus=seedReferenceDiscovery(state,await ref.evaluate(()=>({people:PEOPLE,chats:CHATS,messages:MSGS,notices:NOTICES,posts:POSTS,library:LIB})));
  await ref.evaluate(dark=>{st.theme=dark?'dark':'light';st.ui.recents=[];applyCfg();switchTab('explore');},dark);
  await ref.addStyleTag({content:'#stage{padding:0} .panel,.ctl-toggle,.status,.island,.hind{display:none!important} #phone{width:393px;height:852px;max-height:none;border-radius:0;box-shadow:none} .nav{height:44px;padding:0 14px} .scroll{padding-top:44px}'});
  const app=await context.newPage();app.setDefaultTimeout(20000);app.on('pageerror',e=>errors.push(e.message));
  await app.clock.setFixedTime(new Date(messagingEpoch));await app.addInitScript(dark=>localStorage.setItem('gsu_theme',dark?'dark':'light'),dark);
  await app.goto(base);await app.getByRole('button',{name:'Sign in',exact:true}).click();await app.locator('#idNumber').fill('UG25/QAT/9101');await app.locator('#password').fill('Campus123');await app.locator('form button[type=submit]').click();
  const nav=app.getByRole('navigation',{name:'Primary navigation'});await nav.getByRole('button',{name:'Explore',exact:true}).click();await app.getByRole('region',{name:'Study buddies',exact:true}).waitFor();
  async function pair(name){
    // Source transitions keep outgoing screens mounted for 370–430 ms,
    // even with prefers-reduced-motion. Capture only the settled destination.
    await ref.waitForTimeout(460);
    await app.evaluate(()=>document.fonts.ready);
    await app.screenshot({path:`${out}/${name}-${dark?'dark':'light'}-app.png`,animations:'disabled'});
    await ref.locator('#phone').screenshot({path:`${out}/${name}-${dark?'dark':'light'}-reference.png`,animations:'disabled'});
    const geometry=async(page,selector)=>page.locator(selector).evaluateAll(es=>es.slice(0,20).map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {text:e.innerText?.slice(0,90),x:r.x,y:r.y,width:r.width,height:r.height,font:s.fontSize,lineHeight:s.lineHeight}}));
    results.push({name,dark,layout:{implementation:await geometry(app,'.gx-search-results h2,.gx-search-results .gx-list-row'),reference:await geometry(ref,'.tabroot:not([hidden]) .screen:not([hidden]) .shd,.tabroot:not([hidden]) .screen:not([hidden]) #sres .row')},implementation:await app.locator('body').innerText(),reference:await ref.locator('#phone').innerText()});console.log('Captured',name,dark?'dark':'light');
  }
  await pair('explore');
  await ref.locator('.screen:not([hidden]) [data-set="dirFilter:lec"]').last().click();await app.getByRole('tablist',{name:'Directory sections'}).getByRole('tab',{name:'Lecturers',exact:true}).click();await pair('directory-lecturers');
  await ref.locator('.screen:not([hidden]) [data-set="dirFilter:all"]').last().click();await app.getByRole('tablist',{name:'Directory sections'}).getByRole('tab',{name:'All',exact:true}).click();
  await ref.evaluate(()=>openSheet('filters'));await ref.locator('#sheetw .sheet').waitFor();await app.getByRole('button',{name:'Faculty and role filters',exact:true}).click();await app.getByRole('dialog',{name:'Filters',exact:true}).waitFor();await pair('filters');
  await ref.locator('#sheetw [data-set="flt_Role:Students"]').click();await app.getByRole('dialog',{name:'Filters',exact:true}).getByRole('button',{name:'Students',exact:true}).click();await pair('filters-students');
  await app.getByRole('dialog',{name:'Filters',exact:true}).getByRole('button',{name:'Reset',exact:true}).click();await app.getByRole('dialog',{name:'Filters',exact:true}).getByRole('button',{name:'Show results',exact:true}).click();
  await ref.evaluate(()=>{st.ui.flt_Role='All';closeSheet(true);});
  await ref.locator('.screen:not([hidden]) [data-go="search"]').last().click();await app.getByRole('button',{name:'Name, department or course code',exact:true}).click();
  const search=app.getByRole('searchbox',{name:'Search campus',exact:true});await search.waitFor();await pair('search-empty');
  await ref.locator('#sq').fill('CSC');await search.fill('CSC');await app.getByRole('region',{name:'People results',exact:true}).waitFor();await app.getByRole('status').filter({hasText:'Searching campus directory…'}).waitFor({state:'detached'});await pair('search-csc');
  await ref.locator('.screen:not([hidden]) [data-go="user:ibrahim"]').last().click();
  await app.getByRole('region',{name:'People results',exact:true}).getByRole('button',{name:/Ibrahim Sani/}).click();await app.getByRole('dialog',{name:'Ibrahim Sani profile',exact:true}).waitFor();await pair('search-profile');
  await app.keyboard.press('Escape');await ref.evaluate(()=>pop());await ref.waitForTimeout(460);
  await ref.locator('#sq').fill('zzzznotfound');await search.fill('zzzznotfound');await app.getByRole('heading',{name:'No results for “zzzznotfound”',exact:true}).waitFor();await pair('search-no-results');
  await app.getByRole('button',{name:'Clear search',exact:true}).first().click();await ref.locator('#sq').fill('');
  // Explicit synthetic history, not production defaults or a popularity claim.
  await search.fill('CSC 205');await search.press('Enter');await app.getByRole('button',{name:'Clear search',exact:true}).first().click();
  await ref.evaluate(()=>{st.ui.recents=['CSC 205'];st.ui.sq='';LIVE.search('');});await pair('search-recent');
  await context.close();
 }
 if(errors.length)throw Error(errors.join('\n'));
 await writeFile(`${out}/capture.json`,JSON.stringify({source:'tests/reference/original-a.html',sha256:createHash('sha256').update(source).digest('hex'),scope:'393×852 actual signed-in shell and components with source-derived local HTTP. No production CSS patches. Evidence, not full pixel/action certification.',limitations:corpus.limitations,results},null,2)+'\n');
}finally{await browser.close();await vite.close();api.close();}
