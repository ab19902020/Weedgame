const P9=GC;P9.renderer.setAnimationLoop(null);AR.F=TR.F=[];TR.S=1;TR.scale(1);window.RES=null;window.NOR=0;window.NOSUB=0;
const S=P9.silo72;const w=S.wheel;
const T0=await PUT(w[0]-3,w[2]);
const m=P9.brothers.me;let t=performance.now(),n=0,T1=T0;
while(!S.topRoom()&&performance.now()-t<40000){S.update(1/30);n++;if(n%8===0)await new Promise(r=>setTimeout(r))}
window.RES={T0,ms:performance.now()-t|0,n,ready:!!S.D?.ready,out:!!S.out,top:!!S.topRoom(),gy:P9.tiles.ground(w[0],w[2]),wheel:w,me:[m.x,m.y,m.z],err:window.S72ERR,found:S.found};return JSON.stringify(window.RES);
