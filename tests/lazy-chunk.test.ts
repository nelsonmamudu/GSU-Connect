// F02: a deploy can delete a chunk a live page still imports. These checks pin
// the recovery contract: one guarded reload per stale page, the loading screen
// held up instead of a crash on the first failure, and the real error surfaced
// to AppErrorBoundary on the second.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CHUNK_RELOAD_KEY,
  chunkFailureAction,
  chunkLoad,
  createChunkRecoverer,
  type ChunkRecoveryEnv,
} from '../src/lib/lazyChunk';

class FakeStorage {
  private map = new Map<string, string>();
  constructor(entries: Record<string, string> = {}) {
    for (const [key, value] of Object.entries(entries)) this.map.set(key, value);
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

function makeEnv(overrides: Partial<ChunkRecoveryEnv> = {}) {
  const state = { reloads: 0 };
  const env: ChunkRecoveryEnv = {
    storage: new FakeStorage(),
    reload: () => {
      state.reloads += 1;
    },
    guardAtStartup: null,
    ...overrides,
  };
  return { env, state, storage: env.storage as FakeStorage };
}

function settleWithin(promise: Promise<unknown>, ms = 20): Promise<'pending' | string> {
  return Promise.race([
    promise.then(
      () => 'resolved',
      () => 'rejected',
    ),
    new Promise<'pending'>((resolve) => setTimeout(() => resolve('pending'), ms)),
  ]);
}

test('the guard flag name is shared: main.tsx imports it from the helper', () => {
  assert.equal(CHUNK_RELOAD_KEY, 'gsu:chunk-reload');
  const main = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8');
  assert.match(main, /import \{ CHUNK_RELOAD_KEY \} from '\.\/lib\/lazyChunk';/);
  assert.doesNotMatch(main, /'gsu:chunk-reload'/);
});

test('first failure reloads once and holds the loading screen instead of throwing', async () => {
  const { env, state, storage } = makeEnv();
  const recover = createChunkRecoverer(env);
  const outcome = await settleWithin(
    chunkLoad(async () => {
      throw new Error('boom');
    }, recover),
  );
  assert.equal(outcome, 'pending');
  assert.equal(state.reloads, 1);
  assert.equal(storage.getItem(CHUNK_RELOAD_KEY), '1');
});

test('an undefined chunk result is treated as a failure, never passed to React', async () => {
  const { env, state, storage } = makeEnv();
  const recover = createChunkRecoverer(env);
  const outcome = await settleWithin(
    chunkLoad(async () => undefined as unknown as { default: unknown }, recover),
  );
  assert.equal(outcome, 'pending');
  assert.equal(state.reloads, 1);
  assert.equal(storage.getItem(CHUNK_RELOAD_KEY), '1');

  // On a page that already spent the guard, the same empty module surfaces as
  // a real error instead of the old `undefined.default` crash deep in React.
  const second = makeEnv({
    storage: new FakeStorage({ [CHUNK_RELOAD_KEY]: '1' }),
    guardAtStartup: '1',
  });
  await assert.rejects(
    chunkLoad(async () => undefined as unknown as { default: unknown }, createChunkRecoverer(second.env)),
    /without a component/,
  );
  assert.equal(second.state.reloads, 0);
});

test('second failure surfaces the error instead of reloading again', async () => {
  const { env, state } = makeEnv({
    storage: new FakeStorage({ [CHUNK_RELOAD_KEY]: '1' }),
    guardAtStartup: '1',
  });
  const recover = createChunkRecoverer(env);
  await assert.rejects(
    chunkLoad(async () => {
      throw new Error('boom');
    }, recover),
    /boom/,
  );
  assert.equal(state.reloads, 0);
});

test('when main.tsx already spent the guard mid-page, stay on the loading screen', async () => {
  const { env, state } = makeEnv({
    storage: new FakeStorage({ [CHUNK_RELOAD_KEY]: '1' }),
    guardAtStartup: null,
  });
  const recover = createChunkRecoverer(env);
  const outcome = await settleWithin(
    chunkLoad(async () => {
      throw new Error('boom');
    }, recover),
  );
  assert.equal(outcome, 'pending');
  assert.equal(state.reloads, 0);
});

test('policy matrix: reloadSpent, stale guard and dead storage decide wait/reload/throw', () => {
  const base = { guardNow: null, guardAtStartup: null, reloadSpent: false };
  assert.equal(chunkFailureAction(base), 'reload');
  assert.equal(chunkFailureAction({ ...base, reloadSpent: true }), 'wait');
  assert.equal(chunkFailureAction({ ...base, guardNow: '1' }), 'wait');
  assert.equal(chunkFailureAction({ ...base, guardNow: '1', guardAtStartup: '1' }), 'throw');
  assert.equal(chunkFailureAction({ ...base, guardNow: 'unavailable' }), 'throw');
});
