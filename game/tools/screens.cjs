#!/usr/bin/env node
// Photographs the game's text screens, each over a real picture of the game.
//   node game/tools/screens.cjs OUT_FOLDER [names…]        W=1170 H=540 node game/tools/screens.cjs out race_won
// Needs: npm i playwright (and its Chromium). No graphics card needed: the 3D world is not drawn, only the page on top of it.
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const G=path.join(__dirname,'..'),WWW=path.join(G,'www'),OUT=path.resolve(process.argv[2]||'screens'),only=process.argv.slice(3),W=+process.env.W||960,H=+process.env.H||443,LIST=require('./screens-list.cjs');
for(const n of only)if(!LIST.some(l=>l[0]===n)){console.error('No screen called '+n+'. There are: '+LIST.map(l=>l[0]).join(' '));process.exit(2)}
const T={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=p.startsWith('/__bg/')?path.join(__dirname,'bg',path.basename(p)):path.join(WWW,p);if(!f.startsWith(G)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
 let b=fs.readFileSync(f);if(p==='/app.js'){const s=b.toString(),k=/var P\s*=\s*await V1t\(\);/;if(!k.test(s))throw Error('app.js: the start line was not found');b=Buffer.from(s.replace(k,m=>m+'window.GC=P;if(P.post){P.post.render=()=>{}};window.ev=c=>eval(c);'))}
 r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});r.end(b)});
(async()=>{await new Promise(ok=>srv.listen(0,ok));fs.mkdirSync(OUT,{recursive:true});
 const b=await chromium.launch({args:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog','--disable-gpu-process-crash-limit','--mute-audio']}),c=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:+process.env.DPR||1}),page=await c.newPage(),bad=[];
 // (the software graphics driver runs out of memory in the big zombie buildings: that says nothing about the game)
 page.on('pageerror',e=>/Instance dropped|mappedAtCreation|device (is|was) lost/i.test(e.message)||bad.push(e.message));
 page.on('console',m=>/^look64/.test(m.text())&&bad.push(m.text()));
 await page.addInitScript(o=>{for(const k in o)localStorage.setItem(k,o[k])},JSON.parse(fs.readFileSync(path.join(__dirname,'test-save.json'),'utf8')));
 await page.addInitScript(()=>{const f=window.GPUQueue?.prototype;if(f)f.submit=()=>{};window.wait=ms=>new Promise(r=>setTimeout(r,ms));window.__fellBack=true});
 await page.goto(`http://localhost:${srv.address().port}/index.html?time=15&weather=clear&quality=low`);
 await page.waitForFunction(()=>window.GC?.hud?.menu&&GC.interiors&&GC.brothers?.me&&GC.arms63&&GC.net63,null,{timeout:180000});
 await page.evaluate(async()=>{for(let i=0;i<200&&GC._needGround;i++)await wait(100);await wait(5000);GC.hud.menu.close?.();document.body.style.background='#20262e center/cover';const s=document.createElement('style');s.textContent='canvas#view,#view canvas{opacity:0!important}#gcLoad,#boot{display:none!important}';document.head.append(s)});
 let fails=0;
 for(const [n,bg,show,hide] of LIST){const want=!only.length||only.includes(n);
  // a screen that builds on the one before it (no closing step there) needs that one opened too
  let need=want;for(let i=LIST.findIndex(l=>l[0]===n);!need&&LIST[i+1]&&!LIST[i][3];i++)need=only.includes(LIST[i+1][0]);if(!need)continue;
  let r='ok';try{await page.evaluate(async([bg,js])=>{document.body.style.backgroundImage=`url(/__bg/${bg}.jpg)`;await(new Function('return(async()=>{'+js+'})()'))();await wait(700)},[bg,show])}catch(e){r='FAILED '+e.message.split('\n')[0];fails++}
  if(want)await page.screenshot({path:path.join(OUT,n+'.jpg'),type:'jpeg',quality:88});
  if(hide)await page.evaluate(js=>new Function('return(async()=>{'+js+'})()')().catch(()=>{}).then(()=>wait(250)),hide);
  if(want)console.log(n.padEnd(20),r)}
 if(bad.length)console.log('Errors on the page:\n '+[...new Set(bad)].slice(0,10).join('\n '));
 await b.close();srv.close();process.exit(fails||bad.length?1:0)})();
