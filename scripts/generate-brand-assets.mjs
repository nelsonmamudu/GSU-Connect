#!/usr/bin/env node
/**
 * Regenerates every raster brand asset (web icon, favicon, Android launcher
 * mipmaps, master splash and density splash screens) from the shared brand SVG
 * paths in src/components/ui/brandPaths.ts — with the gold #f6b91a cap tassel.
 *
 * Usage:
 *   CHROMIUM_PATH=/path/to/chromium node scripts/generate-brand-assets.mjs
 *
 * Requires Playwright Chromium (exact SVG rasterization) and ImageMagick
 * (`convert` / `composite`) for favicon packing and splash patching.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import {
  BRAND_GREEN,
  BRAND_GOLD,
  BRAND_BUBBLE_PATH,
  BRAND_CAP_CROWN_PATH,
  BRAND_CAP_BOARD_PATH,
  BRAND_TASSEL_PATH,
} from '../src/components/ui/brandPaths.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const rel = (...p) => path.join(ROOT, ...p);

if (!process.env.CHROMIUM_PATH) {
  console.error('CHROMIUM_PATH is not set (needed to rasterize the brand SVG).');
  process.exit(1);
}

function markGroup({ cap = BRAND_GREEN, tassel = BRAND_GOLD, bubble = '#ffffff' } = {}) {
  return [
    `<path d="${BRAND_BUBBLE_PATH}" fill="${bubble}"/>`,
    `<path d="${BRAND_CAP_CROWN_PATH}" fill="${cap}"/>`,
    `<path d="${BRAND_CAP_BOARD_PATH}" fill="${cap}"/>`,
    `<path d="${BRAND_TASSEL_PATH}" fill="${tassel}"/>`,
  ].join('');
}

function svgDoc(width, height, body, viewBox = '0 0 1024 1024') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${viewBox}">${body}</svg>`;
}

async function rasterize(browser, svg, outPath, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.setContent(
    `<!doctype html><html><head><style>*{margin:0;padding:0}html,body{width:${width}px;height:${height}px;overflow:hidden;background:transparent}svg{display:block}</style></head><body>${svg}</body></html>`
  );
  await page.screenshot({ path: outPath, omitBackground: true });
  await page.close();
}

const DENSITIES = {
  ldpi: { launcher: 36, adaptive: 81 },
  mdpi: { launcher: 48, adaptive: 108 },
  hdpi: { launcher: 72, adaptive: 162 },
  xhdpi: { launcher: 96, adaptive: 216 },
  xxhdpi: { launcher: 144, adaptive: 324 },
  xxxhdpi: { launcher: 192, adaptive: 432 },
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--no-sandbox'],
});

try {
  const tmp = '/tmp/brand-gen';
  execFileSync('mkdir', ['-p', tmp]);

  // 1. Master icon (full bleed green, used by @capacitor/assets / Play)
  await rasterize(
    browser,
    svgDoc(1024, 1024, `<rect width="1024" height="1024" fill="${BRAND_GREEN}"/>${markGroup()}`),
    rel('resources/icon.png'),
    1024,
    1024
  );

  // 2. Web icon + favicon: iOS-style squircle (rx 232/1024) on transparent corners
  const squircle = `<defs><clipPath id="sq"><rect width="1024" height="1024" rx="232"/></clipPath></defs><g clip-path="url(#sq)"><rect width="1024" height="1024" fill="${BRAND_GREEN}"/>${markGroup()}</g>`;
  await rasterize(browser, svgDoc(1024, 1024, squircle), rel('public/icon.png'), 1024, 1024);
  for (const size of [16, 32, 48]) {
    await rasterize(
      browser,
      svgDoc(size, size, squircle),
      path.join(tmp, `favicon-${size}.png`),
      size,
      size
    );
  }
  execFileSync('convert', [
    path.join(tmp, 'favicon-16.png'),
    path.join(tmp, 'favicon-32.png'),
    path.join(tmp, 'favicon-48.png'),
    rel('public/favicon.ico'),
  ]);

  // 3. Android launcher mipmaps (adaptive foreground/background + legacy + round)
  for (const [density, { launcher, adaptive }] of Object.entries(DENSITIES)) {
    const dir = rel('android/app/src/main/res', `mipmap-${density}`);
    // Background stays solid brand green (identical to previous asset pipeline).
    await rasterize(
      browser,
      svgDoc(adaptive, adaptive, `<rect width="1024" height="1024" fill="${BRAND_GREEN}"/>`),
      path.join(dir, 'ic_launcher_background.png'),
      adaptive,
      adaptive
    );
    await rasterize(
      browser,
      svgDoc(adaptive, adaptive, markGroup()),
      path.join(dir, 'ic_launcher_foreground.png'),
      adaptive,
      adaptive
    );
    await rasterize(
      browser,
      svgDoc(launcher, launcher, squircle),
      path.join(dir, 'ic_launcher.png'),
      launcher,
      launcher
    );
    const round = `<defs><clipPath id="c"><circle cx="512" cy="512" r="512"/></clipPath></defs><g clip-path="url(#c)"><rect width="1024" height="1024" fill="${BRAND_GREEN}"/>${markGroup()}</g>`;
    await rasterize(
      browser,
      svgDoc(launcher, launcher, round),
      path.join(dir, 'ic_launcher_round.png'),
      launcher,
      launcher
    );
  }

  // 4. Master splash: 2732×2732 green, 1:1 mark translated (+854, +855) — same
  //    placement @capacitor/assets originally used (white bbox 656×584 @1038,1151).
  await rasterize(
    browser,
    svgDoc(
      2732,
      2732,
      `<rect width="2732" height="2732" fill="${BRAND_GREEN}"/><g transform="translate(854 855)">${markGroup()}</g>`,
      '0 0 2732 2732'
    ),
    rel('resources/splash.png'),
    2732,
    2732
  );

  // 5. Density splashes: keep every existing pixel/layout intact; replace only
  //    the green tassel inside the white bubble with the gold tassel.
  const resDir = rel('android/app/src/main/res');
  const splashDirs = readdirSync(resDir).filter((d) => d.startsWith('drawable'));
  let patched = 0;
  for (const d of splashDirs) {
    const splash = path.join(resDir, d, 'splash.png');
    if (!existsSync(splash)) continue;
    // Measure white bubble bbox (bx, by, bw, bh) on the unmodified splash.
    const bbox = execFileSync(
      'convert',
      [
        splash,
        '-fuzz',
        '3%',
        '-fill',
        'black',
        '-opaque',
        'white',
        '-fill',
        'white',
        '-opaque',
        'black',
        '-trim',
        '-format',
        '%w %h %X %Y',
        'info:',
      ],
      { encoding: 'utf8' }
    )
      .trim()
      .split(/\s+/)
      .map(Number);
    const [W, H] = execFileSync('identify', ['-format', '%w %h', splash], { encoding: 'utf8' })
      .trim()
      .split(/\s+/)
      .map(Number);
    let [bw, , bx, by] = bbox;
    // ImageMagick %X/%Y can carry sign from page offsets; normalise via +repage-free trim info.
    if (!Number.isFinite(bx) || bx < 0) bx = Math.abs(bx);
    if (!Number.isFinite(by) || by < 0) by = Math.abs(by);
    if (!(bw > 10 && bh > 10)) continue;

    const scale = bw / 656; // bubble rect width in 1024-space is 656 (184..840)
    // Erase old green tassel below the mortarboard tip back to white.
    const eraseX = 184 + 0.8 * 656;
    const eraseY = 296 + 0.423 * 462;
    const eraseW = 0.06 * 656;
    const eraseH = 0.285 * 462;
    const overlay = svgDoc(
      W,
      H,
      `<g transform="translate(${bx - 184 * scale} ${by - 296 * scale}) scale(${scale})">
        <rect x="${eraseX}" y="${eraseY}" width="${eraseW}" height="${eraseH}" fill="#ffffff"/>
        <path d="${BRAND_TASSEL_PATH}" fill="${BRAND_GOLD}"/>
      </g>`,
      `0 0 ${W} ${H}`
    );
    const overlayPath = path.join(tmp, `splash-overlay-${d}.png`);
    await rasterize(browser, overlay, overlayPath, W, H);
    execFileSync('composite', [overlayPath, splash, splash]);
    patched += 1;
  }

  writeFileSync(path.join(tmp, 'done.txt'), `patched ${patched} splash screens\n`);
  console.log(
    `✓ Brand assets regenerated: icons, favicon, ${
      Object.keys(DENSITIES).length
    } mipmap densities, master + ${patched} density splashes.`
  );
} finally {
  await browser.close();
}
