const b=GC.fight28,n=b.net63,N=GC.net63,me=N.world.you,W=ms=>new Promise(r=>setTimeout(r,ms)),o=[],bar=()=>(b.ui.innerText||"").replace(/\n+/g," / ").slice(0,220);
b.p.inv=0;b.p.hp=100;b.hurt(500,{x:b.p.x+1,z:b.p.z});await W(200);n.dn.t=39.8;await W(900);const m=n.mates()[0];
o.push("out "+n.out+" dn "+n.dn+" gun "+b.B.weapon+" at friend "+Math.hypot(b.p.x-m.x,b.p.z-m.z).toFixed(2)+" cam "+GC.camera.position.toArray().map(v=>+v.toFixed(1))+" friend "+[m.x,m.y,m.z].map(v=>v.toFixed(1))+" flags "+n.pos().f+" st "+BST().ph+" pool "+n.pool+" gr "+JSON.stringify(n.gr)+" "+bar());
return o.join("\n")
