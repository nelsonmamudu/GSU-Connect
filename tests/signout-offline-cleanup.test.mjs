import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('sign-out reads the current owner before revocation and clears offline files in cleanup', async () => {
  const source = await readFile(new URL('../src/services/authService.ts', import.meta.url), 'utf8');
  const body = source.slice(source.indexOf('export async function signOutUser('), source.indexOf('/** How long the first session read'));
  assert.ok(body.indexOf('supabase.auth.getSession()') < body.indexOf('supabase.auth.signOut('));
  assert.match(body, /finally\s*\{[\s\S]*clearOfflineLibrary\(ownerId\)/);
  assert.match(body, /finally\s*\{[\s\S]*clearCachedWorkspaceStorage\(\);[\s\S]*clearAuthLocalState\(\)/);
  assert.match(body, /offline library cleanup could not be completed/i);
});
