// Regression guardrails for the interface-tour findings:
//   Bug A — fixed overlays were trapped under the z-40 floating tab bar.
//   Bug B — Create → Whisper opened a composer titled "New post" with named copy.
//   Bug C — Create → Share a file / Material / Timetable / Notice / Moment / Group
//           swallowed the compose request when the destination mounted fresh.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel: string) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('Bug A: GlassSheet portals to body and the shell main column has no z-index trap', () => {
  const glass = read('src/components/ui/Glass.tsx');
  assert.match(glass, /import \{ OverlayPortal \} from '\.\/OverlayPortal'/);
  assert.match(glass, /<OverlayPortal>/);
  assert.match(glass, /fixed inset-0 z-\[70\]/);

  const app = read('src/components/shell/MainShell.tsx');
  const mainCol = app.match(/<div className="([^"]*min-h-\[100dvh\][^"]*min-\[1000px\]:pl-\[240px\][^"]*)"/);
  assert.ok(mainCol, 'main content column exists');
  assert.doesNotMatch(mainCol[1], /z-\[\d+\]|\bz-\d+\b/, 'main column must not create a z-index stacking context');

  const glassCss = read('src/styles/glass.css');
  assert.match(glassCss, /\.app-shell\s*\{\s*isolation:\s*isolate;\s*\}/);
  assert.match(glassCss, /\.app-shell::before\s*\{[^}]*z-index:\s*-1;/);
});

