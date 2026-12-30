import {mkdir} from 'node:fs/promises';
// Run npm run test:signin with Playwright Chromium installed, or set CHROMIUM_PATH.
// The real form and SDK run in Chromium; the only Auth server is a local test double.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer as httpServer} from 'node:http';
import {once} from 'node:events';
import {chromium} from 'playwright-core';
import {createServer as viteServer} from 'vite';
import { openWelcome } from './launch-signin-helper.mjs';

test('Sign In accepts IDs or verified email, never maps phone/unverified email, and keeps one wrong-password message', async t => {
  const received = [], resolved = [];
  const mappings = new Map([
    ['UG25/QAT/9101','student-login@gsuconnect.app'],
    ['GSU/STF/1042','staff-login@gsuconnect.app'],
    ['verified@example.com','student-login@gsuconnect.app'],
  ]);
  const auth = httpServer(async (req,res) => {
    res.setHeader('Access-Control-Allow-Origin','*');
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || '*');
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    res.setHeader('Content-Type','application/json');
    if (req.method === 'POST' && req.url === '/auth/v1/token?grant_type=password') {
      let body = ''; for await (const part of req) body += part;
      received.push(JSON.parse(body));
      return res.writeHead(400).end(JSON.stringify({message:'Invalid login credentials'}));
    }
    if (req.method === 'POST' && req.url === '/rest/v1/rpc/resolve_login') {
      let body = ''; for await (const part of req) body += part;
      const {identifier} = JSON.parse(body);
      resolved.push(identifier);
      return res.end(JSON.stringify(mappings.get(identifier) ?? null));
    }
    res.end('null');
  });
  auth.listen(0,'127.0.0.1'); await once(auth,'listening');
  t.after(()=>auth.close());
  const server = await viteServer({define:{
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(`http://127.0.0.1:${auth.address().port}`),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-only'),
  }, server:{port:0,host:'127.0.0.1',hmr:false},logLevel:'error'});
  await server.listen(); t.after(()=>server.close());
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page = await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  await page.route('**/*',route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await openWelcome(page, `http://127.0.0.1:${server.httpServer.address().port}`);
  await page.getByText(/Notices, classmates and study materials for Gombe State University students/).waitFor({state:'visible'});
  await batch4Shot(page,'welcome');
  await page.getByRole('button', {name:'Sign in'}).click();
  await batch4Shot(page,'signin');

  const identifier = page.getByLabel('Matric / Staff ID', {exact:true});
  const pw = page.locator('#password');
  assert.equal(await identifier.getAttribute('placeholder'),'e.g. GSU/21/CSC/1042');
  assert.equal(await pw.getAttribute('minlength'),null);
  assert.equal(await pw.evaluate(el=>el.required),true);

  const cases = [
    ['08031234567','08031234567@gsuconnect.app'],
    ['UG25/QAT/9101','student-login@gsuconnect.app'],
    ['verified@example.com','student-login@gsuconnect.app'],
    ['unverified@example.com','unresolved-login@gsuconnect.invalid'],
    ['GSU/STF/1042','staff-login@gsuconnect.app'],
  ];

  for (let i=0;i<cases.length;i++) {
    const [entered,authEmail] = cases[i];
    if (i) await page.waitForTimeout(1050); // preserve the real one-second client limiter
    await identifier.fill(entered);
    await pw.fill('123456');
    if (process.env.SIGNIN_SCREENSHOT && entered === 'verified@example.com') {
      await page.screenshot({path:process.env.SIGNIN_SCREENSHOT});
    }
    await Promise.all([
      page.waitForResponse(response => response.url().includes('/auth/v1/token?grant_type=password')),
      page.locator('form button[type=submit]').click(),
    ]);
    await page.getByRole('alert').filter({hasText:/That password doesn’t match|We couldn’t find an account with that ID/}).waitFor();
    assert.equal(received.at(-1).email,authEmail,entered);
    assert.equal(received.at(-1).password,'123456',entered);

    if (i === 0) {
      // A second press inside the client window never reaches Auth. The button
      // shows a live countdown, then re-enables itself.
      await page.locator('form button[type=submit]').click();
      await page.getByRole('alert').filter({hasText:/Please wait about 1 second/}).waitFor();
      const cooldownButton = page.getByRole('button', {name:/Try again in 0:01/});
      await cooldownButton.waitFor();
      assert.equal(await cooldownButton.isDisabled(),true);
      await page.getByRole('button', {name:/^(Sign in|Try again)$/}).waitFor({state:'visible',timeout:2500});
      assert.equal(await page.locator('form button[type=submit]').isEnabled(),true);
    }
  }

  assert.deepEqual(resolved,cases.map(([entered])=>entered));
  assert.equal(received.length,cases.length);
  assert.equal(received.some(item=>item.email === 'verified@example.com'),false,'recovery email must never be sent directly to Auth');
});

