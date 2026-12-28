const T=GC.traffic,me=GC.brothers.me;AR.F=TR.F=[];TR.S=1;TR.scale(.6);const hit=T.net.nearest(AT[0],AT[1],60,(e)=>(T.net.flags[e]&16));for(const v of [...T.list])T.remove?.(v);
const c=T.spawnAt(hit.e*2,hit.s,{kind:"traffic",model:MODEL,v:0});c.hold88=1;const f=[Math.cos(c.heading),Math.sin(c.heading)];
TR.cam=()=>{c.v=0;c.fade=c._fade=1;return{e:[c.x+f[0]*FW-f[1]*SD,c.y+HT,c.z+f[1]*FW+f[0]*SD],a:[c.x+f[0]*AF,c.y+AH,c.z+f[1]*AF],fov:FOV}};
for(let q=0;q<10;q++){MY(1/30,false);await PF.wait(25)}await TR.pic(MODEL+" now",2);
const q=GC.vehicleRenderer.cars92.P[MODEL];const info=q?{vis:q.m.visible,count:q.m.count,parent:!!q.m.parent,layers:q.m.layers.mask,tri:q.m.geometry.index.count/3,mat:q.m.material.type,tr:q.m.material.transparent,op:!!q.m.material.opacityNode,mask:!!q.m.material.maskNode}:'no pane';
if(q){const m=q.m.material,k=m.maskNode;m.maskNode=null;m.needsUpdate=true;for(let i=0;i<8;i++){MY(1/30,false);await PF.wait(30)}await TR.pic(MODEL+" nomask",2);m.maskNode=k;m.needsUpdate=true}
TR.cam=null;return info
