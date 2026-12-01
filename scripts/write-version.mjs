// Writes dist/version.json after the build. The running app compares this with
// the release baked into its own bundle (see src/lib/appUpdate.ts).
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { resolveRelease } from './release.mjs';

const DIST = path.resolve(import.meta.dirname, '..', 'dist');
const release = resolveRelease();

writeFileSync(
  path.join(DIST, 'version.json'),
  `${JSON.stringify({ release, builtAt: new Date().toISOString() }, null, 2)}\n`,
  'utf8'
);

console.log(`version.json: release ${release}`);
