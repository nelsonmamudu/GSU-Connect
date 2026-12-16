import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer as httpServer} from 'node:http';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {chatsDouble} from './chats-list-fixture.mjs';
import {seedNotifications,notificationEpoch} from './notifications-fixture.mjs';

test('Notification inbox parity and real read/navigation boundaries',async t=>{
  const {state,handler}=chatsDouble();const api=httpServer(handler);api.listen(0,'127.0.0.1');await once(api,'listening');t.after(()=>api.close());
  const vite=await createServer({cacheDir:'node_modules/.vite-notifications',define:{'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(`http://127.0.0.1:${api.address().port}`),'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('fixture-only')},server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
  await vite.listen();t.after(()=>vite.close());const base=`http://127.0.0.1:${vite.httpServer.address().port}`;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});t.after(()=>browser.close());
  async function pageFor(t,{width=393,height=852,dark=false,xl=false,setup=()=>{},shell=false}={}){
    seedNotifications(state);setup(state);
    const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'});p.setDefaultTimeout(12000);t.after(()=>p.close());
    const errors=[];p.on('pageerror',e=>errors.push(e.message));t.after(()=>assert.deepEqual(errors,[]));
    await p.clock.setFixedTime(new Date(notificationEpoch));
    await p.addInitScript(({dark,xl})=>{localStorage.setItem('gsu_theme',dark?'dark':'light');if(xl)localStorage.setItem('gsu_text_scale_v1','1.25');},{dark,xl});
    await p.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
    if(shell){await p.goto(base);await p.getByRole('button',{name:'Continue with matric number',exact:true}).click();await p.locator('#idNumber').fill('UG25/QAT/9101');await p.locator('#password').fill('Campus123');await p.locator('form button[type=submit]').click();await p.getByRole('button',{name:/^Notifications/}).first().click();}
    else await p.goto(base+'/tests/fixtures/remaining-interactions.html?screen=notifications');
    return p;
  }
  const tab=(p,name)=>p.getByRole('tab',{name,exact:true});
  const mark=p=>p.getByRole('button',{name:'Mark all read',exact:true});
  const loaded=p=>tab(p,'All').waitFor();
  const clickItem=(p,text)=>p.getByRole('button').filter({has:p.getByText(text,{exact:true})}).click();
  for(const settings of [{},{width:320,dark:true,xl:true},{width:1280}]) await t.test('three source segments, date groups and readable rows '+JSON.stringify(settings),async t=>{
    const p=await pageFor(t,settings);await loaded(p);
    assert.deepEqual(await p.getByRole('tab').allTextContents(),['All','Mentions','Notices']);
    assert.equal(await p.getByRole('region',{name:'Today notifications'}).getByLabel('Unread',{exact:true}).count(),3);
    assert.equal(await p.getByRole('region',{name:'Earlier notifications'}).getByText('Your account is approved',{exact:true}).count(),1);
    assert.equal(await p.getByText('Turn on push',{exact:true}).count(),0);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  });
  await t.test('source categories, keyboard selection and account-scoped return filter',async t=>{
    const p=await pageFor(t);await loaded(p);await tab(p,'All').focus();await p.keyboard.press('ArrowRight');
    assert.equal(await tab(p,'Mentions').getAttribute('aria-selected'),'true');assert.equal(await p.getByText('Ibrahim Sani sent a message',{exact:true}).count(),1);
    assert.equal(await p.getByText('Your account is approved',{exact:true}).count(),0);
    await p.keyboard.press('End');assert.equal(await tab(p,'Notices').getAttribute('aria-selected'),'true');
    await p.reload();await loaded(p);assert.equal(await tab(p,'Notices').getAttribute('aria-selected'),'true');
    await p.getByRole('button',{name:'Switch fixture account',exact:true}).click();await loaded(p);assert.equal(await tab(p,'All').getAttribute('aria-selected'),'true');
  });
  await t.test('read-all failure is retryable and successful refresh is authoritative',async t=>{
    const p=await pageFor(t);await loaded(p);state.notificationReadError=true;await mark(p).click();await p.getByRole('alert').filter({hasText:'Could not mark all read'}).waitFor();
    assert.equal(await p.getByLabel('Unread',{exact:true}).count(),3);state.notificationReadError=false;state.notificationReadDelayMs=200;
    await mark(p).evaluate(el=>{el.click();el.click();});await p.getByText('You’re all caught up',{exact:true}).waitFor();
    assert.equal(state.notificationWrites.length,2);assert.equal(await p.getByLabel('Unread',{exact:true}).count(),0);assert.equal(await mark(p).isDisabled(),true);
  });
  await t.test('a new notification during mark-all stays unread after reconciliation',async t=>{
    const p=await pageFor(t);await loaded(p);state.notificationReadDelayMs=600;await mark(p).click();
    for(let i=0;i<100 && state.notificationWrites.length===0;i++) await new Promise(r=>setTimeout(r,5));
    assert.equal(state.notificationWrites.length,1);
    state.notificationRows.unshift({...state.notificationRows[0],id:'new-row',title:'New arrival',read_at:null});
    await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    await p.getByText('New arrival',{exact:true}).waitFor();assert.equal(await p.getByLabel('Unread',{exact:true}).count(),1);await p.getByText('1 unread',{exact:true}).waitFor();
  });
  await t.test('older in-flight refresh cannot undo a successful read-all',async t=>{
    const p=await pageFor(t);await loaded(p);state.notificationDelayMs=600;
    await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await mark(p).click();
    await p.getByText('You’re all caught up',{exact:true}).waitFor();await p.waitForTimeout(900);
    assert.equal(await p.getByLabel('Unread',{exact:true}).count(),0);
  });
  await t.test('opening survives read rejection, preserves unread, and blocks duplicate navigation writes',async t=>{
    const p=await pageFor(t);await loaded(p);state.notificationReadError=true;state.notificationReadDelayMs=200;
    await p.getByRole('button').filter({has:p.getByText('Ibrahim Sani sent a message',{exact:true})}).evaluate(el=>{el.click();el.click();});
    await p.getByRole('alert').filter({hasText:'Could not mark this notification read'}).waitFor();
    assert.match(await p.getByLabel('Fixture result').innerText(),/\?chat=/);assert.equal(state.notificationWrites.length,1);assert.equal(await p.getByLabel('Unread',{exact:true}).count(),3);
  });
  await t.test('unsupported or missing destination is explicit, not a dead silent navigation',async t=>{
    const p=await pageFor(t);await loaded(p);await clickItem(p,'Your account is approved');
    await p.getByRole('alert').filter({hasText:'no supported destination'}).waitFor();assert.equal(await p.getByLabel('Fixture result').innerText(),'');
  });
  await t.test('late read completion cannot navigate the next account',async t=>{
    const p=await pageFor(t);await loaded(p);state.notificationReadDelayMs=600;await clickItem(p,'Ibrahim Sani sent a message');
    await p.getByRole('button',{name:'Switch fixture account',exact:true}).click();await loaded(p);await p.waitForTimeout(900);assert.equal(await p.getByLabel('Fixture result').innerText(),'');
  });
  await t.test('initial load, retry and genuine empty state',async t=>{
    const p=await pageFor(t,{setup:s=>{s.notificationError=true;s.notificationDelayMs=300;}});
    await p.getByLabel('Loading notifications…').waitFor();await p.getByText("Couldn't load notifications",{exact:true}).waitFor();state.notificationError=false;state.notificationRows=[];
    await p.getByRole('button',{name:'Try again',exact:true}).click();await p.getByText('No notifications yet',{exact:true}).waitFor();assert.equal(await mark(p).isDisabled(),true);
  });
  await t.test('empty category is distinct from empty inbox and invalid date stays visible',async t=>{
    const p=await pageFor(t,{setup:s=>{s.notificationRows=s.notificationRows.filter(n=>n.kind==='notice');s.notificationRows[0].created_at='bad';}});await loaded(p);
    await p.getByText('Date unavailable',{exact:true}).waitFor();await tab(p,'Mentions').click();await p.getByText('Nothing here',{exact:true}).waitFor();
    assert.equal(await p.getByText('No notifications yet',{exact:true}).count(),0);
  });
  await t.test('zero affected rows never fabricates a successful local read-all',async t=>{
    const p=await pageFor(t);await loaded(p);
    await p.route('**/rest/v1/rpc/mark_notifications_read',route=>route.fulfill({status:200,json:0,headers:{'access-control-allow-origin':'*'}}));
    await mark(p).click();await p.waitForTimeout(250);
    assert.equal(await p.getByLabel('Unread',{exact:true}).count(),3);assert.equal(await mark(p).isEnabled(),true);
  });
  await t.test('late initial load cannot replace the next account inbox',async t=>{
    const p=await pageFor(t,{setup:s=>{s.notificationDelayMs=600;}});
    await p.getByLabel('Loading notifications…').waitFor();
    state.notificationRows=[{...state.notificationRows[0],title:'Next account only'}];
    await p.getByRole('button',{name:'Switch fixture account',exact:true}).click();
    await p.getByText('Next account only',{exact:true}).waitFor();await p.waitForTimeout(800);
    assert.equal(await p.getByText('Ibrahim Sani sent a message',{exact:true}).count(),0);
  });
  await t.test('offline read failure stays unread and online retry works',async t=>{
    const p=await pageFor(t);await loaded(p);await p.context().setOffline(true);await mark(p).click();
    await p.getByRole('alert').filter({hasText:'Could not mark all read'}).waitFor();await p.getByText("Couldn't load notifications",{exact:true}).waitFor();assert.equal(state.notificationRows.filter(n=>!n.read_at).length,3);
    await p.context().setOffline(false);await p.getByText('Ibrahim Sani sent a message',{exact:true}).waitFor();assert.equal(await p.getByLabel('Unread',{exact:true}).count(),3);
    await mark(p).click();await p.getByText('You’re all caught up',{exact:true}).waitFor();
  });
  for(const method of ['button','hardware']) await t.test('real shell chat destination Back returns to inbox '+method,async t=>{
    const p=await pageFor(t,{shell:true});await loaded(p);await tab(p,'Mentions').click();await clickItem(p,'Ibrahim Sani sent a message');await p.getByRole('textbox',{name:'Message',exact:true}).waitFor();
    if(method==='button')await p.getByRole('button',{name:'Back to notifications',exact:true}).click();else assert.equal(await p.evaluate(async()=>(await import('/src/lib/backButton.ts')).runBackHandlers()),true);
    await loaded(p);assert.equal(await tab(p,'Mentions').getAttribute('aria-selected'),'true');assert.equal(await p.getByRole('textbox',{name:'Message',exact:true}).count(),0);
  });
});
