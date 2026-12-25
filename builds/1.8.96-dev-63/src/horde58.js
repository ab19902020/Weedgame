// The infected out in the streets (dev-58): the old outbreak still decides where they go and what hurts them; here they
// get the sculpted bodies, their own ways of walking, limbs that come off, loose bodies and voices.
const HG58={stray:[["walk",.97],["drunk",.83],["limp",.83],["drunk3",.71],["old",.34]],patient:[["walk",.97],["drunk",.83]],guard:[["walk",.97],["heavy",1.17]],bloater:[["heavy",1.17]],flayed:[["scuttle",1.28],["run",1.68]],boss:[["heavy",1.17]],suit:[["walk",.97],["drunk",.83],["limp",.83]],lass:[["walk",.97],["drunk3",.71]],lad:[["walk",.97],["limp",.83],["drunk",.83]],bobby:[["heavy",1.17],["walk",.97]],driver:[["old",.34],["drunk",.83],["walk",.97]]},
 HV58={stray:["groan",.75],patient:["groan",.8],guard:["groan",.8],bloater:["gurgle",.9],flayed:["chitter",.8],boss:["roar",.9],suit:["groan",.8],lass:["groan",.75],lad:["groan",.8],bobby:["groan",.85],driver:["groan",.75]},
 // who is loaded for the streets: fewer bodies on the lowest setting
 HK59=g=>g.budget?.name==="low"||globalThis.lite58?["stray","lass","lad","bobby","flayed","bloater","boss"]:["stray","suit","lass","lad","bobby","driver","flayed","bloater","boss"];
