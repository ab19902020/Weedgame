const g=GC,I=g.interiors,s=I.byId.get(8813),d=s.door,h=Math.atan2(-s.ay[1],-s.ay[0]),c=Math.cos(h),n=Math.sin(h),X=d.x+c*7,Z=d.z+n*7;g.renderer.setAnimationLoop(null);g.teleport(X,Z);for(let i=0;i<40;i++){MY(1/30,false);await PF.wait(10)}
const N=I.near.get(8813),M=[];N.group.traverse(m=>m.isInstancedMesh&&M.push(m));AR.clear();const y=s.base,E=[d.x+c*9-n*5,y+2.6,d.z+n*9+c*5],sh=async k=>{g.brothers.me.x=X+c*30;await AR.pic(k,E,[d.x,y+1.9,d.z],62)};
await sh('as is');M.forEach(m=>m.frustumCulled=false);await sh('no cull');
const info=M.map(m=>[m.instanceMatrix.usage,m.instanceMatrix.count,m.instanceMatrix.version,Array.from(m.instanceMatrix.array.slice(0,16)).map(v=>+v.toFixed(2)).join(','),m.layers.mask,m.renderOrder,m.material.constructor.name,m.material.visible,m.geometry.attributes.position.count,m.receiveShadow,m.z62].join(' | '));
for(const m of M){m.count=m.count-1}await sh('count-1');
const B=M[0].material;M[0].material=M[1].material;await sh('basic mat');
return [...info,...AR.err.slice(0,3)]
