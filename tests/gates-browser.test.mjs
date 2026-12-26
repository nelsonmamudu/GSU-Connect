import {mkdir} from 'node:fs/promises';
// Account gates in the browser: the fail-closed retry path and the five
// signed-in gate states, driven through the real sign-in flow with a local
// double for Supabase. Chromium required (CHROMIUM_PATH); the double never
// leaves 127.0.0.1.
//
// Run with: npm run test:gates
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer as httpServer} from 'node:http';
import {once} from 'node:events';
import {chromium} from 'playwright-core';
import {createServer as viteServer} from 'vite';

if (!process.env.CHROMIUM_PATH) {
  throw new Error('CHROMIUM_PATH is not set: the gates browser tests need a Chromium binary.');
}

const DEPTS = [
  {id: 'd1', name: 'Computer Science', faculty: 'Faculty of Physical Sciences', duration_years: 4},
  {id: 'd2', name: 'Environmental Management', faculty: 'Science', duration_years: 4},
];

const iso = () => new Date().toISOString();
const profileRow = (over = {}) => ({
  id: 'u-me', full_name: 'Amina Bello Musa', role: 'student', status: 'pending',
  matric_no: 'UG25/QAT/9101', staff_id: null, faculty: 'Science', department: 'Environmental Management',
  level: '200', photo_url: null, avatar_id: null, last_seen: iso(), study_courses: ['ENV 203'],
  study_bio: null, email: 'amina.musa@gsu.edu.ng', phone: null, blocked_users: [], id_card_path: null,
  rejection_reason: null, assigned_reviewer_id: null, is_alumni: false, is_exempt: false,
  verify_deadline: null, alumni_verified_at: null, expires_at: null,
  created_at: iso(), updated_at: iso(), ...over,
});
const accountStatusRow = (over = {}) => ({
  status: 'active', is_alumni: false, is_exempt: false, verify_deadline: null,
  alumni_verified_at: null, expires_at: null, ...over,
});

/**
 * Mutable double. Every route the app touches while signing in and rendering a
 * gate is answered here; the caller flips `state` mid-test to simulate the
 * backend changing its mind.
 */
function gatesDouble() {
  const state = {
    profile: profileRow(),
    checkProfile: profileRow(),
    accountStatus: accountStatusRow(),
    accountStatusFail: false,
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
    // getMyAccountStatus() reads active_app_session first and treats anything
    // but `true` as a failed check, so the double has to confirm the session.
    if (req.method === 'POST' && url === '/rest/v1/rpc/active_app_session') return res.end('true');
    if (req.method === 'POST' && url === '/rest/v1/rpc/get_my_account_status') {
      if (state.accountStatusFail) return res.writeHead(500).end(JSON.stringify({message: 'boom'}));
      return res.end(JSON.stringify(state.accountStatus));
    }
    if (req.method === 'POST' && url === '/rest/v1/rpc/check_own_entry') {
      return res.end(JSON.stringify(state.checkProfile));
    }
    if (req.method === 'POST' && url === '/rest/v1/rpc/list_departments') return res.end(JSON.stringify(DEPTS));
    if (req.method === 'POST' && url === '/rest/v1/rpc/has_accepted_current_policy') return res.end('true');
    if (req.method === 'POST' && url === '/rest/v1/rpc/session_end_year') return res.end('2027');
    if (req.method === 'GET' && url.startsWith('/rest/v1/app_settings')) {
      if (url.includes('policy_version')) return res.end(JSON.stringify([{value: '2026-11'}]));
      return res.end(JSON.stringify([{key: 'allowed_email_domain', value: 'gsu.edu.ng'}]));
    }
    if (req.method === 'GET' && url.startsWith('/rest/v1/departments')) return res.end(JSON.stringify(DEPTS));
    if (req.method === 'GET' && url.startsWith('/rest/v1/profiles')) {
      // PostgREST shape depends on the request: `.maybeSingle()` asks for
      // `application/vnd.pgrst.object+json` and gets one row; a plain select
      // gets an array. Answer in kind or the app sees a row it cannot read.
      const wantsObject = String(req.headers.accept || '').includes('pgrst.object');
      if (wantsObject) return res.end(JSON.stringify(state.profile));
      return res.end(JSON.stringify(state.profile ? [state.profile] : []));
    }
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
  // The launch welcome sits in front of the signed-out gate; a returning visitor skips it.
  await page.addInitScript(() => {
    try { localStorage.setItem('gsu:launch-welcome-seen', '1'); } catch { /* storage blocked */ }
  });
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  return {page, base: `http://127.0.0.1:${server.httpServer.address().port}`};
}

async function signIn(page, base) {
  await page.goto(base);
  // The launch welcome leads with "Create account"; returning people take the
  // second door, which is the sign-in form itself (no separate "Sign in" button).
  await page.getByRole('button', {name: 'I already have an account'}).click();
  await page.getByLabel('Matric / Staff ID', {exact: true}).fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();
}

/** Signing out returns to the launch screen's Get started door (no "Sign in" heading any more). */
async function expectGetStarted(page) {
  await page.getByRole('button', {name: 'I already have an account'}).waitFor({state: 'visible', timeout: 10000});
  await page.getByRole('button', {name: 'Create account'}).waitFor({state: 'visible', timeout: 10000});
}

async function confirmSignOut(page) {
  await page.getByRole('button', {name: 'Sign out'}).click();
  const dialog = page.getByRole('alertdialog');
  await dialog.getByRole('heading', {name: 'Sign out of GSU Connect?'}).waitFor();
  await dialog.getByRole('button', {name: 'Sign out'}).click();
}

test('Account status check fails: the retry screen renders (not the spinner) and Try again recovers into the workspace', async t => {
  const {state, handler} = gatesDouble();
  state.profile = profileRow({status: 'approved'});
  state.accountStatusFail = true; // the lifecycle read is the one that broke
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  // Fail closed: a real screen with a way out, never a stuck spinner.
  await page.getByRole('heading', {name: "We couldn't confirm your account"}).waitFor({state: 'visible', timeout: 10000});
  assert.equal(await page.getByText('Loading GSU Connect...').count(), 0, 'the spinner must not render once the check has failed');
  assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'H1', 'the fail-closed heading takes focus');

  // The backend recovers: Try again enters the workspace.
  state.accountStatusFail = false;
  state.accountStatus = accountStatusRow({status: 'active'});
  await page.getByRole('button', {name: 'Try again'}).click();
  await page.getByRole('button', {name: 'Chats'}).waitFor({state: 'visible', timeout: 10000});
  assert.equal(await page.getByRole('heading', {name: "We couldn't confirm your account"}).count(), 0);
});

