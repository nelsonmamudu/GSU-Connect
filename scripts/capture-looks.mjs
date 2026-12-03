/**
 * Look comparison captures.
 *
 * Shoots the SAME two screens in three looks so the choice is made by eye:
 *
 *   baseline   the shipped design, no parameters
 *   a          friendlier chrome, system stack
 *   b          the same chrome, Plus Jakarta Sans
 *
 * Every variant gets a phone frame at 430x900 and a desktop frame at 1366x900,
 * in both light and dark, because the brief requires both.
 *
 * Output: qa-looks/<look>-<screen>-<viewport>-<theme>.png
 *
 * Usage:
 *   node scripts/capture-looks.mjs
 *   LOOKS=a,b SCREENS=welcome node scripts/capture-looks.mjs
 */
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const BASE = (process.env.TOUR_BASE_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
const MOCK = `http://127.0.0.1:${process.env.MOCK_PORT || 54321}`;
const CHROMIUM = process.env.CHROMIUM_PATH || '/tmp/chromium';
const OUT = process.env.LOOKS_OUT || 'qa-looks';

const LOOKS = (process.env.LOOKS || 'baseline,a,b').split(',').filter(Boolean);
const SCREENS = (process.env.SCREENS || 'welcome,feed').split(',').filter(Boolean);

const VIEWPORTS = {
  phone: { width: 430, height: 900, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  desktop: { width: 1366, height: 900, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
};

const THEMES = (process.env.THEMES || 'light,dark').split(',').filter(Boolean);

const log = (...a) => console.log(...a);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function setPersona(persona) {
  const res = await fetch(`${MOCK}/__persona`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ persona }),
  });
  if (!res.ok) throw new Error(`persona ${persona} -> ${res.status}`);
}

function entryUrl(look) {
  const params = new URLSearchParams();
  if (look !== 'baseline') params.set('look', look);
  const q = params.toString();
  return `${BASE}/${q ? `?${q}` : ''}`;
}

/** Seed the stored theme on the origin so the app boots straight into it. */
async function seedTheme(page, theme) {
  await page.goto(`${BASE}/favicon.ico`).catch(() => {});
  await page.evaluate((t) => {
    try {
      localStorage.setItem('gsu_theme', t);
    } catch {}
  }, theme);
}

async function signIn(page, look) {
  await setPersona('founder');
  await page.goto(entryUrl(look), { waitUntil: 'networkidle' });
  await wait(800);

  const opened = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button, a')].find(
      (el) => el.textContent?.trim().toLowerCase() === 'sign in',
    );
    if (!btn) return false;
    btn.click();
    return true;
  });
  if (!opened) throw new Error('could not find the Sign in door');
  await wait(800);

  await page.evaluate(() => {
    const set = (el, value) => {
      const desc = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value');
      desc?.set?.call(el, value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const id = document.querySelector('#identifier, input[autocomplete="username"]');
    const pw = document.querySelector('#password, input[type="password"]');
    if (id) set(id, 'founder@gsu.edu.ng');
    if (pw) set(pw, 'password123');
  });
  await wait(300);

  await page.evaluate(() => {
    document.querySelector('form button[type="submit"]')?.click();
  });

  await page.waitForFunction(() => !!document.querySelector('aside.app-rail, .gx-tabbar'), {
    timeout: 25000,
  });
  await wait(1400);
}

async function goToFeed(page) {
  await page.evaluate(() => {
    const tab = [
      ...document.querySelectorAll('.gx-tabbar button, aside.app-rail button'),
    ].find((b) => b.textContent?.trim().toLowerCase().startsWith('feed'));
    tab?.click();
  });
  await wait(1400);
}

/** Report what actually rendered, so a silent no-op cannot pass as a result. */
async function describe(page) {
  return page.evaluate(() => {
    const h1 = document.querySelector('h1');
    const cs = h1 ? getComputedStyle(h1) : null;
    const body = getComputedStyle(document.body);
    return {
      look: document.documentElement.dataset.look || 'baseline',
      dark: document.documentElement.classList.contains('dark'),
      h1: h1?.textContent?.trim().slice(0, 46) ?? '(none)',
      h1Font: cs ? `${cs.fontFamily.split(',')[0]} ${cs.fontWeight} ${cs.fontSize}` : '—',
      bodyFont: body.fontFamily.split(',')[0],
      pjsLoaded: document.fonts.check('800 32px "Plus Jakarta Sans"'),
    };
  });
}

async function shoot(page, file, look, screen, vp, theme) {
  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
  });
  await wait(500);
  const facts = await describe(page);
  await page.screenshot({ path: file, type: 'png' });

  const ok =
    facts.look === look &&
    facts.dark === (theme === 'dark') &&
    (look !== 'b' || facts.pjsLoaded);

  log(
    `  ${ok ? 'ok  ' : 'BAD '} ${path.basename(file).padEnd(38)} ` +
      `${facts.h1Font} | body ${facts.bodyFont} | dark=${facts.dark} | pjs=${facts.pjsLoaded}`,
  );
  return ok;
}

async function main() {
  await mkdir(OUT, { recursive: true });
  log(`looks:   ${LOOKS.join(', ')}`);
  log(`screens: ${SCREENS.join(', ')}\n`);

  const browser = await chromium.launch({
    executablePath: CHROMIUM,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--font-render-hinting=none'],
  });

  const bad = [];

  for (const look of LOOKS) {
    for (const screen of SCREENS) {
      for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
        for (const theme of THEMES) {
          const context = await browser.newContext({ viewport: vp, ...vp });
          const page = await context.newPage();
          const file = path.join(OUT, `${look}-${screen}-${vpName}-${theme}.png`);
          try {
            await seedTheme(page, theme);
            if (screen === 'welcome') {
              await setPersona('founder');
              await page.goto(entryUrl(look), { waitUntil: 'networkidle' });
              await wait(1000);
            } else {
              await signIn(page, look);
              await goToFeed(page);
            }
            const ok = await shoot(page, file, look, screen, vpName, theme);
            if (!ok) bad.push(path.basename(file));
          } catch (err) {
            log(`  !!  ${path.basename(file)}: ${err.message}`);
            bad.push(path.basename(file));
          } finally {
            await context.close();
          }
        }
      }
    }
  }

  await browser.close();
  log(bad.length ? `\n${bad.length} frame(s) need a look: ${bad.join(', ')}` : '\nall frames clean');
  if (bad.length) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
