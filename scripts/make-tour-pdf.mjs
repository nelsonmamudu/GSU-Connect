/**
 * Builds the full-interface tour PDF from qa-tour/.
 *
 * Chromium does the printing; ImageMagick's PDF coder is disabled in this
 * sandbox. The document is a designed HTML report — cover, interface findings,
 * contents, then every chapter with its screenshots and captions.
 *
 *   node scripts/make-tour-pdf.mjs
 *   TOUR_PDF=out.pdf node scripts/make-tour-pdf.mjs
 */
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const TOUR = path.join(ROOT, process.env.TOUR_OUT || 'qa-tour');

/**
 * The release the tour was captured from.
 *
 * `dist/version.json` is written by scripts/write-version.mjs after every build,
 * so reading it here means the cover can never disagree with the build that
 * produced the screenshots (it previously hard-coded a commit and drifted).
 */
async function resolveRelease() {
  if (process.env.TOUR_RELEASE) return process.env.TOUR_RELEASE;
  try {
    const raw = await readFile(path.join(ROOT, 'dist', 'version.json'), 'utf8');
    const release = JSON.parse(raw).release;
    if (typeof release === 'string' && release.trim()) return release.trim();
  } catch {
    // No build present: fall back to an honest label rather than a stale hash.
  }
  return null;
}
const release = await resolveRelease();
const PDF = process.env.TOUR_PDF || path.join(ROOT, 'GSU-Connect-interface-tour.pdf');
const HTML = path.join(TOUR, 'tour.html');

const { manifest, issues = [], capturedAt } = JSON.parse(await readFile(path.join(TOUR, 'manifest.json'), 'utf8'));

const CHAPTERS = [
  ['1', 'Welcome, sign in and account creation', 'The signed-out entry screens: the welcome page, signing in, the error and validation states, password reset, and the three-step account creation flow.'],
  ['2', 'Verification gates', 'What a brand-new account sees before a reviewer approves it, and what a rejected or suspended account is told.'],
  ['3', 'Pulse', 'The new home tab: the 24-hour Moments rail and its viewer, the notification centre, official notices, and Whispers with all five categories.'],
  ['4', 'The Create sheet and every composer', 'The one Create door and the fifteen authoring surfaces behind it: post, moment, whisper, poll, chat, group, class room, file, notice, class radar, timetable and material.'],
  ['5', 'Chats', 'The conversation list and its five filters, the long-press sheet, a class group, a direct message, attachments, voice notes, search and conversation details.'],
  ['6', 'Campus', 'The hub, the notice board, the Academics rooms (timetable, materials, preview), the GPA calculator, study partners, the calendar and the Focus Room.'],
  ['7', 'Explore', 'The people directory and its filters, member profiles, and the Market and Rides tabs behind their launch flags.'],
  ['8', 'Profile and settings', 'The v2.0 profile: member card, badges, study partner, and the eight settings sheets.'],
  ['9', 'Desktop layout', 'The same app at 1366×900, where the bottom bar becomes a 288px left navigation rail.'],
  ['10', 'Verification and admin', 'The moderation workspace a class rep or founder uses: sign-ups, reports, roles, access, groups, departments, settings and crashes.'],
  ['11', 'Loading, offline and narrow phones', 'Cold start, the offline banner, and the shell at 360px.'],
];

const FINDINGS = [
  {
    id: 'A',
    severity: 'Bug',
    title: 'Sheets and the full-screen moment viewer sit under the phone tab bar',
    evidence: '03-03-moment-viewer.png, 04-01-create-sheet.png, 05-06-chat-context.png',
    body: `The floating tab bar (and the detached Create button) paint over every surface the app layers on top of the shell: the Moments viewer, the Create sheet, and the long-press conversation sheet all show the tab bar cutting across their bottom edge.

The viewer and the sheet are both <code>position: fixed</code> with <code>z-50</code>; the tab bar is <code>z-40</code>. On paper the overlay wins. In the running app it does not, because the viewer is rendered inside the Pulse column, which is a stacking context of its own — so its <code>z-50</code> only competes inside that column, while the tab bar is a child of the shell itself.

Portalling the viewer and sheets to <code>document.body</code> (or lifting the tab bar to a lower stacking context) puts the overlay back on top. It is the first thing a reader notices in this chapter: the moment is full-screen, but the phone navigation is not.`,
  },
  {
    id: 'B',
    severity: 'Bug',
    title: 'Create → Whisper opens a composer titled “New post”, promising a named Campus post',
    evidence: '04-05-compose-whisper.png',
    body: `Every Create tile reuses one composer, and that composer is hard-coded to the named-post copy: the title reads <b>New post</b> and the subtitle reads <b>“It appears on Campus and stays on your profile.”</b>

Whisper is the anonymous path. The category chips and the “Anonymous to students” note below the box contradict the header directly above them, and a first-time user has to work out which sentence is true.

The composer already knows its intent (<code>composeIntent.postAs</code>); branching the title and subtitle on that value — “New whisper · Posts as Anonymous GSU Student” — is a two-line change.`,
  },
  {
    id: 'C',
    severity: 'Copy',
    title: '“Share a file” and “Material” are two doors into the same room',
    evidence: '04-10-share-file.png, 04-14-material.png',
    body: `Create → Share a file and Create → Material both land on the same Academics · Materials screen with the same filter state; neither opens an upload form. The form is one more tap away, behind the gold <b>Share a file</b> button inside the room.

The two tiles promise different things in the sheet — “Notes or past questions” and “Upload to your course folder” — and deliver the same screen. Either the tiles should carry a course code into the form, or one of them should open the form directly.`,
  },
];

