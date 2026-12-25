// where the walls of a circuit have holes, and why
window.GAPS=(id)=>{const D=__ev('Dress62');const V=GC.racing.events.find(e=>e.id===id);const VV=V.V||V;VV.rm62=null;const d=new D(GC,VV);const n=VV.n,has=[new Uint8Array(n),new Uint8Array(n)];const S=[];const sc=GC.scene.add;GC.scene.add=()=>{};try{for(const z of d.zones){d.build(z);for(const s of z.seg)S.push([s.x,s.z,z.s])}}finally{GC.scene.add=sc}
const g=new Map;for(const q of S){const k=(q[0]>>3)+','+(q[1]>>3);(g.get(k)||g.set(k,[]).get(k)).push(q)}
const out=[];for(const s of[1,-1]){const G=[];for(let i=0;i<n;i++){const e=d.edge(i,s,.45);let ok=false;const a=e[0]>>3,b=e[1]>>3;for(let x=-1;x<=1&&!ok;x++)for(let y=-1;y<=1&&!ok;y++)for(const q of g.get((a+x)+','+(b+y))||[])if(q[2]===s&&(q[0]-e[0])**2+(q[1]-e[1])**2<12){ok=true;break}if(!ok)G.push([i,d.free(e[0],e[1],i,-.3)])}
let r=null;for(const[i,f]of G){if(r&&i-r.b<=1){r.b=i;r.f+=f}else{r&&out.push(r);r={s,a:i,b:i,f:+f}}}r&&out.push(r)}
return id+' '+n+' pts, segs '+S.length+', gaps '+out.length+': '+out.map(r=>(r.s>0?'L':'R')+r.a+'-'+r.b+(r.f?' free'+r.f:'')).join('  ')};return ['gp-manchester','gp-bristol','gp-london','gp-liverpool'].map(GAPS).join('\n')
