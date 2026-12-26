import { launch, Phone, BASE, MOCK, persona } from './lib.mjs'; import { reset, photo } from './seed.mjs';
const b = await launch(); await reset(); const f = new Phone(b, 'Welcome, sign in and sign up', 'A'); const snooze = () => { try { localStorage.setItem('gsu_recovery_prompt_snoozed', String(Date.now())); } catch {} };
const home = async (o = {}) => { await f.open(o); await f.p.goto(BASE, { waitUntil: 'networkidle' }); await f.wait(900); };
await f.step('welcome', async () => {
  await home(); const w = await f.shot('Welcome', 'First screen for anyone signed out.', { group: 'Welcome' });
  await f.tap(f.p.locator('[data-sheet="terms"]').first(), { label: 'Terms' }); await f.shot('Terms of Use'); await f.scrollShots('Terms of Use', '', 1); await f.p.keyboard.press('Escape'); await f.wait();
  f.at(w); await f.tap(f.p.locator('[data-sheet="privacy"]').first(), { label: 'Privacy Policy' }); await f.shot('Privacy Policy'); await f.scrollShots('Privacy Policy', '', 1);
  await home({ theme: 'dark' }); await f.shot('Welcome · dark');
});
await f.step('signin', async () => {
  await home(); await f.tap('Sign in'); const s = await f.shot('Sign in', 'Matric number, staff ID or verified email.', { group: 'Sign in' });
  await f.tap(f.p.locator('form button[type=submit]'), { label: 'Sign in (empty form)' }); await f.shot('Empty form error');
  await f.p.locator('#idNumber').fill('UG25/QAT/9999'); await f.p.locator('#password').fill('WrongPass1'); await f.shot('Form filled');
  await f.tap(f.btn(/Show password/)); await f.shot('Password shown');
  let hold = true; await f.p.route('**/auth/v1/token**', async (r) => { if (hold) { hold = false; await new Promise((k) => setTimeout(k, 2600)); } await r.continue().catch(() => {}); });
  await f.tap(f.p.locator('form button[type=submit]'), { label: 'Sign in', wait: 700 }); await f.shot('Signing in'); await f.wait(3200); f.pending = { from: null, how: 'Result of', name: 'wrong password', rect: null }; await f.shot('Wrong details', 'One vague error, so nobody can test which IDs exist.');
  await home({ theme: 'dark' }); await f.tap('Sign in'); await f.shot('Sign in · dark');
});
await f.step('forgot', async () => {
  await home(); await f.tap('Sign in'); await f.tap(f.btn(/Forgot/)); await f.shot('Forgot password', '', { group: 'Forgot password' });
  await f.p.locator('#forgotIdentifier').fill('UG25/QAT/9101'); await f.shot('ID filled'); await f.tap(f.p.locator('form button[type=submit]').first(), { wait: 2200 }); await f.shot('Reset link sent');
});
await f.step('signup', async () => {
  await home({ init: snooze }); await f.tap('Create account', { wait: 900 }); await f.shot('Step 1 · student', '', { group: 'Create account' });
  await f.tap(f.btn('Continue', true)); await f.shot('Step 1 · missing details');
  await f.p.locator('#fullName').fill('Amina Bello Musa'); await f.p.locator('#idNumber').fill('UG25/QAT/9101'); f.last = null;
  await f.tap(f.p.locator('#department-picker'), { label: 'Department' }); await f.shot('Department picker'); await f.p.locator('[role=option]').first().click(); await f.wait();
  await f.p.locator('#student-level-group .chip').filter({ hasText: '200' }).first().click(); await f.shot('Step 1 · filled');
  await f.tap(f.btn('Continue', true), { wait: 900 }); await f.shot('Step 2 · secure account', 'Email, password and the two consents.');
  await f.tap(f.btn('Create account', true)); await f.shot('Step 2 · missing details');
  await f.p.locator('#email').fill('amina.bello@gmail.com'); await f.p.locator('#password').fill('abc'); await f.shot('Weak password'); await f.p.locator('#password').fill('Campus123!');
  for (const i of [0, 1]) await f.p.locator('[role=checkbox]').nth(i).click(); await f.shot('Step 2 · filled'); await f.scrollShots('Step 2', '', 1);
  await persona('pending'); await f.tap(f.btn('Create account', true), { wait: 1200 }); const s3 = await f.shot('Step 3 · add proof', 'ID card, admission letter or a colleague vouch. Optional.'); console.log((await f.controls()).join(' | '));
  await f.tap(f.btn(/^ID card/), { wait: 900 }).catch(() => {}); await f.shot('Step 3 · ID card chosen'); const input = f.p.locator('input[type=file]').first(); if (await input.count()) { await input.setInputFiles(photo); await f.wait(1800); f.pending = { from: s3.id, how: 'Pick', name: 'a photo of the ID card', rect: null }; await f.shot('Step 3 · proof added'); }
  const sub = f.btn(/^Submit|Skip for now/i); await f.tap(sub, { wait: 3800 }); await f.shot('In review', 'Signed in straight away, waiting for approval.');
});
// The other ways to finish step 3.
const toProof = async () => {
  await persona('student'); await home({ init: snooze }); await f.btn('Create account', true).click(); await f.wait(900); await f.p.locator('#fullName').fill('Amina Bello Musa'); await f.p.locator('#idNumber').fill('UG25/QAT/9101');
  await f.p.locator('#department-picker').click(); await f.wait(); await f.p.locator('[role=option]').first().click(); await f.wait(); await f.p.locator('#student-level-group .chip').filter({ hasText: '200' }).first().click(); await f.btn('Continue', true).click(); await f.wait(900);
  await f.p.locator('#email').fill('amina.bello@gmail.com'); await f.p.locator('#password').fill('Campus123!'); for (const i of [0, 1]) await f.p.locator('[role=checkbox]').nth(i).click(); await persona('pending'); await f.btn('Create account', true).click(); await f.wait(1600); f.last = null; f.pending = null;
};
const row = (t) => f.btn(t).or(f.p.getByRole('radio', { name: t })).first();
await f.step('letter', async () => { await toProof(); f.at(f.items.find((i) => i.title === 'Step 3 · add proof')); await f.tap(row(/^Admission letter/), { wait: 800, label: 'Admission letter' }); await f.shot('Step 3 · admission letter', '', { group: 'Create account' }); await f.tap(row(/^Colleague vouch/), { wait: 900, label: 'Colleague vouch' }); await f.shot('Step 3 · colleague vouch'); await f.tap(f.btn(/^Skip for now/), { wait: 3800 }); await f.shot('Skipped proof'); });
await f.step('staff', async () => { await persona('student'); await home(); await f.tap('Create account', { wait: 900 }); await f.tap(f.btn('Staff', true)); await f.shot('Step 1 · staff'); });
await f.save();

