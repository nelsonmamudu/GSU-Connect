// Local render/source checks only: these do not exercise live APIs or RLS.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('app shell has no marketplace or rides tabs or screen entry points', () => {
  const source = readFileSync(new URL('../src/components/shell/MainShell.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /id:\s*['"](?:marketplace|rides)['"]/);
  assert.doesNotMatch(source, /activeTab\s*===\s*['"](?:marketplace|rides)['"]/);
  assert.doesNotMatch(source, /<Lazy(?:Marketplace|RidesErrands)View/);
});

test('the anonymous feed stays hidden while Agora calls are wired into the shell', () => {
  const source = readFileSync(new URL('../src/components/shell/MainShell.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /id:\s*['"]confessions['"]/);
  assert.doesNotMatch(source, /activeTab\s*===\s*['"]confessions['"]/);
  assert.match(source, /onStartVoiceCall\s*=/);
  assert.match(source, /<LazyCallsManager/);
  assert.match(source, /onIncomingCalls:\s*\(calls\)\s*=>\s*setIncomingCalls\(calls\)/);
});

test('entry copy reflects the approved product promise', () => {
  const source = readFileSync(new URL('../src/components/AuthScreen.tsx', import.meta.url), 'utf8');
  // Door Book Welcome copy: The social network of Gombe State University.
  const welcome = readFileSync(new URL('../src/components/launch/LaunchFlow.tsx', import.meta.url), 'utf8');
  assert.match(welcome, /The social network of Gombe State University/);
  assert.match(welcome, /I already have an account/);
  assert.match(source, /Create account/);
  assert.match(source, /GSU Connect/);
  assert.doesNotMatch(source, /Your campus\. Your people\./);
  assert.doesNotMatch(source, /Campus life, connected\./);
});

test('repository metadata and entry copy do not claim an official GSU relationship', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /official student messenger/i);
  assert.match(html, /independent, student-built/i);
  assert.match(html, /not affiliated with or endorsed by GSU/i);
  const auth = readFileSync(new URL('../src/components/AuthScreen.tsx', import.meta.url), 'utf8');
  assert.match(auth, /Independent, student-built\. Not affiliated with, endorsed by or operated by Gombe State University\./);
  assert.match(html, /no official relationship with Gombe State University/i);
  const profile = readFileSync(new URL('../src/components/ProfileView.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(profile, /marketplace, and confessions/i);
});

test('feature registry defaults keep deferred tables out of normal loading', () => {
  // One registry: src/config/features.ts. Its defaults are read per key from the block.
  const registry = readFileSync(new URL('../src/config/features.ts', import.meta.url), 'utf8');
  const defaultOf = (key: string) => {
    const at = registry.search(new RegExp(`^  ${key}: \\{`, 'm'));
    assert.ok(at >= 0, `${key} must be in the registry`);
    const rest = registry.slice(at + 1);
    const next = rest.search(/^  \w+: \{/m);
    return (next > 0 ? rest.slice(0, next) : rest).match(/defaultEnabled: (true|false)/)?.[1];
  };
  // Every feature ships switched on (launch rule, 2026-12-27): Market and Rides & Errands are on.
  for (const feature of ['marketplace', 'rides_errands']) {
    assert.equal(defaultOf(feature), 'true', `${feature} ships on by default`);
  }
  for (const feature of ['anonymous_comments']) {
    assert.equal(defaultOf(feature), 'false', `${feature} must stay off by default`);
  }
  // Shipped in the first release: confessions, moments, class check-in and creator tips are on.
  for (const feature of ['moments', 'confessions', 'class_checkin', 'creator_tips']) {
    assert.equal(defaultOf(feature), 'true', `${feature} ships on`);
  }
  // Agora calls and Live rooms ship on, with server-side triggers.
  for (const feature of ['voice_calls', 'live_rooms']) {
    assert.equal(defaultOf(feature), 'true', `${feature} ships on`);
  }
  const flags = readFileSync(new URL('../src/lib/featureFlags.ts', import.meta.url), 'utf8');
  assert.match(flags, /supabase\.rpc\('feature_flags_public'\)/);
  assert.match(flags, /featureDefault\(key\)/);
  const service = readFileSync(new URL('../src/services/supabaseService.ts', import.meta.url), 'utf8');
  assert.match(service, /if \(featureEnabled\('marketplace'\)\) refreshMarketplace\(\)/);
  assert.match(service, /if \(featureEnabled\('rides_errands'\)\) refreshRideErrands\(\)/);
  assert.match(service, /if \(LAUNCH_SCOPE\.anonymousFeed\) refreshConfessions\(\)/);
  assert.match(service, /if \(featureEnabled\('voice_calls'\)\) refreshIncomingCalls\(\)/);
});

test('terms, privacy, community guidelines and support are reachable before signup', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const auth = readFileSync(new URL('../src/components/AuthScreen.tsx', import.meta.url), 'utf8');
  assert.match(auth, /data-sheet="terms"/);
  assert.match(auth, /data-sheet="privacy"/);
  assert.match(auth, /data-sheet="community-guidelines"/);
  assert.match(auth, />Terms</);
  assert.match(auth, />Privacy Policy</);
  assert.match(auth, />Community Guidelines</);
  assert.match(html, /id="sheet-terms" hidden/);
  assert.match(html, /id="sheet-privacy" hidden/);
  assert.match(html, /id="sheet-community-guidelines" hidden/);
  assert.match(html, /mailto:support@gsuconnect.com/);
});

test('pre-signup privacy copy explains independent operation and data handling', () => {
  const policy = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(policy, /not run by Gombe State University and is not endorsed by the university/);
  assert.match(policy, /not end-to-end encrypted/);
  // The promise has to match what account deletion can actually deliver.
  assert.match(policy, /We keep the moderation log and the consent record/);
  assert.match(policy, /Remove any photo or file you want gone before you delete your account/);
  assert.match(policy, /You must be 16 or older to use GSU Connect/);
  // Every external service the stack touches must be named, not just Supabase.
  assert.match(policy, /Who stores data for us/);
  assert.match(policy, /Backblaze B2/);
  assert.match(policy, /Firebase Cloud Messaging/);
  assert.match(policy, /Brevo/);
  assert.match(policy, /Vercel/);
});

test('GPA calculator clearly labels estimates as unofficial', () => {
  const source = readFileSync(new URL('../src/components/GpaCalculatorScreen.tsx', import.meta.url), 'utf8');
  assert.match(source, /Sample figures only\. Always confirm results on the university portal\./);
});

test('Pushed Library, GPA, and Study partners headers use title-only copy', () => {
  const source = readFileSync(new URL('../src/components/shell/PushedShellLayer.tsx', import.meta.url), 'utf8');
  const libraryStart = source.indexOf("if (tab === 'library' || tab === 'academics')");
  const gpaStart = source.indexOf("if (tab === 'gpa')", libraryStart);
  const partnersStart = source.indexOf("if (tab === 'partners')", gpaStart);
  const libraryHeader = source.slice(libraryStart, gpaStart);
  const gpaHeader = source.slice(gpaStart, partnersStart);
  assert.match(libraryHeader, /title="Library"/);
  assert.doesNotMatch(libraryHeader, /subtitle=/);
  assert.match(gpaHeader, /title="GPA calculator"/);
  assert.match(gpaHeader, /className="glass ds-header-capsule"/);
  assert.match(gpaHeader, /aria-label="Add course"/);
  const partnersEnd = source.indexOf("if (tab === 'profile')", partnersStart);
  const partnersHeader = source.slice(partnersStart, partnersEnd);
  assert.match(partnersHeader, /title="Study partners"/);
  assert.doesNotMatch(partnersHeader, /subtitle=/);
});

test('notification settings are backend-backed and present no dead toggles', () => {
  const settings = readFileSync(new URL('../src/components/SettingsView.tsx', import.meta.url), 'utf8');
  // Every category switch persists via saveNotificationPreferences and push
  // permission uses pushEnable / pushDisable — no localStorage-only fakes.
  //
  // Those two replaced enablePush / disablePush, which wrote only the device row
  // and left notification_preferences.push_enabled behind, so a sheet-initiated
  // enable registered a device while the toggle still read OFF.
  assert.match(settings, /saveNotificationPreferences/);
  assert.match(settings, /pushEnable/);
  assert.match(settings, /pushDisable/);
  // The old names must not creep back: they exist only as private helpers now.
  assert.doesNotMatch(settings, /\benablePush\b/);
  assert.doesNotMatch(settings, /\bdisablePush\b/);
  assert.doesNotMatch(settings, /gsu_notification_prefs_/);
  assert.doesNotMatch(settings, /soundAlerts|announcementsAndTimetable/);
});

test('Explore uses its zip layout, preserves directory actions, and gates deferred views', () => {
  const explore = readFileSync(new URL('../src/components/shell/ExploreView.tsx', import.meta.url), 'utf8');
  const people = readFileSync(new URL('../src/components/PeopleView.tsx', import.meta.url), 'utf8');
  const styles = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  assert.match(explore, /key: 'people', label: 'People'/);
  assert.match(explore, /key: 'market', label: 'Market'/);
  assert.match(explore, /key: 'rides', label: 'Rides'/);
  assert.match(explore, /key: 'live', label: 'Live'/);
  assert.match(explore, /useFeatures\(\['marketplace', 'rides_errands', 'live_rooms'\]\)/);
  assert.match(explore, /Search people, notices, files/);
  assert.match(explore, /variant="zipExplore"/);
  assert.match(explore, /featureEnabled\('marketplace'\)/);
  assert.match(explore, /featureEnabled\('rides_errands'\)/);
  assert.doesNotMatch(explore, /MarketplaceView|RidesErrandsView/);
  assert.match(people, /openOrCreateDmChat\(currentUser, target\)/);
  assert.match(people, /setProfileModalUid\(person.uid\)/);
  assert.match(people, /Edit courses/);
  assert.doesNotMatch(`${explore}\n${people}`, /gx-(?:dir|buddy|search|press)/);
  assert.doesNotMatch(styles, /\.gx-(?:dir|buddy|search-short)/);
});

test('Settings exposes a Language push with Hausa marked Coming soon and not selectable yet', () => {
  const settings = readFileSync(new URL('../src/components/SettingsView.tsx', import.meta.url), 'utf8');
  const appRows = settings.match(/const appRows = \[([\s\S]*?)\] as const;/)?.[1] ?? '';
  assert.match(appRows, /title: 'Language'[^}]*destination: 'settings\/language'/);
  assert.match(settings, /onNavigate\(row\.destination\)/);
  assert.match(settings, /page === 'language'/);
  assert.match(settings, /Hausa/);
  assert.match(settings, /Coming soon/);
  assert.match(settings, /aria-disabled="true"/);
  // English stays the only active language until a real Hausa catalog ships.
  assert.doesNotMatch(settings, /i18n\.changeLanguage|setLocale\(['"]ha['"]\)/);
});

test('Settings routes About separately, keeps the account-session action scoped, and uses pushed large headers', () => {
  const settings = readFileSync(new URL('../src/components/SettingsView.tsx', import.meta.url), 'utf8');
  const navigation = readFileSync(new URL('../src/components/shell/PushedShellLayer.tsx', import.meta.url), 'utf8');
  const aboutRowsStart = settings.indexOf("const aboutRows = [");
  const settingsRoot = settings.slice(aboutRowsStart, settings.indexOf("body = (", aboutRowsStart));
  assert.match(settingsRoot, /title: 'About GSU Connect'[^\n]*destination: 'settings\/about'/);
  assert.match(settings, /page === 'about'/);
  assert.match(settings, /Version \{APP_VERSION\}/);
  assert.match(settings, /Independent and student-built[\s\S]*?Gombe State University/);
  assert.match(settings, /Terms of use[\s\S]*?Privacy policy/);
  assert.match(settings, /Sign out of all devices/);
  const security = settings.slice(settings.indexOf("page === 'security'"), settings.indexOf("page === 'data'"));
  assert.match(security, /Sign out of all devices/);
  assert.match(navigation, /tab === 'settings' \|\| tab\.startsWith\('settings\/'\) \? 'large' : 'compact'/);
  assert.match(navigation, /about: 'About'/);
});

test('Pushed Search keeps recents clearable, offers campus trend chips and shows four result skeleton rows', () => {
  const search = readFileSync(new URL('../src/components/SearchScreen.tsx', import.meta.url), 'utf8');
  assert.match(search, /aria-label="Clear recent searches"/);
  assert.match(search, /Trending on campus/);
  assert.match(search, /fetchTrendingTopics\(6\)/);
  assert.doesNotMatch(search, /Registration deadline/);
  assert.match(search, /Array\.from\(\{ length: 4 \}/);
  assert.match(search, /onOpenNotice\(n\.id\)/);
  assert.match(search, /onOpenPost\(p\.id\)/);
  assert.match(search, /setPreviewResource\(f\)/);
});

test('Focus Room records real streak activity, handles Android back, and ships no prototype people', () => {
  const room = readFileSync(new URL('../src/components/FocusRoomScreen.tsx', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../src/components/shell/MainShell.tsx', import.meta.url), 'utf8');
  const lib = readFileSync(new URL('../src/lib/focusRoom.ts', import.meta.url), 'utf8');
  assert.match(room, /recordFocusSessionComplete\(userId\)/);
  assert.match(room, /useAndroidBack\(/);
  assert.match(room, /streak=\{streak\}|streak\.current/);
  assert.match(app, /streak=\{engagement\.streak\}/);
  assert.match(app, /onOpenFocusRoom=\{openFocusRoom\}/);
  assert.match(lib, /FOCUS_TOTAL_SECONDS = 25 \* 60/);
  assert.doesNotMatch(room, /hauwa|musa|zainab|12-day/i);
});

test('Library saves files to IndexedDB for offline preview and data saver caps images at 480px', () => {
  const repo = readFileSync(new URL('../src/components/RepositoryView.tsx', import.meta.url), 'utf8');
  const offline = readFileSync(new URL('../src/lib/offlineLibrary.ts', import.meta.url), 'utf8');
  const variants = readFileSync(new URL('../src/lib/imageVariants.ts', import.meta.url), 'utf8');
  const moments = readFileSync(new URL('../src/components/MomentsStrip.tsx', import.meta.url), 'utf8');
  assert.match(repo, /useOfflineLibrary\(currentUser\.uid\)/);
  assert.match(repo, /getOfflineResourceBlob\(currentUser\.uid, item\.id\)/);
  assert.match(repo, /offline: previewIsOffline/);
  assert.match(offline, /indexedDB\.open\(/);
  assert.match(variants, /THUMB_MAX = 480/);
  assert.match(moments, /autoPlay=\{!lite\}/);
});
