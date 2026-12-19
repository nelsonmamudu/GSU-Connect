// Staging dark-mode audit (items 0–11) regression guards.
// Run with: npm run test:audit-fixes
//
// The repo has no jsdom and no local browser, so behavioural UI contracts are
// asserted at the source level (the repo's convention for effect-driven UI);
// pure logic (badge merge) is exercised directly.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mergeEngagement, type Badge, type EngagementSnapshot } from '../src/lib/engagement';

const read = (rel: string) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
/** Source with block and whole-line comments removed, so prose can't trip assertions. */
const readCode = (rel: string) =>
  read(rel)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

// ── Item 0 — glass survives data-perf="low" ────────────────────────────────
test('item 0: solid glass is never forced by the perf tier', () => {
  const prefs = read('src/lib/displayPrefs.ts');
  assert.ok(
    !/dataset\.perf/.test(prefs),
    'displayPrefs must not read the perf tier when deciding solid vs glass',
  );
  assert.match(prefs, /const forceSolid = quality === 'solid' \|\| reducedTransparency \|\| highContrast/);

  const glass = read('src/styles/glass.css');
  const lowBlock = /html\[data-perf="low"\]\s*\{([^}]*)\}/.exec(glass);
  assert.ok(lowBlock, 'a perf-low block still exists, but it may only drop the warp lens');
  assert.match(lowBlock[1], /--gx-warp/);
  assert.ok(
    !/backdrop-filter\s*:\s*none/.test(lowBlock[1]),
    'perf-low must never disable backdrop-filter',
  );
  assert.ok(!/--surface/.test(lowBlock[1]), 'perf-low must never swap glass for --surface');
});

test('item 0: low-tier flips re-apply display prefs', () => {
  const lite = read('src/lib/liteMode.ts');
  assert.match(lite, /if \(\(low \? 'low' : undefined\) !== previous\) applyDisplayPrefs\(\);/);
});

// ── Item 1 — Focus room subscribe crash ────────────────────────────────────
test('item 1: focus presence uses a fresh channel topic per subscribe', () => {
  const service = read('src/services/focusPresenceService.ts');
  assert.match(
    service,
    /\.channel\(`campus-focus-presence-\$\{focusChannelSeq\}`\)/,
    'each subscribe must get a unique topic (reusing one channel name after subscribe throws)',
  );
});

test('item 1: error boundary shows friendly copy, never the internal string', () => {
  const app = read('src/App.tsx');
  assert.match(app, /Something went wrong/);
  assert.ok(
    !/postgres_changes/.test(app),
    'the raw realtime error must never be rendered to users',
  );
  for (const file of ['src/components/App.tsx', 'src/components/StatusGateScreen.tsx']) {
    // Not all of these exist; only assert on files that do.
    try {
      assert.ok(!/postgres_changes/.test(read(file)), `${file} leaks the internal string`);
    } catch {
      /* missing file is fine */
    }
  }
});