const g = new Phone(b, 'Account gates and first-run prompts', 'B');
for (const who of ['pending', 'rejected', 'suspended']) await g.step(who, async () => {
  await g.signIn({ who, ready: null, init: snooze }); await g.wait(2600); const T = { pending: 'In review', rejected: 'Not approved', suspended: 'Suspended' }[who];
  const s = await g.shot(T, '', { group: 'Account gates' }); await g.scrollShots(T, '', 2); const C = await g.controls(); console.log(who, C.join(' | '));
  await g.p.evaluate(() => { scrollTo(0, 0); document.querySelectorAll('*').forEach((e) => { if (e.scrollTop) e.scrollTop = 0; }); }); await g.wait();
  g.at(s); for (const re of [/^Check status/, /Correct details|Edit details|Fix/i, /recovery email/i]) { const x = g.btn(re); if (await x.count()) { await g.tap(x, { wait: 900 }); await g.shot(`${T} · ${(g.pending?.name || '').slice(0, 60).toLowerCase()}`); await g.p.keyboard.press('Escape'); await g.wait(); g.at(s); } }
});
for (const [re, t] of [[/^Edit my details/, 'edit my details'], [/^Ask a classmate/, 'ask a classmate to vouch']]) await g.step(t, async () => { await g.signIn({ who: 'pending', ready: null, init: snooze }); await g.wait(2200); const l = g.btn(re); await g.reveal(l); g.last = null; await g.tap(l, { wait: 1200 }); await g.shot(`In review · ${t}`, '', { group: 'Account gates' }); await g.scrollShots(`In review · ${t}`, '', 1); });
await g.step('policy', async () => { await g.signIn({ ready: null, policyGate: true, init: snooze }); await g.wait(1500); const s = await g.shot('Updated Terms and Privacy Policy', 'Existing accounts must accept a new policy version.', { group: 'First-run prompts' }); await g.tap(g.btn('Continue', true)); await g.shot('Policy · not ticked'); for (const i of [0, 1]) { const c = g.p.locator('[role=checkbox],input[type=checkbox]').nth(i); await c.click({ force: true }); } await g.wait(); await g.shot('Policy · both ticked'); });
const noPush = () => { try { localStorage.setItem('gsu:push-preprompt', JSON.stringify({ dismissals: 2, lastDismissedAt: Date.now(), turnedOn: true, settingsOffered: true })); } catch {} };
await g.step('recovery', async () => { await g.signIn({ keepPrompts: true, init: noPush }); const s = await g.shot('Verify a recovery email', 'A strip on Pulse after sign-in, not a blocking screen.', { group: 'First-run prompts' }); await g.tap(g.btn('Add one now', true), { wait: 900 }); await g.shot('Recovery email form'); });
const askPush = () => { try { localStorage.setItem('gsu_recovery_prompt_snoozed', String(Date.now())); Object.defineProperty(Notification, 'permission', { get: () => window.__perm || 'default' }); Notification.requestPermission = async () => (window.__perm = 'granted'); } catch {} };
await g.step('push ask', async () => { await g.signIn({ keepPrompts: true, init: askPush, ready: '[role=dialog]:visible' }); await g.wait(700); await g.shot('Stay in the loop', 'Asked before the system permission box, at most twice.'); console.log((await g.controls()).join(' | ')); });
await g.step('push denied', async () => { await g.signIn({ keepPrompts: true, init: () => { try { localStorage.setItem('gsu_recovery_prompt_snoozed', String(Date.now())); } catch {} }, ready: '[role=dialog]:visible' }); await g.wait(700); await g.shot('Notifications are off', 'Shown once when the phone is blocking notifications.'); });
await g.save(); await persona('student'); await b.close();
