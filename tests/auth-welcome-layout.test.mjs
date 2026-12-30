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

test('Welcome matches The Door Book: centred hero, three doors and calm copy', () => {
  const auth = read('src/components/AuthScreen.tsx');
  const css = read('src/styles/door.css');
  const launch = read('src/components/launch/LaunchFlow.tsx');

  assert.match(auth, /className="welcome-hero"/);
  assert.match(auth, /className="welcome-icon"/);
  // Three floating Door Book cards (Opening the app, PR #319) sit in the hero.
  assert.equal((auth.match(/welcome-float glass/g) || []).length, 3);
  for (const copy of [
    'GSU Connect',
    'The social network of Gombe State University',
    'Create account',
    'I already have an account',
    'Just looking around',
    'Independent product, not affiliated with GSU.',
    'data-sheet="terms"',
    'data-sheet="community-guidelines"',
  ]) {
    assert.ok(auth.includes(copy) || launch.includes(copy), `Welcome must include Door Book copy: ${copy}`);
  }
  // 'Notices, classmates…' (AuthScreen, #319) and 'Your campus. Your people.' (LaunchFlow,
  // chapter 01) are Door Book copy now; they are no longer old copy.
  for (const old of [
    'Campus life, connected.',
    'For GSU students and staff.',
    'Continue with matric number',
    'Staff or lecturer sign in',
    'WelcomeStack',
    'Sign in with email',
  ]) {
    assert.ok(!auth.includes(old), `old Welcome copy must be gone: ${old}`);
  }
  assert.match(css, /\.auth-zip\.auth-welcome \{/);
  assert.match(css, /\.auth-welcome \.canvas \{[\s\S]*?linear-gradient\(180deg/);
  assert.match(css, /\.welcome-hero \{[\s\S]*?height: 420px/);
  assert.doesNotMatch(css, /\.welcome-float \{/);
  assert.match(auth, /welcome-icon/);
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
    'New here? Create account',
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
  const app = read('src/App.tsx');
  const html = read('index.html');

  assert.match(main, /registerPlugin\(SystemChromePlugin\.class\)/);
  assert.match(main, /setVerticalScrollBarEnabled\(false\)/);
  assert.match(plugin, /setAppearanceLightStatusBars\(!dark\)/);
  assert.match(plugin, /setAppearanceLightNavigationBars\(!dark\)/);
  assert.match(lightColors, /#ffffff/i);
  assert.match(darkColors, /#000000/i);
  assert.match(read('src/components/shell/MainShell.tsx'), /syncSystemChrome\(theme === 'dark'\)/);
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

test('Terms, Privacy and Community Guidelines sheets are summary-first and keep the full legal wording', () => {
  const html = read('index.html');

  assert.equal((html.match(/class="policy-points"/g) || []).length, 3);
  assert.equal((html.match(/<details class="policy-full">/g) || []).length, 3);
  assert.match(html, /<summary>Read the full policy<\/summary>/);
  assert.match(html, /<summary>Read the full terms<\/summary>/);
  assert.match(html, /<summary>Read the full guidelines<\/summary>/);
  for (const chunk of html.split('class="policy-points"').slice(1)) {
    const list = chunk.slice(0, chunk.indexOf('</ul>'));
    assert.equal((list.match(/<li>/g) || []).length, 3, 'three plain points per sheet');
  }
  const legal = html
    .split('class="policy-legal"')
    .slice(1)
    .map((chunk) => chunk.slice(0, chunk.indexOf('</div>')));
  assert.equal(legal.length, 3);
  assert.ok((legal[0].match(/<p>/g) || []).length >= 3, 'full privacy legal wording');
  assert.ok((legal[1].match(/<p>/g) || []).length >= 2, 'full terms legal wording');
  assert.ok((legal[2].match(/<p>/g) || []).length >= 2, 'full guidelines legal wording');

  for (const clause of [
    'v2026-12-24',
    'not affiliated with, and is not endorsed by, Gombe State University',
    'Chats are protected by access rules. They are not end-to-end encrypted.',
    'We do not read your phone contacts.',
    'Nigeria Data Protection Act',
    'You must be 16 or older to use GSU Connect.',
    'It has no official relationship with Gombe State University.',
    'We record the version you accept and the date.',
  ]) {
    assert.ok(html.includes(clause), `legal wording must stay present: ${clause}`);
  }
  assert.match(html, /button:not\(\[disabled\]\), summary/);
  assert.match(html, /el\.tagName === 'SUMMARY' \|\| !details \|\| details\.open/);
});
