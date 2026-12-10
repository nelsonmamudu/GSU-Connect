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

test('a hook inside a render helper in a component is reported', () => {
  // This is the shape that shipped during the double-tap work: the hook looks
  // fine in the helper and the helper looks like an ordinary function, but the
  // component calls it once per list item, so the hook count changes every
  // render.
  const result = runOn(`
export const Card = ({ items }: { items: string[] }) => {
  const [busy] = useState(false);
  const renderItem = (item: string) => {
    const [open] = useState(false);
    return <div onClick={() => setBusy(open)}>{item}</div>;
  };
  return <div>{items.map((item) => renderItem(item))}</div>;
};
`);
  assert.equal(result.status, 1);
  assert.match(result.output, /inside `renderItem`/);
});

test('a hook in a custom hook or a top-level function is not reported', () => {
  // Both are legitimate owners of their own hook state.
  const result = runOn(`
function useCounter() {
  const [n, setN] = useState(0);
  return { n, setN };
}

export const C = () => {
  const { n } = useCounter();
  return <div>{n}</div>;
};
`);
  assert.equal(result.status, 0);
});

test('a hook in a nested component is not reported', () => {
  // PascalCase marks a component boundary: React counts its hooks separately.
  const result = runOn(`
export const Parent = ({ items }: { items: string[] }) => {
  const renderRow = (item: string) => <Row item={item} />;
  return <div>{items.map(renderRow)}</div>;
};

const Row = ({ item }: { item: string }) => {
  const [hot] = useState(false);
  return <div data-hot={hot}>{item}</div>;
};
`);
  assert.equal(result.status, 0);
});
