// Documentation-only host: real current app, local synthetic backend, no prod credentials.
import {createServer} from 'vite';
const port=Number(process.env.TOUR_PORT||4180),backend=Number(process.env.MOCK_PORT||54325);
const server=await createServer({
 cacheDir:'node_modules/.vite-interface-tour',
 define:{'import.meta.env.VITE_SUPABASE_URL':'(window.location.origin + "/qa-backend")','import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('synthetic-interface-tour-only')},
 server:{host:'0.0.0.0',port,strictPort:true,allowedHosts:true,hmr:false,proxy:{'/qa-backend':{target:`http://127.0.0.1:${backend}`,changeOrigin:true,rewrite:p=>p.replace(/^\/qa-backend/,'')}}},
});
await server.listen();console.log(`Interface-tour capture host on ${port}; synthetic backend ${backend}.`);