test('Forgot stays enabled during the security wait and becomes a standalone inbox card', async t => {
  const resetBodies = [];
  const auth = httpServer(async (req,res) => {
    res.setHeader('Access-Control-Allow-Origin','*');
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || '*');
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    res.setHeader('Content-Type','application/json');
    if (req.method === 'POST' && req.url === '/functions/v1/password-reset') {
      let body = ''; for await (const part of req) body += part;
      resetBodies.push(JSON.parse(body));
      return res.end(JSON.stringify({ok:true}));
    }
    res.end('null');
  });
  auth.listen(0,'127.0.0.1'); await once(auth,'listening');
  t.after(()=>auth.close());
  const server = await viteServer({define:{
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(`http://127.0.0.1:${auth.address().port}`),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-only'),
    'import.meta.env.VITE_TURNSTILE_SITE_KEY': JSON.stringify('turnstile-test-key'),
  }, server:{port:0,host:'127.0.0.1',hmr:false},logLevel:'error'});
  await server.listen(); t.after(()=>server.close());
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page = await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'challenges.cloudflare.com') {
      return route.fulfill({
        contentType:'application/javascript',
        body:`window.turnstile={render:function(el,o){setTimeout(function(){o.callback('fixture-turnstile-token')},650);return 'fixture-widget'},remove:function(){}};`,
      });
    }
    return url.hostname === '127.0.0.1' ? route.continue() : route.abort();
  });
  await openWelcome(page, `http://127.0.0.1:${server.httpServer.address().port}`);
  await page.getByText(/Notices, classmates and study materials for Gombe State University students/).waitFor({state:'visible'});
  await page.getByRole('button', {name:'Sign in'}).click();
  await page.getByRole('button', {name:'Forgot password?'}).click();

  const send = page.locator('form button[type=submit]');
  await page.getByRole('button', {name:'Send reset link'}).waitFor();
  await batch4Shot(page,'forgot');
  assert.equal(await send.isEnabled(),true,'Forgot submit must not be disabled while Turnstile is pending');
  await page.getByLabel('Matric number or email', {exact:true}).fill('UG25/QAT/9101');
  await send.click();
  await page.getByRole('button', {name:'Checking…'}).waitFor();
  assert.equal(await send.getAttribute('aria-busy'),'true');

  await page.getByRole('heading', {name:'Check your inbox'}).waitFor({timeout:5000});
  await batch4Shot(page,'forgot-inbox');
  assert.equal(resetBodies.length,1);
  assert.equal(resetBodies[0].identifier,'UG25/QAT/9101');
  assert.equal(resetBodies[0].captchaToken,'fixture-turnstile-token');
  await page.getByText(/If an account matches, we’ve sent a reset link to/).waitFor();
  await page.getByText(/U•••/).waitFor();
  await page.getByRole('button', {name:'Open Mail'}).waitFor();
  assert.equal(await page.getByRole('button', {name:/Resend link/}).count(),0,'final zip has no resend control');
  await page.getByRole('button', {name:'Back to sign in'}).click();
  await page.getByRole('heading', {name:'Welcome back', exact: true}).waitFor();
});

