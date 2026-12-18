// The landing is a separately locked Vite project, but its generated assets
// must exist in public/ before the root Vite build copies that directory.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const landing = resolve(root, 'landing');
const landingVite = resolve(landing, 'node_modules/vite/bin/vite.js');

if (!existsSync(landingVite)) {
  console.log('landing: dependencies missing; installing from landing/package-lock.json');
  execFileSync('npm', ['ci', '--no-audit', '--no-fund'], { cwd: landing, stdio: 'inherit' });
}

execFileSync('npm', ['run', 'build:page'], { cwd: landing, stdio: 'inherit' });
execFileSync(process.execPath, [resolve(root, 'scripts/check-landing-assets.mjs')], {
  cwd: root,
  stdio: 'inherit',
});