test('Pending gate renders, takes focus, and Check status reports honestly; sign out confirms and leaves to authentication', async t => {
  const {state, handler} = gatesDouble();
  state.profile = profileRow({status: 'pending'});
  state.checkProfile = profileRow({status: 'pending'});
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  await page.getByRole('heading', {name: 'Your account is in review'}).waitFor({state: 'visible', timeout: 10000});
  await batch4Shot(page,'gate-pending');
  assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'H1', 'the gate heading takes focus on arrival');
  assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), 'Your account is in review');
  for (const step of ['Account created', 'Details received', 'In review', 'Approved']) {
    await page.getByText(step, {exact: true}).waitFor({state: 'visible'});
  }

  // Check status with no proof on file says exactly that.
  await page.getByRole('button', {name: 'Check status'}).click();
  await page.getByText('Not submitted. Complete your proof to finish verification.').waitFor({state: 'visible', timeout: 5000});

  await confirmSignOut(page);
  await expectGetStarted(page);
  assert.equal(state.signOuts, 1, 'sign out reaches the auth server');
  assert.equal(await page.getByRole('button', {name: 'Chats'}).count(), 0, 'the workspace never rendered');
});

test('Rejected gate shows the reviewer reason and Check status reports the decision; sign out leaves to authentication', async t => {
  const reason = 'The uploaded document does not show a matric number.';
  const {state, handler} = gatesDouble();
  state.profile = profileRow({status: 'rejected', id_card_path: 'u-me/proof.jpg', rejection_reason: reason});
  state.checkProfile = profileRow({status: 'rejected', id_card_path: 'u-me/proof.jpg', rejection_reason: reason});
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  await page.getByRole('heading', {name: 'Registration not approved'}).waitFor({state: 'visible', timeout: 10000});
  await batch4Shot(page,'gate-rejected');
  assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'H1');
  await page.getByText('REVIEWER’S REASON').waitFor({state: 'visible'});
  await page.getByText(reason).waitFor({state: 'visible'});
  await page.getByRole('button', {name: 'Correct details and resubmit'}).waitFor({state: 'visible'});
  await page.getByRole('button', {name: 'Appeal this decision'}).waitFor({state: 'visible'});

  await page.getByRole('button', {name: 'Check status'}).click();
  await page.getByText('Account rejected.').waitFor({state: 'visible', timeout: 5000});

  await confirmSignOut(page);
  await expectGetStarted(page);
});

