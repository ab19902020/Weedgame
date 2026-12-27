// police car and van from four sides, on a street near AT
const T=GC.traffic,N=T.net,me=GC.brothers.me,out=[];await TR.go(AT[0],AT[1],9000);TR.hour(14);
AR.F=TR.F=[];TR.S=1;TR.scale(1);
const q=N.nearest(AT[0],AT[1],120,e=>N.flags[e]&16);const h=q.e*2;
for(const c of [...T.list])if(Math.hypot(c.x-q.x,c.z-q.z)<40)T.remove(c);
for(const p of [...(GC.peds.list||[])])if(Math.hypot(p.x-q.x,p.z-q.z)<9)p.x+=9999;
for(const m of MODELS){let c;try{c=T.spawnAt(h,Math.max(9,q.s),{kind:'police',model:m,v:0})}catch(e){out.push(m+' '+e.message);continue}
 if(!c){out.push(m+' none');continue}c.v=c.speed=0;c._fade=1;c.fade=1;const f=[Math.cos(c.heading),Math.sin(c.heading)],r=[-f[1],f[0]];
 const X=c.x,Z=c.z,Y=c.y,Hd=c.heading;let i=0;
 for(const[a,b,u,t]of [[5.2,3.2,1.5,.75],[.2,5.6,1.4,.8],[-5.2,3.4,1.5,.75],[4.6,0,1.1,.7]]){const k=m==='policevan'?1.25:1;TR.cam=()=>({e:[X+f[0]*a*k+r[0]*b*k,Y+u*k,Z+f[1]*a*k+r[1]*b*k],a:[X,Y+t*k,Z],fov:50});for(let j=0;j<2;j++){MY(1/60,false);c.v=0;c._fade=1;c.x=X;c.z=Z;c.heading=Hd;await PF.wait(15)}await TR.pic(m+i++,1)}
 out.push([m,c.model,X|0,Z|0]);T.remove(c)}
TR.cam=null;return JSON.stringify(out)
