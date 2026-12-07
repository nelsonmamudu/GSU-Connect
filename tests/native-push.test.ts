import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerPlugin } from '@capacitor/core';

// F01: "PushNotifications.then() is not implemented on android".
// A Capacitor plugin object answers every property, `then` included, with a
// plugin-method call. Returning it bare from an async function makes the
// promise machinery call `plugin.then(resolve, reject)`, which never settles
// and logs a rejection. nativePush.ts must hand the plugin back wrapped.

const source = readFileSync(new URL('../src/lib/nativePush.ts', import.meta.url), 'utf8');

test('plugin() returns the push plugin wrapped, never bare', () => {
  assert.match(
    source,
    /async function plugin\(\) \{\s*return \{ push: \(await import\('@capacitor\/push-notifications'\)\)\.PushNotifications \};\s*\}/
  );
});

test('every plugin() call site destructures the wrapper', () => {
  const calls = source.match(/await plugin\(\)/g) ?? [];
  const destructured = source.match(/const \{ push \} = await plugin\(\);/g) ?? [];
  assert.ok(calls.length > 0, 'expected plugin() call sites');
  assert.equal(destructured.length, calls.length);
  assert.doesNotMatch(source, /const push = await plugin\(\)/);
});

test('real Capacitor proxy: the bare plugin is a thenable that never settles; the wrapper is not', async () => {
  // A web implementation without `then`, so the proxy behaves as it does on a
  // device whose native plugin has no `then` method.
  const probe = registerPlugin<{ register: () => Promise<void> }>('PushNotificationsF01Probe', {
    web: () => ({ register: async () => undefined }),
  });

  // What `await` does with a returned object: if it has a callable `then`,
  // call it with resolve/reject. The proxy does have one...
  const then = (probe as unknown as { then?: unknown }).then;
  assert.equal(typeof then, 'function');

  // ...but it never calls either callback; it returns a rejected plugin call.
  let calledBack = false;
  const call = (then as (res: () => void, rej: () => void) => Promise<unknown>).call(
    probe,
    () => (calledBack = true),
    () => (calledBack = true)
  );
  await assert.rejects(call, /"PushNotificationsF01Probe\.then\(\)" is not implemented/);
  assert.equal(calledBack, false, 'resolve/reject are never called, so the await would hang');

  // The wrapper is a plain object: awaiting it resolves and exposes the plugin.
  const { push } = await (async () => ({ push: probe }))();
  assert.equal(typeof push.register, 'function');
});
