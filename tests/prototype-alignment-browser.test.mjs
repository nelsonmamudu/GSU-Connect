// Production-view regression tests for the prototype-fidelity pass.
// CHROMIUM_PATH=/path/to/chromium npm run test:prototype-alignment
import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer as createHttpServer} from 'node:http';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {chatsDouble} from './chats-list-fixture.mjs';
import { openSignInRoom } from './launch-signin-helper.mjs';

if (!process.env.CHROMIUM_PATH) throw new Error('CHROMIUM_PATH is required for prototype alignment tests.');

test('prototype fidelity: real feed, Library and Chats controls', async t => {
  const {handler} = chatsDouble();
  const api = createHttpServer(handler);
  api.listen(0, '127.0.0.1'); await once(api, 'listening');
  t.after(() => api.close());
  const server = await createServer({
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(`http://127.0.0.1:${api.address().port}`),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('fixture-only'),
    },
    server: {host:'127.0.0.1',port:0,hmr:false}, logLevel:'error',
  });
  await server.listen(); t.after(() => server.close());
  const base = `http://127.0.0.1:${server.httpServer.address().port}`;
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(() => browser.close());

  async function pageFor(t, {width=393,dark=false,xl=false}={}) {
    const page = await browser.newPage({viewport:{width,height:852},serviceWorkers:'block',colorScheme:dark?'dark':'light',reducedMotion:'reduce'});
    t.after(() => page.close());
    await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
    await page.addInitScript(({dark,xl})=>{
      localStorage.setItem('gsu_theme',dark?'dark':'light');
      if (xl) localStorage.setItem('gsu_text_scale_v1','1.25');
      const apply=()=>{
        document.documentElement.classList.toggle('dark',dark);
        if (xl) {
          document.documentElement.style.setProperty('--ts','1.25');
          document.documentElement.dataset.textScale='xl';
        }
      };
      if (document.documentElement) apply();
      else document.addEventListener('DOMContentLoaded',apply,{once:true});
    },{dark,xl});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    t.after(()=>assert.deepEqual(errors,[],'no uncaught UI errors'));
    return page;
  }
  async function noPageOverflow(page) {
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth + 1),true,'no page-wide horizontal overflow');
  }
  // The shell eases its gutter in on first paint. Measure only after the layout
  // has been identical for three frames, or the entry transition makes geometry flaky.
  async function settleLayout(page) {
    await page.evaluate(async () => {
      const main = document.querySelector('main');
      if (!main) return;
      const read = () => { const r = main.getBoundingClientRect(); return `${r.x}:${r.width}`; };
      let last = read();
      let same = 0;
      const start = performance.now();
      while (same < 3 && performance.now() - start < 2000) {
        await new Promise(r => requestAnimationFrame(r));
        const now = read();
        same = now === last ? same + 1 : 0;
        last = now;
      }
    });
  }

  for (const settings of [{width:320},{width:393},{width:393,dark:true},{width:320,xl:true},{width:1280}]) {
    await t.test(`Pulse rows at ${JSON.stringify(settings)}`,async t=>{
      const page = await pageFor(t,settings);
      await page.goto(base+'/tests/fixtures/prototype-alignment.html');
      await page.locator('[data-pulse-post]').first().waitFor();
      await settleLayout(page);
      assert.equal(await page.evaluate(()=>document.documentElement.classList.contains('dark')),Boolean(settings.dark));
      if(settings.xl) assert.equal(await page.evaluate(()=>document.documentElement.style.getPropertyValue('--ts')),'1.25');
      const geometry = await page.locator('[data-pulse-post]').evaluateAll(es=>es.map(e=>{
        const r=e.getBoundingClientRect(), c=getComputedStyle(e);
        return {x:r.x,right:r.right,top:r.top,bottom:r.bottom,radius:c.borderRadius,shadow:c.boxShadow,border:parseFloat(c.borderBottomWidth)};
      }));
      assert.equal(geometry.length,2);
      for (const row of geometry) {
        assert.equal(row.radius,'0px'); assert.equal(row.shadow,'none'); assert.ok(row.border>0);
      }
      assert.ok(Math.abs(geometry[0].bottom-geometry[1].top)<1,'adjacent posts have no inter-card gap');
      const main = await page.locator('main').boundingBox();
      assert.ok(Math.abs(geometry[0].x-main.x)<1,'timeline bleeds through the content gutter');
      const inset = await page.getByTestId('official-insert').boundingBox();
      assert.ok(inset.x>=geometry[0].x+15,'official notice stays inset');
      await noPageOverflow(page);
      await page.getByRole('button',{name:'Open post by Ibrahim Sani'}).click();
      assert.equal(await page.getByRole('status',{name:'Opened post'}).textContent(),'row-1');
      // Whispers are intentionally a different surface, not flattened by a global CSS rule.
      await page.getByRole('navigation',{name:'Fixture screens'}).getByRole('button',{name:'whispers'}).click();
      const whisper = page.locator('article').first();
      assert.notEqual(await whisper.evaluate(e=>getComputedStyle(e).borderRadius),'0px');
    });
  }

  await t.test('Library categories, My courses, search, empty state and upload composer work',async t=>{
    const page = await pageFor(t,{width:393});
    await page.goto(base+'/tests/fixtures/prototype-alignment.html');
    await page.getByRole('navigation',{name:'Fixture screens'}).getByRole('button',{name:'library'}).click();
    await page.getByText('ENV 203 Lab Manual',{exact:true}).waitFor();
    await page.getByText('CSC 205 Past Questions',{exact:true}).waitFor();

    await page.getByRole('switch',{name:'My courses only',exact:true}).click();
    assert.equal(await page.getByText('CSC 205 Past Questions',{exact:true}).count(),0);
    await page.getByRole('switch',{name:'My courses only',exact:true}).click();
    await page.getByText('CSC 205 Past Questions',{exact:true}).waitFor();

    await page.getByRole('button',{name:'Handouts',exact:true}).click();
    await page.getByText('ENV 203 Lab Manual',{exact:true}).waitFor();
    assert.equal(await page.getByText('CSC 205 Past Questions',{exact:true}).count(),0);
    await page.getByRole('button',{name:'Notes',exact:true}).click();
    await page.getByRole('heading',{name:'No files match',exact:true}).waitFor();
    await page.getByRole('button',{name:'All',exact:true}).click();
    await page.getByText('ENV 203 Lab Manual',{exact:true}).waitFor();

    await page.getByRole('searchbox',{name:'Search academic resources'}).fill('CSC 205');
    await page.getByRole('button',{name:'Clear resource search'}).waitFor();
    assert.equal(await page.getByText('ENV 203 Lab Manual',{exact:true}).count(),0);
    await page.getByRole('button',{name:'Clear resource search'}).click();
    await page.getByText('ENV 203 Lab Manual',{exact:true}).waitFor();

    await page.getByRole('searchbox',{name:'Search academic resources'}).fill('no matching file');
    await page.getByRole('heading',{name:'No files match',exact:true}).waitFor();
    await page.locator('.lib-empty').getByRole('button',{name:'Upload material',exact:true}).click();
    await page.getByRole('dialog',{name:'Share a file',exact:true}).waitFor();
    await page.getByRole('dialog').getByRole('button',{name:'Cancel',exact:true}).click();
    await page.getByRole('dialog',{name:'Share a file',exact:true}).waitFor({state:'detached'});
    await noPageOverflow(page);
  });

  for (const settings of [{width:320},{width:393,dark:true},{width:320,xl:true},{width:1280}]) {
    await t.test(`Chats filter strip at ${JSON.stringify(settings)}`,async t=>{
      const page=await pageFor(t,settings);
      await openSignInRoom(page, base);
      await page.locator('#idNumber').fill('UG25/QAT/9101');
      await page.locator('#password').fill('Campus123');
      await page.locator('form button[type=submit]').click();
      await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'Chats',exact:true}).click();
      const strip=page.getByRole('tablist',{name:'Filter conversations'});
      await strip.waitFor();
      const boxes=await strip.getByRole('tab').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();const after=getComputedStyle(e,'::after');const expanded=e.classList.contains('hit-44')&&after.position==='absolute';const w=expanded?Math.max(r.width,parseFloat(after.minWidth)||0):r.width;const h=expanded?Math.max(r.height,parseFloat(after.minHeight)||0):r.height;return{y:r.y,h,w}}));
      assert.ok(boxes.length>=5);
      assert.ok(boxes.every(r=>Math.abs(r.y-boxes[0].y)<1),'all filters stay on one row');
      assert.ok(boxes.every(r=>r.h>=44&&r.w>=44),'real targets stay at least 44px');
      const all=strip.getByRole('tab',{name:'All',exact:true});
      await all.focus(); await page.keyboard.press('End');
      const last=strip.getByRole('tab').last();
      assert.equal(await last.getAttribute('aria-selected'),'true');
      const visible=await last.evaluate(e=>{const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return r.left>=p.left-1&&r.right<=p.right+1});
      assert.equal(visible,true,'keyboard focus scrolls the last chip into view');
      await page.keyboard.press('Home');
      assert.equal(await all.getAttribute('aria-selected'),'true');
      await page.keyboard.press('ArrowRight');
      assert.equal(await strip.getByRole('tab',{name:/Unread/}).getAttribute('aria-selected'),'true');
      await noPageOverflow(page);
    });
  }
});
