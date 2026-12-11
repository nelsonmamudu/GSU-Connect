// Mock-backed component tests, no live services, production data or real sessions.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {createServer} from 'vite';

test('launch-scope profile actions and hidden feed on mobile and desktop', async t => {
  const server=await createServer({define:{
    'import.meta.env.VITE_SUPABASE_URL':JSON.stringify('https://fixture.invalid'),
    'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('fixture-only'),
  },server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
  await server.listen(); t.after(()=>server.close());
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  for (const [name,viewport] of [['mobile',{width:390,height:844}],['desktop',{width:1280,height:800}]]) {
    await t.test(name,async t=>{
      const page=await browser.newPage({viewport,serviceWorkers:'block'}); t.after(()=>page.close());
      await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/tests/fixtures/launch-scope.html`);
      await page.getByRole('button',{name:'Open fixture profile'}).click();
      const dialog=page.getByRole('dialog',{name:'Test Classmate profile'});
      await dialog.waitFor();
      assert.equal(await dialog.getByRole('button',{name:'Voice Call'}).count(),0);
      await dialog.getByRole('button',{name:'Message',exact:true}).click();
      assert.equal(await page.getByLabel('Fixture result').innerText(),'message');
      await page.getByRole('button',{name:'Toggle test-only calling'}).click();
      await page.getByRole('button',{name:'Open fixture profile'}).click();
      await dialog.getByRole('button',{name:'Voice Call'}).click();
      assert.equal(await page.getByLabel('Fixture result').innerText(),'call');

      // The feed is only mounted in this synthetic fixture, not in the app shell.
      // §07: Pulse rooms lock identity to signed posts — no anonymous switch inside them.
      await page.getByRole('button',{name:'Fixture hidden feed'}).click();
      await page.getByRole('button',{name:/What's happening on campus\?/}).click();
      const signedComposer=page.getByRole('dialog',{name:'New post'});
      await signedComposer.waitFor();
      await signedComposer.getByText(/Posting to everyone at GSU/).waitFor({state:'visible'});
      await signedComposer.getByText(/Signed as Test Student · Test\./).waitFor({state:'visible'});
      assert.equal(await signedComposer.getByRole('button',{name:'Switch to anonymous whisper'}).count(),0);
      await signedComposer.getByRole('button',{name:'Close New post'}).click();
      await signedComposer.waitFor({state:'hidden'});

      // On the combined feed the signed trigger must still open a signed post
      // (honoring "posted with your name"), and switching to anonymous swaps every
      // label and shows the whisper privacy + founder-lookup disclosures.
      await page.getByRole('button',{name:'Fixture combined feed'}).click();
      await page.getByRole('button',{name:/What's happening on campus\?/}).click();
      const combinedSigned=page.getByRole('dialog',{name:'New post'});
      await combinedSigned.waitFor();
      await combinedSigned.getByRole('button',{name:'Switch to anonymous whisper'}).click();
      const composer=page.getByRole('dialog',{name:'New whisper'});
      await composer.waitFor();
      await composer.getByText(/Anonymous to students\. Authorized moderators can identify authors through a recorded serious-safety lookup/).waitFor({state:'visible'});
      await composer.getByText(/authorized moderators can identify you through a recorded serious-safety lookup/).waitFor({state:'visible'});
      assert.match(await composer.getByLabel('Whisper text').getAttribute('placeholder'),/no names, harassment, or personal details/);
      await composer.getByRole('button',{name:'Close New whisper'}).click();
      await composer.waitFor({state:'hidden'});

      // Whispers room locks identity to anonymous: no named-post or poll switches inside it.
      await page.getByRole('button',{name:'Fixture whispers room'}).click();
      await page.getByRole('button',{name:'Whisper something'}).click();
      const whisperComposer=page.getByRole('dialog',{name:'New whisper'});
      await whisperComposer.waitFor();
      assert.equal(await whisperComposer.getByRole('button',{name:'Switch to named post'}).count(),0);
      assert.equal(await whisperComposer.getByRole('button',{name:'Add a live poll'}).count(),0);
      await whisperComposer.getByRole('button',{name:'Close New whisper'}).click();
      await whisperComposer.waitFor({state:'hidden'});

      const lookups=[]; let failLookup=false, legacyLookups=0;
      const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST, OPTIONS'};
      await page.route('**/rest/v1/rpc/confession_author',route=>{legacyLookups++; return route.fulfill({status:200,headers:cors,json:null});});
      await page.route('**/rest/v1/rpc/reveal_confession_author',route=>{
        if(route.request().method()==='POST') lookups.push(route.request().postDataJSON());
        if(failLookup && route.request().method()==='POST') return route.fulfill({status:404,headers:cors,json:{message:'Lookup unavailable'}});
        return route.fulfill({status:200,headers:cors,json:null});
      });
      await page.getByRole('button',{name:'Fixture admin feed'}).click();
      await page.getByRole('button',{name:'Options for this post'}).click();
      const options=page.getByRole('dialog',{name:'Post options'});
      await options.waitFor();
      const lookup=options.getByRole('button',{name:'Look up author'});
      await lookup.waitFor();
      assert.equal(await lookup.isDisabled(),true);
      assert.equal(lookups.length,0);
      // Bug #2: the reason is a rounded SheetPicker (pill + radio sheet), not a native <select>.
      await options.getByRole('button',{name:'Serious safety reason'}).click();
      const reasonSheet=page.getByRole('dialog',{name:'Serious safety reason'});
      await reasonSheet.getByRole('radio',{name:/Credible threat/}).click();
      await reasonSheet.waitFor({state:'hidden'});
      await lookup.click();
      await options.getByText('Author record is unavailable.').waitFor();
      assert.deepEqual(lookups,[{cid:'00000000-0000-4000-8000-000000000001',safety_reason:'credible_threat'}]);
      failLookup=true;
      await lookup.click();
      await options.getByRole('alert').filter({hasText:'Could not look up author. Check your permission and try again.'}).waitFor({state:'visible'});
      await options.getByRole('button',{name:'Close Post options'}).click();
      assert.equal(lookups.length,2);
      assert.equal(legacyLookups,0,'an unavailable audited lookup must never fall back to the legacy RPC');
    });
  }
});
