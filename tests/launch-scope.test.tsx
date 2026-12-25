// Local render/source checks only: these do not exercise live APIs or RLS.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('app shell has no marketplace or rides tabs or screen entry points', () => {
  const source = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /id:\s*['"](?:marketplace|rides)['"]/);
  assert.doesNotMatch(source, /activeTab\s*===\s*['"](?:marketplace|rides)['"]/);
  assert.doesNotMatch(source, /<Lazy(?:Marketplace|RidesErrands)View/);
});

test('unready anonymous feed and voice calls are not exposed through the current app shell', () => {
  const source = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /id:\s*['"]confessions['"]/);
  assert.doesNotMatch(source, /activeTab\s*===\s*['"]confessions['"]/);
  assert.doesNotMatch(source, /onStartVoiceCall\s*=/);
  assert.doesNotMatch(source, /<LazyVoiceCallModal/);
  assert.match(source, /onIncomingCalls:\s*\(\)\s*=>\s*\{\}/);
});

test('entry copy reflects the approved product promise', () => {
  const source = readFileSync(new URL('../src/components/AuthScreen.tsx', import.meta.url), 'utf8');
  // Final zip Welcome copy: notices, classmates and study materials.
  assert.match(source, /Notices, classmates and study materials for Gombe State University students, in one calm place\./);
  assert.match(source, /Your classmates are already here/);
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
  assert.match(auth, /not affiliated with, endorsed by or operated by Gombe State University/i);
  assert.match(html, /no official relationship with or endorsement by Gombe State University/i);
  const profile = readFileSync(new URL('../src/components/ProfileView.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(profile, /marketplace, and confessions/i);
});

test('launch scope flags keep deferred tables out of normal loading', () => {
  const config = readFileSync(new URL('../src/config/launchScope.ts', import.meta.url), 'utf8');
  const registry = readFileSync(new URL('../src/config/features.ts', import.meta.url), 'utf8');
  // Deferred in this release. The value is no longer written twice: launchScope
  // reads the one registry, so the registry's default is what has to be off.
  const defaults = new Map<string, boolean>();
  for (const match of registry.matchAll(/([a-z_]+):\s*\{[^}]*?defaultEnabled:\s*(true|false)/gs)) {
    defaults.set(match[1], match[2] === 'true');
  }
  assert.equal(defaults.get('marketplace'), false, 'marketplace must stay off');
  assert.equal(defaults.get('rides'), false, 'rides must stay off');
  assert.equal(defaults.get('anonymous_comments'), false, 'anonymous comments must stay off');
  assert.equal(defaults.get('voice_calls'), false, 'voice calls must stay off');
  for (const feature of ['marketplace', 'rides', 'anonymous_comments', 'voice_calls']) {
    assert.match(config, new RegExp(`${feature === 'rides' ? 'ridesErrands' : feature === 'anonymous_comments' ? 'anonymousComments' : feature === 'voice_calls' ? 'voiceCalls' : feature}: featureDefault\\('`));
  }
  // Shipped in the first release: anonymous posts are in, anonymous comments
  // are not. Asserted explicitly in both directions so flipping either one is a
  // deliberate, visible change rather than a silent one.
  assert.match(config, /anonymousFeed: true/);
  assert.doesNotMatch(config, /anonymousComments: true/);
  const service = readFileSync(new URL('../src/services/supabaseService.ts', import.meta.url), 'utf8');
  // The workspace reads the live registry for the deferred tables, so a switch an
  // admin flips is honoured by the next load rather than by the next release.
  assert.match(service, /if \(featureEnabled\('marketplace'\)\) void refreshMarketplace\(\)/);
  assert.match(service, /if \(featureEnabled\('rides'\)\) void refreshRideErrands\(\)/);
  assert.match(service, /if \(LAUNCH_SCOPE\.anonymousFeed\) void refreshConfessions\(\)/);
  assert.match(service, /featureEnabled\('voice_calls'\)[\s\S]{0,40}refreshIncomingCalls\(\)/);
});

test('terms, privacy and support are reachable before signup', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const auth = readFileSync(new URL('../src/components/AuthScreen.tsx', import.meta.url), 'utf8');
  assert.match(auth, /data-sheet="terms"/);
  assert.match(auth, /data-sheet="privacy"/);
  assert.match(auth, />Terms</);
  assert.match(auth, />Privacy Policy</);
  assert.match(html, /id="sheet-terms" hidden/);
  assert.match(html, /id="sheet-privacy" hidden/);
  assert.match(html, /mailto:support@gsuconnect.com/);
});

test('pre-signup privacy copy explains independent operation and data handling', () => {
  const policy = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(policy, /no official relationship with, and is not operated or endorsed by/);
  assert.match(policy, /not end-to-end encrypted/);
  // The promise has to match what the daily cleanup cron can actually deliver.
  assert.match(policy, /scheduled for deletion within 48 hours/);
  assert.match(policy, /failed cleanup or backups may affect actual deletion timing/);
  assert.match(policy, /at least 18 years old/);
  // Every external service the stack touches must be named, not just Supabase.
  assert.match(policy, /Who processes it:/);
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
  assert.match(explore, /Search people, notices, files/);
  assert.match(explore, /Coming soon/);
  assert.match(explore, /variant="zipExplore"/);
  // Deferred segments are gated on the live registry value, not the build-time
  // launch scope, so an admin can switch one on without a new client.
  assert.match(explore, /!featureEnabled\('marketplace'\)/);
  assert.match(explore, /!featureEnabled\('rides'\)/);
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
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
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
