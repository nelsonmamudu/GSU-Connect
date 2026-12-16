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
  assert.match(auth, /<BrandCap /);
  assert.doesNotMatch(auth, /GraduationCap/);
  assert.match(gen, /BRAND_TASSEL_PATH/);
});

test('Welcome hero tiles flow without overlap and CTAs never cover copy', () => {
  const auth = read('src/components/AuthScreen.tsx');
  const css = read('src/index.css');

  const welcome = auth.slice(
    auth.indexOf('function WelcomeStack'),
    auth.indexOf('export const AuthScreen')
  );
  assert.match(welcome, /grid w-full grid-cols-2/);
  assert.doesNotMatch(welcome, /\btop-\[/, 'tiles must not be absolutely stacked');
  assert.doesNotMatch(welcome, /Ibrahim|CSC 205|2m ago|12:24|ENV 203/, 'no invented sample data on Welcome');

  assert.doesNotMatch(auth, /pb-\[248px\]/);
  assert.doesNotMatch(auth, /fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-\[460px\]/);
  assert.match(auth, /Privacy Policy\s*<\/a>\./, 'no stray space before the period');
});

test('Welcome leads with who it is for and keeps all sign-in paths reachable', () => {
  const auth = read('src/components/AuthScreen.tsx');
  const returning = read('src/lib/returningUser.ts');

  assert.match(auth, /For GSU students and staff\./);
  assert.ok(
    auth.indexOf('For GSU students and staff.') < auth.indexOf('Continue with matric number'),
    'community line must come before the primary action'
  );
  assert.ok(
    auth.indexOf('Continue with matric number') < auth.indexOf('Staff or lecturer sign in'),
    'student action comes before the quieter staff path'
  );
  assert.match(auth, /Create account/);
  assert.match(auth, /Sign in with email/);
  assert.match(auth, /Staff or lecturer sign in/);
  assert.match(auth, /isReturningUser\(\) \? 'login' : 'welcome'/);
  assert.match(returning, /const KEY = 'gsu_returning'/);
  assert.match(read('src/App.tsx'), /rememberReturningUser\(\)/);
});

test('role segmented control and level choices are Apple pills', () => {
  const auth = read('src/components/AuthScreen.tsx');
  const css = read('src/index.css');

  assert.match(auth, /rounded-full px-3 text-\[14px\]/);
  assert.match(auth, /justify-center gap-1 rounded-full px-3/);
  assert.match(css, /\.gx-role-seg \{[\s\S]*?border-radius: 9999px;/);
  assert.match(css, /\.gx-role-seg > button\[aria-pressed="true"\] \{\s*border-radius: 9999px;/);
});

test('inset placeholders fit narrow phones and consent links open policy sheets', () => {
  const auth = read('src/components/AuthScreen.tsx');
  const css = read('src/index.css');

  for (const ph of [
    // CH1: the placeholder doubles as forgiving-input guidance (example ID or email).
    'placeholder="UG25/QAT/9101 or email"',
    'placeholder="8+ chars"',
    'placeholder="0803 123 4567"',
    'placeholder="Repeat password"',
  ]) {
    assert.ok(auth.includes(ph), `missing compact placeholder ${ph}`);
  }
  for (const clipped of [
    'UG21/CS/1001 or you@gmail.com',
    'Optional · 0803 123 4567',
    'Create account and add proof later',
    '-my-3',
  ]) {
    assert.ok(!auth.includes(clipped), `clipping/negative-margin pattern returned: ${clipped}`);
  }
  assert.doesNotMatch(
    auth,
    /onClick=\{\(e\) => e\.stopPropagation\(\)\}/,
    'stopping propagation blocks index.html [data-sheet] delegation'
  );
  assert.match(auth, /gx-policy-link inline-flex min-h-\[44px\] items-center/);
  assert.match(css, /\.gx-policy-link::after/);
  assert.doesNotMatch(css, /box-shadow: inset 0 0 0 2px var\(--color-focus\)/);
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
  assert.match(lightColors, /#f2f4f1/i);
  assert.match(darkColors, /#070a08/i);
  assert.match(app, /syncSystemChrome\(theme === 'dark'\)/);
  assert.match(html, /r\.classList\.toggle\('dark', dark\)/);
});

test('auth and status screens reset scroll on screen change', () => {
  const auth = read('src/components/AuthScreen.tsx');
  const gate = read('src/components/StatusGateScreen.tsx');
  assert.match(auth, /scrollContainerRef\.current\?\.scrollTo\(\{ top: 0, left: 0 \}\)/);
  assert.match(gate, /window\.scrollTo\(0, 0\)/);
  assert.match(gate, /isPending && !showPickers/);
  assert.doesNotMatch(gate, /break-all font-mono/);
  assert.doesNotMatch(gate, /-my-3/);
});

test('sign-in form contains the error shake and narrow-phone children without body clipping', () => {
  const auth = read('src/components/AuthScreen.tsx');
  const turnstile = read('src/components/Turnstile.tsx');
  const css = read('src/index.css');

  assert.match(auth, /gx-auth-scroll flex min-h-0 min-w-0 flex-1 flex-col/);
  assert.match(auth, /formSafeAreaX/);
  assert.match(auth, /paddingLeft: 'calc\(env\(safe-area-inset-left, 0px\) \+ 7px\)'/);
  assert.doesNotMatch(auth, /-mx-1 empty:hidden/, 'Turnstile wrapper must not add 8px outside the form');
  assert.ok(
    (auth.match(/className="w-full min-w-0 max-w-full empty:hidden"/g) || []).length >= 2,
    'both Turnstile slots must be width-bounded'
  );
  assert.match(turnstile, /className="w-full min-w-0 max-w-full"/);
  assert.match(
    css,
    /\.gx-auth-scroll \{[\s\S]*?margin-inline: -7px;[\s\S]*?overflow-x: hidden;[\s\S]*?overflow-x: clip;/
  );
  const label = css.slice(css.indexOf('.gx-inset-label {'), css.indexOf('@media (min-width: 400px)', css.indexOf('.gx-inset-label {')));
  assert.doesNotMatch(label, /^\s*width: 82px;/m, 'fixed label width clips large Android text');
  assert.match(label, /min-width: 82px;/);
  assert.match(label, /max-width: 60%;/);
  assert.match(label, /overflow-wrap: anywhere;/);
});

test('Terms and Privacy sheets are summary-first and keep the full legal wording', () => {
  const html = read('index.html');

  assert.equal((html.match(/class="policy-points"/g) || []).length, 2);
  assert.equal((html.match(/<details class="policy-full">/g) || []).length, 2);
  assert.equal((html.match(/<summary>Read the full text<\/summary>/g) || []).length, 2);
  for (const chunk of html.split('class="policy-points"').slice(1)) {
    const list = chunk.slice(0, chunk.indexOf('</ul>'));
    assert.equal((list.match(/<li>/g) || []).length, 3, 'three plain points per sheet');
  }
  const legal = html
    .split('class="policy-legal"')
    .slice(1)
    .map((chunk) => chunk.slice(0, chunk.indexOf('</div>')));
  assert.equal(legal.length, 2);
  assert.equal((legal[0].match(/<p>/g) || []).length, 8, 'all 8 Privacy Policy paragraphs');
  assert.equal((legal[1].match(/<p>/g) || []).length, 6, 'all 6 Terms of Use paragraphs');

  for (const clause of [
    'No date of birth is collected: we ask only for a yes/no confirmation that you are 18 or older.',
    'Chats are access-controlled but are not end-to-end encrypted; authorised administrative moderation may occur.',
    'failed cleanup or backups may affect actual deletion timing.',
    'The app is not a substitute for qualified legal advice about your rights.',
    'It has no official relationship with, and is not operated or endorsed by, Gombe State University.',
    'Accounts are not created for anyone under 18.',
    'The date and the policy version you accepted are recorded with your account.',
    'This independent service is provided without a promise of uninterrupted access.',
  ]) {
    assert.ok(html.includes(clause), `legal wording must stay verbatim: ${clause}`);
  }
  assert.match(html, /button:not\(\[disabled\]\), summary/);
  assert.match(html, /el\.tagName === 'SUMMARY' \|\| !details \|\| details\.open/);
});
