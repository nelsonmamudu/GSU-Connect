// Copies the prerendered HTML, hashed scripts/styles and static assets into public/.
import { copyFileSync, cpSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const landingRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const from = resolve(landingRoot, 'dist/index.html');
const to = resolve(landingRoot, '../public/download.html');
const photos = resolve(landingRoot, '../public/landing');
const previewRoot = resolve(landingRoot, 'dist');
const builtAssets = resolve(previewRoot, 'build');
const publicBuiltAssets = resolve(photos, 'build');

export function copyDownload() {
  mkdirSync(dirname(to), { recursive: true });
  // With Vite's /landing/ base, preview URLs strip that prefix and map to dist/.
  for (const name of readdirSync(photos)) {
    if (name === 'build') continue;
    cpSync(resolve(photos, name), resolve(previewRoot, name), { recursive: true });
  }
  rmSync(publicBuiltAssets, { recursive: true, force: true });
  cpSync(builtAssets, publicBuiltAssets, { recursive: true });
  copyFileSync(from, to);
  const kb = (statSync(to).size / 1024).toFixed(1);
  console.log(`landing: dist/index.html -> public/download.html (${kb} KB)`);
}
