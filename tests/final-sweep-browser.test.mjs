// Production shell/components against isolated HTTP. No live account writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {createServer as httpServer} from 'node:http';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {chatsDouble} from './chats-list-fixture.mjs';
import { openSignInRoom } from './launch-signin-helper.mjs';

const NOTICE = '00000000-0000-4000-8000-0000000000b1';
const noticeTitle = 'Semester registration closes on Friday';
const button = (p, name) => p.getByRole('button', {name, exact:true});
const dialog = (p, name) => p.getByRole('dialog', {name, exact:true});
const back = p => p.evaluate(async () => (await import('/src/lib/backButton.ts')).runBackHandlers());

test('Final sweep: remaining schedule, notice, card and shell routes', async t => {
  const {handler} = chatsDouble();
  const api = httpServer(handler); api.listen(0, '127.0.0.1'); await once(api, 'listening');
  t.after(() => api.close());
  const server = await createServer({define:{
    'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(`http://127.0.0.1:${api.address().port}`),
    'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('fixture-only'),
  }, server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
  await server.listen(); t.after(() => server.close());
  const base = `http://127.0.0.1:${server.httpServer.address().port}`;
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(() => browser.close());
  async function pageFor(t, {fixture='campus-notices', query='?notices', width=393, height=852, dark=false, xl=false, shell=false, path='', motion=false}={}) {
    const p = await browser.newPage({viewport:{width,height},colorScheme:dark?'dark':'light',reducedMotion:motion?'no-preference':'reduce',serviceWorkers:'block'});
    p.setDefaultTimeout(14000); t.after(() => p.close());
    const errors=[]; p.on('pageerror', e => errors.push(e.message)); t.after(() => assert.deepEqual(errors, []));
    const state={writes:[],fail:false,zero:false,delay:0};
    await p.addInitScript(({dark,xl}) => {
      localStorage.setItem('gsu_theme', dark?'dark':'light');
      if(xl) localStorage.setItem('gsu_text_scale_v1','1.25');
      const apply=()=>{document.documentElement.classList.toggle('dark',dark);if(xl)document.documentElement.style.setProperty('--ts','1.25');};
      if(document.documentElement)apply();else document.addEventListener('DOMContentLoaded',apply,{once:true});
    }, {dark,xl});
    await p.route('**/*', async route => {
      const r=route.request(), u=new URL(r.url()), name=u.pathname;
      const send=(status,json)=>route.fulfill({status,json,headers:{'access-control-allow-origin':'*'}});
      if(u.hostname!=='127.0.0.1')return route.abort();
      if(name.endsWith('/announcements') && r.method()==='GET')return send(200,[{id:NOTICE,title:noticeTitle,body:'Bring your signed course form.',author_id:'u-admin',status:'approved',scope:'All GSU',scope_tier:'global',created_at:new Date().toISOString()}]);
      if(name.endsWith('/notifications_page'))return send(200,[{id:'n1',title:'Registration notice',body:'Read the registration update',kind:'system',link:'/?notice='+NOTICE,read_at:null,created_at:new Date().toISOString()}]);
      if(name.endsWith('/list_personal_schedule'))return send(200,[]);
      if((name.endsWith('/announcements')&&r.method()==='DELETE') || (name.endsWith('/events')&&r.method()==='DELETE') || name.endsWith('/add_personal_schedule_entry')) {
        state.writes.push({method:r.method(),path:name,body:r.postData()?r.postDataJSON():null});
        if(state.delay)await new Promise(resolve=>setTimeout(resolve,state.delay));
        if(state.fail)return send(403,{message:'Synthetic permission refusal'});
        return send(200,r.method()==='DELETE'?(state.zero?[]:[{id:u.searchParams.get('id')?.replace('eq.','')}]):null);
      }
      return route.continue();
    });
    await p.clock.setFixedTime(new Date('2026-12-10T09:40:00Z'));
    await p.goto(shell?base+path:`${base}/tests/fixtures/${fixture}.html${query}`);
    if(shell) {
      await openSignInRoom(p,base,{navigate:false});await p.getByLabel('Matric / Staff ID').fill('UG25/QAT/9101');
      await p.locator('#password').fill('Campus123');await p.locator('form button[type=submit]').click();
      await p.getByRole('navigation',{name:'Primary navigation'}).or(dialog(p,'Notice detail')).first().waitFor();
    } else await p.getByRole('heading').first().waitFor();
    return {p,state};
  }
  async function capture(p,name) {
    if(!process.env.CAPTURE_SWEEP_DIR)return;
    await mkdir(process.env.CAPTURE_SWEEP_DIR,{recursive:true});
    await p.screenshot({path:`${process.env.CAPTURE_SWEEP_DIR}/${name}.png`,animations:'disabled'});
  }
  const openNotice=async p=>{await button(p,`Open notice: ${noticeTitle}`).click();const d=dialog(p,'Notice detail');await d.waitFor();return d;};
  const openSchedule=async p=>{await button(p,'Add schedule entry').click();const d=dialog(p,'Add to schedule');await d.waitFor();return d;};

  for(const viewport of [{width:320,height:480,dark:true,xl:true},{width:852,height:393},{width:1280,height:852}]) {
    for(const fixture of ['campus-notices','timetable'])await t.test(`${fixture} short/landscape/desktop ${JSON.stringify(viewport)}`,async t=>{
      const {p}=await pageFor(t,{...viewport,fixture,query:fixture==='campus-notices'?'?notices':'?admin'});
      const d=fixture==='campus-notices'?await openNotice(p):await openSchedule(p);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      await p.keyboard.press('Tab');assert.equal(await d.evaluate(e=>e.contains(document.activeElement)),true);
      if(fixture==='timetable'){await button(d,'Save').scrollIntoViewIfNeeded();const box=await button(d,'Save').boundingBox();assert.ok(box.y>=0 && box.y+box.height<=viewport.height+1);}
      await capture(p,`${fixture}-${viewport.width}`);await back(p);await d.waitFor({state:'detached'});
    });
  }
  await t.test('notice deletion refuses a zero-row response, retries once and cannot be dismissed while pending',async t=>{
    const {p,state}=await pageFor(t,{query:'?notices&admin'});const d=await openNotice(p);
    await button(d,'Delete notice').click();state.zero=true;await button(d,'Delete').click();
    await d.getByRole('alert').filter({hasText:'Nothing was deleted'}).waitFor();assert.equal(await d.count(),1);
    await capture(p,'notice-delete-refusal');state.zero=false;state.delay=600;
    await button(d,'Delete').dblclick({delay:10});await back(p);await p.keyboard.press('Escape');
    assert.equal(await d.count(),1);assert.equal(await button(d,'Cancel').isDisabled(),true);
    await d.waitFor({state:'detached'});assert.equal(await button(p,`Open notice: ${noticeTitle}`).count(),0);assert.equal(state.writes.length,2);
  });
  await t.test('notice account/role changes cannot keep a stale privileged delete action',async t=>{
    const {p,state}=await pageFor(t,{query:'?notices&admin'});let d=await openNotice(p);
    await button(p,'Remove fixture role').evaluate(e=>e.click());await button(d,'Delete notice').waitFor({state:'detached'});
    assert.equal(state.writes.length,0);await back(p);d=await openNotice(p);
    await button(p,'Switch fixture account').evaluate(e=>e.click());await d.waitFor({state:'detached'});assert.equal(state.writes.length,0);
  });
  await t.test('notice link consumes focus once: opens full detail, then stays closed on board search',async t=>{
    const {p}=await pageFor(t,{query:'?notices&focus=n-school'});const d=dialog(p,'Notice detail');await d.waitFor();
    await back(p);await d.waitFor({state:'detached'});await p.getByRole('searchbox').fill('ENV');await p.getByRole('searchbox').fill('');assert.equal(await d.count(),0);
  });
  await t.test('calendar storage refusal does not claim a class mark was saved',async t=>{
    const {p}=await pageFor(t,{fixture:'timetable',query:''});const row=p.locator('[data-schedule-entry="class-1"]');
    await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('quota','QuotaExceededError');};});
    await button(row,'Remind me').click();await p.getByRole('alert').filter({hasText:'Could not save this class mark'}).waitFor();
    assert.equal(await button(row,'Remind me').getAttribute('aria-pressed'),'false');await capture(p,'class-mark-refusal');
  });
  await t.test('schedule save serializes immediate submits and holds the sheet until confirmation',async t=>{
    const {p,state}=await pageFor(t,{fixture:'timetable',query:''});const d=await openSchedule(p);
    await d.getByLabel('Title',{exact:true}).fill('Evening revision');await d.getByLabel('Venue',{exact:true}).fill('Library');state.delay=600;
    await button(d,'Save').evaluate(e=>{e.click();e.click();});await back(p);await p.keyboard.press('Escape');
    assert.equal(await d.count(),1);assert.equal(await button(d,'Cancel').isDisabled(),true);
    await d.waitFor({state:'detached'});assert.equal(state.writes.length,1);
  });
  await t.test('changing account during a schedule save drops the old draft and late confirmation',async t=>{
    const {p,state}=await pageFor(t,{fixture:'timetable',query:''});let d=await openSchedule(p);
    await d.getByLabel('Title',{exact:true}).fill('Private old draft');state.delay=600;await button(d,'Save').click();
    await button(p,'Switch fixture account').evaluate(e=>e.click());await d.waitFor({state:'detached'});await p.waitForTimeout(750);
    assert.equal(await p.getByText('Added to your personal schedule',{exact:true}).count(),0);
    d=await openSchedule(p);assert.equal(await d.getByLabel('Title',{exact:true}).inputValue(),'');
  });
  await t.test('department schedule delete refuses zero rows and tombstones a confirmed stale parent row',async t=>{
    const {p,state}=await pageFor(t,{fixture:'timetable',query:'?admin'});const row=p.locator('[data-schedule-entry="class-1"]');
    await button(row,'Delete Practical fieldwork and laboratory preparation').click();state.zero=true;await button(row,'Confirm').click();
    await p.getByRole('alert').filter({hasText:'Nothing was deleted'}).waitFor();state.zero=false;state.delay=500;
    await button(row,'Confirm').evaluate(e=>{e.click();e.click();});assert.equal(await button(row,'Cancel delete').isDisabled(),true);
    await row.waitFor({state:'detached'});assert.equal(state.writes.length,2);
  });
  await t.test('native card share serializes and an account change discards its late error',async t=>{
    const {p}=await pageFor(t,{fixture:'people-accounts',query:''});await button(p,'My card').click();let d=dialog(p,'My card');await d.waitFor();
    await p.evaluate(()=>{window.cardShareCalls=0;Object.defineProperty(navigator,'share',{configurable:true,value:()=>{window.cardShareCalls++;return new Promise((_,reject)=>{window.rejectCardShare=reject;});}});});
    await button(d,'Share card').evaluate(e=>{e.click();e.click();});assert.equal(await p.evaluate(()=>window.cardShareCalls),1);await back(p);assert.equal(await d.count(),1);
    await button(p,'Switch fixture account').evaluate(e=>e.click());await d.waitFor({state:'detached'});
    await p.evaluate(()=>window.rejectCardShare(new Error('old failure')));await p.waitForTimeout(50);
    assert.equal(await p.getByText('Could not share your card. Please try again.',{exact:true}).count(),0);
  });
  await t.test('notification notice returns through board and inbox to its owning tab',async t=>{
    const {p}=await pageFor(t,{shell:true});const nav=p.getByRole('navigation',{name:'Primary navigation'});await button(nav,'Explore').click();
    await p.getByRole('button',{name:/^Notifications/}).first().click();await p.getByText('Registration notice',{exact:true}).click();
    const d=dialog(p,'Notice detail');await d.waitFor();await back(p);await d.waitFor({state:'detached'});
    await button(p,'Back to Notifications').click();await p.getByRole('heading',{name:'Notifications',exact:true}).waitFor();
    await button(p,'Back').click();await p.getByRole('heading',{name:'Explore',exact:true}).waitFor();await capture(p,'notice-return-explore');
  });
  for(const motion of [false,true])await t.test(`Settings destination rows retain their shell stack; motion=${motion}`,async t=>{
    const {p}=await pageFor(t,{shell:true,motion,width:320,dark:true,xl:true});await button(p.getByRole('navigation',{name:'Primary navigation'}),'Campus').click();
    await p.getByRole('button',{name:'Open your profile, Amina Bello Musa',exact:true}).click();await button(p,'Profile settings').click();
    for(const name of [/^Appearance /,/^Notifications /,/^Language /,/^Data & storage/,/^Privacy & access /,/^Account security/,/^Saved messages/,/^Help & FAQ/,/^About GSU Connect/]) {
      await p.getByRole('button',{name}).click();await button(p,'Back to Settings').waitFor();
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      if(String(name).includes('Data & storage'))assert.equal(await p.locator('[data-storage-size]').evaluate(e=>getComputedStyle(e).whiteSpace),'nowrap');
      await capture(p,`settings-${String(name).replace(/[^a-z]+/gi,'-').replace(/^-|-$/g,'').toLowerCase()}-motion-${motion}`);
      await button(p,'Back to Settings').click();await p.getByRole('heading',{name:'Settings',exact:true}).waitFor();
    }
    await capture(p,`settings-stack-motion-${motion}`);await button(p,'Back').click();await button(p,'Edit profile').waitFor();await back(p);await p.getByRole('heading',{name:'Campus',exact:true}).waitFor();
  });
  await t.test('Search → notice → Search preserves the query and its owning-tab return',async t=>{
    const {p}=await pageFor(t,{shell:true});const nav=p.getByRole('navigation',{name:'Primary navigation'});
    await button(nav,'Explore').click();await p.getByRole('button',{name:/Search people, notices, files/}).first().click();
    const search=p.getByRole('searchbox');await search.fill('registration');
    await p.getByRole('region',{name:'Notice results'}).getByRole('button').first().click();
    const d=dialog(p,'Notice detail');await d.waitFor();await back(p);await d.waitFor({state:'detached'});
    await button(p,'Back to Search').click();await search.waitFor();assert.equal(await search.inputValue(),'registration');
    await button(p,'Back').click();await p.getByRole('heading',{name:'Explore',exact:true}).waitFor();await capture(p,'search-notice-return');
  });

  for(const [tile,title] of [['Post','New post'],['Whisper','New whisper'],['Poll','New poll'],['New chat','New chat'],['New group','New group'],['Event','Add to schedule'],['Share a file','Share a file']])await t.test(`real Create → ${tile} opens its production destination and cancels`,async t=>{
    const {p,state}=await pageFor(t,{shell:true});await button(p,'Create').click();const create=dialog(p,'Create');await create.waitFor();
    await button(create,tile).click();await create.waitFor({state:'detached'});const d=tile==='New group'?p.getByRole('region',{name:title,exact:true}):dialog(p,title);await d.waitFor();
    await p.keyboard.press('Tab');assert.equal(await d.evaluate(e=>e.contains(document.activeElement)),true);
    await capture(p,'create-'+tile.toLowerCase().replaceAll(' ','-'));await back(p);await d.waitFor({state:'detached'});assert.equal(state.writes.length,0);
  });

});
