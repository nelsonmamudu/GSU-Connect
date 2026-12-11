// Smoke-check the real review host, source hash and every advertised destination.
import {chromium} from 'playwright-core';
import {mkdir,writeFile} from 'node:fs/promises';
const base=process.env.REVIEW_URL||'http://127.0.0.1:4175',out=process.env.REVIEW_CAPTURE_DIR||'.cache/batch1-review';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
const page=await browser.newPage({viewport:{width:1440,height:1100},reducedMotion:'reduce'});
const errors=[],external=[],results=[];
page.on('pageerror',error=>errors.push(error.message));
await page.route('**/*',async route=>{
 if(new URL(route.request().url()).origin!==new URL(base).origin){external.push(route.request().url());return route.abort();}
 // Hosted Arena embeds may block third-party cookies. Verify the explicit
 // same-origin review session path rather than relying on localhost cookies.
 const headers=await route.request().allHeaders();delete headers.cookie;
 return route.continue({headers});
});
try{
 await page.goto(base);await page.waitForFunction(()=>document.documentElement.dataset.reviewReady==='a-01',{},{timeout:60000});
 const matrix=await page.evaluate(()=>window.__batch1Review.matrix);
 for(const row of matrix){
  await page.evaluate(()=>delete document.documentElement.dataset.reviewReady);
  await page.selectOption('#scenario',row.reference_state);
  await page.waitForFunction(id=>document.documentElement.dataset.reviewReady===id||document.querySelector('#status').dataset.failed==='true',row.reference_state,{timeout:60000});
  const text=await page.locator('#status').innerText();const ok=await page.locator('#status').getAttribute('data-failed')!=='true';
  results.push({id:row.reference_state,ok,status:text});console.log(ok?'PASS':'FAIL',row.reference_state,text);
  if(['a-01','a-10','a-20','a-39','chats-dark'].includes(row.reference_state))await page.screenshot({path:`${out}/${row.reference_state}.png`,fullPage:true});
 }
 await writeFile(`${out}/results.json`,JSON.stringify({results,errors,external},null,2)+'\n');
 if(results.some(r=>!r.ok)||errors.length||external.length)process.exitCode=1;
}finally{await browser.close();}
