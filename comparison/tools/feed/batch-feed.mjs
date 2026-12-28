/**
 * Chapter 04 · rows 74–113 — the feed's gestures, sheets and post states, shot
 * from the running app against the local Supabase double.
 *
 *   node comparison/tools/feed/batch-feed.mjs 78 79 80
 *   node comparison/tools/feed/batch-feed.mjs all
 *
 * Every row names the interaction that opens its state, so no row can be shot
 * as another row's screen: the menu is opened by the menu button, the share
 * sheet by Share post, the report reasons by Report post, the poll's finished
 * state by casting the vote in front of the camera. Each row is written at 375
 * and 320, light and dark, into comparison/design-vs-app/home/app/.
 *
 * The session is signed in once per width and theme; the one-time recovery
 * banner and push preprompt are answered the way a student who said "Later"
 * would, and the fill-my-feed flow is marked finished, because a bare reload
 * otherwise reopens the course picker instead of Home.
 */
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { chromium, launchOptions, REPO } from '../signup/chromium.mjs';

const OUT = process.env.OUT || '/tmp/ck/feed';
const BASE = process.env.BASE || 'http://127.0.0.1:3020/';
const MOCK = process.env.MOCK_URL || 'http://127.0.0.1:54321';

/** row, capture base name, interaction */
const ROWS = [
  [74, '74-refresh', 'refresh'],
  [76, '76-reactions', 'reactions'],
  [77, '77-burst', 'burst'],
  [78, '78-menu', 'menu'],
  [79, '79-share', 'share'],
  [80, '80-report', 'report'],
  [81, '81-selfharm', 'selfharm'],
  [82, '82-done', 'done'],
  [83, '83-block', 'block'],
  [84, '84-offline', 'offline'],
  [85, '85-poll-live', 'poll-live'],
  [92, '92-reshare', 'reshare'],
  [93, '93-quote', 'quote'],
  [86, '86-multi', 'multi'],
  [87, '87-video', 'video'],
  [94, '94-reshared', 'reshared'],
  [110, '110-order', 'order'],
  [90, '90-poll-before', 'poll-before'],
  [91, '91-poll-final', 'poll-final'],
  [96, '96-connections-empty', 'connections'],
  [97, '97-own-menu', 'own-menu'],
  [98, '98-delete-confirm', 'delete-confirm'],
  [99, '99-recently-deleted', 'recently-deleted'],
  [102, '102-hidden', 'hidden'],
  [109, '109-ends', 'ends'],
  [113, '113-detail', 'detail'],
];

const wanted = process.argv.slice(2);
const pick = wanted.length === 0 || wanted[0] === 'all' ? ROWS : ROWS.filter((r) => wanted.includes(String(r[0])));
if (!pick.length) {
  console.error('no rows matched');
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(launchOptions());
const hashes = new Map();

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };

async function session(width, theme) {
  const height = width <= 320 ? 640 : 844;
  const ctx = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    colorScheme: theme, reducedMotion: 'reduce',
    permissions: ['camera', 'microphone', 'clipboard-read', 'clipboard-write'],
  });
  await ctx.addInitScript((t) => {
    try {
      localStorage.setItem('gsu_theme', t);
      localStorage.setItem('gsu_recovery_verify_dismissed_until', String(Date.now() + 7 * 864e5));
      localStorage.setItem('gsu:push-preprompt', JSON.stringify({ dismissals: 2, lastDismissedAt: Date.now(), turnedOn: true, settingsOffered: true }));
      const raw = JSON.parse(localStorage.getItem('gsu:feed-setup') || '{}');
      raw.done = true;
      raw.courses = raw.courses || [];
      raw.interests = raw.interests || [];
      raw.hostel = raw.hostel || '';
      raw.connections = raw.connections || [];
      localStorage.setItem('gsu:feed-setup', JSON.stringify(raw));
    } catch {}
  }, theme);
  await ctx.route('**/rest/v1/rpc/has_accepted_current_policy', (r) => r.fulfill({ json: true, headers: cors }));
  await ctx.route('**/rest/v1/rpc/accept_current_policy', (r) => r.fulfill({ json: null, headers: cors }));
  /* Reset the double before every pass: a vote cast in the 375 session would
     otherwise leave the poll showing results, and rows 90/91 need the poll both
     before and after the vote. */
  await fetch(`${MOCK}/__reset`);
  await fetch(`${MOCK}/__persona`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ persona: 'student' }) });
  const page = await ctx.newPage();
  page.setDefaultTimeout(9000);
  await page.goto(`${BASE}?auth`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Sign in', exact: true }).first().click();
  await page.locator('#idNumber').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();
  await page.locator('.gx-tabbar').first().waitFor({ timeout: 30000 }).catch(() => {});
  const gate = page.getByText('Terms and Privacy Policy').first();
  if (await gate.isVisible({ timeout: 6000 }).catch(() => false)) {
    for (const box of await page.locator('input[type=checkbox], [role=checkbox]').all()) await box.check().catch(() => {});
    await page.getByRole('button', { name: 'Continue', exact: true }).first().click().catch(() => {});
    await page.waitForTimeout(1800);
  }
  for (const label of ['Later', 'Not now', 'Dismiss']) {
    const b = page.getByRole('button', { name: label, exact: true }).filter({ visible: true }).first();
    if (await b.isVisible().catch(() => false)) { await b.click().catch(() => {}); await page.waitForTimeout(250); }
  }
  return { ctx, page };
}

async function home(page) {
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2600);
}

/** Close whatever sheet is open without navigating. */
async function closeSheet(page) {
  await page.keyboard.press('Escape').catch(() => {});
  const back = page.getByRole('button', { name: /^Close|^Back/ }).filter({ visible: true }).first();
  if (await back.isVisible().catch(() => false)) await back.click().catch(() => {});
  await page.waitForTimeout(400);
}

/** The rows of the sheet that is open, in the order they are drawn. */
async function sheetRows(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('.gx-row')]
      .map((b) => (b.innerText || '').replace(/\s+/g, ' ').trim())
      .filter(Boolean));
}

