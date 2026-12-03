/**
 * Print-scale copies of the tour screenshots for the distributable PDF.
 *
 * The captures are 2× device pixels so the PDF can slice and scale them. At
 * the size they are printed, 1× is enough, and the PDF drops from ~18 MB to a
 * few MB — which is what makes it downloadable.
 *
 *   node qa-harness/shrink-shots.mjs
 */
import { execFile } from 'node:child_process';
import { mkdir, readdir } from 'node:fs/promises';
import { promisify } from 'node:util';
import path from 'node:path';

const run = promisify(execFile);
const SRC = process.env.TOUR_OUT || 'qa-tour';
const DEST = path.join(SRC, 'web');
const FORMAT = process.env.SHOT_FORMAT || 'jpeg'; // jpeg keeps the PDF small
const QUALITY = process.env.SHOT_QUALITY || '86';
const SCALE = process.env.SHOT_SCALE || '55%';

await mkdir(DEST, { recursive: true });
const files = (await readdir(SRC)).filter((f) => f.endsWith('.png') && !f.startsWith('_'));
let done = 0;
for (const file of files) {
  const ext = FORMAT === 'jpeg' ? 'jpg' : 'png';
  const out = path.join(DEST, file.replace(/\.png$/, `.${ext}`));
  await run('convert', [
    path.join(SRC, file),
    '-resize', SCALE,
    '-strip',
    '-quality', QUALITY,
    out,
  ]);
  done += 1;
}
console.log(`wrote ${done} print-scale images to ${DEST}`);
