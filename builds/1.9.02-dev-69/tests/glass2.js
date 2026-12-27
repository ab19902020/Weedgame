const T=GC.traffic;AR.F=TR.F=[];const c=T.list.find(v=>v.hold88);const f=[Math.cos(c.heading),Math.sin(c.heading)];
TR.cam=()=>{c.v=0;c.fade=c._fade=1;return{e:[c.x+f[0]*.2-f[1]*3.4,c.y+1.2,c.z+f[1]*.2+f[0]*3.4],a:[c.x,c.y+.85,c.z],fov:46}};
const q=GC.vehicleRenderer.cars92.P.sports,m=q.m.material,go=async n=>{m.needsUpdate=true;for(let i=0;i<9;i++){MY(1/30,false);await PF.wait(30)}await TR.pic(n,2)};
const pn=m.positionNode,on=m.opacityNode,cn=m.colorNode,k=m.maskNode,em=m.emissiveNode;const LOG=[];const oe=console.error,ow=console.warn;console.error=(...a)=>{LOG.push(String(a[0]).slice(0,300));oe(...a)};console.warn=(...a)=>{LOG.push(String(a[0]).slice(0,300));ow(...a)};
m.positionNode=null;m.opacityNode=null;m.maskNode=null;m.colorNode=null;m.emissiveNode=null;m.color.set(0xff0000);await go("plain red");m.positionNode=pn;m.opacityNode=on;m.maskNode=k;m.colorNode=cn;m.emissiveNode=em;await go("all back");
m.transparent=true;m.depthWrite=false;m.positionNode=pn;m.opacityNode=on;m.maskNode=k;m.needsUpdate=true;
const a=q.m.instanceMatrix.array;TR.cam=null;return [LOG,q.m.parent===GC.vehicleRenderer.wheels.parent,q.m.parent.type,q.m.parent.visible,Array.from(a.slice(0,16)),q.m.instanceMatrix.count,q.m.renderOrder,[c.x,c.y,c.z],Array.from(q.m.geometry.attributes.position.array.slice(0,9)),q.m.geometry.attributes.position.count]
