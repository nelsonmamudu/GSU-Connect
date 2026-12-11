// Rebuild the deterministic, synthetic visual-review corpus from preserved HTML.
import {createServer} from 'node:http';
import {once} from 'node:events';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright-core';
const html=await readFile('tests/reference/original-a.html','utf8');
const server=createServer((_req,res)=>{res.setHeader('Content-Type','text/html');res.end(html);});
server.listen(0,'127.0.0.1');await once(server,'listening');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
 const page=await browser.newPage({serviceWorkers:'block'});
 await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 await page.goto(`http://127.0.0.1:${server.address().port}`);
 const corpus=await page.evaluate(()=>({people:PEOPLE,chats:CHATS,messages:MSGS,notices:NOTICES,posts:POSTS,library:LIB,timetable:TT,events:EVENTS,moments:MOMENTS,notifications:NOTIFS}));
 await writeFile('tests/reference/review-corpus.json',JSON.stringify({sourceSha256:createHash('sha256').update(html).digest('hex'),...corpus},null,2)+'\n');
 console.log('Wrote source-hash-checked synthetic review corpus.');
} finally {await browser.close();server.close();}
