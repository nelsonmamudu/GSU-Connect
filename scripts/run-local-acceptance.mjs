// Secret-free acceptance runner. Every suite gets an isolated process; failures
// are collected rather than short-circuiting the rest of the sweep.
import {readdir, mkdir, writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import path from 'node:path';

const group = process.argv.find(arg => arg.startsWith('--group='))?.slice(8);
if (group && !['unit', 'database', 'browser'].includes(group)) throw Error('Unknown acceptance group');
const output = path.resolve(process.env.ACCEPTANCE_DIR || '.cache/acceptance');
await mkdir(output, {recursive:true});
const cases = [];
for (const file of (await readdir('tests')).sort()) {
  if (!/\.test\.(?:ts|tsx|mjs)$/.test(file)) continue;
  const kind = /browser|touch-targets|reduced-motion/.test(file) ? 'browser' : 'unit';
  if (!group || group === kind) cases.push({file:`tests/${file}`, group:kind});
}
for (const file of (await readdir('supabase/tests')).sort()) {
  if (file.endsWith('.mjs') && (!group || group === 'database')) cases.push({file:`supabase/tests/${file}`, group:'database'});
}
if (cases.some(item => item.group === 'browser') && !process.env.CHROMIUM_PATH) throw Error('Set CHROMIUM_PATH for browser acceptance');
if (!group || group === 'database') cases.push({file:'tests/100-fixture-access.mjs',group:'database'});
const total = cases.length;
const results = [];
const workers = Math.min(2, Math.max(1, Number(process.env.ACCEPTANCE_WORKERS) || (group === 'database' ? 1 : 2)));
async function run(item) {
  const began = Date.now();
  const log = item.file.replaceAll('/', '__') + '.log';
  const args = item.group === 'database' ? [item.file] : ['--import', 'tsx', '--test', item.file];
  const env = {...process.env};
  // These suites create their own local SQL/HTTP fixtures. Never let inherited
  // service credentials turn a new test into a production-data operation.
  for (const name of Object.keys(env)) if (/SUPABASE|SECRET|SERVICE_ROLE|TOKEN|PASSWORD|_KEY|CREDENTIAL/.test(name)) delete env[name];
  const child = spawn(process.execPath, args, {env, stdio:['ignore','pipe','pipe']});
  let text = '';
  child.stdout.on('data', data => { text += data; });
  child.stderr.on('data', data => { text += data; });
  // One wedged suite used to hang the whole job for an hour with no output.
  // Kill it instead and record it as a failure that names the file.
  const limitMs = Number(process.env.ACCEPTANCE_SUITE_TIMEOUT_MS) || 240000;
  const timer = setTimeout(() => {
    text += `\nSuite timed out after ${limitMs} ms and was killed.\n`;
    child.kill('SIGKILL');
  }, limitMs);
  const exitCode = await new Promise(resolve => {
    child.once('error', error => { text += String(error); resolve(1); });
    child.once('exit', (code, signal) => { if(signal) text += `\nProcess terminated by ${signal}\n`; resolve(code ?? 1); });
  });
  clearTimeout(timer);
  await writeFile(path.join(output, log), text);
  const number = name => Number([...text.matchAll(new RegExp(`^# ${name} (\\d+)`, 'gm'))].at(-1)?.[1] || 0);
  const result = {...item, exitCode, durationMs:Date.now()-began, tests:number('tests'), passed:number('pass'), failed:number('fail'), skipped:number('skipped'), log};
  results.push(result);
  console.log(`${exitCode === 0 ? 'PASS' : 'FAIL'} ${item.file} (${Math.round(result.durationMs/1000)}s)`);
  if (exitCode !== 0 && process.env.GITHUB_ACTIONS === 'true') {
    // Make the actual assertion visible through the Checks API as well as the
    // downloadable log (which is not reachable in every review environment).
    const lines = text.split('\n');
    const failures = lines.flatMap((line, index) => /not ok \d/.test(line) ? lines.slice(index, index + 36) : []);
    const message = (failures.length ? failures.join('\n') : text.slice(-12000)).slice(0, 12000)
      .replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
    console.log(`::error file=${item.file},title=Isolated acceptance failure::${message}`);
  }
  await writeFile(path.join(output,'results.json'), JSON.stringify({completed:results.length,total,results}, null, 2));
}
// At most two workers; database-only runs default to one because each WASM
// database owns substantial memory. Override ACCEPTANCE_WORKERS to serialize CI.
await Promise.all(Array.from({length:workers}, async () => { while (cases.length) await run(cases.shift()); }));
const failed = results.filter(item => item.exitCode !== 0);
console.log(`\n${results.length - failed.length}/${results.length} suite files passed; ${results.reduce((n,item)=>n+item.tests,0)} TAP tests (including wrappers).`);
for (const item of failed) console.log(`  ${item.file}: ${path.join(output,item.log)}`);
process.exitCode = failed.length ? 1 : 0;
