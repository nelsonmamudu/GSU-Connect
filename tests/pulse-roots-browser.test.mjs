// Real components/shell with isolated HTTP; never production writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer as httpServer} from 'node:http';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {chatsDouble} from './chats-list-fixture.mjs';
import { openNewPost } from './new-post-helper.mjs';

test('Pulse root composition, privacy, actions and states',async t=>{
 const {handler}=chatsDouble(),api=httpServer(handler);api.listen(0,'127.0.0.1');await once(api,'listening');t.after(()=>api.close());
 const vite=await createServer({define:{'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(`http://127.0.0.1:${api.address().port}`),'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('fixture-only')},server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});await vite.listen();t.after(()=>vite.close());
 const base=`http://127.0.0.1:${vite.httpServer.address().port}`,browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});t.after(()=>browser.close());
 async function pageFor(t,{width=393,dark=false,xl=false,query='',shell=false,momentData=false}={}){
  const p=await browser.newPage({viewport:{width,height:852},colorScheme:dark?'dark':'light',reducedMotion:'reduce',serviceWorkers:'block'});p.setDefaultTimeout(10000);t.after(()=>p.close());
  const errors=[],requests=[];p.on('pageerror',e=>errors.push(e.message));t.after(()=>assert.deepEqual(errors,[]));
  await p.route('**/*',r=>{requests.push(r.request().url());return new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort()});
  // The FillMyFeed setup is done for a returning account, so the feed is what renders.
  await p.addInitScript(({dark,xl})=>{localStorage.setItem('gsu_theme',dark?'dark':'light');if(xl)localStorage.setItem('gsu_text_scale_v1','1.25');localStorage.setItem('gsu:feed-setup',JSON.stringify({done:true,at:'2026-01-01T00:00:00.000Z',courses:[],interests:[],hostel:'',connections:[]}))},{dark,xl});
  if(momentData)await p.route('**/rest/v1/moments?*',r=>r.fulfill({status:200,json:[{id:'moment-1',author_id:'u-ibrahim',media_url:'/fixture-clip.webm',duration_seconds:8,created_at:'2026-12-10T09:00:00Z',expires_at:'2026-12-11T09:00:00Z'}]}));
  if(momentData)await p.route('**/fixture-clip.webm',r=>r.fulfill({status:503,body:'Synthetic missing video'}));
  await p.clock.setFixedTime(new Date('2026-12-10T09:41:00Z'));await p.goto(shell?base:base+'/tests/fixtures/pulse-roots.html'+query);
  return {p,requests};
 }
 const tabs=p=>p.getByRole('tablist',{name:'Pulse sections',exact:true});
 const named=p=>p.locator('[data-pulse-post]');
 const whispers=p=>p.locator('[data-pulse-whisper]');
 const caught=p=>p.getByText("You're all caught up. Go to class.",{exact:false});
 for(const settings of [{width:393},{width:320,dark:true,xl:true},{width:1280}])await t.test('mixed feed, scope and geometry '+JSON.stringify(settings),async t=>{
  const {p,requests}=await pageFor(t,settings);await named(p).first().waitFor();assert.equal(await named(p).count(),2);assert.equal(await whispers(p).count(),1);
  assert.deepEqual(await named(p).evaluateAll(es=>es.map(e=>e.getAttribute('data-pulse-post'))),['p-law','p-env'],'For you keeps server order, not department-first ranking');
  for(const hidden of ['Private Law-only update','Pending whisper must not leak'])assert.equal(await p.getByText(hidden,{exact:true}).count(),0);
  const first=await p.locator('main > div > *').first().textContent();assert.ok(!first.includes('Wetlands seminar'),'no invented calendar summary above moments');
  await tabs(p).getByRole('tab',{name:'My dept',exact:true}).click();assert.equal(await named(p).count(),1);assert.equal(await whispers(p).count(),0);await p.getByRole('button',{name:'Create',exact:true}).waitFor();
  await tabs(p).getByRole('tab',{name:'Whispers',exact:true}).click();assert.equal(await named(p).count(),0);assert.equal(await whispers(p).count(),1);await p.getByText('Anonymous, but never unmoderated',{exact:true}).waitFor();assert.equal(await p.getByRole('tablist',{name:'Whisper categories',exact:true}).count(),0);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  assert.deepEqual(requests.filter(url=>/reveal_confession|unmask|confession_author/.test(url)),[],'mixed feed does not identify anonymous authors');
  assert.equal(await p.getByRole('button',{name:/Say something anonymously/}).count(),0,'Whispers follows the zip frame without an inline composer');
 });
 await t.test('Moment rail shows the real author avatar and still opens the video viewer with honest media errors',async t=>{
  const {p}=await pageFor(t,{momentData:true});const rail=p.locator('.gx-story-rail');const story=rail.getByRole('button').filter({hasText:'Ibrahim'});await story.waitFor();await story.getByText('IS',{exact:true}).waitFor();assert.equal(await rail.locator('video').count(),0);
  await story.click();const viewer=p.getByRole('dialog',{name:'Moment from Ibrahim Sani',exact:true});await viewer.waitFor();await viewer.getByText('This clip could not be played. Try the next moment or reopen it.',{exact:true}).waitFor();
  await p.keyboard.press('Escape');await viewer.waitFor({state:'detached'});assert.equal(await story.evaluate(e=>document.activeElement===e),true);
 });
 await t.test('composer avatar has a separate profile tap; post action still opens the composer',async t=>{
  const {p}=await pageFor(t);await p.getByRole('button',{name:'Open your profile',exact:true}).click();await p.getByRole('status',{name:'Fixture result'}).getByText('Profile',{exact:true}).waitFor();assert.equal(await p.getByRole('dialog').count(),0);
  await openNewPost(p);await p.getByRole('dialog',{name:'New post',exact:true}).waitFor();
 });
 await t.test('all empty segments use the source quiet state and never claim caught-up while more pages exist',async t=>{
  const {p}=await pageFor(t,{query:'?empty'});
  for(const name of ['For you','My dept','Whispers']){await tabs(p).getByRole('tab',{name,exact:true}).click();await p.getByRole('heading',{name:'Campus is quiet',exact:true}).waitFor();await p.getByText('Be the first to share something with campus.',{exact:true}).waitFor();await p.getByRole('button',{name:'Write a post',exact:true}).waitFor();assert.equal(await caught(p).count(),0);}
  await p.goto(base+'/tests/fixtures/pulse-roots.html?more');await named(p).first().waitFor();assert.equal(await caught(p).count(),0);await p.getByRole('button',{name:'Load older posts',exact:true}).click();await p.getByRole('status',{name:'Fixture result'}).getByText('Load older',{exact:true}).waitFor();
 });
 await t.test('My dept cannot fall back to another department notice',async t=>{
  const {p}=await pageFor(t,{query:'?notice-other'});await p.getByRole('article',{name:'Pinned official notice',exact:true}).waitFor();await tabs(p).getByRole('tab',{name:'My dept',exact:true}).click();assert.equal(await p.getByRole('article',{name:'Pinned official notice',exact:true}).count(),0);
 });
 await t.test('missing RSVP callback never invents a Calendar confirmation',async t=>{
  const {p}=await pageFor(t,{query:'?no-rsvp'});await p.getByRole('button',{name:'RSVP',exact:true}).click();await p.getByText('RSVP is unavailable here. Open Calendar to try again.',{exact:true}).waitFor();assert.equal(await p.getByRole('button',{name:'Going',exact:true}).count(),0);
 });
 await t.test('RSVP pending, error rollback and confirmed retry',async t=>{
  const {p}=await pageFor(t);let fail=true,calls=0;await p.route('**/rpc/toggle_event_rsvp',async r=>{calls++;await new Promise(resolve=>setTimeout(resolve,250));return r.fulfill({status:fail?400:200,json:fail?{message:'Synthetic RSVP refusal'}:true})});
  const b=p.getByRole('button',{name:'RSVP',exact:true});await b.click();assert.equal(await p.getByRole('button',{name:'Going',exact:true}).isDisabled(),true);await p.getByText('Could not update RSVP. Try again.',{exact:true}).waitFor();await b.waitFor();assert.equal(calls,1);
  fail=false;await b.click();await p.getByText('RSVP confirmed · added to Calendar',{exact:true}).waitFor();assert.equal(await p.getByRole('button',{name:'Going',exact:true}).getAttribute('aria-pressed'),'true');assert.equal(calls,2);
 });
 await t.test('actual shell profile tap returns to Pulse and keeps its selected segment',async t=>{
  const {p}=await pageFor(t,{shell:true});await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.locator('#idNumber').fill('UG25/QAT/9101');await p.locator('#password').fill('Campus123');await p.locator('form button[type=submit]').click();await tabs(p).waitFor();await tabs(p).getByRole('tab',{name:'Whispers',exact:true}).click();await p.getByRole('button',{name:'Create',exact:true}).click();await p.getByRole('button',{name:'Whisper',exact:true}).click();const whisperSheet=p.getByRole('dialog',{name:'New whisper',exact:true});await whisperSheet.waitFor();assert.equal(await p.getByRole('button',{name:'Switch to named post',exact:true}).count(),0);await whisperSheet.getByRole('button',{name:/^Close/}).click();await whisperSheet.waitFor({state:'detached'});await p.getByRole('button',{name:/^Open your profile/}).click();await p.getByRole('button',{name:'Edit profile',exact:true}).waitFor();await p.evaluate(async()=>(await import('/src/lib/backButton.ts')).runBackHandlers());assert.equal(await tabs(p).getByRole('tab',{name:'Whispers',exact:true}).getAttribute('aria-selected'),'true');
 });
});
