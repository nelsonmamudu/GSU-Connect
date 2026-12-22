// scripts/b2-apply-lifecycle.sh against a fake b2 CLI. B2 replaces the whole
// lifecycle list on update, so the script must send every existing rule back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/b2-apply-lifecycle.sh', import.meta.url));

const FAKE_B2 = `#!/usr/bin/env node
const fs = require('fs');
const state = process.env.FAKE_B2_STATE;
const [group, command, ...args] = process.argv.slice(2);
if (group === 'account') process.exit(0);
const bucket = JSON.parse(fs.readFileSync(state, 'utf8'));
if (command === 'get') console.log(JSON.stringify(bucket, null, 4));
else if (command === 'update') {
  const rules = [];
  for (let i = 0; i < args.length - 1; i += 2) {
    if (args[i] !== '--lifecycle-rule') process.exit(2);
    rules.push(JSON.parse(args[i + 1]));
  }
  bucket.lifecycleRules = rules;
  fs.writeFileSync(state, JSON.stringify(bucket));
  console.log('{}');
} else process.exit(2);
`;

const QUARANTINE = { fileNamePrefix: 'quarantine/', daysFromUploadingToHiding: 1, daysFromHidingToDeleting: 1 };

function run(initialRules) {
  const dir = mkdtempSync(join(tmpdir(), 'b2-lifecycle-'));
  writeFileSync(join(dir, 'b2'), FAKE_B2);
  chmodSync(join(dir, 'b2'), 0o755);
  const state = join(dir, 'bucket.json');
  writeFileSync(state, JSON.stringify({ bucketName: 'gsu-connect-media', lifecycleRules: initialRules }));
  const env = {
    ...process.env,
    PATH: `${dir}:${process.env.PATH}`,
    FAKE_B2_STATE: state,
    B2_ACCOUNT_ID: 'fixture',
    B2_MASTER_KEY: 'fixture',
  };
  const apply = () => {
    execFileSync('bash', [script], { env, stdio: 'pipe' });
    return JSON.parse(readFileSync(state, 'utf8')).lifecycleRules;
  };
  return apply;
}

test('adds the quarantine rule and keeps the other rules', () => {
  const other = { fileNamePrefix: 'logs/', daysFromUploadingToHiding: 30, daysFromHidingToDeleting: 7 };
  const apply = run([other, { ...QUARANTINE, daysFromUploadingToHiding: 9 }]);
  assert.deepEqual(apply(), [other, QUARANTINE]);
  assert.deepEqual(apply(), [other, QUARANTINE], 'running it twice changes nothing');
});

test('works on a bucket with no rules yet', () => {
  assert.deepEqual(run([])(), [QUARANTINE]);
});
