// closest flower troughs and shrubs near AT, photographed from the street side
for(let i=0;i<6;i++){await TR.go(AT[0],AT[1],6000);if([...GC.tiles.tiles.values()].some(t=>t.structMesh&&t.ix===Math.floor(AT[0]/256)&&t.iz===Math.floor(AT[1]/256)))break}TR.hour(14);AR.F=TR.F=[];TR.S=1;TR.scale(1);const out=[],pt=[];
for(const t of GC.tiles.tiles.values?GC.tiles.tiles.values():Object.values(GC.tiles.tiles)){const m=t.structMesh;if(!m)continue;const G=m.geometry,P=G.attributes.position,S=G.attributes.surf,I=G.index;const gp=t.group.position,e={12:gp.x,13:gp.y,14:gp.z},c=I?I.count:P.count;for(let i=0;i<c;i+=3){const a=I?I.getX(i):i,k=Math.round(S.getX(a));if(k<19||k>21)continue;const x=P.getX(a)+e[12],y=P.getY(a)+e[13],z=P.getZ(a)+e[14];if(pt.some(q=>Math.hypot(q[0]-x,q[2]-z)<3))continue;pt.push([x,y,z])}}
pt.sort((a,b)=>Math.hypot(a[0]-AT[0],a[2]-AT[1])-Math.hypot(b[0]-AT[0],b[2]-AT[1]));out.push(pt.length);
for(const p of pt.slice(0,NP||3)){await TR.go(p[0]+2,p[2]+2,2500);let b=null;for(let i=0;i<16;i++){const a=i/16*6.283,x=p[0]+Math.cos(a)*2.6,z=p[2]+Math.sin(a)*2.6;let f=0;for(let r=.5;r<3.4;r+=.4)if(GC.peds.bodyOK?.(p[0]+Math.cos(a)*r,p[2]+Math.sin(a)*r,.3)!==false)f++;if(!b||f>b[0])b=[f,x,z]}
 for(const q of[...(GC.peds.list||[])])if(Math.hypot(q.x-p[0],q.z-p[2])<6)q.x+=9999;
 TR.cam=()=>({e:[b[1],p[1]+1.1,b[2]],a:[p[0],p[1],p[2]],fov:45});for(let j=0;j<3;j++){MY(1/60,false);await PF.wait(20)}await TR.pic('trough'+p.map(v=>v.toFixed(0)),1);out.push(p.map(v=>+v.toFixed(1)))}
TR.cam=null;return JSON.stringify(out)
