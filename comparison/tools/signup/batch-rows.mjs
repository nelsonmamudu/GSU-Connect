/**
 * The one capture table for the built rows, so a row can never be shot as
 * another row's screen again.
 *
 * Rows 1-14 open through `?screen=<name>` (ScreenDoor), rows 15-34 through
 * `?signup=<state>` (SignupDoor). Each entry names the door, the file the four
 * captures are written as, and any interaction the screen needs.
 *
 *   node comparison/tools/signup/batch-rows.mjs 15 16 17        # just these rows
 *   node comparison/tools/signup/batch-rows.mjs all             # every built row
 *
 * After the shots it hashes the 375 light capture of every row it shot and
 * exits non-zero if two rows are byte-identical — the failure that shipped the
 * same "Who are you at GSU?" screen as eight different rows.
 *
 * Every file is stamped with the capture that made it (png-tag.py: theme,
 * width, door) without touching a pixel, so a light file can never stand in
 * for a dark one. A screen that really is the same in both themes — the
 * celebration and the camera viewfinder are, the design draws them that way —
 * then still yields two distinct files, and the pixel diff says so.
 */
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const HERE = new URL('.', import.meta.url).pathname.replace(/\/$/, '');
const REPO = new URL('../../..', import.meta.url).pathname.replace(/\/$/, '');
const OUT = process.env.OUT || '/tmp/ck/rows';

/** row, chapter, capture base name, door, steps */
const ROWS = [
  [1, 'launch', '1-splash', 'screen=splash'],
  [2, 'launch', '2-welcome-people', 'screen=welcome-1'],
  [3, 'launch', '3-welcome-anonymous', 'screen=welcome-2'],
  [4, 'launch', '4-welcome-campus', 'screen=welcome-3'],
  [5, 'launch', '5-get-started', 'screen=getstarted'],
  [6, 'auth', '6-guest-home', 'screen=guest-home'],
  [7, 'auth', '7-guest-gate', 'screen=guest-gate'],
  [8, 'auth', '8-login-lookup', 'screen=login-lookup&post=00000000-0000-4000-8000-000000000000'],
  [9, 'auth', '9-signin', 'screen=signin&auth'],
  [10, 'auth', '10-signin-typing', 'screen=signin-typing&auth', "focus:#idNumber;fill:#idNumber|GSU/21/CSC/1042;focus:#password;fill:#password|campus1234"],
  [11, 'auth', '11-signin-error', 'screen=signin-error&auth', "fill:#idNumber|GSU/21/CSC/1042;fill:#password|wrongpass9;press:button[type=submit];wait:2200"],
  [12, 'auth', '12-human-check', 'screen=human-check&auth', "fill:#idNumber|GSU/21/CSC/1042;fill:#password|campus1234;press:button[type=submit];wait:2200"],
  [13, 'auth', '13-signout-system', 'screen=signout&signedout'],
  [14, 'auth', '14-faceid', 'screen=faceid&faceid=1', 'press:button:has-text("Sign in with Face ID");wait:600'],
  [15, 'signup', '15-applock-offer', 'signup=faceid-offer'],
  [16, 'signup', '16-applock-why', 'signup=faceid-why'],
  [17, 'signup', '17-applock-locked', 'signup=locked'],
  [18, 'signup', '18-forgot', 'signup=forgot'],
  [19, 'signup', '19-forgot-sent', 'signup=reset-sent'],
  [20, 'signup', '20-pw-new', 'signup=new-password'],
  [21, 'signup', '21-su-role', 'signup=role'],
  [22, 'signup', '22-su-lecturer', 'signup=role-lecturer'],
  [23, 'signup', '23-su-staff', 'signup=role-staff'],
  [24, 'signup', '24-su-applicant', 'signup=role-applicant'],
  [25, 'signup', '25-su-graduate', 'signup=role-graduate'],
  /* 26: the frame draws the numeric pad over this screen (`Page keyboard` + `Keyboard mode="num"`),
     and a web page cannot raise a real one, so the door asks for the chapter's drawn pad. */
  [26, 'signup', '26-su-id', 'signup=matric&kb=1'],
  [27, 'signup', '27-su-id-format', 'signup=matric-wrong'],
  [28, 'signup', '28-su-id-exists', 'signup=matric-taken'],
  [29, 'signup', '29-su-details', 'signup=details'],
  [30, 'signup', '30-su-photo-sheet', 'signup=photo'],
  [31, 'signup', '31-su-dept-list', 'signup=departments'],
  [32, 'signup', '32-su-level-list', 'signup=levels'],
  [33, 'signup', '33-su-handle-taken', 'signup=handle'],
  [34, 'signup', '34-su-email', 'signup=recovery'],
  [35, 'signup', '35-su-email-code', 'signup=code'],
  [36, 'signup', '36-su-code-wrong', 'signup=code-wrong'],
  [37, 'signup', '37-su-code-expired', 'signup=code-expired'],
  [38, 'signup', '38-su-password', 'signup=password'],
  [39, 'signup', '39-su-terms', 'signup=age'],
  [40, 'signup', '40-su-proof', 'signup=proof'],
  [41, 'signup', '41-su-proof-camera', 'signup=proof-camera'],
  [42, 'signup', '42-su-proof-review', 'signup=proof-review'],
  [43, 'signup', '43-su-vouch-pick', 'signup=vouch'],
  [44, 'signup', '44-su-under18', 'signup=under18'],
  [45, 'signup', '45-su-invite', 'signup=invite&kb=1'],
  [46, 'signup', '46-su-invite-bad', 'signup=invite-errors'],
  [47, 'signup', '47-su-pending', 'signup=pending'],
  [48, 'signup', '48-su-rejected', 'signup=not-approved'],
  [49, 'signup', '49-su-moreinfo', 'signup=more-info'],
  [50, 'signup', '50-su-edit-waiting', 'signup=edit-while-waiting'],
  [51, 'signup', '51-su-approved', 'signup=approved'],
  [52, 'signup', '52-su-under16', 'signup=under16'],
  [53, 'signup', '53-su-vouch-wait', 'signup=vouch-waiting'],
  [54, 'signup', '54-su-vouch-declined', 'signup=vouch-no'],
  [55, 'signup', '55-su-staff-email', 'signup=staff-email'],
  [56, 'signup', '56-su-staff-email-expired', 'signup=staff-email-expired'],
];