test('Bug B: composer copy branches on postAs and Pulse rooms lock identity', () => {
  const campus = read('src/components/ConfessionsView.tsx');
  assert.match(campus, /'New whisper'/);
  assert.match(campus, /title:\s*'New poll'/);
  assert.match(campus, /'New post'/);
  assert.match(campus, /Authorized moderators can identify authors through a recorded serious-safety lookup\. Posts vanish from the feed after 7 days\./);
  assert.doesNotMatch(campus, /Moderators can only see who wrote a post if it is reported/);
  assert.match(campus, /composerCopy\.title/);
  assert.match(campus, /composerCopy\.subtitle/);
  assert.doesNotMatch(campus, /\[\[poll\]\]\$\{JSON\.stringify/, 'new polls never encode into [[poll]] text');
});

test('Bug C: every Create-door compose nonce starts at 0 so first mount opens the form', () => {
  const targets = [
    'src/components/RepositoryView.tsx',
    'src/components/CalendarView.tsx',
    'src/components/AnnouncementsView.tsx',
    'src/components/ChatsView.tsx',
  ];
  for (const rel of targets) {
    const src = read(rel);
    assert.match(src, /last(?:Compose|Request)NonceRef = useRef\(0\)/, `${rel} must consume first-mount nonces`);
    assert.doesNotMatch(src, /NonceRef = useRef\(composeNonce\)/, `${rel} must not swallow initial nonce`);
  }
  const moments = read('src/components/MomentsStrip.tsx');
  assert.match(moments, /lastAddNonceRef = useRef\(0\)/);
  const gpa = read('src/components/GpaCalculatorScreen.tsx');
  assert.match(gpa, /lastAddNonceRef = useRef\(0\)/);
});

test('Phase 5 CreateSheet matches Final §7.16 12 tiles and every door routes honestly', () => {
  const sheet = read('src/components/CreateSheet.tsx');
  const keys = [...sheet.matchAll(/^\s*key:\s*'([a-z-]+)',/gm)].map((m) => m[1]);
  assert.equal(new Set(keys).size, keys.length, `duplicate CreateSheet keys: ${keys.join(', ')}`);
  // Original A has twelve primary doors. Retain the real Event extension in
  // a separately labelled More campus tools section, not in the source grid.
  assert.deepEqual(keys, [
    'post', 'moment', 'whisper', 'poll',
    'chat', 'group',
    'ask-class', 'upload', 'sell', 'ride',
    'event', 'notice', 'radar',
  ]);
  assert.match(sheet, /Staff \&(?:amp;)? class reps only/);
  assert.match(sheet, /title="Chat"/);
  assert.match(sheet, /title="More campus tools"/);
  assert.match(sheet, /grid-cols-2/);
  assert.doesNotMatch(sheet, /grid-cols-4/);
  assert.doesNotMatch(sheet, /disabled=\{item\.locked\}/, 'locked staff tiles must explain why on tap, not swallow clicks');

  const app = read('src/components/shell/MainShell.tsx');
  assert.match(app, /case 'upload':\s*openCampusPush\('materials', \{ compose: true, category: 'Past Questions' \}\)/);
  assert.match(app, /case 'material':\s*openCampusPush\('materials', \{ compose: true, category: 'Lecture Notes' \}\)/);
  assert.match(app, /case 'event':\s*openCampusPush\('timetable', \{ compose: true \}\)/);
  assert.match(app, /case 'sell':\s*setExploreSegment\('market'\)/);
  assert.match(app, /case 'ride':\s*setExploreSegment\('rides'\)/);
  assert.match(sheet, /tile\.key === 'sell' \? featureEnabled\('marketplace'\)/);
  assert.match(sheet, /tile\.key === 'ride' \? featureEnabled\('rides_errands'\)/);
  const explore = read('src/components/shell/ExploreView.tsx');
  assert.match(explore, /featureEnabled\('marketplace'\)/);
  assert.match(explore, /segment === 'rides' && !featureEnabled\('rides_errands'\)/);
});

test('Final RULE 4: one ambient wash on every screen, never per-tab colours', () => {
  const tokens = read('src/styles/tokens.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const rootBlock = tokens.match(/:root\s*\{([\s\S]*?)\}/)?.[1] ?? '';
  const darkBlock = tokens.match(/html\.dark\s*\{([\s\S]*?)\}/)?.[1] ?? '';
  // The Door Book canvas is flat (tokens.css: "The design's canvas is flat white"):
  // --wash is none in both themes. The wash colours survive as --wash-a / --wash-b.
  assert.match(rootBlock, /--wash:\s*none;/);
  assert.match(darkBlock, /--wash:\s*none;/);
  assert.match(rootBlock, /--wash-a:\s*rgba\(10, 122, 79, 0\.15\)/);
  assert.match(rootBlock, /--wash-b:\s*rgba\(246, 185, 26, 0\.18\)/);
  assert.doesNotMatch(tokens, /\[data-tab=/, 'per-tab ambient washes were retired by the Final blueprint');

  const glass = read('src/styles/glass.css');
  assert.match(glass, /\.app-shell::before\s*\{[^}]*background:\s*var\(--wash\);/);
});

test('Prototype composer audience is stored on the post and honoured by the feed', () => {
  const service = read('src/services/supabaseService.ts');
  // Stored: the choice rides in the existing envelope, omitted when 'everyone'
  // so rows written before audiences decode exactly as they did.
  assert.match(service, /audience: PostAudience = 'everyone'/);
  assert.match(service, /\.\.\.\(audience !== 'everyone' \? \{ audience \} : \{\}\)/);
  assert.match(service, /audience: meta\?\.audience === 'dept' \|\| meta\?\.audience === 'class' \? meta\.audience : 'everyone'/);

  // Honoured: the feed drops a narrowed post for anyone outside the audience,
  // but never hides a student's own post from them.
  const view = read('src/components/ConfessionsView.tsx');
  assert.match(view, /myPostIds\.has\(c\.id\) \|\| !c\.audience \|\| c\.audience === 'everyone'\) return true/);
  assert.match(view, /\(c\.authorDepartment \|\| ''\)\.trim\(\)\.toLowerCase\(\) === myDeptForAudience/);

  // Offered: three chips, and the copy says what the chosen one does.
  assert.match(view, /\['everyone', 'Everyone'\],/);
  assert.match(view, /\['dept', 'My dept'\],/);
  assert.match(view, /\['class', 'My class'\],/);
  // The copy must describe what the database enforces. 'class' shares the
  // department scope in the read policy, so promising campus-wide secrecy here
  // was the CWE-602 strix-security flagged; see tests/post-audience.test.ts.
  assert.match(view, /Posting to your class/);
  assert.match(view, /other departments cannot read it/);
  assert.match(view, /await createConfession\(currentUser, category, bodyText, postAs, mediaUrl, pollDraft, audience\)/);
});

test('Camera → Moment records in the app and hands the clip to the upload path', () => {
  const strip = read('src/components/MomentsStrip.tsx');
  // The viewfinder exists and calls the same validate/compress/upload routine
  // the gallery picker uses, so limits cannot drift between the two doors.
  assert.match(strip, /aria-label="Camera to Moment"/);
  assert.match(strip, /navigator\.mediaDevices\.getUserMedia/);
  assert.match(strip, /new MediaRecorder\(stream/);
  assert.match(strip, /void handlePick\(file\)/);
  // Without capture support the old picker still opens: no dead button.
  assert.match(strip, /inputRef\.current\?\.click\(\)/);
  // A MediaRecorder clip has no duration in its header, so the reader reports 0
  // and the recording time is used instead of rejecting a valid clip.
  assert.match(strip, /const duration = probed \|\| recorded \|\| 0;/);
  assert.match(strip, /recordedSecondsRef\.current = Math\.max/);
});
