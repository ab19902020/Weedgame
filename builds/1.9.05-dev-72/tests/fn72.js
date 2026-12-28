window.RES=null;const g=GC,S=g.silo72,m=g.brothers.me,O=[];const D=S.D;const W=(l,w,x,z)=>{const a=w*Math.PI/3,c=Math.cos(a),s=Math.sin(a),R=z+25.6;return[-2061.4-(R*c+x*s),33.97-(l-1)*10,-3747-(R*s-x*c)]};
const put=async(l,w,x,z)=>{const q=W(l,w,x,z);m.inside='silo';for(let k=0;k<200;k++){if(!(D.where.r&&D.where.r.l===l&&D.where.r.w===w)||k<6){m.x=q[0];m.y=q[1];m.z=q[2]}MY(1/30,false);if(k%6===0)await PF.wait(2);if(k>12&&D.where.r&&D.where.r.l===l&&!D.jobs.length)break}};
const c0=+(m.cash||0);let n={gun:0,relic:0,page:0,safe:0,spot:0},T=[];
for(const[l,w]of[[1,0],[10,0],[48,0],[46,0],[50,0],[5,0]]){await put(l,w,0,6);const r=D.where.r;for(const it of r.u.items){// stand beside it
 let p=null;for(const[a,b]of[[0,.9],[0,-.9],[.9,0],[-.9,0],[.65,.65],[-.65,-.65],[.65,-.65],[-.65,.65]]){const q=W(l,w,it.x+a,it.z+b);m.x=q[0];m.z=q[2];m.y=q[1];MY(1/30,false);const pr=S.prompt(m);if(pr&&pr.it===it){p=pr;break}}
 if(!p){T.push('no reach '+[l,w,it.k,it.gun||it.kind||it.i]);continue}n[it.k]=(n[it.k]||0)+1;if(it.k==='spot'&&n.spot>8)continue;S.act(p);if(it.k==='page'){const e=document.querySelector('.s72p');if(!e)T.push('no paper');e?.querySelector('button').click();if(document.querySelector('.s72'))T.push('paper stays')}}await PF.wait(2)}
O.push(['found',n,'cash+',(+(m.cash||0)-c0)|0,T]);
// lift
S.panel();const b=document.querySelectorAll('.s72l button[data-k=go]');O.push(['lift buttons',b.length]);b[29].click();for(let i=0;i<60;i++){MY(1/30,false);if(i%5===0)await PF.wait(12)}O.push(['lift to 30',D.level,(m.y-33.97).toFixed(1),D.where.k]);
// a shot
const o={x:m.x,y:m.y+1.5,z:m.z},d={x:.6,y:.1,z:.79};const h=S.shot(o,d,80);O.push(['shot',h&&[h.kind,h.t.toFixed(2),h.n.toArray().map(v=>+v.toFixed(2))]]);
O.push(['mark',S.mapMark()]);O.push(['save',JSON.stringify(m.silo72).slice(0,220)]);O.push(['saved',(()=>{try{const s=g.save;const j=JSON.stringify(s.pack?.()||s.collect?.()||s.last||'');return j.includes('silo72')}catch(e){return e.message}})()]);
window.RES=JSON.stringify(O);return window.RES;
