// Regression guard for the signed-out / APK polish batch:
// gold cap tassel shared with launcher assets, non-overlapping Welcome hero &
// in-flow CTAs, Apple pill role/level controls, unclipped inset placeholders &
// consent rows, live policy links inside <label>, touch-hidden scrollbars, and
// Android edge-to-edge system bars matched to the app surface.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('brand cap uses shared gold tassel geometry in React and asset generator', () => {
  const paths = read('src/components/ui/brandPaths.ts');
  const cap = read('src/components/ui/BrandCap.tsx');
  const auth = read('src/components/AuthScreen.tsx');
  const gen = read('scripts/generate-brand-assets.mjs');

  assert.match(paths, /BRAND_GOLD = '#f6b91a'/);
  assert.match(paths, /export const BRAND_TASSEL_PATH/);
  assert.match(cap, /BRAND_TASSEL_PATH/);
  assert.match(cap, /var\(--gold, #f6b91a\)/);
  assert.doesNotMatch(auth, /<BrandCap |GraduationCap/);
  assert.match(auth, /src="\/icon\.png"/);
  assert.match(gen, /BRAND_TASSEL_PATH/);
});

test('Welcome matches the final zip: floating glass cards, hero and copy', () => {
  const auth = read('src/components/AuthScreen.tsx');
  const css = read('src/styles/auth-flow.css');

  assert.match(auth, /className="welcome-hero"/);
  assert.match(auth, /className="welcome-float glass"/);
  assert.equal((auth.match(/className="welcome-float glass"/g) || []).length, 3);
  for (const copy of [
    'Registry',
    'Registration closes 19 Dec',
    'Ibrahim',
    'Lab report template is up',
    'CSC 205',
    'Lecture Hall B · 19 min',
    'Your classmates are already here',
    'GSU Connect',
    'Notices, classmates and study materials for Gombe State University students, in one calm place.',
    'Create account',
    'Sign in',
    'Independent, student-built. Not affiliated with, endorsed by or operated by Gombe State University.',
    'data-sheet="terms"',
    'data-sheet="privacy"',
  ]) {
    assert.ok(auth.includes(copy), `Welcome must include zip copy: ${copy}`);
  }
  for (const old of [
    'Your campus. Your people.',
    'Campus life, connected.',
    'For GSU students and staff.',
    'Continue with matric number',
    'Staff or lecturer sign in',
    'WelcomeStack',
    'Sign in with email',
  ]) {
    assert.ok(!auth.includes(old), `old Welcome copy must be gone: ${old}`);
  }
  /* Motion pack rev 1.2, row 5 (Get started): the screen's only patterns are `flow-step` and
     `push`. The hero cards and the app icon used to drift on 7s / 8s loops, which is animation
     the row does not list, so the loops are gone and the guard now pins their absence. */
  assert.doesNotMatch(css, /\.welcome-float \{[^}]*animation:/);
  assert.doesNotMatch(css, /\.welcome-icon \{[^}]*animation:/);
  assert.doesNotMatch(css, /@keyframes drift/);
  assert.match(auth, /data-lens|welcome-icon/);
  assert.doesNotMatch(auth, /data-lens/);
});

test('Welcome leads with GSU Connect and keeps both actions reachable', () => {
  const auth = read('src/components/AuthScreen.tsx');
  const returning = read('src/lib/returningUser.ts');

  assert.ok(
    auth.indexOf('GSU Connect') < auth.indexOf('Create account'),
    'title comes before the primary action'
  );
  assert.ok(
    auth.indexOf('Create account') < auth.indexOf("switchMode('login')"),
    'Create account comes before Sign in'
  );
  assert.match(auth, /isReturningUser\(\) \? 'login' : 'welcome'/);
  assert.match(returning, /const KEY = 'gsu_returning'/);
  /* The launch shell moved out of App.tsx into the lazily fetched MainShell when the
     shell stopped being bundled (App.tsx now only boots and suspends). The guard is the
     same one — a returning user must be remembered at startup — so it reads the file that
     actually holds the call now. */
  assert.match(read('src/components/shell/MainShell.tsx'), /rememberReturningUser\(\)/);
});

