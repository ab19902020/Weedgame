// serve WWW with window.GC exposed; keep one page open; POST js to /eval (async fn body), /shot?name=
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const WWW=process.argv[2],PORT=+process.argv[3],Q=process.argv[4]||'',OUT=process.argv[5];
const T={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.woff2':'font/woff2','.glb':'model/gltf-binary','.wasm':'application/wasm'};
http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(WWW,p);if(!f.startsWith(WWW)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
 let b=fs.readFileSync(f);if(p==='/app.js'){let s=b.toString();const k='var P=await V1t();';if(!s.includes(k))throw Error('hook');s=s.replace(k,k+'window.GC=P;P.T3={Vector3:G,Color:Lt};window.__ev=(c)=>eval(c);');b=Buffer.from(s)}
 r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});r.end(b)}).listen(PORT);
let page,log=[];
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan,WebGPU','--use-vulkan=swiftshader','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
 const c=await b.newContext({viewport:{width:+(process.env.W||960),height:+(process.env.H||432)}});page=await c.newPage();
 page.on('pageerror',e=>log.push('PAGEERR '+e.message+' '+(e.stack||'').split('\n').slice(1,4).join('|')));page.on('console',m=>{if(['error','warning'].includes(m.type()))log.push(m.type()+' '+m.text().slice(0,300))});
 await page.goto(`http://localhost:${PORT}/index.html?${Q}`);})();
http.createServer((q,r)=>{let d='';q.on('data',x=>d+=x);q.on('end',async()=>{const u=new URL(q.url,'http://x');try{
 if(u.pathname==='/log'){r.end(log.join('\n'));log=[];return}
 if(u.pathname==='/reload'){await page.reload();return r.end('ok')}
 if(u.pathname==='/shot'){const f=path.join(OUT,u.searchParams.get('name')+'.jpg');await page.screenshot({path:f,type:'jpeg',quality:88,timeout:180000});return r.end(f)}
 const v=await page.evaluate(`(async()=>{${d}})()`);r.end(typeof v==='string'?v:JSON.stringify(v,null,1)??'undefined')}catch(e){r.end('ERR '+e.message)}})}).listen(PORT+1);
