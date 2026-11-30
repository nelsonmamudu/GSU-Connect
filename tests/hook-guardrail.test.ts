// The guardrail exists because a hook below an early return blanked production
// (React #310) while typecheck, tests and the build all passed. These cases keep the
// checker honest in both directions: it must fire on the bug and stay quiet on the
// legitimate shapes that look similar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;

function runOn(source: string): { status: number; output: string } {
  const dir = mkdtempSync(join(tmpdir(), 'hook-guard-'));
  mkdirSync(join(dir, 'src'));
  writeFileSync(join(dir, 'src', 'Case.tsx'), source);
  try {
    const output = execFileSync('node', [join(ROOT, 'scripts/check-hooks.mjs'), dir], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { status: 0, output };
  } catch (error) {
    const failure = error as { status?: number; stdout?: string; stderr?: string };
    return { status: failure.status ?? 1, output: `${failure.stdout ?? ''}${failure.stderr ?? ''}` };
  }
}

test('a hook after an early return is reported', () => {
  const result = runOn(`
export const C = ({ ok }: { ok: boolean }) => {
  const [a] = useState(0);
  if (!ok) return null;
  const [b] = useState(1);
  return <div>{a}{b}</div>;
};
`);
  assert.equal(result.status, 1);
  assert.match(result.output, /runs after an early return/);
});

test('a hook inside a branch is reported', () => {
  const result = runOn(`
export const C = ({ ok }: { ok: boolean }) => {
  const [a] = useState(0);
  if (ok) {
    useEffect(() => {}, []);
  }
  return <div>{a}</div>;
};
`);
  assert.equal(result.status, 1);
  assert.match(result.output, /called conditionally/);
});

test('a hook in a short-circuit callee is not reported', () => {
  const result = runOn(`
export const C = () => {
  const can = usePermissions().canAccessAdminPanel || false;
  const [x] = useState(0);
  return <div>{can}{x}</div>;
};
`);
  assert.equal(result.status, 0, result.output);
});

test('a return inside a function declared earlier does not count', () => {
  // This is the shape AdminView has: an early return inside a nested helper, then
  // more hooks. It is perfectly legal and must not be reported.
  const result = runOn(`
export const C = () => {
  const [link, setLink] = useState('');
  async function issueInvite() {
    if (!link) {
      return;
    }
    setLink('x');
  }
  const scoped = useMemo(() => link, [link]);
  return <div>{scoped}</div>;
};
`);
  assert.equal(result.status, 0, result.output);
});

test('the shipped source has no conditional or post-return hooks', () => {
  const output = execFileSync('node', [join(ROOT, 'scripts/check-hooks.mjs')], { encoding: 'utf8' });
  assert.match(output, /no conditional or post-return hooks/);
});
