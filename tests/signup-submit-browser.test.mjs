import {mkdir} from 'node:fs/promises';
// Sign-up step 3 (proof + consent) → submit → pending gate, in Chromium.
// Covers the happy path and the three failure paths for the submit button the
// wizard ends on. The only auth server is a local http double; Chromium is
// required (CHROMIUM_PATH). Run with: npm run test:gates
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer as httpServer} from 'node:http';
import {once} from 'node:events';
import {chromium} from 'playwright-core';
import {createServer as viteServer} from 'vite';

if (!process.env.CHROMIUM_PATH) {
  throw new Error('CHROMIUM_PATH is not set: the sign-up submit browser tests need a Chromium binary.');
}

const DEPTS = [
  {id: 'd1', name: 'Computer Science', faculty: 'Faculty of Physical Sciences', duration_years: 4},
];

// A real 96×96 PNG (built offline), small enough to skip compression.
const PROOF_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAIAAABt+uBvAAAApElEQVR4nO3QMQ0AMAzAsCEpfyiDNQZ7m8NSAEQ+d0afzvpBPECAAAECFA4QIECAAIUDBAgQIEDhAAECBAhQOECAAAECFA4QIECAAIUDBAgQIEDhAAECBAhQOECAAAECFA4QIECAAIUDBAgQIEDhAAECBAhQOECAAAECFA4QIECAAIUDBAgQIEDhAAECBAhQOECAAAECFA4QIECAAIUDBAgQoM0ecwmSHcGFqKEAAAAASUVORK5CYII=',
  'base64',
);

const iso = () => new Date().toISOString();
const profileRow = (over = {}) => ({
  id: 'u-new', full_name: 'Amina Bello Musa', role: 'student', status: 'pending',
  matric_no: 'UG25/QAT/9101', staff_id: null, faculty: 'Faculty of Physical Sciences', department: 'Computer Science',
  level: '200', photo_url: null, avatar_id: null, last_seen: iso(), study_courses: [],
  study_bio: null, email: 'amina@example.com', phone: null, blocked_users: [], id_card_path: null,
  rejection_reason: null, assigned_reviewer_id: null, is_alumni: false, is_exempt: false,
  verify_deadline: null, alumni_verified_at: null, expires_at: null,
  created_at: iso(), updated_at: iso(), ...over,
});
const accountStatusRow = () => ({
  status: 'active', is_alumni: false, is_exempt: false, verify_deadline: null,
  alumni_verified_at: null, expires_at: null,
});

