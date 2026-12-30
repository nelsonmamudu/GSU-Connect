// Synthetic browser test of the Pulse composer. Every request is intercepted; no live service.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {createServer} from 'vite';

const photoUrl='https://media.gsuconnect.com/chat-media/00000000-0000-4000-8000-000000000012/campus/photo.jpg';
const picture={name:'photo.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')};

test('photos are offered and uploaded on named posts only',async t=>{
  const server=await createServer({
    define:{
      'import.meta.env.VITE_SUPABASE_URL':JSON.stringify('https://fixture.invalid'),
      'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('fixture-only'),
    },
    server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error',
  });
  await server.listen();t.after(()=>server.close());
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  // A late route answer after teardown must not surface as an unhandled rejection.
  const fulfillQuietly=(route,options)=>route.fulfill(options).catch(()=>{});
  t.after(()=>page.close().catch(()=>{}));
  const uploads=[],posts=[];
  await page.route('**/*',route=>{
    const request=route.request();const url=new URL(request.url());
    const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET, POST, PUT, OPTIONS'};
    const reply=(json,status=200)=>fulfillQuietly(route,{status,headers,json});
    if(url.pathname==='/api/media/presign'){uploads.push(request.postDataJSON());return reply({uploadUrl:'https://fixture.invalid/upload',uploadToken:'fixture-token',contentType:'image/jpeg'});}
    if(url.pathname==='/api/media/verify')return reply({key:'fixture',publicUrl:photoUrl});
    if(url.hostname==='127.0.0.1')return route.continue().catch(()=>{});
    if(url.hostname!=='fixture.invalid')return route.abort().catch(()=>{});
    if(request.method()==='OPTIONS'||url.pathname==='/upload')return reply(null);
    if(url.pathname==='/rest/v1/confessions'&&request.method()==='POST'){posts.push(request.postDataJSON());return reply(null,201);}
    return reply([]);
  });
  const fixture=`http://127.0.0.1:${server.httpServer.address().port}/tests/fixtures/pulse-composer.html`;
  await page.goto(fixture);

  const composer=page.locator('#campus-composer');
  const photoButton=page.getByRole('button',{name:'Add a picture'});
  const fileInput=composer.locator('input[type=file]');
  const preview=composer.getByRole('img',{name:'Selected'});
  const submit=page.getByRole('button',{name:'Post',exact:true});
  // The redesigned feed opens its composer from the empty-state "Write a post" button; the old
  // "What's happening on campus?" trigger is now the sheet's placeholder, checked below.
  const openComposer=()=>page.getByRole('button',{name:'Write a post',exact:true}).click();

  // A named draft with a photo and a department audience, turned into a whisper.
  await openComposer();
  await page.getByPlaceholder("What's happening on campus?",{exact:true}).waitFor({state:'visible'});
  assert.equal(await page.getByPlaceholder("What's happening on campus?",{exact:true}).count(),1,'the composer keeps the campus placeholder');
  await page.getByRole('group',{name:'Post audience'}).getByRole('button',{name:'My dept'}).click();
  await fileInput.setInputFiles(picture);
  await preview.waitFor();
  await page.getByRole('button',{name:'Switch to anonymous whisper'}).click();
  assert.equal(await photoButton.count(),0,'anonymous posts offer no photo');
  assert.equal(await fileInput.count(),0);
  assert.equal(await preview.count(),0);
  await page.getByLabel('Whisper text').fill('Something honest about campus');
  await submit.click();
  await page.getByText('Whisper posted.',{exact:false}).waitFor();
  assert.equal(uploads.length,0,'nothing is uploaded for a whisper');
  assert.equal(posts[0].post_as,'anonymous');
  assert.equal(posts[0].media_url,null);
  assert.equal(posts[0].audience,'everyone','the department audience is not carried into a whisper');
  assert.doesNotMatch(posts[0].content,/"audience"/);

  // Named posts keep photos.
  await openComposer();
  await photoButton.waitFor();
  await fileInput.setInputFiles(picture);
  await preview.waitFor();
  await page.getByLabel('Post text').fill('Signed post with a picture');
  await submit.click();
  await page.getByText('Posted to Pulse with your name.').waitFor();
  assert.equal(uploads.length,1);
  assert.equal(posts[1].post_as,'named');
  assert.equal(posts[1].media_url,photoUrl);

  // The Whispers room composes anonymously from the start.
  await page.goto(`${fixture}?room=anonymous`);
  await page.getByRole('button',{name:'Write a post'}).click();
  await page.getByLabel('Whisper text').waitFor();
  assert.equal(await photoButton.count(),0);
  assert.equal(await fileInput.count(),0);
});
