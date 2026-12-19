import 'fake-indexeddb/auto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {clearOfflineLibrary,getOfflineResourceBlob,saveResourceOffline} from '../src/lib/offlineLibrary';
import type {AcademicResource} from '../src/types';

const item = (id:string) => ({id,title:id,courseCode:'TEST',category:'Other',department:'CS',level:'200',fileData:'https://example.invalid/file.pdf'} as unknown as AcademicResource);

test('session cleanup removes only the captured owner offline files', async () => {
  await saveResourceOffline('reviewer-a',item('one'),new Blob(['one']));
  await saveResourceOffline('reviewer-b',item('two'),new Blob(['two']));
  await clearOfflineLibrary('reviewer-a');
  assert.equal(await getOfflineResourceBlob('reviewer-a','one'),null);
  assert.equal(await (await getOfflineResourceBlob('reviewer-b','two'))?.text(),'two');
});

test('a download started before session cleanup cannot recreate offline data', async () => {
  let release!: (response:Response)=>void;
  const original=globalThis.fetch;
  globalThis.fetch=(() => new Promise<Response>(resolve => {release=resolve;})) as typeof fetch;
  try {
    const save=saveResourceOffline('reviewer-race',item('late'));
    await clearOfflineLibrary('reviewer-race');
    release(new Response('late',{status:200}));
    await assert.rejects(save,/session changed/i);
    assert.equal(await getOfflineResourceBlob('reviewer-race','late'),null);
  } finally { globalThis.fetch=original; }
});
