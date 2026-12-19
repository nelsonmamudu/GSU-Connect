import test from 'node:test';
import assert from 'node:assert/strict';
import { isNativeAuthCallback } from '../src/lib/nativeAuthUrl';

test('native sessions are accepted only at the registered callback', () => {
  const accept = (value: string) => isNativeAuthCallback(new URL(value), 'gsuconnect');
  assert.equal(accept('gsuconnect://auth/callback#access_token=a&refresh_token=b'), true);
  for (const value of [
    'gsuconnect://evil/callback', 'gsuconnect://auth/recovery',
    'gsuconnect://auth/callback/extra', 'gsuconnect://auth:123/callback',
    'https://auth/callback', 'gsuconnect://auth/callback/',
  ]) assert.equal(accept(value), false, value);
});