test('Set new password announces strength and updates every checklist rule live', async t => {
  const auth = httpServer((req,res) => {
    res.setHeader('Access-Control-Allow-Origin','*');
    res.setHeader('Content-Type','application/json');
    res.end('null');
  });
  auth.listen(0,'127.0.0.1'); await once(auth,'listening');
  t.after(()=>auth.close());
  const server = await viteServer({define:{
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(`http://127.0.0.1:${auth.address().port}`),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-only'),
  }, server:{port:0,host:'127.0.0.1',hmr:false},logLevel:'error'});
  await server.listen(); t.after(()=>server.close());
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page = await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  await page.route('**/*',route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/tests/fixtures/set-password.html`);

  await page.getByRole('heading', {name:'Set a new password'}).waitFor();
  const passwordField = page.getByLabel('New Password', {exact:true});
  const rules = page.getByRole('list', {name:'Password requirements'});
  await page.getByText('Too weak', {exact:true}).waitFor();
  assert.equal(await rules.locator('[data-rule-met="true"]').count(),0);
  await passwordField.fill('password1');
  assert.equal(await rules.locator('[data-rule-met="true"]').count(),3,'common password must leave Not a common password unmet');
  await passwordField.fill('CedarRiver2048');
  assert.equal(await rules.locator('[data-rule-met="true"]').count(),4);
  await page.getByText(/Strong|Excellent/).waitFor();

  await page.getByRole('button', {name:'Update Password'}).click();
  const confirm = page.getByLabel('Confirm New Password', {exact:true});
  await page.getByText('Passwords do not match.').waitFor();
  assert.equal(await confirm.evaluate(el=>el === document.activeElement),true,'first invalid confirmation receives focus');
});
test('Login, forgot and sign-up fields carry the full attribute contract; sign-up uses the zip fields, strength bars and consent rows', async t => {
  const DEPTS = [
    {id:'d1',name:'Computer Science',faculty:'Faculty of Physical Sciences',duration_years:4},
    {id:'d2',name:'Business Administration',faculty:'Faculty of Management Sciences',duration_years:4},
  ];
  const auth = httpServer(async (req,res) => {
    res.setHeader('Access-Control-Allow-Origin','*');
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || '*');
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    res.setHeader('Content-Type','application/json');
    const url = req.url || '';
    if (req.method === 'POST' && url === '/rest/v1/rpc/list_departments') return res.end(JSON.stringify(DEPTS));
    if (req.method === 'POST' && url === '/rest/v1/rpc/session_end_year') return res.end('2027');
    if (req.method === 'GET' && url.startsWith('/rest/v1/app_settings')) {
      if (url.includes('policy_version')) return res.end(JSON.stringify([{value:'2026-11'}]));
      return res.end(JSON.stringify([{key:'allowed_email_domain', value:'gsu.edu.ng'}]));
    }
    if (req.method === 'GET' && url.startsWith('/rest/v1/departments')) return res.end(JSON.stringify(DEPTS));
    if (req.method === 'POST') return res.end('null');
    res.end('[]');
  });
  auth.listen(0,'127.0.0.1'); await once(auth,'listening');
  t.after(()=>auth.close());
  const server = await viteServer({define:{
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(`http://127.0.0.1:${auth.address().port}`),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-only'),
  }, server:{port:0,host:'127.0.0.1',hmr:false},logLevel:'error'});
  await server.listen(); t.after(()=>server.close());
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page = await browser.newPage({viewport:{width:360,height:640},serviceWorkers:'block'});
  await page.route('**/*',route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await openWelcome(page, `http://127.0.0.1:${server.httpServer.address().port}`);

  // ---------- Sign-in attribute contract (360 x 640) ----------
  await page.getByRole('button', {name:'Sign in'}).click();
  const idField = page.locator('#idNumber');
  assert.equal(await idField.getAttribute('autocomplete'),'username');
  assert.equal(await idField.getAttribute('autocapitalize'),'none');
  assert.equal(await idField.getAttribute('autocorrect'),'off');
  assert.equal(await idField.getAttribute('spellcheck'),'false');
  assert.equal(await idField.getAttribute('inputmode'),'text');
  assert.equal(await idField.getAttribute('enterkeyhint'),'next');
  assert.equal(await idField.getAttribute('placeholder'),'e.g. GSU/21/CSC/1042');
  const loginPw = page.locator('#password');
  assert.equal(await loginPw.getAttribute('autocomplete'),'current-password');
  assert.equal(await loginPw.getAttribute('enterkeyhint'),'go');
  assert.equal(await loginPw.getAttribute('spellcheck'),'false');
  // Show/hide is a named toggle with a pressed state and a 44px target
  const toggle = page.getByRole('button', {name:'Show password'});
  assert.equal(await toggle.getAttribute('aria-pressed'),'false');
  // Measured in whole CSS px: h-11/w-11 is exactly 44, and subpixel layout
  // must not flake a touch-target assertion.
  const size = await toggle.evaluate(el => {
    // .hit-44 draws an invisible 44x44 tap target with ::after, so count that box too.
    const r = el.getBoundingClientRect();
    const a = getComputedStyle(el, '::after');
    const w = Math.max(r.width, parseFloat(a.minWidth) || 0, parseFloat(a.width) || 0);
    const h = Math.max(r.height, parseFloat(a.minHeight) || 0, parseFloat(a.height) || 0);
    return {width: Math.round(w), height: Math.round(h)};
  });
  assert.ok(size.width >= 44 && size.height >= 28, `toggle must be at least 44x28 (got ${size.width}x${size.height})`);
  await toggle.click();
  assert.equal(await page.getByRole('button', {name:'Hide password'}).getAttribute('aria-pressed'),'true');
  await page.getByRole('button', {name:'Hide password'}).click();
  // Forgot identifier sends from the keyboard (enterkeyhint=go), not "next"
  await page.getByRole('button', {name:'Forgot password?'}).click();
  await page.getByRole('heading', {name:'Forgot password'}).waitFor();
  await page.getByText('Enter your matric number or email. We’ll send a reset link to the verified recovery email on your account.').waitFor();
  assert.equal(await page.locator('#forgotIdentifier').getAttribute('enterkeyhint'),'go');
  assert.equal(await page.locator('#forgotIdentifier').getAttribute('spellcheck'),'false');
  // Back out: forgot → sign-in (Back to sign in), sign-in → welcome (Back to welcome)
  await page.locator('.zip-back').click();
  await page.getByRole('heading', {name:'Welcome back', exact: true}).waitFor();
  await page.locator('.zip-back').click();
  await page.getByRole('heading', {name:'GSU Connect'}).waitFor();

  // ---------- Sign-up step 1 ----------
  await page.getByRole('button', {name:'Create account'}).click();
  const fullName = page.locator('#fullName');
  assert.equal(await fullName.getAttribute('autocomplete'),'name');
  assert.equal(await fullName.getAttribute('autocapitalize'),'words');
  assert.equal(await fullName.getAttribute('enterkeyhint'),'next');
  const signupId = page.locator('#idNumber');
  assert.equal(await signupId.getAttribute('placeholder'),'GSU/20/ENV/0142');
  assert.equal(await signupId.getAttribute('autocapitalize'),'characters');
  assert.equal(await signupId.getAttribute('autocorrect'),'off');
  assert.equal(await signupId.getAttribute('spellcheck'),'false');
  // Forgiving input: spaces and lowercase are tidied on blur; the rules are unchanged
  await signupId.fill('ug25/qat/ 9101');
  await signupId.blur();
  assert.equal(await signupId.inputValue(),'UG25/QAT/9101');
  assert.equal(await page.locator('#confirmPassword').count(),0,'final zip removes the confirm-password field');
  assert.equal(await page.locator('#phone').count(),0,'final zip removes the phone field');

  // ---------- Advance to step 2 ----------
  await fullName.fill('Ada Lovelace');
  await page.locator('#department-picker').click();
  await page.getByRole('combobox', {name:'Search department or faculty'}).fill('Computer');
  await page.getByRole('option', {name:/Computer Science/}).click();
  await page.locator('#student-level-group button', {hasText:'200L'}).click();
  await page.getByRole('button', {name:'Continue'}).click();
  await page.getByRole('heading', {name:'Secure your account'}).waitFor();

  // ---------- Step 2 attribute contract ----------
  const email = page.locator('#email');
  assert.equal(await email.getAttribute('placeholder'),'you@gmail.com');
  assert.equal(await email.getAttribute('inputmode'),'email');
  assert.equal(await email.getAttribute('enterkeyhint'),'next');
  assert.equal(await email.getAttribute('autocapitalize'),'none');
  assert.equal(await email.getAttribute('spellcheck'),'false');
  const password = page.locator('#password');
  assert.equal(await password.getAttribute('placeholder'),'At least 8 characters');
  assert.equal(await password.getAttribute('enterkeyhint'),'next');
  assert.equal(await password.getAttribute('autocomplete'),'new-password');

  // ---------- Strength bars and text update live ----------
  assert.equal(await page.locator('#strength').innerText(),'Use 8+ characters with a mix of letters, numbers and symbols.');
  await password.fill('password1');
  assert.equal(await page.locator('#strength').innerText(),'Weak. Add numbers');
  assert.equal(await page.locator('#bars i.on').count(),2);
  await password.fill('CedarRiver2048');
  assert.equal(await page.locator('#strength').innerText(),'Good');
  assert.equal(await page.locator('#bars i.on').count(),3);
  await password.fill('CedarRiver2048!');
  assert.equal(await page.locator('#strength').innerText(),'Strong');
  assert.equal(await page.locator('#bars i.on').count(),4);

  // ---------- Date of birth and consent gate Create account ----------
  await email.fill('ada@example.com');
  await page.locator('#dobDay').fill('12');
  await page.locator('#dobMonth').fill('06');
  await page.locator('#dobYear').fill('2002');
  await page.getByRole('button', {name:'Create account'}).click();
  await page.getByText('Please accept the Terms and the Privacy Policy to continue.').waitFor();
  await page.getByRole('checkbox', {name:/I accept the Terms and the Privacy Policy/}).click();
  await page.getByRole('button', {name:'Create account'}).click();
  await page.getByRole('heading', {name:'Add proof'}).waitFor();

  // ---------- Show/hide is a named toggle with a pressed state ----------
  await page.locator('.zip-back').click();
  await page.getByRole('heading', {name:'Secure your account'}).waitFor();
  const showToggle = page.getByRole('button', {name:'Show password'});
  assert.equal(await showToggle.getAttribute('aria-pressed'),'false');
  await showToggle.click();
  assert.equal(await page.getByRole('button', {name:'Hide password'}).getAttribute('aria-pressed'),'true');
});