/** Mutable double for the whole sign-up → submit → pending-gate path. */
function signupDouble() {
  const state = {
    identifierAvailable: true,
    signup: 'ok', // 'ok' | 'offline'
    storageFail: false,
    lookups: [],
    signups: [],
    profilePatches: [],
    proofAttachments: [],
    checkProfile: profileRow({id_card_path: 'u-new/verification.png'}),
    profile: profileRow({id_card_path: 'u-new/verification.png'}),
  };
  const handler = async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || '*');
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    res.setHeader('Content-Type', 'application/json');
    const url = req.url || '';
    const body = (req.method === 'POST' || req.method === 'PATCH')
      ? await (async () => { let b = ''; for await (const part of req) b += part; return b; })()
      : '';

    if (req.method === 'POST' && url === '/rest/v1/rpc/identifier_available') {
      state.lookups.push(JSON.parse(body || '{}'));
      return res.end(String(state.identifierAvailable));
    }
    if (req.method === 'POST' && url.startsWith('/auth/v1/signup')) {
      if (state.signup === 'offline') return req.socket.destroy();
      const parsed = JSON.parse(body || '{}');
      state.signups.push(parsed);
      // GoTrue autoconfirm returns the session inline (flat), not nested.
      const user = { id: 'u-new', aud: 'authenticated', role: 'authenticated', email: parsed.email,
                     email_confirmed_at: iso(), app_metadata: {provider: 'email'}, user_metadata: parsed.data || {},
                     identities: [{id: 'u-new', provider: 'email'}], created_at: iso(), updated_at: iso() };
      return res.end(JSON.stringify({
        access_token: 'local-access-token', token_type: 'bearer', expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'local-refresh-token', user,
      }));
    }
    if (req.method === 'GET' && url.startsWith('/auth/v1/user')) {
      return res.end(JSON.stringify({
        id: 'u-new', aud: 'authenticated', role: 'authenticated', email: 'ug25qat9101@gsuconnect.app',
        confirmed_at: iso(), app_metadata: {provider: 'email'}, user_metadata: {},
      }));
    }
    if (req.method === 'POST' && url.startsWith('/auth/v1/logout')) return res.writeHead(204).end();
    if (req.method === 'POST' && url === '/rest/v1/rpc/active_app_session') return res.end('true');
    if (req.method === 'POST' && url === '/rest/v1/rpc/get_my_account_status') {
      return res.end(JSON.stringify(accountStatusRow()));
    }
    if (req.method === 'POST' && url === '/rest/v1/rpc/check_own_entry') {
      return res.end(JSON.stringify(state.checkProfile));
    }
    if (req.method === 'POST' && url === '/rest/v1/rpc/attach_own_proof') {
      const {p_path} = JSON.parse(body || '{}');
      state.proofAttachments.push(p_path);
      state.profile.id_card_path = p_path;
      state.checkProfile.id_card_path = p_path;
      return res.end('null');
    }
    if (req.method === 'POST' && url === '/rest/v1/rpc/list_departments') return res.end(JSON.stringify(DEPTS));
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
    if (req.method === 'PATCH' && url.startsWith('/rest/v1/profiles')) {
      state.profilePatches.push(JSON.parse(body || '{}'));
      return res.end(JSON.stringify([{id: 'u-new'}]));
    }
    if (req.method === 'GET' && url.startsWith('/storage/v1/object/sign')) return res.end(JSON.stringify({signedURL: '/storage/v1/object/sign/id-cards/u-new/x?token=t'}));
    if (req.method === 'POST' && url.startsWith('/storage/v1/object/')) {
      if (state.storageFail) return res.writeHead(500).end(JSON.stringify({message: 'boom'}));
      return res.end(JSON.stringify({Key: `id-cards/${url.split('/storage/v1/object/')[1]}`}));
    }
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
  // The launch welcome (privacy + terms) sits in front of the signed-out gate now,
  // so seed what a returning visitor has already seen; the gate's entry is then
  // the same "Create account" this suite drives.
  await page.addInitScript(() => {
    try { localStorage.setItem('gsu:launch-welcome-seen', '1'); } catch { /* storage blocked */ }
  });
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  return {page, base: `http://127.0.0.1:${server.httpServer.address().port}`};
}

async function fillStep1(page) {
  await page.getByRole('button', {name: 'Create account'}).click();
  // The redesigned role picker ("Who are you at GSU?") comes first; Student is preselected.
  await page.getByRole('button', {name: 'Continue', exact: true}).click();
  await page.getByText('Your details', {exact: true}).waitFor();
  await page.locator('#fullName').fill('Amina Bello Musa');
  const id = page.locator('#idNumber');
  await id.fill('ug25/qat/9101');
  await id.blur();
  await page.locator('#department-picker').click();
  await page.getByRole('combobox', {name: 'Search department or faculty'}).fill('Computer');
  await page.getByRole('option', {name: /Computer Science/}).click();
  await page.locator('#student-level-group button', {hasText: '200L'}).click();
  await batch4Shot(page,'signup-details');
  await page.getByRole('button', {name: 'Continue'}).click();
  await page.getByRole('heading', {name: 'Secure your account'}).waitFor();
}

