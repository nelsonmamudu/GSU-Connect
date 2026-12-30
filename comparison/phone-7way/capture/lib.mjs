/**
 * Phone capture library for the 7-way comparison.
 *
 * Drives the real production build of GSU Connect at a phone viewport against
 * qa-harness/mock-supabase.mjs. Every shot records the screen it came from and
 * the exact control that was tapped, so the report can draw the tap targets.
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(process.env.PW_ROOT || '/tmp/browser-tools/package.json');
const { chromium } = require('playwright-core');

export const BASE = process.env.APP_URL || 'http://127.0.0.1:3000';
export const MOCK = process.env.MOCK_URL || 'http://127.0.0.1:54321';
export const ROOT = path.resolve(import.meta.dirname, '..');
export const VIEW = { width: 393, height: 852 };

export async function launch() {
  return chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/tmp/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'],
    env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib', FONTCONFIG_FILE: '/tmp/fonts/fonts.conf', FONTCONFIG_PATH: '/tmp/fonts' },
  });
}
export const persona = (p) => fetch(`${MOCK}/__persona`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ persona: p }) });

const rest = (t, method, body, q = '') => fetch(`${MOCK}/rest/v1/${t}${q}`, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

// Replies that land after a page has closed are harmless; anything else still fails loudly.
process.on('unhandledRejection', (e) => { if (!/disposed|closed|Test ended/i.test(e?.message || '')) throw e; });

export class Phone {
  constructor(browser, section, prefix) {
    this.b = browser; this.section = section; this.prefix = prefix; this.items = []; this.issues = []; this.n = 0; this.last = null; this.pending = null; this.stars = new Set(['s05']);
  }
  async open({ theme = 'light', view = VIEW, permissions = ['camera', 'microphone', 'clipboard-read', 'clipboard-write'], init, policyGate = false, rpc = {}, routes } = {}) {
    if (this.ctx) await this.ctx.close();
    this.ctx = await this.b.newContext({ viewport: view, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', colorScheme: theme, permissions,
      userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' });
    await this.ctx.addInitScript((t) => { try { localStorage.setItem('gsu_theme', t); } catch {} }, theme);
    if (this.quiet) await this.ctx.addInitScript(() => { try { localStorage.setItem('gsu_recovery_prompt_snoozed', String(Date.now())); localStorage.setItem('gsu:push-preprompt', JSON.stringify({ dismissals: 2, lastDismissedAt: Date.now(), turnedOn: true, settingsOffered: true })); } catch {} });
    if (init) await this.ctx.addInitScript(init);
    // RPCs newer than the shared mock: answered here so the mock stays untouched.
    this.policy = !policyGate; const R = { ...rpc };
    // route.fetch and route.fulfill still answer while the browser is offline; a phone would not.
    const setOffline = this.ctx.setOffline.bind(this.ctx); let offline = false; this.ctx.setOffline = (v) => { offline = v; return setOffline(v); }; const dead = (route) => offline && (route.abort('internetdisconnected'), true);
    await this.ctx.route(/\/rest\/v1\/rpc\/(\w+)/, async (route) => {
      if (dead(route)) return;
      const name = route.request().url().match(/rpc\/(\w+)/)[1]; const reply = (json, status = 200) => route.fulfill({ status, json, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
      if (route.request().method() === 'OPTIONS') return route.fallback();
      if (name === 'has_accepted_current_policy') return reply(this.policy);
      if (name === 'accept_current_policy') { this.policy = true; return reply(null); }
      if (name in R) { const v = R[name]; const out = typeof v === 'function' ? v(route.request().postDataJSON?.() || {}) : v; return out?.__status ? reply(out.body, out.__status) : reply(out); }
      if (name === 'toggle_message_star') { const id = route.request().postDataJSON().p_message_id; if (!this.stars.delete(id)) this.stars.add(id); return reply(null); }
      if (name === 'delete_message_for_everyone') { await rest('messages', 'PATCH', { is_deleted: true, content: '' }, `?id=eq.${route.request().postDataJSON().p_message_id}`); return reply(null); }
      if (name === 'leave_custom_chat') return reply(true);
      if (name === 'start_dm') { // the shared mock always answers with one fixed chat
        const o = route.request().postDataJSON().other; const known = { 'u-ibrahim': 3, 'u-fatima': 4 }[o]; const id = `00000000-0000-4000-8000-${known ? '0000000000c' + known : '0000000d' + String([...o].reduce((a, c) => a + c.charCodeAt(0), 1000)).padStart(4, '0')}`;
        if (!known && !(await (await fetch(`${MOCK}/rest/v1/chats?select=*`)).json()).some((c) => c.id === id)) { const at = new Date().toISOString(); await rest('chats', 'POST', { id, name: null, group_type: 'dm', is_group: false, last_message: '', last_message_at: at, created_at: at }); for (const u of ['u-me', o]) await rest('chat_members', 'POST', { user_id: u, chat_id: id, is_pinned: false, unread_count: 0, joined_at: at }); }
        return reply(id); }
      if (name === 'my_confessions') return reply((await (await fetch(`${MOCK}/rest/v1/confessions?select=*`)).json()).filter((r) => r.author_id === 'u-me'));
      if (process.env.LOG_RPC) console.log('rpc', name, route.request().postData()?.slice(0, 120)); return route.fallback();
    });
    // The mock ignores `contains` filters, which would star every message; apply it here.
    await this.ctx.route(/\/rest\/v1\/messages\?.*starred_by=cs/, async (route) => { if (dead(route)) return; if (route.request().method() !== 'GET') return route.fallback(); const r = await route.fetch(); return route.fulfill({ response: r, json: (await r.json()).filter((m) => this.stars.has(m.id)) }); });
    // Fixture previews are plain "Name: text"; the live server stores sender and text apart.
    await this.ctx.route(/\/rest\/v1\/chats\?/, async (route) => { if (dead(route)) return; if (route.request().method() !== 'GET') return route.fallback(); const r = await route.fetch(); const j = await r.json(); const fix = (c) => { const m = c?.is_group && /^([^:_{]{2,24}): (.+)$/s.exec(c.last_message || ''); if (m) c.last_message = `__GSU_META__:${JSON.stringify({ __gsu: 1, lastMessageText: m[2], lastMessageSender: m[1] })}`; return c; }; return route.fulfill({ response: r, json: Array.isArray(j) ? j.map(fix) : fix(j) }); });
    if (routes) await routes(this.ctx);
    this.p = await this.ctx.newPage(); this.p.setDefaultTimeout(6000);
    this.p.on('pageerror', (e) => this.issues.push(`pageerror: ${e.message.slice(0, 160)}`));
    this.last = null; this.pending = null;
    return this.p;
  }
  wait(ms = 550) { return this.p.waitForTimeout(ms); }
  async signIn({ who = 'student', keepPrompts = false, ready = '.gx-tabbar', ...o } = {}) {
    await persona(who); this.quiet = !keepPrompts; await this.open(o);
    await this.p.goto(BASE, { waitUntil: 'networkidle' });
    await this.p.getByRole('button', { name: 'Sign in', exact: true }).first().click();
    await this.p.locator('#idNumber').fill('UG25/QAT/9101'); await this.p.locator('#password').fill('Campus123');
    await this.p.locator('form button[type=submit]').click();
    if (ready) await this.p.locator(ready).first().waitFor({ timeout: 25000 }); await this.wait(1600);
    if (!keepPrompts) for (let i = 0; i < 3; i++) for (const n of ['Later', 'Not now', 'Dismiss']) { const x = this.btn(n, true); if (await x.isVisible().catch(() => false)) { await x.click().catch(() => {}); await this.wait(350); } }
  }
  btn(name, exact = false) { return this.p.getByRole('button', { name, exact }).filter({ visible: true }).first(); }
  tabRole(name) { return this.p.getByRole('tab', { name }).filter({ visible: true }).first(); }
  loc(t) { return typeof t === 'string' || t instanceof RegExp ? this.btn(t) : t; }
  scrollKey() { return this.p.evaluate(() => [...document.querySelectorAll('*')].filter(e => e.scrollTop > 0).map(e => e.scrollTop | 0).join(',') + '|' + (scrollY | 0)); }
  /** Tap a control and remember where it sat on the last captured screen. */
  async tap(t, { label, wait = 600, how = 'Tap', force = false, noMark = false } = {}) {
    const l = this.loc(t); await l.waitFor({ state: 'visible', timeout: 6000 });
    const box = await l.boundingBox(); const key = await this.scrollKey();
    const name = label || await l.evaluate((e) => (e.getAttribute('aria-label') || e.innerText || e.getAttribute('title') || '').replace(/\s+/g, ' ').trim().slice(0, 60));
    this.mark({ box, key, name, how, noMark });
    if (how === 'Long-press') await this.press(l); else if (how === 'Double-tap') { await this.p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await this.p.waitForTimeout(90); await this.p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); } else await l.click({ force, timeout: 6000 });
    await this.wait(wait);
  }
  mark({ box, key, name, how, noMark }) {
    const same = this.last && box && key === this.last._key && box.y >= -4 && box.y + Math.min(box.height, 20) <= VIEW.height;
    this.pending = { from: this.last?.id || null, name, how, rect: same && !noMark ? { x: Math.max(0, box.x), y: Math.max(0, box.y), w: box.width, h: box.height } : null };
  }
  async press(l, ms = 750) {
    const b = await l.boundingBox(); const c = await this.ctx.newCDPSession(this.p); const x = b.x + b.width / 2, y = b.y + Math.min(b.height / 2, 120);
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await this.p.waitForTimeout(ms);
    // Android sends no click after a long-press; a plain touchEnd here would.
    await c.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); await c.detach();
  }
  /** Finger drag. `hold` leaves the finger down so the mid-gesture frame can be shot. */
  async drag(l, dx, dy, { hold = false, steps = 14, label, how } = {}) {
    const b = await l.boundingBox(); const c = await this.ctx.newCDPSession(this.p); const x = b.x + b.width * (dx < 0 ? 0.8 : dx > 0 ? 0.25 : 0.5), y = b.y + b.height / 2;
    this.mark({ box: b, key: await this.scrollKey(), name: label || '', how: how || (dx < 0 ? 'Swipe left on' : dx > 0 ? 'Swipe right on' : dy > 0 ? 'Pull down on' : 'Swipe up on') });
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= steps; i++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / steps, y: y + dy * i / steps }] }); await this.p.waitForTimeout(16); }
    this._release = async () => { await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach(); };
    if (!hold) await this._release(); await this.wait(350);
  }
  async type(l, text, label) { await l.fill(text); this.pending = { from: this.last?.id || null, name: label || `“${text}”`, how: 'Type', rect: null }; await this.wait(700); }
  async shot(title, note = '', { group, wait = 250, issue } = {}) {
    await this.wait(wait); this.n += 1; if (group) this.group = group;
    const id = `${this.prefix}-${String(this.n).padStart(3, '0')}`; const file = `shots/${id}.jpg`;
    await this.p.screenshot({ path: path.join(ROOT, file), type: 'jpeg', quality: 84 });
    const it = { id, file, section: this.section, group: this.group || title, title, note, ...(issue ? { issue } : {}), via: this.pending ? { from: this.pending.from, how: this.pending.how, name: this.pending.name } : null, spots: [] };
    if (this.pending?.rect && this.pending.from) { const src = this.items.find((i) => i.id === this.pending.from); src?.spots.push({ ...this.pending.rect, to: id }); }
    it._key = await this.scrollKey(); this.items.push(it); this.last = it; this.pending = null;
    console.log(`✓ ${id} ${title}${it.via ? `   ← ${it.via.how} ${it.via.name}` : ''}`); return it;
  }
  /** Point later taps back at an earlier screen after returning to it. */
  at(it) { this.last = it; this.pending = null; }
  async scrollBy(frac = 0.8) {
    this.pending = { from: this.last?.id || null, how: 'Scroll down', name: '', rect: null };
    const moved = await this.p.evaluate((f) => {
      const c = [document.scrollingElement, ...document.querySelectorAll('*')].filter((e) => { if (!e) return false; const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return (e === document.scrollingElement || /(auto|scroll)/.test(s.overflowY)) && e.scrollHeight - e.clientHeight > 30 && e.clientHeight > 180 && (e === document.scrollingElement || (r.width > 200 && r.bottom > 200 && r.top < innerHeight)); });
      // topmost layer wins: a dialog's scroller before the page behind it
      const dlg = [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].filter(d => d.getBoundingClientRect().height > 50).pop();
      const e = (dlg && c.filter((x) => dlg.contains(x) || x.contains(dlg) && x !== document.scrollingElement).pop()) || c.filter(x => x !== document.scrollingElement).pop() || c[0]; if (!e) return 0;
      const y = e.scrollTop; const max = e.scrollHeight - e.clientHeight; e.scrollTop = Math.min(max, y + e.clientHeight * f); return e.scrollTop - y;
    }, frac); await this.wait(450); return moved;
  }
  /** One shot per phone-height of content below the fold. */
  async scrollShots(title, note, max = 6) { let k = 2; while (k <= max + 1 && await this.scrollBy() > 24) { await this.shot(`${title} · scrolled ${k - 1}`, k === 2 ? note : ''); k++; } }
  async back() { const x = this.p.locator('button[data-shell-back="true"]:visible').last(); if (await x.count()) await x.click(); else await this.p.goBack(); await this.wait(700); }
  async close() {
    const x = this.p.locator('[role=dialog] button[aria-label^="Close"], [role=dialog] button[aria-label^="Dismiss"], [role=dialog] button[aria-label^="Cancel"]').filter({ visible: true }).last();
    if (await x.count()) await x.click({ timeout: 2500 }).catch(() => this.p.keyboard.press('Escape')); else await this.p.keyboard.press('Escape'); await this.wait(500);
  }
  nav(name, o) { return this.tap(this.p.locator('.gx-tabbar').getByRole('button', { name, exact: true }).first(), { wait: 1000, ...o }); }
  /** From one screen: tap each control, shoot the result, undo, repeat. */
  async each(base, list) {
    for (const [target, title, o = {}] of list) await this.step(title, async () => {
      this.at(base); await this.tap(target, { wait: 800, ...o.tap }); await this.shot(title, o.note || '', { group: o.group }); if (o.then) await o.then();
      if (o.undo === 'back') await this.back(); else if (o.undo === 'none') { /* stays */ } else if (o.undo) await o.undo(); else await this.close();
    });
  }
  async top() { await this.p.evaluate(() => { scrollTo(0, 0); document.querySelectorAll('*').forEach((e) => { if (e.scrollTop) e.scrollTop = 0; }); }); await this.wait(350); }
  /** Bring a control into view and make the current frame the source for its tap spot. */
  async reveal(l) { await l.scrollIntoViewIfNeeded(); await this.p.evaluate((e) => e, null); await this.wait(350); }
  /** Run a step; a failure is recorded, never hidden. */
  async step(name, fn) { try { await fn(); } catch (e) { this.issues.push(`${name}: ${e.message.split('\n')[0].slice(0, 200)}`); console.log(`✗ ${name}: ${e.message.split('\n').slice(0, 3).join(' ').slice(0, 260)}`); } }
  /** Every interactive control now on the page (accessible name), for coverage. */
  controls() {
    return this.p.evaluate(() => [...document.querySelectorAll('button,a[href],input,textarea,select,[role=button],[role=tab],[role=switch],[role=radio],[role=menuitem],[role=checkbox],[role=option],summary')].filter((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('[inert],[aria-hidden=true]'); }).map((e) => `${e.getAttribute('role') || e.tagName.toLowerCase()}:${(e.getAttribute('aria-label') || e.innerText || e.placeholder || e.title || e.type || '').replace(/\s+/g, ' ').trim().slice(0, 70)}`));
  }
  async save() {
    const f = path.join(ROOT, 'manifest.json'); const m = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : { items: [], issues: {} };
    m.items = m.items.filter((i) => !i.id.startsWith(this.prefix + '-')).concat(this.items.map(({ _key, ...i }) => i)); m.issues[this.prefix] = this.issues;
    fs.writeFileSync(f, JSON.stringify(m, null, 1)); console.log(`— ${this.section}: ${this.items.length} shots, ${this.issues.length} issues`); for (const i of this.issues) console.log('   !', i);
  }
}