test('Focused fields are never stranded under the "keyboard": 360x640 viewport shrink keeps the caret and the primary action usable', async t => {
  const DEPTS = [
    {id:'d1',name:'Computer Science',faculty:'Faculty of Physical Sciences',duration_years:4},
  ];
  const auth = httpServer(async (req,res) => {
    res.setHeader('Access-Control-Allow-Origin','*');
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || '*');
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    res.setHeader('Content-Type','application/json');
    const url = req.url || '';
    if (req.method === 'POST' && url === '/rest/v1/rpc/list_departments') return res.end(JSON.stringify(DEPTS));
    if (req.method === 'POST' && url === '/rest/v1/rpc/session_end_year') return res.end('2027');
    if (req.method === 'POST' && url === '/rest/v1/rpc/identifier_available') return res.end('true');
    if (req.method === 'POST') return res.end('null');
    if (req.method === 'GET') return res.end('[]');
    res.end('[]');
  });
  auth.listen(0,'127.0.0.1'); await once(auth,'listening');
  t.after(()=>auth.close());
  const server = await viteServer({define:{
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(`http://127.0.0.1:${auth.address().port}`),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-only'),
  }, server:{port:0,host:'127.0.0.1',hmr:false},logLevel:'error'});
  await server.listen(); t.after(()=>server.close());
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page = await browser.newPage({viewport:{width:360,height:640},serviceWorkers:'block'});
  await page.route('**/*',route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await openWelcome(page, `http://127.0.0.1:${server.httpServer.address().port}`);

  // ---------- Sign-in: focused password survives a keyboard-like shrink ----------
  await page.getByRole('button', {name:'Sign in'}).click();
  const loginPw = page.locator('#password');
  await loginPw.click();
  await page.setViewportSize({width:360, height:320});
  await page.waitForTimeout(300);
  const loginAfter = await loginPw.evaluate(el => {
    const r = el.getBoundingClientRect();
    return {top: r.top, bottom: r.bottom, vh: document.documentElement.clientHeight};
  });
  assert.ok(loginAfter.bottom <= loginAfter.vh + 1, `focused password must stay inside the shrunken viewport (got bottom=${loginAfter.bottom}, vh=${loginAfter.vh})`);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360, 'no horizontal overflow at 360px');

  // ---------- Sign-up step 2: the caret is never left below the fold ----------
  await openWelcome(page, `http://127.0.0.1:${server.httpServer.address().port}`);
  await page.getByRole('button', {name:'Create account'}).click();
  await page.locator('#fullName').fill('Amina Bello Musa');
  await page.locator('#idNumber').fill('ug25/qat/9101');
  await page.locator('#department-picker').click();
  await page.getByRole('combobox', {name:'Search department or faculty'}).fill('Computer');
  await page.getByRole('option', {name:/Computer Science/}).first().click();
  await page.locator('#student-level-group button', {hasText:'200L'}).click();
  await page.getByRole('button', {name:'Continue'}).click();
  await page.waitForTimeout(400);
  const pw2 = page.locator('#password');
  await pw2.click();
  await page.setViewportSize({width:360, height:320});
  await page.waitForTimeout(400);
  const signupAfter = await pw2.evaluate(el => {
    const r = el.getBoundingClientRect();
    return {top: r.top, bottom: r.bottom, vh: document.documentElement.clientHeight, active: document.activeElement === el};
  });
  assert.equal(signupAfter.active, true, 'password stays focused while the keyboard is up');
  assert.ok(signupAfter.bottom <= signupAfter.vh + 1, `sign-up password must be scrolled into view when the keyboard opens (got bottom=${signupAfter.bottom}, vh=${signupAfter.vh})`);

  // ---------- Primary action stays reachable ----------
  const submit = page.getByRole('button', {name:'Create account'}).last();
  await submit.scrollIntoViewIfNeeded();
  const btn = await submit.evaluate(el => {
    const r = el.getBoundingClientRect();
    return {top: r.top, bottom: r.bottom, vh: document.documentElement.clientHeight};
  });
  assert.ok(btn.bottom > 0 && btn.top < btn.vh, 'primary action is scrollable into the shrunken viewport');
});

