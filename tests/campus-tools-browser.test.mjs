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

test('Campus tools batch: GPA, partners, focus, Library and Calendar',async t=>{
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
    state.gpaReadError=false;state.gpaSaveError=false;state.gpaDelayMs=0;state.toolDelayMs=0;state.toolWrites=[];state.dmError=null;state.dmDelayMs=0;
    state.gpa={courses:[{id:'c1',code:'ENV 203',units:3,grade:'A'},{id:'c2',code:'CSC 205',units:2,grade:'B'}],prior_units:'',prior_cgpa:'',target_cgpa:4.5,upcoming_units:''};
    state.studyError=false;state.uploadError=false;state.uploadPending=true;state.rsvpError=false;state.rsvps=new Set();
    const page=await browser.newPage({viewport:{width,height},colorScheme:dark?'dark':'light',reducedMotion:'reduce',serviceWorkers:'block'});
    page.setDefaultTimeout(10000);t.after(()=>page.close());
    const errors=[];page.on('pageerror',e=>errors.push(e.message));t.after(()=>assert.deepEqual(errors,[]));
    await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
    await page.addInitScript(({dark,xl})=>{
      localStorage.setItem('gsu_theme',dark?'dark':'light');
      const apply=()=>{document.documentElement.classList.toggle('dark',dark);if(xl)document.documentElement.style.setProperty('--ts','1.25')};
      if(document.documentElement)apply();else document.addEventListener('DOMContentLoaded',apply,{once:true});
    },{dark,xl});
    await page.route('**/*',async route=>{
      const request=route.request(),url=new URL(request.url()),path=url.pathname;
      const send=(status,data)=>route.fulfill({status,json:data,headers:{'access-control-allow-origin':'*'}});
      if(path.endsWith('/gpa_states')){
        if(request.method()==='GET') {if(state.gpaDelayMs)await new Promise(r=>setTimeout(r,state.gpaDelayMs));return state.gpaReadError?send(400,{message:'Injected GPA read failure'}):send(200,state.gpa);}
        const body=request.postDataJSON();state.toolWrites.push({path,body});if(state.toolDelayMs)await new Promise(r=>setTimeout(r,state.toolDelayMs));
        if(state.gpaSaveError)return send(400,{message:'Injected GPA save failure'});state.gpa=body;return send(200,null);
      }
      if(path.endsWith('/profiles')&&request.method()==='PATCH'){
        const body=request.postDataJSON();state.toolWrites.push({path,body});if(state.toolDelayMs)await new Promise(r=>setTimeout(r,state.toolDelayMs));
        return state.studyError?send(400,{message:'Injected study save failure'}):send(200,null);
      }
      if(path==='/api/media/presign'){
        const body=request.postDataJSON();state.toolWrites.push({path,body});
        return state.uploadError?send(503,{error:'Synthetic storage not configured'}):send(200,{uploadUrl:base+'/fixture-upload',key:'resources/'+body.path,publicUrl:base+'/fixture-media/revision.txt'});
      }
      if(path==='/fixture-upload'&&request.method()==='PUT'){
        state.toolWrites.push({path,bytes:request.postDataBuffer()?.length});if(state.toolDelayMs)await new Promise(r=>setTimeout(r,state.toolDelayMs));return send(200,{});
      }
      if(path.endsWith('/resources')&&request.method()==='POST'){
        state.toolWrites.push({path,body:request.postDataJSON()});return send(200,{approval_status:state.uploadPending?'pending':'approved'});
      }
      if(path.endsWith('/toggle_event_rsvp')){
        const body=request.postDataJSON();state.toolWrites.push({path,body});if(state.toolDelayMs)await new Promise(r=>setTimeout(r,state.toolDelayMs));
        if(state.rsvpError)return send(400,{message:'Injected RSVP failure'});
        if(state.rsvps.has(body.p_event))state.rsvps.delete(body.p_event);else state.rsvps.add(body.p_event);return send(200,state.rsvps.has(body.p_event));
      }
      if(path.endsWith('/record_campus_activity')){state.toolWrites.push({path,body:request.postDataJSON()});return send(400,{message:'Synthetic offline focus sync'});}
      return route.fallback();
    });
    await page.clock.setFixedTime(new Date('2026-12-10T09:40:00Z'));
    await page.goto(base+'/tests/fixtures/campus-tools.html'+query);
    return page;
  }
  async function shot(page,name){if(process.env.CAPTURE_TOOLS_DIR){await mkdir(process.env.CAPTURE_TOOLS_DIR,{recursive:true});await page.screenshot({path:`${process.env.CAPTURE_TOOLS_DIR}/${name}.png`,animations:'disabled'});}}
  const tool=(name)=>`?tool=${name}`;
  async function go(page,name){await page.getByRole('navigation',{name:'Fixture tools'}).getByRole('button',{name,exact:true}).click();}
  async function back(page){return page.evaluate(async()=> (await import('/src/lib/backButton.ts')).runBackHandlers());}
  async function noOverflow(page){assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'no horizontal document overflow');}
  async function writes(page,predicate){for(let i=0;i<120;i++){if(predicate())return;await page.waitForTimeout(30);}assert.ok(predicate(),'expected synthetic write');}
  const focus=page=>page.getByRole('dialog',{name:'Focus room',exact:true});
  const preview=page=>page.getByRole('dialog',{name:'Preview environmental-notes.txt',exact:true});

  for(const settings of [{width:393},{width:320,height:640,dark:true,xl:true},{width:1280}]){
    for(const name of ['gpa','partners','focus','library','calendar']){
      await t.test(`${name} geometry ${JSON.stringify(settings)}`,async t=>{
        const page=await pageFor(t,{...settings,query:tool(name)});
        if(name==='gpa'){
          await page.getByRole('img',{name:'Current semester GPA 4.60 out of 5.00',exact:true}).waitFor();
          const grades=page.getByRole('radiogroup',{name:'Course 1 grade'}).getByRole('radio');
          const boxes=await grades.evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return [r.width,r.height]}));assert.ok(boxes.every(([w,h])=>w>=44&&h>=44),'rendered grade controls ≥44px');
        }
        if(name==='partners'){await page.getByRole('button',{name:"Open Ibrahim Sani's profile",exact:true}).waitFor();assert.equal(await page.getByText('Study spot not shared',{exact:false}).count(),1);}
        if(name==='focus'){
          await focus(page).waitFor();await page.getByRole('button',{name:'Course for this focus session',exact:true}).click();
          const picker=page.getByRole('dialog',{name:'Course for this focus session',exact:true});await picker.getByRole('radio',{name:'CSC 205',exact:true}).click();await picker.waitFor({state:'detached'});
          assert.equal(await focus(page).count(),1);assert.match(await page.getByRole('button',{name:'Course for this focus session',exact:true}).textContent(),/CSC 205/);
        }
        if(name==='library'){await page.getByRole('button',{name:'Preview ENV 203 Laboratory notes',exact:true}).waitFor();}
        if(name==='calendar'){
          await page.getByText('December 2026',{exact:true}).waitFor();await page.getByRole('button',{name:'RSVP',exact:true}).first().waitFor();
          const dates=await page.getByRole('region',{name:'Month calendar',exact:true}).getByRole('button',{name:/December/}).evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}));
          assert.ok(dates.every(r=>r.w>=44&&r.h>=44),'44px date targets');
          for(let i=1;i<dates.length;i++)if(Math.abs(dates[i].y-dates[i-1].y)<1)assert.ok(dates[i].x>=dates[i-1].x+dates[i-1].w-1,'date targets must not overlap');
        }
        await noOverflow(page);await page.evaluate(()=>scrollTo(0,0));await shot(page,`${name}-${settings.width}${settings.dark?'-dark-xl':''}`);
      });
    }
  }

  await t.test('GPA keyboard grades, unit limits, persistence and explicit reset cancellation',async t=>{
    const page=await pageFor(t,{query:tool('gpa')});const grades=page.getByRole('radiogroup',{name:'Course 1 grade'});await grades.getByRole('radio',{name:'Grade A (5 points) for course ENV 203',exact:true}).focus();await page.keyboard.press('End');
    assert.equal(await grades.getByRole('radio',{name:'Grade F (0 points) for course ENV 203',exact:true}).getAttribute('aria-checked'),'true');
    await page.getByRole('img',{name:'Current semester GPA 1.60 out of 5.00',exact:true}).waitFor();
    for(let i=0;i<6;i++)if(await page.getByRole('button',{name:'Fewer units for course ENV 203',exact:true}).isEnabled())await page.getByRole('button',{name:'Fewer units for course ENV 203',exact:true}).click();
    assert.equal(await page.getByRole('button',{name:'Fewer units for course ENV 203',exact:true}).isDisabled(),true);
    await writes(page,()=>state.toolWrites.some(w=>w.path.endsWith('/gpa_states')));await page.getByText(/Saved to your account/).waitFor();
    await page.reload();await page.getByRole('radiogroup',{name:'Course 1 grade'}).getByRole('radio',{name:'Grade F (0 points) for course ENV 203',exact:true}).waitFor();
    await page.getByRole('button',{name:'Reset',exact:true}).click();const reset=page.getByRole('dialog',{name:'Reset GPA estimate?',exact:true});await reset.getByRole('button',{name:'Cancel',exact:true}).click();await reset.waitFor({state:'detached'});assert.equal(await page.getByLabel('Course 1 code',{exact:true}).inputValue(),'ENV 203');
    await page.getByRole('button',{name:'Reset',exact:true}).click();await page.getByRole('button',{name:'Confirm reset',exact:true}).click();await page.getByText(/No courses yet/).waitFor();
  });

  await t.test('GPA rollover only clears courses after confirmation and failed saves are retryable',async t=>{
    const page=await pageFor(t,{query:tool('gpa')});await page.getByRole('button',{name:'Roll to Prior',exact:true}).click();await page.getByRole('dialog',{name:'Roll semester to prior?',exact:true}).waitFor();
    await page.keyboard.press('Escape');assert.equal(await page.getByLabel('Course 1 code',{exact:true}).inputValue(),'ENV 203');
    state.gpaSaveError=true;await page.getByRole('button',{name:'Roll to Prior',exact:true}).click();await page.getByRole('button',{name:'Confirm roll',exact:true}).click();await page.getByText(/No courses yet/).waitFor();
    await page.getByRole('alert').filter({hasText:'Account sync failed'}).waitFor();state.gpaSaveError=false;await page.getByRole('button',{name:'Retry save',exact:true}).click();await page.getByText(/Saved to your account/).waitFor();
    assert.equal(state.gpa.prior_units,'5');assert.equal(state.gpa.prior_cgpa,'4.60');assert.deepEqual(state.gpa.courses,[]);
  });

  await t.test('GPA hydration blocks editing and account switching isolates drafts',async t=>{
    const page=await pageFor(t,{query:tool('gpa')});await page.getByLabel('Course 1 code',{exact:true}).fill('ENV 299');await page.getByText(/Saved to your account/).waitFor();await writes(page,()=>state.gpa.courses?.[0]?.code==='ENV 299');
    state.gpa=null;state.gpaDelayMs=500;await page.getByRole('button',{name:'Switch fixture account',exact:true}).click();
    await page.getByText('Loading saved entries…',{exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:'Add Course',exact:true}).isDisabled(),true);
    await page.getByLabel('Course 1 code',{exact:true}).waitFor();assert.equal(await page.getByLabel('Course 1 code',{exact:true}).inputValue(),'ENV 203');
    assert.match(await page.evaluate(()=>localStorage.getItem('gsu_gpa_calc_u-me')),/ENV 299/);
  });

  await t.test('study profile normalizes courses, preserves failed draft and serializes pending saves',async t=>{
    const page=await pageFor(t,{query:tool('partners')});state.studyError=true;await page.getByLabel('Add study course',{exact:true}).fill('chm   201');await page.getByLabel('Study spot',{exact:true}).fill('Reading room');
    await page.getByRole('button',{name:'Save',exact:true}).click();await page.getByRole('alert').filter({hasText:'Injected study save failure'}).waitFor();assert.equal(await page.getByLabel('Add study course',{exact:true}).inputValue(),'chm   201');
    state.studyError=false;state.toolDelayMs=700;await page.getByRole('button',{name:'Save',exact:true}).click();assert.equal(await page.getByLabel('Study spot',{exact:true}).isDisabled(),true);await page.getByRole('status').filter({hasText:'Saved'}).waitFor();
    const data=state.toolWrites.at(-1).body;assert.ok(data.study_courses.includes('CHM 201'));assert.ok(data.study_courses.some(c=>c.includes('Reading room')));assert.equal(await page.getByLabel('Add study course',{exact:true}).inputValue(),'');
    assert.equal(state.toolWrites.filter(w=>w.path.endsWith('/profiles')).length,2);
  });

  await t.test('partners course cap, duplicate prevention and keyboard filters retain real matching',async t=>{
    const page=await pageFor(t,{query:tool('partners')});await page.getByLabel('Add study course',{exact:true}).fill('env 203');await page.getByRole('button',{name:'Add',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Remove ENV 203',exact:true}).count(),1);
    for(let i=0;i<6;i++){await page.getByLabel('Add study course',{exact:true}).fill('CHM '+(201+i));await page.getByRole('button',{name:'Add',exact:true}).click();}
    assert.equal(await page.getByRole('button',{name:'Add',exact:true}).isDisabled(),true);await page.getByRole('button',{name:'Remove CHM 201',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Add',exact:true}).isEnabled(),true);
    const tabs=page.getByRole('tablist',{name:'Directory sections'});await tabs.getByRole('tab',{name:'All',exact:true}).focus();await page.keyboard.press('End');
    await page.getByRole('button',{name:"Open Ibrahim Sani's profile",exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:"Open Yusuf Aliyu's profile",exact:true}).count(),0);await page.keyboard.press('Home');await page.keyboard.press('ArrowRight');assert.equal(await tabs.getByRole('tab',{name:'My dept',exact:true}).getAttribute('aria-selected'),'true');assert.equal(await page.getByRole('button',{name:"Open Fatima Abdullahi's profile",exact:true}).count(),0);
  });

  await t.test('partner DM failures retry, double-open is blocked and unmount prevents late navigation',async t=>{
    const page=await pageFor(t,{query:tool('partners')});state.dmError='Injected DM failure';const message=page.getByRole('button',{name:'Message study buddy Ibrahim Sani',exact:true});await message.click();await page.getByRole('alert').filter({hasText:'Injected DM failure'}).waitFor();
    state.dmError=null;state.dmDelayMs=800;await message.click();assert.equal(await page.getByRole('button',{name:/^Message study buddy Yusuf/}).isDisabled(),true);
    await go(page,'library');await page.waitForTimeout(1000);assert.equal(await page.getByRole('status',{name:'Fixture result'}).count(),0);
    await go(page,'partners');await page.getByRole('button',{name:'Message study buddy Ibrahim Sani',exact:true}).click();await page.getByRole('status',{name:'Fixture result'}).filter({hasText:'DM '}).waitFor();
  });

  await t.test('focus modes, ring proportion, pause/resume/reset and leave confirmation',async t=>{
    const page=await pageFor(t,{query:tool('focus')});await page.clock.install({time:new Date('2026-12-10T09:40:00Z')});
    await page.getByRole('button',{name:'Deep work',exact:true}).click();assert.equal(await page.getByRole('timer').getAttribute('aria-label'),'50:00 remaining');
    await page.getByRole('button',{name:'Start focus session',exact:true}).click();await page.clock.fastForward(25*60*1000);
    const dash=await focus(page).locator('circle').last().getAttribute('stroke-dashoffset');assert.ok(Math.abs(Number(dash)-2*Math.PI*112/2)<1,'50 minute ring is half complete after 25 minutes');
    await page.getByRole('button',{name:'Pause timer',exact:true}).click();const remaining=await page.getByRole('timer').getAttribute('aria-label');await page.clock.fastForward(5000);assert.equal(await page.getByRole('timer').getAttribute('aria-label'),remaining);
    await page.getByRole('button',{name:'Back from focus room',exact:true}).click();const leave=page.getByRole('dialog',{name:'Leave focus room?',exact:true});await leave.getByRole('button',{name:'Stay',exact:true}).click();await leave.waitFor({state:'detached'});assert.equal(await focus(page).count(),1);
    await page.getByRole('button',{name:'Reset timer',exact:true}).click();assert.equal(await page.getByRole('timer').getAttribute('aria-label'),'50:00 remaining');await back(page);await focus(page).waitFor({state:'detached'});
  });

  await t.test('focus nested picker Escape, focus confinement, completion is counted only once and reports offline sync honestly',async t=>{
    const page=await pageFor(t,{query:tool('focus')});await page.clock.install({time:new Date('2026-12-10T09:40:00Z')});await page.getByRole('button',{name:'Course for this focus session',exact:true}).click();
    const picker=page.getByRole('dialog',{name:'Course for this focus session',exact:true});await picker.waitFor();await page.keyboard.press('Escape');await picker.waitFor({state:'detached'});assert.equal(await focus(page).count(),1);
    for(let i=0;i<12;i++){await page.keyboard.press('Tab');assert.equal(await focus(page).evaluate(e=>e.contains(document.activeElement)),true);}
    await page.getByRole('button',{name:'Start focus session',exact:true}).click();await page.clock.fastForward(25*60*1000+300);await focus(page).getByRole('status').waitFor();assert.match(await focus(page).getByRole('status').textContent(),/saved|sync|offline/i);await page.clock.fastForward(2000);
    assert.equal(state.toolWrites.filter(w=>w.path.endsWith('/record_campus_activity')).length,1);assert.match(await focus(page).textContent(),/1 session/);await shot(page,'focus-completed-offline');
  });

  await t.test('Library preview focus/Back, real offline save/open/download/remove and offline gating',async t=>{
    const page=await pageFor(t,{query:tool('library')});await page.getByRole('button',{name:'Save ENV 203 Laboratory notes for offline reading',exact:true}).click();await page.locator('[data-offline-badge="r1"]').waitFor();
    await page.getByRole('button',{name:'Go offline',exact:true}).click();const opener=page.getByRole('button',{name:'Preview ENV 203 Laboratory notes',exact:true});await opener.click();await preview(page).getByText('Environmental study notes.',{exact:true}).waitFor();await preview(page).getByText('Available offline',{exact:true}).waitFor();
    const event=page.waitForEvent('download');await preview(page).getByRole('button',{name:'Download',exact:true}).click();const downloaded=await event;assert.match(await readFile(await downloaded.path(),'utf8'),/Environmental study notes/);
    await back(page);await preview(page).waitFor({state:'detached'});assert.equal(await opener.evaluate(e=>document.activeElement===e),true);
    await page.getByRole('button',{name:'ENV 203 Laboratory notes saved offline. Tap to remove offline copy',exact:true}).click();await page.getByRole('button',{name:'Keep ENV 203 Laboratory notes offline',exact:true}).click();assert.equal(await page.locator('[data-offline-badge="r1"]').count(),1);
    await page.getByRole('button',{name:'ENV 203 Laboratory notes saved offline. Tap to remove offline copy',exact:true}).click();await page.getByRole('button',{name:'Remove offline',exact:true}).click();await page.locator('[data-offline-badge="r1"]').waitFor({state:'detached'});
    await opener.click();await page.getByRole('alert').filter({hasText:'not saved offline yet'}).waitFor();
  });

  await t.test('Library upload cancel, required file, failed upload, pending save guard and queue outcome use real service requests',async t=>{
    const page=await pageFor(t,{query:tool('library')});await page.getByRole('button',{name:'Add entry',exact:true}).click();const dialog=page.getByRole('dialog',{name:'Share a file',exact:true});
    await dialog.getByLabel('Course Code',{exact:true}).fill('env 203');await dialog.getByLabel('Title',{exact:true}).fill('Revision notes');await dialog.getByRole('button',{name:'Upload',exact:true}).click();await dialog.getByRole('alert').filter({hasText:'Please select'}).waitFor();
    await dialog.locator('input[type="file"]').setInputFiles({name:'revision.txt',mimeType:'text/plain',buffer:Buffer.from('Synthetic revision notes')});state.uploadError=true;
    await dialog.getByRole('button',{name:'Upload',exact:true}).click();await dialog.getByRole('alert').waitFor();assert.match(await dialog.getByRole('alert').textContent(),/Media uploads are temporarily disabled until storage is connected/);assert.equal(await dialog.getByLabel('Title',{exact:true}).inputValue(),'Revision notes');
    state.uploadError=false;state.toolDelayMs=800;await dialog.getByRole('button',{name:'Upload',exact:true}).click();assert.equal(await dialog.getByLabel('Title',{exact:true}).isDisabled(),true);await page.keyboard.press('Escape');assert.equal(await dialog.count(),1);await back(page);assert.equal(await dialog.count(),1);
    await dialog.waitFor({state:'detached'});await page.getByRole('status').filter({hasText:'approval queue'}).waitFor();assert.equal(state.toolWrites.filter(w=>w.path.endsWith('/resources')).at(-1).body.course_code,'ENV 203');
    await page.getByRole('button',{name:'Add entry',exact:true}).click();await dialog.getByRole('button',{name:'Cancel',exact:true}).click();await dialog.waitFor({state:'detached'});
  });

  await t.test('Calendar month navigation, selected-date context, RSVP error/retry/busy/cancel and pagination',async t=>{
    const page=await pageFor(t,{query:tool('calendar')});await page.getByRole('button',{name:'Next month',exact:true}).click();await page.getByText('January 2027',{exact:true}).waitFor();await page.getByRole('button',{name:'Previous month',exact:true}).click();await page.getByText('December 2026',{exact:true}).waitFor();
    await page.getByRole('button',{name:/Thursday.*10 December/}).click();state.rsvpError=true;await page.getByRole('button',{name:'RSVP',exact:true}).first().click();await page.getByRole('alert').filter({hasText:'Could not update RSVP'}).waitFor();
    state.rsvpError=false;state.toolDelayMs=700;await page.getByRole('button',{name:'RSVP',exact:true}).first().click();assert.equal(await page.getByRole('button',{name:'RSVP',exact:true}).last().isDisabled(),true);await page.getByRole('button',{name:'Going',exact:true}).waitFor();
    await page.getByRole('button',{name:'Going',exact:true}).click();await page.getByRole('status').filter({hasText:'RSVP cancelled'}).waitFor();assert.equal(state.rsvps.size,0);
    await page.getByRole('button',{name:'Load older entries',exact:true}).click();await page.getByRole('status',{name:'Fixture result'}).filter({hasText:'Load calendar page'}).waitFor();await shot(page,'calendar-rsvp');
  });
  await t.test('GPA device-to-account migration failure and clipboard failure stay visible and retryable',async t=>{
    const page=await pageFor(t,{query:tool('gpa')});await page.getByRole('img',{name:'Current semester GPA 4.60 out of 5.00',exact:true}).waitFor();
    await page.evaluate(()=>localStorage.setItem('gsu_gpa_calc_u-me',JSON.stringify({courses:[{id:'local',code:'LOCAL 201',units:2,grade:'C'}],priorUnits:'',priorCgpa:'',targetCgpa:4.5,upcomingUnits:''})));
    state.gpa=null;state.gpaSaveError=true;await page.reload();await page.getByRole('alert').filter({hasText:'Account sync failed'}).waitFor();assert.equal(await page.getByLabel('Course 1 code',{exact:true}).inputValue(),'LOCAL 201');
    assert.equal(await page.getByText(/Saved to your account/).count(),0);state.gpaSaveError=false;await page.getByRole('button',{name:'Retry save',exact:true}).click();await page.getByText(/Saved to your account/).waitFor();
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('Blocked clipboard')}}}));
    await page.getByRole('button',{name:'Copy Summary',exact:true}).click();await page.getByRole('alert').filter({hasText:'Could not copy your summary'}).waitFor();
  });

  await t.test('partner loading/error/retry and empty states remain honest',async t=>{
    const page=await pageFor(t,{query:tool('partners')+'&error'});await page.getByRole('button',{name:'Try again',exact:true}).click();await page.getByRole('status',{name:'Fixture result'}).filter({hasText:'Retry people'}).waitFor();
    await page.goto(base+'/tests/fixtures/campus-tools.html?tool=partners&empty');await page.getByText('No matching members',{exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:/^Message study buddy /}).count(),0);
    await page.goto(base+'/tests/fixtures/campus-tools.html?tool=partners&loading');assert.equal(await page.getByRole('button',{name:/^Message study buddy /}).count(),0);
  });

  await t.test('leaving an unfinished focus session requires confirmation and records no completion',async t=>{
    const page=await pageFor(t,{query:tool('focus')});await page.getByRole('button',{name:'Start focus session',exact:true}).click();await back(page);
    const leave=page.getByRole('dialog',{name:'Leave focus room?',exact:true});await leave.waitFor();await page.keyboard.press('Escape');await leave.waitFor({state:'detached'});assert.equal(await page.getByRole('button',{name:'Pause timer',exact:true}).count(),1);
    await back(page);await leave.getByRole('button',{name:'Leave session',exact:true}).click();await focus(page).waitFor({state:'detached'});assert.equal(state.toolWrites.filter(w=>w.path.endsWith('/record_campus_activity')).length,0);
  });

  await t.test('GPA target controls and accessible numeric validation do not hide invalid values',async t=>{
    const page=await pageFor(t,{query:tool('gpa')});await page.getByRole('img',{name:'Current semester GPA 4.60 out of 5.00',exact:true}).waitFor();
    await page.getByLabel('Prior CGPA (0.00 – 5.00)',{exact:true}).fill('6');assert.equal(await page.getByLabel('Prior CGPA (0.00 – 5.00)',{exact:true}).getAttribute('aria-invalid'),'true');
    await page.getByLabel('Prior CGPA (0.00 – 5.00)',{exact:true}).fill('3.50');await page.getByLabel('Prior earned units',{exact:true}).fill('20');await page.getByLabel('Upcoming credit units',{exact:true}).fill('24');
    await page.getByRole('button',{name:'2:1 Upper (3.50+)',exact:true}).click();assert.equal(await page.getByRole('button',{name:'2:1 Upper (3.50+)',exact:true}).getAttribute('aria-pressed'),'true');await page.getByRole('img',{name:/Current semester GPA/}).waitFor();
  });

});
