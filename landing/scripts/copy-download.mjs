// Copies the built single-file landing page to public/download.html, which is
// what gsuconnect.com/download serves. Run through `npm run build:page`.
import { copyFileSync, mkdirSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const landingRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const from = resolve(landingRoot, 'dist/index.html');
const to = resolve(landingRoot, '../public/download.html');

mkdirSync(dirname(to), { recursive: true });
copyFileSync(from, to);

const kb = (statSync(to).size / 1024).toFixed(1);
console.log(`landing: dist/index.html -> public/download.html (${kb} KB)`);