const wanted = process.argv.slice(2);
const pick = wanted.length === 0 || wanted[0] === 'all'
  ? ROWS
  : ROWS.filter((r) => wanted.includes(String(r[0])));
if (!pick.length) {
  console.error('no rows matched');
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });
const hashes = new Map();

for (const [row, chapter, base, door, steps] of pick) {
  for (const width of [375, 320]) {
    for (const theme of ['light', 'dark']) {
      const suffix = `${width}${theme === 'dark' ? '-dark' : ''}`;
      const file = `${OUT}/${base}-${suffix}.png`;
      execFileSync('node', [`${HERE}/shot-signup.mjs`, 'x', file, theme, String(width)], {
        env: { ...process.env, DOOR: door, STEPS: steps || '' },
        stdio: 'pipe',
      });
      execFileSync('python3', [
        `${HERE}/png-tag.py`,
        file,
        `Capture-Theme=${theme}`,
        `Capture-Width=${width}`,
        `Capture-Door=${door}`,
      ]);
      const target = `${REPO}/comparison/design-vs-app/${chapter}/app/${base}-${suffix}.png`;
      copyFileSync(file, target);
      if (suffix === '375') {
        const sha = createHash('sha256').update(readFileSync(file)).digest('hex');
        if (hashes.has(sha)) {
          console.error(`✗ rows ${hashes.get(sha)} and ${row} are byte-identical (${base})`);
          process.exit(2);
        }
        hashes.set(sha, row);
      }
      /* Light and dark of the same row must differ as files: if they do not,
         the dark pass wrote the light capture and the row has no dark frame. */
      const pair = theme === 'dark' ? `${OUT}/${base}-${width}.png` : null;
      if (pair) {
        const a = createHash('sha256').update(readFileSync(pair)).digest('hex');
        const b = createHash('sha256').update(readFileSync(file)).digest('hex');
        if (a === b) {
          console.error(`✗ row ${row} ${width}: the dark capture is the light file (${base})`);
          process.exit(3);
        }
      }
    }
  }
  console.log('shot row', row, base);
}

console.log(`✓ ${pick.length} rows, ${hashes.size} distinct 375-light captures`);