test('sign-up uses the zip segmented control, level chips and strength bars', () => {
  const auth = read('src/components/AuthScreen.tsx');
  const css = read('src/styles/auth-flow.css');

  assert.match(auth, /className="seg"/);
  assert.match(auth, /aria-selected=/);
  assert.match(auth, /className="chip hit-44"/);
  assert.match(auth, /100L/);
  assert.match(auth, /500L/);
  assert.match(auth, /Graduate/);
  assert.match(auth, /className="bars4"/);
  assert.match(css, /\.seg \{[\s\S]*?border-radius: 14px;/);
  assert.match(css, /\.chip\[aria-pressed="true"\]/);
  assert.doesNotMatch(auth.slice(0, auth.indexOf('export const SetPasswordScreen')), /gx-role-seg|gx-inset-group|gx-step-bar/);
});

test('inset placeholders and policy buttons match the zip', () => {
  const auth = read('src/components/AuthScreen.tsx');
  const css = read('src/styles/auth-flow.css');

  for (const ph of [
    "ph: 'GSU/20/ENV/0142'",
    "ph: 'As on your ID card'",
    "ph: 'you@gmail.com'",
    "ph: 'At least 8 characters'",
  ]) {
    assert.ok(auth.includes(ph), `missing zip placeholder ${ph}`);
  }
  for (const old of [
    'Sign in with your Matric Number, Staff ID or email.',
    'Welcome back. Sign in to continue to GSU Connect.',
    'Rate-limited and encrypted connection',
    'Use your legal name as on your record.',
    'Account type',
    'Lecturer or Staff',
    'LEVEL · 2025/2026',
    'Class of 2026',
    'Already have an account? Sign in',
    '-my-3',
  ]) {
    assert.ok(!auth.includes(old), `old auth copy must be gone: ${old}`);
  }
  assert.match(auth, /data-sheet="terms"/);
  assert.match(auth, /data-sheet="privacy"/);
  assert.match(css, /\.inset \.f label/);
  assert.match(css, /\.inset \.f\.err/);
});

test('visible scrollbars are desktop fine-pointer only', () => {
  const css = read('src/index.css');
  const baseStart = css.indexOf('@layer base {');
  const mediaStart = css.indexOf('@media (hover: hover) and (pointer: fine)');
  assert.ok(baseStart !== -1 && mediaStart > baseStart);
  const base = css.slice(baseStart, mediaStart);
  assert.match(base, /scrollbar-width: none;/);
  assert.doesNotMatch(base, /scrollbar-width: thin;/);
  assert.match(css.slice(mediaStart), /scrollbar-width: thin;/);
});

test('Android edge-to-edge strips follow app theme and WebView scrollbars are off', () => {
  const main = read('android/app/src/main/java/com/gsuconnect/app/MainActivity.java');
  const plugin = read('android/app/src/main/java/com/gsuconnect/app/SystemChromePlugin.java');
  const lightColors = read('android/app/src/main/res/values/app_colors.xml');
  const darkColors = read('android/app/src/main/res/values-night/app_colors.xml');
  const app = read('src/components/shell/MainShell.tsx'); /* the theme effect lives in the shell since it was un-bundled */
  const html = read('index.html');

  assert.match(main, /registerPlugin\(SystemChromePlugin\.class\)/);
  assert.match(main, /setVerticalScrollBarEnabled\(false\)/);
  assert.match(plugin, /setAppearanceLightStatusBars\(!dark\)/);
  assert.match(plugin, /setAppearanceLightNavigationBars\(!dark\)/);
  assert.match(lightColors, /#ffffff/i);
  assert.match(darkColors, /#000000/i);
  assert.match(app, /syncSystemChrome\(theme === 'dark'\)/);
  assert.match(html, /r\.classList\.toggle\('dark', dark\)/);
});

test('auth and status screens reset scroll on screen change', () => {
  const auth = read('src/components/AuthScreen.tsx');
  const gate = read('src/components/StatusGateScreen.tsx');
  assert.match(auth, /scrollContainerRef\.current\?\.scrollTo\(\{ top: 0, left: 0 \}\)/);
  assert.match(gate, /window\.scrollTo\(0, 0\)/);
  assert.match(gate, /signOutConfirm/);
  assert.doesNotMatch(gate, /break-all font-mono/);
  assert.doesNotMatch(gate, /-my-3/);
});

test('sign-in form keeps the error shake, viewport reveal and width-bounded children', () => {
  const auth = read('src/components/AuthScreen.tsx');
  const turnstile = read('src/components/Turnstile.tsx');
  const css = read('src/styles/auth-flow.css');

  assert.match(auth, /className=\{\`inset \$\{shake \? 'shake' : ''\}\`\}/);
  assert.match(auth, /visualViewport/);
  assert.match(auth, /onAnimationEnd=\{\(\) => setShake\(false\)\}/);
  assert.doesNotMatch(auth, /-mx-1 empty:hidden/, 'Turnstile wrapper must not add 8px outside the form');
  assert.ok(
    (auth.match(/className="w-full min-w-0 max-w-full empty:hidden"/g) || []).length >= 2,
    'Turnstile slots must be width-bounded'
  );
  assert.match(turnstile, /className="w-full min-w-0 max-w-full"/);
  assert.match(css, /\.inset \{[\s\S]*?border-radius: 22px;/);
  assert.match(css, /\.auth-zip \.shake,[\s\S]*?animation: shake/);
  const flow = auth.slice(0, auth.indexOf('export const SetPasswordScreen'));
  assert.doesNotMatch(flow, /gx-auth-scroll|gx-inset-group|gx-role-seg|gx-step-bar|gx-policy-link/);
});

test('Terms and Privacy sheets are summary-first and keep the full legal wording', () => {
  const html = read('index.html');

  assert.equal((html.match(/class="policy-points"/g) || []).length, 2);
  assert.equal((html.match(/<details class="policy-full">/g) || []).length, 2);
  assert.match(html, /<summary>Read the full policy<\/summary>/);
  assert.match(html, /<summary>Read the full terms<\/summary>/);
  for (const chunk of html.split('class="policy-points"').slice(1)) {
    const list = chunk.slice(0, chunk.indexOf('</ul>'));
    assert.equal((list.match(/<li>/g) || []).length, 3, 'three plain points per sheet');
  }
  const legal = html
    .split('class="policy-legal"')
    .slice(1)
    .map((chunk) => chunk.slice(0, chunk.indexOf('</div>')));
  assert.equal(legal.length, 2);
  assert.ok((legal[0].match(/<p>/g) || []).length >= 3, 'full privacy legal wording');
  assert.ok((legal[1].match(/<p>/g) || []).length >= 2, 'full terms legal wording');

  for (const clause of [
    'v2026-12-21',
    'not affiliated with Gombe State University',
    'Chats are access-controlled, not end-to-end encrypted.',
    'No date of birth, contacts, GPS location, or ad IDs.',
    'Nigeria Data Protection Act',
    'You must be 18 or older',
    'has no official relationship with Gombe State University',
    'timestamp, and policy version',
  ]) {
    assert.ok(html.includes(clause), `legal wording must stay present: ${clause}`);
  }
  assert.match(html, /button:not\(\[disabled\]\), summary/);
  assert.match(html, /el\.tagName === 'SUMMARY' \|\| !details \|\| details\.open/);
});

test('Chapter 01 Create account asks the Book role picker before the real form', () => {
  const flow = read('src/components/launch/LaunchFlow.tsx');
  const door = read('src/components/auth/SignupDoor.tsx');
  const steps = read('src/components/auth/SignupFlow.tsx');
  const auth = read('src/components/AuthScreen.tsx');
  const shell = read('src/components/shell/MainShell.tsx');

  // the funnel: signup answers the role question first, signin keeps its own door
  assert.match(flow, /'splash' \| 'welcome' \| 'getstarted' \| 'rolepick' \| 'auth' \| 'guest'/);
  assert.match(flow, /setStage\(mode === 'signup' \? 'rolepick' : 'auth'\)/);
  assert.match(flow, /if \(stage === 'rolepick'\)/);
  assert.match(flow, /renderAuth\(authMode, authMode === 'signup' \? signupRole : undefined\)/);

  // the picker is the chapter's own screen, not a re-draw: it comes from the sign-up door chunk
  assert.match(flow, /import\('\.\.\/auth\/SignupDoor'\)\.then\(\(m\) => \(\{ default: m\.LiveRoleStep \}\)\)/);
  assert.match(door, /export const LiveRoleStep/);
  assert.match(door, /state="role"/);
  assert.match(door, /onRole=\{onRole\}/);

  // onRole only redirects the picker's own taps; the capture doors keep walking the chapter states
  assert.match(steps, /if \(onRole\) onRole\(role\.key\);/);
  assert.match(steps, /else if \(role\.key === 'student'\) go\('matric'\);/);

  // the answer preselects the real form; validation, Turnstile and submit stay there
  assert.match(shell, /startAs=\{role\}/);
  assert.match(auth, /startAs\?: 'student' \| 'lecturer' \| 'staff' \| 'applicant'/);
  assert.match(auth, /startAs === 'lecturer' \|\| startAs === 'staff' \? 'staff' : 'student'/);
  assert.ok(!/startAs[\s\S]{0,400}onSubmit=\{handleSignup\}/.test(auth), 'startAs must not touch the submit path');
});
