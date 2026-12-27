// pictures of a motocross or karting venue: ID, KIND ('mx'|'kart'), SHOTS [[name,[lx,h,lz],[lx,h,lz],fov]] in its own frame
const g=GC,m=g.brothers.me,v=KIND==='mx'?g.motocross.list.find(q=>q.id===ID):g.karting.byId.get(ID),s=v.site,c=Math.cos(s.ang),n=Math.sin(s.ang),w=(a,b)=>[s.x+c*a-n*b,s.z+n*a+c*b];
g.renderer.setAnimationLoop(null);const [px,pz]=w(...(typeof AT==='undefined'?[0,-62]:AT));m.vehicle=null;m.inside=null;g.teleport(px,pz);const t0=performance.now();let q=0;
while(performance.now()-t0<45000){for(let i=0;i<2;i++)MY(1/30,false);await PF.wait(15);const ok=KIND==='mx'?v.ready:!!v.built;if(!g.tiles.pending.size&&ok&&++q>12)break}
AR.clear();const base=KIND==='mx'?v.data.y0:(v.indoor?v.floorY:g.tiles.ground(s.x,s.z));
for(const [nm,e,a,f] of SHOTS){const E=w(e[0],e[2]),A=w(a[0],a[2]);await AR.pic(nm,[E[0],base+e[1],E[1]],[A[0],base+a[1],A[1]],f||50)}
return [ID,Math.round(performance.now()-t0),KIND==='mx'?v.ready:!!v.built,base,g.tiles.pending.size,AR.err.length,AR.err.slice(0,3)];
