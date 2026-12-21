/**
 * Renders 5-way comparison manifests (Batch 1..N) into:
 *   1. A3 Landscape Comparison PDF (via headless Chromium)
 *   2. Interactive Side-by-Side HTML Comparison Viewer (comparison/index.html)
 *
 * Usage:
 *   node comparison/render-comparison.mjs --batches=batch1 --pdf=GSU-Connect-5Way-Comparison-Batch1.pdf
 *   node comparison/render-comparison.mjs --all --pdf=GSU-Connect-5Way-Master-Comparison.pdf
 */
import { chromium } from '/tmp/browser-tools/node_modules/playwright-core/index.mjs';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const COMP = path.join(ROOT, 'comparison');
const CHROMIUM = process.env.CHROMIUM_PATH || '/tmp/chromium';

const VERSIONS = [
  { id: 'origA', name: 'Original A', sub: 'apple-design-and-app-comparison.zip' },
  { id: 'origB', name: 'Original B', sub: 'apple-design-and-app-comparison.zip' },
  { id: 'refined', name: 'Refined', sub: 'apple-design-and-app-comparison.zip' },
  { id: 'final', name: 'Final', sub: 'liquid-glass-apple-design-research (2).zip' },
  { id: 'current', name: 'GSU Connect', sub: 'Current App (this repo)' },
];

const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const args = process.argv.slice(2);
const pdfArg = args.find((a) => a.startsWith('--pdf='))?.slice(6);
const batchesArg = args.find((a) => a.startsWith('--batches='))?.slice(10);
const allFlag = args.includes('--all');

let batchFiles = [];
if (allFlag || !batchesArg) {
  const files = (await readdir(COMP)).filter((f) => /^batch\d+-manifest\.json$/.test(f)).sort();
  batchFiles = files;
} else {
  batchFiles = batchesArg.split(',').map((b) => `${b.trim()}-manifest.json`);
}

const batches = [];
for (const f of batchFiles) {
  const p = path.join(COMP, f);
  if (existsSync(p)) {
    batches.push(JSON.parse(await readFile(p, 'utf8')));
  }
}

if (!batches.length) {
  console.error('No batch manifests found.');
  process.exit(1);
}

const pdfFile = path.join(ROOT, pdfArg || `GSU-Connect-5Way-Comparison-${batches.map((b) => b.batchId).join('-')}.pdf`);

async function dataUri(relPath) {
  const abs = path.join(COMP, relPath);
  if (!existsSync(abs)) return null;
  const buf = await readFile(abs);
  const ext = path.extname(abs).toLowerCase() === '.png' ? 'png' : 'jpeg';
  return `data:image/${ext};base64,${buf.toString('base64')}`;
}

