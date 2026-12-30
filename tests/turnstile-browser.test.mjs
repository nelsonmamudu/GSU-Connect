// Uses a clearly labelled widget stand-in and local HTTP mocks, not live credentials.
import {mkdir} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {createServer} from 'vite';
import { openWelcome } from './launch-signin-helper.mjs';

test('direct Auth never waits on a client-only challenge; server-verified reset still retries and sends its token',async t=>{
  const server=await createServer({define:{'import.meta.env.VITE_TURNSTILE_SITE_KEY':'"fixture"','import.meta.env.VITE_SUPABASE_URL':'"http://auth.invalid"','import.meta.env.VITE_SUPABASE_ANON_KEY':'"fixture"'},server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
  await server.listen();t.after(()=>server.close());
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  let loads=0;const calls=[];
  await page.route('**/*',async route=>{
    const req=route.request(), url=new URL(req.url());
    if(url.hostname==='127.0.0.1')return route.continue();
    if(url.hostname==='challenges.cloudflare.com'){
      if(++loads===1)return route.abort();
      return route.fulfill({contentType:'application/javascript',body:`let n=0;window.turnstile={render(el,opts){const id=String(++n);el.dataset.testwidget=id;el.style.cssText='max-width:150px;border:1px solid #888;padding:12px;border-radius:4px';el.textContent='Security check · test widget';if(opts['before-interactive-callback'])opts['before-interactive-callback']();opts.callback('test-token-'+id);return id;},remove(){}};`});
    }
    if(url.hostname==='auth.invalid'){
      if(req.method()==='POST')calls.push({path:url.pathname,data:req.postDataJSON()});
      if(url.pathname==='/auth/v1/signup')return route.fulfill({status:400,json:{message:'test signup refused'}});
      if(url.pathname==='/auth/v1/token')return route.fulfill({status:400,json:{message:'Invalid login credentials'}});
      if(url.pathname==='/rest/v1/rpc/identifier_available')return route.fulfill({json:true});
      return route.fulfill({json:url.pathname.endsWith('password-reset')?{ok:true}:null});
    }
    return route.abort();
  });
  await openWelcome(page, `http://127.0.0.1:${server.httpServer.address().port}`);
  await page.getByText(/Notices, classmates and study materials for Gombe State University students/).waitFor();
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await page.locator('#idNumber').fill('qa@example.test');await page.locator('#password').fill('1234567');
  await page.getByRole('heading',{name:'Welcome back',exact:true}).waitFor();
  await page.locator('form button[type=submit]').click();// The redesigned login names the failing half under its field (Door Book ch.02), not a banner.
  await page.getByText('We couldn’t find an account with that ID. Check it, or create one.',{exact:true}).waitFor();
  const loginCall=calls.find(c=>c.path==='/auth/v1/token');
  assert.equal(loginCall.data.gotrue_meta_security?.captcha_token,undefined);
  assert.equal(loads,0,'direct sign-in must not depend on the Cloudflare script');
  await page.evaluate(()=>document.documentElement.classList.add('dark'));
  await page.locator('.zip-back').click();
  await page.getByRole('button',{name:'Create account',exact:true}).first().click();
  // Account type is asked on step 1, above the name, so it is chosen first.
  await page.getByRole('button',{name:'Staff',exact:true}).click();
  await page.locator('#fullName').fill('QA Tester'); await page.locator('#idNumber').fill('STAFF/QA/01');
  await page.locator('#department-picker').click(); await page.getByRole('button',{name:/Other \(Type/}).click();
  await page.getByPlaceholder(/Enter your department name/).fill('Registry');
  await page.locator('#student-level-group button',{hasText:'200L'}).click();
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  await page.locator('#email').fill('qa@example.test');
  await page.locator('#password').fill('Fixture1234');
  // Step 2: date of birth and the Terms/Privacy consent are required.
  await page.locator('#dobDay').fill('12');
  await page.locator('#dobMonth').fill('06');
  await page.locator('#dobYear').fill('2002');
  await page.getByRole('checkbox', {name:/I accept the Terms and the Privacy Policy/}).click();
  await page.getByRole('button', {name:'Create account',exact:true}).click();
  await page.getByRole('heading',{name:'Add proof'}).waitFor();
  await page.locator('form button[type=submit]').click();
  await page.getByRole('alert').waitFor();
  assert.equal(calls.find(c=>c.path==='/auth/v1/signup').data.gotrue_meta_security?.captcha_token,undefined);
  assert.equal(loads,0,'direct sign-up must not depend on the Cloudflare script');
  // Return to a clean sign-in screen, then open the forgot-password flow.
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.getByRole('button',{name:'I already have an account',exact:true}).click();
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await page.getByRole('button',{name:/Forgot password\?/}).click();
  await page.getByRole('heading',{name:'Forgot password',exact:true}).waitFor();
  await page.getByRole('button',{name:'try again',exact:true}).click();
  const widget=page.locator('[data-testwidget]');
  const capture=async name=>{if(process.env.TURNSTILE_SCREENSHOTS)await mkdir('qa-screenshots',{recursive:true});await widget.waitFor();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=390),true);await widget.scrollIntoViewIfNeeded();if(process.env.TURNSTILE_SCREENSHOTS)await page.screenshot({path:`qa-screenshots/batch3c-${name}.png`});};
  await capture('forgot');const last=await widget.getAttribute('data-testwidget');
  await page.locator('#forgotIdentifier').fill('qa@example.test');await page.getByRole('button',{name:'Send reset link'}).click();await page.getByText('Check your inbox',{exact:true}).waitFor();
  assert.equal(calls.find(c=>c.path.endsWith('password-reset')).data.captchaToken,'test-token-'+last);
});
