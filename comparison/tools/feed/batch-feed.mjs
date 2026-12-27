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
  async offline(page) {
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
      /* The tab dock minimises on scroll-down and a minimised dock hides Create (the
         `data-minimised` rule in shell/TabBar.tsx), so the feed goes back to the top first.
         A locator that is display:none waits out its timeout, which is exactly the failure
         this step hit the first time it tried to queue a second post. */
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

    /* The frame the row is about: offline again, with something genuinely waiting. */
    await page.context().setOffline(true);
    await page.waitForTimeout(800);
    await openComposer(page);
    await page.locator('textarea[aria-label="Post text"]').fill(MARKER + ' (second pass).');
    await page.locator('button[form="campus-composer"][type=submit]').click();
    await page.waitForTimeout(1400);
    const again = await queueLine();
    if (!again || !/1 post waiting to send/.test(again.text)) {
      throw Error('second offline pass did not queue a post: ' + JSON.stringify(again));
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
      root.scrollTop = Math.max(0, before + banner.getBoundingClientRect().top - 76);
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
      if (canHoldBoth && (lb.bottom > dockTop - 8 || lb.top < 0)) {
        root.scrollTop += lb.bottom - (dockTop - 24);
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
    if (seen.banner !== 'in') throw Error('offline frame lost the banner: ' + JSON.stringify(seen));
    if (seen.holdBoth && (seen.line !== 'in' || seen.lineAboveDock !== 'clear')) {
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

for (const width of [375, 320]) {
  for (const theme of ['light', 'dark']) {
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
        console.error(`✗ row ${row} ${base} ${width} ${theme}: ${String(error).split('\n')[0].slice(0, 120)}`);
        process.exitCode = 4;
        await closeSheet(page);
      }
    }
    await ctx.close();
  }
}

console.log(`✓ ${pick.length} rows, ${hashes.size} distinct 375-light captures`);
await browser.close();