test('Suspended gate shows the reason, never exposes a moderator, and sign out leaves to authentication', async t => {
  const reason = 'Repeated spam reports from multiple students.';
  const {state, handler} = gatesDouble();
  state.profile = profileRow({status: 'suspended', rejection_reason: reason});
  state.checkProfile = profileRow({status: 'suspended', rejection_reason: reason});
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  await page.getByRole('heading', {name: 'Account suspended'}).waitFor({state: 'visible', timeout: 10000});
  await batch4Shot(page,'gate-suspended');
  assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'H1');
  await page.getByText('REASON', {exact: true}).waitFor({state: 'visible'});
  await page.getByText(reason).waitFor({state: 'visible'});
  await page.getByRole('button', {name: 'Contact support'}).waitFor({state: 'visible'});
  assert.equal(await page.getByRole('link', {name: /appeal/i}).count(), 0, 'the appeal is a button, not an identified moderator link');

  await confirmSignOut(page);
  await expectGetStarted(page);
});

test('Expired alumni gate: the session is signed out and Back to Sign In lands on authentication', async t => {
  const {state, handler} = gatesDouble();
  state.profile = profileRow({status: 'approved', is_alumni: true});
  state.accountStatus = accountStatusRow({status: 'expired', is_alumni: true});
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  await page.getByRole('heading', {name: 'Account expired'}).waitFor({state: 'visible', timeout: 10000});
  assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'H1');
  await page.getByRole('button', {name: 'Back to Sign In'}).click();
  await expectGetStarted(page);
});

test('Unavailable account gate: sign out leaves to authentication', async t => {
  const {state, handler} = gatesDouble();
  state.profile = profileRow({status: 'approved'});
  state.accountStatus = accountStatusRow({status: 'no_profile'});
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  await page.getByRole('heading', {name: 'Account not available'}).waitFor({state: 'visible', timeout: 10000});
  assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'H1');
  await page.getByRole('button', {name: 'Sign out'}).click();
  await expectGetStarted(page);
});

test('Android back on a status gate is consumed by the gate and never enters the app shell', async t => {
  const {state, handler} = gatesDouble();
  state.profile = profileRow({status: 'pending'});
  state.checkProfile = profileRow({status: 'pending'});
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);
  await page.getByRole('heading', {name: 'Your account is in review'}).waitFor({state: 'visible', timeout: 10000});

  // The native shell routes the hardware Back key through this exact entry point;
  // the gate must claim it (it mirrors its visible Sign out action).
  const handled = await page.evaluate(async () => {
    const mod = await import('/src/lib/backButton.ts');
    return mod.runBackHandlers();
  });
  assert.equal(handled, true, 'the gate must claim the back press');
  const dialog = page.getByRole('alertdialog');
  await dialog.getByRole('heading', {name: 'Sign out of GSU Connect?'}).waitFor();
  await dialog.getByRole('button', {name: 'Cancel'}).click();
  await dialog.waitFor({state: 'detached'});
  await page.getByRole('heading', {name: 'Your account is in review'}).waitFor({state: 'visible'});
  await confirmSignOut(page);
  await expectGetStarted(page);
  assert.equal(await page.getByRole('button', {name: 'Chats'}).count(), 0, 'back from a gate must not open the workspace');
});

test('Status changes while open: pending flips to active and Check status enters the app; active flips to suspended and the gate takes over', async t => {
  const {state, handler} = gatesDouble();
  state.profile = profileRow({status: 'pending'});
  state.checkProfile = profileRow({status: 'pending'});
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);
  await page.getByRole('heading', {name: 'Your account is in review'}).waitFor({state: 'visible', timeout: 10000});

  // The reviewer approves out-of-band; the manual check must route into the app.
  state.checkProfile = profileRow({status: 'approved'});
  state.profile = profileRow({status: 'approved'});
  await page.getByRole('button', {name: 'Check status'}).click();
  await page.getByRole('button', {name: 'Chats'}).waitFor({state: 'visible', timeout: 10000});

  // Later, the account is suspended out-of-band. The app notices through the
  // same reconnect path a real client uses, and the gate takes over. Both
  // profile reads must now report suspended, or the gate's own mount check
  // would (correctly) agree with the server that the account is approved and
  // hand control straight back to the workspace.
  state.profile = profileRow({status: 'suspended', rejection_reason: 'Repeated spam reports from multiple students.'});
  state.checkProfile = profileRow({status: 'suspended', rejection_reason: 'Repeated spam reports from multiple students.'});
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await page.getByRole('heading', {name: 'Account suspended'}).waitFor({state: 'visible', timeout: 10000});
  // The gate replaces the workspace; give React the same tick it needs to unmount the nav.
  await page.getByRole('button', {name: 'Chats'}).waitFor({state: 'detached', timeout: 5000});
  assert.equal(await page.getByRole('button', {name: 'Chats'}).count(), 0, 'the workspace is gone once the gate takes over');
});

async function batch4Shot(page,name){if(process.env.CAPTURE_REMAINING_DIR){await mkdir(process.env.CAPTURE_REMAINING_DIR,{recursive:true});await page.screenshot({path:`${process.env.CAPTURE_REMAINING_DIR}/${name}.png`,animations:'disabled'});}}
