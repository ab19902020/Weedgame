const b=GC.fight28,n=b.net63,N=GC.net63,W=ms=>new Promise(r=>setTimeout(r,ms)),o=[];n.pool=0;const r=b.round;
for(let i=0;i<220&&n.out;i++)await W(100);await W(300);o.push("out "+n.out+" round "+r+"->"+b.round+" ph "+n.ph+" hp "+b.p.hp+" gun "+b.B.weapon+" inv "+b.p.inv.toFixed(1)+" "+JSON.stringify(BST()));return o.join("\n")
