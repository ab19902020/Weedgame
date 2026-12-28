AR.F=TR.F=[];const f=GC.fight28,p=f.p,S=f.S;p.max=1e6;p.hp=1e6;const root=[];S.scene.traverse(m=>{if(/Arms|gun/i.test(m.name)){let r=m;while(r.parent&&r.parent!==S.scene&&r.parent!==S.camera)r=r.parent;if(!root.includes(r))root.push(r)}});
Z8.land(39,14,3,2.6,-1,.26);await Z8.wait(6);const L=[...f.live].filter(q=>q.st!=='fall').slice(0,6),D=S.D,put=(q,u,v,st)=>{const a=f.at(39,u,v);q.x=a[0];q.y=a[1];q.z=a[2];q.yaw=Math.atan2(p.x-a[0],p.z-a[2]);q.st=st};
const sp=[[10.2,1.5],[9.2,-.2],[8.7,2.6],[11.2,-.6]];for(let i=0;i<sp.length&&i<L.length;i++)put(L[i],sp[i][0],sp[i][1],'seek');await Z8.wait(5);
for(const r of root)r.visible=false;const v0=root.map(r=>r.scale.clone());for(const r of root)r.scale.setScalar(1e-4);const y0=S.camera.updateMatrixWorld;
for(const[n,u,v,tu,tv,pi]of[['a',15,3,2.4,-1.4,.24],['b',14,2.4,0,-1.4,.16],['c',14.6,-2.6,0,3.2,.2]]){Z8.land(39,u,v,tu,tv,pi);await Z8.pic(n,2)}
for(let i=0;i<root.length;i++)root[i].scale.copy(v0[i]);window.CV=TR.F.map(x=>x[1]);return JSON.stringify([root.map(r=>r.name||r.type),ERRS.slice(0,3)])
