// walked in first person, then onto a skateboard and to a boat's helm: is his body shown?
const P=GC,B=P.brothers,me=B.me,b=P.boards,W=ms=>new Promise(r=>setTimeout(r,ms)),out=[];P.renderer.setAnimationLoop(null);TR.cam=null;B.cam.foot=1;
const S=t=>{const a=B.actor[0],r=P.people.rigs.active.get('brother0');out.push([t,B.firstPerson,a.visible,r?.root.visible??null,a.pose,b.mode,!!P.boat.cur])};
for(let i=0;i<4;i++)MY(1/30,false);S('foot');
const it={type:'skate_maple',x:me.x,z:me.z,y:me.y,h:me.heading,vx:0,vz:0,upright:true,pitch:0,roll:0};b.items.push(it);b.cur=it;b.mode='carry';try{b.startSkate()}catch(e){out.push('skate '+e.message)}
for(let i=0;i<8;i++){MY(1/30,i%3===2);await W(40)}S('skate');try{b.putDown?.()}catch{}b.mode=null;b.cur=null;b.items.length=0;b.release?.();
for(let i=0;i<6;i++){MY(1/30,i%3===2);await W(40)}S('foot again');
const bc=P.boat.control,bu=P.boat.update;P.boat.control=()=>true;for(let i=0;i<6;i++){MY(1/30,i%3===2);await W(40)}S('helm (stand-in)');P.boat.control=bc;delete P.boat.control;for(let i=0;i<4;i++)MY(1/30,false);S('ashore');B.cam.foot=0;return out
