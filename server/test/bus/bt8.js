const b=GC.fight28,n=b.net63,N=GC.net63,W=ms=>new Promise(r=>setTimeout(r,ms)),o=[];await W(300);o.push("pows "+b.pows.map(e=>e.k+":"+e.i63).join());
b.pts=20000;const D=b.dr[Object.keys(b.dr)[1]];b.door(D);await W(80);b.nail(b.d.win[0],false);await W(80);b.rip(b.d.win[2]);await W(80);b.drop8(b.p.x+3,b.p.y,b.p.z,1);await W(100);o.push("my drop "+b.pows.map(e=>e.k+":"+e.i63).join());
const G=GC.T3.Vector3;b.crate.st;o.push("crate "+b.crate.st);return o.join("\n")
