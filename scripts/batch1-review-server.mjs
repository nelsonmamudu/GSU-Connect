// Explicit local-review entry point. Never imported by the shipped application.
import {readFile} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {createServer} from 'vite';
import {chatsDouble} from '../tests/chats-list-fixture.mjs';
import {seedReferenceRoots,rootsEpoch} from '../tests/prototype-roots-fixture.mjs';
import {seedNotifications,NOTICE_ID,POST_ID} from '../tests/notifications-fixture.mjs';

export async function createBatch1ReviewServer({port=4175,host='0.0.0.0'}={}) {
 const source=await readFile('tests/reference/original-a.html','utf8');
 const corpus=JSON.parse(await readFile('tests/reference/review-corpus.json','utf8'));
 if(createHash('sha256').update(source).digest('hex')!==corpus.sourceSha256) throw Error('Review corpus is stale; run review:corpus with Chromium.');
 const sessions=new Map();
 function seed(fixture){
  const seeded=seedReferenceRoots(fixture.state,corpus);
  seedNotifications(fixture.state,corpus.notifications,rootsEpoch);
  // Source uses short illustrative IDs; deep links require UUIDs. Re-key only
  // the synthetic destinations, preserving source text and real link parsing.
  if(fixture.state.tableRows.announcements[0])fixture.state.tableRows.announcements[0].id=NOTICE_ID;
  if(fixture.state.tableRows.confessions[0])fixture.state.tableRows.confessions[0].id=POST_ID;
  fixture.state.notificationRows[1].link=`/?chat=${seeded.chatIds.cls200}`;
 }
 function session(req,res){
  let id=req.headers['x-gsu-review-session']||new URL(req.url,'http://review.local').searchParams.get('reviewSession')||(req.headers.cookie||'').match(/(?:^|;\s*)gsu_review=([a-f0-9-]{36})(?:;|$)/)?.[1];
  if(!id||!sessions.has(id)){
   id=randomUUID();const fixture=chatsDouble();fixture.mode='normal';seed(fixture);fixture.reviewId=id;sessions.set(id,fixture);
   if(sessions.size>32)sessions.delete(sessions.keys().next().value);
   res.setHeader('Set-Cookie',`gsu_review=${id}; HttpOnly; SameSite=Lax; Path=/`);
  }
  return sessions.get(id);
 }
 const json=(res,status,value)=>{res.setHeader('Content-Type','application/json');res.writeHead(status).end(JSON.stringify(value));};
 const plugin={name:'batch1-local-review-only',configureServer(vite){vite.middlewares.use(async(req,res,next)=>{
  try{
   const url=new URL(req.url,'http://review.local');
   // Keep browser-facing endpoints same-origin: never expose a sandbox localhost URL.
   res.setHeader('Content-Security-Policy',"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'");
   res.setHeader('Cache-Control','no-store');
   if(url.pathname==='/__review-config')return json(res,200,{sourceSha256:corpus.sourceSha256,epoch:rootsEpoch,synthetic:true,sessionId:session(req,res).reviewId});
   if(url.pathname==='/__review-seed'&&req.method==='POST'){
    const fixture=session(req,res);let raw='';for await(const part of req){raw+=part;if(raw.length>4096)return json(res,413,{error:'Request too large'});}
    const settings=JSON.parse(raw||'{}');if(!['normal','empty','loading','error','offline'].includes(settings.mode))return json(res,400,{error:'Unsupported scenario'});
    const fresh=chatsDouble();Object.assign(fixture.state,fresh.state);seed(fixture);fixture.mode=settings.mode;
    if(settings.mode==='empty'){
     fixture.state.empty=true;fixture.state.profiles=fixture.state.profiles.filter(p=>p.id==='u-me');
     for(const key of Object.keys(fixture.state.tableRows))fixture.state.tableRows[key]=[];
     fixture.state.notificationRows=[];
    }
    return json(res,200,{synthetic:true,mode:fixture.mode});
   }
   if(url.pathname.startsWith('/__review-api/')){
    const fixture=session(req,res);const rewritten=req.url.slice('/__review-api'.length);
    const endpoint=new URL(rewritten,'http://review.local').pathname;
    const workspace=/^\/rest\/v1\/(chats|chat_members|public_profiles|events|confessions|announcements|resources|moments)(?:$|\?)/.test(endpoint);
    if(workspace&&['GET','HEAD'].includes(req.method)){
     if(fixture.mode==='loading')await new Promise(r=>setTimeout(r,3500));
     if(fixture.mode==='error')return json(res,503,{message:'Synthetic review failure. Choose Normal or Retry after recovery.'});
    }
    req.url=rewritten;await fixture.handler(req,res);return;
   }
   if(url.pathname.startsWith('/api/')||url.pathname.startsWith('/__review-media/'))return json(res,503,{message:'Uploads and external services are disabled in this synthetic visual review.'});
   if(url.pathname==='/__prototype'){
    const chrome='<style>#stage{padding:0}.panel,.ctl-toggle,.status,.island,.hind{display:none!important}#phone{width:100vw;height:100dvh;max-height:none;border-radius:0;box-shadow:none}.nav{height:44px;padding:0 14px}.scroll{padding-top:44px}</style>';
    res.setHeader('Content-Type','text/html');return res.end(source.replace('</head>',chrome+'</head>'));
   }
   if(url.pathname==='/'||url.pathname==='/review'){
    session(req,res);res.setHeader('Content-Type','text/html');return res.end(await readFile('scripts/review/batch1.html','utf8'));
   }
   if(url.pathname==='/__app'){
    session(req,res);const bootstrap=`<script>
    (()=>{
     const query=new URLSearchParams(location.search),theme=query.get('theme')==='dark'?'dark':'light';
     // This origin is a disposable synthetic review, never the production host.
     for(const store of [localStorage,sessionStorage])for(const key of Object.keys(store))if(key.startsWith('gsu_')||key.startsWith('sb-'))store.removeItem(key);
     localStorage.setItem('gsu_theme',theme);localStorage.setItem('gsu_text_scale_v1',query.get('xl')==='1'?'1.25':'1');
     // A review opens the app as a student who already finished setup. Without
     // this the first-run "Fill my feed" gate (needsFeedSetup() → gsu:feed-setup)
     // covers the shell, every destination click lands on the gate, and the
     // harness reports "Destination did not become available" after its 25 s.
     localStorage.setItem('gsu:feed-setup',JSON.stringify({done:true,at:new Date(${JSON.stringify(rootsEpoch)}).toISOString(),courses:[],interests:[],hostel:'',connections:[]}));
     const NativeDate=Date,epoch=${JSON.stringify(rootsEpoch)},start=performance.now();
     const now=()=>NativeDate.parse(epoch)+(performance.now()-start);
     window.Date=new Proxy(NativeDate,{construct(t,args){return Reflect.construct(t,args.length?args:[now()]);},apply(){return new NativeDate(now()).toString();},get(t,k){return k==='now'?now:Reflect.get(t,k);}});
     const user={id:'u-me',aud:'authenticated',role:'authenticated',email:'amina.musa@gsu.edu.ng',email_confirmed_at:new Date().toISOString(),app_metadata:{provider:'email'},user_metadata:{},identities:[],created_at:new Date().toISOString()};
     localStorage.setItem('sb-'+location.hostname.split('.')[0]+'-auth-token',JSON.stringify({access_token:'local-access-token',refresh_token:'local-refresh-token',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user}));
     const request=window.fetch.bind(window);window.__reviewOffline=false;
     // Explicit same-origin review identifier also works when the Arena iframe
     // cannot use third-party cookies. It never leaves the synthetic API host.
     const reviewSession=query.get('reviewSession');
     window.fetch=(input,options)=>{
      if(window.__reviewOffline)return Promise.reject(new TypeError('Synthetic offline review'));
      const url=new URL(input instanceof Request?input.url:String(input),location.href);
      if(reviewSession&&url.origin===location.origin&&url.pathname.startsWith('/__review-api/')){
       const headers=new Headers(options?.headers||(input instanceof Request?input.headers:undefined));
       headers.set('X-GSU-Review-Session',reviewSession);return request(input,{...options,headers});
      }
      return request(input,options);
     };
     Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>!window.__reviewOffline});
    })();</script>`;
    const html=(await readFile('index.html','utf8')).replace('<head>','<head>'+bootstrap);
    res.setHeader('Content-Type','text/html');return res.end(await vite.transformIndexHtml('/__app',html));
   }
   next();
  }catch(error){json(res,500,{error:error instanceof Error?error.message:'Review server error'});}
 });}};
 const vite=await createServer({cacheDir:'node_modules/.vite-batch1-review',plugins:[plugin],define:{
  'import.meta.env.VITE_SUPABASE_URL':'(window.location.origin + "/__review-api")',
  'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('synthetic-review-only'),
  'import.meta.env.VITE_MEDIA_BASE_URL':'(window.location.origin + "/__review-media")',
 },server:{host,port,strictPort:true,allowedHosts:true,hmr:false},logLevel:'error'});
 await vite.listen();return vite;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const server=await createBatch1ReviewServer({port:Number(process.env.REVIEW_PORT||4175)});
 console.log(`Batch 1 visual review ready on port ${server.httpServer.address().port}. Synthetic local data only; no production connection.`);
}