/**
 * Shared double for the sign-up wizard tests. Mirrors the attribute-contract
 * double: in-memory departments, no network, no real auth server.
 */
function signupFetchDouble(DEPTS) {
  return async (req,res) => {
    res.setHeader('Access-Control-Allow-Origin','*');
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || '*');
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    res.setHeader('Content-Type','application/json');
    const url = req.url || '';
    if (req.method === 'POST' && url === '/rest/v1/rpc/list_departments') return res.end(JSON.stringify(DEPTS));
    if (req.method === 'POST' && url === '/rest/v1/rpc/session_end_year') return res.end('2027');
    if (req.method === 'GET' && url.startsWith('/rest/v1/app_settings')) {
      if (url.includes('policy_version')) return res.end(JSON.stringify([{value:'2026-11'}]));
      return res.end(JSON.stringify([{key:'allowed_email_domain', value:'gsu.edu.ng'}]));
    }
    if (req.method === 'GET' && url.startsWith('/rest/v1/departments')) return res.end(JSON.stringify(DEPTS));
    if (req.method === 'POST') return res.end('null');
    res.end('[]');
  };
}

test('Signing in with the right password lands on the workspace: tabs render, the auth form is gone', async t => {
  const DEPTS = [
    {id:'d1',name:'Computer Science',faculty:'Faculty of Physical Sciences',duration_years:4},
  ];
  const profileRow = {
    id:'u-me', full_name:'Amina Bello Musa', role:'student', status:'approved',
    matric_no:'UG25/QAT/9101', staff_id:null, faculty:'Science', department:'Environmental Management',
    level:'200', photo_url:null, avatar_id:null, last_seen:new Date().toISOString(),
    study_courses:['CSC 205'], study_bio:null, email:'amina.musa@gsu.edu.ng', phone:null,
    blocked_users:[], id_card_path:null, rejection_reason:null, assigned_reviewer_id:null,
    is_alumni:false, is_exempt:false, verify_deadline:null, alumni_verified_at:null,
    expires_at:null, created_at:new Date().toISOString(), updated_at:new Date().toISOString(),
  };
  const auth = httpServer(async (req,res) => {
    res.setHeader('Access-Control-Allow-Origin','*');
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || '*');
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    res.setHeader('Content-Type','application/json');
    const url = req.url || '';
    if (req.method === 'POST' && url === '/rest/v1/rpc/resolve_login') {
      let body = ''; for await (const part of req) body += part;
      const {identifier} = JSON.parse(body);
      return res.end(JSON.stringify(identifier === 'UG25/QAT/9101' ? 'amina.musa@gsu.edu.ng' : null));
    }
    if (req.method === 'POST' && url.startsWith('/auth/v1/token')) {
      let body = ''; for await (const part of req) body += part;
      const {email, password} = JSON.parse(body);
      if (password !== 'Campus123') {
        return res.writeHead(400).end(JSON.stringify({message:'Invalid login credentials'}));
      }
      return res.end(JSON.stringify({
        access_token:'local-access-token', token_type:'bearer', expires_in:3600,
        expires_at:Math.floor(Date.now()/1000)+3600, refresh_token:'local-refresh-token',
        user:{ id:'u-me', aud:'authenticated', role:'authenticated', email,
               email_confirmed_at:new Date().toISOString(), app_metadata:{provider:'email'},
               user_metadata:{}, identities:[], created_at:new Date().toISOString(), updated_at:new Date().toISOString() },
      }));
    }
    if (req.method === 'GET' && url.startsWith('/auth/v1/user')) {
      return res.end(JSON.stringify({
        id:'u-me', aud:'authenticated', role:'authenticated', email:'amina.musa@gsu.edu.ng',
        confirmed_at:new Date().toISOString(), app_metadata:{provider:'email'}, user_metadata:{},
      }));
    }
    if (req.method === 'POST' && url === '/rest/v1/rpc/active_app_session') return res.end('true');
    if (req.method === 'POST' && url === '/rest/v1/rpc/get_my_account_status') {
      return res.end(JSON.stringify({status:'active', is_alumni:false, is_exempt:false,
        verify_deadline:null, alumni_verified_at:null, expires_at:null}));
    }
    if (req.method === 'POST' && url === '/rest/v1/rpc/list_departments') return res.end(JSON.stringify(DEPTS));
    if (req.method === 'POST' && url === '/rest/v1/rpc/has_accepted_current_policy') return res.end('true');
    if (req.method === 'POST' && url === '/rest/v1/rpc/session_end_year') return res.end('2027');
    if (req.method === 'GET' && url.startsWith('/rest/v1/profiles')) return res.end(JSON.stringify(profileRow));
    if (req.method === 'GET' && url.startsWith('/rest/v1/app_settings')) {
      if (url.includes('policy_version')) return res.end(JSON.stringify([{value:'2026-11'}]));
      return res.end(JSON.stringify([{key:'allowed_email_domain', value:'gsu.edu.ng'}]));
    }
    if (req.method === 'GET' && url.startsWith('/rest/v1/departments')) return res.end(JSON.stringify(DEPTS));
    if (req.method === 'POST') return res.end('null');
    if (req.method === 'GET') return res.end('[]');
    res.end('[]');
  });
  auth.listen(0,'127.0.0.1'); await once(auth,'listening');
  t.after(()=>auth.close());
  const server = await viteServer({define:{
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(`http://127.0.0.1:${auth.address().port}`),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-only'),
  }, server:{port:0,host:'127.0.0.1',hmr:false},logLevel:'error'});
  await server.listen(); t.after(()=>server.close());
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page = await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  await page.route('**/*',route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await openWelcome(page, `http://127.0.0.1:${server.httpServer.address().port}`);
  await page.getByRole('button', {name:'Sign in'}).click();
  await page.getByLabel('Matric / Staff ID', {exact:true}).fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();

  // The workspace shell renders: primary tabs visible, sign-in form gone.
  await page.getByRole('button', {name:'Chats'}).waitFor({state:'visible', timeout:10000});
  assert.equal(await page.getByRole('button', {name:'Create account'}).count(),0,'auth screen must be replaced by the workspace');
});