// Build interactive HTML viewer (uses relative paths inside comparison/)
function buildInteractiveHtml() {
  const totalRows = batches.reduce((n, b) => n + b.rows.length, 0);
  const diffRows = batches.reduce((n, b) => n + b.rows.filter((r) => r.hasDifferences !== false).length, 0);

  const batchNav = batches
    .map(
      (b, idx) =>
        `<button class="bnav ${idx === 0 ? 'on' : ''}" data-batch="${esc(b.batchId)}">${esc(b.batchTitle)} <span>${b.rows.length}</span></button>`
    )
    .join('');

  const sectionsHtml = batches
    .map(
      (b) => `
    <section class="batch-sec" id="sec-${esc(b.batchId)}" data-batch-sec="${esc(b.batchId)}">
      <div class="batch-head">
        <div>
          <div class="eyebrow">${esc(b.batchLabel || b.batchId)}</div>
          <h2>${esc(b.batchTitle)}</h2>
          <p>${esc(b.batchDescription || '')}</p>
        </div>
        <div class="batch-count">${b.rows.length} scenarios compared</div>
      </div>
      ${b.rows
        .map((r) => {
          const cells = VERSIONS.map((v) => {
            const cell = r.cells?.[v.id] || { status: 'missing', note: 'Not captured' };
            const hasImg = !!cell.image;
            const statusClass =
              cell.status === 'missing' ? 'cell-missing' : cell.status === 'diff' ? 'cell-diff' : 'cell-ok';
            const badgeText =
              cell.status === 'missing'
                ? 'Not in this build'
                : cell.status === 'diff'
                  ? cell.badge || 'Different'
                  : cell.badge || 'Present';
            return `
            <div class="col ${statusClass}" data-ver="${v.id}">
              <div class="col-top">
                <span class="ver-name">${esc(v.name)}</span>
                <span class="badge ${statusClass}">${esc(badgeText)}</span>
              </div>
              <div class="shot-box">
                ${
                  hasImg
                    ? `<img loading="lazy" src="${esc(cell.image)}" alt="${esc(v.name)} — ${esc(r.title)}" data-zoom="${esc(cell.image)}" data-cap="${esc(v.name)} · ${esc(r.title)}: ${esc(cell.note || '')}">`
                    : `<div class="na-box"><div class="na-icon">—</div><div class="na-title">Not implemented</div><div class="na-note">${esc(cell.note || 'This screen or state does not exist in this version.')}</div></div>`
                }
              </div>
              <div class="cell-note">
                <div class="cell-sub">${esc(cell.title || '')}</div>
                <p>${esc(cell.note || '')}</p>
              </div>
            </div>`;
          }).join('');
          return `
          <article class="cmp-row" data-diff="${r.hasDifferences === false ? '0' : '1'}" data-q="${esc((r.title + ' ' + (r.summary || '')).toLowerCase())}">
            <div class="row-head">
              <div>
                <span class="row-num">${esc(r.id)}</span>
                <h3>${esc(r.title)}</h3>
              </div>
              <div class="row-diff-pill">${esc(r.diffSummary || 'Key differences across the 5 builds')}</div>
            </div>
            ${r.summary ? `<p class="row-desc">${esc(r.summary)}</p>` : ''}
            <div class="grid5">${cells}</div>
          </article>`;
        })
        .join('')}
    </section>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>GSU Connect — 5-Interface Side-by-Side Comparison</title>
<style>
  :root{--bg:#f4f6f4;--card:#fff;--ink:#0b120e;--muted:#58655e;--line:rgba(11,18,14,.1);--brand:#0a7a4f;--brandBg:rgba(10,122,79,.1);--warn:#b45309;--warnBg:rgba(245,158,11,.14);--miss:#64748b;--missBg:rgba(100,116,139,.1)}
  *{box-sizing:border-box}
  body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--ink)}
  header{position:sticky;top:0;z-index:50;background:rgba(255,255,255,.92);backdrop-filter:blur(16px);border-bottom:1px solid var(--line);padding:12px 20px;display:flex;flex-wrap:wrap;gap:12px;align-items:center}
  header h1{margin:0;font-size:17px;font-weight:700}
  header .sub{font-size:12px;color:var(--muted)}
  .controls{margin-left:auto;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  .controls input{height:34px;border-radius:999px;border:1px solid var(--line);padding:0 14px;font-size:13px;width:210px}
  .pill{height:32px;border-radius:999px;border:1px solid var(--line);background:#fff;padding:0 12px;font-size:12.5px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
  .pill.on{background:var(--ink);color:#fff;border-color:var(--ink)}
  .batchbar{background:#fff;border-bottom:1px solid var(--line);padding:10px 20px;display:flex;gap:8px;overflow-x:auto}
  .bnav{border:1px solid var(--line);background:var(--bg);border-radius:999px;padding:6px 14px;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap}
  .bnav.on{background:var(--brand);color:#fff;border-color:var(--brand)}
  .bnav span{opacity:.75;font-weight:500;margin-left:4px}
  main{max-width:1760px;margin:0 auto;padding:20px}
  .batch-head{display:flex;justify-content:space-between;align-items:flex-end;margin:8px 0 18px;padding-bottom:12px;border-bottom:2px solid var(--ink)}
  .eyebrow{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--brand)}
  .batch-head h2{margin:4px 0 4px;font-size:24px}
  .batch-head p{margin:0;color:var(--muted);font-size:14px}
  .batch-count{font-size:13px;font-weight:600;color:var(--muted)}
  .cmp-row{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:16px;margin-bottom:20px;box-shadow:0 4px 18px rgba(0,0,0,.04)}
  .row-head{display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;margin-bottom:6px}
  .row-head h3{display:inline;margin:0;font-size:18px}
  .row-num{display:inline-block;background:var(--ink);color:#fff;border-radius:8px;padding:2px 8px;font-size:12px;font-weight:700;margin-right:8px;vertical-align:1px}
  .row-diff-pill{font-size:12px;font-weight:600;background:var(--brandBg);color:var(--brand);padding:5px 12px;border-radius:999px;max-width:680px}
  .row-desc{margin:0 0 14px;font-size:13.5px;color:var(--muted)}
  .grid5{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}
  @media(max-width:1200px){.grid5{grid-template-columns:repeat(2,minmax(0,1fr))}}
  .col{border:1px solid var(--line);border-radius:14px;background:#fafbfa;display:flex;flex-direction:column;overflow:hidden}
  .col.hide{display:none}
  .col-top{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--line);background:#fff}
  .ver-name{font-size:12.5px;font-weight:700}
  .badge{font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:999px}
  .badge.cell-ok{background:var(--brandBg);color:var(--brand)}
  .badge.cell-diff{background:var(--warnBg);color:var(--warn)}
  .badge.cell-missing{background:var(--missBg);color:var(--miss)}
  .shot-box{padding:8px;background:#e9ece9;display:flex;align-items:center;justify-content:center;min-height:320px}
  .shot-box img{width:100%;height:auto;max-height:540px;object-fit:contain;border-radius:12px;cursor:zoom-in;box-shadow:0 4px 16px rgba(0,0,0,.12);background:#fff}
  .na-box{padding:20px 12px;text-align:center;color:var(--muted)}
  .na-icon{font-size:28px;font-weight:700;opacity:.45}
  .na-title{font-size:13px;font-weight:700;margin-top:4px;color:var(--ink)}
  .na-note{font-size:12px;margin-top:6px;line-height:1.4}
  .cell-note{padding:8px 10px 10px;font-size:12px;line-height:1.38;color:var(--muted);border-top:1px solid var(--line);background:#fff;flex:1}
  .cell-sub{font-weight:700;color:var(--ink);margin-bottom:2px}
  .cell-note p{margin:0}
  .lightbox{position:fixed;inset:0;z-index:100;background:rgba(10,15,12,.82);display:none;flex-direction:column;align-items:center;justify-content:center;padding:24px}
  .lightbox.open{display:flex}
  .lightbox img{max-width:92vw;max-height:82vh;border-radius:16px;box-shadow:0 24px 70px rgba(0,0,0,.5)}
  .lightbox .cap{color:#fff;margin-top:12px;font-size:14px;max-width:760px;text-align:center}
</style>
</head>
<body>
<header>
  <div>
    <h1>GSU Connect — 5-Interface Side-by-Side Comparison</h1>
    <div class="sub">${totalRows} scenarios · ${diffRows} with cross-build differences · Click any screenshot to zoom</div>
  </div>
  <div class="controls">
    <input id="q" type="search" placeholder="Filter screens or notes…">
    ${VERSIONS.map((v) => `<button class="pill on" data-col="${v.id}">${esc(v.name)}</button>`).join('')}
  </div>
</header>
<div class="batchbar">${batchNav}</div>
<main>${sectionsHtml}</main>
<div class="lightbox" id="lb"><img id="lb-img" alt=""><div class="cap" id="lb-cap"></div></div>
<script>
const q=document.getElementById('q');
q.addEventListener('input',()=>{const s=q.value.trim().toLowerCase();document.querySelectorAll('.cmp-row').forEach(r=>{r.style.display=!s||r.dataset.q.includes(s)?'':'none'})});
document.querySelectorAll('[data-col]').forEach(b=>b.addEventListener('click',()=>{b.classList.toggle('on');const on=b.classList.contains('on');document.querySelectorAll('.col[data-ver="'+b.dataset.col+'"]').forEach(c=>c.classList.toggle('hide',!on))}));
document.querySelectorAll('.bnav').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.bnav').forEach(x=>x.classList.remove('on'));b.classList.add('on');document.getElementById('sec-'+b.dataset.batch)?.scrollIntoView({behavior:'smooth'})}));
const lb=document.getElementById('lb'),lbi=document.getElementById('lb-img'),lbc=document.getElementById('lb-cap');
document.addEventListener('click',e=>{const img=e.target.closest('img[data-zoom]');if(img){lbi.src=img.dataset.zoom;lbc.textContent=img.dataset.cap;lb.classList.add('open')}else if(e.target.closest('#lb'))lb.classList.remove('open')});
document.addEventListener('keydown',e=>{if(e.key==='Escape')lb.classList.remove('open')});
</script>
</body>
</html>`;
}

// Build A3 Landscape printable HTML for PDF
async function buildPdfHtml() {
  const tocRows = batches
    .map(
      (b) => `
    <div class="toc-batch">
      <div class="toc-btitle">${esc(b.batchLabel || b.batchId)} — ${esc(b.batchTitle)}</div>
      <div class="toc-grid">${b.rows
        .map((r) => `<div class="toc-item"><b>${esc(r.id)}</b> ${esc(r.title)}</div>`)
        .join('')}</div>
    </div>`
    )
    .join('');

  const pageRows = [];
  for (const b of batches) {
    for (const r of b.rows) {
      const colsHtml = [];
      for (const v of VERSIONS) {
        const cell = r.cells?.[v.id] || { status: 'missing', note: 'Not captured' };
        const uri = cell.image ? await dataUri(cell.image) : null;
        const badgeClass =
          cell.status === 'missing' ? 'b-miss' : cell.status === 'diff' ? 'b-diff' : 'b-ok';
        const badgeText =
          cell.status === 'missing'
            ? 'Not present'
            : cell.status === 'diff'
              ? cell.badge || 'Different'
              : cell.badge || 'Present';
        colsHtml.push(`
          <div class="pcol">
            <div class="pcol-h">
              <span class="pname">${esc(v.name)}</span>
              <span class="pbadge ${badgeClass}">${esc(badgeText)}</span>
            </div>
            <div class="pshot">
              ${
                uri
                  ? `<img src="${uri}" alt="${esc(v.name)}">`
                  : `<div class="pna"><b>Not implemented</b><span>${esc(cell.note || 'No matching screen in this build.')}</span></div>`
              }
            </div>
            <div class="pfoot">
              <div class="psub">${esc(cell.title || '')}</div>
              <div class="pnote">${esc(cell.note || '')}</div>
            </div>
          </div>`);
      }

      pageRows.push(`
        <section class="prow">
          <div class="prow-top">
            <div class="prow-left">
              <span class="pbatch">${esc(b.batchTitle)}</span>
              <span class="pid">${esc(r.id)}</span>
              <h2>${esc(r.title)}</h2>
            </div>
            <div class="pdiff">${esc(r.diffSummary || '')}</div>
          </div>
          ${r.summary ? `<div class="pdesc">${esc(r.summary)}</div>` : ''}
          <div class="pgrid">${colsHtml.join('')}</div>
        </section>`);
    }
  }

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  @page { size: A3 landscape; margin: 10mm 11mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0b120e; background: #fff; }
  .cover { page-break-after: always; display: flex; flex-direction: column; justify-content: space-between; min-height: 272mm; padding: 14mm; background: linear-gradient(155deg, #f4f7f5 0%, #ffffff 55%, #eef5f0 100%); border: 1px solid #dbe4de; border-radius: 8mm; }
  .cover-eyebrow { font-size: 11pt; font-weight: 700; letter-spacing: .09em; text-transform: uppercase; color: #0a7a4f; }
  .cover h1 { font-size: 30pt; line-height: 1.08; margin: 6mm 0 4mm; letter-spacing: -.02em; }
  .cover .lead { font-size: 12pt; color: #4a5951; max-width: 240mm; line-height: 1.45; }
  .ver-cards { display: grid; grid-template-columns: repeat(5, 1fr); gap: 5mm; margin: 8mm 0; }
  .vc { background: #fff; border: 1px solid #d7e0da; border-radius: 4mm; padding: 4.5mm; }
  .vc b { display: block; font-size: 11pt; margin-bottom: 1.5mm; }
  .vc span { font-size: 8.5pt; color: #58655e; line-height: 1.35; display: block; }
  .toc-batch { margin-top: 5mm; }
  .toc-btitle { font-size: 11pt; font-weight: 700; color: #0a7a4f; margin-bottom: 2.5mm; border-bottom: .5pt solid #d0dbd4; padding-bottom: 1mm; }
  .toc-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2mm 6mm; }
  .toc-item { font-size: 8.5pt; color: #2b3831; }
  .toc-item b { color: #0b120e; margin-right: 4px; }
  .cover-foot { font-size: 8.5pt; color: #58655e; display: flex; justify-content: space-between; border-top: .5pt solid #d0dbd4; padding-top: 3mm; }

  .prow { page-break-after: always; break-inside: avoid; display: flex; flex-direction: column; height: 274mm; }
  .prow:last-child { page-break-after: auto; }
  .prow-top { display: flex; justify-content: space-between; align-items: center; gap: 8mm; border-bottom: 1.2pt solid #0b120e; padding-bottom: 2.5mm; }
  .prow-left { display: flex; align-items: center; gap: 3mm; min-width: 0; }
  .pbatch { font-size: 8pt; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: #0a7a4f; background: rgba(10,122,79,.1); padding: 1.2mm 2.5mm; border-radius: 2mm; white-space: nowrap; }
  .pid { font-size: 8.5pt; font-weight: 700; background: #0b120e; color: #fff; padding: 1.2mm 2.5mm; border-radius: 2mm; white-space: nowrap; }
  .prow-left h2 { margin: 0; font-size: 14.5pt; white-space: nowrap; }
  .pdiff { font-size: 8.5pt; font-weight: 600; color: #0a7a4f; background: #edf6f1; border: .5pt solid rgba(10,122,79,.22); padding: 1.5mm 3mm; border-radius: 3mm; max-width: 175mm; }
  .pdesc { font-size: 9pt; color: #4f5d55; margin: 2mm 0 2.5mm; }
  .pgrid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 3.5mm; flex: 1; min-height: 0; margin-top: 1.5mm; }
  .pcol { border: .6pt solid #d3dcd6; border-radius: 3.5mm; background: #fafbfa; display: flex; flex-direction: column; overflow: hidden; min-height: 0; }
  .pcol-h { display: flex; justify-content: space-between; align-items: center; padding: 2mm 2.5mm; background: #fff; border-bottom: .5pt solid #e2e8e4; }
  .pname { font-size: 9pt; font-weight: 700; }
  .pbadge { font-size: 7pt; font-weight: 700; padding: .6mm 2mm; border-radius: 99px; }
  .b-ok { background: rgba(10,122,79,.12); color: #0a7a4f; }
  .b-diff { background: rgba(245,158,11,.16); color: #9a4706; }
  .b-miss { background: rgba(100,116,139,.14); color: #475569; }
  .pshot { flex: 1; min-height: 0; background: #ecefed; display: flex; align-items: center; justify-content: center; padding: 2.2mm; overflow: hidden; }
  .pshot img { max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; border-radius: 2.5mm; box-shadow: 0 2px 10px rgba(0,0,0,.12); background: #fff; }
  .pna { padding: 6mm 4mm; text-align: center; color: #58655e; }
  .pna b { display: block; font-size: 9.5pt; color: #1e293b; margin-bottom: 2mm; }
  .pna span { font-size: 8pt; line-height: 1.38; display: block; }
  .pfoot { padding: 2mm 2.5mm; background: #fff; border-top: .5pt solid #e2e8e4; min-height: 17mm; }
  .psub { font-size: 8pt; font-weight: 700; color: #0b120e; margin-bottom: .6mm; }
  .pnote { font-size: 7.5pt; line-height: 1.32; color: #516058; }
</style>
</head>
<body>
  <section class="cover">
    <div>
      <div class="cover-eyebrow">GSU Connect · 5-Interface Side-by-Side Comparison</div>
      <h1>Every Screen, State &amp; Interaction<br>Compared Across All 5 Builds</h1>
      <p class="lead">Side-by-side visual audit comparing <b>Original A</b>, <b>Original B</b>, <b>Refined</b>, <b>Final</b>, and your current <b>GSU Connect</b> app interface. Every row aligns the exact same scenario across all 5 builds and highlights structural, copy, flow, and interaction differences.</p>
      <div class="ver-cards">
        ${VERSIONS.map((v) => `<div class="vc"><b>${esc(v.name)}</b><span>${esc(v.sub)}</span></div>`).join('')}
      </div>
      ${tocRows}
    </div>
    <div class="cover-foot">
      <span>Generated ${new Date().toISOString().slice(0, 10)}</span>
      <span>Batches included: ${batches.map((b) => esc(b.batchTitle)).join(' · ')}</span>
    </div>
  </section>
  ${pageRows.join('')}
</body>
</html>`;
}

await writeFile(path.join(COMP, 'index.html'), buildInteractiveHtml());
console.log('✓ Wrote interactive viewer: comparison/index.html');

const pdfHtmlPath = path.join('/tmp', 'comparison-print.html');
await writeFile(pdfHtmlPath, await buildPdfHtml());

const browser = await chromium.launch({
  executablePath: CHROMIUM,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  env: { ...process.env, LD_LIBRARY_PATH: [process.env.LD_LIBRARY_PATH, '/tmp/al2023/lib'].filter(Boolean).join(':') },
});
const page = await browser.newPage();
await page.goto(`file://${pdfHtmlPath}`, { waitUntil: 'load', timeout: 120_000 });
await page.waitForTimeout(500);
await page.pdf({
  path: pdfFile,
  format: 'A3',
  landscape: true,
  printBackground: true,
  preferCSSPageSize: true,
});
await browser.close();
console.log(`✓ Wrote PDF: ${path.relative(ROOT, pdfFile)}`);
