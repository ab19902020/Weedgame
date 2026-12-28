// fl2: flies to window.ALT feet, then window.VV free pictures around the plane: [name, behind m, up m, side m, look ahead m, look down m, fov]
window.RES=null;const F=GC.flight,L=[];const alt=(window.ALT||960)/3.281;const T0=performance.now();let n=0;
while(F.active&&F.agl<alt&&n<2600&&performance.now()-T0<45000){L[0]=Q.fly(.1,Q.up(window.DEG||9));GC.brothers.me.hp=100;MY(1/30,false);if(++n%4===0)await PF.wait(10)}
for(let i=0;i<9;i++)MY(1/30,false);L.push('flown '+(performance.now()-T0|0));const S=F.st,p=S.p,q=S.q;const fw=new p.constructor(1,0,0).applyQuaternion(q);const h=Math.hypot(fw.x,fw.z),X=fw.x/h,Z8=fw.z/h;L.push([p.x|0,p.y|0,p.z|0,X.toFixed(2),Z8.toFixed(2),GC.tiles.airFade].join());
let first=1;for(const[nm,b,u,s,a,d,f]of window.VF){const e=[p.x-X*b-Z8*s,p.y+u,p.z-Z8*b+X*s],t=[p.x+X*a,p.y-d,p.z+Z8*a];TR.cam=()=>({e,a:t,fov:f});if(first){first=0;await TR.pic('zz0',1)}await TR.pic(nm,1)}
L.push((performance.now()-T0|0)+' ms');window.RES=JSON.stringify(L);return window.RES;
