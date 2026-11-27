// Run npm run test:signin with Playwright Chromium installed, or set CHROMIUM_PATH.
// The real form and SDK run in Chromium; the only Auth server is a local test double.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer as httpServer} from 'node:http';
import {once} from 'node:events';
import {chromium} from 'playwright-core';
import {createServer as viteServer} from 'vite';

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
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.getByText(/class conversations, trusted notices and study materials in one place/i).waitFor({state:'visible'});
  await page.getByRole('button', {name:'Sign in'}).click();

  const identifier = page.getByLabel('Matric number, staff ID or email');
  const pw = page.locator('#password');
  assert.equal(await identifier.getAttribute('placeholder'),'UG21/CS/1001 or you@gmail.com');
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
    await page.getByRole('alert').filter({hasText:'Incorrect Matric Number, Staff ID, or password.'}).waitFor();
    assert.equal(received.at(-1).email,authEmail,entered);
    assert.equal(received.at(-1).password,'123456',entered);
  }

  assert.deepEqual(resolved,cases.map(([entered])=>entered));
  assert.equal(received.length,cases.length);
  assert.equal(received.some(item=>item.email === 'verified@example.com'),false,'recovery email must never be sent directly to Auth');
});