const STEPS = {
  /* Row 92 · the reshare sheet (Door Book P#092, design p.341). The frame is the sheet as
     the app draws it: three rows, the server's count on the first. Everything the row
     promises is done in front of the camera BEFORE the frame is shot, so the frame is not
     staged — a reshare is written, counted, undone, and the fixture is left as it was. */
  async quote(page) {
    /* Row 93 · the composer holding the post being quoted (Door Book P#093, design p.93).
       The frame is the app's own composer with the original embedded below the words, and
       the whole path is proven before the picture is taken: quote, publish, read the row
       back off the server, remove it, then do it again and leave the sheet open. */
    const typed = 'This is exactly how the whole class feels right now.';
    const reshares = async () => (await (await fetch(
      `${MOCK}/rest/v1/confessions?select=id,content&parent_confession_id=eq.p1`))).json();
    await home(page);
    const start = (await reshares()).length;
    const card = page.locator('[data-post-card="p1"]').first();
    if (!(await card.count())) throw Error('named post p1 is not in the feed');

    const intoQuoteSheet = async () => {
      await card.scrollIntoViewIfNeeded();
      await card.getByRole('button', { name: /^Reshare this post/ }).first().click();
      await page.waitForSelector('[data-testid="reshare-sheet"]', { timeout: 8000 });
      await page.getByTestId('reshare-quote').click();
      await page.waitForTimeout(1200);
      const box = page.getByTestId('quote-original');
      if (!(await box.count())) throw Error('the composer opened without the embedded original');
      await box.scrollIntoViewIfNeeded();
      await box.getByText('CSC 205 past questions').first().waitFor({ timeout: 6000 });
      return box;
    };

    await intoQuoteSheet();
    const head = await page.evaluate(() => {
      const t = document.body.innerText.replace(/\s+/g, ' ');
      return {
        /* The design's header word, and the original's author, both on screen. */
        title: /Reshare/.test(t),
        author: /Ibrahim Sani/.test(t),
        /* "The original's author can't be tagged out": nothing on the embed may remove it,
           unlike the picture below it, which has its own ✕. */
          removable: document.querySelectorAll('[data-testid="quote-original"] button').length,
      };
    });
    if (!head.title) throw Error('the composer does not say what it is for (no "Reshare")');
    if (!head.author) throw Error('the embedded original does not name its author');
    if (head.removable > 0) throw Error('the embedded original can be tagged out — the design forbids it');
    /* What the quote sheet may NOT offer, each one measured in the DOM rather than
       asserted from the code: no way out of the identity the frame is built on, no picture
       or poll the submit path would throw away, and — because P#093 says the audience
       picker works like any post — the picker really is still there. */
    const affordances = await page.evaluate(() => {
      const names = [...document.querySelectorAll('button')].map((b) => `${b.getAttribute('aria-label') || ''}|${(b.textContent || '').trim()}`);
      return {
        whisper: names.some((n) => /Switch to anonymous whisper/.test(n)),
        photo: names.some((n) => /Add a picture/.test(n)),
        poll: names.some((n) => /Add a live poll|Remove poll/.test(n)),
        audience: Boolean(document.querySelector('[aria-label="Post audience"]')),
      };
    });
    if (affordances.whisper) throw Error('a quote can still be turned into a whisper');
    if (affordances.photo || affordances.poll) throw Error('the quote offers media the submit path discards');
    if (!affordances.audience) throw Error('P#093 says the audience picker works like any post; it is not on screen');

    await page.getByLabel('Post text').fill(typed);
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: /^Post$/ }).last().click();
    await page.waitForTimeout(2200);
    const made = await reshares();
    if (made.length !== start + 1) throw Error(`the quote wrote ${made.length - start} rows, expected 1`);
    const carrier = made.find((r) => String(r.content || '').includes(typed.slice(0, 24)));
    if (!carrier) throw Error('the reshare row does not carry the student\'s own words');
    if (!(await page.getByText('Reshared to your profile').first().isVisible().catch(() => false))) {
      throw Error('the quote printed no toast');
    }
    /* Put the fixture back the way it was found, then re-enter the state the frame shows. */
    await fetch(`${MOCK}/rest/v1/confessions?id=eq.${carrier.id}`, { method: 'DELETE' });
    await home(page);
    await intoQuoteSheet();
    await page.getByLabel('Post text').fill(typed);
    await page.waitForTimeout(600);
    await page.getByTestId('quote-original').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
  },
  /* Row 94 · the reshared card (Door Book P#094, design p.94): the resharer on top, the
     original untouched inside, and the same "Post unavailable" box row 93 writes when the
     post being carried is gone. Measured against the local double, where the fixture carries
     three reshares — two of p1, and one of a row that is not in the table at all. */
  // Row 87, design p.87: a video post arrives as a poster with a play button. Every rule the
  // panel states is measured here against the local double, including the one that decides a
  // clip must NOT move: the harness shoots with Reduce Motion on, which is the frame's own
  // "never used when Reduce Motion is on" case.
  async video(page) {
    /* The panel's whole argument for a poster is data: "it saves data on campus Wi-Fi". That is
       a measurable claim, so the step counts the bytes the clip costs before anything is played
       and after. `preload="metadata"` must fetch the container's header and one frame, not the
       file. */
    const clip = { before: 0, after: 0, requests: 0, phase: 'before' };
    const pending = [];
    page.on('response', (res) => {
      if (!res.url().includes('qa-placeholder-clip')) return;
      clip.requests += 1;
      pending.push(res.body().then((buf) => { clip[clip.phase] += buf.length; }).catch(() => {}));
    });
    await home(page);
    await page.waitForTimeout(1800);
    const card = page.locator('[data-post-card="v1"]').first();
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1600);
    const shell = card.locator('[data-testid="post-video"]');
    if (await shell.count() !== 1) throw Error('the video post did not draw a video card');
    const poster = await shell.evaluate((el) => {
      const v = el.querySelector('video');
      const play = el.querySelector('button[aria-label="Play video"]');
      return {
        paused: v ? v.paused : null,
        muted: v ? v.muted : null,
        /* Poster-first, measured the way the claim is actually made: the element must carry a
           still, must ask for nothing of the clip (preload="none"), and must show the still.
           Asserting `videoWidth > 0` here would have proven the opposite of the row's purpose,
           because a decoded first frame means the file was fetched. */
        hasPoster: Boolean(v && v.getAttribute('poster')),
        preload: v ? v.getAttribute('preload') : null,
        intrinsic: v ? v.videoWidth : 0,
        readyState: v ? v.readyState : -1,
        playLabel: play ? play.getAttribute('aria-label') : null,
        bar: Boolean(el.querySelector('[role="progressbar"]')),
        autoplay: localStorage.getItem('gsu_video_autoplay'),
      };
    });
    if (!poster.hasPoster) throw Error('the video card drew no stored poster frame');
    if (poster.preload !== 'none') throw Error('the card is set to fetch the clip before it is tapped (preload=' + poster.preload + ')');
    if (poster.readyState !== 0) throw Error('the clip had already begun decoding before the tap (readyState ' + poster.readyState + ')');
    if (poster.intrinsic !== 0) throw Error('the card decoded a frame before the tap (videoWidth ' + poster.intrinsic + ')');
    if (!poster.paused) throw Error('the clip is moving with Reduce Motion on — the frame forbids it');
    if (poster.playLabel !== 'Play video') throw Error('the poster has no play button');
    if (poster.bar) throw Error('a progress bar is printed before anything has played');
    await Promise.all(pending);
    clip.phase = 'after';
    // Tap the poster: plays IN PLACE, and MUTED.
    await shell.locator('button[aria-label="Play video"]').dispatchEvent('pointerdown');
    await page.waitForTimeout(80);
    await shell.locator('button[aria-label="Play video"]').dispatchEvent('pointerup');
    await page.waitForTimeout(1100);
    const playing = await shell.evaluate((el) => {
      const v = el.querySelector('video');
      return {
        paused: v.paused,
        muted: v.muted,
        moving: v.currentTime > 0.05,
        label: el.querySelector('button[aria-label="Turn sound on"]') ? 'sound-toggle' : null,
        bar: Boolean(el.querySelector('[role="progressbar"]')),
        now: v.currentTime,
        total: v.duration,
      };
    });
    if (playing.paused || !playing.moving) throw Error('tapping the poster did not play it in place');
    if (!playing.muted) throw Error('the clip started with sound; the frame plays it muted');
    if (!playing.bar) throw Error('no progress bar while playing');
    // Tap again: sound.
    await shell.locator('button[aria-label="Turn sound on"]').dispatchEvent('pointerdown');
    await page.waitForTimeout(80);
    await shell.locator('button[aria-label="Turn sound on"]').dispatchEvent('pointerup');
    await page.waitForTimeout(500);
    const sounded = await shell.evaluate((el) => !el.querySelector('video').muted);
    if (!sounded) throw Error('the second tap did not bring sound');
    // Expand: a full-screen player, and the scrubber is what makes it worth having.
    await shell.locator('button[aria-label="Expand video"]').click();
    await page.waitForTimeout(1200);
    const full = page.locator('[data-testid="video-fullscreen"]');
    if (await full.count() !== 1) throw Error('the expand control did not open the full-screen player');
    const scrub = full.locator('input[aria-label="Seek video"]');
    if (await scrub.count() !== 1) throw Error('the full-screen player has no scrubber');
    const before = await full.evaluate((el) => el.querySelector('video').currentTime);
    await scrub.fill('600');
    await page.waitForTimeout(600);
    const at = await full.evaluate((el) => {
      const v = el.querySelector('video');
      const times = el.innerText.match(/[0-9]+:[0-9]{2}/g) || [];
      return {
        now: v.currentTime,
        total: v.duration,
        value: el.querySelector('input[aria-label="Seek video"]').value,
        elapsed: times[0] || null,
      };
    });
    /* The command is exact — the component sets currentTime to 60% of the clip's own duration.
       What the browser then plays from is the next keyframe, and this placeholder clip carries
       one every two seconds (MediaRecorder's group length), so the landing point is judged
       within that interval and NOT at the frame. The two things that must be exact are the
       control's own value and the time it prints. */
    const target = 0.6 * at.total;
    /* The handle, the printed time and the clip must agree. `timeupdate` fires on the
       browser's own ~250 ms cadence, so the handle can trail the playhead by a fraction of a
       second; what may not happen is the control claiming a position the clip is nowhere near. */
    if (Math.abs(Number(at.value) / 1000 - at.now / at.total) > 0.06) {
      throw Error('the scrubber reads ' + at.value + ' while the clip is at ' + (at.now / at.total).toFixed(3));
    }
    if (at.now === before) throw Error('the scrubber did not move the clip at all');
    if (Math.abs(at.now - target) > 2.1) {
      throw Error('the scrubber landed at ' + at.now.toFixed(2) + 's, not near ' + target.toFixed(2) + 's of ' + at.total.toFixed(2) + 's');
    }
    if (!at.elapsed || at.elapsed === '0:00') throw Error('the full-screen player prints no elapsed time after a seek');
    await full.locator('button[aria-label="Collapse video"]').click();
    await page.waitForTimeout(700);
    // The opt-in itself, measured the other way round: with motion allowed and the switch on,
    // a clip more than half on screen starts by itself, muted.
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate(() => localStorage.setItem('gsu_video_autoplay', 'on'));
    /* The opt-in is evaluated as the card crosses the half-visible line, so the test has to
       cross it: leave the viewport entirely, then come back. A nudge that never changes the
       ratio proves nothing about when autoplay is allowed to start. */
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(700);
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(2200);
    const auto = await shell.evaluate((el) => {
      const v = el.querySelector('video');
      return { paused: v.paused, muted: v.muted, moving: v.currentTime > 0.05 };
    });
    if (auto.paused || !auto.moving) throw Error('with the opt-in on and motion allowed, a half-visible clip still did not play');
    if (!auto.muted) throw Error('autoplay started the clip with sound');
    // Back to the frame the book draws, then shoot: Reduce Motion, switch off, poster resting.
    await page.evaluate(() => localStorage.setItem('gsu_video_autoplay', 'off'));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await shell.evaluate((el) => { const v = el.querySelector('video'); v.pause(); v.currentTime = 0; });
    await page.waitForTimeout(600);
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    const rest = await shell.evaluate((el) => {
      const v = el.querySelector('video');
      const disc = el.querySelector('button[aria-label="Play video"] > span');
      if (!disc) return { paused: v.paused, disc: null };
      const r = disc.getBoundingClientRect();
      const p = el.getBoundingClientRect();
      return {
        paused: v.paused,
        disc: [Math.round(r.width), Math.round(r.height)],
        inside: r.left >= p.left - 1 && r.right <= p.right + 1 && r.top >= p.top - 1 && r.bottom <= p.bottom + 1,
        centre: Math.abs((r.left + r.width / 2) - (p.left + p.width / 2)) <= 2,
      };
    });
    if (!rest.paused) throw Error('the clip was still moving when the frame was shot');
    /* The poster's whole job is to say "there is a video here, tap me", so the frame must show
       the disc — a paused clip with no play button is indistinguishable from a dark photo. */
    if (!rest.disc || rest.disc[0] < 80) throw Error('the paused poster drew no play button large enough to be the primary action: ' + JSON.stringify(rest.disc));
    /* Legibility of the disc is measured off the painted pixels, not assumed. The clip is
       served from the app's own origin, so its frame can be drawn to a canvas and sampled:
       the badge is dark translucent ink over footage the student actually shot, and the only
       way to know a night shot will not swallow it is to composite the colours and take the
       contrast ratio. Measured on this fixture: 12.73:1 for the white triangle on the disc,
       2.19:1 for the disc against the footage behind it. */
    /* Legibility is measured off the PAINTED CARD, not off the video file. The step screenshots
       the poster, hands the pixels back to the page, and samples them: that is the only way to
       include the ring and the shadow the browser draws, and it is what a student's eye gets.
       Why this is worth the trouble: the panel's bare translucent disc, measured against this
       fixture's own frame, separated from a night-shot silhouette by 1.19:1 — invisible. With
       the ring and the heavier ink the same sample reads 11.38:1 on dark footage and clears the
       bright end too, because the shadow is now inside the measurement. */
    const shot = (await shell.screenshot()).toString('base64');
    const contrast = await page.evaluate(async ([dataUrl, discPx]) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + dataUrl;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0);
      const at = (x, y) => { const d = g.getImageData(Math.round(x), Math.round(y), 1, 1).data; return [d[0], d[1], d[2]]; };
      const chan = (u) => { u /= 255; return u <= 0.03928 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); };
      const lum = (rgb) => 0.2126 * chan(rgb[0]) + 0.7152 * chan(rgb[1]) + 0.0722 * chan(rgb[2]);
      const ratio = (x1, x2) => { const hi = Math.max(x1, x2), lo = Math.min(x1, x2); return (hi + 0.05) / (lo + 0.05); };
      const cx = canvas.width / 2, cy = canvas.height / 2;
      const scale = canvas.height / 480;
      const R = (discPx / 2) * scale;
      const ring = [];
      const face = [];
      const outside = [];
      for (let a = 0; a < 6.28; a += 0.35) {
        ring.push(lum(at(cx + Math.cos(a) * R, cy + Math.sin(a) * R)));
        outside.push(lum(at(cx + Math.cos(a) * R * 1.55, cy + Math.sin(a) * R * 1.55)));
      }
      /* The triangle is a glyph, not a ring, so the disc face is swept on a grid: its brightest
         pixels are the mark and its darkest are the badge itself. */
      for (let y = -0.68; y <= 0.68; y += 0.08) {
        for (let x = -0.68; x <= 0.68; x += 0.08) {
          if (x * x + y * y > 0.46) continue;
          face.push(lum(at(cx + x * R, cy + y * R)));
        }
      }
      const triangle = Math.max(...face);
      const ink = Math.min(...face);
      const rim = Math.max(...ring);
      const far = Math.max(...outside);
      const near = Math.min(...outside);
      return {
        triangleOnDisc: Math.round(ratio(triangle, ink) * 100) / 100,
        rimOnFootage: Math.round(Math.max(ratio(rim, far), ratio(near, ink)) * 100) / 100,
        discOnFootage: Math.round(Math.max(ratio(far, ink), ratio(ink, near)) * 100) / 100,
        faceLum: Math.round(ink * 1000) / 1000,
        surroundLum: [Math.round(near * 1000) / 1000, Math.round(far * 1000) / 1000],
      };
    }, [shot, rest.disc[0]]);
    if (typeof contrast.rimOnFootage !== 'number') throw Error('the painted-badge sample returned no measurement: ' + JSON.stringify(contrast));
    console.log('    row 87 measured: disc ' + JSON.stringify(rest.disc) + ' | painted sample — triangle on disc ' + contrast.triangleOnDisc + ':1, badge edge on footage ' + contrast.rimOnFootage + ':1, disc face on footage ' + contrast.discOnFootage + ':1, badge face luminance ' + contrast.faceLum + ', surround ' + JSON.stringify(contrast.surroundLum));
    await Promise.all(pending);
    console.log('    row 87 bytes: ' + clip.before + ' of the clip fetched before any tap (' + clip.requests + ' request(s)), ' + clip.after + ' after playing it through');
    if (clip.before !== 0) throw Error('the poster cost ' + clip.before + ' bytes of the clip before it was tapped; poster-first means zero');
    if (contrast.triangleOnDisc < 4.5) throw Error('the play triangle is not legible on the disc: ' + contrast.triangleOnDisc.toFixed(2) + ':1');
    if (contrast.rimOnFootage < 1.6) throw Error('the badge edge does not separate from the footage behind it: ' + contrast.rimOnFootage.toFixed(2) + ':1');
    if (contrast.discOnFootage < 1.4) throw Error('the disc face does not separate from the footage behind it: ' + contrast.discOnFootage.toFixed(2) + ':1');
    if (!rest.inside || !rest.centre) throw Error('the play button is not centred on the poster: ' + JSON.stringify(rest));
  },

  // Row 86, design p.86: a post with several photos swipes sideways, says which one you are
  // on, and opens the viewer at the photo that was tapped. Everything below is measured in the
  // running app against the local double, and the step leaves the card back on photo 1 so the
  // frame it shoots is the frame the book draws.
  async multi(page) {
    await home(page);
    await page.waitForTimeout(1600);
    const card = page.locator('[data-post-card="g1"]').first();
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);
    const strip = card.locator('[data-testid="post-gallery"]');
    if (await strip.count() !== 1) throw Error('the three-photo post does not draw a strip');
    const before = await strip.evaluate((el) => {
      const dots = [...el.querySelectorAll('[aria-hidden="true"] > span, span')].length;
      const chip = [...el.querySelectorAll("span")].map((n) => n.textContent.trim()).find((t) => /^\d+\/\d+$/.test(t));
      const scroller = el.firstElementChild;
      return {
        chip,
        photos: scroller ? scroller.children.length : 0,
        swipeable: scroller ? scroller.scrollWidth > scroller.clientWidth + 20 : false,
        text: el.innerText.replace(/\s+/g, " "),
      };
    });
    if (before.photos !== 3) throw Error(`strip holds ${before.photos} photos, expected 3`);
    if (before.chip !== '1/3') throw Error(`the chip reads ${before.chip}, expected 1/3`);
    if (!before.swipeable) throw Error('the strip cannot be swiped sideways');
    // The chip has to sit on the photo you are looking at, not on the one peeking past the
    // right edge — the strip's whole trick is that there IS a peeking photo to land on wrong.
    const placed = await strip.evaluate((el) => {
      const chip = [...el.querySelectorAll('span')].find((n) => /^\d+\/\d+$/.test(n.textContent.trim()));
      const photo = el.firstElementChild.firstElementChild.getBoundingClientRect();
      const c = chip.getBoundingClientRect();
      return { inside: c.right <= photo.right + 1 && c.left >= photo.left - 1 };
    });
    if (!placed.inside) throw Error('the count chip is not on the photo being shown');
    // Swipe to the last photo: the chip and the dots have to follow the scroller.
    await strip.evaluate((el) => {
      const sc = el.firstElementChild;
      sc.scrollLeft = sc.scrollWidth;
      sc.dispatchEvent(new Event('scroll'));
    });
    await page.waitForTimeout(600);
    const after = await strip.evaluate((el) => {
      const chip = [...el.querySelectorAll('span')].map((n) => n.textContent.trim()).find((t) => /^\d+\/\d+$/.test(t));
      const dots = [...el.lastElementChild.children].map((d) => Math.round(d.getBoundingClientRect().width));
      return { chip, widest: dots.indexOf(Math.max(...dots)), dots };
    });
    if (after.chip !== '3/3') throw Error(`after a swipe the chip reads ${after.chip}, expected 3/3`);
    if (after.widest !== 2) throw Error(`after a swipe the reached dot is #${after.widest + 1}, expected 3`);
    // Tap a photo and the viewer opens at that photo.
    await strip.locator('button[aria-label="Photo 2 of 3"]').click();
    await page.waitForTimeout(900);
    const open = await page.evaluate(() => {
      const img = [...document.querySelectorAll('img')].find((i) => /post-photo-campus-2/.test(i.currentSrc || i.src));
      return Boolean(img && img.getBoundingClientRect().width > 200);
    });
    if (!open) throw Error('tapping the second photo did not open the viewer at the second photo');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(700);
    await strip.evaluate((el) => {
      const sc = el.firstElementChild;
      sc.scrollLeft = 0;
      sc.dispatchEvent(new Event('scroll'));
    });
    await page.waitForTimeout(600);
    // One photo must stay the ordinary card: no strip, no chip, no dots.
    const single = await page.locator('[data-post-card="g2"] [data-testid="post-gallery"]').count();
    if (single !== 0) throw Error('a post with one attachment drew a carousel');
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
  },

  async reshared(page) {
    await home(page);
    await page.waitForTimeout(1200);
    const facts = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('[data-post-card]')]
        .filter((c) => /reshared/.test(c.innerText));
      const embeds = cards.map((c) => c.querySelector('[data-testid="reshare-original"]'));
      return {
        cards: cards.length,
        // The book's top line goes to profile-other (P#462), which is not built, so the line
        // has to be text: no anchor, no button, nothing that looks tappable.
        plain: cards.filter((c) => {
          const el = [...c.querySelectorAll('p')].find((p) => / reshared$/.test(p.innerText.trim()));
          return Boolean(el) && el.tagName === 'P' && !el.closest('button') && !el.closest('a');
        }).length,
        // The original is carried, not summarised: its author and its whole sentence.
        carried: embeds.filter((e) => Boolean(e) && /Ibrahim Sani/.test(e.innerText)
          && /CSC 205 past questions/.test(e.innerText)).length,
        // And when it is gone the box says so while the reshare keeps its own words.
        gone: cards.filter((c, i) => Boolean(embeds[i]) && /Post unavailable/.test(embeds[i].innerText)
          && /The original is gone now/.test(c.innerText)).length,
      };
    });
    if (facts.cards !== 3) throw Error(`expected 3 reshared cards, got ${facts.cards}`);
    if (facts.plain !== 3) throw Error(`${facts.plain} of 3 reshared top lines are plain text`);
    if (facts.carried !== 2) throw Error(`${facts.carried} of 2 reshares of p1 carry the original`);
    if (facts.gone !== 1) throw Error(`${facts.gone} of 1 reshare of a deleted post reads Post unavailable`);
    await page.locator('[data-post-card="rs1"]').first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
  },

  async reshare(page) {
    /* Row 92 · the reshare sheet (Door Book P#092, design p.92, atlas `reshare-sheet`).
       The frame is the sheet as the app draws it: the panel's three rows. Everything the
       row promises is exercised in front of the camera BEFORE the frame is shot, so the
       picture is not staged and the fixture is left exactly as it was found. */
    const rows = async () => (await (await fetch(`${MOCK}/rest/v1/confessions?select=id&parent_confession_id=eq.p1`)).json()).length;
    /* The count lives on the card's own action, because that is where the design puts it
       (P#092: "Reshare -> toast 'Reshared to your profile', count +1"). */
    const cardCount = async () => {
      const b = page.locator('[data-post-card="p1"] button[aria-label^="Reshare this post"]').first();
      return (await b.isVisible().catch(() => false)) ? (await b.textContent())?.trim() ?? '' : null;
    };
    const openSheet = async (times) => {
      const card = page.locator('[data-post-card="p1"]').first();
      await card.getByRole('button', { name: new RegExp(`^Reshare this post, reshared ${times} times$`) }).first().click();
      await page.waitForSelector('[data-testid="reshare-sheet"]', { timeout: 8000 });
      await page.waitForTimeout(400);
      return card;
    };
    await home(page);
    const start = await rows();
    if (start !== 2) throw Error(`fixture: expected 2 reshares of p1, found ${start}`);
    if ((await cardCount()) !== '2') throw Error(`the card prints the reshare count as "${await cardCount()}", expected 2`);
    let card = page.locator('[data-post-card="p1"]').first();
    await card.scrollIntoViewIfNeeded();
    card = await openSheet(2);
    const seen = await page.evaluate(() => {
      const sheet = document.querySelector('[data-testid="reshare-sheet"]');
      return [...(sheet ? sheet.querySelectorAll('button[data-action-id]') : [])]
        .map((b) => (b.textContent || '').replace(/\s+/g, ' ').trim());
    });
    /* The panel's own copy, in the panel's own order. Spans concatenate without a space in
       textContent, so the expectation is written the way the DOM yields it. */
    const wanted = ['ReshareShows on your profile and to your connections',
      'Add your own wordsQuote this post', 'Share to...'];
    if (JSON.stringify(seen) !== JSON.stringify(wanted)) {
      throw Error('sheet rows are not the design\'s: ' + JSON.stringify(seen));
    }
    /* Reshare, and watch the promise: one row on the server with the original's id, the
       toast the book names, and the card's count moving by one. */
    await page.getByTestId('reshare-go').click();
    await page.waitForTimeout(1800);
    const made = await rows();
    if (made !== 3) throw Error(`Reshare wrote ${made - start} rows, expected 1`);
    const toasted = await page.getByText('Reshared to your profile').first().isVisible().catch(() => false);
    if (!toasted) throw Error('the reshare printed no toast');
    if ((await cardCount()) !== '3') throw Error(`the count did not move: ${await cardCount()}`);
    /* Reopen: the FIRST row must now be Undo, because the server says this reader has a
       reshare of this post — which is also what makes it survive a reload. */
    await card.scrollIntoViewIfNeeded();
    await openSheet(3);
    const undoLabel = (await page.getByTestId('reshare-undo').textContent() || '').replace(/\s+/g, ' ').trim();
    if (!/^Undo reshareRemoves it from your profile$/.test(undoLabel)) {
      throw Error('the reshared state did not change the first row: ' + undoLabel);
    }
    if (await page.getByTestId('reshare-go').count()) throw Error('Reshare and Undo are both offered at once');
    await page.getByTestId('reshare-undo').click();
    await page.waitForTimeout(1800);
    const after = await rows();
    if (after !== 2) throw Error(`Undo left ${after} rows on the server, expected 2`);
    const removed = await page.getByText('Reshare removed').first().isVisible().catch(() => false);
    if (!removed) throw Error('the undo printed no toast');
    /* "Add your own words" is a destination, so it must leave this sheet and open the
       composer — and open it as a NAMED post carrying the original, because a reshare is
       published as the person who shared it. Rewritten when row 93 landed: the sheet it
       opens is titled Reshare with the post embedded, and 'New post' was the title from
       before that row existed, so an assertion that still demanded it was describing a
       screen the app no longer draws. */
    await card.scrollIntoViewIfNeeded();
    await openSheet(2);
    await page.getByTestId('reshare-quote').click();
    await page.waitForTimeout(1400);
    const composed = await page.evaluate(() => {
      const t = document.body.innerText.replace(/\s+/g, ' ');
      return /Reshare/.test(t) && /Signed as /.test(t)
        && Boolean(document.querySelector('[data-testid="quote-original"]'));
    });
    if (!composed) throw Error('the quote row did not open the composer as a named post');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(700);
    /* Now the frame. The undo's toast is allowed to expire first — the design draws no
       toast on this frame, and shooting through your own notification would be a staged
       picture of a screen that is not the design's. */
    await page.waitForTimeout(2800);
    await card.scrollIntoViewIfNeeded();
    await openSheet(2);
  },
  /* The pull indicator only exists mid-gesture, so the gesture is dispatched as
     real touch input through CDP — the compositor path a finger takes, not a
     synthetic event React might never see. The frame is the indicator after
     release, which is the state the design draws ("Updating the gist…"). */
  async refresh(page) {
    await home(page);
    const cdp = await page.context().newCDPSession(page);
    const point = (y) => [{ x: 180, y, radiusX: 12, radiusY: 12, force: 1, id: 1 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(180) });
    for (let y = 180; y <= 360; y += 15) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(y) });
      await page.waitForTimeout(16);
    }
    /* Shoot at threshold, before release: that is the frame the indicator is in
       while a finger is still down. The state is asserted, so a pull that never
       registered fails the row instead of shipping a plain Home frame. */
    const state = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="pull-to-refresh"]');
      return el ? { state: el.dataset.state, armed: el.dataset.armed, opacity: getComputedStyle(el).opacity } : null;
    });
    if (!state || state.opacity === '0') throw Error(`pull indicator missing (${JSON.stringify(state)})`);
  },

  /* The app's reactions are the six named / three anonymous chips on the card;
     the design draws the same reactions behind a long-press picker. */
  async reactions(page) {
    await home(page);
    const card = page.getByRole('button', { name: /^React with/ }).first();
    await card.scrollIntoViewIfNeeded();
    /* Put the reaction row in the middle of the frame instead of under the
       dock, which is where scrollIntoViewIfNeeded parks it. */
    const box = await card.boundingBox();
    if (box) {
      await page.evaluate((y) => window.scrollBy(0, y), box.y - 380);
      await page.waitForTimeout(700);
    }
  },

  /* Design p.77: double-tap the photo inside a post card. The surface is the
     element the gesture hook is attached to (data-double-tap-target), so there
     is no guessing which image is a post: the moment strip, the Create control
     and the tab avatars carry no such attribute. */
  async burst(page) {
    await home(page);
    /* The harness shoots with reduced motion on so nothing lands mid-animation.
       This row is the animation, so motion is allowed for its frames only. */
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const box = await page.evaluate(async () => {
      const surfaces = [...document.querySelectorAll('[data-double-tap-target]')];
      for (const surface of surfaces) {
        surface.scrollIntoView({ block: 'center' });
        await new Promise((r) => setTimeout(r, 400));
        const rect = surface.getBoundingClientRect();
        if (rect.width < 240 || rect.height < 140) continue;
        if (rect.top < 80 || rect.bottom > window.innerHeight - 110) continue;
        const x = rect.x + rect.width / 2;
        const y = rect.y + rect.height / 2;
        const hit = document.elementFromPoint(x, y);
        return { x, y, inside: Boolean(hit && surface.contains(hit)) };
      }
      return null;
    });
    if (!box) throw Error('no post photo surface in the feed');
    if (!box.inside) throw Error('centre of the photo is covered');
    await page.waitForTimeout(300);
    let particles = 0;
    const seen = [];
    for (let attempt = 0; attempt < 5 && !particles; attempt += 1) {
      await page.touchscreen.tap(box.x, box.y);
      await page.waitForTimeout(90);
      await page.touchscreen.tap(box.x, box.y);
      await page.waitForTimeout(130);
      particles = await page.evaluate(() => document.querySelectorAll('[data-testid="like-burst-particle"]').length);
      if (!particles) {
        seen.push(await page.evaluate(() => document.querySelectorAll('[data-testid="double-tap-heart"]').length));
        await page.waitForTimeout(420);
      }
    }
    if (!particles) throw Error('burst did not fire after 5 pairs; hearts ' + JSON.stringify(seen));
  },

  async menu(page) {
    await home(page);
    await page.getByRole('button', { name: 'Options for this post' }).first().click();
    await page.waitForTimeout(900);
  },

  async share(page) {
    await home(page);
    await page.getByRole('button', { name: 'Share post' }).first().click();
    await page.waitForTimeout(1000);
  },

  async report(page) {
    await home(page);
    await page.getByRole('button', { name: 'Options for this post' }).first().click();
    await page.waitForTimeout(700);
    await page.getByRole('button', { name: /^Report post$/ }).first().click();
    await page.waitForTimeout(1000);
  },

  /* Design p.81: the report sheet's self-harm branch. Choosing it opens the
     help card first — the report waits behind "Anything else?". */
  async selfharm(page) {
    await home(page);
    await page.getByRole('button', { name: 'Options for this post' }).first().click();
    await page.waitForTimeout(700);
    await page.getByRole('button', { name: /^Report post$/ }).first().click();
    await page.waitForTimeout(900);
    await page.getByRole('button', { name: /^Self-harm or suicide/ }).first().click();
    await page.waitForTimeout(900);
    /* The frame is checked against design p.81 rather than against the app's own
       memory: the card's heading and copy, the lifebuoy inside the green button,
       the handset inside the grey call row, the call row dialling the constant,
       and the report left behind as plain text. The title/subtitle pair the sheet
       used to invent ('Get help now' / 'Talk to someone first. The report can
       wait.') is not in the design, so its presence fails the row. */
    const card = await page.evaluate(() => {
      const t = document.body.innerText.replace(/\s+/g, ' ');
      const byText = (sel, re) => [...document.querySelectorAll(sel)].find((n) => re.test((n.textContent || '').trim()));
      const help = byText('button', /^Get help now$/);
      const call = byText('a', /^Call campus counselling$/);
      const cont = byText('button', /^Continue with the report$/);
      return {
        heading: /You’re not alone/.test(t),
        copy: /help is available right now/.test(t),
        invented: /Talk to someone first/.test(t),
        helpIcon: Boolean(help && help.querySelector('svg')),
        callIcon: Boolean(call && call.querySelector('svg')),
        callHref: call ? call.getAttribute('href') : null,
        cont: Boolean(cont),
      };
    });
    if (card.invented) throw Error('the help sheet still carries a title the design does not draw');
    if (!card.heading || !card.copy || !card.helpIcon || !card.callIcon || !card.cont) {
      throw Error('help card does not match design p.81: ' + JSON.stringify(card));
    }
    if (card.callHref !== 'tel:08000000000') {
      throw Error('call row does not dial CAMPUS_COUNSELLING_LINE: ' + String(card.callHref));
    }
  },

  /* Design p.83: the block card. Reached from p.78's menu on a post that carries an
     account to block — after 20261347 that means a named post, and a Whisper's menu
     must NOT offer it, which the step asserts too. The step then blocks for real,
     proves the post left the feed and the profile array changed, and puts the
     fixture back so the frame is shot with the card over a feed that still holds
     every other row. */
  /* Design p.82 'Report submitted': the sheet that closes a report, with the two
     follow-ups on the same person. Two reports are really sent, because the shape of
     the sheet is the claim — a Whisper has no author the app is allowed to know, so its
     sheet is Done only, and a named post's sheet carries Mute and Block. The frame is
     then shot on a DIFFERENT author (Yusuf, on the poll card) so a hardcoded name in the
     markup could not pass. */
  async done(page) {
    const sendReport = async (postId, reason) => {
      await home(page);
      const card = page.locator(`[data-post-card="${postId}"]`).first();
      if (!(await card.count())) throw Error(`post ${postId} is not in the feed to report`);
      await card.scrollIntoViewIfNeeded();
      await card.getByRole('button', { name: 'Options for this post' }).first().click();
      await page.waitForTimeout(800);
      await page.getByRole('button', { name: /^Report post$/ }).first().click();
      await page.waitForTimeout(900);
      await page.getByRole('button', { name: new RegExp('^' + reason) }).first().click();
      await page.waitForTimeout(700);
      await page.getByRole('button', { name: /^Send report$/ }).first().click();
      await page.waitForSelector('text=Thanks for looking out', { timeout: 6000 }).catch(() => undefined);
      await page.waitForTimeout(600);
      return page.evaluate(() => {
        const t = document.body.innerText.replace(/\s+/g, ' ');
        const shown = (n) => Boolean(n.getBoundingClientRect().height);
        const names = [...document.querySelectorAll('button')].filter(shown)
          .map((b) => (b.textContent || '').replace(/\s+/g, ' ').trim());
        const done = [...document.querySelectorAll('button')].find(
          (b) => shown(b) && (b.textContent || '').trim() === 'Done');
        const col = done ? done.parentElement?.parentElement : null;
        return {
          heading: /Thanks for looking out/.test(t),
          copy: /Student moderators will review this within 24 hours/.test(t) &&
            /update in Notifications/.test(t),
          follow: names.filter((n2) => /^(Mute|Block|Unmute) /.test(n2)),
          done: Boolean(done),
          /* the design draws a filled brand button, and the mark is an icon, not a letter */
          doneFilled: Boolean(done && /text-on-brand/.test(done.className) && /brand-fill/.test(done.className)),
          mark: Boolean(col && col.querySelector('svg')),
          /* the toast this sheet replaces must not also fire */
          toast: /Report sent/.test(t),
          /* p.82 draws no grabber: the sheet's first mark is the shield, and the
             heading sits on one line. */
          /* the design's Btn is 52px tall with a 20px icon; the frame is the spec, so the
             row fails if the sheet ships the app's smaller 48px button idiom. */
          btnHeights: [...document.querySelectorAll('button')]
            .filter((b) => /^(Mute|Block|Unmute) |^Done$/.test((b.textContent || '').trim()) && b.getBoundingClientRect().height)
            .map((b) => Math.round(b.getBoundingClientRect().height)),
          iconInButtons: [...document.querySelectorAll('button')]
            .filter((b) => /^(Mute|Block|Unmute) /.test((b.textContent || '').trim()) && b.getBoundingClientRect().height)
            .every((b) => Boolean(b.querySelector('svg'))),
          grabber: Boolean([...document.querySelectorAll('span[aria-hidden="true"]')].find(
            (n) => /w-\[38px\]/.test(n.className) && n.getBoundingClientRect().height)),
          headingLines: (() => {
            const h = [...document.querySelectorAll('h3')].find((n) => /^Thanks for looking out$/.test((n.textContent || '').trim()));
            if (!h) return null;
            return Math.round(h.getBoundingClientRect().height / (24 * 1.2));
          })(),
        };
      });
    };

    const w = await sendReport('w1', 'Harassment or bullying');
    if (!w.heading || !w.copy || !w.done || w.mark !== true) {
      throw Error('report sheet is not the design p.82 frame: ' + JSON.stringify(w));
    }
    /* The design draws one frame at ~390, where its 24px heading is a single line. At
       320 the same 24px heading legitimately wraps, so only the grabber rule is absolute. */
    if (w.grabber || w.btnHeights.some((h) => h < 52) || !w.iconInButtons) {
      throw Error('sheet buttons are not the design p.82 buttons: ' + JSON.stringify(w));
    }
    if (w.grabber || (page.viewportSize().width >= 375 && w.headingLines !== 1)) {
      throw Error('p.82 draws no grabber and one heading line at the design width: ' + JSON.stringify(w));
    }
    if (w.follow.length) throw Error('a Whisper offered a follow-up with no author to follow: ' + JSON.stringify(w));
    await page.getByRole('button', { name: 'Done', exact: true }).first().click();
    await page.waitForTimeout(900);
    if (await page.locator('text=Thanks for looking out').count()) {
      throw Error('Done did not close the report sheet');
    }

    const n = await sendReport('p1', 'Harassment or bullying');
    if (!n.follow.includes('Mute Ibrahim Sani') || !n.follow.includes('Block Ibrahim Sani')) {
      throw Error('a named post\'s sheet is missing its follow-ups: ' + JSON.stringify(n));
    }
    if (n.toast) throw Error('the report toast fired as well as the sheet that replaces it');
    /* Mute has to be the real mute, not a label: the author's posts leave the feed on
       this phone and come back. (The first pass of this step caught the memo that builds
       the feed never depending on the mute store, so the label flipped, the toast fired
       and both posts stayed.) */
    const feedNow = () => page.evaluate(() =>
      [...document.querySelectorAll('[data-post-card]')].map((n) => n.getAttribute('data-post-card')));
    const beforeMute = await feedNow(page);
    await page.getByRole('button', { name: /^Mute Ibrahim Sani$/ }).first().click();
    await page.waitForTimeout(1400);
    const afterMute = await feedNow(page);
    const label = await page.evaluate(() => [...document.querySelectorAll('button')]
      .filter((b) => b.getBoundingClientRect().height)
      .map((b) => (b.textContent || '').replace(/\s+/g, ' ').trim())
      .filter((t) => /^(Mute|Unmute|Block) /.test(t)));
    if (afterMute.includes('p1') || afterMute.includes('44444444-4444-4444-8444-444444444444')) {
      throw Error(`mute left the author's posts in the feed (${beforeMute.length} -> ${afterMute.length}): ${JSON.stringify(afterMute)}`);
    }
    if (!label.includes('Unmute Ibrahim Sani')) throw Error('mute did not flip its own label: ' + JSON.stringify(label));
    await page.getByRole('button', { name: /^Unmute Ibrahim Sani$/ }).first().click();
    await page.waitForTimeout(1400);
    const afterUnmute = await feedNow(page);
    if (!afterUnmute.includes('p1') || !afterUnmute.includes('44444444-4444-4444-8444-444444444444')) {
      throw Error('unmute did not bring the posts back: ' + JSON.stringify(afterUnmute));
    }
    /* The design's arrow from here is p.83's card, so the button has to reach it. */
    await page.getByRole('button', { name: /^Block Ibrahim Sani$/ }).first().click();
    await page.waitForSelector('[role="alertdialog"]', { timeout: 4000 }).catch(() => undefined);
    const asked = await page.evaluate(() => {
      const el = document.querySelector('[role="alertdialog"]');
      return el ? (el.querySelector('h2')?.textContent || '').trim() : null;
    });
    if (asked !== 'Block Ibrahim Sani?') {
      throw Error('Block on the report sheet does not open p.83: ' + JSON.stringify(asked));
    }
    await page.locator('[role="alertdialog"]').getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.waitForTimeout(700);
    if (await page.locator('[role="alertdialog"]').count()) throw Error('Cancel left the block card open');

    const frame = await sendReport('p2', 'Spam or scam');
    if (frame.grabber || frame.btnHeights.some((h) => h < 52) || !frame.iconInButtons ||
        (page.viewportSize().width >= 375 && frame.headingLines !== 1) ||
        !frame.heading || !frame.copy || !frame.done ||
        !frame.follow.includes('Mute Yusuf Adamu') || !frame.follow.includes('Block Yusuf Adamu')) {
      throw Error('p.82 frame not reached on the named poll post: ' + JSON.stringify(frame));
    }
  },

  /* Design p.84 'Home · Offline'. The offline is real: Playwright's setOffline blocks
     the browser's network, so navigator.onLine flips and every request genuinely fails.
     Nothing about this row is a fixture — the banner, the queued like, the queued post and
     the send on reconnect are all driven through the UI and then read back from the double. */
  /* P#110 `feed-order`: the added control the Book draws at the right end of Home's tab
     strip, and the sheet it opens. The frame is the sheet, because that is the screen the
     design draws; the chip's own geometry is asserted first, so a Home whose control is
     missing, mis-sized or overflowing cannot pass. */
  async order(page) {
    await home(page);
    const strip = await page.evaluate(() => {
      const bar = document.querySelector('[role="tablist"][aria-label="Home sections"]');
      const chip = document.querySelector('[data-testid="feed-order-chip"]');
      if (!bar || !chip) return { error: 'no tab strip or no chip' };
      const box = (el) => {
        const b = el.getBoundingClientRect();
        return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right) };
      };
      const tabs = [...bar.querySelectorAll('[role="tab"]')].map((t) => ({ label: t.innerText.trim(), ...box(t) }));
      /* A card body, not the feed container: the shell wraps the stream in its own
         full-bleed elements and [data-post-card] is not on every card in every view. */
      const card = document.querySelector('[data-post-card]');
      return {
        tabs,
        chip: box(chip),
        pill: box(chip.firstElementChild),
        text: chip.innerText.replace(/\s+/g, ' ').trim(),
        aria: chip.getAttribute('aria-label'),
        wide: window.innerWidth > 350,
        cardRight: card ? Math.round(card.getBoundingClientRect().right) : null,
        barRight: Math.round(bar.getBoundingClientRect().right),
        barPad: parseFloat(getComputedStyle(bar).paddingRight) || 0,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    if (strip.error) throw Error(strip.error);
    if (strip.tabs.length !== 3) throw Error('home lost its three tabs: ' + JSON.stringify(strip.tabs));
    const gap = strip.tabs[1].x - (strip.tabs[0].x + strip.tabs[0].w);
    if (Math.abs(gap - 24) > 2) throw Error(String.raw`tab gap is not the Book's 24 px: ${gap}`);
    if (!(strip.tabs[0].x < strip.tabs[1].x && strip.tabs[1].x < strip.tabs[2].x)) {
      throw Error('tabs are not left-aligned in order: ' + JSON.stringify(strip.tabs.map((t) => t.x)));
    }
    /* DEC-13: the labelled 72x30 pill the Book measures, or — where the strip cannot hold a
       word and the tab that follows it — the same pill with the word dropped and 44 px of
       square kept. Narrow is not "wrapped" and not "cut". */
    if (strip.wide) {
      if (Math.abs(strip.pill.w - 72) > 1 || Math.abs(strip.pill.h - 30) > 1) {
        throw Error('the chip is not the 72x30 pill the Book measures: ' + JSON.stringify(strip.pill));
      }
      if (!/^(Top|Newest)$/.test(strip.text)) throw Error('the wide chip must print the current choice: ' + JSON.stringify(strip.text));
    } else {
      if (Math.abs(strip.pill.w - 44) > 1 || Math.abs(strip.pill.h - 30) > 1) {
        throw Error('the narrow chip is not the 44x30 square DEC-13 asks for: ' + JSON.stringify(strip.pill));
      }
      if (!/Feed order: (Top|Newest)/.test(strip.aria || '')) {
        throw Error('the narrow chip dropped its accessible name: ' + JSON.stringify(strip.aria));
      }
    }
    if (Math.abs(strip.chip.h - 44) > 1) throw Error('the chip hit box is not 44 tall: ' + strip.chip.h);
    /* The chip shares the strip's content edge, which is how the design places it: the tab bar
       carries the shell gutter as padding and the pill ends on it. Measured against the bar's
       own box rather than a card, because the top card of For You is a full-bleed Moment. */
    const edge = strip.barRight - strip.barPad;
    if (Math.abs(edge - strip.pill.right) > 2) {
      throw Error('the chip is not on the strip content edge (edge ' + edge + ', pill ' + strip.pill.right + ')');
    }
    if (strip.overflow > 0) throw Error('the strip overflows the viewport by ' + strip.overflow + ' px');

    await page.locator('[data-testid="feed-order-chip"]').click();
    await page.waitForTimeout(1100);
    const sheet = await page.evaluate(() => {
      const dlg = [...document.querySelectorAll('[role="dialog"]')].find((d) => /Order posts by/.test(d.innerText || ''));
      if (!dlg) return { error: 'the sheet did not open' };
      const rows = [...dlg.querySelectorAll('[role="radio"]')].map((r) => {
        const b = r.getBoundingClientRect();
        const tile = r.firstElementChild.getBoundingClientRect();
        return { text: r.innerText.replace(/\s+/g, ' ').trim(), checked: r.getAttribute('aria-checked'), h: Math.round(b.height), tile: Math.round(tile.width) };
      });
      const third = [...dlg.querySelectorAll('button')].find((b) => /Choose what my feed shows/.test(b.innerText));
      const b = dlg.getBoundingClientRect();
      return { rows, third: third ? third.innerText.trim() : null, h: Math.round(b.height), vh: window.innerHeight };
    });
    if (sheet.error) throw Error(sheet.error);
    if (sheet.rows.length !== 2) throw Error('the order sheet must hold exactly two orders: ' + JSON.stringify(sheet.rows));
    if (!/Top/.test(sheet.rows[0].text) || sheet.rows[0].checked !== 'true') {
      throw Error('Top is not the default the Book asks for: ' + JSON.stringify(sheet.rows[0]));
    }
    if (!/Newest/.test(sheet.rows[1].text) || !/Latest posts first/.test(sheet.rows[1].text)) {
      throw Error('the Newest row is not the design: ' + JSON.stringify(sheet.rows[1]));
    }
    if (!/Choose what my feed shows/.test(sheet.third || '')) throw Error('the third row is missing');
    if (sheet.h > sheet.vh * 0.9 + 1) throw Error('the sheet is taller than 90 % of the viewport (DEC-13)');
    if (Math.abs(sheet.rows[0].tile - 44) > 2) throw Error('the order tiles are not the design 46px squares: ' + sheet.rows[0].tile);
    /* The frame the row is about: the sheet open over the feed it reorders. */
    await page.waitForTimeout(400);
  },

  async offline(page) {
    await home(page);
    /* The control P#110 adds now decides which post sits under this banner, and on this data
       the "Top" post is a file card 616 px tall — too tall for the banner, that card and the
       queued line to share an 844 px viewport. The Book's own p.84 frame has a short post in
       that place, so the device is set to "Newest" for this row (a real per-device choice, not
       a rig: see src/lib/feedOrder.ts) and the row's note names it. Row 110 shoots the default. */
    await page.evaluate(() => localStorage.setItem('gsu:feed-order', 'newest'));
    await home(page);
    const mock = process.env.MOCK_URL || 'http://127.0.0.1:54321';
    const MARKER = 'Offline harness draft, sent when the network returns';
    const rows = async (path) => {
      const res = await fetch(`${mock}/rest/v1/${path}`, { headers: { Accept: 'application/json' } });
      return res.json();
    };
    const feedIds = () => page.evaluate(() =>
      [...document.querySelectorAll('[data-post-card]')].map((n) => n.getAttribute('data-post-card')));
    const queueLine = () => page.evaluate(() => {
      const el = document.querySelector('[data-testid="outbox-line"]');
      if (!el) return null;
      return { text: el.textContent.replace(/\s+/g, ' ').trim(), icon: Boolean(el.querySelector('svg')) };
    });
    /* The Create sheet is a lazily fetched chunk (lib/lazyChunk). A phone that lost
       signal mid-session already downloaded it, so the step warms it while still online
       and then drops the network — otherwise this would be measuring chunk fetching, not
       the queue. */
    const openComposer = async () => {
      /* The tab dock minimises on scroll-down. It used to hide Create along with the other
         tabs (the old `data-minimised` rule in styles/system.css), which is the bug row 84's
         note recorded; that is fixed this pass. The feed still goes back to the top before
         the composer opens, because the design's frame is a feed seen from its head. */
      await page.evaluate(() => {
        const root = [...document.querySelectorAll('*')].find(
          (n) => n.scrollHeight > n.clientHeight + 200 && n.querySelector('[data-post-card]'));
        if (root) root.scrollTop = 0;
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(700);
      await page.locator('.gx-tabbar [aria-label="Create"]').first().click();
      await page.waitForTimeout(1100);
      await page.locator('button[aria-label="Post"]').first().click();
      await page.waitForTimeout(1100);
    };
    await page.locator('.gx-tabbar [aria-label="Create"]').first().click();
    await page.waitForTimeout(1100);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(700);

    await page.context().setOffline(true);
    await page.waitForTimeout(900);
    const banner = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="offline-banner"]');
      if (!el) return null;
      const box = el.getBoundingClientRect();
      return {
        text: el.textContent.replace(/\s+/g, ' ').trim(),
        icon: Boolean(el.querySelector('svg')),
        w: Math.round(box.width),
        h: Math.round(box.height),
      };
    });
    if (!banner) throw Error('no offline banner drawn while the browser is offline');
    if (!/^You’re offline\. Showing saved posts\. Likes will send later\.$/.test(banner.text)) {
      throw Error('offline banner copy is not design p.84: ' + JSON.stringify(banner));
    }
    if (!banner.icon || banner.h < 34 || banner.w < 280) {
      throw Error('offline banner is not the design row: ' + JSON.stringify(banner));
    }
    const cached = await feedIds(page);
    if (cached.length < 3) throw Error('the cached feed went away when the network did: ' + JSON.stringify(cached));

    /* A like tapped offline must be queued and shown, and must NOT reach the database. */
    const p1 = page.locator('[data-post-card="p1"]').first();
    await p1.scrollIntoViewIfNeeded();
    await p1.getByRole('button', { name: /^Like post/ }).first().click();
    await page.waitForTimeout(900);
    const pressed = await p1.getByRole('button', { name: /^(Un)?like post/i }).first().getAttribute('aria-pressed');
    const queuedLike = await page.evaluate(() => JSON.parse(localStorage.getItem('gsu:post-outbox') || '{}'));
    if (pressed !== 'true') throw Error('an offline like did not move the card');
    if (!JSON.stringify(queuedLike).includes('like')) throw Error('an offline like was not queued: ' + JSON.stringify(queuedLike));
    /* `confession_upvotes` keys on confession_id, not post_id. A first draft of these two
       reads asked for the wrong column, which made the offline check pass vacuously and the
       reconnect check fail — the shape of the answer, not just its length, is asserted now. */
    const earlyUps = await rows('confession_upvotes?confession_id=eq.p1&select=user_id');
    if (!Array.isArray(earlyUps)) throw Error('the double did not answer the upvote read: ' + JSON.stringify(earlyUps));
    if (earlyUps.length) throw Error('the queued like reached the database while offline');

    /* A post written offline is accepted, not refused, and the design's line appears. */
    await openComposer(page);
    await page.locator('textarea[aria-label="Post text"]').fill(MARKER);
    await page.locator('button[form="campus-composer"][type=submit]').click();
    await page.waitForTimeout(1400);
    const line = await queueLine();
    if (!line || !/1 post waiting to send/.test(line.text) || !line.icon) {
      throw Error('the queued-actions line is not design p.84: ' + JSON.stringify(line));
    }
    if ((await rows('confessions?select=id')).some((r) => r.id && String(r.id).includes('offline'))) {
      throw Error('the queued post reached the database while offline');
    }

    /* Back on line: the queue drains on its own, the clock becomes the tick, and both
       writes land without another tap. This is the part a static frame cannot show. */
    await page.context().setOffline(false);
    await page.waitForTimeout(2600);
    const tick = await queueLine();
    if (!tick || !/sent/i.test(tick.text)) throw Error('reconnect did not produce the tick state: ' + JSON.stringify(tick));
    const posts = await rows('confessions?select=id,content');
    const sent = Array.isArray(posts) && posts.some((r) => String(r.content || '').includes(MARKER));
    const ups = await rows('confession_upvotes?confession_id=eq.p1&select=user_id');
    if (!sent) throw Error('the queued post never reached the database after reconnect');
    if (!Array.isArray(ups) || !ups.some((u) => u.user_id === 'u-me')) {
      throw Error('the queued like never reached the database after reconnect: ' + JSON.stringify(ups));
    }
    const leftover = await page.evaluate(() => JSON.parse(localStorage.getItem('gsu:post-outbox') || '{}'));
    if (Object.keys(leftover).length) throw Error('the queue was not emptied after a successful send: ' + JSON.stringify(leftover));

    /* U-020 (The Door Book, 07-not-designed.md): "Queue max 50 actions or 24 h. Over that:
       msg-not-sent for chats, a banner for posts. Never drop silently." Row 84 shipped a cap
       of 40 and no age limit; the Book's number is 50, and the age limit is the half that
       decides what the feed has to say. Both halves are tested against the real store here,
       because a banner that only exists in a code comment is not a banner. The store is
       seeded through localStorage and then announced with a real `storage` event — the path a
       second tab takes — because the module caches what it has already read. */
    const uid = Object.keys(queuedLike || {})[0] || 'u-me';
    const AGED = 'Offline harness draft from yesterday';
    const seedOutbox = async (items) => {
      await page.evaluate(([u, list]) => {
        localStorage.setItem('gsu:post-outbox', JSON.stringify({ [u]: { items: list, expired: [] } }));
        window.dispatchEvent(new StorageEvent('storage', { key: 'gsu:post-outbox' }));
      }, [uid, items]);
      await page.waitForTimeout(700);
    };
    await page.context().setOffline(true);
    await page.waitForTimeout(700);
    await seedOutbox([{
      kind: 'post', id: 'p-aged-1', at: Date.now() - 25 * 60 * 60 * 1000,
      draft: { category: 'Campus Gist', text: AGED, postAs: 'named', audience: 'everyone', poll: null },
    }]);
    const expiredLine = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="outbox-expired"]');
      if (!el) return null;
      return { text: el.textContent.replace(/\s+/g, ' ').trim(), button: Boolean(el.querySelector('button')) };
    });
    if (!expiredLine || !/waited a full day and was not sent/.test(expiredLine.text)) {
      throw Error('a day-old queued post was not announced by a banner: ' + JSON.stringify(expiredLine));
    }
    if (!expiredLine.button) throw Error('the expired banner offers no way to get the words back');
    /* Back on line: the run must skip the retired draft, not replay it. */
    await page.context().setOffline(false);
    await page.waitForTimeout(2200);
    const afterAged = await rows('confessions?select=id,content');
    if (Array.isArray(afterAged) && afterAged.some((r) => String(r.content || '').includes(AGED))) {
      throw Error('the 24-hour limit did not hold: a day-old draft was replayed to the server');
    }
    const stillShown = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="outbox-expired"]');
      return el ? el.textContent.replace(/\s+/g, ' ').trim() : null;
    });
    if (!stillShown) throw Error('the expired draft vanished from the banner after the flush');
    /* The banner's action is the "never drop silently" half: the student's own words come
       back into the composer instead of being thrown away behind the queue. */
    await page.locator('[data-testid="outbox-expired"] button').click();
    await page.waitForTimeout(1400);
    const backInComposer = await page.evaluate(() => {
      const el = document.querySelector('textarea[aria-label="Post text"]');
      return el ? el.value : null;
    });
    if (!backInComposer || !backInComposer.includes(AGED)) {
      throw Error('"Write it again" did not hand the draft back: ' + JSON.stringify(backInComposer));
    }
    await page.keyboard.press('Escape');
    await page.waitForTimeout(900);

    /* The 50-action ceiling, seeded rather than tapped out — fifty real taps would be the
       same assertion with more minutes on the clock. Past the ceiling neither a post nor a
       like may be accepted, and neither may be taken quietly. */
    await seedOutbox(Array.from({ length: 50 }, (_, i) => ({
      kind: 'like', id: `l-seed-${i}`, at: Date.now() - (i + 1) * 60000, postId: `seed-post-${i}`, wanted: true,
    })));
    await page.context().setOffline(true);
    await page.waitForTimeout(900);
    const fullCard = page.locator('[data-post-card="p3"]').first();
    await fullCard.scrollIntoViewIfNeeded().catch(() => {});
    const fullLike = fullCard.getByRole('button', { name: /^Like post/ }).first();
    const pressedBefore = await fullLike.getAttribute('aria-pressed').catch(() => null);
    await fullLike.click().catch(() => {});
    await page.waitForTimeout(900);
    const pressedAfter = await fullLike.getAttribute('aria-pressed').catch(() => null);
    const fullBanner = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="banner-error"]');
      return el ? el.textContent.replace(/\s+/g, ' ').trim() : null;
    });
    if (pressedBefore !== pressedAfter) {
      throw Error('a full queue still moved the card: an optimistic like that can never be sent');
    }
    if (!fullBanner || !/50 actions/.test(fullBanner)) {
      throw Error('a full queue did not say so on the like path: ' + JSON.stringify(fullBanner));
    }
    await page.evaluate(() => {
      const root = [...document.querySelectorAll('*')].find(
        (n) => n.scrollHeight > n.clientHeight + 200 && n.querySelector('[data-post-card]'));
      if (root) root.scrollTop = 0;
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(700);
    await page.locator('.gx-tabbar [aria-label="Create"]').first().click();
    await page.waitForTimeout(1200);
    await page.locator('button[aria-label="Post"]').first().click();
    await page.waitForTimeout(1100);
    await page.locator('textarea[aria-label="Post text"]').fill(MARKER + ' past the ceiling');
    await page.locator('button[form="campus-composer"][type=submit]').click();
    await page.waitForTimeout(1200);
    const refusal = await page.evaluate(() => {
      const el = document.querySelector('[role="alert"]');
      return el ? el.textContent.replace(/\s+/g, ' ').trim() : null;
    });
    if (!refusal || !/50 actions/.test(refusal)) {
      throw Error('the composer accepted work past the 50-action ceiling: ' + JSON.stringify(refusal));
    }
    const queuedPast = await page.evaluate(() => JSON.parse(localStorage.getItem('gsu:post-outbox') || '{}'));
    if (!Object.values(queuedPast).some((q) => (q.items || []).length === 50)) {
      throw Error('the queue grew past 50: ' + JSON.stringify(Object.keys(queuedPast)));
    }
    await page.keyboard.press('Escape');
    await page.waitForTimeout(700);
    /* Both banners these checks raised are transient, and design p.84's frame does not contain
       an error strip — the student dismisses it. Dismissing is asserted rather than assumed,
       because a refusal the student cannot get rid of is a second bug, and because the frame
       below has to be the frame the design drew. */
    await page.locator('[data-testid="banner-error"] [aria-label="Dismiss error"]').click();
    await page.waitForTimeout(700);
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="banner-error"]')))) {
      throw Error('the queue-full banner cannot be dismissed');
    }
    /* The module cached the seeded queue; clearing localStorage alone would leave the ceiling
       in place, so the same `storage` event that filled it is used to empty it. */
    await page.evaluate(() => {
      localStorage.removeItem('gsu:post-outbox');
      window.dispatchEvent(new StorageEvent('storage', { key: 'gsu:post-outbox' }));
    });
    await page.waitForTimeout(500);

    /* The frame the row is about: offline again, with something genuinely waiting. */
    await page.context().setOffline(true);
    await page.waitForTimeout(800);
    await openComposer(page);
    await page.locator('textarea[aria-label="Post text"]').fill(MARKER + ' (second pass).');
    await page.locator('button[form="campus-composer"][type=submit]').click();
    await page.waitForTimeout(1400);
    const again = await queueLine();
    if (!again || !/1 post waiting to send/.test(again.text)) {
      const why = await page.evaluate(() => ({
        onLine: navigator.onLine,
        raw: localStorage.getItem('gsu:post-outbox'),
        toasts: [...document.querySelectorAll('[role="status"]')].map((n) => n.textContent.replace(/\s+/g, ' ').trim()),
        alerts: [...document.querySelectorAll('[role="alert"]')].map((n) => n.textContent.replace(/\s+/g, ' ').trim()),
        expired: Boolean(document.querySelector('[data-testid="outbox-expired"]')),
        sheet: Boolean(document.querySelector('textarea[aria-label="Post text"]')),
      }));
      throw Error('second offline pass did not queue a post: ' + JSON.stringify(again) + ' | ' + JSON.stringify(why) + ' | rows=' +
        JSON.stringify((await rows('confessions?select=id,content')).filter((r) => String(r.content || '').includes('second pass')).map((r) => r.id)));
    }
    /* Settle the frame. The design draws the banner, a post and the queued line in one
       screen, so the shot has to hold all three, and the app's own success toast must be
       gone — it is a transient, and a frame with a toast floating over the header is not
       the screen p.84 is comparing against. */
    await page.waitForTimeout(4800);
    const framed = await page.evaluate(() => {
      const root = [...document.querySelectorAll('*')].find(
        (n) => n.scrollHeight > n.clientHeight + 200 && n.querySelector('[data-post-card]'));
      const banner = document.querySelector('[data-testid="offline-banner"]');
      const line = document.querySelector('[data-testid="outbox-line"]');
      if (!root || !banner || !line) return { ok: false, root: !!root, banner: !!banner, line: !!line };
      const before = root.scrollTop;
      /* The header and the tab strip are sticky, so a fixed 76 px clearance used to slide the
         first line of the offline banner under the strip. The clearance is measured off the
         strip's own bottom edge instead, which is the rule the rest of the sheet follows. */
      const strip = document.querySelector('[role="tablist"][aria-label="Home sections"]');
      const head = Math.round(strip ? strip.getBoundingClientRect().bottom + 12 : 76);
      root.scrollTop = Math.max(0, before + banner.getBoundingClientRect().top - head);
      /* The bottom dock is an overlay, so a row can be inside the viewport and still be
         unreadable underneath it. Nudge until the queued line clears the dock. */
      const dock = document.querySelector('.gx-tabbar');
      const dockTop = dock ? dock.getBoundingClientRect().top : window.innerHeight;
      const lb = line.getBoundingClientRect();
      /* The design's frame holds the banner, a post and the queued line at once, and at
         390x844 the app can too. At 320x640 the notice card alone is taller than the room
         left between them, so the two demands fight: honour the design's own geometry where
         the viewport is the design's size, and where it is not, keep the banner (the state
         the row is named after) on screen and let the line fall below the fold. */
      const canHoldBoth = window.innerHeight >= 800;
      if (canHoldBoth && lb.bottom > dockTop - 8) {
        /* Only ever scroll DOWN, to lift a line that is hiding under the dock. Scrolling up to
           chase a 24 px clearance is what used to push the banner off the head of the frame —
           the banner is the state this row is named after, so it holds its place and the line
           keeps its clearance or loses a few pixels of it. */
        const overflow = lb.bottom - (dockTop - 8);
        root.scrollTop += overflow;
        const stillBanner = banner.getBoundingClientRect().top;
        if (stillBanner < 0) {
          root.scrollTop = Math.max(0, root.scrollTop + stillBanner);
        }
      }
      return { ok: true, before, after: root.scrollTop, dockTop: Math.round(dockTop), canHoldBoth };
    });
    if (!framed.ok) throw Error('frame elements missing before the shot: ' + JSON.stringify(framed));
    await page.waitForTimeout(700);
    const seen = await page.evaluate((canHoldBoth) => {
      const inView = (sel) => {
        const n = document.querySelector(sel);
        if (!n) return 'missing';
        const r = n.getBoundingClientRect();
        return r.top >= 0 && r.bottom <= window.innerHeight ? 'in' : `out(${Math.round(r.top)}..${Math.round(r.bottom)}/${window.innerHeight})`;
      };
      return {
        holdBoth: canHoldBoth,
        banner: inView('[data-testid="offline-banner"]'),
        lineAboveDock: (() => {
          const l = document.querySelector('[data-testid="outbox-line"]');
          const d = document.querySelector('.gx-tabbar');
          if (!l || !d) return 'missing';
          return l.getBoundingClientRect().bottom <= d.getBoundingClientRect().top ? 'clear' : 'under dock';
        })(),
        /* The system OfflinePill stands down on Home (design p.84 puts the sentence in the
           feed), so exactly one offline message may be on this screen. */
        pill: Boolean([...document.querySelectorAll('.glass')].find((n) => /showing saved content/.test(n.textContent || '') && n.getBoundingClientRect().height)),
        line: inView('[data-testid="outbox-line"]'),
        toast: /Saved on this phone/.test(document.body.innerText),
      };
    }, framed.canHoldBoth);
    if (seen.banner !== 'in' || (seen.holdBoth && seen.lineAboveDock !== 'clear')) {
      const between = await page.evaluate(() => {
        const banner = document.querySelector('[data-testid="offline-banner"]');
        const line = document.querySelector('[data-testid="outbox-line"]');
        if (!banner || !line) return 'gone';
        const list = banner.closest('[class*="space-y"], main, div');
        const bt = banner.getBoundingClientRect().bottom;
        const lt = line.getBoundingClientRect().top;
        const filler = [...document.querySelectorAll('[data-post-card], .glass, [data-testid]')]
          .map((n) => { const r = n.getBoundingClientRect(); return { id: n.getAttribute('data-testid') || n.getAttribute('data-post-card') || n.tagName.toLowerCase(), top: Math.round(r.top), h: Math.round(r.height) }; })
          .filter((n) => n.top > bt && n.top < lt && n.h > 8).slice(0, 6);
        const card = document.querySelector('[data-post-card="p1"]');
        return {
          filler,
          card: card ? {
            text: card.innerText.replace(/\s+/g, ' ').slice(0, 160),
            img: card.querySelectorAll('img').length,
            media: card.querySelectorAll('video,canvas,svg').length,
            h: Math.round(card.getBoundingClientRect().height),
          } : 'gone',
        };
      });
      throw Error('offline frame lost the banner: ' + JSON.stringify(seen) + ' | ' + JSON.stringify(between));
    }
    if (seen.holdBoth && seen.line !== 'in') {
      throw Error('offline frame does not hold the banner and the queued line: ' + JSON.stringify(seen));
    }
    if (!seen.holdBoth && seen.line !== 'missing') {
      console.log('   84 note: at this viewport the queued line is', seen.line, '(see the row note)');
    }
    if (seen.toast) throw Error('the queue toast was still on screen when the frame was shot');
    if (seen.pill) throw Error('the system offline pill is stacked on top of the feed banner');
  },

  async block(page) {
    /* A Whisper is not somebody the app is allowed to know: 20261347 hands out the
       author's key only on a named post, so the whisper's menu must offer Mute and
       must not offer Block. Checked first, so the row that follows is on screen. */
    await home(page);
    const whisper = page.locator('[data-post-card="w1"]').first();
    if (!(await whisper.count())) throw Error('whisper w1 is not in the feed');
    await whisper.scrollIntoViewIfNeeded();
    await whisper.getByRole('button', { name: 'Options for this post' }).first().click();
    await page.waitForTimeout(800);
    const wRows = await page.evaluate(() =>
      [...document.querySelectorAll('.gx-row')].map((n) => n.textContent.trim()));
    if (!wRows.some((t) => /^Mute /.test(t)) || wRows.some((t) => /^Block /.test(t))) {
      throw Error('a whisper must offer Mute and must not offer Block: ' + JSON.stringify(wRows));
    }
    await closeSheet(page);

    const cardFor = async () => {
      await home(page);
      const card = page.locator('[data-post-card="p1"]').first();
      if (!(await card.count())) throw Error('named post p1 is not in the feed to block from');
      await card.scrollIntoViewIfNeeded();
      await card.getByRole('button', { name: 'Options for this post' }).first().click();
      await page.waitForTimeout(800);
      const rows = await page.evaluate(() =>
        [...document.querySelectorAll('.gx-row')].map((n) => n.textContent.trim()));
      if (!rows.some((t) => /^Block Ibrahim Sani$/.test(t))) {
        throw Error('no Block row on a named post: ' + JSON.stringify(rows));
      }
      await page.getByRole('button', { name: /^Block Ibrahim Sani$/ }).first().click();
      /* The tap can land while the sheet above is still closing, in which case the
         row is gone by the time the mouse comes up. Wait for the card, and if it
         never came, tap the row again rather than shooting a frame of the feed. */
      await page.waitForSelector('[role="alertdialog"]', { timeout: 3000 }).catch(() => undefined);
      if (!(await page.locator('[role="alertdialog"]').count())) {
        await page.getByRole('button', { name: /^Block Ibrahim Sani$/ }).first().click().catch(() => {});
        await page.waitForSelector('[role="alertdialog"]', { timeout: 4000 }).catch(() => undefined);
      }
      await page.waitForTimeout(500);
      return page.evaluate(() => {
        const el = document.querySelector('[role="alertdialog"]');
        if (!el) return { alert: false };
        const names = [...el.querySelectorAll('button')].map((b) => (b.textContent || '').trim());
        const box = el.getBoundingClientRect();
        return {
          alert: true,
          asked: /^Block Ibrahim Sani\?$/.test((el.querySelector('h2')?.textContent || '').trim()),
          copy: /won.t be able to message you or see your posts/.test(el.textContent || '') &&
            /aren.t told/.test(el.textContent || ''),
          cancel: names.includes('Cancel'),
          block: names.includes('Block'),
          centred: Math.abs(box.left + box.width / 2 - window.innerWidth / 2) < 8 &&
            Math.abs(box.top + box.height / 2 - window.innerHeight / 2) < 8,
          width: Math.round(box.width),
        };
      });
    };

    const first = await cardFor(page);
    if (!first.alert || !first.asked || !first.copy || !first.cancel || !first.block) {
      throw Error('block card is not design p.83 yet: ' + JSON.stringify(first));
    }
    if (first.width !== 290) throw Error('p.83 draws a 290px card, got ' + first.width);
    if (!first.centred) throw Error('the card is not centred over the feed as p.83 draws it');

    /* The consequence, on the server rather than in the copy. */
    await page.locator('[role="alertdialog"]').getByRole('button', { name: 'Block', exact: true }).first().click();
    await page.waitForTimeout(1800);
    if (await page.locator('[data-post-card="p1"]').count()) throw Error('the blocked author\'s post is still in the feed');
    const stored = await fetch(`${MOCK}/rest/v1/profiles?id=eq.u-me&select=blocked_users`).then((r) => r.json());
    const list = Array.isArray(stored) && stored[0] ? stored[0].blocked_users : null;
    if (!Array.isArray(list) || !list.includes('u-ibrahim')) {
      throw Error('block did not reach profiles.blocked_users: ' + JSON.stringify(list));
    }
    await fetch(`${MOCK}/rest/v1/profiles?id=eq.u-me`, {
      method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ blocked_users: [] }),
    });
    const last = await cardFor(page);
    console.log('   83 second card:', JSON.stringify(last));
    if (!last.alert) throw Error('the card did not reopen for the frame');
  },

  /* Design p.85: "Tap an option → bar fills and percentage counts up. Haptic: light."
     The settled card is row 91's frame, so this row's job is the count itself, which is
     proven by sampling the printed number while it rolls rather than by shooting it in
     flight. Reduced motion is switched off for the sampling (the whole harness shoots with
     it on) and back on before the frame, so the panel still matches the atlas convention. */
  async 'poll-live'(page) {
    await home(page);
    const before = await page.evaluate(() => document.body.innerText);
    if (/%\s*(Main|LT2|Online)/.test(before) || /75%|25%/.test(before)) {
      throw Error('the poll printed percentages before the student voted');
    }
    const vote = page.getByRole('button', { name: /^Vote for/ }).first();
    await vote.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await vote.click();
    /* The number is only mounted once the results appear, so wait for the first sample
       and then read it every 40 ms for as long as the roll lasts. */
    await page.waitForSelector('[data-testid="poll-pct"]', { timeout: 4000 });
    const roll = [];
    for (let i = 0; i < 30; i += 1) {
      const v = Number(await page.locator('[data-testid="poll-pct"]').first().textContent());
      if (!roll.length || roll[roll.length - 1] !== v) roll.push(v);
      if (v === 75) break;
      await page.waitForTimeout(40);
    }
    if (roll.length < 3) throw Error('percentage did not count up, readings ' + JSON.stringify(roll));
    if (roll[roll.length - 1] !== 75) throw Error('percentage roll did not reach its value: ' + JSON.stringify(roll));
    if (roll.some((v, i) => i > 0 && v < roll[i - 1])) throw Error('percentage counted down: ' + JSON.stringify(roll));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(900);
    const settled = await page.evaluate(() => {
      const t = document.body.innerText.replace(/\s+/g, ' ');
      return {
        text: t,
        pcts: [...document.querySelectorAll('[data-testid="poll-pct"]')].map((n) => n.textContent),
        voted: /You voted/.test(t),
        timeLeft: /\d+d left|\d+h left/.test(t),
        tick: Boolean(document.querySelector('[aria-pressed="true"] svg.lucide-check, [aria-pressed="true"] svg')),
        finalRow: [...document.querySelectorAll('button[aria-pressed]')].map((b) => b.getAttribute('aria-label')),
      };
    });
    if (settled.pcts.join('/') !== '75/25/0') throw Error('settled percentages wrong: ' + JSON.stringify(settled.pcts));
    if (!settled.voted) throw Error('the voted line is missing: ' + settled.text.slice(0, 200));
    if (!settled.timeLeft) throw Error('the vote closed the poll; design p.85 keeps it open: ' + settled.text.slice(0, 200));
    if (!settled.tick) throw Error('the chosen option carries no tick');
    if (!/your vote/.test(settled.finalRow.join(' '))) throw Error('no accessible name marks the voted option');
    /* Two promises p.85's frame makes that a text-only assertion cannot see: the bar has
       to be drawn at the option's percentage, and it has to be *visible* against the well
       it sits in. The literal that was here before this row painted rgba(120,120,128,0.14)
       on a rgba(120,120,128,0.12) track — the same grey at nearly the same alpha, so every
       non-voted bar drew at the right width and could not be seen. Both halves are checked
       on rendered geometry and computed colour now. */
    const bars = await page.evaluate(() => {
      const alpha = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const p = m[1].split(',').map(Number); return p.length < 4 ? 1 : p[3]; };
      const rgb = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); return m ? m[1].split(',').slice(0, 3).map(Number) : null; };
      return [...document.querySelectorAll('button[aria-label*="%"]')].map((b) => {
        const pct = Number(/(\d+)%/.exec(b.getAttribute('aria-label'))[1]);
        const fill = b.querySelector('span[aria-hidden=\"true\"]');
        const fb = fill.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        return {
          pct,
          drawn: Math.round((fb.width / rb.width) * 100),
          fillRgb: rgb(getComputedStyle(fill).backgroundColor),
          fillAlpha: alpha(getComputedStyle(fill).backgroundColor),
          trackAlpha: alpha(getComputedStyle(b).backgroundColor),
        };
      });
    });
    for (const bar of bars) {
      if (bar.pct > 0 && Math.abs(bar.drawn - bar.pct) > 2) {
        throw Error('bar drawn at ' + bar.drawn + '% for a ' + bar.pct + '% option: ' + JSON.stringify(bars));
      }
      const contrast = Math.abs(bar.fillAlpha - bar.trackAlpha);
      const differentHue = bar.fillRgb.some((c, i) => Math.abs(c - 120) > 12);
      if (bar.pct > 0 && contrast < 0.06 && !differentHue) {
        throw Error('the bar is the same surface as its well, so it cannot be seen: ' + JSON.stringify(bar));
      }
    }
    const still = await fetch(`${MOCK}/rest/v1/poll_votes?select=option_index&user_id=eq.u-me`, { headers: { Prefer: 'return=representation' } });
    const rows = await still.json();
    if (!Array.isArray(rows) || !rows.some((r) => r.option_index === 0)) {
      throw Error('the vote never reached the double: ' + JSON.stringify(rows));
    }
    await page.evaluate(() => {
      const root = [...document.querySelectorAll('*')].find(
        (n) => n.scrollHeight > n.clientHeight + 200 && n.querySelector('[data-post-card]'));
      const card = [...document.querySelectorAll('[data-post-card]')].find((n) => n.querySelector('[data-testid="poll-pct"]'));
      if (root && card) root.scrollTop += card.getBoundingClientRect().top - 76;
    });
    await page.waitForTimeout(700);
    const framed = await page.evaluate(() => {
      const card = [...document.querySelectorAll('[data-post-card]')].find((n) => n.querySelector('[data-testid="poll-pct"]'));
      const dock = document.querySelector('.gx-tabbar');
      if (!card) return 'missing';
      const r = card.getBoundingClientRect();
      const d = dock ? dock.getBoundingClientRect().top : window.innerHeight;
      return r.top >= 0 && r.bottom <= d ? 'in' : `out(${Math.round(r.top)}..${Math.round(r.bottom)}, dock ${Math.round(d)})`;
    });
    if (framed !== 'in') throw Error('the poll card is not fully on screen above the dock: ' + framed);
  },

  async 'poll-before'(page) {
    await home(page);
    const vote = page.getByRole('button', { name: /^Vote for/ }).first();
    await vote.scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);
  },

  async 'poll-final'(page) {
    await home(page);
    const vote = page.getByRole('button', { name: /^Vote for/ }).first();
    await vote.scrollIntoViewIfNeeded();
    await vote.click();
    await page.waitForTimeout(2600);
  },

  async connections(page) {
    await home(page);
    await page.getByRole('tab', { name: 'Connections' }).first().click();
    await page.waitForTimeout(1600);
  },

  /* Design p.97: the menu on a post you wrote yourself. The double's fixture p3
     is an approved named post by the signed-in student, which is exactly the
     case the app could not see before: ownership comes from `my_confessions`,
     not from anything on the feed row. The step asserts the owner's rows are the
     ones on screen, so a menu that fell back to the reader's version fails the
     row instead of shipping a copy of row 78. */
  async 'own-menu'(page) {
    await home(page);
    const card = page.locator('[data-post-card="p3"]').first();
    if (!(await card.count())) throw Error('own post p3 is not in the feed');
    await card.scrollIntoViewIfNeeded();
    await card.getByRole('button', { name: 'Options for this post' }).first().click();
    await page.waitForTimeout(900);
    const rows = await sheetRows(page);
    for (const want of ['Edit post', 'Archive post', 'Turn off comments', 'Pin to profile', 'Delete post']) {
      if (!rows.includes(want)) throw Error(`owner row missing: ${want} — sheet ${JSON.stringify(rows)}`);
    }
    if (rows.some((r) => r === 'Report post' || r.startsWith('Mute') || r === 'Not interested')) {
      throw Error('reader rows leaked into the owner menu — ' + JSON.stringify(rows));
    }
  },

  /* Design p.98: the same sheet a moment later, after Delete post is tapped. The
     confirm is inline in the sheet rather than a second alert, so the menu the
     student was reading stays behind it. */
  async 'delete-confirm'(page) {
    await STEPS['own-menu'](page);
    await page.getByRole('button', { name: /^Delete post$/ }).first().click();
    await page.waitForTimeout(700);
    /* The confirm lives under the eight rows, and at 320 the sheet is taller than
       the screen, so the frame is shot the way a student reaches it: scrolled to
       the end. At 375 nothing overflows and the scroll is a no-op. */
    await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('*')].filter((el) =>
        el.scrollHeight > el.clientHeight + 8 &&
        /auto|scroll/.test(getComputedStyle(el).overflowY) &&
        el.querySelector('.gx-row'));
      const el = boxes[boxes.length - 1];
      if (el) el.scrollTop = el.scrollHeight;
    });
    await page.waitForTimeout(400);
    const inFrame = await page.evaluate(() => {
      const t = document.body.innerText.replace(/\s+/g, ' ');
      const names = [...document.querySelectorAll('button')].map((b) => (b.textContent || '').trim());
      const btn = names.find((n) => n === 'Delete');
      const r = [...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === 'Delete')?.getBoundingClientRect();
      return {
        asked: /Delete this post\?/.test(t),
        /* The promise the design prints and the Terms keep: 30 days in Recently
           deleted, which is now literally true because the delete is soft. */
        promises: /restore it from Recently deleted for 30 days/.test(t),
        gentler: names.includes('Archive instead'),
        del: Boolean(btn),
        cancel: names.includes('Cancel'),
        inView: Boolean(r && r.bottom <= window.innerHeight && r.top >= 0),
      };
    });
    const missing = Object.entries(inFrame).filter(([, v]) => !v).map(([k]) => k);
    if (missing.length) throw Error('delete confirm is not design p.98 yet, missing: ' + missing.join(', '));
  },

  /* Design p.99: Settings › Recently deleted. The post is deleted through the
     menu in this same pass, so the screen is shot with a row that is really
     waiting there, and it is put back afterwards so the rows that run after this
     one in the same session still find their post in the feed. */
  async 'recently-deleted'(page) {
    await home(page);
    const card = page.locator('[data-post-card="p3"]').first();
    if (!(await card.count())) throw Error('own post p3 is not in the feed');
    await card.scrollIntoViewIfNeeded();
    await card.getByRole('button', { name: 'Options for this post' }).first().click();
    await page.waitForTimeout(800);
    await page.getByRole('button', { name: /^Delete post$/ }).first().click();
    await page.waitForTimeout(800);
    await page.getByRole('button', { name: /^Delete$/ }).last().click();
    await page.waitForTimeout(2000);
    if (await page.locator('[data-post-card="p3"]').count()) {
      throw Error('the deleted post is still in the feed');
    }
    await page.locator('[aria-label^="Open your profile"]').first().click();
    await page.waitForTimeout(1600);
    await page.getByRole('button', { name: /^Settings$/ }).first().click();
    await page.waitForTimeout(1800);
    await page.getByRole('button', { name: /Recently deleted/ }).first().click();
    await page.waitForTimeout(2000);
    const seen = await page.evaluate(() => {
      const t = document.body.innerText.replace(/\s+/g, ' ');
      return {
        promise: /kept here for 30 days, then deleted for good/.test(t),
        countdown: /(\d+) days? left/.test(t),
        row: /Big thank you to Dr\. Mshelia/.test(t),
        restore: [...document.querySelectorAll('button')].some((b) => (b.textContent || '').trim() === 'Restore'),
      };
    });
    const absent = Object.entries(seen).filter(([, v]) => !v).map(([k]) => k);
    if (absent.length) throw Error('Recently deleted is not design p.99 yet, missing: ' + absent.join(', '));
    await fetch(`${MOCK}/rest/v1/confessions?id=eq.p3`, {
      method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ deleted_at: null, deleted_by: null }),
    });
  },

  async hidden(page) {
    await home(page);
    await page.getByRole('button', { name: 'Options for this post' }).first().click();
    await page.waitForTimeout(700);
    await page.getByRole('button', { name: /^Not interested$/ }).first().click();
    await page.waitForTimeout(1500);
  },

  async ends(page) {
    await home(page);
    await page.mouse.wheel(0, 14000);
    await page.waitForTimeout(2600);
  },

  async detail(page) {
    await home(page);
    await page.getByRole('button', { name: /^Open post by|^Open this anonymous post/ }).first().click();
    await page.waitForTimeout(1800);
  },
};

