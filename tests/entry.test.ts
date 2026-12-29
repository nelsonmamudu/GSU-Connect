import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from "node:fs";
import { extractProofFields } from '../src/utils/proof';

test('only labelled identity fields, no levels/sessions or guesses from course lists', () => {
  const dept = ['Computer Science'];
  assert.deepEqual(
    extractProofFields(
      'Full Name: Amina Bello Musa\nRegistration Number: UG21/CS/1001\nDepartment: Computer Science\nLevel: 500\nSession: 2018/2019',
      dept,
    ),
    { name: 'Amina Bello Musa', matric: 'UG21/CS/1001', department: 'Computer Science' },
  );
  for (const text of [
    'Courses: Computer Science',
    'Department: Computer Science or Mathematics',
    'Programme of study: Computing',
    'Level: 400',
    'Faculty: Science',
  ])
    assert.equal(extractProofFields(text, dept).department, undefined);
});

import {prepareReviewProof, noFileMessage} from '../src/utils/prepareReviewProof';
test('missing file and oversized PDF give actionable errors without compressing a PDF', async () => {
  await assert.rejects(prepareReviewProof(), {message:noFileMessage});
  const pdf = new File([new Uint8Array(3*1024*1024+1)],'large.pdf',{type:'application/pdf'});
  await assert.rejects(prepareReviewProof(pdf), /PDF exceeds the 3 MB limit/);
  const small = new File(['pdf'],'small.pdf',{type:'application/pdf'});
  assert.equal(await prepareReviewProof(small),small);
});
test('oversized phone image is compressed before the server size check; reject an oversized result', async () => {
  const photo = new File([new Uint8Array(4*1024*1024)],'large.jpg',{type:'image/jpeg'});
  const compressed = new File(['jpeg'],'proof.jpg',{type:'image/jpeg'});
  assert.equal(await prepareReviewProof(photo, async () => compressed),compressed);
  await assert.rejects(prepareReviewProof(photo, async () => photo), /under 1 MB/);
});

import {validateGraduate, graduateError, passwordError, chooseLevelMessage, clearLevelWarning, levelDifference} from '../src/utils/entryRules';
import {levelsForDuration} from '../src/types';

test('only Class of 2026 is graduate; 500 is available only for sufficiently long programmes', () => {
  validateGraduate('student','Class of 2026',true,2026);
  validateGraduate('student','500',false);
  for (const args of [['Class of 2025',true,2025],['Class of 2026',false,undefined],['500',true,2026]] as const) {
    assert.throws(()=>validateGraduate('student',args[0],args[1],args[2]),{message:graduateError()});
  }
  assert.equal(levelsForDuration(4).includes('500'),false);
  assert.equal(levelsForDuration(5).includes('500'),true);
});
test('signup and reset password policy requires eight characters with a letter and a number', () => {
  assert.equal(passwordError('1234567'),'Password must be at least 8 characters.');
  assert.equal(passwordError('12345678'),'Password must include at least one letter.');
  assert.equal(passwordError('abcdefgh'),'Password must include at least one number.');
  assert.equal(passwordError('password1'),'That password is too common. Choose something less guessable.');
  assert.equal(passwordError('Gsu2026pa'),'');
});
test('choosing a level clears only that card’s level warning and flags a changed level', () => {
  const warning={uid:'student',text:chooseLevelMessage};
  assert.equal(clearLevelWarning(warning,'student','300'),null);
  assert.equal(clearLevelWarning(warning,'other','300'),warning);
  assert.equal(clearLevelWarning(warning,'student',''),warning);
  assert.equal(levelDifference('200','300'),'Differs from requested level 200');
  assert.equal(levelDifference('200','200'),'');
});

import {proofFileName} from '../src/utils/proof';
test('proof viewer displays only the filename without the storage UUID prefix', () => {
  assert.equal(proofFileName('owner/12345678-1234-1234-1234-123456789abc_registration_form.pdf'),'registration_form.pdf');
  assert.equal(proofFileName('owner/document.pdf'),'document.pdf');
});

