// Actual signed-in application, isolated synthetic HTTP data. No production writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {createServer as httpServer} from 'node:http';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {chatsDouble,seedMessages,seedMembers,C1,C3,C4,C5,ago} from './chats-list-fixture.mjs';

if(!process.env.CHROMIUM_PATH) throw new Error('CHROMIUM_PATH is required.');

test('chat info overview, shared media and conversation controls',async t=>{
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
  const attach=page=>page.getByRole('button',{name:'Attach',exact:true});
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
    await page.getByRole('button',{name:'Continue with matric number',exact:true}).click();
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
  async function actions(page,id){await bubble(page,id).click({button:'right'});await page.getByRole('group',{name:'Message actions',exact:true}).waitFor();return page.getByRole('dialog').last();}

  const info=page=>page.getByRole('region',{name:'Chat info',exact:true});
  async function openInfo(page){await page.getByRole('button',{name:/^Open info for 200L/}).click();await info(page).waitFor();return info(page);}
  async function back(page){return page.evaluate(async()=> (await import('/src/lib/backButton.ts')).runBackHandlers());}

  for(const settings of [{width:393,media:true},{width:320,height:640,dark:true,xl:true,media:true},{width:1280,media:true}]){
    await t.test(`group overview geometry and focus ${JSON.stringify(settings)}`,async t=>{
      const page=await pageFor(t,settings);const dialog=await openInfo(page);
      await dialog.getByRole('heading',{name:'Info',exact:true}).waitFor();
      await dialog.getByRole('button',{name:'Message Ibrahim Sani',exact:true}).waitFor();
      assert.equal(await dialog.getByRole('tab').count(),0,'overview replaces tab-heavy hub');
      assert.equal(await dialog.getByRole('group',{name:'Conversation overview'}).count(),1);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      const bad=await dialog.getByRole('button').evaluateAll(es=>es.filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return {name:e.getAttribute('aria-label')||e.textContent.trim(),w:r.width,h:r.height}}).filter(r=>r.w<43.9||r.h<43.9));
      assert.deepEqual(bad,[],'real rendered controls stay >=44px');
      await dialog.getByRole('heading',{name:'Info',exact:true}).scrollIntoViewIfNeeded();
      await shot(page,`group-info-${settings.width}${settings.dark?'-dark-xl':''}`);
      const buttons=dialog.getByRole('button');await buttons.last().scrollIntoViewIfNeeded();
      await shot(page,`group-members-${settings.width}${settings.dark?'-dark-xl':''}`);
      assert.equal(await dialog.getByText(/UG25\/SCI\/2210/).count(),0,'other student identifiers stay private');
      assert.equal(await dialog.getAttribute('aria-modal'),null,'Info is a pushed page, not a modal');
      const primary=page.getByRole('navigation',{name:'Primary navigation'});
      if(settings.width<1000) {await primary.getByRole('button',{name:'Chats',exact:true}).waitFor();assert.equal(await primary.evaluate(e=>Boolean(e.closest('[inert]'))),false);}
      assert.equal(await message(page).count(),0,'underlying transcript is inaccessible while Info is shown');
      await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
      assert.equal(await page.getByRole('button',{name:/^Open info for 200L/}).evaluate(e=>document.activeElement===e),true);
    });
  }

  await t.test('Info is owned by Chats: tabs and Create remain usable; native Back pops profile, Info, then thread',async t=>{
    const page=await pageFor(t);await message(page).fill('Retain this room draft');const region=await openInfo(page);
    const nav=page.getByRole('navigation',{name:'Primary navigation'});await nav.getByRole('button',{name:'Pulse',exact:true}).click();
    await region.waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>document.body.style.overflow),'','a hidden Info page must not lock another tab');
    await nav.getByRole('button',{name:'Chats',exact:true}).click();await region.waitFor();
    await page.getByRole('button',{name:'Create',exact:true}).click();const create=page.getByRole('dialog',{name:'Create',exact:true});await create.waitFor();await page.keyboard.press('Escape');await create.waitFor({state:'detached'});await region.waitFor();
    await region.getByRole('button',{name:"View Ibrahim Sani's profile",exact:true}).click();
    const profile=page.getByRole('dialog',{name:'Ibrahim Sani profile',exact:true});await profile.waitFor();
    await back(page);await profile.waitFor({state:'detached'});await region.waitFor();
    await back(page);await region.waitFor({state:'detached'});assert.equal(await message(page).inputValue(),'Retain this room draft');
    await back(page);await page.getByRole('button',{name:'Join class',exact:true}).waitFor();
  });

  await t.test('Info global Search returns to the retained Info page with keyboard and Android Back ownership',async t=>{
    const page=await pageFor(t),region=await openInfo(page);await region.getByRole('button',{name:'Search',exact:true}).click();
    await page.getByRole('searchbox',{name:'Search campus',exact:true}).fill('Ibrahim');
    await back(page);await region.waitFor();await region.getByRole('heading',{name:'Info',exact:true}).waitFor();
    await region.getByRole('button',{name:'Search',exact:true}).click();await page.getByRole('searchbox',{name:'Search campus',exact:true}).waitFor();
    await page.keyboard.press('Escape');await region.waitFor();
  });

  await t.test('media detail has honest empty states and Back/Escape restores overview focus without closing thread',async t=>{
    const page=await pageFor(t);await message(page).fill('Keep my room draft');const dialog=await openInfo(page);
    const media=dialog.getByRole('button',{name:/^Media, links and files/});await media.click();
    await dialog.getByRole('heading',{name:'Media, links and files',exact:true}).waitFor();
    for(const section of ['Photos and voice notes','Documents','Links'])assert.equal(await dialog.getByRole('region',{name:section,exact:true}).count(),1);
    assert.equal(await dialog.getByText('No web links shared in this conversation yet.',{exact:true}).count(),1);
    await shot(page,'group-media-empty');await page.keyboard.press('Escape');
    await dialog.getByRole('heading',{name:'Info',exact:true}).waitFor();
    assert.equal(await media.evaluate(e=>document.activeElement===e),true);
    await media.click();assert.equal(await back(page),true);await dialog.getByRole('heading',{name:'Info',exact:true}).waitFor();
    await dialog.getByRole('button',{name:'Close group info',exact:true}).click();assert.equal(await message(page).inputValue(),'Keep my room draft');
  });

  await t.test('shared photo previews are real images and close above the retained info overview',async t=>{
    const page=await pageFor(t,{media:true}),dialog=await openInfo(page);
    const photo=dialog.getByRole('button',{name:'Open Study-notes-1.svg',exact:true});await photo.click();
    const preview=page.getByRole('dialog',{name:'Image preview',exact:true});await preview.waitFor();
    await page.keyboard.press('Escape');await preview.waitFor({state:'detached'});
    assert.equal(await dialog.count(),1);assert.equal(await photo.evaluate(e=>document.activeElement===e),true);
  });

  await t.test('settings preserves locked room semantics and nested Back focuses its opener',async t=>{
    const page=await pageFor(t),dialog=await openInfo(page);
    await dialog.getByRole('button',{name:'Conversation settings',exact:true}).click();
    await dialog.getByRole('heading',{name:'Conversation settings',exact:true}).waitFor();
    assert.equal(await dialog.getByRole('button',{name:/Class rooms can’t be left/}).count(),1);
    assert.equal(await dialog.getByRole('button',{name:/^Leave/}).count(),0);
    await shot(page,'group-settings');
    await dialog.getByRole('button',{name:'Back to group info',exact:true}).click();
    assert.equal(await dialog.getByRole('button',{name:'Conversation settings',exact:true}).evaluate(e=>document.activeElement===e),true);
    await page.keyboard.press('Escape');await openInfo(page);await dialog.getByRole('heading',{name:'Info',exact:true}).waitFor();
  });

  await t.test('mute/pin writes are guarded while pending; failures are visible in the drawer and mute rolls back',async t=>{
    const page=await pageFor(t),dialog=await openInfo(page);
    state.preferencesError='Preferences could not be saved.';state.preferencesDelayMs=300;
    await dialog.getByRole('button',{name:'Mute',exact:true}).click();
    assert.equal(await dialog.getByRole('button',{name:'Unmute',exact:true}).isDisabled(),true);
    await dialog.getByRole('alert').filter({hasText:state.preferencesError}).waitFor();
    await dialog.getByRole('button',{name:'Mute',exact:true}).waitFor();
    assert.ok(!state.chatMembers.find(m=>m.user_id==='u-me'&&m.chat_id===C1).muted);
    state.preferencesError=null;await dialog.getByRole('button',{name:'Mute',exact:true}).click();
    await waitForState(page,()=>state.chatMembers.find(m=>m.user_id==='u-me'&&m.chat_id===C1).muted===true);
    await dialog.getByRole('button',{name:'Conversation settings',exact:true}).click();
    await dialog.getByRole('button',{name:/Unpin from top of Chats/}).click();
    await waitForState(page,()=>state.chatMembers.find(m=>m.user_id==='u-me'&&m.chat_id===C1).is_pinned===false);
  });

  await t.test('member failures expose Retry, and loading/success recover without inventing people',async t=>{
    const page=await pageFor(t);state.failMembers=true;state.membersDelayMs=200;
    const dialog=await openInfo(page);await dialog.getByRole('button',{name:'Retry members',exact:true}).waitFor();
    await shot(page,'group-members-error');state.failMembers=false;
    await dialog.getByRole('button',{name:'Retry members',exact:true}).click();
    await dialog.getByRole('status').filter({hasText:'Refreshing members'}).waitFor();
    await dialog.getByRole('button',{name:'Retry members',exact:true}).waitFor({state:'detached'});
    await dialog.getByRole('button',{name:'Message Ibrahim Sani',exact:true}).waitFor();
  });

  await t.test('member search reports zero matches and profile opens above info without escaping focus',async t=>{
    const page=await pageFor(t);
    state.chatMembers.push(...['u-fatima','u-halima','u-okafor','u-extra-one'].map(user_id=>({chat_id:C1,user_id,joined_at:ago(2)})));
    const dialog=await openInfo(page),search=dialog.getByRole('searchbox',{name:'Search group members',exact:true});await search.waitFor();
    await search.fill('Nobody matches this query');await dialog.getByText('No members match your search.',{exact:true}).waitFor();
    await search.fill('Ibrahim');assert.equal(await dialog.getByRole('button',{name:/^Message /}).count(),1);
    const opener=dialog.getByRole('button',{name:"View Ibrahim Sani's profile",exact:true});await opener.click();
    const profile=page.getByRole('dialog',{name:'Ibrahim Sani profile',exact:true});await profile.waitFor();
    await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Ibrahim Sani profile');
    await page.keyboard.press('Escape');await profile.waitFor({state:'detached'});assert.equal(await dialog.count(),1);
    assert.equal(await opener.evaluate(e=>document.activeElement===e),true);
  });

  await t.test('dismissed delayed member DM cannot navigate away; successful retry still opens the real thread',async t=>{
    const page=await pageFor(t);let dialog=await openInfo(page);state.dmDelayMs=800;
    const response=page.waitForResponse(r=>new URL(r.url()).pathname==='/rest/v1/rpc/start_dm');
    await dialog.getByRole('button',{name:'Message Yusuf Adamu',exact:true}).click();
    await dialog.getByRole('button',{name:'Close group info',exact:true}).click();await response;await page.waitForTimeout(100);
    assert.equal(await page.getByRole('button',{name:/^Open info for 200L/}).count(),1);
    state.dmDelayMs=0;dialog=await openInfo(page);await dialog.getByRole('button',{name:'Message Ibrahim Sani',exact:true}).click();
    await page.getByRole('button',{name:'Open info for Ibrahim Sani',exact:true}).waitFor();
  });

  await t.test('switching tabs during a member DM request cannot replace the retained Info conversation',async t=>{
    const page=await pageFor(t),region=await openInfo(page);state.dmDelayMs=800;
    const response=page.waitForResponse(r=>new URL(r.url()).pathname==='/rest/v1/rpc/start_dm');
    await region.getByRole('button',{name:'Message Yusuf Adamu',exact:true}).click();
    const nav=page.getByRole('navigation',{name:'Primary navigation'});await nav.getByRole('button',{name:'Pulse',exact:true}).click();
    await response;await nav.getByRole('button',{name:'Chats',exact:true}).click();await region.waitFor();
    await region.getByRole('heading',{name:'200L Environmental Management',exact:true}).waitFor();
    await region.getByRole('button',{name:'Close group info',exact:true}).click();await page.getByRole('button',{name:/^Open info for 200L/}).waitFor();
  });

  await t.test('Info Starred messages pushes Saved and privacy pushes Privacy; both Back paths restore Info and draft',async t=>{
    const page=await pageFor(t);await message(page).fill('A retained draft');const region=await openInfo(page);
    await region.getByRole('button',{name:/^Starred messages/}).click();await page.getByRole('heading',{name:'Saved',exact:true}).waitFor();
    assert.equal(await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'Chats',exact:true}).getAttribute('aria-current'),'page');
    await page.getByRole('heading',{name:'Bookmarked posts on this device',exact:true}).waitFor();
    assert.equal(await page.getByRole('dialog',{name:'Starred Messages',exact:true}).count(),0);
    await back(page);await region.waitFor();
    await region.getByRole('button',{name:/^Encryption & privacy/}).click();await page.getByRole('heading',{name:'Privacy & access',exact:true}).waitFor();
    assert.equal(await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'Chats',exact:true}).getAttribute('aria-current'),'page');
    await page.getByText(/This chat does not use end-to-end encryption. Access follows/).waitFor();
    await page.keyboard.press('Escape');await region.waitFor();await region.getByRole('heading',{name:'Info',exact:true}).waitFor();
    await back(page);await message(page).waitFor();assert.equal(await message(page).inputValue(),'A retained draft');
  });

  await t.test('Saved Open reveals and jumps to a message even when Info belongs to the same room',async t=>{
    const page=await pageFor(t,{starred:true});const region=await openInfo(page);
    await region.getByRole('button',{name:/^Starred messages/}).click();await page.getByRole('heading',{name:'Saved',exact:true}).waitFor();
    await page.getByRole('button',{name:'Open',exact:true}).click();await region.waitFor({state:'detached'});await message(page).waitFor();
    await bubble(page,'m1').waitFor();assert.equal(await page.getByRole('button',{name:/^Open info for 200L/}).count(),1);
  });

  await t.test('custom-group Leave is cancelable, retryable and only removes membership after server confirmation',async t=>{
    const page=await pageFor(t);await page.getByRole('button',{name:'Back to chats',exact:true}).click();
    await page.locator('button[class*="min-h-[76px]"]',{hasText:'CSC 205 Study Group'}).first().click();
    await page.getByRole('button',{name:'Open info for CSC 205 Study Group',exact:true}).click();const region=info(page);
    await region.getByRole('button',{name:'Leave group',exact:true}).click();const sheet=page.getByRole('dialog',{name:'Leave this group?',exact:true});
    await sheet.getByRole('button',{name:'Cancel',exact:true}).click();await sheet.waitFor({state:'detached'});assert.equal(state.safetyRequests.length,0);
    await region.getByRole('button',{name:'Leave group',exact:true}).click();state.safetyError='Leave failed';
    await sheet.getByRole('button',{name:'Leave group',exact:true}).click();await sheet.getByRole('alert').filter({hasText:'Leave failed'}).waitFor();
    assert.ok(state.chatMembers.some(m=>m.chat_id===C5&&m.user_id==='u-me'));
    state.safetyError=null;state.safetyDelayMs=300;await sheet.getByRole('button',{name:'Leave group',exact:true}).click();await sheet.getByRole('status').waitFor();
    await back(page);await sheet.waitFor();
    await sheet.waitFor({state:'detached'});await region.waitFor({state:'detached'});await page.getByRole('button',{name:'Join class',exact:true}).waitFor();
    assert.equal(state.chatMembers.some(m=>m.chat_id===C5&&m.user_id==='u-me'),false);assert.ok(state.chats.some(c=>c.id===C5),'no room deletion');
    assert.deepEqual(state.safetyRequests,[{name:'leave_custom_chat',p_chat:C5},{name:'leave_custom_chat',p_chat:C5}]);
  });

  await t.test('Info report uses explicit conversation target, waits for confirmation and preserves Info on Back',async t=>{
    const page=await pageFor(t),region=await openInfo(page);
    await region.getByRole('button',{name:'Report group',exact:true}).click();
    let sheet=page.getByRole('dialog',{name:'Report',exact:true});await sheet.waitFor();
    await back(page);await sheet.waitFor({state:'detached'});await region.waitFor();assert.equal(state.safetyRequests.length,0);
    await region.getByRole('button',{name:'Report group',exact:true}).click();state.safetyDelayMs=250;
    await sheet.getByRole('button',{name:'Spam or scam',exact:true}).click();
    await sheet.getByRole('status').waitFor();assert.equal(await sheet.getByRole('button',{name:'Something else',exact:true}).isDisabled(),true);
    await sheet.waitFor({state:'detached'});await region.getByRole('status').filter({hasText:'Thanks — admins will review this'}).waitFor();
    assert.deepEqual(state.safetyRequests,[{name:'submit_chat_safety_report',p_chat:C1,p_reason:'Spam or scam'}]);
    assert.equal(state.messages.some(m=>m.content==='Spam or scam'),false,'no fake message created for reporting');
  });

  await t.test('missing report endpoint is explicit, no success; real failure can be retried',async t=>{
    const page=await pageFor(t),region=await openInfo(page);state.safetyMissing=true;
    await region.getByRole('button',{name:'Report group',exact:true}).click();const sheet=page.getByRole('dialog',{name:'Report',exact:true});
    await sheet.getByRole('button',{name:'Misinformation',exact:true}).click();
    await sheet.getByRole('alert').filter({hasText:'This action is not available on this server yet. Nothing was changed.'}).waitFor();
    assert.equal(await region.getByText('Thanks — admins will review this',{exact:true}).count(),0);
    state.safetyMissing=false;state.safetyError='Could not save report';await sheet.getByRole('button',{name:'Something else',exact:true}).click();
    await sheet.getByRole('alert').filter({hasText:'Could not save report'}).waitFor();
    state.safetyError=null;await sheet.getByRole('button',{name:'Something else',exact:true}).click();await sheet.waitFor({state:'detached'});await region.waitFor();
  });

  await t.test('class Leave explains restriction and Mute instead preserves an already-muted room',async t=>{
    const page=await pageFor(t),region=await openInfo(page);
    await region.getByRole('button',{name:'Leave class room',exact:true}).click();
    const sheet=page.getByRole('dialog',{name:"You can't leave a class room",exact:true});await sheet.waitFor();
    state.preferencesError='Mute failed';await sheet.getByRole('button',{name:'Mute instead',exact:true}).click();await sheet.getByRole('alert').filter({hasText:'Mute failed'}).waitFor();
    state.preferencesError=null;await sheet.getByRole('button',{name:'Mute instead',exact:true}).click();await sheet.waitFor({state:'detached'});
    assert.equal(state.chatMembers.find(m=>m.chat_id===C1&&m.user_id==='u-me').muted,true);
    await region.getByRole('button',{name:'Leave class room',exact:true}).click();await sheet.getByRole('button',{name:'Mute instead',exact:true}).click();await sheet.waitFor({state:'detached'});
    assert.equal(state.chatMembers.find(m=>m.chat_id===C1&&m.user_id==='u-me').muted,true);
    assert.equal(state.safetyRequests.length,0,'managed room never calls leave RPC');
  });

  await t.test('direct Info reports the actual DM; Block has cancel, failure and confirmed persistence',async t=>{
    const page=await pageFor(t);await page.getByRole('button',{name:'Back to chats',exact:true}).click();await openDm(page);
    await page.getByRole('button',{name:'Open info for Ibrahim Sani',exact:true}).click();const region=info(page);
    await region.getByRole('button',{name:'Report Ibrahim',exact:true}).click();let sheet=page.getByRole('dialog',{name:'Report',exact:true});
    await sheet.getByRole('button',{name:'Harassment or bullying',exact:true}).click();await sheet.waitFor({state:'detached'});
    assert.deepEqual(state.safetyRequests,[{name:'submit_chat_safety_report',p_chat:C3,p_reason:'Harassment or bullying'}]);
    await region.getByRole('button',{name:'Block',exact:true}).click();sheet=page.getByRole('dialog',{name:'Block Ibrahim?',exact:true});await sheet.getByRole('button',{name:'Cancel',exact:true}).click();
    await sheet.waitFor({state:'detached'});assert.equal(state.profiles,undefined);
    await region.getByRole('button',{name:'Block',exact:true}).click();state.blockNoRows=true;await sheet.getByRole('button',{name:'Block',exact:true}).click();await sheet.getByRole('alert').filter({hasText:'The block change was not confirmed.'}).waitFor();
    state.blockNoRows=false;await sheet.getByRole('button',{name:'Block',exact:true}).click();await sheet.waitFor({state:'detached'});
    assert.deepEqual(state.profiles.find(p=>p.id==='u-me').blocked_users,['u-ibrahim']);
    await region.getByRole('button',{name:'Unblock',exact:true}).waitFor();
  });

  await t.test('direct-chat info contains focus and returns to its opener without changing the draft',async t=>{
    const page=await pageFor(t);await page.getByRole('button',{name:'Back to chats',exact:true}).click();await openDm(page);
    await message(page).fill('Keep my direct draft');const opener=page.getByRole('button',{name:'Open info for Ibrahim Sani',exact:true});await opener.click();
    const directInfo=info(page);await directInfo.waitFor();
    await directInfo.getByRole('button',{name:'Profile',exact:true}).click();
    const profile=page.getByRole('dialog',{name:'Ibrahim Sani profile',exact:true});await profile.waitFor();
    await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Ibrahim Sani profile');
    await page.keyboard.press('Tab');assert.equal(await profile.evaluate(e=>e.contains(document.activeElement)),true);
    await page.keyboard.press('Escape');await profile.waitFor({state:'detached'});await directInfo.waitFor();
    await page.keyboard.press('Escape');await directInfo.waitFor({state:'detached'});
    assert.equal(await opener.evaluate(e=>document.activeElement===e),true);assert.equal(await message(page).inputValue(),'Keep my direct draft');
  });

  await t.test('archive from info closes the drawer and returns to the actual Chats list',async t=>{
    const page=await pageFor(t),dialog=await openInfo(page);await dialog.getByRole('button',{name:'Conversation settings',exact:true}).click();
    await dialog.getByRole('button',{name:/^Archive conversation/}).click();await dialog.waitFor({state:'detached'});
    await page.getByRole('button',{name:/^Archived/}).waitFor();
    assert.ok((await page.evaluate(()=>JSON.parse(localStorage.getItem('gsu_conversation_list_u-me')).archived)).includes(C1));
    assert.equal(await page.getByRole('button',{name:'Back to chats',exact:true}).count(),0);
  });

  await t.test('shared links stay genuine, can return to a message, and search/menus preserve room draft',async t=>{
    const page=await pageFor(t);
    state.messages.push({id:'m-link',chat_id:C1,sender_id:'u-ibrahim',content:'Read https://example.org/study',created_at:ago(2)});
    // Re-enter the thread to request the changed synthetic history.
    await page.getByRole('button',{name:'Back to chats',exact:true}).click();await page.getByRole('button',{name:/^Room: 200L/}).click();await bubble(page,'m-link').waitFor();
    await message(page).fill('Room draft remains');let dialog=await openInfo(page);
    await dialog.getByRole('button',{name:/^Media, links and files/}).click();
    const link=dialog.getByRole('link',{name:'https://example.org/study',exact:true});await link.waitFor();assert.equal(await link.getAttribute('rel'),'noopener noreferrer');
    await dialog.getByRole('button',{name:'View msg',exact:true}).click();await dialog.waitFor({state:'detached'});
    assert.equal(await message(page).inputValue(),'Room draft remains');
    dialog=await openInfo(page);await dialog.getByRole('button',{name:'Search',exact:true}).click();
    const search=page.getByRole('searchbox',{name:'Search campus',exact:true});await search.fill('Read');
    await page.getByRole('button',{name:'Back',exact:true}).click();await dialog.waitFor();
    await dialog.getByRole('button',{name:'Close group info',exact:true}).click();await dialog.waitFor({state:'detached'});
    dialog=await openInfo(page);await dialog.getByRole('button',{name:'Conversation options',exact:true}).click();await page.getByRole('group',{name:'Conversation actions',exact:true}).waitFor();
    await shot(page,'conversation-options');await page.keyboard.press('Escape');assert.equal(await message(page).inputValue(),'Room draft remains');
  });
});
