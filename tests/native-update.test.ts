import assert from 'node:assert/strict';
import test from 'node:test';
import { isNewerVersion } from '../src/lib/nativeUpdate';

test('a higher patch, minor or major version is newer', () => {
  assert.equal(isNewerVersion('1.0.1', '1.0.0'), true);
  assert.equal(isNewerVersion('1.1.0', '1.0.9'), true);
  assert.equal(isNewerVersion('2.0.0', '1.99.99'), true);
});

test('the running version is not an update over itself', () => {
  assert.equal(isNewerVersion('1.0.0', '1.0.0'), false);
  assert.equal(isNewerVersion('1.0', '1.0.0'), false);
});

test('an older published version never offers a downgrade', () => {
  assert.equal(isNewerVersion('1.0.0', '1.0.1'), false);
  assert.equal(isNewerVersion('0.9.9', '1.0.0'), false);
});

test('junk versions are ignored rather than offered', () => {
  assert.equal(isNewerVersion('', '1.0.0'), false);
  assert.equal(isNewerVersion('nightly', '1.0.0'), false);
  assert.equal(isNewerVersion('1.0.1', 'dev'), false);
});
