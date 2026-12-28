const g=GC,A=AR,S=g.shipment,m=g.brothers.me,X=m.x,Z=m.z,y=m.y;await S.loadSoldier();const F=n=>__ev(n),pa=F('para58');F('kit66');
g.peds.list.length=0;const L=A.SL||[['idle','ak',-1],['idle','carbine',.12],['idle','ak',.3],['idle','smg',.56],['idle','carbine',.7],['idle','pistol',-1],['idle','pistol',.55],['idle','shotgun',.4],['walk','ak',-1]];
A.B=L.map(([c,k,r],i)=>{const b=S.makeBody(-1,0x8a6a4a),t={body:b,animAt:-9,x:X+8,y,z:Z-5+i*1.35,heading:Math.PI,id:i,c,k,r};S.play(t,c,0);b.near=99;pa.gun(b,k,g);b.lod58?.forEach((o,j)=>o.visible=j===0);return t});
A.T={x:X-12,y:y+1.2,z:Z-3};
A.so=(n)=>{for(let i=0;i<n;i++){g.time+=1/60;for(const t of A.B){F('pre66')(t);t.body.mixer.update(1/60);t.sx=t.c==='walk'?Math.sin(g.time*0)*0+(t.sx||0):0;const o=t.c==='walk'?(A.wk||0):0;t.body.root.position.set(t.x,t.y,t.z+o);t.body.root.rotation.y=Math.atan2(Math.cos(t.heading),Math.sin(t.heading));const s=F('st66')(t);if(t.r>=0){s.rl=t.r;s.rd=1e9;s.key=t.k}F('sol66')(t,1/60,A.T)}A.wk=(A.wk||0)-1.9/60}};
for(const k of['ak','carbine','smg','pistol','shotgun'])F('kit66')(k);await A.wait(2500);A.so(60);A.wk=0;A.so(30);
return JSON.stringify([A.B.map(t=>[t.k,!!t.body.g58,!!F('ARM66').kit[t.k],!!t.body.mo66]),A.err.slice(0,3)])
