// Production component fixtures, synthetic HTTP data. No production writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {createServer as httpServer} from 'node:http';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {chatsDouble} from './chats-list-fixture.mjs';

if(!process.env.CHROMIUM_PATH) throw new Error('CHROMIUM_PATH is required.');

test('Campus and notice board production flows',async t=>{
  const {state,handler}=chatsDouble();
  const api=httpServer(handler);api.listen(0,'127.0.0.1');await once(api,'listening');t.after(()=>api.close());
  const server=await createServer({define:{
    'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(`http://127.0.0.1:${api.address().port}`),
    'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('fixture-only'),
  },server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
  await server.listen();t.after(()=>server.close());
  const base=`http://127.0.0.1:${server.httpServer.address().port}`;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});t.after(()=>browser.close());
  async function pageFor(t,{width=393,height=852,dark=false,xl=false,query=''}={}){
    state.noticeAckError=null;state.noticeStateError=false;state.noticeAckDelayMs=0;state.noticeAcks.clear();state.noticeAckRequests=0;
    const page=await browser.newPage({viewport:{width,height},colorScheme:dark?'dark':'light',reducedMotion:'reduce',serviceWorkers:'block'});
    page.setDefaultTimeout(10000);t.after(()=>page.close());
    const errors=[];page.on('pageerror',e=>errors.push(e.message));t.after(()=>assert.deepEqual(errors,[]));
    await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
    await page.addInitScript(({dark,xl})=>{
      localStorage.setItem('gsu_theme',dark?'dark':'light');
      const apply=()=>{document.documentElement.classList.toggle('dark',dark);if(xl)document.documentElement.style.setProperty('--ts','1.25')};
      if(document.documentElement)apply();else document.addEventListener('DOMContentLoaded',apply,{once:true});
    },{dark,xl});
    await page.clock.setFixedTime(new Date('2026-12-10T09:40:00Z'));
    await page.goto(base+'/tests/fixtures/campus-notices.html'+query);
    return page;
  }
  async function shot(page,name){if(process.env.CAPTURE_CAMPUS_DIR){await mkdir(process.env.CAPTURE_CAMPUS_DIR,{recursive:true});await page.screenshot({path:`${process.env.CAPTURE_CAMPUS_DIR}/${name}.png`,animations:'disabled'});}}
  async function waitForState(page,fn){for(let i=0;i<100;i++){if(fn())return;await page.waitForTimeout(50);}assert.ok(fn(),'fixture state updated');}
  const detail=page=>page.getByRole('dialog',{name:'Notice detail',exact:true});
  const openNotice=(page,title='Semester registration closes on Friday')=>page.getByRole('button',{name:`Open notice: ${title}`,exact:true});
  async function back(page){return page.evaluate(async()=> (await import('/src/lib/backButton.ts')).runBackHandlers());}
  async function noOverflow(page){assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);}

  for(const settings of [{width:393},{width:320,height:640,dark:true,xl:true},{width:1280}]){
    await t.test(`Campus / board / detail geometry ${JSON.stringify(settings)}`,async t=>{
      const page=await pageFor(t,settings);await page.getByRole('region',{name:'Up next',exact:true}).waitFor().catch(async error=>{if(process.env.CAPTURE_CAMPUS_DIR)await shot(page,`failure-up-next-${settings.width}`);throw error;});
      await page.getByText('Good morning, Amina',{exact:true}).waitFor();
      await page.getByText('2 classes today',{exact:true}).waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.classList.contains('dark')),Boolean(settings.dark));
      if(settings.xl)assert.equal(await page.evaluate(()=>document.documentElement.style.getPropertyValue('--ts')),'1.25');
      await noOverflow(page);await shot(page,`campus-${settings.width}${settings.dark?'-dark-xl':''}`);
      await page.getByRole('button',{name:/Notice board/i}).click();
      await openNotice(page).waitFor();await noOverflow(page);
      const summary=page.locator('[data-notice-summary="n-school"]');
      assert.equal(await summary.locator('.notice-preview').evaluate(e=>getComputedStyle(e).webkitLineClamp),'2');
      assert.equal(await page.getByRole('button',{name:'Acknowledge',exact:true}).count(),0,'board is summary-first');
      await shot(page,`notices-${settings.width}${settings.dark?'-dark-xl':''}`);
      await openNotice(page).click();const screen=detail(page);await screen.waitFor();
      await screen.getByRole('heading',{name:'Semester registration closes on Friday',exact:true}).waitFor();
      const title=await screen.locator('h1').evaluate(e=>getComputedStyle(e).fontSize);assert.equal(title,settings.xl?'37.5px':'30px');
      assert.deepEqual(await screen.getByRole('button').evaluateAll(es=>es.map(e=>e.getBoundingClientRect()).filter(r=>r.width<43.9||r.height<43.9).map(r=>({width:r.width,height:r.height}))),[]);
      await noOverflow(page);await shot(page,`notice-detail-${settings.width}${settings.dark?'-dark-xl':''}`);
      const buttons=screen.getByRole('button');await buttons.last().focus();await page.keyboard.press('Tab');
      assert.equal(await buttons.first().evaluate(e=>document.activeElement===e),true);
      await page.keyboard.press('Escape');await screen.waitFor({state:'detached'});
      assert.equal(await openNotice(page).evaluate(e=>document.activeElement===e),true);
    });
  }

  await t.test('filter strip supports keyboard reveal; search and Back preserve board context',async t=>{
    const page=await pageFor(t,{width:320,query:'?notices'});const all=page.getByRole('tab',{name:'All',exact:true});await all.focus();await page.keyboard.press('End');
    assert.equal(await page.getByRole('tab',{name:'My Submissions',exact:true}).getAttribute('aria-selected'),'true');
    await page.keyboard.press('Home');const search=page.getByRole('searchbox',{name:'Search notices',exact:true});await search.fill('registration');
    assert.equal(await page.locator('[data-notice-summary]').count(),1);await openNotice(page).click();assert.equal(await back(page),true);await detail(page).waitFor({state:'detached'});
    assert.equal(await search.inputValue(),'registration');await search.fill('No matching notice');await page.getByRole('heading',{name:'No notices match that search',exact:true}).waitFor();
    await page.getByRole('button',{name:'Clear notice search',exact:true}).click();assert.equal(await page.locator('[data-notice-summary]').count(),3);
  });

  await t.test('opening a notice records its acknowledgement; failure retries and returning updates the summary',async t=>{
    const page=await pageFor(t,{query:'?notices'});    await page.waitForLoadState('networkidle');
    assert.equal(await openNotice(page).getByLabel('Unread notice').count(),1);
    state.noticeAckError='Acknowledgement could not be saved.';state.noticeAckDelayMs=300;
    await openNotice(page).click();const screen=detail(page);
    const saving=screen.getByRole('button',{name:'Saving…',exact:true});await saving.waitFor();assert.equal(await saving.isDisabled(),true);
    await screen.getByRole('alert').filter({hasText:state.noticeAckError}).waitFor();assert.equal(state.noticeAcks.size,0);
    state.noticeAckError=null;await screen.getByRole('button',{name:'Acknowledge',exact:true}).click();await screen.getByRole('button',{name:'Acknowledged',exact:true}).waitFor();
    assert.equal(state.noticeAckRequests,2);assert.equal(state.noticeAcks.has('n-school'),true);
    await screen.getByRole('button',{name:'Back to notice board',exact:true}).click();assert.equal(await openNotice(page).getByLabel('Unread notice').count(),0);
  });

  await t.test('acknowledgement stays scoped to its notice and another detail keeps its own state and PDF link',async t=>{
    const page=await pageFor(t,{query:'?notices'});await page.waitForLoadState('networkidle');state.noticeAckDelayMs=800;
    const response=page.waitForResponse(r=>new URL(r.url()).pathname==='/rest/v1/rpc/acknowledge_notice');
    await openNotice(page).click();await response;
    assert.equal(state.noticeAcks.has('n-school'),true);assert.equal(state.noticeAcks.has('n-dept'),false);
    state.noticeAckError='Second notice not acknowledged.';state.noticeAckDelayMs=0;
    await detail(page).getByRole('button',{name:'Back to notice board',exact:true}).click();await openNotice(page,'ENV 203 laboratory preparation').click();
    const screen=detail(page);await screen.getByRole('alert').filter({hasText:state.noticeAckError}).waitFor();
    await screen.getByRole('button',{name:'Acknowledge',exact:true}).waitFor();
    assert.equal(await screen.getByRole('button',{name:'Acknowledged',exact:true}).count(),0);
    const pdf=screen.getByRole('link',{name:'Open attached PDF',exact:true});await pdf.waitFor();assert.match(await pdf.getAttribute('href'),/^data:application\/pdf/);
    assert.equal(state.noticeAcks.has('n-school'),true);assert.equal(state.noticeAcks.has('n-dept'),false);
    await shot(page,'notice-with-pdf');
  });

  await t.test('receipt-load error is not mislabeled unread, and status retry recovers',async t=>{
    const page=await pageFor(t,{query:'?notices'});state.noticeStateError=true;
    await page.reload();await openNotice(page).click();const screen=detail(page);
    const retry=screen.getByRole('alert').getByRole('button',{name:'Retry',exact:true});await retry.waitFor();
    assert.equal(await screen.getByLabel('Not yet acknowledged',{exact:true}).count(),0);
    state.noticeStateError=false;await retry.click();
    await screen.getByRole('button',{name:'Acknowledge',exact:true}).waitFor();
  });

  await t.test('author-only pending visibility and own-delete cancellation do not invent acknowledgement controls',async t=>{
    const page=await pageFor(t,{query:'?notices'});
    assert.equal(await openNotice(page,'Another student pending notice').count(),0);
    assert.equal(await page.getByRole('button',{name:'Post notice',exact:true}).count(),0);
    await openNotice(page,'My pending study notice').click();const screen=detail(page);
    assert.equal(await screen.getByRole('button',{name:'Acknowledge',exact:true}).count(),0);
    await screen.getByRole('button',{name:'Delete notice',exact:true}).click();await page.keyboard.press('Escape');
    assert.equal(await screen.count(),1,'first Escape cancels deletion, not the destination');
    assert.equal(await screen.getByRole('button',{name:'Delete notice',exact:true}).count(),1);
    await page.keyboard.press('Escape');await screen.waitFor({state:'detached'});
  });

  await t.test('reviewer receipts remain real and pending moderation is reachable only with scope permission',async t=>{
    const page=await pageFor(t,{query:'?notices&admin'});await openNotice(page).click();const screen=detail(page);
    await screen.getByRole('button',{name:/Show who/}).click();await screen.getByText('Synthetic Reader',{exact:true}).waitFor();
    await page.keyboard.press('Escape');await openNotice(page,'Another student pending notice').click();
    assert.equal(await screen.getByRole('button',{name:'Approve',exact:true}).count(),1);assert.equal(await screen.getByRole('button',{name:'Decline',exact:true}).count(),1);
  });

  await t.test('Campus week strip selects dates and only shows timetable classes for that date',async t=>{
    const page=await pageFor(t);await page.getByRole('region',{name:'This week',exact:true}).waitFor();
    await page.locator('button[aria-label^="Wednesday,"]').click();
    await page.getByRole('heading',{name:'No classes on Wednesday',exact:true}).waitFor();
    await page.locator('button[aria-label^="Thursday,"]').click();
    await page.getByRole('heading',{name:'ENV 203 · Practical',exact:true}).waitFor();
  });

  await t.test('Campus routes toolkit and real class chat, but never substitutes an unrelated room',async t=>{
    const page=await pageFor(t);await page.getByRole('button',{name:'Open class chat',exact:true}).click();
    assert.equal(await page.getByRole('status',{name:'Navigation result',exact:true}).textContent(),'class-chat');
    for(const [name,result] of [['Library','materials'],['GPA calculator','gpa'],['Study partners','partners'],['Calendar','calendar']]){
      await page.getByRole('region',{name:'Do more',exact:true}).getByRole('button',{name:new RegExp(name)}).click();assert.equal(await page.getByRole('status',{name:'Navigation result',exact:true}).textContent(),result);
    }
    await page.goto(base+'/tests/fixtures/campus-notices.html?no-class');await page.getByRole('region',{name:'Up next',exact:true}).waitFor();
    assert.equal(await page.getByRole('button',{name:'Open class chat',exact:true}).count(),0);
  });

  await t.test('class check-in stays explicitly session-local and Back retains the Campus screen',async t=>{
    const page=await pageFor(t);await page.getByRole('button',{name:'Check in to ENV 203',exact:true}).click();
    const sheet=page.getByRole('dialog',{name:'Class check-in',exact:true});await sheet.waitFor();
    await sheet.getByText('Saved on this device for this session. Official attendance is confirmed by your department.',{exact:true}).waitFor();
    await sheet.getByRole('button',{name:'Check in to ENV 203',exact:true}).click();await sheet.getByText("You're checked in",{exact:true}).waitFor();
    assert.match(await page.evaluate(()=>sessionStorage.getItem('gsu_class_checkins_u-me')),/class-1/);
    if(process.env.CAPTURE_REMAINING_DIR){await mkdir(process.env.CAPTURE_REMAINING_DIR,{recursive:true});await page.screenshot({path:`${process.env.CAPTURE_REMAINING_DIR}/class-checkin.png`,animations:'disabled'});}
    await page.keyboard.press('Escape');await sheet.waitFor({state:'detached'});await page.getByRole('region',{name:'Up next',exact:true}).waitFor();
  });

  await t.test('check-in storage failure remains local and explicitly disclaims official attendance',async t=>{
    const page=await pageFor(t);await page.evaluate(()=>{Storage.prototype.setItem=function(){throw Error('Synthetic storage refusal')}});await page.getByRole('button',{name:'Check in to ENV 203',exact:true}).click();
    const sheet=page.getByRole('dialog',{name:'Class check-in',exact:true});await sheet.getByRole('button',{name:'Check in to ENV 203',exact:true}).click();await sheet.getByText(/Kept in memory only because device storage is unavailable.*This is not official attendance/).waitFor();
  });

  await t.test('Today offers Timetable even on a free day; loading or error cannot claim zero classes',async t=>{
    const page=await pageFor(t,{query:'?empty'});const today=page.getByRole('region',{name:'Up next',exact:true});await today.getByText('0 classes today',{exact:true}).waitFor();await today.getByText('NO UPCOMING CLASS',{exact:true}).waitFor();
    await page.getByRole('button',{name:'See timetable',exact:true}).click();assert.equal(await page.getByRole('status',{name:'Navigation result',exact:true}).textContent(),'timetable');
    for(const mode of ['loading','error']){await page.goto(base+'/tests/fixtures/campus-notices.html?'+mode);assert.equal(await page.getByText('0 classes today',{exact:true}).count(),0);assert.equal(await page.getByText('NO UPCOMING CLASS',{exact:true}).count(),0);}
  });

  await t.test('class check-ins are account-local and do not inherit the legacy shared key',async t=>{
    const page=await pageFor(t,{query:'?accounts'});await page.evaluate(()=>sessionStorage.setItem('gsu_class_checkins_v1',JSON.stringify({'class-1:2026-12-10':'9:20 AM'})));await page.reload();
    await page.getByRole('button',{name:'Check in to ENV 203',exact:true}).click();const sheet=page.getByRole('dialog',{name:'Class check-in',exact:true});assert.equal(await sheet.getByText("You're checked in",{exact:true}).count(),0);
    await sheet.getByRole('button',{name:'Check in to ENV 203',exact:true}).click();await sheet.getByText("You're checked in",{exact:true}).waitFor();await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'Switch Campus account',exact:true}).click();await page.getByRole('button',{name:'Check in to ENV 203',exact:true}).click();await sheet.getByRole('button',{name:'Check in to ENV 203',exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('gsu_class_checkins_u-next')),null);assert.match(await page.evaluate(()=>sessionStorage.getItem('gsu_class_checkins_u-me')),/class-1/);
  });

  await t.test('Campus loading, schedule failure/retry and empty notice board remain honest',async t=>{
    const page=await pageFor(t,{query:'?loading'});await page.getByLabel('Loading campus schedule…',{exact:true}).waitFor();
    await page.goto(base+'/tests/fixtures/campus-notices.html?error');await page.getByRole('button',{name:'Try again',exact:true}).click();
    assert.equal(await page.getByRole('status',{name:'Navigation result',exact:true}).textContent(),'Retry schedule');
    await page.goto(base+'/tests/fixtures/campus-notices.html?notices&empty');await page.getByRole('heading',{name:'No notices yet',exact:true}).waitFor();assert.equal(await page.locator('[data-notice-summary]').count(),0);
  });
});
