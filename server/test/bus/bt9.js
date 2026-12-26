const b=GC.fight28,n=b.net63,N=GC.net63,W=ms=>new Promise(r=>setTimeout(r,ms)),o=[];b.p.max=b.p.hp=9999;for(let i=0;i<60&&n.mine().length<2;i++)await W(100);
o.push("mine "+n.mine().length+" all "+b.live.length+" r "+b.round+" ph "+n.ph+" pool "+n.pool);b.drop8(b.p.x,b.p.y,b.p.z,"gone");const e=b.pows.at(-1);await W(1800);o.push("taken "+!b.pows.includes(e)+" mine "+n.mine().length+" all "+b.live.length+" pts "+b.pts);
b.drop8(b.p.x+4,b.p.y,b.p.z,"twice");await W(300);o.push("lies "+b.pows.map(e=>e.k+e.i63));
b.c.model;b.throw8?.();b.nade?.();return o.join("\n")