import {resetRedirect, resetOrigin} from '../supabase/functions/password-reset/redirect';
import {maskEmail} from '../src/utils/maskEmail';
import {ClientCooldownError, friendlyEntryError, formatAuthError} from '../src/utils/entryErrors';
test('reset mail requires an exact configured HTTPS origin', () => {
  const allowed = 'https://one.example, https://two.example';
  assert.equal(resetOrigin('https://two.example/',allowed),'https://two.example/');
  for (const url of ['http://one.example','https://one.example.other','https://user@one.example','https://one.example/path','bad']) assert.equal(resetOrigin(url,allowed),null);
  assert.equal(resetOrigin('https://one.example',undefined),null);
});
test('a reset link may return to the app callback, and nowhere else', () => {
  const allowed = 'https://one.example';
  assert.equal(resetRedirect('https://one.example', allowed),'https://one.example/');
  assert.equal(resetRedirect('gsuconnect://auth/callback', allowed),'gsuconnect://auth/callback');
  for (const url of ['gsuconnect://auth/other','gsuconnect://auth/callback?next=evil','evil://auth/callback','https://evil.example']) {
    assert.equal(resetRedirect(url, allowed),null, url);
  }
});
test('entry feedback never echoes backend diagnostics, even alongside familiar keywords', () => {
  for(const message of ['SQLSTATE owner/private-document.pdf','Please wait 3 seconds owner/private-document.pdf','duplicate owner/private-document.pdf']) {
    assert.doesNotMatch(formatAuthError(new Error(message)),/owner|SQLSTATE/);
    assert.equal(friendlyEntryError(new Error(message),'Could not submit.'),'Could not submit.');
  }
});

