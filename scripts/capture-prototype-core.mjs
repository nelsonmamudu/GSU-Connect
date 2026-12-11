// Paired actual browser renders. The reference's simulated OS chrome alone is
// removed, so both pages use the same available web viewport. No app CSS/data
// is patched by the capture. Synthetic HTTP is local-only.
import {createServer as httpServer} from 'node:http';
import {once} from 'node:events';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {chatsDouble} from '../tests/chats-list-fixture.mjs';
const out=process.env.PARITY_CAPTURE_DIR||'qa-tour/reference/parity-batch1';
await mkdir(out,{recursive:true});
const source=await readFile('tests/reference/original-a.html','utf8');
const {handler}=chatsDouble();const api=httpServer(handler);api.listen(0,'127.0.0.1');await once(api,'listening');
const referencePlugin={name:'preserved-reference',configureServer(server){server.middlewares.use('/__prototype',(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(source);});}};
const vite=await createServer({cacheDir:'node_modules/.vite-parity-core',plugins:[referencePlugin],define:{'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(`http://127.0.0.1:${api.address().port}`),'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('fixture-only')},server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
await vite.listen();const base=`http://127.0.0.1:${vite.httpServer.address().port}`;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
const results=[];
try{
 for(const dark of [false,true]){
 const context=await browser.newContext({viewport:{width:393,height:852},colorScheme:dark?'dark':'light',reducedMotion:'reduce',serviceWorkers:'block'});
 await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 const p=await context.newPage();p.setDefaultTimeout(20000);
 await p.addInitScript(dark=>{localStorage.setItem('gsu_theme',dark?'dark':'light');localStorage.setItem('gsu_recovery_prompt_dismissed','1');},dark);
 p.on('pageerror',e=>console.error('App page error:',e.message));
 await p.goto(base);await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.getByLabel('Matric number, staff ID or email').fill('UG25/QAT/9101');await p.locator('#password').fill('Campus123');await p.locator('form button[type=submit]').click();
 const nav=p.getByRole('navigation',{name:'Primary navigation'});await nav.waitFor();
 const ref=await context.newPage();
 for(const tab of ['pulse','chats','campus','explore']){
  await ref.goto(base+'/__prototype');await ref.locator('.splash').waitFor({state:'detached'});
  await ref.evaluate(({tab,dark})=>{st.theme=dark?'dark':'light';applyCfg();switchTab(tab);}, {tab,dark});
  await ref.addStyleTag({content:'#stage{padding:0} .panel,.ctl-toggle,.status,.island,.hind{display:none!important} #phone{width:393px;height:852px;max-height:none;border-radius:0;box-shadow:none} .nav{height:44px;padding:0 14px} .scroll{padding-top:44px}'});
  await ref.locator('#phone').screenshot({path:`${out}/${tab}-${dark?'dark':'light'}-reference.png`,animations:'disabled'});
  await nav.getByRole('button',{name:tab[0].toUpperCase()+tab.slice(1),exact:true}).click();await p.getByRole('heading',{name:tab[0].toUpperCase()+tab.slice(1),exact:true}).waitFor();
  if(tab==='chats')await p.getByRole('button',{name:'Join class',exact:true}).waitFor();
  if(tab==='explore')await p.getByRole('region',{name:'Study buddies'}).waitFor();
  await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:`${out}/${tab}-${dark?'dark':'light'}-app.png`,animations:'disabled'});
  results.push({tab,dark,reference:await ref.locator('#phone').innerText(),implementation:await p.locator('body').innerText(),fonts:await p.locator('body').evaluate(e=>getComputedStyle(e).fontFamily)});
 }
 // These are additional paired destinations, not data-matched pixel assertions.
 await nav.getByRole('button',{name:'Chats',exact:true}).click();
 await p.getByRole('button',{name:/^Room: 200L/}).click();
 await p.locator('[data-chat-bubble="m1"]').waitFor();
 await ref.evaluate(()=>atlasGo('nav','chat:cls200'));
 await ref.locator('#phone').screenshot({path:`${out}/thread-${dark?'dark':'light'}-reference.png`,animations:'disabled'});
 await p.screenshot({path:`${out}/thread-${dark?'dark':'light'}-app.png`,animations:'disabled'});
 await p.getByRole('button',{name:/^Open info for 200L/}).click();
 await p.getByRole('region',{name:'Chat info',exact:true}).waitFor();
 await ref.evaluate(()=>atlasGo('nav','chatinfo:cls200'));
 await ref.locator('#phone').screenshot({path:`${out}/chat-info-${dark?'dark':'light'}-reference.png`,animations:'disabled'});
 await p.screenshot({path:`${out}/chat-info-${dark?'dark':'light'}-app.png`,animations:'disabled'});
 await p.getByRole('button',{name:'Close group info',exact:true}).click();await p.getByRole('region',{name:'Chat info',exact:true}).waitFor({state:'detached'});
 await p.getByRole('button',{name:'Back to chats',exact:true}).click();
 await p.getByRole('button',{name:'Join class',exact:true}).click();await p.getByRole('dialog',{name:'New chat',exact:true}).waitFor();
 await ref.evaluate(()=>atlasGo('sheet','newchat'));await ref.locator('#sheetw .sheet').waitFor();
 await ref.locator('#phone').screenshot({path:`${out}/new-chat-${dark?'dark':'light'}-reference.png`,animations:'disabled'});
 await p.screenshot({path:`${out}/new-chat-${dark?'dark':'light'}-app.png`,animations:'disabled'});
 await context.close();
 }
 await writeFile(`${out}/capture.json`,JSON.stringify({scope:'Same 393×852 CSS viewport. Reference simulated OS chrome removed only. App uses unmodified production shell against local synthetic HTTP; content is NOT fully data-matched and these are not pixel-parity certificates.',results},null,2)+'\n');
}finally{await browser.close();await vite.close();api.close();}
