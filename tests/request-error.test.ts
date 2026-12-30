import test from 'node:test';
import assert from 'node:assert/strict';
import { isConnectionError, OFFLINE_MESSAGE, requestErrorText } from '../src/lib/requestError';

test('every browser’s dropped-connection error becomes one readable sentence', () => {
  for (const raw of [
    'Failed to fetch', // Chrome, Android WebView
    'TypeError: Failed to fetch', // as postgrest-js rewraps it
    'NetworkError when attempting to fetch resource.', // Firefox
    'Load failed', // Safari
    'Network request failed',
  ]) {
    assert.equal(isConnectionError(new Error(raw)), true, raw);
    assert.equal(requestErrorText(new Error(raw), 'Message could not be sent.'), OFFLINE_MESSAGE, raw);
  }
});

test('a server refusal keeps its own words', () => {
  const refusal = new Error('You can pin up to 5 chats.');
  assert.equal(isConnectionError(refusal), false);
  assert.equal(requestErrorText(refusal, 'fallback'), 'You can pin up to 5 chats.');
});

test('an error with nothing to say uses the fallback', () => {
  assert.equal(requestErrorText(null, 'Could not load.'), 'Could not load.');
  assert.equal(requestErrorText(new Error(''), 'Could not load.'), 'Could not load.');
});
