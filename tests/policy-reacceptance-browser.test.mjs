// Existing-account policy gate in the browser: sign-in with no acceptance for
// the current policy holds the approved user at the copied signup consent
// screen; accepting posts the current version and enters the app; an already
// accepted account enters directly. Chromium required (CHROMIUM_PATH).
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer as httpServer} from 'node:http';
import {once} from 'node:events';
import {chromium} from 'playwright-core';
import {createServer as viteServer} from 'vite';

// Chromium needs system libraries (glib, NSS, X11) that are not installed in
// this minimal VM. Skip clearly when no Chromium path is supplied; CI with a
// working Chromium binary runs the full gate flow.
const skipReason = process.env.CHROMIUM_PATH
  ? false
  : 'CHROMIUM_PATH is not set; Chromium shared libraries are unavailable here';

const DEPTS = [
  {id: 'd1', name: 'Computer Science', faculty: 'Faculty of Physical Sciences', duration_years: 4},
];
const iso = () => new Date().toISOString();
const profileRow = () => ({
  id: 'u-me', full_name: 'Amina Bello Musa', role: 'student', status: 'approved',
  matric_no: 'UG25/QAT/9101', staff_id: null, faculty: 'Science', department: 'Computer Science',
  level: '200', photo_url: null, avatar_id: null, last_seen: iso(), study_courses: [],
  study_bio: null, email: 'amina.musa@gsu.edu.ng', phone: null, blocked_users: [], id_card_path: null,
  rejection_reason: null, assigned_reviewer_id: null, is_alumni: false, is_exempt: false,
  verify_deadline: null, alumni_verified_at: null, expires_at: null,
  created_at: iso(), updated_at: iso(),
});
const accountStatusRow = () => ({
  status: 'active', is_alumni: false, is_exempt: false, verify_deadline: null,
  alumni_verified_at: null, expires_at: null,
});

function policyDouble() {
  const state = {
    accepted: false,
    accepts: [],
    checks: 0,
    signOuts: 0,
  };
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
    if (req.method === 'POST' && url.startsWith('/auth/v1/logout')) {
      state.signOuts += 1;
      return res.writeHead(204).end();
    }
    if (req.method === 'POST' && url === '/rest/v1/rpc/active_app_session') return res.end('true');
    if (req.method === 'POST' && url === '/rest/v1/rpc/has_accepted_current_policy') {
      state.checks += 1;
      if (state.checkError) {
        return res.writeHead(state.checkError.status).end(JSON.stringify(state.checkError.body));
      }
      return res.end(String(state.accepted));
    }
    if (req.method === 'POST' && url === '/rest/v1/rpc/accept_current_policy') {
      const args = JSON.parse(body || '{}');
      state.accepts.push(args);
      if (args.p_user_id !== 'u-me') {
        return res.writeHead(403).end(JSON.stringify({message: 'You can only accept the policy for your own account'}));
      }
      if (args.p_policy_version !== '2026-11-22') {
        return res.writeHead(400).end(JSON.stringify({message: 'Policy version is not current'}));
      }
      state.accepted = true;
      return res.end('null');
    }
    if (req.method === 'POST' && url === '/rest/v1/rpc/get_my_account_status') {
      return res.end(JSON.stringify(accountStatusRow()));
    }
    if (req.method === 'POST' && url === '/rest/v1/rpc/check_own_entry') {
      return res.end(JSON.stringify(profileRow()));
    }
    if (req.method === 'POST' && url === '/rest/v1/rpc/list_departments') return res.end(JSON.stringify(DEPTS));
    if (req.method === 'POST' && url === '/rest/v1/rpc/session_end_year') return res.end('2027');
    if (req.method === 'GET' && url.startsWith('/rest/v1/app_settings')) {
      if (url.includes('policy_version')) return res.end(JSON.stringify([{value: '2026-11-22'}]));
      return res.end(JSON.stringify([{key: 'allowed_email_domain', value: 'gsu.edu.ng'}]));
    }
    if (req.method === 'GET' && url.startsWith('/rest/v1/departments')) return res.end(JSON.stringify(DEPTS));
    if (req.method === 'GET' && url.startsWith('/rest/v1/profiles')) return res.end(JSON.stringify(profileRow()));
    if (req.method === 'PATCH' && url.startsWith('/rest/v1/profiles')) return res.end('null');
    if (req.method === 'GET' && url.startsWith('/rest/v1/account_recovery')) return res.end('[]');
    if (req.method === 'POST') return res.end('null');
    if (req.method === 'GET') return res.end('[]');
    return res.end('[]');
  };
  return {state, handler};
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

