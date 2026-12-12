// Documentation host for the exact archive. Nonvisual observation/fresh-instance
// fixture hooks and DOM attributes are injected; disk sources remain unchanged.
import path from 'node:path';import{readFile}from'node:fs/promises';import{createRequire}from'node:module';import{pathToFileURL}from'node:url';
const root=path.resolve(process.env.SIMULATION_SOURCE||'qa-tour/simulation-source');const require=createRequire(path.join(root,'package.json'));
const load=async name=>import(pathToFileURL(require.resolve(name)).href);
const {createServer}=await load('vite');const react=(await load('@vitejs/plugin-react')).default;const tailwind=(await load('@tailwindcss/vite')).default;
let b=await readFile(path.join(root,'src/assets/original-b.html'),'utf8');
function replaceOnce(s,from,to){if(s.split(from).length!==2)throw Error('Observation hook source mismatch: '+from.slice(0,80));return s.replace(from,to);}
b=replaceOnce(b,'return n.jsx(kx.Provider,{value:wt','window.__simTour={kind:"b",app:wt,entered:h,enter:b,stack:p,sheet:G,tab:x,feed:Y,whispers:J,moments:Ae,registry:{people:Oe,chats:Yi,listings:jx}};return n.jsx(kx.Provider,{value:wt');
// Fixture reset remounts the original phone component, clearing all local hooks
// and timers. It does not change any user-facing handler or implement behavior.
b=replaceOnce(b,'T=z=>b(G=>({to:z,n:G.n+1}));return n.jsxs("div",{className:O(f&&"dark"','T=z=>b(G=>({to:z,n:G.n+1}));const[__tourKey,__tourSetKey]=H.useState(0);window.__tourReset=()=>{c(false);b({to:"welcome",n:0});u("prototype");__tourSetKey(v=>v+1)};return n.jsxs("div",{className:O(f&&"dark"');
b=replaceOnce(b,'n.jsx(By,{dark:f,toggleDark:p,jump:h,onNote:m})','n.jsx(By,{dark:f,toggleDark:p,jump:h,onNote:m},__tourKey)');
b=replaceOnce(b,'className:O("relative mx-auto shrink-0','"data-tour-phone":"b",className:O("relative mx-auto shrink-0');
b=replaceOnce(b,'className:O("absolute inset-0 z-30 bg-bg','"data-tour-layer":"page","data-tour-route":Q.type,className:O("absolute inset-0 z-30 bg-bg');
b=replaceOnce(b,'className:O("absolute inset-0 transition-opacity duration-300"','"data-tour-layer":"root","data-tour-tab":Q.id,className:O("absolute inset-0 transition-opacity duration-300"');
const observer={name:'simulation-observation-hooks',enforce:'pre',configureServer(server){server.middlewares.use(async(req,res,next)=>{
 const url=req.url?.split('?')[0];
 if(url==='/original-b'){res.setHeader('Content-Type','text/html');res.end(b);}
 else if(url==='/refined'){res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml('/refined','<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body><div id="root"></div><script type="module" src="/refined-entry.js"></script></body></html>'));}
 else if(url==='/refined-entry.js'){res.setHeader('Content-Type','application/javascript');res.end(`import React from '/node_modules/.vite/deps/react.js';import ReactDOM from'/node_modules/.vite/deps/react-dom_client.js';const{createRoot}=ReactDOM;import{Phone}from'/src/proto/Phone.tsx';import'/src/index.css';function Host(){const[device,setDevice]=React.useState('iphone');const[resetKey,setResetKey]=React.useState(0);window.__tourSetDevice=setDevice;window.__tourReset=()=>{setDevice('iphone');setResetKey(x=>x+1)};return React.createElement(React.StrictMode,null,React.createElement(Phone,{device,setDevice,resetKey}));}createRoot(document.getElementById('root')).render(React.createElement(Host));`);}
 else next();
 });},transform(code,id){
 if(id.endsWith('/src/proto/store.tsx'))return replaceOnce(code,'return <Ctx.Provider value={value}>','(window as any).__simTour={kind:"refined",app:value,stack:value.stack,sheet:value.sheet,tab:value.tab};return <Ctx.Provider value={value}>');
 if(id.endsWith('/src/proto/Phone.tsx')){
  code=replaceOnce(code,'function Switchboard(', '(window as any).__simRefAtlas=ATLAS;\nfunction Switchboard(');
  code=replaceOnce(code,'<div key={tab} className="a-fade absolute inset-0">','<div key={tab} data-tour-layer="root" className="a-fade absolute inset-0">');
  return replaceOnce(code,'<div key={l.key} className=', '<div key={l.key} data-tour-layer="page" data-tour-route={l.id} className=');
 }
 if(id.endsWith('/src/proto/overlays.tsx')){
  for(const [z,name]of [[80,'menu'],[95,'alert'],[70,'sheet']])code=replaceOnce(code,`<div className="absolute inset-0 z-[${z}]`, `<div data-tour-layer="${name}" className="absolute inset-0 z-[${z}]`);
  return replaceOnce(code,'<div className={`absolute inset-0 z-[75]', '<div data-tour-layer="cover" className={`absolute inset-0 z-[75]');
 }
}};
const server=await createServer({root,configFile:false,plugins:[observer,react(),tailwind()],resolve:{alias:{'@':path.join(root,'src')}},server:{host:'0.0.0.0',port:Number(process.env.SIMULATION_PORT||4190),strictPort:true,allowedHosts:true,hmr:false}});
await server.listen();console.log('Exact archive Refined on / and Original B on /original-b; observation-only hooks active.');
