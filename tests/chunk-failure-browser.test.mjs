// Chunk-load failure, end to end in the browser: the recovery path a phone on a
// stale deploy (or offline) actually takes. Driven through the real sign-in flow
// with a local double for Supabase; Chromium required (CHROMIUM_PATH).
//
// The unit tests in tests/lazy-chunk.test.ts pin the reload-vs-throw policy as
// data. This test pins the wiring: a failed lazy import reaches the app's
// error boundary, the boundary offers Reload App, and reloading recovers.
//
// Run with: npm run test:chunk-failure
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer as httpServer} from 'node:http';
import {once} from 'node:events';
import {chromium} from 'playwright-core';
import {createServer as viteServer} from 'vite';

if (!process.env.CHROMIUM_PATH) {
  throw new Error('CHROMIUM_PATH is not set: the chunk-failure browser tests need a Chromium binary.');
}

const DEPTS = [
  {id: 'd1', name: 'Computer Science', faculty: 'Faculty of Physical Sciences', duration_years: 4},
  {id: 'd2', name: 'Environmental Management', faculty: 'Science', duration_years: 4},
];

const iso = () => new Date().toISOString();
const approvedProfile = () => ({
  id: 'u-me', full_name: 'Amina Bello Musa', role: 'student', status: 'approved',
  matric_no: 'UG25/QAT/9101', staff_id: null, faculty: 'Science', department: 'Environmental Management',
  level: '200', photo_url: null, avatar_id: null, last_seen: iso(), study_courses: ['ENV 203'],
  study_bio: null, email: 'amina.musa@gsu.edu.ng', phone: null, blocked_users: [], id_card_path: null,
  rejection_reason: null, assigned_reviewer_id: null, is_alumni: false, is_exempt: false,
  verify_deadline: null, alumni_verified_at: null, expires_at: null,
  created_at: iso(), updated_at: iso(),
});

/** Minimal double: approved account, active status, empty lists everywhere. */
function workspaceDouble() {
  const handler = async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || '*');
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    res.setHeader('Content-Type', 'application/json');
    const url = req.url || '';
    const body = req.method === 'POST' || req.method === 'PATCH'
      ? await (async () => { let b = ''; for await (const part of req) b += part; return b; })()
      : '';
    if (req.method === 'POST' && url === '/rest/v1/rpc/resolve_login') {
      const {identifier} = JSON.parse(body || '{}');
      return res.end(JSON.stringify(identifier === 'UG25/QAT/9101' ? 'amina.musa@gsu.edu.ng' : null));
    }
    if (req.method === 'POST' && url.startsWith('/auth/v1/token')) {
      const {email, password} = JSON.parse(body || '{}');
      if (password !== 'Campus123') {
        return res.writeHead(400).end(JSON.stringify({message: 'Invalid login credentials'}));
      }
      return res.end(JSON.stringify({
        access_token: 'local-access-token', token_type: 'bearer', expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'local-refresh-token',
        user: { id: 'u-me', aud: 'authenticated', role: 'authenticated', email,
                email_confirmed_at: iso(), app_metadata: {provider: 'email'}, user_metadata: {},
                identities: [], created_at: iso(), updated_at: iso() },
      }));
    }
    if (req.method === 'GET' && url.startsWith('/auth/v1/user')) {
      return res.end(JSON.stringify({
        id: 'u-me', aud: 'authenticated', role: 'authenticated', email: 'amina.musa@gsu.edu.ng',
        confirmed_at: iso(), app_metadata: {provider: 'email'}, user_metadata: {},
      }));
    }
    if (req.method === 'POST' && url.startsWith('/auth/v1/logout')) return res.writeHead(204).end();
    if (req.method === 'POST' && url === '/rest/v1/rpc/get_my_account_status') {
      return res.end(JSON.stringify({ status: 'active', is_alumni: false, is_exempt: false, verify_deadline: null, alumni_verified_at: null, expires_at: null }));
    }
    if (req.method === 'POST' && url === '/rest/v1/rpc/active_app_session') return res.end('true');
    if (req.method === 'POST' && url === '/rest/v1/rpc/check_own_entry') return res.end(JSON.stringify(approvedProfile()));
    if (req.method === 'POST' && url === '/rest/v1/rpc/list_departments') return res.end(JSON.stringify(DEPTS));
    if (req.method === 'POST' && url === '/rest/v1/rpc/has_accepted_current_policy') return res.end('true');
    if (req.method === 'POST' && url === '/rest/v1/rpc/session_end_year') return res.end('2027');
    if (req.method === 'GET' && url.startsWith('/rest/v1/app_settings')) {
      if (url.includes('policy_version')) return res.end(JSON.stringify([{value: '2026-11'}]));
      return res.end(JSON.stringify([{key: 'allowed_email_domain', value: 'gsu.edu.ng'}]));
    }
    if (req.method === 'GET' && url.startsWith('/rest/v1/departments')) return res.end(JSON.stringify(DEPTS));
    if (req.method === 'GET' && url.startsWith('/rest/v1/profiles')) return res.end(JSON.stringify(approvedProfile()));
    if (req.method === 'PATCH' && url.startsWith('/rest/v1/profiles')) return res.end('null');
    if (req.method === 'GET' && url.startsWith('/rest/v1/account_recovery')) return res.end('[]');
    if (req.method === 'POST') return res.end('null');
    if (req.method === 'GET') return res.end('[]');
    return res.end('[]');
  };
  return {handler};
}

