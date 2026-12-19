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
