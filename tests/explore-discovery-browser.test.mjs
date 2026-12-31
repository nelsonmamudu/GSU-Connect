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

// A late route answer after the page has closed (teardown) must not surface as an unhandled rejection.
const fulfillSafe=(route,options)=>route.fulfill(options).catch(()=>{});

test('Explore discovery, launch-safe previews, filters, Search and Create',async t=>{
  const {state,handler}=chatsDouble();
  const api=httpServer(handler);api.listen(0,'127.0.0.1');await once(api,'listening');t.after(()=>api.close());
  const server=await createServer({define:{
    'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(`http://127.0.0.1:${api.address().port}`),
    'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('fixture-only'),
  },server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
  await server.listen();t.after(()=>server.close());
  const base=`http://127.0.0.1:${server.httpServer.address().port}`;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});t.after(()=>browser.close());
  async function pageFor(t,{width=393,height=852,dark=false,xl=false,query='',switchesOff=true}={}){
    // Switches default to off in these fixtures, so the gated-off assertions below stay meaningful;
    // the on state has its own subtest. The app's own default is on (launch rule).
    state.featureFlags=switchesOff?{marketplace:false,rides_errands:false,live_rooms:false}:{};
    state.discoveryRequests=[];state.discoveryDmError=null;state.discoveryDmDelay=0;state.discoveryDmCount=0;
    const page=await browser.newPage({viewport:{width,height},colorScheme:dark?'dark':'light',reducedMotion:'reduce',serviceWorkers:'block'});
    page.setDefaultTimeout(10000);t.after(()=>page.close().catch(()=>{}));
    const errors=[];page.on('pageerror',e=>errors.push(e.message));t.after(()=>assert.deepEqual(errors,[]));
    await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
    await page.addInitScript(({dark,xl})=>{
      localStorage.setItem('gsu_theme',dark?'dark':'light');if(xl)localStorage.setItem('gsu_text_scale_v1','1.25');
      const apply=()=>{document.documentElement.classList.toggle('dark',dark);if(xl)document.documentElement.style.setProperty('--ts','1.25')};
      if(document.documentElement)apply();else document.addEventListener('DOMContentLoaded',apply,{once:true});
    },{dark,xl});
    await page.route('**/*',async route=>{
      const request=route.request(),url=new URL(request.url()),path=url.pathname;
      if(path.includes('/rest/v1/'))state.discoveryRequests.push(path);
      const send=(status,data)=>fulfillSafe(route,{status,json:data,headers:{'access-control-allow-origin':'*'}}).catch(()=>{});
      if(path.endsWith('/start_dm')){
        state.discoveryDmCount++;if(state.discoveryDmDelay)await new Promise(r=>setTimeout(r,state.discoveryDmDelay));
        return state.discoveryDmError?send(400,{message:state.discoveryDmError}):send(200,'00000000-0000-4000-8000-0000000000c3');
      }
      return route.fallback().catch(()=>{});
    });
    await page.clock.setFixedTime(new Date('2026-12-10T09:40:00Z'));
    await page.goto(base+'/tests/fixtures/explore-discovery.html'+query);
    return page;
  }
  async function shot(page,name){if(process.env.CAPTURE_DISCOVERY_DIR){await mkdir(process.env.CAPTURE_DISCOVERY_DIR,{recursive:true});await page.screenshot({path:`${process.env.CAPTURE_DISCOVERY_DIR}/${name}.png`,animations:'disabled'});}}
  const sections=page=>page.getByRole('tablist',{name:'Explore sections',exact:true});
  const create=page=>page.getByRole('dialog',{name:'Create',exact:true});
  const filters=page=>page.getByRole('dialog',{name:'Filters',exact:true});
  const search=page=>page.getByRole('searchbox',{name:'Search campus',exact:true});
  async function back(page){return page.evaluate(async()=> (await import('/src/lib/backButton.ts')).runBackHandlers());}
  async function noOverflow(page){assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'document fits the viewport');}
  function noDeferredRequests(){assert.deepEqual(state.discoveryRequests.filter(p=>/marketplace_listings|rides_errands/.test(p)),[],'deferred services stay silent');}
  async function openSearch(page){await page.getByRole('button',{name:'Search people, notices, files',exact:true}).click();await search(page).waitFor();}
  async function openProfile(page){await search(page).fill('CSC');await page.getByRole('region',{name:'People results'}).getByRole('button',{name:/Ibrahim Sani/}).click();await page.getByRole('button',{name:'Close contact info',exact:true}).waitFor();}

  for(const settings of [{width:393},{width:320,height:640,dark:true,xl:true},{width:1280}]){
    await t.test(`Explore and gated previews geometry ${JSON.stringify(settings)}`,async t=>{
      const page=await pageFor(t,settings);await sections(page).waitFor();await page.getByRole('button',{name:"Open Ibrahim Sani's profile",exact:true}).first().waitFor();await noOverflow(page);await shot(page,`explore-${settings.width}${settings.dark?'-dark-xl':''}`);
      assert.equal(await sections(page).getByRole('tab',{name:'Market',exact:true}).count(),0,'market tab is absent while the switch is off');
      assert.equal(await sections(page).getByRole('tab',{name:'Rides',exact:true}).count(),0,'rides tab is absent while the switch is off');
      assert.equal(await sections(page).getByRole('tab',{name:'People',exact:true}).getAttribute('aria-selected'),'true');
      assert.equal(await page.getByText(/coming soon/i).count(),0);
      assert.equal(await page.getByRole('button',{name:/Request ride|Buy now|Contact seller|Sell an item/}).count(),0);await noOverflow(page);noDeferredRequests();
    });
    await t.test(`Filters geometry and nested focus ${JSON.stringify(settings)}`,async t=>{
      const page=await pageFor(t,settings);const opener=page.getByRole('button',{name:'Faculty and role filters',exact:true});await opener.click();await filters(page).waitFor();await noOverflow(page);
      const bad=await filters(page).getByRole('button').evaluateAll(es=>es.filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();const after=getComputedStyle(e,'::after');const expanded=e.classList.contains('hit-44')&&after.position==='absolute';const w=expanded?Math.max(r.width,parseFloat(after.minWidth)||0):r.width;const h=expanded?Math.max(r.height,parseFloat(after.minHeight)||0):r.height;return {n:e.textContent,w,h}}).filter(r=>r.w<43.9||r.h<43.9));assert.deepEqual(bad,[]);
      await shot(page,`filters-${settings.width}${settings.dark?'-dark-xl':''}`);await page.keyboard.press('Escape');await filters(page).waitFor({state:'detached'});assert.equal(await opener.evaluate(e=>document.activeElement===e),true);
    });
    await t.test(`Create geometry and locked alert ${JSON.stringify(settings)}`,async t=>{
      const page=await pageFor(t,settings);await page.getByRole('button',{name:'Create',exact:true}).click();await create(page).waitFor();assert.equal(await create(page).getByRole('button',{name:'Sell an item',exact:true}).count(),0);assert.equal(await create(page).getByRole('button',{name:'Offer a ride',exact:true}).count(),0);await noOverflow(page);await shot(page,`create-${settings.width}${settings.dark?'-dark-xl':''}`);
      const notice=create(page).getByRole('button',{name:'Notice',exact:true});await notice.click({force:true});const alert=page.getByRole('alertdialog',{name:'Staff & class reps only',exact:true});await alert.waitFor();
      await alert.getByRole('button',{name:'OK',exact:true}).focus();await page.keyboard.press('Tab');assert.equal(await alert.evaluate(e=>e.contains(document.activeElement)),true);await page.keyboard.press('Escape');await alert.waitFor({state:'detached'});assert.equal(await create(page).count(),1);assert.equal(await notice.evaluate(e=>document.activeElement===e),true);
      await back(page);await create(page).waitFor({state:'detached'});
    });
    await t.test(`Search results geometry ${JSON.stringify(settings)}`,async t=>{
      const page=await pageFor(t,{...settings,query:'?screen=search&q=CSC'});for(const name of ['People results','Notice results','Post results','Library results'])await page.getByRole('region',{name,exact:true}).waitFor();
      await noOverflow(page);await shot(page,`search-${settings.width}${settings.dark?'-dark-xl':''}`);assert.equal(await page.getByText(/UG25\/SCI\/2210/).count(),0);
      for(const hidden of ['CSC private pending notice','CSC department-private post','CSC expired post','CSC anonymous whisper','CSC pending post','CSC pending material'])assert.equal(await page.getByText(hidden,{exact:true}).count(),0);
    });
  }

  await t.test('level-only and role filters signal activity, apply immediately, clear independently and reset',async t=>{
    const page=await pageFor(t);const opener=page.getByRole('button',{name:'Faculty and role filters',exact:true});await opener.click();await filters(page).getByRole('button',{name:'300L',exact:true}).click();await filters(page).getByRole('button',{name:'Show results',exact:true}).click();await filters(page).waitFor({state:'detached'});
    assert.equal(await opener.getAttribute('data-active-filters'),'true');await page.getByRole('button',{name:"Open Yusuf Adamu's profile",exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:"Open Ibrahim Sani's profile",exact:true}).count(),0);
    await page.getByRole('button',{name:'Clear level filter',exact:true}).click();await page.waitForFunction(e=>e.getAttribute('data-active-filters')==='false',await opener.elementHandle());assert.equal(await opener.getAttribute('data-active-filters'),'false');await opener.click();await filters(page).getByRole('button',{name:'Lecturers',exact:true}).click();await page.keyboard.press('Escape');await filters(page).waitFor({state:'detached'});assert.equal(await opener.getAttribute('data-active-filters'),'true');
    await page.getByRole('button',{name:'Clear role filter',exact:true}).click();await opener.click();await filters(page).getByRole('button',{name:'Law',exact:true}).click();await filters(page).getByRole('button',{name:'Reset',exact:true}).click();await filters(page).getByRole('button',{name:'Show results',exact:true}).click();await page.waitForFunction(e=>e.getAttribute('data-active-filters')==='false',await opener.elementHandle());assert.equal(await opener.getAttribute('data-active-filters'),'false');
  });

  await t.test('Lecturers excludes admin-only staff; Filters groups both admin roles with source labels',async t=>{
    const page=await pageFor(t,{query:'?admins'});const directory=page.getByRole('group',{name:'Directory sections'});
    await directory.getByRole('button',{name:'Lecturers',exact:true}).click();await page.getByRole('button',{name:"Open Dr. Emeka Okafor's profile",exact:true}).waitFor();
    assert.equal(await directory.getByRole('button',{name:'Lecturers',exact:true}).getAttribute('aria-pressed'),'true');
    for(const name of ['Dr. Grace Mshelia','Faculty Reviewer'])assert.equal(await page.getByRole('button',{name:`Open ${name}'s profile`,exact:true}).count(),0);
    await directory.getByRole('button',{name:'All',exact:true}).click();await page.getByRole('button',{name:'Faculty and role filters',exact:true}).click();
    for(const name of ['Students','Lecturers','Class reps','Admins'])await filters(page).getByRole('button',{name,exact:true}).waitFor();
    assert.equal(await filters(page).getByRole('button',{name:'Anyone',exact:true}).count(),0);
    await filters(page).getByRole('button',{name:'Admins',exact:true}).click();await filters(page).getByRole('button',{name:'Show results',exact:true}).click();
    for(const name of ['Dr. Grace Mshelia','Faculty Reviewer'])await page.getByRole('button',{name:`Open ${name}'s profile`,exact:true}).waitFor();
    assert.equal(await page.getByRole('button',{name:"Open Dr. Emeka Okafor's profile",exact:true}).count(),0);
    await page.getByRole('button',{name:'Clear role filter',exact:true}).click();await page.getByRole('button',{name:"Open Ibrahim Sani's profile",exact:true}).waitFor();
  });

  await t.test('zero-result combinations offer an escape hatch without changing study courses',async t=>{
    const page=await pageFor(t);await page.getByRole('button',{name:'Faculty and role filters',exact:true}).click();await filters(page).getByRole('button',{name:'Law',exact:true}).click();await filters(page).getByRole('button',{name:'300L',exact:true}).click();await filters(page).getByRole('button',{name:'Show results',exact:true}).click();await page.getByText('No matching members',{exact:true}).waitFor();await page.getByRole('button',{name:'Clear filters',exact:true}).click();await page.getByRole('button',{name:"Open Yusuf Adamu's profile",exact:true}).waitFor();
    await page.getByRole('button',{name:'Load more members',exact:true}).click();await page.getByRole('status',{name:'Fixture result'}).filter({hasText:'More directory members'}).waitFor();
  });

  await t.test('Market and Rides show on the launch default: the tabs and the Sell and Offer a ride tiles',async t=>{
    const page=await pageFor(t,{width:393,switchesOff:false});await sections(page).waitFor();
    assert.equal(await sections(page).getByRole('tab',{name:'Market',exact:true}).count(),1,'market tab shows when the switch is on');
    assert.equal(await sections(page).getByRole('tab',{name:'Rides',exact:true}).count(),1,'rides tab shows when the switch is on');
    await page.getByRole('button',{name:'Create',exact:true}).click();await create(page).waitFor();
    assert.equal(await create(page).getByRole('button',{name:'Sell an item',exact:true}).count(),1);
    assert.equal(await create(page).getByRole('button',{name:'Offer a ride',exact:true}).count(),1);
  });

  await t.test('Explore keyboard sections and Create remain launch safe with hidden switches off',async t=>{
    const page=await pageFor(t);
    // Wait for the switched-off segment list (People only) before keyboard navigation, so End lands on People.
    await page.waitForFunction(()=>document.querySelectorAll('[role=tablist][aria-label="Explore sections"] [role=tab]').length===1);
    await sections(page).getByRole('tab',{name:'People',exact:true}).focus();await page.keyboard.press('End');assert.equal(await sections(page).getByRole('tab',{name:'People',exact:true}).getAttribute('aria-selected'),'true');await page.keyboard.press('Home');
    await page.getByRole('button',{name:'Create',exact:true}).click();await create(page).waitFor();
    assert.equal(await create(page).getByRole('button',{name:'Sell an item',exact:true}).count(),0);
    assert.equal(await create(page).getByRole('button',{name:'Offer a ride',exact:true}).count(),0);
    assert.equal(await page.getByRole('status',{name:'Fixture result'}).count(),0);
    await back(page);await create(page).waitFor({state:'detached'});noDeferredRequests();
  });

  await t.test('Create staff alert Back and one-shot selection guard prevent double routing',async t=>{
    const page=await pageFor(t,{query:'?staff'});await page.getByRole('button',{name:'Create',exact:true}).click();const tile=create(page).getByRole('button',{name:'Notice',exact:true});assert.equal(await tile.getAttribute('aria-disabled'),null);
    await tile.evaluate(e=>{e.click();e.click()});await create(page).waitFor({state:'detached'});assert.equal(await page.getByRole('status',{name:'Fixture result'}).textContent(),'notice');assert.equal(await page.getByLabel('Create picks',{exact:true}).textContent(),'1');
    await page.getByRole('button',{name:'Create',exact:true}).click();await create(page).getByRole('button',{name:'Post',exact:true}).click();await create(page).waitFor({state:'detached'});assert.equal(await page.getByLabel('Create picks',{exact:true}).textContent(),'2');
  });

  await t.test('Search recents are normalized, remembered, deduped, clearable and account-local',async t=>{
    const page=await pageFor(t,{query:'?screen=search'});await search(page).fill('CSC');await search(page).press('Enter');await page.getByRole('button',{name:'Clear search',exact:true}).click();const recents=page.getByRole('region',{name:'Recent searches',exact:true});await recents.getByRole('button',{name:'CSC',exact:true}).click();await search(page).fill('csc');await search(page).press('Enter');await page.getByRole('button',{name:'Clear search',exact:true}).click();assert.equal(await recents.getByRole('button',{name:/^csc$/i}).count(),1);
    await page.reload();await recents.waitFor();await page.getByRole('button',{name:'Switch fixture account',exact:true}).click();await page.getByText('No recent searches',{exact:true}).waitFor();assert.equal(await recents.getByRole('button',{name:/^csc$/i}).count(),0);assert.equal(await recents.getByRole('button',{name:'Clear recent searches',exact:true}).isDisabled(),true);await recents.getByText('No recent searches',{exact:true}).waitFor();
    assert.match(await page.evaluate(()=>localStorage.getItem('gsu_search_recent_u-me')),/csc/);assert.equal(await page.evaluate(()=>localStorage.getItem('gsu_search_recent_u-other-account')),null);
  });

  await t.test('Search empty/no-results, result handoffs and Back preserve the directory underneath',async t=>{
    const page=await pageFor(t);await page.getByRole('group',{name:'Directory sections'}).getByRole('button',{name:'My dept',exact:true}).click();await openSearch(page);assert.equal(await page.getByRole('region',{name:'Campus highlights',exact:true}).count(),0);await search(page).fill('CSC');await page.getByRole('region',{name:'Notice results',exact:true}).getByRole('button',{name:/CSC 205 revision timetable/}).click();await page.getByRole('status',{name:'Fixture result'}).filter({hasText:'Notice notice-csc'}).waitFor();
    await search(page).fill('CSC');for(const [region,result] of [['Notice results','Notice notice-csc'],['Post results','Post post-csc']]){await page.getByRole('region',{name:region,exact:true}).getByRole('button').first().click();await page.getByRole('status',{name:'Fixture result'}).filter({hasText:result}).waitFor();}
    await page.getByRole('region',{name:'Library results',exact:true}).getByRole('button').first().click();
    const preview=page.getByRole('dialog').filter({hasText:'csc205-questions.txt'});await preview.waitFor();await preview.getByText('CSC 205 revision questions',{exact:true}).waitFor();
    await back(page);await preview.waitFor({state:'detached'});assert.equal(await search(page).inputValue(),'CSC');
    await search(page).fill('zzzznotfound');await page.getByRole('button',{name:'Clear search',exact:true}).last().click();assert.equal(await search(page).inputValue(),'');await page.getByRole('button',{name:'Back',exact:true}).click();assert.equal(await page.getByRole('group',{name:'Directory sections'}).getByRole('button',{name:'My dept',exact:true}).getAttribute('aria-pressed'),'true');
  });

  await t.test('Search does not silently hide loaded matches after the first five resources',async t=>{
    const page=await pageFor(t,{query:'?screen=search&many-files'});await search(page).fill('Loaded workbook');
    const results=page.getByRole('region',{name:'Library results',exact:true});assert.equal(await results.getByRole('button').count(),8);
    await results.getByRole('button',{name:/Loaded workbook 8/}).click();await page.getByRole('dialog',{name:'Preview workbook-8.txt',exact:true}).getByText('Workbook',{exact:true}).waitFor();
    await back(page);await search(page).waitFor();assert.equal(await results.getByRole('button').count(),8);
  });

  await t.test('Search opens the selected file, keeps query/focus on close and exposes missing or failed content',async t=>{
    const page=await pageFor(t,{query:'?screen=search&file-errors'});
    await page.route('**/fixture-broken-workbook.txt',r=>r.fulfill({status:503,body:'Synthetic preview failure'}));
    await search(page).fill('Unavailable workbook');await page.getByRole('region',{name:'Library results'}).getByRole('button',{name:/Unavailable workbook/}).click();
    const error=page.getByRole('alert').filter({hasText:'This file is unavailable.'});await error.waitFor();assert.equal(await page.getByRole('dialog').count(),0);
    await error.getByRole('button',{name:'Open Library',exact:true}).click();await page.getByRole('status',{name:'Fixture result'}).getByText('Library',{exact:true}).waitFor();
    await search(page).fill('Broken workbook');await error.waitFor({state:'detached'});
    const broken=page.getByRole('region',{name:'Library results'}).getByRole('button',{name:/Broken workbook/});await broken.click();
    const preview=page.getByRole('dialog',{name:'Preview broken-workbook.txt',exact:true});await preview.getByText('Could not load text file for preview. Please download to view.',{exact:true}).waitFor();
    await page.keyboard.press('Escape');await preview.waitFor({state:'detached'});assert.equal(await search(page).inputValue(),'Broken workbook');assert.equal(await broken.evaluate(e=>document.activeElement===e),true);
    await search(page).fill('CSC');await page.getByRole('region',{name:'Library results'}).getByRole('button',{name:/CSC 205 Past Questions/}).click();
    const actual=page.getByRole('dialog',{name:'Preview csc205-questions.txt',exact:true});await actual.getByText('CSC 205 revision questions',{exact:true}).waitFor();
    await actual.getByRole('button',{name:'Close preview',exact:true}).click();await actual.waitFor({state:'detached'});await search(page).waitFor();assert.equal(await search(page).inputValue(),'CSC');
  });

  await t.test('global Search uses the directory RPC, rejects stale responses, retries failure and reveals the actual resource',async t=>{
    const page=await pageFor(t,{query:'?screen=search'});const seen=[];let fail=false;
    await page.route('**/rpc/search_people',async route=>{
      const q=route.request().postDataJSON().q;seen.push(q);
      if(q==='remote')await new Promise(r=>setTimeout(r,550));
      if(fail)return fulfillSafe(route,{status:400,json:{message:'Synthetic directory failure'}}).catch(()=>{});
      return fulfillSafe(route,{status:200,json:[{id:'u-remote',full_name:q==='remote'?'Remote Scholar':'Another Scholar',department:'Remote Studies',level:'200',role:'student',photo_url:null}]});
    });
    assert.equal(await search(page).getAttribute('placeholder'),'Search people, notices, files, posts');
    await search(page).fill('remote');await page.getByRole('status').filter({hasText:'Searching campus directory…'}).waitFor();
    assert.equal(await page.getByText('No results for “remote”',{exact:true}).count(),0);
    await page.waitForResponse(r=>r.url().includes('search_people'));await page.getByRole('region',{name:'People results',exact:true}).getByRole('button',{name:/Remote Scholar/}).waitFor();
    await page.getByRole('region',{name:'People results',exact:true}).getByRole('button',{name:/Remote Scholar/}).click();await page.getByRole('dialog',{name:'Remote Scholar profile',exact:true}).waitFor();await page.keyboard.press('Escape');
    await search(page).fill('other');await page.getByRole('region',{name:'People results',exact:true}).getByRole('button',{name:/Another Scholar/}).waitFor();
    await search(page).fill('remote');await page.waitForRequest(r=>r.url().includes('search_people')&&r.postDataJSON().q==='remote');
    await search(page).fill('another');await page.getByRole('region',{name:'People results',exact:true}).getByRole('button',{name:/Another Scholar/}).waitFor();await page.waitForTimeout(650);
    assert.equal(await page.getByRole('button',{name:/Remote Scholar/}).count(),0,'old response must not replace newer results');
    fail=true;await search(page).fill('unavailable');await page.getByRole('alert').filter({hasText:'Campus directory search is unavailable'}).waitFor();
    assert.equal(await page.getByText('No results for “unavailable”',{exact:true}).count(),0,'failure is not an empty result');
    fail=false;await page.getByRole('button',{name:'Retry search',exact:true}).click();await page.getByRole('alert').filter({hasText:'Campus directory search is unavailable'}).waitFor({state:'detached'});
    await search(page).fill('r');await page.waitForTimeout(350);assert.equal(seen.includes('r'),false,'single characters remain local');
    await search(page).fill('remote');await page.waitForRequest(r=>r.url().includes('search_people')&&r.postDataJSON().q==='remote');await page.getByRole('button',{name:'Clear search',exact:true}).click();await page.waitForTimeout(650);
    assert.equal(await page.getByRole('region',{name:'People results',exact:true}).count(),0,'clear invalidates pending search');
    await page.getByRole('region',{name:'Trending on campus',exact:true}).getByText('Not enough campus posts yet to show topics. Topics appear here as students post.',{exact:true}).waitFor();
  });

  await t.test('minimal remote rows cannot erase a loaded course match and account switch invalidates delayed work',async t=>{
    const page=await pageFor(t,{query:'?screen=search'});
    await page.route('**/rpc/search_people',async route=>{
      const q=route.request().postDataJSON().q;
      if(q==='delayed')await new Promise(r=>setTimeout(r,700));
      return fulfillSafe(route,{status:200,json:q==='csc'?[{id:'u-ibrahim',full_name:'Ibrahim Sani',department:'Environmental Management',level:'200',role:'class_rep',photo_url:null}]:[{id:'u-old-search',full_name:'Delayed Scholar',department:'Science',level:'200',role:'student',photo_url:null}]});
    });
    await search(page).fill('CSC');await page.waitForResponse(r=>r.url().includes('search_people'));await page.getByRole('region',{name:'People results'}).getByRole('button',{name:/Ibrahim Sani/}).waitFor();
    await search(page).fill('delayed');await page.waitForRequest(r=>r.url().includes('search_people')&&r.postDataJSON().q==='delayed');
    await page.getByRole('button',{name:'Switch fixture account',exact:true}).click();await page.getByText('No recent searches',{exact:true}).waitFor();await page.waitForTimeout(850);
    assert.equal(await search(page).inputValue(),'');assert.equal(await page.getByRole('button',{name:/Delayed Scholar/}).count(),0);
  });

  await t.test('Search profile DM failure retries and cancelling a delayed DM cannot navigate later',async t=>{
    const page=await pageFor(t,{query:'?screen=search'});await openProfile(page);state.discoveryDmError='Synthetic DM failure';await page.getByRole('button',{name:'Message',exact:true}).click();await page.getByRole('alert').filter({hasText:'Synthetic DM failure'}).waitFor();
    state.discoveryDmError=null;state.discoveryDmDelay=700;await page.getByRole('button',{name:'Message',exact:true}).click();await page.getByRole('button',{name:'Close contact info',exact:true}).click();await page.waitForTimeout(900);assert.equal(await page.getByRole('status',{name:'Fixture result'}).count(),0);assert.equal(await search(page).inputValue(),'CSC');
    await openProfile(page);await page.getByRole('button',{name:'Message',exact:true}).click();await page.getByRole('status',{name:'Fixture result'}).filter({hasText:'DM '}).waitFor();assert.equal(state.discoveryDmCount,2,'the retry reuses the cached successful DM, not a second remote create');
  });

  await t.test('a dismissed DM completion cannot close a newly opened contact',async t=>{
    const page=await pageFor(t,{query:'?screen=search'});await openProfile(page);state.discoveryDmDelay=1000;await page.getByRole('button',{name:'Message',exact:true}).click();await page.getByRole('button',{name:'Close contact info',exact:true}).click();
    await search(page).fill('Fatima');await page.getByRole('region',{name:'People results'}).getByRole('button',{name:/Fatima Abdullahi/}).click();await page.getByRole('button',{name:'Close contact info',exact:true}).waitFor();await page.waitForTimeout(1200);
    assert.equal(await page.getByRole('button',{name:'Close contact info',exact:true}).count(),1);assert.equal(await page.getByRole('status',{name:'Fixture result'}).count(),0);await shot(page,'search-profile');
  });

  await t.test('inline remote People search exposes retry and ignores an old query response',{skip:'ExploreView redesign removed the inline People search field; directory RPC retry and stale-response behavior are covered by the global Search test above'},async t=>{
    const page=await pageFor(t,{query:'?inline'});let fail=true;await page.route('**/rpc/search_people',async route=>{if(fail)return fulfillSafe(route,{status:400,json:{message:'Synthetic search unavailable'}});const q=route.request().postDataJSON().q;if(q==='Ibrahim')await new Promise(r=>setTimeout(r,700));return fulfillSafe(route,{status:200,json:[]});});
    const input=page.getByRole('searchbox',{name:'Search people by name, department or course code',exact:true});await input.fill('Ibrahim');await page.getByRole('alert').filter({hasText:'Campus directory search is unavailable'}).waitFor();await shot(page,'directory-search-error');fail=false;await page.getByRole('button',{name:'Retry search',exact:true}).click();await input.fill('Fatima');await page.getByRole('button',{name:"Open Fatima Abdullahi's profile",exact:true}).waitFor();await page.waitForTimeout(900);assert.equal(await page.getByRole('button',{name:"Open Ibrahim Sani's profile",exact:true}).count(),0);assert.equal(await page.getByRole('alert').filter({hasText:'Campus directory search is unavailable'}).count(),0);
  });

  await t.test('every enabled Create tile emits its own action; both restricted tiles explain their lock',async t=>{
    const page=await pageFor(t,{query:'?staff'});
    const actions=[['Post','post'],['Moment','moment'],['Whisper','whisper'],['Poll','poll'],['New chat','chat'],['New group','group'],['Ask the class','ask-class'],['Share a file','upload'],['Event','event'],['Notice','notice'],['Class radar','radar']];
    for(const [label,key] of actions){await page.getByRole('button',{name:'Create',exact:true}).click();await create(page).getByRole('button',{name:label,exact:true}).click();await create(page).waitFor({state:'detached'});await page.getByRole('status',{name:'Fixture result'}).filter({hasText:new RegExp('^'+key+'$')}).waitFor();}
    assert.equal(await page.getByLabel('Create picks',{exact:true}).textContent(),String(actions.length));
    await page.goto(base+'/tests/fixtures/explore-discovery.html');await page.getByRole('button',{name:'Create',exact:true}).click();
    for(const label of ['Notice','Class radar']){const tile=create(page).getByRole('button',{name:label,exact:true});assert.equal(await tile.getAttribute('aria-disabled'),'true');await tile.focus();await page.keyboard.press('Enter');await page.getByRole('alertdialog').waitFor();await back(page);await page.getByRole('alertdialog').waitFor({state:'detached'});assert.equal(await create(page).count(),1);}
    assert.equal(await page.getByLabel('Create picks',{exact:true}).textContent(),'0');
  });

  await t.test('directory loading, error retry and empty state remain actionable',async t=>{
    const page=await pageFor(t,{query:'?error'});await page.getByText('Couldn’t load this right now',{exact:true}).waitFor();await page.getByText('Check your connection and try again.',{exact:true}).waitFor();await page.getByRole('button',{name:'Retry',exact:true}).click();await page.getByRole('status',{name:'Fixture result'}).filter({hasText:'Retry directory'}).waitFor();
    await page.goto(base+'/tests/fixtures/explore-discovery.html?empty');await page.getByText('No matching members',{exact:true}).waitFor();await page.getByRole('button',{name:'Clear filters',exact:true}).click();
    await page.goto(base+'/tests/fixtures/explore-discovery.html?loading');await page.getByRole('status',{name:'Loading campus directory…',exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:'Clear filters',exact:true}).count(),0);assert.equal(await page.getByText('No matching members',{exact:true}).count(),0);
  });

  await t.test('stored recents reject malformed values and cap query length; clear is persistent',async t=>{
    const page=await pageFor(t,{query:'?screen=search'});await page.evaluate(()=>localStorage.setItem('gsu_search_recent_u-me',JSON.stringify(['  CSC  ',7,'','csc','X'.repeat(400)])));await page.reload();
    const region=page.getByRole('region',{name:'Recent searches',exact:true});assert.equal(await region.getByRole('button',{name:'CSC',exact:true}).count(),1);await region.getByRole('button',{name:'X'.repeat(200),exact:true}).click();assert.equal((await search(page).inputValue()).length,200);
    await page.getByRole('button',{name:'Clear search',exact:true}).first().click();await page.getByRole('button',{name:'Clear recent searches',exact:true}).click();await page.reload();await page.getByText('No recent searches',{exact:true}).waitFor();assert.equal(await region.getByRole('button',{name:'CSC',exact:true}).count(),0);assert.equal(await region.getByRole('button',{name:/^X+$/}).count(),0);assert.equal(await page.evaluate(()=>localStorage.getItem('gsu_search_recent_u-me')),null);
  });

  async function signedIn(t,settings={}){
    const page=await pageFor(t,settings);// A first run lands on the launch intros; seed what a returning visitor has seen,
    // then follow the redesigned path: Get started → I already have an account → Sign in.
    await page.addInitScript(()=>{try{localStorage.setItem('gsu:launch-welcome-seen','1');localStorage.setItem('gsu:feed-setup',JSON.stringify({done:true,at:'2026-01-01T00:00:00.000Z',courses:[],interests:[],hostel:'',connections:[]}))}catch{}});
    await page.goto(base);await page.getByRole('button',{name:'I already have an account',exact:true}).click();await page.getByRole('button',{name:'Sign in',exact:true}).click();await page.locator('#idNumber').fill('UG25/QAT/9101');await page.locator('#password').fill('Campus123');await page.locator('form button[type=submit]').click();
    await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'Explore',exact:true}).click();await sections(page).waitFor();return page;
  }

  await t.test('signed-in shell Explore → Filters → Search → Back retains tab ownership',async t=>{
    const page=await signedIn(t);await page.getByRole('button',{name:'Faculty and role filters',exact:true}).click();await filters(page).getByRole('button',{name:'300L',exact:true}).click();await filters(page).getByRole('button',{name:/Show/}).click();await filters(page).waitFor({state:'detached'});
    await openSearch(page);await search(page).fill('CSC');await page.getByRole('region',{name:'People results',exact:true}).waitFor();await page.getByRole('button',{name:'Back',exact:true}).click();await sections(page).waitFor();assert.equal(await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'Explore',exact:true}).getAttribute('aria-current'),'page');await shot(page,'signed-shell-explore');noDeferredRequests();
  });

  await t.test('signed-in Create hides switched-off destinations and makes no deferred table fetches',async t=>{
    const page=await signedIn(t);await page.getByRole('button',{name:'Create',exact:true}).click();await create(page).waitFor();
    assert.equal(await create(page).getByRole('button',{name:'Sell an item',exact:true}).count(),0);
    assert.equal(await create(page).getByRole('button',{name:'Offer a ride',exact:true}).count(),0);
    await back(page);await create(page).waitFor({state:'detached'});
    assert.equal(await page.getByText(/coming soon/i).count(),0);
    await page.getByRole('button',{name:'Faculty and role filters',exact:true}).waitFor();noDeferredRequests();
  });
});