async function fillStep2(page) {
  await page.locator('#email').fill('amina@example.com');
  await page.locator('#password').fill('CedarRiver2048');
  await page.locator('#dobDay').fill('12');
  await page.locator('#dobMonth').fill('06');
  await page.locator('#dobYear').fill('2002');
  await page.getByRole('checkbox', {name: /I accept the Terms and the Privacy Policy/}).click();
  await batch4Shot(page,'signup-secure');
  await page.getByRole('button', {name: 'Create account'}).click();
  await page.getByRole('heading', {name: 'Add proof'}).waitFor();
  await page.getByText('A reviewer approves every new account. Adding proof now makes it faster. You can skip this and add it later.').waitFor();
  await batch4Shot(page,'signup-proof');
}

async function reachStep3(page, base) {
  await page.goto(base);
  await fillStep1(page);
  await fillStep2(page);
}

test('Step 3 submit with a proof file creates the account and lands on the pending gate', async t => {
  const {state, handler} = signupDouble();
  const {page, base} = await launchApp(t, handler);
  await reachStep3(page, base);

  await page.getByRole('button', {name: /ID card/}).click();
  await page.locator('#proof-file').setInputFiles({name: 'id-card.png', mimeType: 'image/png', buffer: PROOF_PNG});
  await page.getByRole('button', {name: 'Submit for review'}).click();

  // The new account lands straight on the pending review gate.
  await page.getByRole('heading', {name: 'Your account is in review'}).waitFor({state: 'visible', timeout: 10000});
  assert.equal(state.signups.length, 1, 'exactly one sign-up request');
  const request = state.signups[0];
  assert.equal(request.email, 'ug25qat9101@gsuconnect.app');
  assert.equal(request.password, 'CedarRiver2048', 'the credential itself is what Auth expects');
  assert.equal(request.data.id_number, 'UG25/QAT/9101');
  assert.equal(request.data.id_number_normalized, 'ug25qat9101');
  assert.equal(request.data.matric_no, 'UG25/QAT/9101');
  assert.equal(request.data.staff_id, null);
  assert.equal(request.data.full_name, 'Amina Bello Musa');
  assert.equal(request.data.department, 'Computer Science');
  assert.equal(request.data.level, '200');
  assert.equal(request.data.account_type, 'student');
  assert.equal(request.data.requested_role, 'student');
  assert.equal(request.data.recovery_email, 'amina@example.com');
  assert.equal(request.data.age_confirmed, true);
  assert.equal(request.data.terms_accepted, true);
  assert.match(String(request.data.date_of_birth), /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(request.data.policy_version, 'policy version is carried on the account');
  assert.ok(!JSON.stringify(request.data).includes('CedarRiver2048'), 'the password never rides along in metadata');

  // The proof was stored against the new account id.
  assert.equal(state.profilePatches.length, 0, 'proof is not attached through a profile patch');
  assert.equal(state.proofAttachments.length, 1, 'the proof attachment RPC was called');
  assert.match(String(state.proofAttachments[0]), /^u-new\//);

  // No secret reaches storage in the browser.
  const persisted = await page.evaluate(() => {
    const dump = [];
    for (const store of [sessionStorage, localStorage]) {
      for (let i = 0; i < store.length; i++) {
        const key = store.key(i);
        dump.push(key + '=' + store.getItem(key));
      }
    }
    return dump.join('\n');
  });
  assert.ok(!persisted.includes('CedarRiver2048'), 'the password must never be written to storage');
  assert.ok(!JSON.parse(await page.evaluate(() => sessionStorage.getItem('gsu_signup_draft_v1') || '{}')).password, 'the resumable draft carries no password');

  await batch4Shot(page,'gate-proof-received');
});

test('Step 3 submit with the proof upload failing still creates the account and offers retry with data kept', async t => {
  const {state, handler} = signupDouble();
  state.storageFail = true;
  state.checkProfile = profileRow({id_card_path: null});
  state.profile = profileRow({id_card_path: null});
  const {page, base} = await launchApp(t, handler);
  await reachStep3(page, base);

  await page.getByRole('button', {name: /ID card/}).click();
  await page.locator('#proof-file').setInputFiles({name: 'id-card.png', mimeType: 'image/png', buffer: PROOF_PNG});
  await page.getByRole('button', {name: 'Submit for review'}).click();

  // The account is created anyway; the proof never made it, and the gate says so.
  await page.getByRole('heading', {name: 'Your account is in review'}).waitFor({state: 'visible', timeout: 10000});
  assert.equal(state.signups.length, 1);
  assert.equal(state.profilePatches.length, 0, 'the id_card_path patch must not be applied on a failed upload');
  assert.equal(state.proofAttachments.length, 0, 'the proof RPC must not be called on a failed upload');
  await page.getByText(/Account created\. Proof not submitted: Upload failed\./).waitFor({state: 'visible', timeout: 10000});
  await page.getByRole('button', {name: 'Edit my details'}).click();
  await page.getByRole('button', {name: 'Add proof'}).waitFor({state: 'visible'});
});

test('Step 3 submit with a duplicate Matric Number returns to step 1 and focuses the ID field', async t => {
  const {state, handler} = signupDouble();
  state.identifierAvailable = false;
  const {page, base} = await launchApp(t, handler);
  await reachStep3(page, base);

  await page.getByRole('button', {name: 'Submit without proof'}).click();

  await page.getByText('Your details', {exact: true}).waitFor({state: 'visible', timeout: 10000});
  await page.getByText('An account with this Matric Number / Staff ID already exists. Try signing in instead.').first().waitFor({state: 'visible', timeout: 5000});
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'idNumber', 'focus returns to the ID field');
  assert.equal(await page.locator('#fullName').inputValue(), 'Amina Bello Musa', 'already-typed details are kept');
  assert.equal(state.signups.length, 0, 'the duplicate check stops the request before Auth');
});

test('Step 3 submit while offline shows a clear message and keeps every typed value', async t => {
  const {state, handler} = signupDouble();
  state.signup = 'offline';
  const {page, base} = await launchApp(t, handler);
  await reachStep3(page, base);

  // The phone is genuinely offline: navigator.onLine is false and the request cannot leave.
  await page.context().setOffline(true);
  await page.getByRole('button', {name: 'Submit without proof'}).click();

  // Door Book p.532: a send the network never carried gets the failure screen.
  await page.getByRole('heading', {name: "We couldn't send your sign-up"}).waitFor({state: 'visible', timeout: 10000});
  await page.getByText('Your answers are saved on this phone. Check your connection and try again.').waitFor({state: 'visible'});
  await page.getByRole('button', {name: 'Try again', exact: true}).waitFor({state: 'visible'});

  // Data kept: Finish later returns to Welcome with a Resume sign-up card, and Resume restores the answers.
  await page.getByRole('button', {name: 'Finish later', exact: true}).click();
  await page.getByRole('button', {name: 'Resume', exact: true}).waitFor({state: 'visible'});
  await page.getByRole('button', {name: 'Resume', exact: true}).click();
  await page.getByRole('heading', {name: 'Your details', exact: true}).waitFor({state: 'visible'});
  assert.equal(await page.locator('#fullName').inputValue(), 'Amina Bello Musa');
  assert.equal(await page.locator('#idNumber').inputValue(), 'UG25/QAT/9101');
  await page.getByRole('button', {name: 'Continue', exact: true}).click();
  await page.getByRole('heading', {name: 'Secure your account'}).waitFor();
  assert.equal(await page.locator('#email').inputValue(), 'amina@example.com');
  assert.equal(await page.locator('#password').inputValue(), '', 'the password is never stored; it is asked for again');
});

async function batch4Shot(page,name){if(process.env.CAPTURE_REMAINING_DIR){await mkdir(process.env.CAPTURE_REMAINING_DIR,{recursive:true});await page.screenshot({path:`${process.env.CAPTURE_REMAINING_DIR}/${name}.png`,animations:'disabled'});}}
