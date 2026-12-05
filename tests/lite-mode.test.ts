import test from 'node:test';
import assert from 'node:assert/strict';
import { deviceHasLowMemory, deviceSuggestsLite, isLiteMode } from '../src/lib/liteMode';
import { canMakeVariants, thumbPathFor } from '../src/lib/imageVariants';

function withNavigator(shape: Record<string, unknown>, run: () => void) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: shape, configurable: true });
  try {
    run();
  } finally {
    if (original) Object.defineProperty(globalThis, 'navigator', original);
    else delete (globalThis as { navigator?: unknown }).navigator;
  }
}

test('Data Saver turns Lite on whatever the link claims', () => {
  withNavigator({ connection: { saveData: true, effectiveType: '4g' } }, () => {
    assert.equal(deviceSuggestsLite(), true);
  });
});

test('2G and 3G turn Lite on, 4G does not', () => {
  for (const effectiveType of ['slow-2g', '2g', '3g']) {
    withNavigator({ connection: { effectiveType } }, () => {
      assert.equal(deviceSuggestsLite(), true, effectiveType);
    });
  }
  withNavigator({ connection: { effectiveType: '4g' } }, () => {
    assert.equal(deviceSuggestsLite(), false);
  });
});

test('a 2 GB device counts as low-end, a 4 GB one does not', () => {
  withNavigator({ deviceMemory: 2, connection: { effectiveType: '4g' } }, () => {
    assert.equal(deviceSuggestsLite(), true);
  });
  withNavigator({ deviceMemory: 4, connection: { effectiveType: '4g' } }, () => {
    assert.equal(deviceSuggestsLite(), false);
  });
});

test('low-memory flag for solid glass fallback trips at 2 GB, not 4 GB or unknown', () => {
  withNavigator({ deviceMemory: 2 }, () => assert.equal(deviceHasLowMemory(), true));
  withNavigator({ deviceMemory: 1 }, () => assert.equal(deviceHasLowMemory(), true));
  withNavigator({ deviceMemory: 4 }, () => assert.equal(deviceHasLowMemory(), false));
  withNavigator({}, () => assert.equal(deviceHasLowMemory(), false));
});

test('an explicit setting wins over the device guess', () => {
  withNavigator({ connection: { saveData: true } }, () => {
    assert.equal(isLiteMode('off'), false);
  });
  withNavigator({ connection: { effectiveType: '4g' } }, () => {
    assert.equal(isLiteMode('on'), true);
  });
});

test('thumbnails sit beside the original, extension swapped', () => {
  assert.equal(thumbPathFor('chat-media/abc/photo.PNG'), 'chat-media/abc/photo-thumb.jpg');
  assert.equal(thumbPathFor('avatars/abc/avatar'), 'avatars/abc/avatar-thumb.jpg');
  assert.equal(thumbPathFor('resources/abc/deep/scan.jpeg'), 'resources/abc/deep/scan-thumb.jpg');
});

test('only still raster formats get variants', () => {
  assert.equal(canMakeVariants(new Blob([], { type: 'image/jpeg' })), true);
  assert.equal(canMakeVariants(new Blob([], { type: 'image/webp' })), true);
  assert.equal(canMakeVariants(new Blob([], { type: 'image/gif' })), false);
  assert.equal(canMakeVariants(new Blob([], { type: 'image/svg+xml' })), false);
  assert.equal(canMakeVariants(new Blob([], { type: 'application/pdf' })), false);
});
