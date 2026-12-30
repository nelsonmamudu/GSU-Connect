// Actual signed-in application, isolated synthetic HTTP data. No production writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {createServer as httpServer} from 'node:http';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {chatsDouble,seedMessages,C1,C3,C4,ago} from './chats-list-fixture.mjs';
import { openSignInRoom } from './launch-signin-helper.mjs';

if(!process.env.CHROMIUM_PATH) throw new Error('CHROMIUM_PATH is required.');

test('thread fidelity: messages, composer, attachments and actions',async t=>{
  const {state,handler}=chatsDouble();
  const api=httpServer(handler);api.listen(0,'127.0.0.1');await once(api,'listening');t.after(()=>api.close());
  const server=await createServer({define:{
    'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(`http://127.0.0.1:${api.address().port}`),
    'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('fixture-only'),
  },server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
  await server.listen();t.after(()=>server.close());
  const base=`http://127.0.0.1:${server.httpServer.address().port}`;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});t.after(()=>browser.close());
  const message=page=>page.getByRole('textbox',{name:'Message',exact:true});
  const bubble=(page,id)=>page.locator(`[data-chat-bubble="${id}"]`);
  const attach=page=>page.getByRole('button',{name:'Attach',exact:true});
  async function openDm(page,name='Ibrahim Sani'){
    await page.locator('button[class*="min-h-[76px]"]',{hasText:name}).first().click();
    await page.getByRole('button',{name:`Open info for ${name}`,exact:true}).waitFor();
    await message(page).waitFor();
  }
  async function pageFor(t,{width=393,height=852,dark=false,xl=false,long=false}={}){
    state.messageError=null;state.messageDelayMs=0;state.editDelayMs=0;
    const longMessages=long?Array.from({length:30},(_,i)=>({id:`m-long-${i}`,chat_id:C3,sender_id:i%2?'u-me':'u-ibrahim',content:`Long history message ${i} so this thread overflows the viewport.`,created_at:ago(11-i*0.2)})):[];
    state.messages=[...seedMessages(),...longMessages,{id:'m-edit',chat_id:C3,sender_id:'u-me',content:'A recent editable message',created_at:ago(1)}];
    const page=await browser.newPage({viewport:{width,height},colorScheme:dark?'dark':'light',reducedMotion:'reduce',serviceWorkers:'block'});
    page.setDefaultTimeout(10000);t.after(()=>page.close());
    const errors=[];page.on('pageerror',e=>errors.push(e.message));t.after(()=>assert.deepEqual(errors,[]));
    await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
    await page.addInitScript(({dark,xl})=>{
      localStorage.setItem('gsu_theme',dark?'dark':'light');
      if(xl)localStorage.setItem('gsu_text_scale_v1','1.25');
    },{dark,xl});
    await openSignInRoom(page, base);
    await page.locator('#idNumber').fill('UG25/QAT/9101');await page.locator('#password').fill('Campus123');
    await page.locator('form button[type=submit]').click();
    await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'Chats',exact:true}).click();
    await openDm(page);
    await bubble(page,'m-edit').waitFor();
    return page;
  }
  async function shot(page,name){if(process.env.CAPTURE_THREAD_DIR){await mkdir(process.env.CAPTURE_THREAD_DIR,{recursive:true});await page.screenshot({path:`${process.env.CAPTURE_THREAD_DIR}/${name}.png`,animations:'disabled'});}}
  async function waitForState(page,fn){for(let i=0;i<100;i++){if(fn())return;await page.waitForTimeout(50);}assert.ok(fn(),'fixture state updated');}
  async function waitForSettled(locator){await locator.evaluate(async el=>{const animations=el.getAnimations({subtree:true});if(animations.length)await Promise.all(animations.map(a=>a.finished.catch(()=>{})));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});}
  async function actions(page,id){await bubble(page,id).click({button:'right'});await page.getByRole('group',{name:'Message actions',exact:true}).waitFor();return page.getByRole('dialog',{name:'Message actions',exact:true});}

  for(const settings of [{width:375},{width:375,dark:true},{width:320},{width:320,dark:true},{width:320,height:640,dark:true,xl:true},{width:1280}]){
    await t.test(`thread and composer geometry ${JSON.stringify(settings)}`,async t=>{
      const page=await pageFor(t,settings);
      // The feed's inline pull-to-refresh row stays mounted but hidden while a chat thread is open.
      assert.equal(await page.getByTestId('pull-to-refresh').isVisible(),false,'feed pull-to-refresh stays out of the chat thread');
      const style=await bubble(page,'m-edit').evaluate(e=>({radius:getComputedStyle(e).borderRadius,tail:getComputedStyle(e,'::before').content}));
      assert.match(style.radius,/^22px/);assert.ok(['none','normal','""'].includes(style.tail));
      assert.equal(await page.locator('.gx-chat-wallpaper').evaluate(e=>getComputedStyle(e).backgroundImage.includes('url(')),false);
      const form=page.getByRole('form',{name:'Message composer'});
      for(const label of ['Attach','Hold or tap to record voice note']){
        const box=await form.getByRole('button',{name:label,exact:true}).boundingBox();assert.ok(box.width>=44&&box.height>=44);
      }
      const camera=form.getByRole('button',{name:'Take a photo',exact:true});
      if(await camera.isVisible().catch(()=>false)){const box=await camera.boundingBox();assert.ok(box.width>=44&&box.height>=44);}
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      await shot(page,`thread-${settings.width}${settings.dark?'-dark-xl':''}-idle`);
      const field=message(page),before=await field.boundingBox();
      await field.fill('A multiline draft\n'.repeat(12));
      // XL text makes even the one-line field taller than 44px. Wait for
      // actual draft-driven growth, not that already-true minimum threshold.
      await page.waitForFunction(({e,before})=>e.getBoundingClientRect().height>before, {e:await field.elementHandle(),before:before.height});
      const after=await field.boundingBox();assert.ok(after.height>before.height&&after.height<=145,'composer grows but stays capped');
      await shot(page,`thread-${settings.width}${settings.dark?'-dark-xl':''}`);
      await field.fill('');
      await attach(page).click();const tray=page.getByRole('dialog',{name:'Attach',exact:true});await tray.waitFor();await waitForSettled(tray);
      const items=tray.getByRole('group',{name:'Attach to message'}).getByRole('button');
      assert.deepEqual(await items.allTextContents(),['Photo','Camera','File','Poll','Location','Contact'],'source grid; unsupported capabilities explain restrictions rather than fake a send');
      const boxes=await items.evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}}));
      assert.ok(boxes.every(r=>r.w>=44&&r.h>=44));
      if(settings.xl)assert.ok(Math.abs(boxes[0].y-boxes[1].y)<1&&boxes[2].y>boxes[0].y,'two-column grid at large text');
      else assert.ok(Math.abs(boxes[0].y-boxes[2].y)<1&&boxes[3].y>boxes[0].y,'three-column grid');
      await shot(page,`attach-${settings.width}${settings.dark?'-dark-xl':''}`);
      await page.keyboard.press('Escape');await tray.waitFor({state:'detached'});
      await page.waitForFunction(e=>document.activeElement===e,await attach(page).elementHandle());
      const menu=await actions(page,'m-edit');
      await waitForSettled(menu);
      const strip=menu.getByRole('group',{name:'React to message'});
      const reactions=strip.getByRole('button');assert.equal(await reactions.count(),7,'six reactions plus More reactions');
      const stripBox=await strip.boundingBox();
      const reactionBoxes=await reactions.evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,left:r.left}}));
      assert.ok(reactionBoxes.every(r=>r.w>=44&&r.h>=44&&r.left>=stripBox.x-1&&r.right<=stripBox.x+stripBox.width+1),'reaction strip keeps every target inside the panel');
      assert.ok(stripBox.x+stripBox.width<=settings.width,'reaction strip does not overflow the screen');
      const menuBox=await menu.boundingBox();
      const viewportHeight=settings.height??852;
      assert.ok(menuBox.y>=0&&menuBox.y+menuBox.height<=viewportHeight,'menu stays inside the viewport');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      await shot(page,`message-actions-${settings.width}${settings.dark?'-dark-xl':''}`);
    });
  }

  await t.test('opening and sending land on the newest message with the composer visible and no extra scroll space',async t=>{
    const page=await pageFor(t,{long:true});
    const feed=page.locator('.gx-chat-wallpaper');
    const readGeometry=()=>feed.evaluate(el=>{
      const bubbles=el.querySelectorAll('[data-chat-bubble]');
      const last=bubbles[bubbles.length-1].getBoundingClientRect();
      const frame=el.getBoundingClientRect();
      const composer=document.querySelector('[aria-label="Message composer"]').getBoundingClientRect();
      const maxScroll=el.scrollHeight-el.clientHeight;
      return{top:el.scrollTop,maxScroll,lastBottom:last.bottom,feedBottom:frame.bottom,composerTop:composer.top,composerBottom:composer.bottom};
    });
    const opened=await readGeometry();
    assert.ok(opened.maxScroll>100,'thread is long enough to scroll');
    assert.ok(Math.abs(opened.top-opened.maxScroll)<=2,'opening lands on the newest message');
    assert.ok(opened.top<=opened.maxScroll+1,'no overscroll past the last message');
    assert.ok(opened.lastBottom<=opened.composerTop+1&&opened.composerBottom<=852,'last message sits fully above the composer');
    assert.equal(await page.getByRole('button',{name:'Scroll to latest messages'}).count(),0,'Latest stays hidden at the bottom');

    await feed.evaluate(el=>{el.scrollTop=0;el.dispatchEvent(new Event('scroll'));});
    const latest=page.getByRole('button',{name:'Scroll to latest messages'});
    await latest.waitFor();
    const latestBox=await latest.boundingBox();
    const feedBox=await feed.boundingBox();
    assert.ok(latestBox.width<200&&latestBox.width<feedBox.width-80,'Latest keeps its compact designed width');
    assert.ok(latestBox.height>=44&&latestBox.y+latestBox.height<=opened.composerTop+1,'Latest sits above the composer');
    await latest.click();
    await page.waitForFunction(()=>{const el=document.querySelector('.gx-chat-wallpaper');return Math.abs(el.scrollTop-(el.scrollHeight-el.clientHeight))<=2;});
    assert.equal(await latest.count(),0,'Latest hides again at the bottom');

    await message(page).fill('Newest message after scroll');
    await page.getByRole('button',{name:'Send message',exact:true}).click();
    await waitForState(page,()=>state.messages.some(m=>m.chat_id===C3&&m.content==='Newest message after scroll'));
    await page.getByText('Newest message after scroll',{exact:true}).waitFor();
    await page.waitForFunction(()=>{const el=document.querySelector('.gx-chat-wallpaper');return Math.abs(el.scrollTop-(el.scrollHeight-el.clientHeight))<=2;});
    const sent=await readGeometry();
    assert.ok(Math.abs(sent.top-sent.maxScroll)<=2,'sending lands on the newest message');
    assert.ok(sent.lastBottom<=sent.composerTop+1,'newest message is fully above the composer');
    assert.equal(await latest.count(),0);
  });

  await t.test('short-phone message menu opens upward, stays on screen and scrolls inside',async t=>{
    const page=await pageFor(t,{width:320,height:360,dark:true,xl:true});
    const target=bubble(page,'m-edit');
    const targetBox=await target.boundingBox();
    const menu=await actions(page,'m-edit');
    await waitForSettled(menu);
    const box=await menu.boundingBox();
    assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=320&&box.y+box.height<=360,'whole menu is on screen');
    assert.ok(box.y+box.height<=targetBox.y+1,'menu opens upward when there is no room below');
    const boxMetrics=await menu.evaluate(el=>({overflowY:getComputedStyle(el).overflowY,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight}));
    assert.ok(['auto','scroll'].includes(boxMetrics.overflowY),'menu can scroll internally');
    assert.ok(boxMetrics.scrollHeight>boxMetrics.clientHeight,'tall menu is capped instead of overflowing');
  });

  await t.test('More reactions picker sits above the menu; Escape and outside tap close picker first',async t=>{
    const page=await pageFor(t,{width:320,height:640,dark:true,xl:true});
    await bubble(page,'m-edit').click({button:'right'});
    const menu=page.getByRole('dialog',{name:'Message actions',exact:true});
    await menu.waitFor();
    const openPicker=async()=>{await menu.getByRole('button',{name:'More reactions',exact:true}).click();const picker=page.getByRole('dialog',{name:'Choose a reaction',exact:true});await picker.waitFor();return picker;};
    let picker=await openPicker();
    const layer=el=>el.evaluate(node=>{let max=0;for(let p=node;p;p=p.parentElement){const z=Number.parseInt(getComputedStyle(p).zIndex,10);if(Number.isFinite(z))max=Math.max(max,z);}return max;});
    assert.ok((await layer(picker))>(await layer(menu)),'picker paints above the long-press menu');
    const hit=await picker.evaluate(el=>{const r=el.getBoundingClientRect();const top=document.elementFromPoint(r.left+r.width/2,r.top+24);return Boolean(top&&el.contains(top));});
    assert.equal(hit,true,'picker receives taps');
    await page.keyboard.press('Escape');
    await picker.waitFor({state:'detached'});
    assert.equal(await page.getByRole('dialog',{name:'Message actions',exact:true}).count(),1,'first Escape leaves the menu open');
    picker=await openPicker();
    await page.waitForTimeout(500);
    await page.mouse.click(4,4);
    await picker.waitFor({state:'detached'});
    assert.equal(await page.getByRole('dialog',{name:'Message actions',exact:true}).count(),1,'outside tap closes only the picker');
    await page.keyboard.press('Escape');
    await page.getByRole('dialog',{name:'Message actions',exact:true}).waitFor({state:'detached'});
    await bubble(page,'m-edit').click({button:'right'});
    await menu.waitFor();
    picker=await openPicker();
    await picker.getByRole('group',{name:'Available reactions'}).getByRole('button').first().click();
    await picker.waitFor({state:'detached'});
    assert.equal(await page.getByRole('dialog',{name:'Message actions',exact:true}).count(),0,'choosing a reaction closes the picker and menu');
  });

  await t.test('multiline Shift+Enter, IME-safe Enter, real send and cleared draft',async t=>{
    const page=await pageFor(t),field=message(page),count=state.messages.length;
    await field.fill('First line');await field.press('Shift+Enter');await field.press('End');await field.type('Second line');
    assert.match(await field.inputValue(),/First line\nSecond line/);
    await field.dispatchEvent('keydown',{key:'Enter',code:'Enter',isComposing:true,keyCode:229,bubbles:true});
    assert.equal(state.messages.length,count,'unfinished IME input does not send');
    await field.press('Enter');
    await waitForState(page,()=>state.messages.some(m=>m.chat_id===C3&&m.content==='First line\nSecond line'));
    assert.equal(await field.inputValue(),'');
    assert.equal(await page.evaluate(id=>sessionStorage.getItem(`gsu_chat_draft:u-me:${id}`),C3),null);
  });

  await t.test('drafts survive Back, another conversation and reload without mixing accounts or chats',async t=>{
    const page=await pageFor(t);await message(page).fill('Ibrahim draft');
    await page.getByRole('button',{name:'Back to chats',exact:true}).click();await openDm(page,'Fatima Abdullahi');
    assert.equal(await message(page).inputValue(),'');await message(page).fill('Fatima draft');
    await page.getByRole('button',{name:'Back to chats',exact:true}).click();await openDm(page);
    assert.equal(await message(page).inputValue(),'Ibrahim draft');
    await page.reload();
    await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'Chats',exact:true}).click();await openDm(page);
    assert.equal(await message(page).inputValue(),'Ibrahim draft');
    assert.equal(await page.evaluate(id=>sessionStorage.getItem(`gsu_chat_draft:u-me:${id}`),C4),'Fatima draft');
    assert.equal(await page.evaluate(id=>sessionStorage.getItem(`gsu_chat_draft:someone-else:${id}`),C3),null);
  });

  await t.test('auth cleanup removes private chat/group drafts but keeps display preferences',async t=>{
    const page=await pageFor(t);await message(page).fill('Private draft');
    const result=await page.evaluate(async()=>{
      sessionStorage.setItem('gsu_group_draft:u-me','private group');
      localStorage.setItem('gsu_theme','dark');
      (await import('/src/services/authService.ts')).clearAuthLocalState();
      return {draftKeys:Object.keys(sessionStorage).filter(k=>k.startsWith('gsu_chat_draft:')||k.startsWith('gsu_group_draft:')),theme:localStorage.getItem('gsu_theme')};
    });
    assert.deepEqual(result,{draftKeys:[],theme:'dark'});
  });

  await t.test('failed reply send restores draft and reply context for retry',async t=>{
    const page=await pageFor(t);const menu=await actions(page,'m3');await menu.getByRole('button',{name:'Reply',exact:true}).click();
    await page.getByRole('button',{name:'Cancel reply',exact:true}).waitFor();
    state.messageError='Message delivery failed. Try again.';await message(page).fill('Reply retry text');
    await page.getByRole('button',{name:'Send message',exact:true}).click();
    await page.getByRole('alert').filter({hasText:state.messageError}).waitFor();
    assert.equal(await message(page).inputValue(),'Reply retry text');assert.equal(await page.getByRole('button',{name:'Cancel reply',exact:true}).count(),1);
    state.messageError=null;await page.getByRole('button',{name:'Send message',exact:true}).click();
    await waitForState(page,()=>state.messages.some(m=>m.chat_id===C3&&m.reply_to_id==='m3'));
  });

  await t.test('a delayed failed send cannot overwrite a different conversation or its newer draft',async t=>{
    const page=await pageFor(t);state.messageError='Delayed send failure';state.messageDelayMs=1200;
    await message(page).fill('Failed in Ibrahim');
    const request=page.waitForRequest(r=>r.method()==='POST'&&new URL(r.url()).pathname==='/rest/v1/messages');
    const response=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname==='/rest/v1/messages');
    await page.getByRole('button',{name:'Send message',exact:true}).click();await request;
    await page.getByRole('button',{name:'Back to chats',exact:true}).click();await openDm(page,'Fatima Abdullahi');await message(page).fill('New Fatima draft');
    await response;await page.waitForTimeout(150);
    assert.equal(await message(page).inputValue(),'New Fatima draft');
    assert.equal(await page.getByRole('alert').filter({hasText:'Delayed send failure'}).count(),0);
    await page.getByRole('button',{name:'Back to chats',exact:true}).click();await openDm(page);
    assert.equal(await message(page).inputValue(),'Failed in Ibrahim');
  });

  await t.test('editing and cancelling preserve the unsent message; editing uses the real PATCH path',async t=>{
    const page=await pageFor(t);await message(page).fill('Keep this unsent message');
    let menu=await actions(page,'m-edit');await menu.getByRole('button',{name:'Edit message',exact:true}).click();
    assert.equal(await message(page).inputValue(),'A recent editable message');
    await page.getByRole('button',{name:'Cancel editing message',exact:true}).click();
    assert.equal(await message(page).inputValue(),'Keep this unsent message');
    menu=await actions(page,'m-edit');await menu.getByRole('button',{name:'Edit message',exact:true}).click();
    await message(page).fill('Edited text');await page.getByRole('button',{name:'Save edited message',exact:true}).click();
    await waitForState(page,()=>state.messages.find(m=>m.id==='m-edit').is_edited===true);
    await page.getByRole('button',{name:'Send message',exact:true}).waitFor();
    assert.equal(await message(page).inputValue(),'Keep this unsent message');
  });

  await t.test('late edit completion cannot erase a newly opened conversation draft',async t=>{
    const page=await pageFor(t);state.editDelayMs=1000;
    const menu=await actions(page,'m-edit');await menu.getByRole('button',{name:'Edit message',exact:true}).click();
    await message(page).fill('Delayed edit');
    const response=page.waitForResponse(r=>r.request().method()==='PATCH'&&new URL(r.url()).pathname==='/rest/v1/messages');
    await page.getByRole('button',{name:'Save edited message',exact:true}).click();
    await page.getByRole('button',{name:'Back to chats',exact:true}).click();await openDm(page,'Fatima Abdullahi');
    await message(page).fill('Do not clear this Fatima draft');await response;await page.waitForTimeout(150);
    assert.equal(await message(page).inputValue(),'Do not clear this Fatima draft');
    assert.equal(await page.getByRole('button',{name:'Cancel editing message',exact:true}).count(),0);
  });

  await t.test('forward failures remain retryable without a false success; successful forward and deletion use real writes',async t=>{
    const page=await pageFor(t);let menu=await actions(page,'m3');await menu.getByRole('button',{name:'Forward',exact:true}).click();
    const sheet=page.getByRole('dialog',{name:'Forward to',exact:true});await sheet.waitFor();
    state.messageError='Forward failed. Retry.';
    await sheet.locator(`[data-forward-target="${C4}"]`).click();
    await sheet.getByRole('alert').filter({hasText:state.messageError}).waitFor();
    assert.equal(await sheet.getByText('Forwarded',{exact:true}).count(),0);
    state.messageError=null;await sheet.locator(`[data-forward-target="${C4}"]`).click();
    await sheet.getByText('Sent to Fatima Abdullahi',{exact:true}).waitFor();
    assert.ok(state.messages.some(m=>m.chat_id===C4&&m.content.includes('Are you coming')));
    await sheet.getByRole('button',{name:'Done',exact:true}).click();await sheet.waitFor({state:'detached'});
    menu=await actions(page,'m-edit');await menu.getByRole('button',{name:'Delete for everyone',exact:true}).click();
    await page.getByRole('dialog',{name:'Delete for everyone?',exact:true}).getByRole('button',{name:'Delete',exact:true}).click();
    await waitForState(page,()=>state.messages.find(m=>m.id==='m-edit').is_deleted===true);
    await bubble(page,'m-edit').getByText(/deleted/i).waitFor();
    assert.equal(await bubble(page,'m-edit').getAttribute('tabindex'),'-1');
  });

  await t.test('keyboard message actions respect ownership and edit windows; reactions and saved state call real RPCs',async t=>{
    const page=await pageFor(t);await bubble(page,'m3').focus();await page.keyboard.press('Shift+F10');
    let menu=page.getByRole('dialog').last();await menu.getByRole('button',{name:'Report message',exact:true}).waitFor();
    assert.equal(await menu.getByRole('button',{name:'Delete for everyone',exact:true}).count(),0);
    assert.equal(await menu.getByRole('button',{name:'Edit message',exact:true}).count(),0);
    await menu.getByRole('button',{name:'React with Heart',exact:true}).click();
    await waitForState(page,()=>Boolean(state.messages.find(m=>m.id==='m3').reactions?.['u-me']));
    await menu.waitFor({state:'detached'});
    menu=await actions(page,'m3');await menu.getByRole('button',{name:'Star',exact:true}).click();
    await waitForState(page,()=>state.messages.find(m=>m.id==='m3').starred_by?.includes('u-me'));
    menu=await actions(page,'m4');assert.equal(await menu.getByRole('button',{name:'Edit message',exact:true}).count(),0,'expired edit hidden');await page.keyboard.press('Escape');
    menu=await actions(page,'m-edit');assert.equal(await menu.getByRole('button',{name:'Edit message',exact:true}).count(),1);assert.equal(await menu.getByRole('button',{name:'Delete for everyone',exact:true}).count(),1);
    await menu.getByRole('button',{name:'Delete for everyone',exact:true}).click();const confirm=page.getByRole('dialog',{name:'Delete for everyone?',exact:true});await confirm.getByRole('button',{name:'Cancel',exact:true}).click();
    assert.equal(Boolean(state.messages.find(m=>m.id==='m-edit').is_deleted),false);
  });

  await t.test('attachment actions preserve real pickers and composer handoffs; group-only Poll stays available',async t=>{
    const page=await pageFor(t);
    await attach(page).click();let tray=page.getByRole('dialog',{name:'Attach',exact:true});
    let picker=page.waitForEvent('filechooser');await tray.getByRole('button',{name:'Photo',exact:true}).click();assert.match(await (await picker).element().getAttribute('accept'),/image/);
    await attach(page).click();picker=page.waitForEvent('filechooser');await tray.getByRole('button',{name:'File',exact:true}).click();assert.match(await (await picker).element().getAttribute('accept'),/pdf/);
    picker=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Take a photo',exact:true}).click();assert.equal(await (await picker).element().getAttribute('capture'),'environment');
    await page.getByRole('button',{name:'Back to chats',exact:true}).click();
    await page.getByRole('button',{name:/^Room: 200L/}).click();await message(page).waitFor();
    await attach(page).click();tray=page.getByRole('dialog',{name:'Attach',exact:true});
    assert.equal(await tray.getByRole('group',{name:'Attach to message'}).getByRole('button').count(),6);
    await tray.getByRole('button',{name:'Poll',exact:true}).click();
    await page.getByRole('dialog').last().getByText(/poll/i).first().waitFor();
    await page.getByRole('dialog',{name:'Attach',exact:true}).waitFor({state:'detached'});
  });
  await t.test('official faculty channel uses real room data and hides staff-only radar for a member',async t=>{
    const page=await pageFor(t);await page.getByRole('button',{name:'Back to chats',exact:true}).click();
    await page.locator('button[class*="min-h-[76px]"]',{hasText:'Science Faculty'}).first().click();
    await page.getByRole('button',{name:'Open info for Science Faculty',exact:true}).waitFor();
    await bubble(page,'m2').waitFor();assert.equal(await page.getByRole('button',{name:/Broadcast.*radar/i}).count(),0);
    if(process.env.CAPTURE_REMAINING_DIR){await mkdir(process.env.CAPTURE_REMAINING_DIR,{recursive:true});await page.screenshot({path:`${process.env.CAPTURE_REMAINING_DIR}/official-channel.png`,animations:'disabled'});}
    await page.getByRole('button',{name:'Back to chats',exact:true}).click();await page.getByRole('navigation',{name:'Primary navigation'}).waitFor();
  });

});
