// Verify all local /landing/ assets referenced by the built page and its CSS exist.
import { existsSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const publicRoot = resolve(root, 'public');
const htmlPath = resolve(publicRoot, 'download.html');
if (!existsSync(htmlPath)) throw new Error('public/download.html is missing; run npm run build:page first');

const visited = new Set();
const missing = new Set();
const assetUrlPattern = /\/landing\/[A-Za-z0-9._~!$&*+,;=:@%/-]+/g;

function checkReferences(source, label) {
  for (const raw of source.match(assetUrlPattern) ?? []) {
    const url = raw.split(/[?#]/, 1)[0];
    let decoded;
    try {
      decoded = decodeURIComponent(url);
    } catch {
      missing.add(`${label}: invalid encoded URL ${url}`);
      continue;
    }
    const localPath = resolve(publicRoot, decoded.slice(1));
    if (localPath !== publicRoot && !localPath.startsWith(`${publicRoot}${sep}`)) {
      missing.add(`${label}: URL escapes public root: ${url}`);
      continue;
    }
    if (!existsSync(localPath)) {
      missing.add(`${label}: ${url}`);
      continue;
    }
    if (localPath.endsWith('.css') && !visited.has(localPath)) {
      visited.add(localPath);
      checkReferences(readFileSync(localPath, 'utf8'), url);
    }
  }
}

checkReferences(readFileSync(htmlPath, 'utf8'), 'public/download.html');
if (missing.size) {
  console.error(`landing asset check failed:\n${[...missing].map((item) => ` - ${item}`).join('\n')}`);
  process.exitCode = 1;
} else {
  console.log('landing asset check: all /landing/ URLs in download.html and its CSS exist in public/');
}