const g59time=g=>g.outbreak?.time||0,Z8up=(Z,q)=>Z.set(q,"up3",1.15,.01);
class Horde58{
 constructor(g){this.g=g;this.dead=[];this.map=new Map;this.ground=new Map;this.wall=new Map;this.say=0;this.O=[0,0,0];this.t=0;
  const T=g.tiles,q=(M,x,w,f)=>{const k=Math.round(x*4)*1048576+Math.round(w*4);let v=M.get(k);if(v===undefined){if(M.size>6000)M.clear();M.set(k,v=f(Math.round(x*4)/4,Math.round(w*4)/4))}return v};
  this.floor=(x,w,y)=>q(this.ground,x,w,(a,b)=>T.ground(a,b,y)??y-1)??0;
  this.push=(p,r)=>{const c=(x,w)=>q(this.wall,x,w,(a,b)=>T.bodyClear(a,b,.16));if(c(p[0],p[2]))return false;for(const d of[.25,.5])for(let i=0;i<8;i++){const a=i*.7854,x=p[0]+Math.cos(a)*d,w=p[2]+Math.sin(a)*d;if(c(x,w)){p[0]+=(x-p[0])*.3;p[2]+=(w-p[2])*.3;return true}}return false};
  this.Z=new Zed58(g.scene,{kinds:HK59(g),floor:this.floor,push:this.push,shadows:true,O:this.O,pad:1.2,rag61:(z8,dt,r)=>{const c=crash61(g);return c?c.zed(z8,dt,r):false}});this.Z.group.name="street infected";this.snd=new Snd58(g,true)}
 kind(p){const K=this.Z.env.kinds,h=(...L)=>L.find(k=>K.includes(k))||"stray",r=Math.random();if(p.kind59)return h(p.kind59);return p.boss35?"boss":p.bloater35?"bloater":p.sprinter29?"flayed":p.caller29?h("lass"):p.type===2?h("bobby"):p.type===1?r<.45?"flayed":r<.75?h("lass"):h("lad"):r<.3?"stray":r<.5?h("suit"):r<.68?h("lad"):r<.86?h("lass"):h("driver")}
 body(p){const k=this.kind(p),z8=this.Z.spawn(k,p.x,p.y,p.z,Math.PI/2-p.heading,{scale:k==="boss"?1.3:(k==="bobby"?1.05:.95)*(p.boss35?1:Math.max(.94,Math.min(1.08,p.look?.h||1))),...(p.dye59?{dye:p.dye59}:{})});if(!z8)return null;if(p.kind59)z8.blood=.75;const G8=HG58[k],r=Math.random();z8.gait=G8[Math.floor(r*G8.length)];z8.hp0=p.hp;z8.sw=0;z8.y0=p.y;if(p.rise59){z8.up59=0;Z8up(this.Z,z8)}z8.next=1+r*6;z8.heat=-.05-r*.1;p.z58=z8;this.map.set(p,z8);return z8}
 clear(){for(const z8 of[...this.map.values(),...this.dead])this.Z.remove(z8);this.map.clear();this.dead.length=0;this.Z.loose.forEach(p=>this.Z.free.push(p.row));this.Z.loose.length=0}
 frame(dt){const g=this.g,Z=this.Z;if(!Z.ready)return;const me=g.brothers.me,L=g.peds.list,cam=g.camera,c=cam.position;this.t+=dt;
  if(Math.hypot(c.x-this.O[0],c.z-this.O[2])>300){this.O[0]=Math.round(c.x);this.O[1]=Math.round(c.y);this.O[2]=Math.round(c.z);Z.group.position.set(...this.O);Z.group.updateMatrixWorld();for(const z8 of Z.list)z8.dirty=true}
  // one of each stands far underground for a moment, so that its shader is ready before the first of them walks up
  if(!this.warm60){this.warm60=Z.kinds.map(k=>Z.spawn(k,c.x,c.y-60,c.z,0)).filter(Boolean);for(const z8 of this.warm60)z8.skip=true}else if(this.warm60.length&&(this.w60=(this.w60||0)+1)>4){for(const z8 of this.warm60)Z.remove(z8);this.warm60.length=0}
  for(const p of L)if(p.infected){let z8=p.z58;if(!z8||!Z.list.includes(z8)){z8=p.dead?null:this.body(p);if(!z8)continue}z8.mark=this.t;p.dead?this.fell(p,z8,dt):this.live(p,z8,me,dt)}
  for(const[p,z8]of this.map)if(z8.mark!==this.t){this.map.delete(p);if(z8.rag&&!z8.gone)this.dead.push(z8);else Z.remove(z8)}
  // the fallen lie a while, then sink away unseen or slowly
  for(let i=this.dead.length;i--;){const z8=this.dead[i];z8.old=(z8.old||0)+dt;const over=this.dead.length>14&&i===0||z8.old>26;if(over&&(!z8.seen||z8.sunk>.9)){Z.remove(z8);this.dead.splice(i,1)}else if(over){z8.rag.on=false;z8.sunk=(z8.sunk||0)+dt*.4;z8.y-=dt*.4;z8.dirty=true}}
  Z.step(dt,cam);this.snd.n>0&&0}
 live(p,z8,me,dt){const Z=this.Z,d=Math.hypot(me.x-p.x,me.z-p.z);z8.x=p.x;z8.z=p.z;z8.y0+=(p.y-z8.y0)*Math.min(1,dt*10);z8.y=z8.y0;const w=Math.PI/2-p.heading,e=Math.atan2(Math.sin(w-z8.yaw),Math.cos(w-z8.yaw));z8.yaw+=e*Math.min(1,dt*7);
  const N=g59time(this.g);z8.lean8??=z8.lean;
  if(p.rise59>N){z8.go=0;z8.look=null;z8.spd=0;return}
  if(p.eat59>N){z8.go=0;z8.spd=0;const b=p.meal59;z8.look=b?[b.x,b.y+.1,b.z]:null;Z.set(z8,"crawl",.42,.35);z8.blood=Math.min(1,z8.blood+dt*.35);z8.hp0=Math.min(z8.hp0,p.hp);if(Math.random()<dt*.5)this.voice(z8,"snarl",.6);return}
  const m9=p.prey59&&!p.prey59.dead?p.prey59:null;
  z8.look=m9?[m9.x,m9.y+1.45,m9.z]:d<16?[me.x,me.y+1.5,me.z]:null;const v=p.stun>0?0:p.gaitSpeed||0;z8.spd=(z8.spd??v)+(v-(z8.spd??v))*Math.min(1,dt*6);const s=z8.spd/z8.k;z8.go=s>.1?1:0;
  this.limbs(p,z8);
  if(p.crawling){if(z8.base!=="crawl"&&!z8.act)Z.play(z8,"down",{rate:1.6,out:.3});Z.set(z8,"crawl",Math.max(.2,s/.48),.4)}
  else if(s<.12)Z.set(z8,"sway",1,.3);
  else if(z8.kind==="boss"&&s>2.3)Z.set(z8,"charge",s/1.62*.8,.25);
  else if(z8.kind==="flayed"&&s>1.2)Z.set(z8,"scuttle",Math.min(2.6,s/1.7),.2);
  else if(s>3)Z.set(z8,"sprint",s/2.83,.25);else if(s>2.05)Z.set(z8,"run",s/1.68*.9,.25);
  else{const[n,q]=z8.gait;const k=s/q>2.4?["walk",.97]:z8.gait;Z.set(z8,k[0],Math.min(2.3,s/k[1]),.3)}
  // it strikes: the old rules land the blow .48 s after the start
  if((p.swipe||0)>z8.sw+.05){const h=z8.kind;Z.play(z8,h==="boss"?(Math.random()<.5?"slam":"swing"):h==="bobby"?"swing":h==="flayed"?"swipeR":["swipeL","swipeR","grab"][Math.floor(Math.random()*3)],{rate:h==="boss"?1.15:1.05,mask:p.crawling?0:.55,out:.3});this.voice(z8,"snarl",.9)}z8.sw=p.swipe||0;
  if(p.hp<z8.hp0-1){const n=z8.hp0-p.hp,a=p.dir??0;Z.shove(z8,Math.cos(a),Math.sin(a),Math.min(1.5,.35+n*.012),.6);z8.blood=Math.min(1,z8.blood+.16+n*.004);if(n>26&&!p.crawling&&z8.kind!=="boss"&&!z8.act)Z.play(z8,Math.random()<.5?"hit":"gut",{rate:1.35,mask:.4,out:.25});if(this.snd.on)this.snd.play("flesh",p.x,p.y+1,p.z,.6);z8.hp0=p.hp}else z8.hp0=p.hp;
  if(p.alarm29&&!z8.cry){z8.cry=1;Z.play(z8,"roar",{rate:1,mask:.6});this.snd.play("scream",p.x,p.y+1.6,p.z,1.2,1,{ref:6})}
  z8.next-=dt;if(z8.next<0){z8.next=3+Math.random()*7;if(d<26)this.voice(z8,...HV58[z8.kind])}}
 voice(z8,n,v){if(this.t<this.say||!this.snd.on)return;this.say=this.t+.28;const q=(z8.seed%1);this.snd.play(n,z8.x,z8.y+1.6*z8.k,z8.z,v,z8.kind==="boss"?.8:.9+q*.22,{ref:3.2})}
 limbs(p,z8,f=3){const Z=this.Z,a=p.dir??0,d=[Math.cos(a),0,Math.sin(a)],b=p.lostLimbs||0;if(b!==(z8.bits||0)){for(const[m,n]of[[1,"foreL"],[2,"foreR"],[4,"shinL"],[8,"shinR"]])if(b&m&&!((z8.bits||0)&m))Z.cut(z8,n,d,f);z8.bits=b;this.snd.play("crack",p.x,p.y+1,p.z,.8)}
  if(p.headLost&&!z8.cuts.has("head")){Z.cut(z8,"head",null,0);z8.blood=1;this.snd.play("pop",p.x,p.y+1.6,p.z,.8)}}
 fell(p,z8,dt){const Z=this.Z;if(z8.rag){this.limbs(p,z8,4);return}const a=p.dir??0,hard=!!p.car61,v=hard?[Math.cos(a)*.7,.2,Math.sin(a)*.7]:[Math.cos(a)*1.3,.5,Math.sin(a)*1.3],how=p.how58;z8.x=p.x;z8.z=p.z;z8.y=z8.y0=p.y;
  if(how==="explosion"||how==="bloater"){for(const n of["foreL","shinR","foreR","shinL","armL"])if(Math.random()<.5)Z.cut(z8,n,[Math.cos(a),.4,Math.sin(a)],5+Math.random()*3);v[0]*=2.6;v[1]=3.4;v[2]*=2.6;z8.blood=1}
  this.limbs(p,z8,4);
  if(z8.kind==="bloater"){for(const n of["head","armL","armR","legL","legR"])Z.cut(z8,n,[Math.random()-.5,.5,Math.random()-.5],5);z8.gone=true;z8.hidden=true;this.snd.play("burst",p.x,p.y+1,p.z,1.3,1,{ref:5});z8.rag={P:new Float32Array(45),on:false};return}
  Z.drop(z8,v,{x:p.x,y:p.y+1.2,z:p.z,d:[Math.cos(a),.15,Math.sin(a)],f:hard?.6:2.2,i:1});this.snd.play("die",p.x,p.y+1.2,p.z,z8.cuts.has("head")?0:.85,z8.kind==="boss"?.72:1,{ref:3});this.snd.play("fall",p.x,p.y,p.z,.5)}
}
function horde58(g,dt){try{(g.horde58||=new Horde58(g)).frame(g.phone?.open?0:Math.min(.1,dt))}catch(e){if(!g.horde58x){g.horde58x=1;console.error("street infected",e)}}}
