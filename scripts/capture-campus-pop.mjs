/**
 * Campus Pop captures.
 *
 * Shoots the screens a phase touches, at the two viewports the brief requires,
 * in both themes, so a change is judged on the real components rather than on
 * a description of them.
 *
 * Every frame reports what actually rendered — resolved display font, whether
 * the webfont loaded, the theme, and the canvas colour — so a silent no-op
 * cannot pass as a result.
 *
 * Usage:
 *   node scripts/capture-campus-pop.mjs                     # default screens
 *   SCREENS=welcome,feed,me PHASES=1 node scripts/capture-campus-pop.mjs
 *   SCREENS=welcome THEMES=light node scripts/capture-campus-pop.mjs
 */
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const BASE = (process.env.TOUR_BASE_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
const MOCK = `http://127.0.0.1:${process.env.MOCK_PORT || 54321}`;
const CHROMIUM = process.env.CHROMIUM_PATH || '/tmp/chromium';
const OUT = process.env.POP_OUT || 'qa-pop';

const SCREENS = (process.env.SCREENS || 'welcome,feed,chats,me').split(',').filter(Boolean);
const THEMES = (process.env.THEMES || 'light,dark').split(',').filter(Boolean);

const VIEWPORTS = {
  phone: { width: 430, height: 900, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  desktop: { width: 1366, height: 900, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
};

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

async function seedTheme(page, theme) {
  await page.goto(`${BASE}/favicon.ico`).catch(() => {});
  await page.evaluate((t) => {
    try {
      localStorage.setItem('gsu_theme', t);
    } catch {}
  }, theme);
}

async function signIn(page) {
  await setPersona('founder');
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await wait(800);

  const opened = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button, a')].find(
      (el) => el.textContent?.trim().toLowerCase() === 'sign in',
    );
    if (!btn) return false;
    btn.click();
    return true;
  });
  if (!opened) throw new Error('no Sign in door');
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
  await page.evaluate(() => document.querySelector('form button[type="submit"]')?.click());
  await page.waitForFunction(() => !!document.querySelector('aside.app-rail, .gx-tabbar'), {
    timeout: 25000,
  });
  await wait(1500);
}

/* The rail is an <aside> whose buttons carry no aria-label, so names come out
   as "Chats8". Match on the leading word instead. */
async function goTab(page, name) {
  const clicked = await page.evaluate((n) => {
    const wanted = n.toLowerCase();
    const btns = [
      ...document.querySelectorAll('.gx-tabbar button, aside.app-rail button'),
    ];
    // Buttons carry an aria-label where the label is a real name; fall back to
    // the leading word of the text content ("Chats8" -> "chats").
    const hit = btns.find((b) => (b.getAttribute('aria-label') || '').toLowerCase() === wanted)
      || btns.find((b) => (b.textContent || '').trim().toLowerCase().startsWith(wanted));
    if (!hit) return null;
    hit.click();
    return (hit.getAttribute('aria-label') || hit.textContent || '').trim().slice(0, 24);
  }, name);
  if (!clicked) throw new Error(`no dock slot matched "${name}"`);
  await wait(1600);
  return clicked;
}

/** Report what the frame actually is, not what it was asked to be. */
async function describe(page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    const body = getComputedStyle(document.body);
    const h1 = document.querySelector('h1');
    const h1cs = h1 ? getComputedStyle(h1) : null;
    const canvas = getComputedStyle(root).getPropertyValue('--color-canvas').trim();
    return {
      dark: root.classList.contains('dark'),
      bodyFont: body.fontFamily.split(',')[0].replace(/"/g, ''),
      h1Font: h1cs ? h1cs.fontFamily.split(',')[0].replace(/"/g, '') : '—',
      h1Size: h1cs ? h1cs.fontSize : '—',
      canvas,
      bricolage: document.fonts.check('800 32px "Bricolage Grotesque"'),
      dm: document.fonts.check('600 15px "DM Sans"'),
      // Only meaningful if the screen actually renders mono text. A font face is
      // not fetched until something uses it, so document.fonts.check() returns
      // false on a screen with no mono elements even though the font is fine.
      monoNeeded: !!Array.from(document.querySelectorAll('*')).find(
        (el) => getComputedStyle(el).fontFamily.includes('JetBrains Mono'),
      ),
      mono: (() => {
        try {
          return document.fonts.check('400 13px "JetBrains Mono"');
        } catch {
          return false;
        }
      })(),
      title: (document.querySelector('h1, h2')?.textContent || '').trim().slice(0, 40),
    };
  });
}

async function shoot(page, file, theme) {
  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
  });
  await wait(500);
  const f = await describe(page);
  await page.screenshot({ path: file, type: 'png' });

  const monoOk = f.mono || !f.monoNeeded;
  const ok = f.dark === (theme === 'dark') && f.bricolage && f.dm && monoOk;
  log(
    `  ${ok ? 'ok  ' : 'BAD '} ${path.basename(file).padEnd(34)} ` +
      `display=${f.h1Font} body=${f.bodyFont} canvas=${f.canvas} ` +
      `font=${f.bricolage && f.dm && monoOk ? (f.monoNeeded ? 'all' : 'all (no mono on screen)') : `brc=${f.bricolage} dm=${f.dm} mono=${f.mono}`} ` +
      `| ${f.title}`,
  );
  return ok;
}

async function main() {
  await mkdir(OUT, { recursive: true });
  log(`screens: ${SCREENS.join(', ')}\n`);

  const browser = await chromium.launch({
    executablePath: CHROMIUM,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--font-render-hinting=none'],
  });

  const bad = [];

  for (const screen of SCREENS) {
    for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
      for (const theme of THEMES) {
        const context = await browser.newContext({ viewport: vp, ...vp });
        const page = await context.newPage();
        const file = path.join(OUT, `${screen}-${vpName}-${theme}.png`);
        try {
          await seedTheme(page, theme);
          if (screen === 'welcome') {
            await setPersona('founder');
            await page.goto(BASE, { waitUntil: 'networkidle' });
            await wait(1100);
          } else {
            await signIn(page);
            // Always drive to the destination by name: the shell may restore a
            // previous tab, so landing is never proof of where we are.
            const target =
              screen === 'feed' ? 'Home'
              : screen === 'chats' ? 'Chats'
              : screen === 'me' ? 'Me'
              : screen === 'gist' ? 'Gist'
              : screen;
            await goTab(page, target);
            await wait(800);
          }
          const ok = await shoot(page, file, theme);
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

  await browser.close();
  log(bad.length ? `\n${bad.length} need a look: ${bad.join(', ')}` : '\nall frames clean');
  if (bad.length) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
