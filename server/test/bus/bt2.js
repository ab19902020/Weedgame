const b=GC.fight28,n=b.net63,N=GC.net63,me=N.world.you,W=ms=>new Promise(r=>setTimeout(r,ms)),o=[];b.p.max=b.p.hp=9999;
for(let i=0;i<150&&b.live.filter(q=>q.n63!==me&&q.s63).length<4;i++)await W(100);
const fr=b.live.filter(q=>q.n63!==me&&q.s63),x0=fr.map(q=>[q.x,q.z]);await W(1000);
o.push("friends' dead "+fr.map((q,i)=>q.i63+" "+q.kind+" "+q.st+" base "+q.base+" moved "+Math.hypot(q.x-x0[i][0],q.z-x0[i][1]).toFixed(1)+" off "+Math.hypot(q.x-q.s63.x,q.z-q.s63.z).toFixed(2)+" y "+(q.y-b.d.f.y).toFixed(2)).join(" | "));
const q=fr[0],pts=b.pts,k0=b.stat.kills,kl=n.kl,G=GC.T3.Vector3,hit=(q,dm,part)=>b.hurtFoe(q,dm,part,new G(q.x,q.y+1.3,q.z),new G(1,0,0),2,"shot",{pellets:1,key:"beretta"});
hit(q,50,"chest");o.push("after 50: hp here "+q.hp);await W(700);o.push("told "+q.hp+" dead "+q.dead+" pts +"+(b.pts-pts));
hit(q,90,"head");await W(500);o.push("after 90 head: dead "+!!q.dead+" in Q "+n.Q.has(q.i63)+" kills +"+(b.stat.kills-k0)+" kl +"+(n.kl-kl)+" pts +"+(b.pts-pts)+" live "+b.live.includes(q));
o.push(JSON.stringify(BST?.()));return o.join("\n")
