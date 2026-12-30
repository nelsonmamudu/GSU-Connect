// Production component fixtures, synthetic HTTP data. No production writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdir,readFile} from 'node:fs/promises';
import {createServer as httpServer} from 'node:http';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {chatsDouble} from './chats-list-fixture.mjs';

if(!process.env.CHROMIUM_PATH) throw new Error('CHROMIUM_PATH is required.');

test('People profiles and account settings batch',async t=>{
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
    state.writes=[];state.writeError=false;state.writeDelay=0;state.notifError=false;state.notifSaveError=false;state.postError=false;state.momentError=false;state.passwordError=false;state.deleteManual=false;state.prefs={push_enabled:false,chats:true,notices:true,moderation:true,quiet_hours_start:null,quiet_hours_end:null};
    const page=await browser.newPage({viewport:{width,height},colorScheme:dark?'dark':'light',reducedMotion:'reduce',serviceWorkers:'block'});
    page.setDefaultTimeout(10000);t.after(()=>page.close());
    const errors=[];page.on('pageerror',e=>errors.push(e.message));t.after(()=>assert.deepEqual(errors,[]));
    await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
    await page.addInitScript(({dark,xl})=>{
      localStorage.setItem('gsu_theme',dark?'dark':'light');if(xl)localStorage.setItem('gsu_text_scale_v1','1.25');
      // The FillMyFeed setup and the launch intros are done for a returning signed-in account.
      localStorage.setItem('gsu:launch-welcome-seen','1');localStorage.setItem('gsu:feed-setup',JSON.stringify({done:true,at:'2026-01-01T00:00:00.000Z',courses:[],interests:[],hostel:'',connections:[]}));
      const apply=()=>{document.documentElement.classList.toggle('dark',dark);if(xl)document.documentElement.style.setProperty('--ts','1.25')};
      if(document.documentElement)apply();else document.addEventListener('DOMContentLoaded',apply,{once:true});
    },{dark,xl});
    await page.route('**/*',async route=>{
      const req=route.request(),path=new URL(req.url()).pathname;
      const send=(status,json)=>route.fulfill({status,json,headers:{'access-control-allow-origin':'*'}});
      if(path==='/api/media/presign') {const body=req.postDataJSON();state.writes.push({path,body});return send(200,{uploadUrl:base+'/fixture-avatar-put',uploadToken:'fixture-token',contentType:body.contentType||'image/jpeg',method:'PUT',expiresIn:300});}
      if(path==='/fixture-avatar-put') {const bytes=req.postDataBuffer();state.writes.push({path,bytes:bytes.length,jpeg:bytes[0]===255&&bytes[1]===216});return route.fulfill({status:200,body:''});}
      if(path==='/api/media/verify') return send(200,{key:'avatars/u-me/fixture-avatar.jpg',publicUrl:base+'/fixture-avatar.jpg',contentType:'image/jpeg',size:1});
      if(path.endsWith('/profiles')&&req.method()==='PATCH'){
        state.writes.push({path,body:req.postDataJSON()});if(state.writeDelay)await new Promise(r=>setTimeout(r,state.writeDelay));if(state.writeError)return send(400,{message:'Synthetic profile write failure'});
        // Supabase update(...).select('id') returns the confirmed rows, not null.
        // Keep ordinary minimal-return profile updates unchanged.
        const url=new URL(req.url()),id=url.searchParams.get('id')?.replace(/^eq\./,'');
        return send(200,url.searchParams.has('select')&&id?[{id}]:null);
      }
      if(path.endsWith('/my_notification_preferences')) return state.notifError?send(400,{message:'Synthetic preference read failure'}):send(200,state.prefs);
      if(path.endsWith('/set_notification_preferences_v2')){
        const body=req.postDataJSON();state.writes.push({path,body});if(state.writeDelay)await new Promise(r=>setTimeout(r,state.writeDelay));if(state.notifSaveError)return send(400,{message:'Synthetic preference save failure'});
        for(const key of ['chats','notices','moderation','push_enabled','quiet_hours_start','quiet_hours_end'])if(body['p_'+key]!==null)state.prefs[key]=body['p_'+key];if(body.p_clear_quiet_hours){state.prefs.quiet_hours_start=null;state.prefs.quiet_hours_end=null;}return send(200,state.prefs);
      }
      if(path.endsWith('/my_confessions')) return state.postError?send(400,{message:'Synthetic posts failure'}):send(200,[]);
      if(path.endsWith('/moments')) return state.momentError?send(400,{message:'Synthetic moments failure'}):send(200,[]);
      if(path==='/auth/v1/user'&&req.method()==='PUT'){state.writes.push({path,body:req.postDataJSON()});if(state.writeDelay)await new Promise(r=>setTimeout(r,state.writeDelay));return state.passwordError?send(400,{message:'Synthetic password change failure'}):send(200,{id:'u-me',email:'amina.musa@gsu.edu.ng'});}
      if(path.endsWith('/delete_own_account')){state.writes.push({path,body:{}});return state.deleteManual?send(404,{code:'PGRST202',message:'Could not find the function'}):send(403,{message:'Synthetic deletion rejected'});}
      if(path.endsWith('/recovery-email')){state.writes.push({path,body:req.postDataJSON()});return send(200,{ok:true});}
      if(path.endsWith('/toggle_message_star')){state.writes.push({path});return state.writeError?send(400,{message:'Synthetic unstar failure'}):send(200,null);}
      return route.fallback();
    });
    await page.clock.setFixedTime(new Date('2026-12-10T09:40:00Z'));
    await page.goto(base+'/tests/fixtures/people-accounts.html'+query);
    return page;
  }
  async function shot(page,name){if(process.env.CAPTURE_ACCOUNTS_DIR){await mkdir(process.env.CAPTURE_ACCOUNTS_DIR,{recursive:true});await page.screenshot({path:`${process.env.CAPTURE_ACCOUNTS_DIR}/${name}.png`,animations:'disabled'});}}
  const dialog=(p,name)=>p.getByRole('dialog',{name,exact:true});
  const button=(p,name)=>p.getByRole('button',{name,exact:true});
  const edit=p=>dialog(p,'Edit profile');
  async function back(p){return p.evaluate(async()=>(await import('/src/lib/backButton.ts')).runBackHandlers());}
  async function fits(p){assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);}
  async function openEdit(p){await button(p,'Edit profile').click();await edit(p).waitFor();}

  for(const settings of [{width:393},{width:320,height:640,dark:true,xl:true},{width:1280}]){
    for(const name of ['profile','root','appearance','notifications','privacy','security','data','language','help','saved','blocked','public']){
      await t.test(`${name} geometry ${JSON.stringify(settings)}`,async t=>{
        const p=await pageFor(t,{...settings,query:'?page='+name});await p.locator('main header').waitFor();
        if(name==='notifications')await p.getByRole('switch',{name:'Messages',exact:true}).waitFor();
        if(name==='profile')await button(p,'Edit profile').waitFor();if(name==='public')await dialog(p,'Ibrahim Sani profile').waitFor();
        await fits(p);await shot(p,`${name}-${settings.width}${settings.dark?'-dark-xl':''}`);
        if(name==='profile'){await openEdit(p);await fits(p);await shot(p,`edit-${settings.width}${settings.dark?'-dark-xl':''}`);assert.equal(await edit(p).getByRole('textbox',{name:'Full name',exact:true}).count(),0);await p.keyboard.press('Escape');await edit(p).waitFor({state:'detached'});}
        if(name==='public'){for(const hidden of ['UG25/SCI/2210','08000000000'])assert.equal(await p.getByText(hidden,{exact:true}).count(),0);await back(p);await dialog(p,'Ibrahim Sani profile').waitFor({state:'detached'});}
      });
    }
  }

  await t.test('Edit retains same-account refresh draft; save failure/retry and pending dismissal protection',async t=>{
    const p=await pageFor(t);await openEdit(p);await edit(p).getByRole('textbox',{name:'Short bio',exact:true}).fill('A new study bio');await edit(p).getByLabel('Favourite study spot',{exact:true}).fill('North library');
    await p.evaluate(()=>document.querySelector('nav button:nth-child(2)').click());assert.equal(await edit(p).getByRole('textbox',{name:'Short bio',exact:true}).inputValue(),'A new study bio');
    state.writeError=true;await button(edit(p),'Save profile').click();await edit(p).getByRole('alert').waitFor();assert.equal(await edit(p).getByRole('textbox',{name:'Short bio',exact:true}).inputValue(),'A new study bio');
    state.writeError=false;state.writeDelay=500;await button(edit(p),'Save profile').click();await p.keyboard.press('Escape');await back(p);assert.equal(await edit(p).count(),1);assert.equal(await edit(p).getByRole('textbox',{name:'Short bio',exact:true}).isDisabled(),true);await edit(p).waitFor({state:'detached'});assert.ok(state.writes.some(w=>w.body.study_bio==='A new study bio'));assert.ok(state.writes.some(w=>w.body.study_courses?.some(c=>c.includes('North library'))));await p.getByRole('status').filter({hasText:'Profile updated.'}).waitFor();
  });

  await t.test('Edit and photo nested focus, invalid image and preset write retry',async t=>{
    const p=await pageFor(t);await openEdit(p);await button(edit(p),'Change photo').click();const photo=dialog(p,'Profile photo & avatar');await photo.waitFor();await p.keyboard.press('Tab');assert.equal(await photo.evaluate(e=>e.contains(document.activeElement)),true);
    await photo.locator('input[type=file]').first().setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('not a valid image')});await photo.getByRole('alert').waitFor();assert.equal(state.writes.length,0);
    state.writeError=true;const preset=photo.locator('button[aria-pressed]').first();await preset.click();await photo.getByRole('alert').filter({hasText:'Failed to update profile picture.'}).waitFor();state.writeError=false;await preset.click();await photo.waitFor({state:'detached'});assert.equal(await edit(p).count(),1);await p.keyboard.press('Escape');await edit(p).waitFor({state:'detached'});assert.equal(typeof state.writes.at(-1).body.avatar_id,'string');
  });

  await t.test('profile activity failure stays isolated; card flips and sharing errors are honest',async t=>{
    const p=await pageFor(t);state.postError=true;state.momentError=true;await p.reload();await button(p,'Edit profile').waitFor();
    await p.getByRole('button',{name:'View 0 posts',exact:true}).click();const posts=dialog(p,'Posts');await posts.waitFor();await posts.getByText('No posts to show',{exact:true}).waitFor();await p.keyboard.press('Escape');await posts.waitFor({state:'detached'});
    await button(p,'My card').click();const card=dialog(p,'My card');await card.waitFor();await button(card,'Flip card').click();await card.getByText('Back · Share',{exact:true}).waitFor();await p.evaluate(()=>{Object.defineProperty(navigator,'share',{configurable:true,value:undefined});Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('denied')}}});});await button(card,'Share card').click();await p.getByRole('status').filter({hasText:'Could not share your card'}).waitFor();await p.keyboard.press('Escape');await card.waitFor({state:'detached'});
  });

  await t.test('notification load retry, serialized switches, failed save rollback and quiet hours',async t=>{
    const p=await pageFor(t);state.notifError=true;await p.goto(base+'/tests/fixtures/people-accounts.html?page=notifications');await button(p,'Retry notification settings').click({trial:true});state.notifError=false;await button(p,'Retry notification settings').click();const messages=p.getByRole('switch',{name:'Messages',exact:true});await messages.waitFor();assert.equal(await messages.getAttribute('aria-checked'),'true');
    state.notifSaveError=true;await messages.click();await p.getByRole('status').filter({hasText:'That change did not save'}).waitFor();assert.equal(await messages.getAttribute('aria-checked'),'true');state.notifSaveError=false;state.writeDelay=400;await messages.click();assert.equal(await p.getByRole('switch',{name:'Notices from my dept',exact:true}).isDisabled(),true);await p.waitForTimeout(600);assert.equal(await messages.getAttribute('aria-checked'),'false');
    await p.getByRole('switch',{name:'Do not disturb',exact:true}).click();await p.waitForTimeout(600);assert.ok(state.writes.some(w=>w.body?.p_quiet_hours_start==='22:00'));
  });

  await t.test('password labels, mismatch, server failure/retry, pending freeze, focus and secret clearing',async t=>{
    const p=await pageFor(t,{query:'?page=security&session'});await p.getByRole('button',{name:/^Change password/}).click();const d=dialog(p,'Change Password');await d.waitFor();await d.getByLabel('Current password',{exact:true}).fill('Campus123');await d.getByLabel('New password (minimum 8 characters)',{exact:true}).fill('Changed123');await d.getByLabel('Confirm new password',{exact:true}).fill('Mismatch123');await button(d,'Update Password').click();await d.getByRole('alert').filter({hasText:'New passwords do not match'}).waitFor();
    await d.getByLabel('Confirm new password',{exact:true}).fill('Changed123');state.passwordError=true;await button(d,'Update Password').click();await d.getByRole('alert').filter({hasText:'Could not change password.'}).waitFor();state.passwordError=false;state.writeDelay=500;await button(d,'Update Password').click();await p.waitForTimeout(150);await p.keyboard.press('Escape');await back(p);assert.equal(await d.count(),1);assert.equal(await d.getByLabel('Current password',{exact:true}).isDisabled(),true);await d.waitFor({state:'detached'});await p.getByRole('status').filter({hasText:'Password changed successfully'}).waitFor();
    await p.getByRole('button',{name:/^Change password/}).click();assert.equal(await d.getByLabel('Current password',{exact:true}).inputValue(),'');await p.keyboard.press('Escape');await d.waitFor({state:'detached'});
  });

  await t.test('recovery sends verified-change request without claiming the new email is already verified',async t=>{
    const p=await pageFor(t,{query:'?page=security&session'});await button(p,'Edit').click();await p.getByLabel('Recovery email address',{exact:true}).fill('new@example.com');await p.getByLabel('Current password',{exact:true}).fill('Campus123');await button(p,'Send link').click();await p.getByRole('status').filter({hasText:'Verification link sent'}).waitFor();assert.ok(state.writes.some(w=>w.path.endsWith('/recovery-email')&&w.body.email==='new@example.com'));await p.getByText(/Pending:.*Open the link/).waitFor();
  });

  await t.test('delete requires confirmation/password, shows refusal and honest manual fallback, supports cancel',async t=>{
    const p=await pageFor(t,{query:'?page=data&session'});await button(p,'Delete account').click();const d=dialog(p,'Delete Account and Data');await d.waitFor();assert.equal(await button(d,'Delete account').isDisabled(),true);await d.getByLabel('Type DELETE to confirm',{exact:true}).fill('DELETE');await d.getByLabel('Enter your password to confirm',{exact:true}).fill('Campus123');await button(d,'Delete account').click();await d.getByRole('alert').filter({hasText:'Could not process account deletion.'}).waitFor();state.deleteManual=true;await button(d,'Delete account').click();await d.getByText(/we have not removed your account yet/).waitFor();assert.match(await d.getByRole('link',{name:/Send NDPA/}).getAttribute('href'),/^mailto:/);await p.keyboard.press('Escape');await d.waitFor({state:'detached'});assert.equal(state.signOuts,0);
  });

  await t.test('public contact block failure/retry/Unblock controls messaging; Back restores directory',async t=>{
    const p=await pageFor(t,{query:'?page=public'});const d=dialog(p,'Ibrahim Sani profile');await d.waitFor();state.writeError=true;await button(d,'Block').click();await d.getByRole('alert').waitFor();assert.equal(await button(d,'Message').isDisabled(),false);state.writeError=false;await button(d,'Block').click();await button(d,'Unblock').waitFor();assert.equal(await button(d,'Message').isDisabled(),true);await button(d,'Unblock').click();await button(d,'Block').waitFor();assert.equal(await button(d,'Message').isDisabled(),false);assert.equal(await d.getByText('UG25/SCI/2210',{exact:true}).count(),0);await back(p);await d.waitFor({state:'detached'});await button(p,'Open contact').waitFor();
  });

  await t.test('blocked list failure is announced; saved message jump and unstar failure remain independent actions',async t=>{
    const p=await pageFor(t,{query:'?page=blocked'});state.writeError=true;await button(p,'Unblock').click();await p.getByRole('alert').filter({hasText:'Could not unblock'}).waitFor();state.writeError=false;await button(p,'Unblock').click();await p.getByRole('status').filter({hasText:'Person unblocked'}).waitFor();
    await p.goto(base+'/tests/fixtures/people-accounts.html?page=saved');assert.equal(await p.locator('button button').count(),0);await p.getByText('Bring your notes tomorrow',{exact:true}).click();await p.getByRole('status',{name:'Fixture result'}).filter({hasText:'Message c1/m1'}).waitFor();state.writeError=true;await button(p,'Remove starred message').click();await p.getByRole('alert').filter({hasText:'Could not unstar this message'}).waitFor();
  });

  await t.test('account switch removes edit drafts and security secrets; sign-out alert traps focus and cancels',async t=>{
    const p=await pageFor(t);await openEdit(p);await edit(p).getByRole('textbox',{name:'Short bio',exact:true}).fill('Private draft');await p.evaluate(()=>document.querySelector('nav button').click());await edit(p).waitFor({state:'detached'});await openEdit(p);assert.equal(await edit(p).getByRole('textbox',{name:'Short bio',exact:true}).inputValue(),'');await p.keyboard.press('Escape');await button(p,'Settings').click();await button(p,'Sign out').click();const d=dialog(p,'Sign out of GSU Connect?');await d.waitFor();await button(d,'Cancel').focus();await p.keyboard.press('Tab');assert.equal(await d.evaluate(e=>e.contains(document.activeElement)),true);await p.keyboard.press('Escape');await d.waitFor({state:'detached'});assert.equal(state.signOuts,0);
  });

  await t.test('appearance and data preferences persist without pretend privacy/language options',async t=>{
    const p=await pageFor(t,{query:'?page=appearance'});await p.getByRole('switch',{name:'Reduce motion',exact:true}).click();assert.equal(await p.getByRole('switch',{name:'Reduce motion',exact:true}).getAttribute('aria-checked'),'true');await p.reload();assert.equal(await p.getByRole('switch',{name:'Reduce motion',exact:true}).getAttribute('aria-checked'),'true');
    await p.goto(base+'/tests/fixtures/people-accounts.html?page=language');assert.equal(await p.getByRole('radio',{name:/Hausa/}).getAttribute('aria-disabled'),'true');await p.goto(base+'/tests/fixtures/people-accounts.html?page=privacy');assert.equal(await p.getByRole('switch').count(),0);await p.getByText(/Always private/).waitFor();
  });
  await t.test('storage cache clear preserves app shell and data export downloads a real JSON file',async t=>{
    const p=await pageFor(t,{query:'?page=data&session'});
    await p.evaluate(async()=>{await caches.open('workbox-precache-test');await caches.open('gsu-runtime-test');});await button(p,'Clear cache').click();await p.getByRole('status').filter({hasText:'Cleared 1 runtime cache'}).waitFor();assert.deepEqual(await p.evaluate(()=>caches.keys()),['workbox-precache-test']);
    const download=p.waitForEvent('download');await p.getByRole('button',{name:/Download my data Account/}).click();const file=await download;const data=JSON.parse(await readFile(await file.path(),'utf8'));assert.ok(data.account);assert.ok(data.counts);await p.getByRole('status').filter({hasText:'Downloaded:'}).waitFor();
  });

  await t.test('saved bookmarks and successful unstar update the visible list without nested buttons',async t=>{
    const p=await pageFor(t,{query:'?page=saved'});await p.evaluate(()=>localStorage.setItem('gsu_post_saved_v1:u-me',JSON.stringify(['saved-post'])));await p.reload();await p.getByRole('button',{name:/Revision notes for CSC 205/}).click();await p.getByRole('status',{name:'Fixture result'}).filter({hasText:'Post saved-post'}).waitFor();await button(p,'Remove starred message').click();await p.getByRole('region',{name:'Starred messages',exact:true}).waitFor({state:'detached'});assert.equal(await button(p,'Remove starred message').count(),0);assert.equal(await p.getByRole('region',{name:'Saved posts',exact:true}).count(),1);
  });

  await t.test('admin-only presets stay hidden for members and staff tools follow grants',async t=>{
    const p=await pageFor(t);await openEdit(p);await button(edit(p),'Change photo').click();const photo=dialog(p,'Profile photo & avatar');assert.equal(await photo.getByRole('button',{name:'GSU Crest',exact:true}).count(),0);await p.keyboard.press('Escape');await p.keyboard.press('Escape');
    await p.goto(base+'/tests/fixtures/people-accounts.html?page=root');assert.equal(await p.getByText('Staff tools',{exact:true}).count(),0);await p.goto(base+'/tests/fixtures/people-accounts.html?page=root&admin');await p.getByRole('button',{name:/Verification queue/}).click();await p.getByRole('status',{name:'Fixture result'}).filter({hasText:'Review'}).waitFor();
  });

  await t.test('security recovery read failure retries; changing accounts dismisses a password dialog and secrets',async t=>{
    const p=await pageFor(t,{query:'?page=security'});let fail=true;await p.route('**/rpc/my_recovery_status',r=>fail?r.fulfill({status:400,json:{message:'Synthetic recovery failure'}}):r.fallback());await p.reload();await button(p,'Retry recovery status').waitFor();fail=false;await button(p,'Retry recovery status').click();await p.getByText('Verified',{exact:true}).waitFor();
    await p.getByRole('button',{name:/^Change password/}).click();const d=dialog(p,'Change Password');await d.getByLabel('Current password',{exact:true}).fill('Secret123');await p.evaluate(()=>document.querySelector('nav button').click());await d.waitFor({state:'detached'});await p.getByRole('button',{name:/^Change password/}).click();assert.equal(await d.getByLabel('Current password',{exact:true}).inputValue(),'');
  });

  await t.test('signed-in profile → Edit → Settings → Appearance → Back uses the real pushed stack',async t=>{
    const p=await pageFor(t,{query:'?session'});await p.goto(base);await p.getByRole('button',{name:'Open your profile, Amina Bello Musa',exact:true}).click();await button(p,'Edit profile').click();await edit(p).waitFor();await p.keyboard.press('Escape');await edit(p).waitFor({state:'detached'});await button(p,'Profile settings').click();await p.getByRole('button',{name:/Appearance Theme/}).click();await p.getByRole('switch',{name:'Increase contrast',exact:true}).waitFor();await shot(p,'signed-shell-appearance');await button(p,'Back to Settings').click();await p.getByRole('button',{name:/Privacy & access/}).waitFor();await button(p,'Back').click();await button(p,'Edit profile').waitFor();await shot(p,'signed-shell-profile');
  });

  await t.test('lecturer profile uses real staff standing and hides private ID and moderation from members',async t=>{
    const p=await pageFor(t,{query:'?page=public&lecturer'});const d=dialog(p,'Dr. Emeka Okafor profile');await d.waitFor();await d.getByText('University Staff',{exact:true}).waitFor();assert.equal(await d.getByText('Admin Moderation Controls',{exact:true}).count(),0);assert.equal(await d.getByText('UG25/SCI/2210',{exact:true}).count(),0);await fits(p);await shot(p,'lecturer-393');await p.keyboard.press('Escape');await d.waitFor({state:'detached'});
  });

  await t.test('valid photo is centre-cropped/compressed and follows real presign → PUT → profile metadata flow',async t=>{
    const p=await pageFor(t,{query:'?session'});await openEdit(p);await button(edit(p),'Change photo').click();const d=dialog(p,'Profile photo & avatar');await d.waitFor();
    const png=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=800;c.height=600;c.getContext('2d').fillRect(0,0,800,600);return c.toDataURL('image/png').split(',')[1]});await d.locator('input[type=file]').first().setInputFiles({name:'campus.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await d.waitFor({state:'detached'});assert.ok(state.writes.some(w=>w.path==='/api/media/presign'&&w.body.bucket==='avatars'));assert.ok(state.writes.some(w=>w.path==='/fixture-avatar-put'&&w.jpeg&&w.bytes>0));assert.ok(state.writes.some(w=>w.body?.photo_url&&w.body.avatar_id===null));assert.equal(await edit(p).count(),1);
  });

  await t.test('global sign-out explicitly confirms scope and cancellation sends no logout request',async t=>{
    const p=await pageFor(t,{query:'?page=security'});await button(p,'Sign out of all devices').click();const d=dialog(p,'Sign out of all devices?');await d.waitFor();await d.getByText(/ends your other sign-in sessions/).waitFor();await button(d,'Cancel').click();await d.waitFor({state:'detached'});assert.equal(state.signOuts,0);
  });

});
