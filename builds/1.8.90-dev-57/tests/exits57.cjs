// run the shipped app.js far enough (in Node) to get its real road network + the exact worker init message, and save it
const fs=require('fs'),v8=require('v8'),path=require('path');const WWW=process.argv[2],OUT=process.argv[3];
global.innerWidth=960;global.innerHeight=432;global.window=global;global.self=global;global.addEventListener=()=>{};
const nop=()=>{};const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:()=>({width:12}),createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,getImageData:(a,b,w,h)=>({data:new Uint8ClampedArray((w||1)*(h||1)*4)})},{get:(o,k)=>o[k]??nop});
const elem=()=>new Proxy({style:{},getContext:()=>ctx,addEventListener(){},classList:ctx},{get:(o,k)=>o[k]??nop});
global.document={createElement:elem,createElementNS:elem,getElementById:elem,querySelector:elem,body:elem(),head:elem(),documentElement:elem(),addEventListener(){}};
global.location={href:'http://localhost/',search:'',protocol:'http:'};global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
global.matchMedia=()=>({matches:false,addEventListener(){}});global.Image=class{};
global.fetch=async u=>new Response(fs.readFileSync(path.join(WWW,String(u))));
let s=fs.readFileSync(path.join(WWW,'app.js'),'utf8');
const cut=s.indexOf('var P=await V1t()'),tail=s.indexOf('function garage83');
let src=(s.slice(0,cut)+'\n'+s.slice(tail)).replaceAll('import.meta.url','location.href');
const a=s.indexOf('async function V1t'),n0=s.indexOf('let[',0);
const body=s.slice(s.indexOf('s=await(await fetch("world/manifest.json")).json()',a),s.indexOf('bridges56(d,u,s);',a)+17).replace(/Gl\.set\([^;]*?\);/g,'');
src+=`\nreturn await (async()=>{let ${body}
 const Y=a?new bM({trains:Object.assign(new fM(null).setup(a),{ready:true})}).footprints():[];
 let msg;global.Worker=class{postMessage(m){msg??=m}};
 const src2=UD.prototype;const o=Object.create(UD.prototype);
 const X=[];for(const[n,i]of d.coastExits){const q=[...d.outD.get(n)].concat([...d.inD.get(n)]);X.push([Math.round(d.nodes[n*3]),+d.nodes[n*3+1].toFixed(1),Math.round(d.nodes[n*3+2]),q.map(v=>(d.names[d.name[v>>1]]||'?')+'/'+(d.names[d.ref[v>>1]]||'')+'/'+d.clsName(v>>1)+(d.flags[v>>1]&1?'/1way':'')+'/w'+d.width[v>>1].toFixed(0)).join(' + '),d.outD.get(n).length,d.inD.get(n).length])}const S=(x,z)=>{const q=u.sampleCoast(x,z);return[+q.y.toFixed(1),u.isSea(x,z)?1:0].join(u.isSea(x,z)?'~':'_').replace(/[~_].*/,m=>m[0])};const Pf=[];for(const[x,z0,z1]of[[-6000,-5500,-6100],[-5000,-5500,-6100],[-4300,-5500,-6100],[-3600,-5500,-6100]]){const l=[x];for(let z=z0;z>=z1;z-=40)l.push(S(x,z));Pf.push(l.join(' '))}for(const[z,x0,x1]of[[-5000,-9600,-10200],[-4700,-9600,-10200],[-4000,-9600,-10200],[-3000,-9600,-10200]]){const l=['z',z];for(let x=x0;x>=x1;x-=40)l.push(S(x,z));Pf.push(l.join(' '))}require('fs').writeFileSync('out/exits.json',JSON.stringify([X,Pf]));return {d,Y,a,u,UD,s};})()`;
const AF=Object.getPrototypeOf(async function(){}).constructor;
new AF('require',src)(require).then(({d,Y,a,UD,s:man})=>{
 // the init message, built by the shipped expression itself
 const cs=UD.toString(),i=cs.indexOf('r.postMessage(')+14,j=cs.indexOf('),this.workers.push(r)',i);
 const msg=new Function('s','i','return ('+cs.slice(i,j)+')')(d,{platforms:Y,railLines:(a?.lines||[]).map(t=>({p:t.p,off:t.off}))});
 const names=[];for(let e=0;e<d.nEdges;e++)names.push(d.roadName?d.roadName(e):'');
 fs.writeFileSync(OUT,v8.serialize({msg,names,tiles:man.tiles,nEdges:d.nEdges}));
 console.log('edges',d.nEdges,'tiles',man.tiles.length,'keys',Object.keys(msg).join(' '),(fs.statSync(OUT).size/1e6).toFixed(1)+'MB');process.exit(0)}).catch(e=>{console.log(e.stack.slice(0,900));process.exit(1)});
