// ride: moves along a line at SP m/s for N frames; frame times, shader builds, hitches
const N=GC.renderer._nodes,on=N._createNodeBuilder.bind(N);let b=0,bt=0;const nm={};
N._createNodeBuilder=(t,e)=>{b++;const q=t.object;const k=(q.name||q.type)+'<'+(q.parent?.name||q.parent?.type)+' '+(e.name||e.type.replace('NodeMaterial',''))+e.id+(q.isInstancedMesh?'I':'')+(e.isShadowPassMaterial?'sh':'');nm[k]=(nm[k]||0)+1;return on(t,e)};
const P0=GC.renderer._pipelines,ocr=GC.renderer.backend.createRenderPipeline.bind(GC.renderer.backend);let pl=0;GC.renderer.backend.createRenderPipeline=(...a)=>{pl++;return ocr(...a)};
const m=GC.brothers.me,A=[];const x0=m.x,z0=m.z;
for(let i=0;i<FR;i++){m.x+=DX;m.z+=DZ;m.y=GC.tiles.ground(m.x,m.z)??m.y;const T=performance.now();MY(1/60,true);A.push(performance.now()-T);if(i%8===0)await new Promise(r=>setTimeout(r,2))}
N._createNodeBuilder=on;GC.renderer.backend.createRenderPipeline=ocr;const s=[...A].sort((a,b)=>a-b),q=f=>+s[Math.floor(s.length*f)].toFixed(1);
return JSON.stringify({med:q(.5),p95:q(.95),p99:q(.99),max:q(.9999),over16:A.filter(x=>x>16.7).length,over33:A.filter(x=>x>33).length,frames:A.length,builds:b,pipelines:pl})+'\n'+Object.entries(nm).sort((a,b)=>b[1]-a[1]).slice(0,30).map(a=>a.join(' ×')).join('\n')
