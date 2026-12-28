const T=GC.traffic;AR.F=TR.F=[];TR.S=1;TR.scale(.7);await TR.hour(14);const hit=T.net.nearest(AT[0],AT[1],60,(e)=>(T.net.flags[e]&16));for(const v of [...T.list])T.remove?.(v);const c=T.spawnAt(hit.e*2,hit.s,{kind:"traffic",model:MODEL,v:0});c.hold88=1;c.paint=c.color=0x9a1418;const f=[Math.cos(c.heading),Math.sin(c.heading)];
TR.cam=()=>{c.v=0;c.fade=c._fade=1;return{e:[c.x+f[0]*3.9-f[1]*2.9,c.y+1.1,c.z+f[1]*3.9+f[0]*2.9],a:[c.x+f[0]*.55,c.y+.65,c.z+f[1]*.55],fov:40}};
const LOG=[];const oe=console.error,ow=console.warn;console.error=(...a)=>{LOG.push(String(a[0]).slice(0,400));oe(...a)};console.warn=(...a)=>{LOG.push(String(a[0]).slice(0,400));ow(...a)};
const go=async n=>{for(let i=0;i<8;i++){MY(1/30,false);await PF.wait(30)}await TR.pic(n,2);const q=GC.vehicleRenderer.cars92.P[MODEL];LOG.push(n+" n"+q.m.count+" v"+q.m.visible+" l"+q.m.layers.mask+" tr"+q.m.material.transparent+" "+Array.from(q.m.instanceMatrix.array.slice(0,16)).map(x=>x.toFixed(2)).join(","))};
const q=GC.vehicleRenderer.cars92.P[MODEL],m0=q.m.material;await go("now");
const mk=(o)=>{const m=m0.clone?new m0.constructor():m0;Object.assign(m,o);return m};
q.m.material=mk({transparent:false,depthWrite:true});q.m.material.color.set(0xff00ff);await go("fresh pink opaque");
q.m.material=mk({transparent:true,depthWrite:false,opacity:.6});q.m.material.color.set(0xff00ff);await go("fresh pink .6");
{const m=mk({transparent:true,depthWrite:false,positionNode:m0.positionNode,opacity:.6});m.color.set(0xff00ff);q.m.material=m;await go("pink with dents")}
{const m=mk({transparent:true,depthWrite:false,forceSinglePass:true,maskNode:m0.maskNode,opacity:.6});m.color.set(0xff00ff);q.m.material=m;await go("pink with mask")}
q.m.material=m0;TR.cam=null;return LOG
