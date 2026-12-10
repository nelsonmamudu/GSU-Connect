// Production sheets, isolated HTTP double; no production writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {createServer as httpServer} from 'node:http';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {chatsDouble, C3} from './chats-list-fixture.mjs';

if (!process.env.CHROMIUM_PATH) throw new Error('CHROMIUM_PATH is required.');

test('chat composition fidelity and sheet keyboard lifecycle', async t => {
  const {state,handler}=chatsDouble();
  const api=httpServer(handler); api.listen(0,'127.0.0.1'); await once(api,'listening');
  t.after(()=>api.close());
  const server=await createServer({define:{
    'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(`http://127.0.0.1:${api.address().port}`),
    'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('fixture-only'),
  },server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
  await server.listen(); t.after(()=>server.close());
  const base=`http://127.0.0.1:${server.httpServer.address().port}`;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());

  async function pageFor(t,{width=393,dark=false,xl=false,motion='reduce'}={}) {
    state.dmError=null; state.dmDelayMs=0; state.groupCreateDelayMs=0;
    const page=await browser.newPage({viewport:{width,height:852},serviceWorkers:'block',colorScheme:dark?'dark':'light',reducedMotion:motion});
    page.setDefaultTimeout(8000);
    t.after(()=>page.close());
    const errors=[]; page.on('pageerror',e=>errors.push(e.message));
    t.after(()=>assert.deepEqual(errors,[],'no uncaught UI errors'));
    await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
    await page.addInitScript(({dark,xl})=>{
      localStorage.setItem('gsu_theme',dark?'dark':'light');
      const apply=()=>{
        document.documentElement.classList.toggle('dark',dark);
        if(xl){document.documentElement.style.setProperty('--ts','1.25'); document.documentElement.dataset.textScale='xl';}
      };
      if(document.documentElement)apply();else document.addEventListener('DOMContentLoaded',apply,{once:true});
    },{dark,xl});
    await page.goto(base+'/tests/fixtures/chat-composition.html');
    return page;
  }
  const trigger=(page,name)=>page.locator('main').getByRole('button',{name,exact:true});
  const dialog=(page,name)=>page.getByRole('dialog',{name,exact:true});
  async function focusIs(locator) {
    await locator.page().waitForFunction(el=>document.activeElement===el,await locator.elementHandle());
  }
  async function screenshot(page,name){
    const dir=process.env.CAPTURE_COMPOSITION_DIR;
    if(dir){await mkdir(dir,{recursive:true});await page.screenshot({path:`${dir}/${name}.png`,animations:'disabled'});}
  }

  await t.test('New chat uses a grouped action list, traps Tab, restores focus and keeps the directory reachable from an empty search',async t=>{
    const page=await pageFor(t);
    const opener=trigger(page,'New chat'); await opener.click();
    const sheet=dialog(page,'New chat'); await focusIs(sheet);
    const actions=sheet.getByRole('group',{name:'Start a conversation'});
    assert.equal(await actions.getByRole('button').count(),2);
    const boxes=await actions.getByRole('button').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return{top:r.top,bottom:r.bottom,w:r.width,h:r.height}}));
    assert.ok(Math.abs(boxes[0].bottom-boxes[1].top)<2,'one inset group instead of separate cards');
    assert.ok(boxes.every(r=>r.w>=44&&r.h>=44));
    await screenshot(page,'new-chat');
    await page.keyboard.press('Shift+Tab');
    const last=sheet.getByRole('button',{name:/Ibrahim Sani/}); await focusIs(last);
    await page.keyboard.press('Tab'); await focusIs(sheet.getByRole('button',{name:'Close New chat',exact:true}));
    await page.keyboard.press('Escape'); await sheet.waitFor({state:'detached'}); await focusIs(opener);
    await opener.click();
    await sheet.getByRole('searchbox',{name:'Search people to message'}).fill('nobody matching');
    await sheet.getByRole('status').waitFor();
    await sheet.getByRole('button',{name:'Find people in the directory'}).click();
    await page.getByRole('status',{name:'Navigation result'}).filter({hasText:'People directory'}).waitFor();
    assert.equal(await page.getByRole('dialog').count(),0);
  });

  await t.test('New chat → New group → dismiss restores the original Chats action focus',async t=>{
    const page=await pageFor(t); const opener=trigger(page,'New chat');
    await opener.click(); await focusIs(dialog(page,'New chat'));
    await dialog(page,'New chat').getByRole('button',{name:/New group/}).click();
    await focusIs(dialog(page,'New group'));
    await page.keyboard.press('Escape'); await dialog(page,'New group').waitFor({state:'detached'});
    await focusIs(opener);
  });

  await t.test('New chat shows offline and server errors inside its sheet, then retry opens the real DM',async t=>{
    const page=await pageFor(t); await trigger(page,'New chat').click();
    const sheet=dialog(page,'New chat'), person=sheet.getByRole('button',{name:/Ibrahim Sani/});
    await page.context().setOffline(true); await person.click();
    await sheet.getByRole('alert').filter({hasText:'You appear to be offline'}).waitFor();
    await page.context().setOffline(false); state.dmError='This person cannot receive a message right now.';
    await person.click();
    await sheet.getByRole('alert').filter({hasText:state.dmError}).waitFor();
    await screenshot(page,'new-chat-error');
    state.dmError=null; await person.click();
    await page.getByRole('status',{name:'Navigation result'}).filter({hasText:`Opened ${C3}`}).waitFor();
    assert.equal(await page.getByRole('dialog').count(),0);
  });

  await t.test('an existing cached DM remains reachable from New chat while offline',async t=>{
    const page=await pageFor(t);
    await page.evaluate(async id=>(await import('/src/services/supabaseService.ts')).cacheDmChatPair('u-me','u-ibrahim',id),C3);
    await trigger(page,'New chat').click(); await page.context().setOffline(true);
    await dialog(page,'New chat').getByRole('button',{name:/Ibrahim Sani/}).click();
    await page.getByRole('status',{name:'Navigation result'}).filter({hasText:`Opened ${C3}`}).waitFor();
    assert.equal(await page.getByRole('dialog').count(),0);
  });

  await t.test('dismissing a pending New chat does not unexpectedly navigate when the request finishes',async t=>{
    const page=await pageFor(t); state.dmDelayMs=700;
    await trigger(page,'New chat').click();
    const response=page.waitForResponse(r=>r.url().endsWith('/rpc/start_dm'));
    await dialog(page,'New chat').getByRole('button',{name:/Ibrahim Sani/}).click();
    await dialog(page,'New chat').getByRole('status').filter({hasText:'Opening conversation'}).waitFor();
    await dialog(page,'New chat').getByRole('button',{name:'Close New chat',exact:true}).click();
    await response;
    await page.waitForTimeout(100);
    assert.equal(await page.getByRole('status',{name:'Navigation result'}).textContent(),'');
    await trigger(page,'New chat').click();
    assert.equal(await dialog(page,'New chat').getByRole('button',{name:/Ibrahim Sani/}).isEnabled(),true);
  });

  await t.test('New group preserves remote member selections across searches, dismissal and reload, and submits every invitation',async t=>{
    const page=await pageFor(t); await trigger(page,'New group').click();
    const sheet=dialog(page,'New group');
    assert.equal(await sheet.getByRole('group',{name:'Group audience'}).count(),0,'students do not see a redundant one-option scope selector');
    await sheet.getByLabel('Group Name').fill('Selected members regression');
    const search=sheet.getByRole('searchbox',{name:'Search group members'});
    await search.fill('Emeka');
    await sheet.getByRole('group',{name:'Available members'}).getByRole('button',{name:/Dr. Emeka Okafor/}).click();
    await sheet.getByRole('button',{name:'Remove Dr. Emeka Okafor',exact:true}).waitFor();
    await search.fill('Ibrahim');
    await sheet.getByRole('group',{name:'Available members'}).getByRole('button',{name:/Ibrahim Sani/}).click();
    await search.fill('');
    assert.equal(await sheet.getByRole('group',{name:'Selected members'}).getByRole('button').count(),2);
    await page.keyboard.press('Escape'); await sheet.waitFor({state:'detached'});
    await page.reload(); await trigger(page,'New group').click();
    await sheet.getByRole('button',{name:'Remove Dr. Emeka Okafor',exact:true}).waitFor();
    assert.equal(await sheet.getByLabel('Group Name').inputValue(),'Selected members regression');
    assert.equal(await sheet.getByRole('group',{name:'Available members'}).getByRole('button',{name:/Ibrahim Sani/}).getAttribute('aria-pressed'),'true');
    await screenshot(page,'new-group');
    await sheet.getByRole('button',{name:'Create',exact:true}).click();
    await page.getByRole('status',{name:'Navigation result'}).filter({hasText:'Created '}).waitFor();
    const createdId=state.chats.find(c=>c.name==='Selected members regression').id;
    assert.deepEqual(state.chatInvites.filter(i=>i.chat_id===createdId).map(i=>i.user_id).sort(),['u-ibrahim','u-okafor']);
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('gsu_group_draft:u-me')),null);
  });

  await t.test('an unavailable saved member is explicit and removable, never silently dropped from creation',async t=>{
    const page=await pageFor(t);
    await page.evaluate(()=>sessionStorage.setItem('gsu_group_draft:u-me',JSON.stringify({name:'Unavailable selection',scopeType:'invited',department:'Environmental Management',level:'200',selectedUids:['missing-person']})));
    await trigger(page,'New group').click(); const sheet=dialog(page,'New group');
    await sheet.getByRole('button',{name:'Create',exact:true}).click();
    await sheet.getByRole('alert').filter({hasText:'Some selected members are unavailable'}).waitFor();
    assert.equal(state.chats.some(c=>c.name==='Unavailable selection'),false);
    await sheet.getByRole('button',{name:'Remove Unavailable member',exact:true}).click();
    await sheet.getByRole('button',{name:'Create',exact:true}).click();
    await page.getByRole('status',{name:'Navigation result'}).filter({hasText:'Created '}).waitFor();
  });

  await t.test('admin audience controls retain department/level creation and nested dropdown Back/Escape behavior',async t=>{
    const page=await pageFor(t); await page.goto(base+'/tests/fixtures/chat-composition.html?admin');
    await trigger(page,'New group').click(); const sheet=dialog(page,'New group');
    const audience=sheet.getByRole('group',{name:'Group audience'});
    assert.equal(await audience.getByRole('button').count(),4);
    await audience.getByRole('button',{name:/Dept \+ Level/}).click();
    await sheet.getByLabel('Group Name').fill('Department cohort');
    const department=sheet.getByLabel('Department',{exact:true}); await department.click();
    await sheet.getByRole('combobox',{name:'Search department or faculty'}).waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('dialog').count(),1);
    assert.equal(await sheet.getByRole('listbox').count(),0);
    await focusIs(department);
    await department.click();
    await sheet.getByRole('combobox',{name:'Search department or faculty'}).waitFor();
    assert.equal(await page.evaluate(async()=> (await import('/src/lib/backButton.ts')).runBackHandlers()),true);
    assert.equal(await page.getByRole('dialog').count(),1);
    assert.equal(await sheet.getByRole('listbox').count(),0);
    await department.click();
    await sheet.getByRole('option',{name:/Computer Science/}).click();
    await sheet.getByRole('button',{name:'Level',exact:true}).click();
    await dialog(page,'Level').getByRole('radio',{name:'200 Level',exact:true}).click();
    await dialog(page,'Level').waitFor({state:'detached'});
    await sheet.getByRole('button',{name:'Create',exact:true}).click();
    await page.getByRole('status',{name:'Navigation result'}).filter({hasText:'Created '}).waitFor();
    const created=state.chats.find(c=>c.name==='Department cohort');
    assert.equal(created.department,'Computer Science'); assert.equal(created.level,'200');
    assert.ok(state.chatMembers.some(m=>m.chat_id===created.id&&m.user_id==='u-ibrahim'));
  });

  await t.test('a student reopening a formerly privileged draft stays in private-group scope',async t=>{
    const page=await pageFor(t);
    await page.evaluate(()=>sessionStorage.setItem('gsu_group_draft:u-me',JSON.stringify({name:'Former admin draft',scopeType:'all',department:'Environmental Management',level:'200',selectedUids:[]})));
    await trigger(page,'New group').click(); const sheet=dialog(page,'New group');
    assert.equal(await sheet.getByRole('group',{name:'Group audience'}).count(),0);
    assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('gsu_group_draft:u-me')).scopeType),'invited');
  });

  await t.test('closing an accepted group creation does not redirect later or erase a newer draft',async t=>{
    const page=await pageFor(t); state.groupCreateDelayMs=1200;
    await trigger(page,'New group').click();
    const sheet=dialog(page,'New group');
    await sheet.getByLabel('Group Name').fill('Background creation');
    const request=page.waitForRequest(r=>r.method()==='POST' && new URL(r.url()).pathname==='/rest/v1/chats');
    const response=page.waitForResponse(r=>r.request().method()==='POST' && new URL(r.url()).pathname==='/rest/v1/chats');
    await sheet.getByRole('button',{name:'Create',exact:true}).click();
    await request;
    await sheet.getByRole('button',{name:'Close New group',exact:true}).click();
    await trigger(page,'New group').click();
    await sheet.getByLabel('Group Name').fill('Newer unsent draft');
    await response; await page.waitForTimeout(200);
    assert.equal(await page.getByRole('status',{name:'Navigation result'}).textContent(),'');
    assert.equal(await sheet.getByLabel('Group Name').inputValue(),'Newer unsent draft');
    assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('gsu_group_draft:u-me')).name),'Newer unsent draft');
    assert.equal(state.chats.some(c=>c.name==='Background creation'),true,'dismissal did not pretend to roll back an accepted write');
  });

  for(const settings of [{width:320,dark:true,xl:true},{width:1280}]){
    await t.test(`composer geometry ${JSON.stringify(settings)}`,async t=>{
      const page=await pageFor(t,settings);
      for(const name of ['New chat','New group']){
        await trigger(page,name).click(); const sheet=dialog(page,name); await focusIs(sheet);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
        const geometry=await sheet.evaluate(el=>{
          const bounds=el.getBoundingClientRect();
          const bad=Array.from(el.querySelectorAll('button,input')).filter(e=>{
            const r=e.getBoundingClientRect();
            return r.width>0&&r.height>0&&(r.width<44||r.height<44||r.left<bounds.left-1||r.right>bounds.right+1);
          }).map(e=>e.getAttribute('aria-label')||e.textContent);
          return{bad,left:bounds.left,right:bounds.right,bottom:bounds.bottom};
        });
        assert.deepEqual(geometry.bad,[],'controls remain full size inside the sheet');
        assert.ok(geometry.left>=0&&geometry.right<=settings.width&&geometry.bottom<=852);
        await screenshot(page,`${name.toLowerCase().replace(' ','-')}-${settings.width}${settings.dark?'-dark-xl':''}`);
        await page.keyboard.press('Escape'); await sheet.waitFor({state:'detached'});
      }
    });
  }

  await t.test('a higher-layer policy-style dialog owns Escape even when it precedes portaled sheets in the DOM',async t=>{
    const page=await pageFor(t); await trigger(page,'Nested sheet').click();
    await focusIs(dialog(page,'Composer fixture'));
    await page.evaluate(()=>{
      const scrim=document.createElement('div'); scrim.id='policy-style-scrim';
      scrim.style.cssText='position:fixed;inset:0;z-index:9999';
      scrim.innerHTML='<section id="policy-style-dialog" role="dialog" aria-modal="true" aria-label="Policy fixture"><button>Close policy</button></section>';
      document.body.prepend(scrim); scrim.querySelector('button').focus();
      const close=e=>{if(e.key==='Escape'){e.preventDefault();scrim.remove();document.removeEventListener('keydown',close);}};
      document.addEventListener('keydown',close);
    });
    assert.equal(await page.evaluate(async()=> (await import('/src/lib/dialogFocus.ts')).topModal()?.id),'policy-style-dialog');
    await page.keyboard.press('Escape');
    assert.equal(await dialog(page,'Policy fixture').count(),0);
    assert.equal(await dialog(page,'Composer fixture').count(),1,'Escape did not dismiss the sheet underneath');
  });

  for(const settings of [{width:393,motion:'no-preference'},{width:320,dark:true,xl:true}]){
    await t.test(`nested picker Escape, focus and scroll-lock ownership ${JSON.stringify(settings)}`,async t=>{
      const page=await pageFor(t,settings);
      const opener=trigger(page,'Nested sheet'); await opener.click();
      const parent=dialog(page,'Composer fixture'); await focusIs(parent);
      const picker=parent.getByRole('button',{name:'Choose sort',exact:true}); await picker.click();
      const child=dialog(page,'Choose sort'); await focusIs(child);
      await page.keyboard.press('Escape'); await child.waitFor({state:'detached'});
      assert.equal(await parent.count(),1,'one Escape must not dismiss both layers');
      await focusIs(picker);
      assert.equal(await page.evaluate(()=>document.body.style.overflow),'hidden');
      await picker.click(); await child.getByRole('radio',{name:'Oldest',exact:true}).click();
      await child.waitFor({state:'detached'}); await focusIs(picker);
      assert.match(await picker.textContent(),/Oldest/);
      await page.keyboard.press('Escape'); await parent.waitFor({state:'detached'}); await focusIs(opener);
      assert.equal(await page.evaluate(()=>document.body.style.overflow),'');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    });
  }
});