async function launchApp(t, handler) {
  const auth = httpServer(handler);
  auth.listen(0, '127.0.0.1'); await once(auth, 'listening');
  t.after(() => auth.close());
  const server = await viteServer({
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
  const page = await browser.newPage({viewport: {width: 360, height: 640}, serviceWorkers: 'block'});
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  return {page, base: `http://127.0.0.1:${server.httpServer.address().port}`};
}

test('A blocked lazy chunk shows the retry screen instead of a stuck loading frame; Reload App recovers once the chunk is reachable again', async t => {
  const {handler} = workspaceDouble();
  const {page, base} = await launchApp(t, handler);

  // Pretend this page already spent its one guarded reload (a stale deploy:
  // the HTML asks for chunks the new build deleted, and the reload did not
  // help). That is the branch of lazyChunk's policy which surfaces the error
  // instead of reloading again.
  await page.addInitScript(() => {
    try { sessionStorage.setItem('gsu:chunk-reload', '1'); } catch { /* private mode */ }
  });

  // Block the Pulse screen's chunk (dev serves the source module, prod serves
  // the hashed asset — match both shapes).
  let blockPulse = true;
  await page.route(/PulseView\.(tsx|jsx|js)(\?|$)|assets\/PulseView-[^/]*\.js/, route => {
    if (blockPulse) return route.abort();
    return route.continue();
  });

  await page.goto(base);
  await page.getByRole('button', {name: 'Sign in'}).click();
  await page.getByLabel('Matric number or email').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();

  // The failing import surfaces through the app error boundary, with a way out —
  // never a parked skeleton and never a blank frame.
  await page.getByRole('heading', {name: 'Something went wrong'}).waitFor({state: 'visible', timeout: 15000});
  const reload = page.getByRole('button', {name: 'Reload App'});
  await reload.waitFor({state: 'visible'});
  assert.equal(await page.getByRole('button', {name: 'Chats'}).count(), 0, 'the workspace must not render while its landing screen is broken');

  // Network heals (the deploy lands / the phone reconnects); reloading picks it up.
  blockPulse = false;
  await reload.click();

  await page.getByRole('button', {name: 'Chats'}).waitFor({state: 'visible', timeout: 15000});
  assert.equal(await page.getByRole('heading', {name: 'Something went wrong'}).count(), 0, 'the retry recovers once the chunk is reachable');
});

test('With no connection a new screen says so, keeps the app open, and loads itself on reconnect', async t => {
  const {handler} = workspaceDouble();
  const {page, base} = await launchApp(t, handler);
  await page.goto(base);
  await page.getByRole('button', {name: 'Sign in'}).click();
  await page.getByLabel('Matric number or email').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();
  const nav = page.getByRole('navigation', {name: 'Primary navigation'});
  await nav.getByRole('button', {name: 'Campus'}).waitFor({state: 'visible', timeout: 15000});

  let documents = 0;
  page.on('request', request => { if (request.isNavigationRequest()) documents += 1; });
  await page.context().setOffline(true);
  await nav.getByRole('button', {name: 'Campus'}).click();
  await page.getByRole('heading', {name: /isn’t on your phone yet/}).waitFor({state: 'visible', timeout: 15000});
  assert.equal(await page.getByRole('heading', {name: 'Something went wrong'}).count(), 0);
  assert.ok(await nav.isVisible(), 'the tab bar is still there to leave by');

  await page.context().setOffline(false);
  await page.getByRole('heading', {name: /isn’t on your phone yet/}).waitFor({state: 'detached', timeout: 20000});
  assert.equal(await nav.getByRole('button', {name: 'Campus'}).getAttribute('aria-current'), 'page');
  assert.equal(documents, 0, 'the page was never reloaded');
});
