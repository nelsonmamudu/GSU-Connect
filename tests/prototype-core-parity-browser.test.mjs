// Narrow, evidence-backed regression checks, not a full parity certificate.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chatsDouble} from './chats-list-fixture.mjs';
import {once} from 'node:events';
import {createServer as httpServer} from 'node:http';
import {createServer as viteServer} from 'vite';
import {chromium} from 'playwright-core';
async function launchApp(t, handler) {
  const auth = httpServer(handler);
  auth.listen(0, '127.0.0.1'); await once(auth, 'listening');
  t.after(() => auth.close());
  const server = await viteServer({
    cacheDir:'node_modules/.vite-parity-regression',
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(`http://127.0.0.1:${auth.address().port}`),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-only'),
    },
    server: {port: 0, host: '127.0.0.1', hmr: false},
    logLevel: 'error',
  });
  await server.listen(); t.after(() => server.close());
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
  t.after(() => browser.close());
  const page = await browser.newPage({viewport: {width: 360, height: 640}, reducedMotion:'reduce', serviceWorkers: 'block'});
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  return {page, base: `http://127.0.0.1:${server.httpServer.address().port}`};
}

async function signIn(page, base) {
  await page.goto(base);
  await page.getByRole('button', {name: 'Sign in'}).click();
  await page.getByLabel('Matric number or email').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();
  await page.getByRole('button', {name: 'Chats'}).first().click();
  await page.waitForTimeout(2200);
}



test('original A root geometry, literal wording and pinned-room navigation',async t=>{
 const {handler}=chatsDouble();
 const {page,base}=await launchApp(t,handler);
 await page.setViewportSize({width:393,height:852});
 await signIn(page,base);
 const nav=page.getByRole('navigation',{name:'Primary navigation',exact:true});
 const rect=await nav.boundingBox();
 assert.equal(rect.x,14);assert.equal(Math.round(rect.width),293);assert.equal(Math.round(rect.height),66);assert.equal(Math.round(rect.y),764);
 const room=page.getByRole('button',{name:/^Room: 200L/});
 await room.waitFor();
 assert.equal(Math.round((await room.boundingBox()).width),76);
 const avatar=await room.locator('span[aria-hidden=true]').first().boundingBox();
 assert.equal(Math.round(avatar.width),60);assert.equal(Math.round(avatar.height),60);
 await page.getByRole('button',{name:'Search chats, people, notices',exact:true}).waitFor();
 const rows=page.locator('button').filter({has:page.locator('span')}).filter({hasText:/The lab report template/});
 await rows.first().waitFor();
 await room.click();await page.locator('[data-chat-bubble="m1"]').waitFor();
 await page.getByRole('textbox',{name:'Message',exact:true}).waitFor();
 assert.equal(Math.round((await page.getByRole('textbox',{name:'Message',exact:true}).boundingBox()).height),44,'empty long-room placeholder never grows the composer');
 assert.equal(await page.getByRole('textbox',{name:'Message',exact:true}).getAttribute('placeholder'),'Message');
 await page.getByRole('button',{name:'Back to chats',exact:true}).click();
 await nav.getByRole('button',{name:'Explore',exact:true}).click();
 const search=page.getByRole('button',{name:'Search people, notices, files',exact:true});await search.waitFor();
 const title=page.getByRole('heading',{name:'Explore',exact:true});
 assert.equal(Math.round((await title.boundingBox()).x),20);
 // Hidden recovery nudge must not leave an empty padded slot between header
 // and content. This was the source of a 12px root-screen drift.
 const header=page.locator('header').filter({has:title});
 assert.ok(Math.abs((await search.boundingBox()).y-((await header.boundingBox()).y+(await header.boundingBox()).height))<1,'no blank recovery-nudge slot');
 const emptySlots=await page.locator('[class*="empty]:hidden"]').evaluateAll(es=>es.filter(e=>!e.children.length).map(e=>e.getBoundingClientRect().height));
 assert.ok(emptySlots.every(h=>h===0));
 const connect=page.locator('[data-dir-message]').first();await connect.waitFor();
 assert.match(await connect.getAttribute('aria-label'),/^Connect with /);
 const hit=await connect.evaluate(e=>{const r=e.getBoundingClientRect(),after=getComputedStyle(e,'::after');return {w:r.width,h:r.height,afterW:after.minWidth,afterH:after.minHeight};});
 assert.ok(hit.w>=44&&hit.h>=36);assert.equal(hit.afterW,'44px');assert.equal(hit.afterH,'44px');
 const segments=page.getByRole('tablist',{name:'Explore sections',exact:true});
 await segments.getByRole('tab',{name:'Rides',exact:true}).click();
 await page.waitForFunction(()=>{const t=document.querySelector('[aria-label=\"Explore sections\"]'),s=t?.querySelector('span[aria-hidden=\"true\"]');if(!t||!s)return false;const a=t.getBoundingClientRect(),b=s.getBoundingClientRect();return Math.abs(a.right-b.right-3)<0.5;});
 await nav.getByRole('button',{name:'Pulse',exact:true}).click();
 await page.getByRole('button',{name:/What's happening on campus\?/}).waitFor();
});
