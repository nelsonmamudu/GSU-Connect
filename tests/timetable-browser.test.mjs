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

test('Timetable layout and schedule composition',async t=>{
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
    state.scheduleError=null;state.scheduleDelayMs=0;state.scheduleWrites=[];
    state.personal=[
      {id:'p1',title:'Library study block',course_code:'ENV 203',kind:'class',entry_date:'2026-12-10',start_time:'17:00',end_time:'18:00',venue:'Library'},
      {id:'p-deadline',title:'ENV 203 lab report due',course_code:'ENV 203',kind:'due',entry_date:'2026-12-18',start_time:'16:00',end_time:'17:00',venue:'Online'},
    ];
    const page=await browser.newPage({viewport:{width,height},colorScheme:dark?'dark':'light',reducedMotion:'reduce',serviceWorkers:'block'});
    page.setDefaultTimeout(10000);t.after(()=>page.close());
    const errors=[];page.on('pageerror',e=>errors.push(e.message));t.after(()=>assert.deepEqual(errors,[]));
    await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
    await page.addInitScript(({dark,xl})=>{
      localStorage.setItem('gsu_theme',dark?'dark':'light');
      const apply=()=>{document.documentElement.classList.toggle('dark',dark);if(xl)document.documentElement.style.setProperty('--ts','1.25')};
      if(document.documentElement)apply();else document.addEventListener('DOMContentLoaded',apply,{once:true});
    },{dark,xl});
    await page.route('**/rest/v1/**',async route=>{
      const request=route.request(),url=new URL(request.url()),path=url.pathname;
      const send=(status,data)=>route.fulfill({status,json:data,headers:{'access-control-allow-origin':'*'}});
      if(path.endsWith('/list_personal_schedule'))return send(200,state.personal);
      if(path.endsWith('/add_personal_schedule_entry')||path.endsWith('/delete_personal_schedule_entry')||(path.endsWith('/events')&&['POST','PATCH','DELETE'].includes(request.method()))){
        const body=['POST','PATCH'].includes(request.method())?request.postDataJSON():{};
        state.scheduleWrites.push({path,method:request.method(),body,query:url.search});
        if(state.scheduleDelayMs)await new Promise(resolve=>setTimeout(resolve,state.scheduleDelayMs));
        if(state.scheduleError)return send(400,{message:state.scheduleError});
        if(path.endsWith('/add_personal_schedule_entry'))state.personal.push({id:'p-new',title:body.p_title,course_code:body.p_course_code,kind:body.p_kind,entry_date:body.p_date,start_time:body.p_start_time,end_time:body.p_end_time,venue:body.p_venue});
        if(path.endsWith('/delete_personal_schedule_entry'))state.personal=state.personal.filter(row=>row.id!==body.p_id);
        return send(200,request.method()==='DELETE'?[{id:url.searchParams.get('id')?.replace('eq.','')}]:null);
      }
      return route.fallback();
    });
    await page.clock.setFixedTime(new Date('2026-12-10T09:40:00Z'));
    await page.goto(base+'/tests/fixtures/timetable.html'+query);
    return page;
  }
  async function shot(page,name){if(process.env.CAPTURE_TIMETABLE_DIR){await mkdir(process.env.CAPTURE_TIMETABLE_DIR,{recursive:true});await page.screenshot({path:`${process.env.CAPTURE_TIMETABLE_DIR}/${name}.png`,animations:'disabled'});}}
  const sheet=page=>page.getByRole('dialog',{name:'Add to schedule',exact:true});
  const entry=(page,id)=>page.locator(`[data-schedule-entry="${id}"]`);
  async function open(page){await page.getByRole('button',{name:'Add schedule entry',exact:true}).click();await sheet(page).waitFor();return sheet(page);}
  async function fill(dialog,title='Evening revision'){await dialog.getByLabel('Title',{exact:true}).fill(title);await dialog.getByLabel('Venue',{exact:true}).fill('Library second floor');}
  async function back(page){return page.evaluate(async()=> (await import('/src/lib/backButton.ts')).runBackHandlers());}
  async function noOverflow(page){assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);}

  for(const settings of [{width:393},{width:320,height:640,dark:true,xl:true},{width:1280}]){
    await t.test(`timetable and composer geometry ${JSON.stringify(settings)}`,async t=>{
      const page=await pageFor(t,settings);await entry(page,'class-1').waitFor();await noOverflow(page);
      const days=page.getByRole('tablist',{name:'Choose a day this week',exact:true});assert.equal(await days.getByRole('tab').count(),7);
      assert.equal(await days.getByRole('tab',{name:/^Thursday,/}).getAttribute('aria-selected'),'true');
      const controls=entry(page,'personal:p1');await controls.waitFor();
      const download=await controls.getByRole('button',{name:'Add Library study block to device calendar (.ics)',exact:true}).boundingBox();
      const remove=await controls.getByRole('button',{name:'Delete Library study block',exact:true}).boundingBox();assert.equal(Math.round(download.y),Math.round(remove.y),'entry actions stay on one row');
      await shot(page,`timetable-${settings.width}${settings.dark?'-dark-xl':''}`);
      const dialog=await open(page);await noOverflow(page);
      const types=dialog.getByRole('group',{name:'Entry type'}).getByRole('button');const boxes=await types.evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height}}));assert.ok(boxes.every(r=>r.w>=44&&r.h>=44));
      const footer=await dialog.getByRole('button',{name:'Cancel',exact:true}).boundingBox();assert.ok(footer.y+footer.height<=(settings.height??852)+1);
      await shot(page,`add-schedule-${settings.width}${settings.dark?'-dark-xl':''}`);
      await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});assert.equal(await page.getByRole('button',{name:'Add schedule entry',exact:true}).evaluate(e=>document.activeElement===e),true);
    });
  }

  await t.test('weekday keyboard navigation and the free-day shortcut use the selected weekday',async t=>{
    const page=await pageFor(t);const days=page.getByRole('tablist',{name:'Choose a day this week',exact:true});await days.getByRole('tab',{name:/^Thursday,/}).focus();await page.keyboard.press('Home');
    assert.equal(await days.getByRole('tab',{name:/^Monday,/}).getAttribute('aria-selected'),'true');
    await page.getByRole('button',{name:'Add a study block',exact:true}).click();const dialog=sheet(page);assert.equal(await dialog.getByLabel('Date',{exact:true}).inputValue(),'2026-12-14');
    assert.equal(await back(page),true);await dialog.waitFor({state:'detached'});await days.getByRole('tab',{name:/^Monday,/}).focus();await page.keyboard.press('End');assert.equal(await days.getByRole('tab',{name:/^Sunday,/}).getAttribute('aria-selected'),'true');
  });

  await t.test('local class marks persist without claiming a notification was scheduled',async t=>{
    const page=await pageFor(t);await entry(page,'class-1').getByRole('button',{name:'Remind me',exact:true}).click();
    await page.getByRole('status').filter({hasText:'No notification is scheduled'}).waitFor();assert.equal(await entry(page,'class-1').getByRole('button',{name:'Reminder on',exact:true}).getAttribute('aria-pressed'),'true');
    await page.reload();await entry(page,'class-1').getByRole('button',{name:'Reminder on',exact:true}).waitFor();
    assert.match(await page.evaluate(()=>localStorage.getItem('gsu_class_reminders:u-me')),/ENV 203/);
  });

  await t.test('personal deadlines stay out of the class timeline and day indicators',async t=>{
    const page=await pageFor(t);
    const friday=page.getByRole('tab',{name:/^Friday, 11/});
    assert.doesNotMatch(await friday.getAttribute('aria-label'),/has classes/);
    assert.equal(await friday.locator('.dt2').count(),0);
    await friday.click();
    await page.getByRole('heading',{name:'No classes on Friday',exact:true}).waitFor();
    assert.equal(await page.locator('.tl .ev').count(),0);
    await page.getByText('ENV 203 lab report due',{exact:true}).waitFor();
    assert.equal(await page.getByText('ENV 203 lab report due',{exact:true}).count(),1);
  });

  await t.test('personal save validates, retries real RPC failure, normalizes payload and refreshes the schedule',async t=>{
    const page=await pageFor(t),dialog=await open(page);await fill(dialog);await dialog.getByLabel('Course code',{exact:true}).fill('env 203');
    await dialog.getByLabel('Ends',{exact:true}).fill('08:00');await dialog.getByRole('button',{name:'Save',exact:true}).click();await dialog.getByRole('alert').filter({hasText:'End time must be after start time.'}).waitFor();assert.equal(state.scheduleWrites.length,0);
    await dialog.getByLabel('Ends',{exact:true}).fill('11:00');state.scheduleError='Injected schedule failure';await dialog.getByRole('button',{name:'Save',exact:true}).click();
    await dialog.getByRole('alert').filter({hasText:'Could not save to your schedule'}).waitFor();assert.equal(await dialog.getByLabel('Title',{exact:true}).inputValue(),'Evening revision');
    state.scheduleError=null;await dialog.getByRole('button',{name:'Save',exact:true}).click();await dialog.waitFor({state:'detached'});
    assert.equal(state.scheduleWrites.at(-1).body.p_course_code,'ENV 203');assert.equal(state.scheduleWrites.at(-1).body.p_date,'2026-12-10');await page.getByText('ENV 203 · Evening revision',{exact:true}).waitFor();
    assert.equal(await page.getByRole('button',{name:/^Edit /}).count(),0,'students cannot edit department entries');
  });

  await t.test('pending saves keep the sheet stable and cannot submit twice or discard into a new form',async t=>{
    const page=await pageFor(t),dialog=await open(page);await fill(dialog);state.scheduleDelayMs=1000;
    await dialog.getByRole('button',{name:'Save',exact:true}).click();await dialog.getByRole('status').filter({hasText:'Saving your entry'}).waitFor();
    assert.equal(await dialog.getByLabel('Title',{exact:true}).isDisabled(),true);assert.equal(await dialog.getByRole('button',{name:'Cancel',exact:true}).isDisabled(),true);
    await page.keyboard.press('Escape');assert.equal(await dialog.count(),1);assert.equal(await back(page),true);assert.equal(await dialog.count(),1);
    await dialog.waitFor({state:'detached'});assert.equal(state.scheduleWrites.length,1);
    await open(page);assert.equal(await sheet(page).getByLabel('Title',{exact:true}).inputValue(),'');
  });

  await t.test('staff scope selection, nested picker Escape and editing preserve the real write paths',async t=>{
    const page=await pageFor(t,{query:'?staff'}),dialog=await open(page);await fill(dialog,'Department revision');
    assert.equal(await dialog.getByRole('tab',{name:'Department',exact:true}).getAttribute('aria-selected'),'true');
    await dialog.getByRole('button',{name:'Department',exact:true}).click();await page.getByRole('dialog').last().getByRole('radio',{name:'Environmental Management',exact:true}).waitFor();await page.keyboard.press('Escape');assert.equal(await dialog.count(),1);
    await dialog.getByRole('button',{name:'Save',exact:true}).click();await dialog.waitFor({state:'detached'});assert.equal(state.scheduleWrites.at(-1).path,'/rest/v1/events');assert.equal(state.scheduleWrites.at(-1).body.department,'Environmental Management');
    await page.getByRole('button',{name:'Edit Practical fieldwork and laboratory preparation',exact:true}).click();const edit=page.getByRole('dialog',{name:'Edit entry',exact:true});await edit.getByLabel('Title',{exact:true}).fill('Updated practical');await edit.getByRole('button',{name:'Save',exact:true}).click();await edit.waitFor({state:'detached'});assert.equal(state.scheduleWrites.at(-1).method,'PATCH');assert.equal(state.scheduleWrites.at(-1).body.title,'Updated practical');
  });

  await t.test('a downgraded profile cannot submit a stale department composer',async t=>{
    const page=await pageFor(t,{query:'?staff'}),dialog=await open(page);await fill(dialog);await page.evaluate(()=>window.dispatchEvent(new Event('fixture:downgrade')));
    await dialog.getByRole('button',{name:'Save',exact:true}).click();await dialog.getByRole('alert').filter({hasText:'Your role cannot publish'}).waitFor();assert.equal(state.scheduleWrites.length,0);
  });

  await t.test('personal deletion supports cancel, visible failure and real retry',async t=>{
    const page=await pageFor(t);const row=entry(page,'personal:p1');await row.waitFor();await row.getByRole('button',{name:'Delete Library study block',exact:true}).click();await row.getByRole('button',{name:'Cancel delete',exact:true}).click();assert.equal(state.scheduleWrites.length,0);
    await row.getByRole('button',{name:'Delete Library study block',exact:true}).click();state.scheduleError='Injected delete failure';await row.getByRole('button',{name:'Confirm',exact:true}).click();await page.getByRole('alert').filter({hasText:'Could not remove that entry'}).waitFor();
    state.scheduleError=null;await row.getByRole('button',{name:'Confirm',exact:true}).click();await row.waitFor({state:'detached'});assert.equal(state.scheduleWrites.at(-1).body.p_id,'p1');
  });

  await t.test('unrelated rooms are not offered, and schedule errors retain retry',async t=>{
    const page=await pageFor(t,{query:'?no-class'});await entry(page,'class-1').waitFor();assert.equal(await page.getByRole('button',{name:'Class chat',exact:true}).count(),0);
    await page.goto(base+'/tests/fixtures/timetable.html?error');assert.equal(await page.getByText(/^No classes on /).count(),0);await page.getByRole('button',{name:'Try again',exact:true}).click();assert.equal(await page.getByRole('status',{name:'Navigation result'}).textContent(),'Retry schedule');
  });
  await t.test('calendar mode retains date selection and personal event types',async t=>{
    const page=await pageFor(t,{query:'?calendar'});await page.getByText('December 2026',{exact:true}).waitFor();
    await page.getByRole('gridcell',{name:/^Friday,? 11 December/}).click();
    await page.getByRole('button',{name:'Add to schedule',exact:true}).click();const dialog=sheet(page);
    assert.equal(await dialog.getByLabel('Date',{exact:true}).inputValue(),'2026-12-11');
    assert.equal(await dialog.getByRole('button',{name:'Event',exact:true}).getAttribute('aria-pressed'),'true');
    await dialog.getByRole('button',{name:'Exam',exact:true}).click();await fill(dialog,'Exam revision');await dialog.getByRole('button',{name:'Save',exact:true}).click();await dialog.waitFor({state:'detached'});
    assert.equal(state.scheduleWrites.at(-1).body.p_kind,'exam');await page.getByText('Exam revision',{exact:true}).waitFor();await shot(page,'calendar-personal-entry');
  });

  await t.test('department edit cancellation and author boundaries do not write',async t=>{
    const page=await pageFor(t,{query:'?staff'});await page.getByRole('tab',{name:/^Wednesday,/}).click();await entry(page,'other-author').waitFor();
    assert.equal(await page.getByRole('button',{name:'Edit Wednesday lecture',exact:true}).count(),0);
    assert.equal(await page.getByRole('button',{name:'Delete Wednesday lecture',exact:true}).count(),0);
    await page.getByRole('tab',{name:/^Thursday,/}).click();await page.getByRole('button',{name:'Edit Practical fieldwork and laboratory preparation',exact:true}).click();
    const edit=page.getByRole('dialog',{name:'Edit entry',exact:true});await edit.getByLabel('Title',{exact:true}).fill('Unsaved change');await edit.getByRole('button',{name:'Cancel',exact:true}).click();await edit.waitFor({state:'detached'});assert.equal(state.scheduleWrites.length,0);await entry(page,'class-1').getByText('ENV 203 · Practical fieldwork and laboratory preparation',{exact:true}).waitFor();
  });

  await t.test('device-calendar export produces a real ICS file without inventing an alarm',async t=>{
    const page=await pageFor(t);const download=page.waitForEvent('download');
    await entry(page,'class-1').getByRole('button',{name:'Add Practical fieldwork and laboratory preparation to device calendar (.ics)',exact:true}).click();
    const file=await download;assert.match(file.suggestedFilename(),/\.ics$/);
    const content=await readFile(await file.path(),'utf8');assert.match(content,/BEGIN:VCALENDAR/);assert.match(content,/DTSTART:20261210T090000/);assert.match(content,/DTEND:20261210T110000/);assert.match(content,/SUMMARY:ENV 203/);assert.doesNotMatch(content,/VALARM/);
    await page.evaluate(()=>{URL.createObjectURL=()=>{throw new Error('Injected export failure')}});
    await entry(page,'class-1').getByRole('button',{name:'Add Practical fieldwork and laboratory preparation to device calendar (.ics)',exact:true}).click();await page.getByRole('alert').filter({hasText:'Could not export this entry'}).waitFor();
  });

});
