// Real app/synthetic REST. Verifies corrected tap/state semantics, not full pixel parity.
import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {createServer as httpServer} from 'node:http';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {chatsDouble,seedChats,seedMembers,seedMessages,PROFILES,C1,C3} from './chats-list-fixture.mjs';
import { openSignInRoom } from './launch-signin-helper.mjs';

test('prototype messaging actions, device deletion and root Search ownership',async t=>{
  const {state,handler}=chatsDouble();
  const writes=[];
  const api=httpServer((req,res)=>{if(req.method!=='GET'&&req.method!=='OPTIONS')writes.push({method:req.method,path:req.url});return handler(req,res);});
  api.listen(0,'127.0.0.1');await once(api,'listening');t.after(()=>api.close());
  const vite=await createServer({cacheDir:'node_modules/.vite-messaging-parity',define:{
    'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(`http://127.0.0.1:${api.address().port}`),
    'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('fixture-only'),
  },server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
  await vite.listen();t.after(()=>vite.close());const base=`http://127.0.0.1:${vite.httpServer.address().port}`;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});t.after(()=>browser.close());
  async function pageFor(t,{width=393,height=852,dark=false,xl=false}={}){
    state.chats=seedChats();state.chatMembers=seedMembers();state.messages=seedMessages();writes.length=0;
    const p=await browser.newPage({viewport:{width,height},colorScheme:dark?'dark':'light',reducedMotion:'reduce',serviceWorkers:'block'});p.setDefaultTimeout(10000);t.after(()=>p.close());
    const errors=[];p.on('pageerror',e=>errors.push(e.message));t.after(()=>assert.deepEqual(errors,[]));
    await p.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
    await p.addInitScript(({dark,xl})=>{localStorage.setItem('gsu_theme',dark?'dark':'light');if(xl)localStorage.setItem('gsu_text_scale_v1','1.25');},{dark,xl});
    await openSignInRoom(p, base);await p.locator('#idNumber').fill('UG25/QAT/9101');await p.locator('#password').fill('Campus123');await p.locator('form button[type=submit]').click();
    await p.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'Chats',exact:true}).click();await p.getByRole('button',{name:'Join class',exact:true}).waitFor();return p;
  }
  const bubble=(p,id)=>p.locator(`[data-chat-bubble="${id}"]`);
  const menu=p=>p.getByRole('dialog',{name:'Message actions',exact:true});
  async function dm(p){await p.locator('button[class*="min-h-[76px]"]',{hasText:'Ibrahim Sani'}).first().click();await bubble(p,'m3').waitFor();}
  async function actions(p,id='m3'){await bubble(p,id).focus();await p.keyboard.press('Shift+F10');await menu(p).waitFor();return menu(p);}
  async function shot(p,name){if(process.env.CAPTURE_MESSAGING_DIR){await mkdir(process.env.CAPTURE_MESSAGING_DIR,{recursive:true});await p.screenshot({path:`${process.env.CAPTURE_MESSAGING_DIR}/${name}.png`,animations:'disabled'});}}

  for(const settings of [{width:393},{width:320,height:640,dark:true,xl:true},{width:1280}])await t.test('anchored menu geometry, literal commands and focus '+JSON.stringify(settings),async t=>{
    const p=await pageFor(t,settings);await dm(p);const m=await actions(p);
    await m.evaluate(async el=>{for(let i=0;i<30;i++){const running=el.getAnimations().filter(a=>a.playState==='running');if(!running.length)break;await new Promise(r=>setTimeout(r,20));}await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
    assert.equal(await m.locator('.gx-sheet').count(),0,'not a renamed bottom sheet');
    const labels=await m.getByRole('group',{name:'Message actions',exact:true}).getByRole('button').allTextContents();
    assert.deepEqual(labels.slice(0,6).map(s=>s.trim()),['Reply','Copy','Star','Forward','Message info','Delete']);
    assert.deepEqual(await m.getByRole('group',{name:'React to message'}).getByRole('button').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label'))),['React with Thumbs up','React with Heart','React with Laughter','React with Surprised','React with Thanks','React with Fire','More reactions']);
    const box=await m.boundingBox();const anchorBox=await bubble(p,'m3').boundingBox();const gutter=Math.max(4,Math.min(12,(settings.width-box.width)/2));const expectedLeft=Math.max(gutter,Math.min(settings.width-box.width-gutter,anchorBox.x));assert.ok(Math.abs(box.x-expectedLeft)<=2,`floating surface follows incoming bubble horizontally inside the viewport gutter (box.x=${box.x}, expected=${expectedLeft}, anchor.x=${anchorBox.x}, width=${box.width})`);assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=settings.width+2&&box.y+box.height<=(settings.height||852)+2,`menu stays in viewport (box=${JSON.stringify(box)})`);
    const targets=await m.getByRole('button').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height};}));assert.ok(targets.every(r=>r.w>=44&&r.h>=44));
    await m.getByRole('button').last().focus();await p.keyboard.press('Tab');assert.equal(await m.evaluate(e=>e.contains(document.activeElement)),true);
    await shot(p,`context-${settings.width}`);await p.keyboard.press('Escape');await m.waitFor({state:'detached'});assert.equal(await bubble(p,'m3').evaluate(e=>document.activeElement===e),true);
  });

  await t.test('thread geometry uses the reference header, incoming gutter, ordinary wrapping and actionable file tile',async t=>{
    const p=await pageFor(t);
    state.messages.push({id:'source-text',chat_id:C1,sender_id:'u-ibrahim',content:'Good morning everyone. Has the lab report template been posted?',created_at:new Date().toISOString()},
      {id:'source-doc',file_name:'ENV203-lab-template.docx',chat_id:C1,sender_id:'u-ibrahim',created_at:new Date().toISOString(),
       content:JSON.stringify({__gsu:1,messageType:'document',text:'The lab report template is in the Materials tab.',fileName:'ENV203-lab-template.docx',fileSizeBytes:184*1024}),media_url:'data:application/octet-stream;base64,dGVzdA=='});
    await p.getByRole('button',{name:/^Room: 200L/}).click();await bubble(p,'source-doc').waitFor();
    const incoming=await bubble(p,'source-text').boundingBox();// The redesigned thread insets the incoming column by ~14px; keep it inside a 12-15px gutter.
    assert.ok(incoming.x>=10&&incoming.x<=18,`incoming gutter (x=${incoming.x})`);assert.ok(incoming.width<=393*.78);
    const header=await p.getByRole('button',{name:'Back to chats',exact:true}).evaluate(e=>e.parentElement.getBoundingClientRect().height);assert.ok(header>=44&&header<=47,`thread header stays compact (got ${header})`);
    assert.equal(await bubble(p,'source-text').locator('p').evaluate(e=>getComputedStyle(e).textWrap),'wrap');
    const tile=bubble(p,'source-doc').getByRole('button',{name:'Download ENV203-lab-template.docx',exact:true});const target=await tile.boundingBox();assert.ok(target.height>=44&&target.width>=44);
    await tile.getByText('184 KB',{exact:true}).waitFor();
    assert.equal(await bubble(p,'source-doc').locator('p').evaluate(e=>getComputedStyle(e).fontSize),'16px');
    await p.getByRole('button',{name:'Chat info',exact:true}).click();const info=p.getByRole('region',{name:'Group info',exact:true});await info.waitFor();
    const more=info.getByRole('button',{name:'More chat info actions',exact:true});await more.click();const options=info.getByRole('button',{name:'Conversation options',exact:true});await options.waitFor();
    await more.click();await options.waitFor({state:'detached'});
    await info.getByRole('button',{name:'Back to chat',exact:true}).click();await info.waitFor({state:'detached'});
  });

  await t.test('Chats Search pushes global Search and Back retains Chats filter ownership',async t=>{
    const p=await pageFor(t);const filters=p.getByRole('tablist',{name:'Filter conversations'});await filters.getByRole('tab',{name:/Unread/}).click();
    await p.getByRole('button',{name:'Search chats, people, notices',exact:true}).click();await p.getByRole('searchbox',{name:'Search campus',exact:true}).fill('Ibrahim');
    await p.getByRole('region',{name:'People results',exact:true}).waitFor();await p.getByRole('button',{name:'Back',exact:true}).click();await filters.waitFor();assert.equal(await filters.getByRole('tab',{name:/Unread/}).getAttribute('aria-selected'),'true');
    assert.equal(await p.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'Chats',exact:true}).getAttribute('aria-current'),'page');
  });

  await t.test('New chat Find people pushes the same global Search rather than the directory',async t=>{
    const p=await pageFor(t);await p.getByRole('button',{name:'Join class',exact:true}).click();
    const sheet=p.getByRole('dialog',{name:'New chat',exact:true});await sheet.waitFor();
    assert.deepEqual(await sheet.locator('[data-person-id]').evaluateAll(es=>es.map(e=>e.dataset.personId)),PROFILES().filter(p=>p.id!=='u-me').slice(0,6).map(p=>p.id),'suggestions preserve supplied approved-directory order');
    await sheet.getByRole('button',{name:/^Find people/}).click();
    await p.getByRole('searchbox',{name:'Search campus',exact:true}).waitFor();await p.getByRole('button',{name:'Back',exact:true}).click();
    await p.getByRole('button',{name:'Join class',exact:true}).waitFor();
  });

  await t.test('Message info has real Sent data and explicitly unconfirmed delivery/read, returns focus',async t=>{
    const p=await pageFor(t);await dm(p);await actions(p);await menu(p).getByRole('button',{name:'Message info',exact:true}).click();
    const info=p.getByRole('dialog',{name:'Message info',exact:true});await info.waitFor();await info.getByText('Read status comes from synchronized room receipts. The server does not report a separate delivery timestamp.',{exact:true}).waitFor();assert.equal(await info.getByText('09:44 AM',{exact:true}).count(),0);await shot(p,'message-info');
    await p.keyboard.press('Escape');await info.waitFor({state:'detached'});await p.getByRole('button',{name:'Back to chats',exact:true}).waitFor();
  });

  await t.test('Delete cancels safely, deletes only for me, survives reload and never writes message content',async t=>{
    const p=await pageFor(t);await dm(p);const input=p.getByRole('textbox',{name:'Message',exact:true});await input.fill('Keep this unsent draft');
    const original=JSON.stringify(state.messages);await actions(p);await menu(p).getByRole('button',{name:'Delete',exact:true}).click();let confirm=p.getByRole('dialog',{name:'Delete message?',exact:true});await confirm.getByRole('button',{name:'Cancel',exact:true}).click();await confirm.waitFor({state:'detached'});await bubble(p,'m3').waitFor();
    await actions(p);await menu(p).getByRole('button',{name:'Delete',exact:true}).click();confirm=p.getByRole('dialog',{name:'Delete message?',exact:true});await confirm.getByRole('button',{name:'Delete for me',exact:true}).click();await bubble(p,'m3').waitFor({state:'detached'});await bubble(p,'m4').waitFor();assert.equal(await input.inputValue(),'Keep this unsent draft');
    assert.equal(JSON.stringify(state.messages),original);assert.equal(writes.filter(w=>w.path.startsWith('/rest/v1/messages')||w.path.includes('delete_message')).length,0);
    await p.reload();await p.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'Chats',exact:true}).click();await p.locator('button[class*="min-h-[76px]"]',{hasText:'Ibrahim Sani'}).first().click();await bubble(p,'m4').waitFor();assert.equal(await bubble(p,'m3').count(),0);assert.equal(state.messages.filter(m=>m.chat_id===C3).length,3);
    assert.equal(await p.getByRole('textbox',{name:'Message',exact:true}).inputValue(),'Keep this unsent draft');
  });

  await t.test('unavailable device storage reports session-only deletion honestly',async t=>{
    const p=await pageFor(t);await dm(p);await p.evaluate(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.startsWith('gsu_hidden_messages_v1:'))throw new Error('Denied');return original.call(this,k,v);};});
    await actions(p);await menu(p).getByRole('button',{name:'Delete',exact:true}).click();await p.getByRole('dialog',{name:'Delete message?',exact:true}).getByRole('button',{name:'Delete for me',exact:true}).click();await bubble(p,'m3').waitFor({state:'detached'});await p.getByText('Message hidden for this session. Device storage is unavailable, so it may return after reload.',{exact:true}).waitFor();
    assert.equal(state.messages.some(m=>m.id==='m3'),true);
  });

  await t.test('explicit faculty room appears in rail, uses Official metadata, and does not expose staff moderation',async t=>{
    const p=await pageFor(t);const official=p.getByRole('button',{name:/^Room: Science Faculty, Official/});await official.waitFor();await official.getByText('Faculty',{exact:true}).waitFor();await official.click();await p.getByText('Official announcements',{exact:true}).first().waitFor();assert.equal(await p.getByRole('button',{name:'Broadcast live class radar and exam countdown',exact:true}).count(),0);
  });
});
