// Local React component + real client, intercepted Storage/PostgREST requests only.
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import {chromium} from 'playwright-core';
import {createServer} from 'vite';

// Every status-gate state the owner can land in, driven through the final zip
// review gate (status-gate edit sheet proof upload).
const STATES = [
  ['pending-attached','pending',true],
  ['pending-empty','pending',false],
  ['rejected-empty','rejected',false],
  ['rejected-attached','rejected',true],
  ['suspended','suspended',false],
];

test('review gate states and proof upload transitions', async t => {
  const server = await createServer({define:{
    'import.meta.env.VITE_SUPABASE_URL':JSON.stringify('http://fixture.invalid'),
    'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('local-only'),
  },server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
  await server.listen(); t.after(()=>server.close());
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  for (const [state,status,attached] of STATES) await t.test(state, async t => {
    const page = await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
    t.after(()=>page.close());
    const id='00000000-0000-4000-8000-000000000076';
    const row={id,status,role:'student',level:'200',department:'QA Test',full_name:'QA Student',matric_no:'UG25/QAT/9104',
      rejection_reason:status==='rejected'?'Submit a replacement proof.':null,
      id_card_path:attached===true?`${id}/12345678-0000-4000-8000-000000000001_registration.pdf`:null};
    await page.addInitScript(profile => {window.fixtureProfile=profile},row);
    const writes=[];
    await page.route('**/*', async route => {
      const path=new URL(route.request().url());
      if(path.hostname==='127.0.0.1') return route.continue();
      if(path.hostname!=='fixture.invalid') return route.abort();
      let data=null;
      if(path.pathname.endsWith('/check_own_entry')) data=row;
      else if(path.pathname.startsWith('/storage/v1/object/id-cards/')) { writes.push('upload'); data={Key:'fixture'}; }
      else if(path.pathname==='/rest/v1/profiles' && route.request().method()==='PATCH') {
        writes.push('attach'); row.id_card_path=route.request().postDataJSON().id_card_path; data={id};
      } else if(path.pathname.endsWith('/resubmit_signup')) {writes.push('submit'); row.status='pending';}
      await route.fulfill({json:data});
    });
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/tests/fixtures/proof-card.html`);
    const heading = status==='pending' ? 'Your account is in review'
      : status==='rejected' ? 'Registration not approved' : 'Account suspended';
    await page.getByRole('heading',{name:heading}).waitFor({state:'visible',timeout:10000});
    if(status==='suspended') {
      await page.getByRole('button',{name:'Contact support'}).waitFor();
      await page.getByRole('button',{name:'Sign out'}).waitFor();
      assert.equal(await page.getByRole('button',{name:'Edit my details'}).count(),0,'suspended owners get no edit/upload UI');
      return;
    }
    if(status==='rejected') {
      await page.getByText('Submit a replacement proof.').waitFor();
      await page.getByText('REVIEWER’S REASON').waitFor();
    }
    const edit = page.getByRole('button',{name:status==='rejected'?'Correct details and resubmit':'Edit my details'});
    await edit.click();
    const proofButton = page.getByRole('button',{name:attached?'Replace proof':'Add proof'});
    await proofButton.waitFor();
    if(process.env.PROOF_SCREENSHOTS && state!=='pending-empty') {
      await proofButton.evaluate(el=>el.scrollIntoView({block:'center'}));
      await mkdir('qa-screenshots',{recursive:true});
      await page.screenshot({path:`qa-screenshots/batch2d-${state}.png`});
    }
    await page.locator('#gate-proof-file').setInputFiles({name:'new-proof.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-test')});
    await page.getByText(status==='rejected'
      ? 'Replacement submitted — your request is back in the review queue.'
      : 'Proof uploaded. Waiting for review.').waitFor({state:'visible',timeout:10000});
    assert.deepEqual(writes,status==='rejected'?['upload','attach','submit']:['upload','attach']);
  });
});
