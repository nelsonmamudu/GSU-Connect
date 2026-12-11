// Paired messaging evidence with people/room/message text derived from the
// executable source, not arbitrary regression fixtures. Does not patch app CSS.
import {createServer as httpServer} from 'node:http';
import {once} from 'node:events';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {chatsDouble} from '../tests/chats-list-fixture.mjs';
import {seedReferenceMessaging,messagingEpoch} from '../tests/prototype-messaging-fixture.mjs';
const out=process.env.PARITY_MESSAGING_DIR||'qa-tour/reference/parity-messaging';
await mkdir(out,{recursive:true});
const source=await readFile('tests/reference/original-a.html','utf8');
const {state,handler}=chatsDouble();
const api=httpServer(handler);api.listen(0,'127.0.0.1');await once(api,'listening');
const vite=await createServer({cacheDir:'node_modules/.vite-capture-messaging',plugins:[{name:'preserved-reference',configureServer(s){s.middlewares.use('/__prototype',(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(source);});}}],define:{
  'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(`http://127.0.0.1:${api.address().port}`),
  'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('fixture-only'),
},server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
await vite.listen();const base=`http://127.0.0.1:${vite.httpServer.address().port}`;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
const results=[];const errors=[];let corpus;
try {
 for(const dark of [false,true]) {
  const context=await browser.newContext({viewport:{width:393,height:852},colorScheme:dark?'dark':'light',reducedMotion:'reduce',serviceWorkers:'block'});
  await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const ref=await context.newPage();await ref.goto(base+'/__prototype');await ref.locator('.splash').waitFor({state:'detached'});
  const reference=await ref.evaluate(()=>({people:PEOPLE,chats:CHATS,messages:MSGS}));
  corpus=seedReferenceMessaging(state,reference);
  await ref.evaluate(dark=>{st.theme=dark?'dark':'light';applyCfg();switchTab('chats');},dark);
  await ref.addStyleTag({content:'#stage{padding:0} .panel,.ctl-toggle,.status,.island,.hind{display:none!important} #phone{width:393px;height:852px;max-height:none;border-radius:0;box-shadow:none} .nav{height:44px;padding:0 14px} .scroll{padding-top:44px}'});
  const app=await context.newPage();app.setDefaultTimeout(20000);app.on('pageerror',e=>errors.push(e.message));
  // Time alone is fixed for equal Today/date formatting. No requests/actions,
  // delivery receipts or app view styles are altered in the browser.
  await app.clock.setFixedTime(new Date(messagingEpoch));
  await app.addInitScript(dark=>localStorage.setItem('gsu_theme',dark?'dark':'light'),dark);
  await app.goto(base);await app.getByRole('button',{name:'Sign in',exact:true}).click();await app.locator('#idNumber').fill('UG25/QAT/9101');await app.locator('#password').fill('Campus123');await app.locator('form button[type=submit]').click();
  const nav=app.getByRole('navigation',{name:'Primary navigation'});await nav.getByRole('button',{name:'Chats',exact:true}).click();
  await app.getByRole('button',{name:/^Room: Science Faculty/}).waitFor();
  async function pair(name){
    await app.evaluate(()=>document.fonts.ready);
    await app.screenshot({path:`${out}/${name}-${dark?'dark':'light'}-app.png`,animations:'disabled'});
    await ref.locator('#phone').screenshot({path:`${out}/${name}-${dark?'dark':'light'}-reference.png`,animations:'disabled'});
    results.push({name,dark,implementation:await app.locator('body').innerText(),reference:await ref.locator('#phone').innerText()});
    console.log('Captured',name,dark?'dark':'light');
  }
  await pair('chats');
  for(const [id,title] of [['cls200','200L'],['csc205','CSC 205 Study Group'],['fatima','Fatima Abdullahi'],['sci','Science Faculty']]) {
    await ref.evaluate(id=>atlasGo('nav',`chat:${id}`),id);
    if(id==='cls200')await app.getByRole('button',{name:/^Room: 200L/}).click();
    else await app.locator('button[class*="min-h-[76px]"]',{hasText:title}).first().click();
    await app.getByRole('textbox',{name:'Message',exact:true}).waitFor();
    await app.locator('[data-chat-bubble]').first().waitFor();await pair(`thread-${id}`);
    if(id==='cls200') {
      await ref.locator('.screen:not([hidden]) [data-menu="msg:cls200:2"]').click({button:'right'});await ref.locator('#menuw .menu').waitFor();
      await app.locator(`[data-chat-bubble="${corpus.messageIds['cls200:2']}"]`).click({button:'right'});await app.getByRole('dialog',{name:'Message actions',exact:true}).waitFor();await pair('message-menu');
      await app.getByRole('dialog',{name:'Message actions',exact:true}).getByRole('button',{name:'Message info',exact:true}).click();
      await app.getByRole('dialog',{name:'Message info',exact:true}).waitFor();await ref.evaluate(()=>{closeMenu();openSheet('minfo');});await ref.locator('#sheetw .sheet').waitFor();await pair('message-info');
      await app.keyboard.press('Escape');await app.getByRole('dialog').waitFor({state:'detached'});
      await ref.evaluate(()=>{closeSheet(true);atlasGo('nav','chatinfo:cls200');});
      await app.getByRole('button',{name:/^Open info for 200L/}).click();await app.getByRole('region',{name:'Chat info',exact:true}).waitFor();await pair('chat-info');
      const info=app.getByRole('region',{name:'Chat info',exact:true});
      await ref.locator('.screen:not([hidden]) [data-act="report"]').last().click();await ref.locator('#sheetw .sheet').waitFor();
      await info.getByRole('button',{name:'Report group',exact:true}).click();await app.getByRole('dialog',{name:'Report',exact:true}).waitFor();await pair('chat-report');
      await app.keyboard.press('Escape');await ref.evaluate(()=>closeSheet(true));
      await ref.locator('.screen:not([hidden]) [data-act="leave:cls200"]').last().click();await ref.locator('#alertw .alert').waitFor();
      await info.getByRole('button',{name:'Leave class room',exact:true}).click();await app.getByRole('dialog',{name:"You can't leave a class room",exact:true}).waitFor();await pair('class-leave');
      await app.keyboard.press('Escape');await ref.evaluate(()=>closeAlert());
      await ref.locator('.screen:not([hidden]) [data-go="saved"]').last().click();
      await info.getByRole('button',{name:/^Starred messages/}).click();await app.getByRole('heading',{name:'Saved',exact:true}).waitFor();await pair('info-saved');
      await app.keyboard.press('Escape');await info.waitFor();await ref.evaluate(()=>pop());
      await ref.locator('.screen:not([hidden]) [data-go="privacy"]').last().click();
      await info.getByRole('button',{name:/^Encryption & privacy/}).click();await app.getByRole('heading',{name:'Privacy & access',exact:true}).waitFor();await pair('info-privacy');
      await app.keyboard.press('Escape');await info.waitFor();await ref.evaluate(()=>pop());

      await app.keyboard.press('Escape');await app.getByRole('region',{name:'Chat info',exact:true}).waitFor({state:'detached'});
    }
    if(id!=='cls200') {
      await ref.evaluate(id=>atlasGo('nav',`chatinfo:${id}`),id);
      await app.getByRole('button',{name:'Chat info',exact:true}).click();
      await app.getByRole('region',{name:'Chat info',exact:true}).waitFor();await pair(`chat-info-${id}`);
      if(id==='csc205' || id==='fatima') {
        const info=app.getByRole('region',{name:'Chat info',exact:true});
        if(id==='csc205') {
          await ref.locator('.screen:not([hidden]) [data-act="leave:csc205"]').last().click();
          await info.getByRole('button',{name:'Leave group',exact:true}).click();await app.getByRole('dialog',{name:'Leave this group?',exact:true}).waitFor();
        } else {
          await ref.locator('.screen:not([hidden]) [data-act="block:fatima"]').last().click();
          await info.getByRole('button',{name:'Block',exact:true}).click();await app.getByRole('dialog',{name:'Block Fatima?',exact:true}).waitFor();
        }
        await ref.locator('#alertw .alert').waitFor();await pair(id==='csc205'?'group-leave':'member-block');
        await app.keyboard.press('Escape');await ref.evaluate(()=>closeAlert());
      }

      await app.keyboard.press('Escape');await app.getByRole('region',{name:'Chat info',exact:true}).waitFor({state:'detached'});
    }
    await app.getByRole('button',{name:'Back to chats',exact:true}).click();await app.getByRole('button',{name:'Join class',exact:true}).waitFor();
  }
  await ref.evaluate(()=>atlasGo('sheet','newchat'));await ref.locator('#sheetw .sheet').waitFor();
  await app.getByRole('button',{name:'Join class',exact:true}).click();await app.getByRole('dialog',{name:'New chat',exact:true}).waitFor();await pair('new-chat');
  await context.close();
 }
 if(errors.length)throw Error(errors.join('\n'));
 await writeFile(`${out}/capture.json`,JSON.stringify({source:'tests/reference/original-a.html',sha256:createHash('sha256').update(source).digest('hex'),scope:'393×852 CSS viewport; simulated reference OS/frame removed; real app components, local REST, source-derived people/chats/message text. This is closer data matching, NOT full pixel/action parity certification.',limitations:corpus.limitations,results},null,2)+'\n');
}finally{await browser.close();await vite.close();api.close();}