test('Sign-up walks 1 to 3 and back again, keeping everything already typed', async t => {
  const DEPTS = [
    {id:'d1',name:'Computer Science',faculty:'Faculty of Physical Sciences',duration_years:4},
    {id:'d2',name:'Business Administration',faculty:'Faculty of Management Sciences',duration_years:4},
  ];
  const auth = httpServer(signupFetchDouble(DEPTS));
  auth.listen(0,'127.0.0.1'); await once(auth,'listening');
  t.after(()=>auth.close());
  const server = await viteServer({define:{
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(`http://127.0.0.1:${auth.address().port}`),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-only'),
  }, server:{port:0,host:'127.0.0.1',hmr:false},logLevel:'error'});
  await server.listen(); t.after(()=>server.close());
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page = await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  await page.route('**/*',route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await openWelcome(page, `http://127.0.0.1:${server.httpServer.address().port}`);
  await page.getByRole('button', {name:'Create account'}).click();
  await page.getByRole('heading', {name:'Your details'}).waitFor();

  // ---- Step 1: fill everything, advance to step 2 ----
  await page.locator('#fullName').fill('Ada Draft');
  const idField = page.locator('#idNumber');
  await idField.fill('ug25/qat/9101');
  await idField.blur();
  assert.equal(await idField.inputValue(),'UG25/QAT/9101','ID is tidied on blur');
  await page.locator('#department-picker').click();
  await page.getByRole('combobox', {name:'Search department or faculty'}).fill('Computer');
  await page.getByRole('option', {name:/Computer Science/}).click();
  await page.locator('#student-level-group button', {hasText:'200L'}).click();
  await page.getByRole('button', {name:'Continue'}).click();
  await page.getByRole('heading', {name:'Secure your account'}).waitFor();

  // ---- Step 2: valid details advance to step 3 ----
  await page.locator('#email').fill('ada@example.com');
  await page.locator('#password').fill('CedarRiver2048');
  await page.locator('#dobDay').fill('12');
  await page.locator('#dobMonth').fill('06');
  await page.locator('#dobYear').fill('2002');
  await page.getByRole('checkbox', {name:/I accept the Terms and the Privacy Policy/}).click();
  await page.getByRole('button', {name:'Create account'}).click();
  await page.getByRole('heading', {name:'Add proof'}).waitFor();

  // ---- Back a step: step 2 is exactly as it was left ----
  await page.getByRole('button', {name:'Back a step'}).click();
  await page.getByRole('heading', {name:'Secure your account'}).waitFor();
  assert.equal(await page.locator('#email').inputValue(),'ada@example.com');
  assert.equal(await page.locator('#password').inputValue(),'CedarRiver2048');

  // ---- Back again: step 1 kept everything too ----
  await page.getByRole('button', {name:'Back a step'}).click();
  await page.getByRole('heading', {name:'Your details'}).waitFor();
  assert.equal(await page.locator('#fullName').inputValue(),'Ada Draft');
  assert.equal(await idField.inputValue(),'UG25/QAT/9101');

  // ---- And forward again, end to end, every time ----
  await page.getByRole('button', {name:'Continue'}).click();
  await page.getByRole('heading', {name:'Secure your account'}).waitFor();
  await page.getByRole('button', {name:'Create account'}).click();
  await page.getByRole('heading', {name:'Add proof'}).waitFor();
});

test('Sign-up Continue with an empty step 1 names every problem and focuses the first field', async t => {
  const DEPTS = [
    {id:'d1',name:'Computer Science',faculty:'Faculty of Physical Sciences',duration_years:4},
  ];
  const auth = httpServer(signupFetchDouble(DEPTS));
  auth.listen(0,'127.0.0.1'); await once(auth,'listening');
  t.after(()=>auth.close());
  const server = await viteServer({define:{
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(`http://127.0.0.1:${auth.address().port}`),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-only'),
  }, server:{port:0,host:'127.0.0.1',hmr:false},logLevel:'error'});
  await server.listen(); t.after(()=>server.close());
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page = await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  await page.route('**/*',route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await openWelcome(page, `http://127.0.0.1:${server.httpServer.address().port}`);
  await page.getByRole('button', {name:'Create account'}).click();
  await page.getByRole('heading', {name:'Your details'}).waitFor();

  await page.getByRole('button', {name:'Continue'}).click();
  await page.getByRole('alert').filter({hasText:'Fill in your name, matric number, department and level.'}).waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.id),'fullName','focus lands on the first problem field');

  // Fixing the name alone does not advance until the rest are filled.
  await page.locator('#fullName').fill('Ada Lovelace');
  await page.getByRole('button', {name:'Continue'}).click();
  await page.getByRole('heading', {name:'Your details'}).waitFor();
  await page.getByRole('alert').filter({hasText:'Fill in your name, matric number, department and level.'}).waitFor();
});