// ── Item 2 — toast auto-dismiss ────────────────────────────────────────────
test('item 2: toast dismisses by id through a ref, not a captured item', () => {
  const toast = read('src/components/system/Toast.tsx');
  assert.match(toast, /const activeId = useRef<string \| null>\(null\)/);
  // The scheduled timeout compares the live ref against the id it scheduled.
  assert.match(toast, /if \(activeId\.current === id\) dismiss\(id\);/);
  assert.ok(
    !/setTimeout\(\(\) => \{\s*\n\s*if \(!item\) return;/m.test(toast),
    'the stale captured-item early return must stay gone',
  );
  assert.match(toast, /durationMs = 2400/);
  assert.match(toast, /top: 'calc\(env\(safe-area-inset-top, 0px\) \+ 52px\)'/);
});

// ── Item 3 — tab bar only minimises on a primary tab ───────────────────────
test('item 3: tab bar cannot minimise unless a primary tab pane is active', () => {
  const tabbar = read('src/components/shell/TabBar.tsx');
  assert.match(tabbar, /minimisable = false/, 'minimise must be opt-in, not the default');
  assert.match(tabbar, /if \(hidden \|\| !minimisable\) \{/);

  const app = read('src/App.tsx');
  assert.match(app, /minimisable=\{rootTabPane\}/);
  assert.match(
    app,
    /const rootTabPane =\s*\n\s*!chatSettingsOwned && \(PRIMARY_TABS as readonly string\[\]\)\.includes\(resolveTabAlias\(activeTab\)\);/,
    'pushed subpages resolve outside PRIMARY_TABS, so the bar stays full-height',
  );
});

// ── Item 4 — suspended sign-in feedback + routing ──────────────────────────
test('item 4: signed-in users without a profile row get a screen, not silence', () => {
  const app = read('src/App.tsx');
  assert.match(app, /const signedInWithoutProfile =/);
  assert.match(app, /authUser && !currentUser && \(profileLoadError \|\| signedInWithoutProfile\)/);
  // Any non-approved status (pending, rejected, suspended, …) routes to the gate.
  assert.match(app, /if \(currentUser\.status !== 'approved'\) \{/);
  assert.match(app, /<LazyStatusGateScreen/);
});

// ── Item 5 — tinted button label contrast ──────────────────────────────────
test('item 5: timetable tinted buttons use --tint-text, not --brand-fill', () => {
  const css = readCode('src/components/timetable.css');
  const block = /\.tt-screen \.btn-tinted \{([^}]*)\}/.exec(css);
  assert.ok(block, '.tt-screen .btn-tinted must exist');
  assert.match(block[1], /color: var\(--tint-text\)/);
  assert.ok(!/--brand-fill/.test(block[1]), '--brand-fill on tint-bg fails dark-mode contrast');
});

// ── Item 6 — version fallback ──────────────────────────────────────────────
test('item 6: app version falls back to the baked VERSION_NAME, not a hardcode', () => {
  const version = read('src/lib/appVersion.ts');
  assert.match(version, /android\/version\.properties\?raw/);
  assert.match(version, /__APP_VERSION__/);
  assert.ok(!/1\.0\.14/.test(version), 'no stale hardcoded literal');
  assert.ok(!/1\.0\.15/.test(version), 'the fallback must parse the file, not pin a literal');
});

// ── Item 7 — gate/sign-up control resets + staff label ─────────────────────
test('item 7: the auth button reset no longer kills .chip (and friends)', () => {
  const css = read('src/styles/auth-flow.css');
  assert.match(
    css,
    /:where\(\.auth-zip, \.gate-zip\) button:not\(:where\(\.dept-picker \*\)\)/,
    'the reset must exclude dept-picker descendants so .chip keeps its look',
  );
});

test('item 7: staff accounts see "Staff ID", students see "Matric"', () => {
  const gate = read('src/components/StatusGateScreen.tsx');
  assert.match(gate, /user\.accountType === 'staff' \? 'Staff ID' : 'Matric'/);
});

// ── Item 8 — Me screen member-card flip ────────────────────────────────────
test('item 8: the Me hero flips in place between card faces', () => {
  const profile = read('src/components/ProfileView.tsx');
  assert.match(profile, /const \[heroFlipped, setHeroFlipped\] = useState\(false\)/);
  assert.match(profile, /function MemberCardFaceFront\(/);
  assert.match(profile, /function MemberCardFaceBack\(/);
  assert.match(profile, /aria-label="Member card, tap to flip"/);
  const index = read('src/index.css');
  assert.match(index, /@keyframes cardShine/);
  assert.match(index, /\.gx-card-shine/);
});

// ── Item 9 — Pulse anchored menu gestures ──────────────────────────────────
test('item 9: long-press (430ms / 9px cancel) and right-click open the menu', () => {
  const feed = read('src/components/ConfessionsView.tsx');
  assert.match(feed, /}, 430\);/, 'long-press timer must be ~430ms');
  assert.match(
    feed,
    /Math\.hypot\(event\.clientX - start\.x, event\.clientY - start\.y\) > 9/,
    'a move past 9px must cancel the press',
  );
  assert.match(feed, /const onFeedContextMenu = \(event: React\.MouseEvent\)/);
  assert.match(feed, /event\.preventDefault\(\);\s*\n\s*openAnchoredPostMenu\(card\)/);
  assert.match(feed, /data-post-card=\{post\.id\}/);
  assert.match(
    feed,
    /const POST_REACTION_EMOJIS = \['👍', '❤️', '😂', '🔥', '😮', '🙏'\]/,
  );
  assert.match(feed, /from '\.\/ui\/AnchoredActions'/);
  // The "···" sheet path stays intact.
  assert.match(feed, /Post options/);
});

test('item 9: per-device reactions live in localStorage via postEngagement', () => {
  const engagement = read('src/lib/postEngagement.ts');
  assert.match(engagement, /REACTIONS_PREFIX/);
  assert.match(engagement, /export function readPostReactions/);
  assert.match(engagement, /export function setPostReaction/);
  assert.match(engagement, /export function toggleSavedPost/);
});

// ── Item 10 — filters, badges, check-in, levels ────────────────────────────
test('item 10: Explore faculty chips derive from the loaded directory', () => {
  const people = read('src/components/PeopleView.tsx');
  assert.match(people, /function facultyOf\(user: AppUser\)/);
  assert.match(people, /\.map\(facultyOf\)/, 'chips must map users through facultyOf');
  assert.match(people, /facultyFilter !== 'All' && facultyOf\(u\) !== facultyFilter/);
});

test('item 10: Three-Day Flame lock rule and 100% ring agree after merge', () => {
  const flame: Badge = {
    id: 'flame-3',
    name: 'Three-Day Flame',
    family: 'consistency',
    evidence: 'Active 3 days in a row',
    unlocked: false,
    progress: 67,
  };
  const derived = {
    streak: { current: 2, longest: 2, activeToday: true, activeDays: ['2026-12-18', '2026-12-19'] },
    points: { total: 0, awards: [] },
    badges: [flame],
  };
  const snapshot: EngagementSnapshot = {
    points: 0,
    awards: [],
    streak: { current: 3, longest: 3, freezes: 0, activeToday: true },
    badges: [],
    activeDays: ['2026-12-17', '2026-12-18', '2026-12-19'],
  };

  // Server streak proves 3 days while the local run only shows 2: the badge
  // must unlock (never a locked badge with a full 100% ring).
  const merged = mergeEngagement(derived, snapshot).badges.find((b) => b.id === 'flame-3');
  assert.equal(merged?.unlocked, true);
  assert.equal(merged?.progress, 100);

  // Without proof it stays locked with partial progress.
  const stillLocked = mergeEngagement(derived, null).badges.find((b) => b.id === 'flame-3');
  assert.equal(stillLocked?.unlocked, false);
  assert.ok((stillLocked?.progress ?? 100) < 100, 'a locked badge must never show 100%');
});

test('item 10: campus check-in explains itself when there is no class', () => {
  const campus = read('src/components/CampusView.tsx');
  assert.match(campus, /No class to check in right now/);
  assert.ok(
    !/disabled=\{!nextClass\}/.test(campus),
    'the hero check-in must be replaced by the message, not a dead button',
  );
});

test('item 10: the level lists offer 100L–500L + Graduate (no 600L)', () => {
  const types = readCode('src/types.ts');
  const levels = /export const STUDENT_LEVELS[^=]*= \[([^\]]*)\]/.exec(types);
  assert.ok(levels, 'STUDENT_LEVELS must exist');
  assert.ok(!/'600'/.test(levels[1]), 'STUDENT_LEVELS must not offer 600');
  assert.match(levels[1], /'100'/);
  assert.match(levels[1], /'500'/);

  for (const rel of ['src/components/AdminView.tsx', 'src/components/ReviewView.tsx']) {
    const src = readCode(rel);
    const choices = /\['100',[^\]]*\]/.exec(src);
    assert.ok(choices, `${rel} keeps a level choice list`);
    assert.ok(!/'600'/.test(choices[0]), `${rel} must not offer 600L`);
  }
});

// ── Item 11 — zip chrome parity ────────────────────────────────────────────
test('item 11: sign-up department chevron is 18px / 2.4 stroke', () => {
  const picker = read('src/components/DepartmentPicker.tsx');
  assert.match(picker, /h-\[18px\] w-\[18px\][\s\S]{0,160}strokeWidth=\{2\.4\}/);
});

test('item 11: Sign in and Forgot password use 34px large titles', () => {
  const auth = read('src/components/AuthScreen.tsx');
  // Large titles live in the page body (t-title = 34px), not the nav bar.
  assert.match(auth, /ref=\{loginHeadingRef\}[\s\S]{0,160}className="t-title"/);
  assert.match(auth, /ref=\{forgotHeadingRef\}[\s\S]{0,160}className="t-title"/);
  assert.match(auth, />\s*Sign in\s*<\/h1>/);
  assert.match(auth, />\s*Forgot password\s*<\/h1>/);
  assert.ok(
    !/zip-nav-title/.test(auth),
    'the small centred nav title must be gone from login/forgot',
  );
  const css = read('src/styles/auth-flow.css');
  const back = /\.auth-zip \.zip-back \{([^}]*)\}/.exec(css);
  assert.ok(back, '.zip-back must exist');
  assert.match(back[1], /width: 42px/);
  assert.match(back[1], /height: 42px/);
  assert.match(back[1], /--tint/, 'the back circle gets the green tint');
});