/* ------------------------------------------------------------------ */

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const byChapter = new Map();
for (const entry of manifest) {
  if (!byChapter.has(entry.chapter)) byChapter.set(entry.chapter, []);
  byChapter.get(entry.chapter).push(entry);
}
for (const list of byChapter.values()) {
  list.sort((a, b) => a.file.localeCompare(b.file, undefined, { numeric: true }));
}

const chapterNumber = (title) => title.trim().split(' ')[0].replace('·', '');
const chapterTitle = (title) => title.replace(/^\d+\s*·\s*/, '');

/**
 * Print-scale copies (qa-tour/web) keep the PDF small enough to share; the full
 * captures are still used for the slice geometry, since the ratio is identical.
 */
const WEB = path.join(TOUR, 'web');
const hasWebCopies = existsSync(WEB);

function jpegSize(buf) {
  // Walk the JPEG segments to the start-of-frame, which carries the dimensions.
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i += 1; continue; }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}

const dims = new Map();
for (const entry of manifest) {
  const webJpg = path.join(WEB, `${entry.file}.jpg`);
  const png = path.join(TOUR, `${entry.file}.png`);
  if (!existsSync(png)) continue;
  const buf = await readFile(png);
  // IHDR: width and height are the two 32-bit ints at bytes 16..24.
  const full = { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  if (hasWebCopies && existsSync(webJpg)) {
    // Keep the full-resolution ratio, which is what the slices assume.
    dims.set(entry.file, { ...full, src: `web/${entry.file}.jpg` });
  } else {
    dims.set(entry.file, { ...full, src: `${entry.file}.png` });
  }
}

/**
 * Long screens (a directory, a timetable, an admin list) are cut into readable
 * segments rather than squeezed onto one page. Each slice is labelled.
 */
const SEGMENT_MAX_PX = 2400;
const SEGMENT_OVERLAP_PX = 120;

function slicesFor(file, height) {
  if (height <= SEGMENT_MAX_PX) return [{ file, part: null }];
  const count = Math.ceil(height / SEGMENT_MAX_PX);
  const step = Math.floor(height / count) + SEGMENT_OVERLAP_PX;
  const parts = [];
  for (let i = 0, top = 0; i < count; i++, top += step) {
    const slice = Math.min(step, height - top);
    if (slice <= 0) break;
    parts.push({ file, part: { index: i + 1, count, top, height: slice, total: height } });
  }
  return parts;
}

const stats = (() => {
  const heights = [...dims.values()].map((d) => d.h);
  const tall = heights.filter((h) => h > 1100).length;
  return { count: manifest.length, chapters: byChapter.size, tall };
})();

const toc = CHAPTERS.map(([num, title, blurb]) => {
  const items = [...byChapter.entries()].find(([chapter]) => chapterNumber(chapter) === num)?.[1] ?? [];
  return { num, title, blurb, items };
}).filter((c) => c.items.length);

const findingBlocks = FINDINGS.map(
  (f) => `    <article class="finding">
      <div class="finding-head">
        <span class="sev sev-${f.severity.toLowerCase()}">${esc(f.severity)}</span>
        <h3><span class="fid">${f.id}</span> ${esc(f.title)}</h3>
      </div>
      <p>${f.body}</p>
      <p class="evidence">Seen in: ${f.evidence
        .split(',')
        .map((file) => `<span class="mono">${esc(file.trim())}</span>`)
        .join(' · ')}</p>
    </article>`
).join('\n');

const chapterBlocks = toc
  .map(
    ({ num, title, blurb, items }) => `  <section class="chapter">
    <div class="chapter-head">
      <span class="kicker">Chapter ${num}</span>
      <h2>${esc(title)}</h2>
      <p class="lede">${esc(blurb)}</p>
    </div>
    <div class="grid">
${items
  .flatMap((entry) => {
    const d = dims.get(entry.file);
    const ratio = d ? d.h / d.w : 1.9;
    const wide = ratio < 1.25;
    return slicesFor(entry.file, d ? d.h : 2000).map(({ file, part }) => {
      const partLabel = part ? `<span class="cap-part">Part ${part.index} of ${part.count}</span>` : '';
      // The mask takes the slice's aspect ratio; the image is pulled up by a
      // width-relative margin, which is exact and does not depend on layout height.
      const shotStyle = part
        ? ` style="aspect-ratio:${d.w} / ${part.height}"`
        : '';
      const imgStyle = part
        ? ` style="margin-top:-${((part.top / d.w) * 100).toFixed(3)}%"`
        : '';
      const src = dims.get(entry.file)?.src ?? `${entry.file}.png`;
      return `      <figure class="${wide ? 'wide' : ''}">
        <div class="shot"${shotStyle}><img src="${encodeURIComponent(src).replace(/%2F/g, '/')}" alt="${esc(entry.title)}"${imgStyle} /></div>
        <figcaption>
          <span class="cap-title">${esc(entry.title)}${partLabel}</span>
          <span class="cap-body">${esc(entry.description)}</span>
          <span class="cap-file mono">${esc(entry.file)}.png</span>
        </figcaption>
      </figure>`;
    });
  })
  .join('\n')}
    </div>
  </section>`
  )
  .join('\n');

const capturedLabel = new Date(capturedAt || Date.now()).toLocaleDateString('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>GSU Connect — interface tour</title>
<style>
  @page { size: A4; margin: 15mm 13mm 16mm; }
  @page :first { margin: 0; }
  * { box-sizing: border-box; }
  :root {
    --ink: #14211c; --ink-body: #3c4a44; --muted: #6d7b74;
    --brand: #0b6b4f; --brand-soft: #eaf3ee; --line: #e2e6e3; --paper: #fbfaf7;
  }
  body {
    margin: 0; color: var(--ink); background: #fff;
    font-family: "Inter", "Segoe UI", system-ui, -apple-system, sans-serif;
    font-size: 9.4pt; line-height: 1.5; -webkit-print-color-adjust: exact; print-color-adjust: exact;
  }
  .mono { font-family: ui-monospace, "SF Mono", Menlo, monospace; font-size: 8pt; color: var(--muted); }
  h1, h2, h3 { margin: 0; letter-spacing: -0.01em; }

  /* ---- Cover ---- */
  .cover {
    height: 297mm; padding: 26mm 20mm 18mm; background: var(--paper);
    display: flex; flex-direction: column; justify-content: space-between;
    border-top: 10mm solid var(--brand); break-after: page;
  }
  .brandline { display: flex; align-items: center; gap: 10px; font-weight: 700; letter-spacing: 0.14em; font-size: 8.5pt; color: var(--brand); text-transform: uppercase; }
  .brandline .dot { width: 9px; height: 9px; border-radius: 3px; background: var(--brand); }
  .cover h1 { font-size: 40pt; line-height: 1.02; margin: 0 0 6mm; max-width: 12ch; }
  .cover .sub { font-size: 12pt; color: var(--ink-body); max-width: 46ch; }
  .cover .meta { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6mm; border-top: 1px solid var(--line); padding-top: 6mm; }
  .cover .meta div span { display: block; }
  .cover .meta .k { font-size: 7.5pt; letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); margin-bottom: 2mm; }
  .cover .meta .v { font-size: 13pt; font-weight: 700; }
  .cover .foot { font-size: 8pt; color: var(--muted); max-width: 62ch; }
  .swatch { display: flex; gap: 3mm; margin-top: 8mm; }
  .swatch i { width: 16mm; height: 9mm; border-radius: 2mm; display: block; }

  /* ---- Findings ---- */
  .section-title { display: flex; align-items: baseline; justify-content: space-between; border-bottom: 2px solid var(--ink); padding-bottom: 3mm; margin-bottom: 6mm; }
  .section-title h2 { font-size: 17pt; }
  .section-title span { font-size: 8pt; letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }
  .lede { color: var(--ink-body); margin: 0 0 5mm; font-size: 10pt; max-width: 88ch; }
  .finding { border: 1px solid var(--line); border-left: 3px solid #c2410c; border-radius: 2mm; padding: 4.5mm 5mm; margin-bottom: 4.5mm; break-inside: avoid; }
  .finding-head { display: flex; align-items: center; gap: 3mm; margin-bottom: 2.5mm; }
  .finding h3 { font-size: 11pt; }
  .fid { display: inline-grid; place-items: center; width: 6mm; height: 6mm; border-radius: 50%; background: var(--ink); color: #fff; font-size: 8.5pt; margin-right: 1mm; }
  .sev { font-size: 7pt; letter-spacing: 0.1em; text-transform: uppercase; font-weight: 700; padding: 1mm 2mm; border-radius: 1mm; }
  .sev-bug { background: #fdecec; color: #a12622; }
  .sev-data { background: #fff4e5; color: #8a4b00; }
  .sev-copy { background: #eef2ff; color: #3730a3; }
  .finding p { margin: 0 0 2mm; color: var(--ink-body); }
  .finding .evidence { margin: 3mm 0 0; font-size: 8pt; color: var(--muted); }
  code { font-family: ui-monospace, Menlo, monospace; font-size: 8.2pt; background: #f2f4f3; padding: 0.3mm 1mm; border-radius: 1mm; }

  /* ---- Contents ---- */
  .toc { break-before: page; }
  .toc ol { list-style: none; margin: 0; padding: 0; counter-reset: toc; }
  .toc li { display: grid; grid-template-columns: 12mm 1fr 18mm; gap: 4mm; align-items: baseline; padding: 3.6mm 0; border-bottom: 1px solid var(--line); break-inside: avoid; }
  .toc .num { font-weight: 800; color: var(--brand); font-size: 11pt; }
  .toc .t { font-weight: 650; font-size: 10.5pt; }
  .toc .b { display: block; font-weight: 400; font-size: 8.8pt; color: var(--muted); margin-top: 1mm; }
  .toc .n { text-align: right; font-size: 8.5pt; color: var(--muted); }

  /* ---- Chapters ---- */
  .chapter { break-before: page; }
  .chapter-head { border-bottom: 2px solid var(--ink); padding-bottom: 3.5mm; margin-bottom: 5mm; }
  .kicker { font-size: 7.5pt; letter-spacing: 0.16em; text-transform: uppercase; color: var(--brand); font-weight: 700; }
  .chapter-head h2 { font-size: 19pt; margin: 1.5mm 0 2mm; }
  .chapter-head .lede { margin: 0; font-size: 9pt; }
  .grid { display: block; }
  figure { margin: 0 0 6.5mm; break-inside: avoid; }
  /* Phone frames pair up; wide frames take the full width. */
  .chapter .grid { display: flex; flex-wrap: wrap; gap: 0 6mm; align-items: flex-start; }
  .chapter figure:not(.wide) { width: calc(50% - 3mm); }
  .chapter figure.wide { width: 100%; }
  .shot { border: 1px solid var(--line); border-radius: 2.5mm; overflow: hidden; background: #fff; }
  .shot img { display: block; width: 100%; height: auto; }
  figure:not(.wide) .shot { max-width: 100%; }
  figcaption { padding: 2.5mm 1mm 0; }
  .cap-title { display: block; font-weight: 700; font-size: 9.6pt; }
  .cap-body { display: block; color: var(--ink-body); font-size: 8.8pt; margin-top: 0.8mm; }
  .cap-file { display: block; margin-top: 1mm; }
  .cap-part { font-size: 7.5pt; font-weight: 700; color: var(--brand); margin-left: 2mm; letter-spacing: 0.04em; }
  .shot[style] { overflow: hidden; }
  .shot[style] img { display: block; width: 100%; }
  .shot img { display: block; width: 100%; }
  .note { border: 1px solid var(--line); background: var(--brand-soft); border-radius: 2mm; padding: 4mm 5mm; break-inside: avoid; margin: 0 0 6mm; }
  .note h3 { font-size: 10.5pt; margin-bottom: 1.5mm; }
  .note p { margin: 0; color: var(--ink-body); font-size: 8.8pt; }
</style>
</head>
<body>

<div class="cover">
  <div>
    <div class="brandline"><span class="dot"></span> GSU Connect · design review</div>
    <div style="height: 30mm"></div>
    <h1>Interface tour</h1>
    <p class="sub">Every screen, state and interaction of the GSU Connect app, captured from the running application in a headless browser.</p>
    <div class="swatch">
      <i style="background:#0b6b4f"></i><i style="background:#8fbfa9"></i><i style="background:#eaf3ee"></i><i style="background:#fbfaf7;border:1px solid #e2e6e3"></i><i style="background:#14211c"></i>
    </div>
  </div>
  <div class="meta">
    <div><span class="k">Screens</span><span class="v">${stats.count}</span></div>
    <div><span class="k">Chapters</span><span class="v">${stats.chapters}</span></div>
    <div><span class="k">Captured</span><span class="v">${esc(capturedLabel)}</span></div>
  </div>
  <p class="foot">
    Captured from ${release ? `build <span class="mono">${esc(release)}</span>` : 'a local build'} at phone width (430 × 900) and desktop width (1366 × 900).
    The sandbox could not reach the real Supabase project, so the app ran against a local double that answers the same
    REST, Auth and Storage routes. Every screen, component and interaction is the real one; the people, messages and
    notices are sample data. Tall screens were captured by growing the capture window to the height of the content, which
    keeps the fixed header and tab bar where they belong.
  </p>
</div>

<section>
  <div class="section-title"><h2>What the tour found</h2><span>${FINDINGS.length} findings</span></div>
  <p class="lede">Three things in the running interface do not match the intent stated in the code. None of them is a crash, but one changes how every overlay behaves, and one greets anyone who taps Whisper with copy for a named post.</p>
${findingBlocks}
  <div class="note">
    <h3>How to read the captures</h3>
    <p>Each page after this one is one chapter. Screens are phone-width unless the caption says otherwise; desktop and
    admin frames are wider still. Dark-theme variants are included where the design changes with it.</p>
  </div>
</section>

<section class="toc">
  <div class="section-title"><h2>Contents</h2><span>${toc.length} chapters</span></div>
  <ol>
${toc
  .map(
    ({ num, title, blurb, items }) => `    <li><span class="num">${num}</span><span class="t">${esc(title)}<span class="b">${esc(blurb)}</span></span><span class="n">${items.length} screens</span></li>`
  )
  .join('\n')}
  </ol>
</section>

${chapterBlocks}

<section class="chapter">
  <div class="chapter-head">
    <span class="kicker">Method</span>
    <h2>How this document was produced</h2>
  </div>
  <p class="lede">
    <b>Running the app.</b> The production dev server (<span class="mono">npm run dev</span>) served the real React app.
    A local Supabase double answered the REST, Auth, Storage and Edge Function calls the browser SDK makes, with the same
    response shapes the real server returns.
  </p>
  <p class="lede">
    <b>Driving it.</b> Headless Chromium signed in as a real session, then walked each flow the way a person would:
    tapping tabs, opening sheets, typing into the composer, switching filters, changing theme, opening the admin tabs.
    Nothing was re-created as a mock layout; each frame is the actual component rendering actual state.
  </p>
  <p class="lede">
    <b>Capturing it.</b> Full-page screenshots would have painted the fixed header and phone tab bar wherever the page
    happened to end, so each capture grows the browser window to the height of the content first. That keeps fixed
    elements at the top and bottom of the frame, which is where a person sees them.
  </p>
  <p class="lede">
    <b>What is simulated.</b> The 24-hour clips have no bytes in the mock, so the capture paints a sample clip into the
    same <span class="mono">&lt;video&gt;</span> elements; the viewer, gesture handling and chrome are the real ones.
    The microphone is a Chromium fake device, so the voice-note recorder reaches its recording state instead of the
    “no microphone” error. Nothing is submitted, posted, called or uploaded: the tour never writes to the data.
  </p>
  <p class="lede">
    <b>Not covered.</b> Anything that needs a second real device or the network: a live voice or video call in progress,
    real push delivery, realtime updates arriving mid-conversation, uploads to Backblaze B2 or Firebase Storage, and the
    native Android shell. The notice board prints each notice in full on the board itself, so there is no separate
    notice-detail screen to capture.
  </p>
  ${issues.length ? `<div class="note"><h3>Capture notes</h3><p>${esc(issues.join(' · '))}</p></div>` : ''}
</section>

</body>
</html>
`;

await writeFile(HTML, html);
await mkdir(TOUR, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: await chromium.executablePath(),
  headless: true,
  args: [...chromium.args, '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  defaultViewport: null,
});
const page = await browser.newPage();
await page.goto(`file://${HTML}`, { waitUntil: 'load', timeout: 120_000 });
await page.evaluateHandle('document.fonts.ready');
await new Promise((r) => setTimeout(r, 1200));
await page.pdf({
  path: PDF,
  format: 'A4',
  printBackground: true,
  preferCSSPageSize: true,
});
await browser.close();
console.log(`wrote ${PDF} (${manifest.length} screenshots, ${toc.length} chapters)`);