test('password-reset generates recovery links through the Auth admin API', () => {
  const source = readFileSync(new URL('../supabase/functions/password-reset/index.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\.auth\s*\.generateLink\s*\(/);
  assert.match(source, /\.auth\s*\.admin\s*\.generateLink\s*\(/);
});

test('authentication entry copy and identifier paths exclude phone and include verified email', () => {
  const screen = readFileSync(new URL('../src/components/AuthScreen.tsx', import.meta.url), 'utf8');
  const service = readFileSync(new URL('../src/services/authService.ts', import.meta.url), 'utf8');
  const reset = readFileSync(new URL('../supabase/functions/password-reset/index.ts', import.meta.url), 'utf8');
  const migration = readFileSync(new URL('../supabase/migrations/20261214_verified_email_auth_identifiers.sql', import.meta.url), 'utf8');
  const returnTypeFix = readFileSync(new URL('../supabase/migrations/20261215_password_reset_account_return_types.sql', import.meta.url), 'utf8');
  const resetFallback = readFileSync(new URL('../supabase/migrations/20261247_password_reset_unverified_fallback.sql', import.meta.url), 'utf8');

  // Zip copy pass (see tests/auth-welcome-layout.test.mjs): the identifier
  // guidance now lives in the login/forgot subtitles and placeholders, and the
  // recovery screen promises a link only conditionally.
  for (const copy of [
    'Sign in with your matric number or staff ID.',
    'Matric / Staff ID',
    'placeholder="e.g. GSU/21/CSC/1042"',
    "ph: 'GSU/20/ENV/0142'",
    'Enter your matric number or staff ID.',
    'Enter your matric number or email.',
    'Enter your matric number or email. We’ll send a reset link to the verified recovery email on your account.',
    'If an account matches, we’ve sent a reset link to',
    'The link works once and expires in 30 minutes.',
  ]) assert.ok(screen.includes(copy), copy);
  // The success screen must not promise an email unconditionally: the public
  // endpoint is deliberately identical whether or not a destination exists.
  assert.doesNotMatch(screen, /If an account exists for what you entered, a reset link is on its way\./);

  assert.doesNotMatch(screen, /registered phone|staff ID or phone number/i);
  assert.doesNotMatch(service, /return trimmed\.toLowerCase\(\)/);
  assert.match(service, /unresolved-login@gsuconnect\.invalid/);
  assert.doesNotMatch(reset, /normPhone|account_recovery|\.from\(['"]public_lookups/);
  assert.match(reset, /resolve_password_reset_account/);
  // The destination ceiling is a new RPC so the deployed function keeps working,
  // and a synthetic login address is refused even before the ceiling is charged.
  assert.match(reset, /consume_reset_destination_limit/);
  assert.match(reset, /isInternalOnlyAddress/);
  assert.match(resetFallback, /coalesce\(v\.email, a\.email\)/);
  assert.match(resetFallback, /'gsuconnect\.app', 'gsuconnect\.invalid'/);
  assert.match(resetFallback, /create or replace function public\.consume_reset_destination_limit/);
  assert.match(migration, /extensions\.hmac\(/);
  assert.match(migration, /l\.lookup_type in \('matric', 'staff_id'\)/);
  assert.match(returnTypeFix, /u\.email::text/);
});

test('unknown or unverified email uses the same wrong-password copy', () => {
  const wrongPassword = formatAuthError(new Error('Invalid login credentials'));
  assert.equal(wrongPassword, 'Incorrect Matric Number, Staff ID, or password.');
  assert.equal(formatAuthError(new Error('Invalid login credentials')), wrongPassword);
});

import {verifyTurnstile} from '../supabase/functions/password-reset/turnstile';
test('reset CAPTCHA fails closed and only accepts explicit siteverify success', async () => {
  const unused = () => {throw Error('unexpected network call');};
  for (const input of [undefined, '', 1, 'x'.repeat(2049)]) assert.equal(await verifyTurnstile(input,'test',unused),false);
  assert.equal(await verifyTurnstile('token',undefined,unused),false);
  assert.equal(await verifyTurnstile('token','secret',async (url,options)=>{
    assert.equal(url,'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    assert.equal(options?.method,'POST');
    assert.deepEqual(Object.fromEntries(options?.body as URLSearchParams),{secret:'secret',response:'token'});
    return Response.json({success:true});
  }),true);
  for (const response of [Response.json({success:false}),Response.json({success:'true'}),Response.json({success:true},{status:503}),new Response('broken')])
    assert.equal(await verifyTurnstile('token','secret',async()=>response),false);
  assert.equal(await verifyTurnstile('token','secret',async()=>{throw Error('offline')}),false);
});

test('sign-in shows the local cooldown without echoing backend messages', () => {
  assert.equal(formatAuthError(new ClientCooldownError(1)), 'Please wait about 1 second before trying again.');
  assert.equal(formatAuthError(new ClientCooldownError(117)), 'Please wait about 117 seconds before trying again.');
  assert.doesNotMatch(formatAuthError(new Error('Please wait 42 seconds: private detail')), /42|private detail/);
});

test('maskEmail stubs local part and host, keeps the TLD', () => {
  assert.equal(maskEmail('ada.lovelace@example.test'), 'ad***@ex***.test');
  assert.equal(maskEmail('a@sub.example.co.uk'), 'a***@su***.uk');
  assert.equal(maskEmail('ab@cd.io'), 'a***@c***.io');
  assert.equal(maskEmail('not-an-email'), '•••');
});

test('signup returns duplicate IDs to Details and offers proof or skip', () => {
  const screen = readFileSync(new URL('../src/components/AuthScreen.tsx', import.meta.url), 'utf8');
  assert.match(screen, /focusDuplicateIdRef\.current = true;[\s\S]*setStep\(1\);/);
  assert.match(screen, /setFieldErrors\(\(current\) => \(\{ \.\.\.current, idNumber: message \}\)\)/);
  assert.match(screen, /idField\?\.focus\(\);[\s\S]*idField\?\.scrollIntoView/);
  assert.match(screen, /A reviewer approves every new account\. Adding proof now makes it faster\. You can skip this and add it later\./);
  assert.match(screen, /proof \? 'Submit for review' : 'Submit without proof'/);
  assert.match(screen, /Skip for now/);
  assert.match(screen, /onClick=\{\(\) => void submitSignup\(true\)\}/);
  assert.match(screen, /const file = skipProof \? null : idCardFile/);
  // Completion is shown on the status gate, not the signup screen.
  const gate = readFileSync(new URL('../src/components/StatusGateScreen.tsx', import.meta.url), 'utf8');
  assert.match(gate, /Account created/);
  assert.match(gate, /ID card added as proof/);
  assert.match(gate, /Proof not uploaded yet/);
  assert.match(gate, /Still pending\. Proof received\./);
  assert.match(gate, /Not submitted\. Complete your proof to finish verification\./);
  assert.match(screen, /onSignupSessionState\?\.\('submitting'\)/);
  assert.match(screen, /clearSignupDraft\(\);[\s\S]*onSignupSessionState\?\.\('complete'\);[\s\S]*onSignupSessionState\?\.\('idle'\)/);
  // The deferred-session handover lives in the shell, not in App: App carries only the boot screen
  // and the lazy chunk request, so a guard that reads App finds nothing to assert on. It was reading
  // App when this moved, and the test has been red here since - not by this pass's doing.
  const shell = readFileSync(new URL('../src/components/shell/MainShell.tsx', import.meta.url), 'utf8');
  assert.match(shell, /user && holdSignupSessionRef\.current[\s\S]*deferredSignupUserRef\.current = user[\s\S]*return;/);
  assert.match(shell, /holdSignupSessionRef\.current = false;[\s\S]*setAuthUser\(deferredUser\)/);
});

test('Settings Appearance offers a theme toggle and no dead glass control', () => {
  const settings = readFileSync(new URL('../src/components/SettingsView.tsx', import.meta.url), 'utf8');
  assert.match(settings, /(?:aria-label|label)="Toggle dark mode"/);
  assert.doesNotMatch(settings, /liquid-glass-level|setLevel|LiquidGlass/);
});