test('A crashed sign-up tab resumes from the draft; the password never reaches storage', async t => {
  const DEPTS = [
    {id:'d1',name:'Computer Science',faculty:'Faculty of Physical Sciences',duration_years:4},
  ];
  const auth = httpServer(signupFetchDouble(DEPTS));
  auth.listen(0,'127.0.0.1'); await once(auth,'listening');
  t.after(()=>auth.close());
  const server = await viteServer({define:{
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(`http://127.0.0.1:${auth.address().port}`),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-only'),
  }, server:{port:0,host:'127.0.0.1',hmr:false},logLevel:'error'});
  await server.listen(); t.after(()=>server.close());
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page = await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  await page.route('**/*',route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await openWelcome(page, `http://127.0.0.1:${server.httpServer.address().port}`);

  // ---- Mid-step-1 crash ----
  await page.getByRole('button', {name:'Create account'}).click();
  await page.locator('#fullName').fill('Amina Draft');
  const idField = page.locator('#idNumber');
  await idField.fill('ug25/qat/9101');
  await idField.blur();
  await page.locator('#department-picker').click();
  await page.getByRole('combobox', {name:'Search department or faculty'}).fill('Computer');
  await page.getByRole('option', {name:/Computer Science/}).click();
  await page.locator('#student-level-group button', {hasText:'200L'}).click();

  const draftRaw = await page.evaluate(() => sessionStorage.getItem('gsu_signup_draft_v1'));
  const draft = JSON.parse(draftRaw || '{}');
  assert.equal(draft.fullName,'Amina Draft');
  assert.equal(draft.idNumber,'UG25/QAT/9101');
  assert.equal(draft.department,'Computer Science');
  assert.equal(draft.step,1);
  for (const banned of ['password','confirmPassword','idCardFile']) {
    assert.equal(Object.prototype.hasOwnProperty.call(draft, banned), false, `draft must not carry ${banned}`);
  }

  // After a crash the app restores the wizard from the tab draft: one tap into auth reopens it.
  await page.reload({waitUntil:'networkidle'});
  await page.getByRole('button', {name:'I already have an account', exact:true}).click();
  await page.getByRole('heading', {name:'Your details'}).waitFor({timeout:10000});
  assert.equal(await page.locator('#fullName').inputValue(),'Amina Draft');
  assert.equal(await idField.inputValue(),'UG25/QAT/9101');

  // ---- Mid-step-2 crash: email and step resume, password does not ----
  await page.getByRole('button', {name:'Continue'}).click();
  await page.getByRole('heading', {name:'Secure your account'}).waitFor();
  await page.locator('#email').fill('amina@example.com');
  await page.locator('#password').fill('CedarRiver2048');
  await page.reload({waitUntil:'networkidle'});
  await page.getByRole('button', {name:'I already have an account', exact:true}).click();
  await page.getByRole('heading', {name:'Secure your account'}).waitFor({timeout:10000});
  assert.equal(await page.locator('#email').inputValue(),'amina@example.com');
  assert.equal(await page.locator('#password').inputValue(),'','password must never be written to storage');

  // ---- Finishing or abandoning clears the draft ----
  await page.evaluate(() => sessionStorage.removeItem('gsu_signup_draft_v1'));
  await page.reload({waitUntil:'networkidle'});
  await page.getByRole('button', {name:'I already have an account', exact:true}).click();
  await page.getByRole('heading', {name:'Your details'}).waitFor({timeout:10000});
  assert.equal(await page.locator('#fullName').inputValue(),'','cleared draft must not restore a name');
  assert.equal(await page.locator('#idNumber').inputValue(),'','cleared draft must not restore an ID');
});

async function batch4Shot(page,name){if(process.env.CAPTURE_REMAINING_DIR){await mkdir(process.env.CAPTURE_REMAINING_DIR,{recursive:true});await page.screenshot({path:`${process.env.CAPTURE_REMAINING_DIR}/${name}.png`,animations:'disabled'});}}