async function signIn(page, base) {
  await page.goto(base);
  await page.getByRole('button', {name: 'Sign in'}).click();
  await page.getByLabel('Matric number or email', {exact: true}).fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();
}

test('approved user without acceptance is held at the consent screen; accepting records the current version and enters the app', {skip: skipReason}, async t => {
  const {state, handler} = policyDouble();
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  await page.getByRole('heading', {name: 'Terms and Privacy Policy'}).waitFor({state: 'visible', timeout: 10000});
  await page.getByRole('checkbox', {name: /current or former GSU student/}).waitFor({state: 'visible'});
  await page.getByRole('checkbox', {name: /I accept the Terms and the Privacy Policy/}).waitFor({state: 'visible'});
  assert.equal(await page.getByRole('button', {name: 'Chats'}).count(), 0, 'the app shell must not open before acceptance');
  assert.ok(state.checks >= 1, 'the app checked policy acceptance after sign-in');

  // Same validation copy and behaviour as the signup consent step.
  await page.getByRole('button', {name: 'Continue'}).click();
  await page.getByText('Please accept both statements to continue.').waitFor({state: 'visible'});
  assert.equal(state.accepts.length, 0, 'nothing is recorded until both statements are accepted');
  assert.equal(await page.getByRole('button', {name: 'Chats'}).count(), 0);

  await page.getByRole('checkbox', {name: /current or former GSU student/}).click();
  await page.getByRole('checkbox', {name: /I accept the Terms and the Privacy Policy/}).click();
  await page.getByRole('button', {name: 'Continue'}).click();

  await page.getByRole('button', {name: 'Chats'}).waitFor({state: 'visible', timeout: 10000});
  assert.deepEqual(state.accepts, [{p_user_id: 'u-me', p_policy_version: '2026-11-22'}]);
  assert.equal(await page.getByRole('heading', {name: 'Terms and Privacy Policy'}).count(), 0);
});

test('an already-accepted approved user goes straight into the app', {skip: skipReason}, async t => {
  const {state, handler} = policyDouble();
  state.accepted = true;
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  await page.getByRole('button', {name: 'Chats'}).waitFor({state: 'visible', timeout: 10000});
  assert.equal(await page.getByRole('heading', {name: 'Terms and Privacy Policy'}).count(), 0);
  assert.equal(state.accepts.length, 0);
});

test('before the migration is applied the app still opens', {skip: skipReason}, async t => {
  const {state, handler} = policyDouble();
  state.checkError = {status: 404, body: {code: 'PGRST202', message: 'Could not find the function public.has_accepted_current_policy without parameters in the schema cache'}};
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  await page.getByRole('button', {name: 'Chats'}).waitFor({state: 'visible', timeout: 10000});
  assert.equal(await page.getByRole('heading', {name: 'Terms and Privacy Policy'}).count(), 0);
});

test('any other failure of the check holds the app and can be retried', {skip: skipReason}, async t => {
  const {state, handler} = policyDouble();
  state.accepted = true;
  state.checkError = {status: 500, body: {code: 'XX000', message: 'database unavailable'}};
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  await page.getByRole('heading', {name: /confirm your policy acceptance/}).waitFor({state: 'visible', timeout: 10000});
  assert.equal(await page.getByRole('button', {name: 'Chats'}).count(), 0);
  state.checkError = null;
  await page.getByRole('button', {name: 'Try again'}).click();
  await page.getByRole('button', {name: 'Chats'}).waitFor({state: 'visible', timeout: 10000});
});
