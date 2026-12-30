// Real shell push + production form + local HTTP double. Never production writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer as httpServer} from 'node:http';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {chatsDouble,seedChats,seedMembers,seedMessages} from './chats-list-fixture.mjs';
import { openSignInRoom } from './launch-signin-helper.mjs';

test('New group is a Chats push with real invitation and failure semantics',async t=>{
  const {state,handler}=chatsDouble();
  const api=httpServer(handler);api.listen(0,'127.0.0.1');await once(api,'listening');t.after(()=>api.close());
  const vite=await createServer({cacheDir:'node_modules/.vite-new-group',define:{
    'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(`http://127.0.0.1:${api.address().port}`),
    'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('fixture-only'),
  },server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
  await vite.listen();t.after(()=>vite.close());const base=`http://127.0.0.1:${vite.httpServer.address().port}`;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});t.after(()=>browser.close());
  async function pageFor(t,{width=393,dark=false,xl=false,motion='reduce'}={}){
    state.chats=seedChats();state.chatMembers=seedMembers();state.messages=seedMessages();state.chatInvites=[];state.groupCreateDelayMs=0;
    const p=await browser.newPage({viewport:{width,height:852},colorScheme:dark?'dark':'light',reducedMotion:motion,serviceWorkers:'block'});p.setDefaultTimeout(12000);t.after(()=>p.close());
    const errors=[];p.on('pageerror',e=>errors.push(e.message));t.after(()=>assert.deepEqual(errors,[]));
    await p.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
    await p.addInitScript(({dark,xl})=>{localStorage.setItem('gsu_theme',dark?'dark':'light');if(xl)localStorage.setItem('gsu_text_scale_v1','1.25');},{dark,xl});
    await openSignInRoom(p, base);await p.locator('#idNumber').fill('UG25/QAT/9101');await p.locator('#password').fill('Campus123');await p.locator('form button[type=submit]').click();
    await p.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'Chats',exact:true}).click();await p.getByRole('button',{name:'New group',exact:true}).waitFor();return p;
  }
  const region=p=>p.getByRole('region',{name:'New group',exact:true});
  const available=p=>region(p).getByRole('group',{name:'Available members',exact:true});
  async function open(p){await p.getByRole('button',{name:'New group',exact:true}).click();await region(p).waitFor();}
  async function fill(p,name){await region(p).getByLabel('Group Name').fill(name);await available(p).getByRole('button',{name:/Ibrahim Sani/}).click();}
  async function close(p,method='button'){
    if(method==='escape')await p.keyboard.press('Escape');
    else if(method==='hardware')assert.equal(await p.evaluate(async()=>(await import('/src/lib/backButton.ts')).runBackHandlers()),true);
    else await region(p).getByRole('button',{name:'Back to Chats',exact:true}).click();
    await region(p).waitFor({state:'hidden'});
  }
  await t.test('list entry pushes, disables incomplete Create, hides tabs and retains filter/draft through Back',async t=>{
    const p=await pageFor(t);const tabs=p.getByRole('tablist',{name:'Filter conversations'});await tabs.getByRole('tab',{name:/Unread/}).click();await open(p);
    assert.equal(await p.getByRole('dialog').count(),0);assert.equal(await p.getByRole('navigation',{name:'Primary navigation'}).isVisible(),false);
    assert.equal(await region(p).getByRole('heading',{name:'New group',exact:true}).count(),1);
    const create=region(p).getByRole('button',{name:'Create',exact:true});assert.equal(await create.isDisabled(),true);
    await region(p).getByLabel('Group Name').fill('Draft study circle');assert.equal(await create.isDisabled(),true);
    await available(p).getByRole('button',{name:/Ibrahim Sani/}).click();assert.equal(await create.isEnabled(),true);
    await region(p).getByText('1 selected',{exact:true}).waitFor();
    await close(p);assert.equal(await tabs.getByRole('tab',{name:/Unread/}).getAttribute('aria-selected'),'true');
    await p.waitForFunction(()=>document.activeElement?.matches('[data-new-group-entry]'));
    await open(p);assert.equal(await region(p).getByLabel('Group Name').inputValue(),'Draft study circle');
    await region(p).getByRole('button',{name:'Remove Ibrahim Sani',exact:true}).waitFor();await close(p,'escape');
    await open(p);await close(p,'hardware');
  });
  await t.test('New chat handoff is a push, not a second dialog',async t=>{
    const p=await pageFor(t);await p.getByRole('button',{name:'New chat',exact:true}).click();
    await p.getByRole('dialog',{name:'New chat',exact:true}).getByRole('button',{name:/^New group/}).click();await region(p).waitFor();
    // The sheet may still be running its close transition when the push appears.
    await p.getByRole('dialog',{name:'New chat',exact:true}).waitFor({state:'hidden'});
    assert.equal(await p.getByRole('dialog').count(),0);await p.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='New group');
    await close(p,'hardware');await p.getByRole('tablist',{name:'Filter conversations'}).waitFor();
  });
  await t.test('Create menu enters the same private push and returns to Chats',async t=>{
    const p=await pageFor(t);await p.getByRole('button',{name:'Create',exact:true}).click();
    await p.getByRole('dialog',{name:'Create',exact:true}).getByRole('button',{name:/New group/}).click();await region(p).waitFor();
    await p.getByRole('dialog',{name:'Create',exact:true}).waitFor({state:'hidden'});
    assert.equal(await p.getByRole('dialog').count(),0);await close(p);await p.getByRole('tablist',{name:'Filter conversations'}).waitFor();
  });
  await t.test('unavailable saved members cannot be silently omitted or create an empty private group',async t=>{
    const p=await pageFor(t);await p.evaluate(()=>sessionStorage.setItem('gsu_group_draft:u-me',JSON.stringify({name:'Unavailable draft',scopeType:'invited',department:'Environmental Management',level:'200',selectedUids:['missing-person']})));
    await open(p);await region(p).getByRole('button',{name:'Create',exact:true}).click();await region(p).getByRole('alert').filter({hasText:'Some selected members are unavailable'}).waitFor();
    assert.equal(state.chats.some(c=>c.name==='Unavailable draft'),false);await region(p).getByRole('button',{name:'Remove Unavailable member',exact:true}).click();
    assert.equal(await region(p).getByRole('button',{name:'Create',exact:true}).isDisabled(),true);
  });
  await t.test('changing account while the production page is mounted isolates drafts',async t=>{
    const p=await pageFor(t);await p.goto(base+'/tests/fixtures/chat-composition.html?page&account-swap');
    await p.getByRole('button',{name:'New group',exact:true}).click();await region(p).getByLabel('Group Name').fill('First account draft');
    await p.getByRole('button',{name:'Switch test account',exact:true}).click();assert.equal(await region(p).getByLabel('Group Name').inputValue(),'');
    await region(p).getByLabel('Group Name').fill('Second account draft');
    assert.deepEqual(await p.evaluate(()=>['u-me','u-other'].map(uid=>JSON.parse(sessionStorage.getItem('gsu_group_draft:'+uid)).name)),['First account draft','Second account draft']);
  });
  await t.test('creates actual pending invitations, opens an empty real thread and clears only the submitted draft',async t=>{
    const p=await pageFor(t,{motion:'no-preference'});await open(p);await fill(p,'New invitation circle');
    await region(p).locator('form').evaluate(form=>{form.requestSubmit();form.requestSubmit();});await p.getByRole('textbox',{name:'Message',exact:true}).waitFor();
    const created=state.chats.filter(c=>c.name==='New invitation circle');assert.equal(created.length,1);
    assert.deepEqual(state.chatInvites.filter(i=>i.chat_id===created[0].id).map(i=>[i.user_id,i.status]),[['u-ibrahim','pending']]);
    assert.deepEqual(state.chatMembers.filter(m=>m.chat_id===created[0].id).map(m=>m.user_id),['u-me']);
    assert.equal(state.messages.some(m=>m.chat_id===created[0].id),false,'no fabricated welcome message');
    await p.locator('[data-push-layer="outgoing"]').waitFor({state:'detached'});
    assert.equal(await p.evaluate(()=>sessionStorage.getItem('gsu_group_draft:u-me')),null,'frozen pop snapshot never rewrites a cleared draft');
  });
  await t.test('offline and rejected writes keep the same name and selected people for retry',async t=>{
    const p=await pageFor(t);await open(p);await fill(p,'Retry group');await p.context().setOffline(true);
    await region(p).getByRole('button',{name:'Create',exact:true}).click();await region(p).getByRole('alert').filter({hasText:'offline'}).waitFor();
    assert.equal(state.chats.some(c=>c.name==='Retry group'),false);await p.context().setOffline(false);
    let fail=true;await p.route('**/rest/v1/chats',r=>r.request().method()==='POST'&&fail?r.fulfill({status:403,json:{message:'Group creation is unavailable.'}}):r.fallback());
    await region(p).getByRole('button',{name:'Create',exact:true}).click();await region(p).getByRole('alert').filter({hasText:'Group creation is unavailable.'}).waitFor();
    assert.equal(await region(p).getByLabel('Group Name').inputValue(),'Retry group');await region(p).getByRole('button',{name:'Remove Ibrahim Sani',exact:true}).waitFor();
    fail=false;await region(p).getByRole('button',{name:'Create',exact:true}).click();await p.getByRole('textbox',{name:'Message',exact:true}).waitFor();
  });
  await t.test('partial invitation failure is explicit; retry finishes once without duplicate chats or resetting answered invites',async t=>{
    const p=await pageFor(t);await open(p);await fill(p,'Partial setup circle');let fail=true;
    await p.route('**/rest/v1/chat_invites*',r=>r.request().method()==='POST'&&fail?r.fulfill({status:403,json:{message:'Invitation insert failed.'}}):r.fallback());
    await region(p).getByRole('button',{name:'Create',exact:true}).click();await region(p).getByRole('alert').filter({hasText:'setup is incomplete'}).waitFor();
    const created=state.chats.find(c=>c.name==='Partial setup circle');assert.ok(created);assert.equal(state.chatInvites.length,0);
    // Another successful invitation/answer must not be reset by a retry.
    state.chatInvites.push({chat_id:created.id,user_id:'u-okafor',status:'declined'});
    await available(p).getByRole('button',{name:/Emeka Okafor/}).click();fail=false;
    await region(p).getByRole('button',{name:'Create',exact:true}).click();await p.getByRole('textbox',{name:'Message',exact:true}).waitFor();
    assert.equal(state.chats.filter(c=>c.name==='Partial setup circle').length,1);
    assert.deepEqual(state.chatInvites.filter(i=>i.chat_id===created.id).map(i=>[i.user_id,i.status]).sort(),[['u-ibrahim','pending'],['u-okafor','declined']]);
  });
  await t.test('a failed duplicate-name lookup cannot insert a second group, and managed names cannot become private groups',async t=>{
    const p=await pageFor(t);await open(p);await fill(p,'Lookup failure draft');let fail=true;
    await p.route('**/rest/v1/chats*',r=>r.request().method()==='GET'&&new URL(r.request().url()).searchParams.has('created_by')&&fail?r.fulfill({status:503,json:{message:'Group lookup unavailable.'}}):r.fallback());
    await region(p).getByRole('button',{name:'Create',exact:true}).click();await region(p).getByRole('alert').filter({hasText:'Group lookup unavailable.'}).waitFor();assert.equal(state.chats.some(c=>c.name==='Lookup failure draft'),false);
    fail=false;await region(p).getByLabel('Group Name').fill('CSC 205 Study Group');await region(p).getByRole('button',{name:'Create',exact:true}).click();await region(p).getByRole('alert').filter({hasText:'Choose a different name for this private group.'}).waitFor();assert.equal(state.chatInvites.length,0);
    await region(p).getByLabel('Group Name').fill('Literal %_* name');await region(p).getByRole('button',{name:'Create',exact:true}).click();await p.getByRole('textbox',{name:'Message',exact:true}).waitFor();assert.equal(state.chats.filter(c=>c.name==='Literal %_* name').length,1);
  });
  await t.test('owner membership failure remains incomplete and can be retried without losing selections',async t=>{
    const p=await pageFor(t);await open(p);await fill(p,'Owner membership retry');let fail=true;
    await p.route('**/rest/v1/chat_members*',r=>r.request().method()==='POST'&&fail?r.fulfill({status:403,json:{message:'Owner membership unavailable.'}}):r.fallback());
    await region(p).getByRole('button',{name:'Create',exact:true}).click();await region(p).getByRole('alert').filter({hasText:'setup is incomplete'}).waitFor();assert.equal(state.chatInvites.length,0);
    fail=false;await region(p).getByRole('button',{name:'Create',exact:true}).click();await p.getByRole('textbox',{name:'Message',exact:true}).waitFor();assert.equal(state.chats.filter(c=>c.name==='Owner membership retry').length,1);assert.equal(state.chatInvites.length,1);
  });
  await t.test('directory failure is not a false empty result; retry and changing searches retain selected identities',async t=>{
    const p=await pageFor(t);await open(p);await fill(p,'Directory retry');let fail=true;
    await p.route('**/rpc/search_people',r=>fail?r.fulfill({status:503,json:{message:'Directory unavailable'}}):r.fallback());
    const search=region(p).getByRole('searchbox',{name:'Search group members'});await search.fill('Okafor');
    await region(p).getByRole('alert').filter({hasText:'Campus directory search is unavailable'}).waitFor();
    assert.equal(await region(p).getByText('No other approved members found.',{exact:true}).count(),0);
    fail=false;await region(p).getByRole('button',{name:'Retry search',exact:true}).click();await region(p).getByText('Searching campus directory…',{exact:true}).waitFor({state:'hidden'});
    await available(p).getByRole('button',{name:/Emeka Okafor/}).click();await search.fill('Fatima');
    await region(p).getByRole('button',{name:'Remove Ibrahim Sani',exact:true}).waitFor();await region(p).getByRole('button',{name:/Remove.*Emeka Okafor/}).waitFor();
    await close(p);await p.reload();await p.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'Chats',exact:true}).click();await open(p);
    await region(p).getByRole('button',{name:/Remove.*Emeka Okafor/}).waitFor();assert.equal(await region(p).getByLabel('Group Name').inputValue(),'Directory retry');
  });
  await t.test('Back during an accepted write cannot navigate late or erase a newer draft',async t=>{
    const p=await pageFor(t);await open(p);await fill(p,'Background accepted group');state.groupCreateDelayMs=1500;
    const sent=p.waitForRequest(r=>r.method()==='POST'&&new URL(r.url()).pathname==='/rest/v1/chats');
    const done=p.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname==='/rest/v1/chats');
    await region(p).getByRole('button',{name:'Create',exact:true}).click();await sent;await close(p);await open(p);
    await region(p).getByLabel('Group Name').fill('New unsent draft');await done;
    await p.waitForFunction(()=>document.querySelector('[aria-label="New group"] input[aria-label="Group Name"]')?.value==='New unsent draft');
    await p.waitForTimeout(350);assert.equal(await region(p).getByLabel('Group Name').inputValue(),'New unsent draft');
    assert.equal(await p.evaluate(()=>JSON.parse(sessionStorage.getItem('gsu_group_draft:u-me')).name),'New unsent draft');
    assert.equal(state.chats.some(c=>c.name==='Background accepted group'),true);
  });
  for(const settings of [{width:320,dark:true,xl:true},{width:1280,motion:'no-preference'}])await t.test('pushed geometry and focus '+JSON.stringify(settings),async t=>{
    const p=await pageFor(t,settings);await open(p);await fill(p,'Geometry circle');
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    const bad=await region(p).locator('button,input').evaluateAll(es=>es.filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&(r.width<44||r.height<44||r.x<0||r.right>innerWidth+1)}).map(e=>e.getAttribute('aria-label')||e.textContent));assert.deepEqual(bad,[]);
    await close(p);await p.waitForFunction(()=>document.activeElement?.matches('[data-new-group-entry]'));
    assert.ok(await p.evaluate(()=>!document.activeElement.closest('[inert]')));
  });
});
