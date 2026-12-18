function sweep64(sys,{v,x,z,speed}){
 const c=Math.cos(v.heading),s=Math.sin(v.heading),dt=Math.min(.12,sys.G.dt||1/60);
 let dx=x-v.oldX64,dz=z-v.oldZ64;
 v.oldX64=x;v.oldZ64=z;
 if(!(speed>=1.5)||v.hidden||v.dead)return;
 const travel=Math.hypot(dx,dz);
 if(!(travel>.001&&travel<Math.min(14,1+speed*.15))){
  const d=Math.sign(v.sp||1)*speed*dt;dx=d*c;dz=d*s
 }
 const L=v.def.L*.5+.29,W=v.def.W*.5+.29,F=dx*c+dz*s,R=dz*c-dx*s,range=L+W+Math.abs(F)+Math.abs(R);
 for(const a of sys.list){
  const X=a.x-x,Z=a.z-z;
  if(Math.abs(X)>range||Math.abs(Z)>range||a.dead||a.gone||a.carried||a.mode==="inCar"||a.vehicle||a.fallT>0||a.cool64>0||a.y-v.y>1.05||v.y-a.y>(a.crawling?.45:1.52))continue;
  const f=X*c+Z*s,r=Z*c-X*s;
  let lo=0,hi=1;
  if(Math.abs(F)<1e-6){if(Math.abs(f)>L)continue}
  else{const m=-f/F,d=L/Math.abs(F);lo=Math.max(lo,m-d);hi=Math.min(hi,m+d)}
  if(Math.abs(R)<1e-6){if(Math.abs(r)>W)continue}
  else{const m=-r/R,d=W/Math.abs(R);lo=Math.max(lo,m-d);hi=Math.min(hi,m+d)}
  if(lo>hi)continue;
  const side=Math.max(-1,Math.min(1,(r+hi*R)/W)),yaw=Math.atan2(dz,dx)+side*Math.sign(F||1)*.51;
  if(a.infected){
   if(!v.player)continue;
   a.cool64=.5;
   sys.hurt(a,yaw,"down",speed>=6?Math.max(999,a.hp):speed*5,{by:"player",how:"car",speed,push:Math.min(3,speed*.23)});
   if(a.dead||speed>=3)sys.G.audio?.play?.("punch",a.x,a.y+.5,a.z,Math.min(.9,speed*.07));
   continue
  }
  const fatal=speed>=16&&!!v.player;
  if(fatal)sys.hurt(a,yaw,"down",1e3,{lethal:true,push:1.4,by:"player",how:"car"});
  else sys.strike(a,yaw,speed>=3?Math.max(4.6,speed):speed);
  if(a.impact){
   const vel=Math.min(6.8,speed*.52);
   Object.assign(a.impact,{car64:true,vx:vel*Math.cos(yaw),vz:vel*Math.sin(yaw)});
   if(a.react&&fatal)Object.assign(a.react,{style:"crumple",t:.19,back:1,fallTurn:0})
  }
  sys.G.events.emit("pedHit",{p:a,v,speed,fatal});sys.disturb(a.x,a.z,35,"hit")
 }
}
function infected64(a,i){
 const l=a.look;
 a.limp64=i%2?1:-1;a.beat64=.89+(i*7%13)*.018;
 l.skin=[0x959980,0x747461,0xaba48f,0x726655,0x928578,0x666958,0xa2a48c][i%7];
 l.stoop=true;l.top2=i%2?0x562522:0x392121;delete l._acc;
 if(a.boss35||a.bloater35||a.caller29||a.sprinter29)return;
 l.top=[0x594040,0x68716b,0x35465a,0x76664a,0x403d42,0x68545b,0x4a5848,0x887e73][i%8];
 l.legs=[0x252526,0x343a45,0x40382f,0x3e443b,0x353135][i%5];
 l.h*=.94+(i%7)*.019;l.hood=i%9===4;l.cap=i%11===1&&!l.hood
}
function stagger64(a,dt,g){
 if(a.cool64>0)a.cool64-=dt;
 if(a.lostLimbs&12&&!a.dead)a.crawling=true;
 if(a.dead)a.fall=Math.min(.999,((a.fallAge+dt)/(a.car64?.31:.5))**2);
 if(!a.slide64||a.split64)return;
 const decay=Math.exp(-5*dt),d=a.slide64*(1-decay)/5;
 const x=a.x+Math.cos(a.dir)*d,z=a.z+Math.sin(a.dir)*d,y=g.tiles.ground(x,z,a.y);
 if(y!=null&&Math.abs(y-a.y)<.5&&g.tiles.bodyClear(x,z,.25)){
  a.x=x;a.z=z;a.y=y;a.slide64*=decay
 }else a.slide64=0;
 if(a.slide64<.04)a.slide64=0
}
function break64(run,a,meta){
 const fx=run.G.gore,blast=meta.how==="explosion"||meta.how==="bloater";
 if(!fx?.fragments?.length||a.split64||!(blast||a.car64&&meta.speed>=14))return;
 const v=blast?24:Math.min(38,meta.speed),c=Math.cos(a.dir),s=Math.sin(a.dir),h=a.look.h||1;
 const point=new G(),axis=new G(c,.26,s);
 function piece(y,side,w,len,depth,color,forward,lift,spread,spin){
  let index=fx.partIndex%fx.fragments.length;
  fx.fragment(a,point.set(a.x-side*s,a.y+y*h,a.z+side*c),axis,"arm");
  let p=fx.fragments[index];p.scale.set(w,len,depth).multiplyScalar(h);
  p.rotation.y=-a.dir;p.spin=spin;
  p.velocity.set(c*forward-s*spread,lift,s*forward+c*spread);
  fx.parts.setColorAt(index,P$t.set(color));return p
 }
 const top=piece(1.18,0,.17,.33,.235,a.look.top,v*.43,3.8+v*.089,1.35,6);
 const bottom=piece(.76,0,.155,.19,.205,a.look.legs,v*.27,2.15,-1.6,-5);
 function attach(parent,offset,side,w,len,depth,color){
  const p=piece(0,0,w,len,depth,color,0,0,0,0);
  p.bind64={parent,offset:offset*h,side:side*h,gen:parent.gen64}
 }
 attach(top,-.288,0,.14,.064,.165,0x761616);attach(bottom,.145,0,.13,.056,.156,0x691617);
 if(!a.headLost)attach(top,.405,0,.117,.148,.109,a.look.skin);
 for(const sign of [-1,1]){
  if(!(a.lostLimbs&(sign<0?1:2)))piece(1.21,.25*sign,.073,.3,.08,a.look.top,v*.32,4.5+sign,sign*3.1,-sign*8);
  if(!(a.lostLimbs&(sign<0?4:8))){
   if(v>=22&&sign===1)piece(.39,.1,.098,.36,.097,a.look.legs,v*.19,3.6,2.6,7);
   else attach(bottom,-.362,.102*sign,.091,.36,.09,a.look.legs)
  }
 }
 a.split64=true;a.bleeders=null;fx.pool(a.x,a.y+.006,a.z,1.65,9);run.G.haptics?.rumble?.(.5,.3,85)
}
function bound64(p){
 const b=p.bind64,q=b.parent;
 if(q.gen64!==b.gen||q.age>=4.5){p.age=5;return}
 p.rotation.copy(q.rotation);p.position.set(0,b.offset,b.side).applyEuler(q.rotation).add(q.position)
}
