// Source-derived people and actual shell; only the source's simulated OS/frame
// is removed. No production CSS overrides, invitation writes or fake success.
import {createServer as httpServer} from 'node:http';
import {once} from 'node:events';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {chatsDouble} from '../tests/chats-list-fixture.mjs';
import {seedReferenceMessaging,messagingEpoch} from '../tests/prototype-messaging-fixture.mjs';
const out=process.env.PARITY_NEW_GROUP_DIR||'qa-tour/reference/parity-new-group';await mkdir(out,{recursive:true});
const source=await readFile('tests/reference/original-a.html','utf8');const {state,handler}=chatsDouble();
const api=httpServer(handler);api.listen(0,'127.0.0.1');await once(api,'listening');
const vite=await createServer({cacheDir:'node_modules/.vite-capture-new-group',plugins:[{name:'preserved-reference',configureServer(s){s.middlewares.use('/__prototype',(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(source);});}}],define:{
  'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(`http://127.0.0.1:${api.address().port}`),
  'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('fixture-only'),
},server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
await vite.listen();const base=`http://127.0.0.1:${vite.httpServer.address().port}`;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});const results=[],errors=[];
try{
 for(const dark of [false,true]){
  const context=await browser.newContext({viewport:{width:393,height:852},colorScheme:dark?'dark':'light',reducedMotion:'reduce',serviceWorkers:'block'});
  await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const ref=await context.newPage();await ref.goto(base+'/__prototype');await ref.locator('.splash').waitFor({state:'detached'});
  seedReferenceMessaging(state,await ref.evaluate(()=>({people:PEOPLE,chats:CHATS,messages:MSGS})));
  await ref.evaluate(dark=>{st.theme=dark?'dark':'light';applyCfg();switchTab('chats');atlasGo('nav','newgroup');},dark);
  await ref.addStyleTag({content:'#stage{padding:0} .panel,.ctl-toggle,.status,.island,.hind{display:none!important} #phone{width:393px;height:852px;max-height:none;border-radius:0;box-shadow:none} .nav{height:44px;padding:0 14px} .scroll{padding-top:44px}'});
  const app=await context.newPage();app.setDefaultTimeout(20000);app.on('pageerror',e=>errors.push(e.message));await app.clock.setFixedTime(new Date(messagingEpoch));
  await app.addInitScript(dark=>localStorage.setItem('gsu_theme',dark?'dark':'light'),dark);
  await app.goto(base);await app.getByRole('button',{name:'Sign in',exact:true}).click();await app.locator('#idNumber').fill('UG25/QAT/9101');await app.locator('#password').fill('Campus123');await app.locator('form button[type=submit]').click();
  await app.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'Chats',exact:true}).click();await app.getByRole('button',{name:'New group',exact:true}).click();
  const screen=app.getByRole('region',{name:'New group',exact:true});await screen.waitFor();
  await screen.getByRole('group',{name:'Available members',exact:true}).getByRole('button',{name:/Ibrahim Sani/}).waitFor();
  async function pair(name){
    await app.mouse.move(390,840);await ref.mouse.move(390,840);
    await app.evaluate(()=>document.fonts.ready);await app.screenshot({path:`${out}/${name}-${dark?'dark':'light'}-app.png`,animations:'disabled'});
    await ref.locator('#phone').screenshot({path:`${out}/${name}-${dark?'dark':'light'}-reference.png`,animations:'disabled'});
    results.push({name,dark,implementation:await screen.innerText(),reference:await ref.locator('#phone').innerText()});console.log('Captured',name,dark?'dark':'light');
  }
  await pair('empty');
  await screen.getByLabel('Group Name').fill('SLT Final Year Project');
  await ref.locator('.screen:not([hidden]) [data-bind="ngName"]').fill('SLT Final Year Project');await pair('named');
  await screen.getByRole('group',{name:'Available members',exact:true}).getByRole('button',{name:/Ibrahim Sani/}).click();
  await ref.locator('.screen:not([hidden]) [data-act="ngTog:ibrahim"]').click();await pair('selected');
  await screen.getByRole('group',{name:'Available members',exact:true}).getByRole('button',{name:/Fatima Abdullahi/}).click();
  await ref.locator('.screen:not([hidden]) [data-act="ngTog:fatima"]').click();await pair('two-selected');
  await context.close();
 }
 if(errors.length)throw Error(errors.join('\n'));
 await writeFile(`${out}/capture.json`,JSON.stringify({source:'tests/reference/original-a.html',sha256:createHash('sha256').update(source).digest('hex'),scope:'393×852; 4 states × light/dark, real shell/local REST, source-derived identities; NOT pixel or end-to-end parity acceptance.',limitations:[
  'Source hardcodes six people in curated order; production uses the authorized approved directory, alphabetically sorted, with a real search field.',
  'Production accurately explains accept/decline invitations, not direct membership or an unavailable invitation link.',
  'Backend requires at least two name characters. Source allows one.',
  'Production preserves accessible 44pt targets; source chips/radio/button artwork may be smaller.',
  'No creation comparison: source fabricates immediate members and a welcome message; real writes and failures are checked separately against a local HTTP double.',
 ],results},null,2)+'\n');
}finally{await browser.close();await vite.close();api.close();}
