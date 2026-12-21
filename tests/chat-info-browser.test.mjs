// Actual signed-in application, isolated synthetic HTTP data. No production writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {createServer as httpServer} from 'node:http';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {chatsDouble,seedMessages,seedMembers,C1,C3,C5,ago} from './chats-list-fixture.mjs';

if(!process.env.CHROMIUM_PATH) throw new Error('CHROMIUM_PATH is required.');

test('chat info pushed page, media, settings and conversation controls',async t=>{
  const {state,handler}=chatsDouble();
  const api=httpServer(handler);api.listen(0,'127.0.0.1');await once(api,'listening');t.after(()=>api.close());
  const server=await createServer({cacheDir:'node_modules/.vite-info-page',define:{
    'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(`http://127.0.0.1:${api.address().port}`),
    'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('fixture-only'),
  },server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
  await server.listen();t.after(()=>server.close());
  const base=`http://127.0.0.1:${server.httpServer.address().port}`;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});t.after(()=>browser.close());
  const message=page=>page.getByRole('textbox',{name:'Message',exact:true});
  const bubble=(page,id)=>page.locator(`[data-chat-bubble="${id}"]`);
  async function openDm(page,name='Ibrahim Sani'){
    await page.locator('button[class*="min-h-[76px]"]',{hasText:name}).first().click();
    await page.getByRole('button',{name:`Open info for ${name}`,exact:true}).waitFor();
    await message(page).waitFor();
  }
  async function pageFor(t,{width=393,height=852,dark=false,xl=false,media=false,starred=false}={}){
    state.messageError=null;state.messageDelayMs=0;state.editDelayMs=0;
    state.safetyRequests=[];state.safetyError=null;state.safetyDelayMs=0;state.safetyMissing=false;
    state.blockError=null;state.blockNoRows=false;state.profiles=undefined;
    state.failMembers=false;state.membersDelayMs=0;state.preferencesError=null;state.preferencesDelayMs=0;state.dmDelayMs=0;
    state.chatMembers=seedMembers();
    state.messages=[...seedMessages(),{id:'m-edit',chat_id:C3,sender_id:'u-me',content:'A recent editable message',created_at:ago(1)}];
    if(starred) state.messages.find(m=>m.id==='m1').starred_by=['u-me'];
    if(media) state.messages.push(...['#16997a','#4b7eb8','#aa7c43','#a86182'].map((color,i)=>({
      id:`photo-${i}`,chat_id:C1,sender_id:'u-ibrahim',file_name:`Study-notes-${i+1}.svg`,created_at:ago(3),
      content:JSON.stringify({__gsu:1,messageType:'image',text:'Shared revision notes',mimeType:'image/svg+xml'}),
      media_url:'data:image/svg+xml;base64,'+Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="160" height="160" fill="${color}"/><rect x="36" y="20" width="88" height="120" rx="8" fill="white"/><path d="M52 48h56M52 68h56M52 88h40M52 108h48" stroke="${color}" stroke-width="6"/></svg>`).toString('base64'),
    })));
    const page=await browser.newPage({viewport:{width,height},colorScheme:dark?'dark':'light',reducedMotion:'reduce',serviceWorkers:'block'});
    page.setDefaultTimeout(10000);t.after(()=>page.close());
    const errors=[];page.on('pageerror',e=>errors.push(e.message));t.after(()=>assert.deepEqual(errors,[]));
    await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
    await page.addInitScript(({dark,xl})=>{
      localStorage.setItem('gsu_theme',dark?'dark':'light');
      if(xl)localStorage.setItem('gsu_text_scale_v1','1.25');
    },{dark,xl});
    await page.goto(base);
    await page.getByRole('button',{name:'Sign in',exact:true}).click();
    await page.locator('#idNumber').fill('UG25/QAT/9101');await page.locator('#password').fill('Campus123');
    await page.locator('form button[type=submit]').click();
    await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'Chats',exact:true}).click();
    await page.getByRole('button',{name:/^Room: 200L/}).click();
    await message(page).waitFor();
    await bubble(page,'m1').waitFor();
    return page;
  }
  async function shot(page,name){if(process.env.CAPTURE_INFO_DIR){await mkdir(process.env.CAPTURE_INFO_DIR,{recursive:true});await page.screenshot({path:`${process.env.CAPTURE_INFO_DIR}/${name}.png`,animations:'disabled'});}}
  async function waitForState(page,fn){for(let i=0;i<100;i++){if(fn())return;await page.waitForTimeout(50);}assert.ok(fn(),'fixture state updated');}

  const info=page=>page.getByRole('region',{name:'Group info',exact:true});
  const contactInfo=page=>page.getByRole('region',{name:'Contact info',exact:true});
  async function openInfo(page,opener=page.getByRole('button',{name:/^Open info for 200L/})){await opener.click();await info(page).waitFor();return info(page);}
  async function back(page){return page.evaluate(async()=> (await import('/src/lib/backButton.ts')).runBackHandlers());}
  async function expectFocused(page,locator){await page.waitForFunction(e=>document.activeElement===e,await locator.elementHandle());}

  for(const settings of [{width:393,media:true},{width:320,height:640,dark:true,xl:true,media:true},{width:1280,media:true}]){
    await t.test(`group info is a reachable pushed page with focus and Escape restore ${JSON.stringify(settings)}`,async t=>{
      const page=await pageFor(t,settings);const region=await openInfo(page);
      await region.getByRole('heading',{name:'Group info',exact:true}).waitFor();
      await region.getByRole('heading',{name:'200L Environmental Management',exact:true}).waitFor();
      assert.equal(await region.getByRole('tab').count(),0,'pushed info has inline sections, not tabs');
      assert.equal(await region.getAttribute('aria-modal'),null,'info is a pushed page, not a modal');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      const bad=await region.getByRole('button').evaluateAll(es=>es.filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return {name:e.getAttribute('aria-label')||e.textContent.trim(),w:r.width,h:r.height}}).filter(r=>r.w<43.9||r.h<43.9));
      assert.deepEqual(bad,[],'every visible info button has a 44px target');
      assert.equal(await region.getByText(/UG25\/SCI\/2210/).count(),0,'other student identifiers stay private');
      assert.equal(await message(page).count(),0,'the inert transcript is unreachable while info is shown');
      await page.waitForFunction(()=>document.activeElement?.getAttribute('data-info-page')==='true');
      await shot(page,`group-info-${settings.width}${settings.dark?'-dark-xl':''}`);
      await page.keyboard.press('Escape');await region.waitFor({state:'detached'});
      await expectFocused(page,page.getByRole('button',{name:/^Open info for 200L/}));
    });
  }

  await t.test('shared media, members and settings are inline; photo preview and member profile return focus to info',async t=>{
    const page=await pageFor(t,{media:true}),region=await openInfo(page);
    await region.getByRole('heading',{name:'Shared media',exact:true}).waitFor();
    await region.getByRole('heading',{name:'Settings',exact:true}).waitFor();
    await region.getByRole('heading',{name:/^\d+ members$/}).waitFor();
    const photo=region.getByRole('button',{name:'Open Study-notes-1.svg',exact:true});await photo.click();
    const preview=page.getByRole('dialog',{name:'Image preview',exact:true});await preview.waitFor();
    await page.keyboard.press('Escape');await preview.waitFor({state:'detached'});
    assert.equal(await region.count(),1,'preview closes above the retained info page');
    await expectFocused(page,photo);
    const member=region.getByRole('button',{name:/Ibrahim Sani/}).first();await member.click();
    await page.getByRole('button',{name:'Back to previous screen',exact:true}).waitFor();
    await page.getByRole('heading',{name:'Ibrahim Sani',exact:true}).first().waitFor();
    await back(page);await region.waitFor();
    await page.waitForFunction(()=>document.activeElement?.getAttribute('data-info-page')==='true');
  });

  await t.test('shared links use a safe external handoff while global Search and Back preserve the room draft',async t=>{
    const page=await pageFor(t);
    state.messages.push({id:'m-link',chat_id:C1,sender_id:'u-ibrahim',content:'Read https://example.org/study',created_at:ago(2)});
    await page.getByRole('button',{name:'Back to chats',exact:true}).click();
    await page.getByRole('button',{name:/^Room: 200L/}).click();await bubble(page,'m-link').waitFor();
    await message(page).fill('Room draft remains');const region=await openInfo(page);
    await page.evaluate(()=>{window.__openedLinks=[];window.open=(...args)=>{window.__openedLinks.push(args);return null;};});
    await region.getByRole('button',{name:'Open shared link https://example.org/study',exact:true}).click();
    assert.deepEqual(await page.evaluate(()=>window.__openedLinks),[['https://example.org/study','_blank','noopener,noreferrer']]);
    await region.getByRole('button',{name:'Search',exact:true}).click();
    const search=page.getByRole('searchbox',{name:'Search campus',exact:true});await search.waitFor();await search.fill('Read');
    await back(page);await region.waitFor();await region.getByRole('heading',{name:'Group info',exact:true}).waitFor();
    await page.keyboard.press('Escape');await region.waitFor({state:'detached'});
    assert.equal(await message(page).inputValue(),'Room draft remains');
  });

  await t.test('info is owned by Chats: mobile navigation hides, desktop tabs and Create stay usable, Search returns, and Back reaches the thread list',async t=>{
    const page=await pageFor(t);await message(page).fill('Retain this room draft');const region=await openInfo(page);
    assert.equal(await page.getByRole('navigation',{name:'Primary navigation'}).count(),0,'the mobile tab bar hides while a thread and info page are pushed');
    assert.equal(await page.getByRole('button',{name:'Create',exact:true}).count(),0);
    await region.getByRole('button',{name:'Search',exact:true}).click();
    const search=page.getByRole('searchbox',{name:'Search campus',exact:true});await search.waitFor();await search.fill('Ibrahim');
    await back(page);await region.waitFor();await region.getByRole('heading',{name:'Group info',exact:true}).waitFor();
    await page.setViewportSize({width:1280,height:852});
    const nav=page.getByRole('navigation',{name:'Primary navigation'});
    await nav.getByRole('button',{name:'Pulse',exact:true}).click();await region.waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>document.body.style.overflow),'','a hidden info page must not lock another tab');
    await nav.getByRole('button',{name:'Chats',exact:true}).click();await region.waitFor();
    await page.getByRole('button',{name:'Create',exact:true}).click();const create=page.getByRole('dialog',{name:'Create',exact:true});await create.waitFor();await page.keyboard.press('Escape');await create.waitFor({state:'detached'});await region.waitFor();
    await page.keyboard.press('Escape');await region.waitFor({state:'detached'});
    assert.equal(await message(page).inputValue(),'Retain this room draft');
    await back(page);await page.getByRole('button',{name:'Join class',exact:true}).waitFor();
  });

  await t.test('Starred messages pushes Saved, Back restores info, and jumping to a message closes info without losing the draft',async t=>{
    const page=await pageFor(t,{starred:true});await message(page).fill('A retained draft');const region=await openInfo(page);
    await region.getByRole('button',{name:/^Starred messages/}).click();
    await page.getByRole('heading',{name:'Saved',exact:true}).waitFor();
    assert.equal(await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'Chats',exact:true}).getAttribute('aria-current'),'page');
    await page.getByRole('region',{name:'Starred messages',exact:true}).getByText('The lab report template is in the materials tab.',{exact:true}).waitFor();
    await back(page);await region.waitFor();await region.getByRole('heading',{name:'Group info',exact:true}).waitFor();
    await region.getByRole('button',{name:/^Starred messages/}).click();
    await page.getByRole('heading',{name:'Saved',exact:true}).waitFor();
    await page.getByRole('region',{name:'Starred messages',exact:true}).getByRole('button').filter({hasText:'The lab report template is in the materials tab.'}).click();
    await region.waitFor({state:'detached'});await message(page).waitFor();await bubble(page,'m1').waitFor();
    assert.equal(await message(page).inputValue(),'A retained draft');
    assert.equal(await page.getByRole('button',{name:/^Open info for 200L/}).count(),1);
  });

  await t.test('privacy and conversation options preserve the info page and the room draft',async t=>{
    const page=await pageFor(t);await message(page).fill('A retained draft');const region=await openInfo(page);
    await region.getByRole('button',{name:/^Encryption & privacy/}).click();
    await page.getByRole('heading',{name:'Privacy & access',exact:true}).waitFor();
    assert.equal(await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'Chats',exact:true}).getAttribute('aria-current'),'page');
    await page.getByText(/This chat does not use end-to-end encryption. Access follows/).waitFor();
    await page.keyboard.press('Escape');await region.waitFor();await region.getByRole('heading',{name:'Group info',exact:true}).waitFor();
    await region.getByRole('button',{name:'More chat info actions',exact:true}).click();
    await region.getByRole('button',{name:'Conversation options',exact:true}).click();
    await region.waitFor({state:'detached'});
    await page.getByRole('group',{name:'Conversation actions',exact:true}).waitFor();
    await shot(page,'conversation-options');await page.keyboard.press('Escape');
    await page.getByRole('group',{name:'Conversation actions',exact:true}).waitFor({state:'detached'});
    assert.equal(await message(page).inputValue(),'A retained draft');
  });

  await t.test('Archive chat from the More menu closes info and returns to the real Chats list',async t=>{
    const page=await pageFor(t),region=await openInfo(page);
    await region.getByRole('button',{name:'More chat info actions',exact:true}).click();
    await region.getByRole('button',{name:'Archive chat',exact:true}).click();
    await region.waitFor({state:'detached'});await page.getByRole('button',{name:/^Archived/}).waitFor();
    assert.ok((await page.evaluate(()=>JSON.parse(localStorage.getItem('gsu_conversation_list_u-me')).archived)).includes(C1));
    assert.equal(await page.getByRole('button',{name:'Back to chats',exact:true}).count(),0);
  });

  await t.test('mute and pin switches guard pending writes and roll back mute failure',async t=>{
    const page=await pageFor(t),region=await openInfo(page);
    const muted=()=>state.chatMembers.find(m=>m.user_id==='u-me'&&m.chat_id===C1).muted;
    const pinned=()=>state.chatMembers.find(m=>m.user_id==='u-me'&&m.chat_id===C1).is_pinned;
    state.preferencesError='Preferences could not be saved.';state.preferencesDelayMs=300;
    await region.getByRole('button',{name:'Mute',exact:true}).click();
    assert.equal(await region.getByRole('button',{name:'Unmute',exact:true}).isDisabled(),true);
    await region.getByRole('alert').filter({hasText:state.preferencesError}).waitFor();
    await region.getByRole('button',{name:'Mute',exact:true}).waitFor();
    assert.ok(!muted(),'failed mute rolls back');
    state.preferencesError=null;state.preferencesDelayMs=0;
    await region.getByRole('button',{name:'Mute',exact:true}).click();
    await waitForState(page,()=>muted()===true);
    const muteSwitch=region.getByRole('switch',{name:'Mute notifications',exact:true});
    assert.equal(await muteSwitch.getAttribute('aria-checked'),'true');
    await muteSwitch.click();await waitForState(page,()=>muted()===false);
    const pinSwitch=region.getByRole('switch',{name:'Pin chat',exact:true});
    assert.equal(await pinSwitch.getAttribute('aria-checked'),'true');
    await pinSwitch.click();await waitForState(page,()=>pinned()===false);
    await page.waitForFunction(()=>document.querySelector('[data-info-page="true"] [role="switch"][aria-label="Pin chat"]')?.getAttribute('aria-checked')==='false');
  });

  await t.test('managed class Leave explains the restriction and Mute instead persists without leaving',async t=>{
    const page=await pageFor(t),region=await openInfo(page);
    const muted=()=>state.chatMembers.find(m=>m.chat_id===C1&&m.user_id==='u-me').muted;
    await region.getByRole('button',{name:'Leave group',exact:true}).click();
    const sheet=page.getByRole('dialog',{name:"You can't leave a class room",exact:true});await sheet.waitFor();
    state.preferencesError='Mute failed';
    await sheet.getByRole('button',{name:'Mute instead',exact:true}).click();
    await sheet.getByRole('alert').filter({hasText:'Mute failed'}).waitFor();
    state.preferencesError=null;
    await sheet.getByRole('button',{name:'Mute instead',exact:true}).click();
    await sheet.waitFor({state:'detached'});await waitForState(page,()=>muted()===true);
    await region.getByRole('button',{name:'Leave group',exact:true}).click();
    await sheet.getByRole('button',{name:'Mute instead',exact:true}).click();
    await sheet.waitFor({state:'detached'});assert.equal(muted(),true);
    assert.equal(state.safetyRequests.length,0,'managed room never calls leave RPC');
  });

  await t.test('custom-group Leave is cancelable, retryable and only removes membership after server confirmation',async t=>{
    const page=await pageFor(t);await page.getByRole('button',{name:'Back to chats',exact:true}).click();
    await page.locator('button[class*="min-h-[76px]"]',{hasText:'CSC 205 Study Group'}).first().click();
    await page.getByRole('button',{name:'Open info for CSC 205 Study Group',exact:true}).click();const region=info(page);await region.waitFor();
    await region.getByRole('button',{name:'Leave group',exact:true}).click();
    const sheet=page.getByRole('dialog',{name:'Leave this group?',exact:true});await sheet.waitFor();
    await sheet.getByRole('button',{name:'Cancel',exact:true}).click();await sheet.waitFor({state:'detached'});
    assert.equal(state.safetyRequests.length,0);
    await region.getByRole('button',{name:'Leave group',exact:true}).click();state.safetyError='Leave failed';
    await sheet.getByRole('button',{name:'Leave group',exact:true}).click();
    await sheet.getByRole('alert').filter({hasText:'Leave failed'}).waitFor();
    assert.ok(state.chatMembers.some(m=>m.chat_id===C5&&m.user_id==='u-me'));
    state.safetyError=null;state.safetyDelayMs=200;
    await sheet.getByRole('button',{name:'Leave group',exact:true}).click();
    await sheet.waitFor({state:'detached'});await region.waitFor({state:'detached'});
    await page.getByRole('button',{name:'Join class',exact:true}).waitFor();
    assert.equal(state.chatMembers.some(m=>m.chat_id===C5&&m.user_id==='u-me'),false);
    assert.ok(state.chats.some(c=>c.id===C5),'no room deletion');
    assert.deepEqual(state.safetyRequests,[{name:'leave_custom_chat',p_chat:C5},{name:'leave_custom_chat',p_chat:C5}]);
  });

  await t.test('Report from info uses the conversation target, waits for confirmation and keeps info on Back',async t=>{
    const page=await pageFor(t),region=await openInfo(page);
    await region.getByRole('button',{name:'Report group',exact:true}).click();
    let sheet=page.getByRole('dialog',{name:'Report',exact:true});await sheet.waitFor();
    await back(page);await sheet.waitFor({state:'detached'});await region.waitFor();
    assert.equal(state.safetyRequests.length,0);
    await region.getByRole('button',{name:'Report group',exact:true}).click();state.safetyDelayMs=250;
    await sheet.getByRole('button',{name:'Spam or scam',exact:true}).click();
    await sheet.getByRole('status').waitFor();
    assert.equal(await sheet.getByRole('button',{name:'Something else',exact:true}).isDisabled(),true);
    await sheet.waitFor({state:'detached'});
    await region.getByRole('status').filter({hasText:'Thanks — admins will review this'}).waitFor();
    assert.deepEqual(state.safetyRequests,[{name:'submit_chat_safety_report',p_chat:C1,p_reason:'Spam or scam'}]);
    assert.equal(state.messages.some(m=>m.content==='Spam or scam'),false,'no fake message created for reporting');
  });

  await t.test('missing report endpoint is explicit and a real report failure can be retried',async t=>{
    const page=await pageFor(t),region=await openInfo(page);state.safetyMissing=true;
    await region.getByRole('button',{name:'Report group',exact:true}).click();
    const sheet=page.getByRole('dialog',{name:'Report',exact:true});await sheet.waitFor();
    await sheet.getByRole('button',{name:'Misinformation',exact:true}).click();
    await sheet.getByRole('alert').filter({hasText:'This action is not available on this server yet. Nothing was changed.'}).waitFor();
    assert.equal(await region.getByText('Thanks — admins will review this',{exact:true}).count(),0);
    state.safetyMissing=false;state.safetyError='Could not save report';
    await sheet.getByRole('button',{name:'Something else',exact:true}).click();
    await sheet.getByRole('alert').filter({hasText:'Could not save report'}).waitFor();
    state.safetyError=null;
    await sheet.getByRole('button',{name:'Something else',exact:true}).click();
    await sheet.waitFor({state:'detached'});await region.waitFor();
  });

  await t.test('direct Contact info keeps focus and draft, reports the DM and confirms block changes',async t=>{
    const page=await pageFor(t);await page.getByRole('button',{name:'Back to chats',exact:true}).click();await openDm(page);
    await message(page).fill('Keep my direct draft');
    const opener=page.getByRole('button',{name:'Open info for Ibrahim Sani',exact:true});
    await opener.click();const region=contactInfo(page);await region.waitFor();
    await region.getByRole('heading',{name:'Contact info',exact:true}).waitFor();
    await region.getByRole('button',{name:'Profile',exact:true}).click();
    await page.getByRole('button',{name:'Back to previous screen',exact:true}).waitFor();
    await page.getByRole('heading',{name:'Ibrahim Sani',exact:true}).first().waitFor();
    await back(page);await region.waitFor();
    await page.waitForFunction(()=>document.activeElement?.getAttribute('data-info-page')==='true');
    await region.getByRole('button',{name:'Report Ibrahim',exact:true}).click();
    let sheet=page.getByRole('dialog',{name:'Report',exact:true});await sheet.waitFor();
    await sheet.getByRole('button',{name:'Harassment or bullying',exact:true}).click();await sheet.waitFor({state:'detached'});
    assert.deepEqual(state.safetyRequests,[{name:'submit_chat_safety_report',p_chat:C3,p_reason:'Harassment or bullying'}]);
    await region.getByRole('button',{name:'Block contact',exact:true}).click();
    sheet=page.getByRole('dialog',{name:'Block Ibrahim?',exact:true});await sheet.waitFor();
    await sheet.getByRole('button',{name:'Cancel',exact:true}).click();await sheet.waitFor({state:'detached'});
    assert.equal(state.profiles,undefined);
    await region.getByRole('button',{name:'Block contact',exact:true}).click();
    state.blockNoRows=true;await sheet.getByRole('button',{name:'Block',exact:true}).click();
    await sheet.getByRole('alert').filter({hasText:'The block change was not confirmed.'}).waitFor();
    state.blockNoRows=false;await sheet.getByRole('button',{name:'Block',exact:true}).click();
    await sheet.waitFor({state:'detached'});
    assert.deepEqual(state.profiles.find(p=>p.id==='u-me').blocked_users,['u-ibrahim']);
    await region.getByRole('button',{name:'Unblock contact',exact:true}).waitFor();
    await region.getByRole('button',{name:'Unblock contact',exact:true}).click();
    const unblockSheet=page.getByRole('dialog',{name:'Unblock Ibrahim?',exact:true});await unblockSheet.waitFor();
    await unblockSheet.getByRole('button',{name:'Unblock',exact:true}).click();await unblockSheet.waitFor({state:'detached'});
    await region.getByRole('button',{name:'Block contact',exact:true}).waitFor();
    await page.keyboard.press('Escape');await region.waitFor({state:'detached'});
    await expectFocused(page,opener);assert.equal(await message(page).inputValue(),'Keep my direct draft');
  });
});
