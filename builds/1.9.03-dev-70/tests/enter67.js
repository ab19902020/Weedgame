// every new place: go in, look at the rooms, the people and what can be taken, come out again
const g=GC,I=g.interiors,m=g.brothers.me,out=[];g.renderer.setAnimationLoop(null);{const v=g.brothers.vehicleOf(m);v&&g.traffic.remove(v);m.vehicle=null}m.inside=null;
for(const id of IDS){const s=I.byId.get(id);if(!s){out.push(id+' missing');continue}try{g.wanted.level=0;const d=s.door,h=Math.atan2(-s.ay[1],-s.ay[0]);g.teleport(d.x+Math.cos(h)*2,d.z+Math.sin(h)*2);let t0=performance.now();while((g.tiles.pending.size||performance.now()-t0<300)&&performance.now()-t0<9000){MY(1/30,false);await PF.wait(5)}
 I.enter(s);t0=performance.now();while(!I.at(m)&&performance.now()-t0<6000){MY(1/30,false);await PF.wait(8)}for(let i=0;i<20;i++)MY(1/30,false);const b=I.at(m);if(!b){out.push(id+' '+(s.name||s.kind)+' NOT INSIDE');m.inside=null;continue}
 const P=b.plan,n=I.peopleOf(b).length,G=g.grow,pl=G?.plants?.(b)||b.grow||P.grow,L=P.levels.map(l=>(l.rooms||[]).length+'r');const [lx,ly]=I.toLocal(s,m.x,m.z);
 out.push([id,s.name||s.kind,L.join('+'),'people',n,'items',P.items.length,'plants',P.items.filter(q=>q.type==='weedpot').length,s.kind==='bank'?'vault '+(!!P.levels.some(l=>(l.rooms||[]).some(r=>r.kind==='vault'||r.name==='vault'||r.id==='vault'))):'',P.jewel?'cases '+P.jewel.cases.length:''].join(' '));
 (I.leave||I.exit).call(I,s);for(let i=0;i<12;i++){MY(1/30,false);await PF.wait(4)}if(m.inside){out.push(id+' STILL INSIDE');m.inside=null}}catch(e){out.push(id+' ERR '+e.message+' '+(e.stack||'').split('\n')[1]);m.inside=null}}
return out.concat(AR.err.slice(0,6))
