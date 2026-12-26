const b=GC.fight28,n=b.net63,N=GC.net63,me=N.world.you,W=ms=>new Promise(r=>setTimeout(r,ms)),o=[],bar=()=>[...document.querySelectorAll(".w63 *")].map(e=>e.children.length?"":e.textContent).filter(Boolean).join(" / ").slice(0,160);
b.p.max=100;b.p.hp=100;b.p.inv=0;const own=n.mine().length;b.hurt(500,{x:b.p.x+1,z:b.p.z});await W(300);
o.push("down "+!!n.dn+" hp "+b.p.hp+" gone "+b.gone+" own "+own+"->"+n.mine().length+" pos63 clip "+JSON.stringify(n.pos().clip)+" bar "+(document.querySelector(".w63")?.innerText||"").replace(/\n/g," / ").slice(0,200));
await W(1200);window.B3=1;return o.join("\n")