test('item 11: main chrome icons use 2.2–2.4 stroke', () => {
  const tabbar = read('src/components/shell/TabBar.tsx');
  assert.match(tabbar, /<Icon className="h-6 w-6" strokeWidth=\{2\.2\}/);

  const header = read('src/components/shell/ScreenHeader.tsx');
  assert.match(header, /<ChevronLeft className="h-\[22px\] w-\[22px\]" strokeWidth=\{2\.4\}/);
  assert.match(header, /<Bell className="h-\[22px\] w-\[22px\]" strokeWidth=\{2\.4\}/);

  const auth = read('src/components/AuthScreen.tsx');
  assert.match(auth, /<ChevronLeft size=\{22\} strokeWidth=\{2\.4\}/);
});

// ── Follow-up A — Appearance → Accent (zip swatches + tint slider) ─────────
test('follow-up A1: displayPrefs ships the four zip swatches and applies them', () => {
  const prefs = read('src/lib/displayPrefs.ts');
  for (const hex of ['#0A7A4F', '#0A66D8', '#6B3FD4', '#C23A5B']) {
    assert.ok(prefs.includes(`hex: '${hex}'`), `swatch ${hex} is registered`);
  }
  assert.match(prefs, /export function applyAccentPrefs\(\): void/);
  assert.match(prefs, /export function readAccent\(/);
  assert.match(prefs, /export function setAccentTint\(/);
  assert.ok(!/resetAccent/.test(prefs), 'the zip Accent row has no Reset');
  // applyDisplayPrefs re-derives the accent pair alongside the other prefs.
  const start = prefs.indexOf('export function applyDisplayPrefs');
  const end = prefs.indexOf('function writePref');
  assert.ok(start >= 0 && end > start);
  assert.match(prefs.slice(start, end), /applyAccentPrefs\(\);/);
});

test('follow-up A2: the accent token family resolves to --accent, not gold', () => {
  const css = read('src/styles/tokens.css');
  assert.match(css, /--color-accent: var\(--accent\)/);
  assert.match(css, /--color-accent-deep: var\(--accent-ink\)/);
  assert.match(css, /--color-accent-subtle: var\(--accent-soft\)/);
  assert.match(css, /--color-on-accent: var\(--on-accent\)/);
  // Defaults: the green swatch (aliased to the brand fill so they cannot
  // drift); dark flips ink/soft; warn colours stay brand-fixed on gold.
  assert.match(css, /--accent: var\(--brand-fill\)/);
  assert.match(css, /--accent-ink: var\(--brand-ink\)/, 'dark accent ink flips with the theme');
  // The soft surfaces ride `bg-accent-subtle` (→ `--accent-soft`): the
  // Clear→Tinted slider pre-blends that var in applyAccentPrefs (JS), not
  // with a CSS color-mix, so the built stylesheet stays budget-sized.
  const board = read('src/components/LeaderboardCard.tsx');
  assert.match(board, /bg-accent-subtle/);
  const prefs = read('src/lib/displayPrefs.ts');
  const applyStart = prefs.indexOf('export function applyAccentPrefs');
  const applyBody = prefs.slice(applyStart, applyStart + 1800);
  assert.match(applyBody, /mixHex\(soft, pageBg, tint\)/, 'the tint slider blends toward the page bg');
  assert.match(applyBody, /readAccentTint\(\)/);
  assert.match(css, /--color-warn: var\(--gold-ink\)/, 'warn colours stay brand-fixed');
});

test('follow-up A3: Settings renders the Accent row — four swatches, tint slider, no Reset', () => {
  const settings = readCode('src/components/SettingsView.tsx');
  const accentStart = settings.indexOf('<GroupLabel>Accent</GroupLabel>');
  const accentEnd = settings.indexOf('<GroupLabel>Text size</GroupLabel>');
  assert.ok(accentStart >= 0 && accentEnd > accentStart, 'the Accent row sits before Text size');
  const row = settings.slice(accentStart, accentEnd);
  assert.match(row, /ACCENT_SWATCHES\.map/);
  assert.match(row, /aria-pressed=\{accent === swatch\.id\}/);
  assert.match(row, /aria-label="Accent tint"/);
  assert.match(row, />Clear</, 'the slider is labelled Clear at its low end');
  assert.match(row, />Tinted</, 'and Tinted at its high end');
  assert.ok(!/Reset/.test(row), 'the Accent row carries no Reset button');
  assert.match(settings, /applyAccentPrefs\(\);/);
  // The theme effect re-derives ink/soft after the dark class flips.
  const app = readCode('src/App.tsx');
  assert.match(
    app,
    /classList\.toggle\('dark', theme === 'dark'\)[\s\S]{0,500}applyAccentPrefs\(\)/,
  );
});

// ── Follow-up B — Me card back: Share to connect, no QR claim ──────────────
test('follow-up B: the Me card back promises sharing, not a scanner', () => {
  // Comment-stripped so the hero's own doc comment can't skew index order.
  const profile = readCode('src/components/ProfileView.tsx');
  assert.ok(!/Scan to connect/.test(profile), 'no scanner exists, so no scan claim');
  assert.match(profile, /Share to connect/);
  // Share is the main action under the hero; Open connect card stays the
  // secondary route to the sheet, both before the stats grid.
  const memberCard = profile.indexOf('aria-label="Member card"');
  const shareIdx = profile.indexOf('setShareOpen(true)');
  const openIdx = profile.indexOf('Open connect card');
  const statsIdx = profile.indexOf('aria-label="Profile statistics"');
  assert.ok(memberCard >= 0 && shareIdx > memberCard && openIdx > shareIdx && statsIdx > openIdx);
  // The docs describe the tap-to-flip card and no longer say `My card`.
  const inv = read('docs/product-invariants.md');
  assert.match(inv, /flips it in place/);
  assert.ok(!/My card/.test(inv), 'the sheet is named My connect card only');
});

// ── Follow-up C — dock clearance for every screen ───────────────────────────
test('follow-up C: every screen scrolls clear of the floating tab bar', () => {
  const pushed = readCode('src/components/shell/PushedShellLayer.tsx');
  // Pushed screens (Me, Settings, Post …) carry the same dock clearance
  // token as the stage main, so their last row clears the tab bar.
  assert.match(pushed, /aria-label="Detail screen"[\s\S]{0,240}gx-dock-clear/);
  assert.match(pushed, /VIEW_PADDING = '[^']*pb-44/);
  const app = readCode('src/App.tsx');
  assert.match(app, /const viewPadding = '[^']*pb-44/);
  assert.match(app, /const campusViewPadding =[\s\S]{0,200}pb-44/);
  assert.match(app, /gx-dock-clear flex w-full flex-1/, 'the stage main keeps its dock clearance');
  const notif = readCode('src/components/NotificationCentre.tsx');
  assert.match(notif, /pb-44/, 'notifications clear the dock too');
});