/* A pass that only needs one variant should not have to sit through four. */
const widths = (process.env.WIDTHS || '375,320').split(',').map((n) => Number(n.trim()));
const themes = (process.env.THEMES || 'light,dark').split(',').map((t) => t.trim());
for (const width of widths) {
  for (const theme of themes) {
    const { ctx, page } = await session(width, theme);
    for (const [row, base, step] of pick) {
      try {
        /* One double per variant, so without this the rows are not independent: row 85 casts a
           poll vote and row 90 then found the poll already voted and timed out looking for a
           'Vote for' button. The double is restored before every row — every step navigates
           afterwards (they all begin at home()), so the fresh fixtures are what the row reads.
           The device-level stores (mute, hidden, outbox) live in localStorage and are left
           alone, because rows 78/82/83/84 build on them inside their own step. */
        await fetch(`${MOCK}/__reset`);
        await fetch(`${MOCK}/__persona`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ persona: 'student' }) });
        /* Same reason, different store: row 84 ends by cutting the network, because that is
           the frame it has to shoot, and every row of a variant rides the same page — so
           without this the rows after it die on net::ERR_FAILED at page.goto. */
        await page.context().setOffline(false);
        await STEPS[step](page);
        const file = `${OUT}/${base}-${width}${theme === 'dark' ? '-dark' : ''}.png`;
        await page.screenshot({ path: file });
        execFileSync('python3', [
          `${REPO}/comparison/tools/signup/png-tag.py`, file,
          `Capture-Theme=${theme}`, `Capture-Width=${width}`, `Capture-Row=${row}`, `Capture-Step=${step}`,
        ]);
        copyFileSync(file, `${REPO}/comparison/design-vs-app/home/app/${base}-${width}${theme === 'dark' ? '-dark' : ''}.png`);
        if (width === 375 && theme === 'light') {
          const sha = createHash('sha256').update(readFileSync(file)).digest('hex');
          if (hashes.has(sha)) {
            console.error(`✗ rows ${hashes.get(sha)} and ${row} are byte-identical (${base})`);
            process.exit(2);
          }
          hashes.set(sha, row);
        }
        console.log('shot row', row, base, width, theme);
      } catch (error) {
        console.error(`✗ row ${row} ${base} ${width} ${theme}: ${String(error).split('\n')[0].slice(0, 600)}`);
        process.exitCode = 4;
        await closeSheet(page);
      }
    }
    await ctx.close();
  }
}

console.log(`✓ ${pick.length} rows, ${hashes.size} distinct 375-light captures`);
await browser.close();
