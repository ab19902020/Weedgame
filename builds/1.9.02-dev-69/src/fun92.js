// ---- racing that is more fun (dev-69) ----
// Perfect starts and style points in every car race; in kart races power-ups, boost pads and drift boosts. All of it is worked out on
// this device, so races with friends stay as they are.
const IT92={can:["SLINGSHOT","M30 6h12v6h6v46H24V12h6zM30 24l-4 14h7l-3 14 13-19h-8l4-9z"],three:["TRIPLE SHOT","M8 16h12v40H8zM26 8h12v48H26zM44 16h12v40H44z"],oil:["DODGY OIL","M34 6c12 18 18 26 18 35a18 17 0 0 1-36 0c0-9 6-17 18-35z"],cone:["TRAFFIC CONE","M28 6h8l14 44h6v8H8v-8h6zM22 26h20M18 39h28"],horn:["AIR HORN","M8 26h12l24-14v40L20 38H8zM50 20c7 6 7 18 0 24"],tyres:["TYRE WALL","M32 6a26 26 0 1 0 .1 0zM32 20a12 12 0 1 1-.1 0z"]};
const icon92=k=>'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="'+IT92[k][1]+'"/></svg>';
let fk92=null;
// the pictures and shapes are made once
function kitFun92(){if(fk92)return fk92;const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");x.fillStyle="#11151b";x.fillRect(0,0,128,128);x.strokeStyle="#b1ff00";x.lineWidth=9;x.strokeRect(9,9,110,110);x.fillStyle="#b1ff00";x.font="italic 900 58px Arial, sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText("RG",61,68);const t=new Ae(c);t.colorSpace=ie;t.anisotropy=4;
 const box=new vt({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.55,roughness:.35}),pad=new Qt({transparent:true,depthWrite:false,side:Ot}),u=re(),ar=Dt(u.y.mul(.62).sub(Z.t.mul(1.9)).add(Rt(u.x.sub(.5)).mul(.9)));pad.colorNode=Q(H(.05,.09,.02),H(.62,1.25,.04),V(.5,ar));pad.opacityNode=Q(z(.55),z(.95),V(.5,ar)).mul(K(0,.06,u.x)).mul(K(0,.06,z(1).sub(u.x)));pad.polygonOffset=true;pad.polygonOffsetFactor=-3;pad.polygonOffsetUnits=-3;
 const oil=new vt({color:0x07070a,roughness:.06,metalness:.35,transparent:true,depthWrite:false});oil.polygonOffset=true;oil.polygonOffsetFactor=-3;oil.polygonOffsetUnits=-3;const og=new Yi(.72,20);og.rotateX(-Math.PI/2);{const p=og.attributes.position;for(let i=1;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),r=.82+.12*Math.sin(a*3+1)+.09*Math.sin(a*5);p.setX(i,p.getX(i)*r);p.setZ(i,p.getZ(i)*r)}}
 // a cone: orange with two white bands on a black foot
 const L=[[.001,.56],[.035,.56],[.055,.46],[.056,.46],[.085,.36],[.086,.36],[.118,.24],[.119,.24],[.15,.05],[.151,.05],[.24,.045],[.24,0]],cg=new yl(L.map(p=>new Ut(p[0],p[1])),14),cp=cg.attributes.position,cc=new Float32Array(cp.count*3);for(let i=0;i<cp.count;i++){const y=cp.getY(i),r=Math.hypot(cp.getX(i),cp.getZ(i)),w=y>.355&&y<.465||y>.235&&y<.245,b=r>.2||y<.02;const q=b?[.02,.02,.022]:w?[.9,.9,.88]:[1,.2,.012];cc.set(q,i*3)}cg.setAttribute("color",new Pt(cc,3));
 return fk92={box,pad,oil,og,cg,cone:new vt({vertexColors:true,roughness:.55}),bg:new St(.46,.46,.46),tg:new Ds(.15,.062,8,16),tyre:new vt({color:0x0d0d0f,roughness:.8}),rg:new wa(.86,1,40),ring:new Qt({color:0xb1ff00,transparent:true,depthWrite:false,side:Ot,opacity:.7}),sg:new Be(.045,6,5),spark:new Qt({color:0x55c8ff})}}
const m92=new zt,q92=new Vt,v92=new G,s92=new G(1,1,1),up92=new G(0,1,0);
function spinM92(m,a){m.multiply(m92.makeRotationY(a))}
class Fun92{
 constructor(R,s){Object.assign(this,{R,G:R.G,s,V:s.V,kart:!!(s.kart||s.V.kart),t:0,score:0,mult:1,mulT:0,thrAt:null,seen:new Map,drift:0,air:0,charge:0,hitT:9,cp:0,clean:true,fly:[],slick:[],rings:[],objs:[]});
  this.solo=!s.net63;this.items=this.kart&&this.solo&&this.G.kartItems92!==false&&this.V.n>40;this.hud();if(this.items)this.lay();
  this.onHit=e=>{if(e?.v===this.s.me.v&&(e.speed||0)>5){this.hitT=0;this.clean=false;if(this.mult>1){this.mult=1;this.mulT=0}}};this.G.events?.on?.("impact",this.onHit)}
 // where point i of the course is, l metres to its side
 at(i,l=0,up=0){const V=this.V,n=V.n,k=((Math.round(i)%n)+n)%n,a=(k-1+n)%n,b=(k+1)%n,h=Math.atan2(V.Z[b]-V.Z[a],V.X[b]-V.X[a]);return{x:V.X[k]-Math.sin(h)*l,y:V.Y[k]+up,z:V.Z[k]+Math.cos(h)*l,h,i:k}}
 lat(v,i){const p=this.at(i);return-(v.x-p.x)*Math.sin(p.h)+(v.z-p.z)*Math.cos(p.h)}
 lay(){const V=this.V,n=V.n,ds=this.ds=V.total/n,k=kitFun92(),w=Math.max(2,Math.round(4/ds)),bend=i=>{const a=this.at(i-w).h,b=this.at(i+w).h;return Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))},run=i=>{let m=0;for(let j=0;j<8/ds;j++)m=Math.max(m,bend(i+j));return m},len=V.total;
  const np=Math.max(2,Math.min(5,Math.round(len/150))),nb=Math.max(3,Math.min(6,Math.round(len/110))),pads=[],far=(i,L,d)=>L.every(j=>{const q=Math.abs(i-j)*ds;return Math.min(q,len-q)>d}),C=[...Array(n).keys()].filter(i=>i*ds>14&&(n-i)*ds>10).map(i=>[run(i),i]).sort((a,b)=>a[0]-b[0]);for(const[b,i]of C){if(pads.length>=np)break;if(b<.45&&far(i,pads,len/(np+1.6)))pads.push(i)}
  const rows=[];for(let r=0;r<nb;r++){const c=Math.round((r+.6)/nb*n)%n;let best=null;for(let j=-Math.round(12/ds);j<=12/ds;j++){const i=((c+j)%n+n)%n;if(i*ds<12||!far(i,pads,9)||!far(i,rows,14))continue;const b=bend(i)+Math.abs(j)*ds*.01;if(!best||b<best[0])best=[b,i]}if(best)rows.push(best[1])}
  // the pads: a strip on the track that follows its slope
  const P9=[],U9=[],I9=[];this.pads=pads.map((i,g)=>{const l=(g%2?1:-1)*Math.min(.9,(V.HW[i]||2)*.34),m=Math.max(3,Math.round(3.2/ds));for(let j=0;j<=m;j++){for(const s of[-1,1]){const p=this.at(i+j,l+s*.62,.035);P9.push(p.x,p.y,p.z);U9.push(s>0?1:0,j*ds)}if(j){const a=P9.length/3-4;I9.push(a,a+1,a+2,a+1,a+3,a+2)}}return{...this.at(i+m/2,l),r:Math.max(1.5,m*ds/2)}});
  if(P9.length){const g=new Zt;g.setAttribute("position",new Pt(P9,3));g.setAttribute("uv",new Pt(U9,2));g.setIndex(I9);this.add(new at(g,k.pad),true)}
  this.boxes=[];for(const i of rows){const hw=(V.HW[i]||2),c=hw>2.6?[-.58,0,.58]:[-.42,.42];for(const f of c)this.boxes.push({...this.at(i,f*hw,.55),off:0})}
  const im=(g,m,n9)=>{const o=new we(g,m,n9);o.instanceMatrix.setUsage(ve);o.count=0;return this.add(o)};this.bm=im(k.bg,k.box,this.boxes.length||1);this.bm.castShadow=true;this.cm=im(k.cg,k.cone,10);this.cm.castShadow=true;this.om=im(k.og,k.oil,10);this.tm=im(k.tg,k.tyre,18);this.sm=im(k.sg,k.spark,12);this.rm=im(k.rg,k.ring,3)}
 add(o,own){o.frustumCulled=false;o.userData.own92=own;this.G.scene.add(o);this.objs.push(o);return o}
 hud(){const e=this.R.hud?.el;if(!e)return;let b=e.querySelector(".it92");if(!b){b=document.createElement("button");b.className="it92";b.setAttribute("aria-label","Use power-up");b.hidden=true;b.addEventListener("pointerdown",r=>{r.preventDefault();r.stopPropagation();this.G.input.pressed.add("nitro")});e.append(b);const d=document.createElement("div");d.className="st92";d.hidden=true;d.innerHTML="<b></b><span></span><em></em>";e.append(d)}this.btn=b;this.box=e.querySelector(".st92");b.hidden=true;this.box.hidden=true;this.shown=null}
 say(txt,pts=0,bad){const d=this.box;if(!d)return;d.children[0].textContent=txt;d.children[1].textContent=pts?"+"+pts:"";d.children[2].textContent=this.mult>1&&pts?"\u00d7"+this.mult:"";d.className="st92"+(bad?" bad":"");d.hidden=false;d.offsetWidth;d.classList.add("show");this.sayT=1.7}
 // points: the more you string together, the more they count. They fill the nitro and pay a bonus at the end
 pts(txt,n){n=Math.round(n/10)*10;const got=n*this.mult;this.score+=got;this.say(txt,got);this.mult=Math.min(5,this.mult+1);this.mulT=6;const p=this.s.me;if(!this.kart&&!this.V.gp)p.nitro=Math.min(1,(p.nitro||0)+got/2600);this.G.haptics?.tick?.()}
 cash(){const c=this.s.V.prize||500;return this.score>=100&&this.solo?Math.round(Math.min(c*.35,this.score*.4)/10)*10:0}
 beep(n,g=.4){this.G.audio?.packUi?.(n,g)}
 update(dt){const s=this.s,me=s.me,v=me.v;this.t+=dt;if(this.sayT>0&&(this.sayT-=dt)<=0&&this.box){this.box.hidden=true}this.start(dt);if(s.state!=="racing"||s.stop74){if(this.items)this.draw(dt);return}
  if(this.mulT>0&&(this.mulT-=dt)<=0)this.mult=1;this.hitT+=dt;if(me.done==null&&v)this.style(dt,me,v);if(this.items){this.play(dt);this.draw(dt)}}
 // the start: foot down just before the lights go
 start(dt){const s=this.s,me=s.me,v=me.v;if(this.go)return;const th=v.thr92||0;if(s.state==="countdown"){if(th>.5)this.thrAt??=s.t;else if(th<.3)this.thrAt=null;if(s.t>-3&&s.t<-1.2&&!this.told){this.told=true;this.say("GAS JUST BEFORE GO: PERFECT START");this.box?.classList.add("low")}return}
  if(s.state!=="racing")return;if(s.t>.45){this.go=true;return}if(th<=.5&&this.thrAt==null)return;const a=this.thrAt??s.t;this.go=true;for(const p of s.racers)if(!p.player&&!p.net63&&Math.random()<.45)p.boostT=p.boostT0=.35+Math.random()*.6;if(!this.solo)return;
  if(a>=-.5){me.boostT=me.boostT0=1.25;this.score+=150;this.say(a>=0?"QUICK START":"PERFECT START",150);this.G.haptics?.rumble?.(.7,.6,260);this.G.audio?.nitro?.(v,1,true)}else if(a>=-1){me.boostT=me.boostT0=.6;this.say("GOOD START",50);this.score+=50}else{this.say("WHEELSPIN",0,true);this.puffs(v,5)}}
 puffs(v,n,col=0){const c=Math.cos(v.heading),q=Math.sin(v.heading),L=(v.def?.L||2)/2*.75,W=(v.def?.W||1.2)/2*.8;for(let i=0;i<n;i++)for(const s of[-1,1])this.G.tyreFx?.puff?.(v.x-c*L-q*W*s,v.y+.12,v.z-q*L+c*W*s,-c*1.5,-q*1.5,0,col,.9)}
 style(dt,me,v){const ph=v.ph||this.G.carDyn.ph(v),sp=Math.hypot(ph.vx,ph.vz),c=Math.cos(v.heading),q=Math.sin(v.heading),fw=ph.vx*c+ph.vz*q,sd=-ph.vx*q+ph.vz*c,ang=sp>4&&fw>0?Math.abs(Math.atan2(sd,fw)):0;
  const air=!!(ph.jump30?.air||v._mx?.air);if(this.V.mx)return;
  // drifting
  if(this.kart){if(ang>.12&&sp>5.5&&me.off<(this.V.HW[me.i]||3)+.3)this.charge=Math.min(2.2,this.charge+dt*Math.min(1.5,.55+ang*2.2));else if(ang<.06&&this.charge>0){const lv=this.charge>1.45?2:this.charge>.65?1:0;if(lv&&this.solo){me.boostT=me.boostT0=lv===2?1.15:.6;this.pts(lv===2?"SUPER DRIFT BOOST":"DRIFT BOOST",lv*50);this.G.audio?.nitro?.(v,.6,true)}this.charge=0}if(this.hitT<.1)this.charge=0}
  else{if(ang>.17&&sp>12&&!air){this.drift+=dt*(.6+ang*2);this.driftOff=0}else if(this.drift>0&&(this.driftOff+=dt)>.35){if(this.drift>.75&&this.hitT>.6)this.pts(this.drift>2.4?"MASSIVE DRIFT":"DRIFT",Math.min(600,this.drift*110));this.drift=0}
   if(air)this.air+=dt;else{if(this.air>.55&&this.hitT>.3)this.pts(this.air>1.2?"HUGE AIR":"AIR",this.air*140);this.air=0}
   // squeezing past somebody at speed
   if(sp>17)for(const f of this.G.traffic.list){if(f===v||f.hidden)continue;const dx=f.x-v.x,dz=f.z-v.z;if(dx*dx+dz*dz>196){if(this.seen.size)this.seen.delete(f);continue}const a=dx*c+dz*q,b=Math.abs(-dx*q+dz*c),was=this.seen.get(f);this.seen.set(f,a);if(was>0&&a<=0&&this.hitT>.7){const gap=b-((f.def?.W||1.8)+(v.def?.W||1.8))/2,rel=fw-((f.ph?.vx??Math.cos(f.heading)*(f.sp||0))*c+(f.ph?.vz??Math.sin(f.heading)*(f.sp||0))*q);if(gap>-.2&&gap<1.15&&rel>7)this.pts(f.racer?"CLOSE PASS":gap<.45?"PAINT SCRAPER":"NEAR MISS",gap<.45?90:60)}}}
  const cp=me.lap*1000+me.cp;if(cp!==this.cp){if(this.cp&&this.clean&&!this.kart&&s_ok92(sp))this.pts("CLEAN RUN",50);this.cp=cp;this.clean=true}}
 rank(p){const L=this.s.ranked||this.s.racers,i=L.indexOf(p);return L.length>1?Math.max(0,i)/(L.length-1):.5}
 give(p){const r=this.rank(p),W=r<.2?{oil:3,tyres:3,can:1.2,horn:.8}:r<.65?{cone:3,can:2.6,horn:1.4,oil:1,tyres:1.2,three:.7}:{three:3,can:2.4,cone:2.4,horn:1.4};let k=Math.random()*Object.values(W).reduce((a,b)=>a+b,0);for(const n in W)if((k-=W[n])<=0)return n;return"can"}
 // everything that happens with the power-ups
 play(dt){const s=this.s,me=s.me;for(const b of this.boxes)if(b.off>0)b.off-=dt;
  for(const p of s.racers){const v=p.v;if(!v||p.dnf)continue;const ph=v.ph||this.G.carDyn.ph(v),sp=Math.hypot(ph.vx,ph.vz);p.safe92=Math.max(0,(p.safe92||0)-dt);p.wall92=Math.max(0,(p.wall92||0)-dt);
   if(p.spin92>0){p.spin92-=dt;const k=Math.exp(-dt*2.6);ph.vx*=k;ph.vz*=k;v.spin92=p.spin92>0?(1-p.spin92/1.05)*Math.PI*4*(p.dir92||1):0;if(p.boostT>0)p.boostT=0}
   if(p.done!=null)continue;
   if(p.boostT>0&&sp<24&&!(p.spin92>0)){const a=(p.player?7.5:6)*dt;ph.vx+=Math.cos(v.heading)*a;ph.vz+=Math.sin(v.heading)*a}
   if(!p.item92&&!(p.roll92>0))for(const b of this.boxes){if(b.off>0||Math.abs((v.y||0)-b.y+.5)>1.3)continue;const dx=v.x-b.x,dz=v.z-b.z;if(dx*dx+dz*dz<1.15){b.off=3.6;p.roll92=p.player?1.05:.8;if(p.player){this.beep("select",.45);this.G.haptics?.tick?.()}break}}
   if(p.roll92>0&&(p.roll92-=dt)<=0){p.item92=this.give(p);p.cnt92=p.item92==="three"?3:1;p.ai92=.6+Math.random()*3;if(p.player){this.beep("success",.4);this.G.haptics?.rumble?.(.2,.4,90)}}
   for(const d of this.pads){if(p.pad92>this.t)break;const dx=v.x-d.x,dz=v.z-d.z;if(dx*dx+dz*dz<d.r*d.r&&Math.abs((v.y||0)-d.y)<1.2&&Math.abs(-dx*Math.sin(d.h)+dz*Math.cos(d.h))<.95&&sp>2){p.pad92=this.t+1.2;p.boostT=p.boostT0=Math.max(p.boostT||0,.85);if(p.player){this.say("BOOST PAD");this.G.audio?.nitro?.(v,.7,true);this.G.haptics?.rumble?.(.4,.5,160)}}}
   for(const o of this.slick)if(o.t>0&&!(o.by===p&&o.age<1.2)&&Math.abs((v.y||0)-o.y)<1&&(v.x-o.x)**2+(v.z-o.z)**2<.95){o.t=0;this.hit(p,o.by,"oil")}
   if(!p.player&&!p.net63&&p.item92&&(p.ai92-=dt)<0&&s.t>5)this.think(p)}
  for(const o of this.slick){o.t-=dt;o.age+=dt}this.slick=this.slick.filter(o=>o.t>0);
  for(const c of this.fly){c.age+=dt;c.t-=dt;if(c.rest){for(const p of s.racers)if(p.v&&p.done==null&&!(c.by===p&&c.age<1)&&Math.abs((p.v.y||0)-c.y)<1.1&&(p.v.x-c.x)**2+(p.v.z-c.z)**2<.8){c.t=0;this.hit(p,c.by,"cone");break}continue}
   c.i+=c.sp*dt/this.ds;const to=c.to;if(to&&to.done==null){const gap=this.gap(c.i,to.i);c.l+=(this.lat(to.v,to.i)-c.l)*Math.min(1,dt*(gap*this.ds<12?7:2))}else c.l*=1-dt;const a=this.at(Math.floor(c.i)),b=this.at(Math.floor(c.i)+1),f=c.i-Math.floor(c.i);c.h=a.h;c.x=a.x+(b.x-a.x)*f-Math.sin(a.h)*c.l;c.z=a.z+(b.z-a.z)*f+Math.cos(a.h)*c.l;c.y=a.y+(b.y-a.y)*f;
   for(const p of s.racers)if(p.v&&p!==c.by&&p.done==null&&Math.abs((p.v.y||0)-c.y)<1.1&&(p.v.x-c.x)**2+(p.v.z-c.z)**2<1.1){c.t=0;this.hit(p,c.by,"cone");break}if(c.t>0&&c.t<.1){c.rest=true;c.t=14}}this.fly=this.fly.filter(c=>c.t>0);
  for(const r of this.rings)r.t+=dt;this.rings=this.rings.filter(r=>r.t<.55)}
 gap(a,b){const n=this.V.n;return(((b-a)%n)+n)%n}
 // who is next in front on the road, and how far
 ahead(p,max){let best=null,bd=max;for(const o of this.s.racers){if(o===p||o.done!=null||o.dnf)continue;const d=this.gap(p.i,o.i)*this.ds;if(d>1&&d<bd){bd=d;best=o}}return best}
 behind(p,max){return this.s.racers.some(o=>o!==p&&o.done==null&&!o.dnf&&this.gap(o.i,p.i)*this.ds<max&&this.gap(o.i,p.i)*this.ds>1)}
 think(p){const k=p.item92,V=this.V;let ok=false;if(k==="can"||k==="three")ok=!V.VMAX||V.VMAX[wn(V,p.i+Math.round(8/this.ds))]>10;else if(k==="cone")ok=!!this.ahead(p,32);else if(k==="oil")ok=this.behind(p,14);else if(k==="tyres")ok=this.behind(p,30);else if(k==="horn")ok=this.s.racers.some(o=>o!==p&&o.done==null&&(o.v.x-p.v.x)**2+(o.v.z-p.v.z)**2<50);p.ai92=ok?.9:.4;if(ok||(p.hold92=(p.hold92||0)+.4)>9){p.hold92=0;this.use(p)}}
 use(p=this.s.me){const k=p.item92,v=p.v;if(!this.items||!k||this.s.state!=="racing"||p.done!=null||p.spin92>0)return;const me=p.player;if(--p.cnt92<=0)p.item92=null;
  if(k==="can"||k==="three"){p.boostT=p.boostT0=k==="can"?1.5:.95;if(me){this.G.audio?.nitro?.(v,1.1,true);this.G.haptics?.rumble?.(.6,.6,260)}}
  else if(k==="oil"){this.slick.push({x:v.x-Math.cos(v.heading)*1.5,z:v.z-Math.sin(v.heading)*1.5,y:this.V.Y[p.i]+.03,t:26,age:0,by:p,a:Math.random()*6});if(this.slick.length>10)this.slick.shift();if(me)this.G.audio?.play?.("splash",v.x,v.y,v.z,.4)}
  else if(k==="cone"){const to=this.ahead(p,90);this.fly.push({i:p.i+1.6/this.ds,l:this.lat(v,p.i),sp:Math.max(25,Math.abs(v.sp||0)+13),t:3.6,age:0,by:p,to,x:v.x,y:v.y,z:v.z,h:v.heading});if(this.fly.length>10)this.fly.shift();if(me)this.beep("throw",.4)}
  else if(k==="tyres"){p.wall92=9;if(me)this.say("TYRE WALL UP")}
  else if(k==="horn"){this.G.audio?.horn?.(v.x,v.z,v);this.rings.push({x:v.x,y:v.y+.25,z:v.z,t:0});for(const o of this.s.racers){if(o===p||o.done!=null||!o.v)continue;const dx=o.v.x-v.x,dz=o.v.z-v.z,d=Math.hypot(dx,dz)||1;if(d>10||Math.abs((o.v.y||0)-(v.y||0))>1.5)continue;if(d<5.5)this.hit(o,p,"horn");else{const q=o.v.ph||this.G.carDyn.ph(o.v);q.vx=q.vx*.6+dx/d*3;q.vz=q.vz*.6+dz/d*3}}}}
 hit(p,by,how){if(p.safe92>0||p.spin92>0)return;if(p.wall92>0){p.wall92=0;p.safe92=1;if(p.player)this.say("BLOCKED");return}p.spin92=1.05;p.safe92=3;p.dir92=Math.random()<.5?1:-1;this.puffs(p.v,3);this.G.audio?.crash?.(p.v.x,p.v.z,.25);const me=this.s.me,nm=q=>q?.name||"Somebody";
  if(p===me){this.mult=1;this.charge=0;this.say(by===me?"OWN GOAL":how==="oil"?"OIL!":nm(by)+" GOT YOU",0,true);this.G.haptics?.rumble?.(.9,.8,380)}else if(by===me)this.pts("GOT "+nm(p),100)}
 draw(dt){const s=this.s,t=this.t;if(!this.bm)return;const C=this.G.camera.position,set=(o,n,x,y,z8,q,sc=1)=>o.setMatrixAt(n,m92.compose(v92.set(x,y,z8),q,s92.set(sc,sc,sc)));let n=0;
  for(const b of this.boxes){if(b.off>0||(b.x-C.x)**2+(b.z-C.z)**2>16000)continue;q92.setFromAxisAngle(up92,t*1.6+b.i);set(this.bm,n++,b.x,b.y+Math.sin(t*2.2+b.i)*.07,b.z,q92,Math.min(1,1+Math.min(0,b.off+.0)))}this.bm.count=n;this.bm.instanceMatrix.needsUpdate=true;
  n=0;for(const c of this.fly){q92.setFromAxisAngle(up92,c.rest?0:t*14);set(this.cm,n++,c.x,c.y+(c.rest?.02:.12),c.z,q92)}this.cm.count=n;this.cm.instanceMatrix.needsUpdate=true;
  n=0;for(const o of this.slick){q92.setFromAxisAngle(up92,o.a);set(this.om,n++,o.x,o.y+.012,o.z,q92,Math.min(1,o.age*4+.2)*Math.min(1,o.t))}this.om.count=n;this.om.instanceMatrix.needsUpdate=true;
  n=0;for(const p of s.racers){if(!(p.wall92>0)||n>13)continue;for(let i=0;i<6&&n<18;i++){const a=t*3+i*1.047,fl=p.wall92<2&&Math.sin(t*22)>0;if(fl)continue;q92.setFromAxisAngle(up92,-a);set(this.tm,n++,p.v.x+Math.cos(a)*1.15,p.v.y+.32,p.v.z+Math.sin(a)*1.15,q92)}}this.tm.count=n;this.tm.instanceMatrix.needsUpdate=true;
  // sparks under the back wheels while a drift is charging
  n=0;const lv=this.charge>1.45?2:this.charge>.65?1:0;if(lv){const v=s.me.v,c=Math.cos(v.heading),q=Math.sin(v.heading);fk92.spark.color.setHex(lv===2?0xff7a18:0x4cc4ff);q92.identity();for(let i=0;i<12;i++){const d=i%2?1:-1,b=Math.random()*.7;set(this.sm,n++,v.x-c*(.62+b)-q*(.5+Math.random()*.16)*d,v.y+.05+Math.random()*.26*b,v.z-q*(.62+b)+c*(.5+Math.random()*.16)*d,q92,.4+Math.random()*.9)}}this.sm.count=n;this.sm.instanceMatrix.needsUpdate=true;
  n=0;q92.setFromAxisAngle(v92.set(1,0,0),-Math.PI/2);const qr=q92.clone();for(const r of this.rings.slice(-3))set(this.rm,n++,r.x,r.y,r.z,qr,.5+r.t*17);this.rm.count=n;this.rm.instanceMatrix.needsUpdate=true;fk92.ring.opacity=this.rings.length?.75*(1-this.rings.at(-1).t/.55):0;
  // the button shows what you hold; while it is drawn the pictures run past
  const me=s.me,L=Object.keys(IT92),k=me.roll92>0?L[Math.floor(t*14)%L.length]:me.item92,key=(k||"")+(me.cnt92||0)+(me.roll92>0?"r":""),B=this.btn;if(B&&key!==this.shown){this.shown=key;B.hidden=!k;if(k){B.innerHTML=icon92(k)+"<span>"+(me.roll92>0?"":IT92[k][0])+(k==="three"&&!(me.roll92>0)?" "+me.cnt92:"")+"</span>";B.classList.toggle("ready",!(me.roll92>0))}}if(B&&(s.state!=="racing"||me.done!=null)&&!B.hidden){B.hidden=true;this.shown=null}}
 clear(){for(const o of this.objs){this.G.scene.remove(o);if(o.isInstancedMesh)o.dispose?.();else if(o.userData.own92)o.geometry.dispose()}this.objs=[];this.bm=null;for(const p of this.s.racers)if(p.v){p.v.spin92=0}{const L=this.G.events?.h?.impact,i=L?L.indexOf(this.onHit):-1;if(i>=0)L.splice(i,1)}if(this.btn)this.btn.hidden=true;if(this.box)this.box.hidden=true}
}
const s_ok92=sp=>sp>14;
// a clean landing after a trick pays at the end of a motocross race
function mxLand92(G,v,S){const f=G.racing?.fun92;if(f&&f.s.me.v===v&&f.s.state==="racing"&&S.type==="land"&&S.grade!=="crash"&&S.points>0)f.score+=Math.round(S.points/100)*10}
// drone races: rings between the gates give a push, the middle of a gate gives a smaller one. A run of clean gates counts up
const ringG92=new Ds(1.35,.09,8,40);let ringM92=null;
function push92(D,k){const v=D.v,s=v.length();if(s>1)v.multiplyScalar(Math.min(1+k/s,Math.max(1,34/s)))}
function rings92(R){const t=R.race,L=t.line2,n=Math.min(L.gateS.length,t.gates.length+(t.loop?0:-1)),out=[],at9=s=>{const i=Math.min(L.P.length-2,R.idx(L,s));return[L.P[i],L.P[i+1]]};
 for(let g=0;g<n&&out.length<16;g++){const a=L.gateS[g],b=L.gateS[g+1];if(b==null||b-a<34)continue;const s=(a+b)/2,[p,q]=at9(s),[p1,p2]=at9(s-7),d1=new G().subVectors(p2,p1).normalize(),d=new G().subVectors(q,p).normalize();if(d.dot(d1)<.93)continue;out.push({c:p.clone(),n:d,t:0})}
 ringM92??=new Qt({color:0xb1ff00,transparent:true,opacity:.85,depthWrite:false});if(!out.length)return;const m=new we(ringG92,ringM92,out.length);m.frustumCulled=false;const M=new zt,q=new Vt,z1=new G(0,0,1),o1=new G(1,1,1);out.forEach((r,i)=>m.setMatrixAt(i,M.compose(r.c,q.setFromUnitVectors(z1,r.n),o1)));m.instanceMatrix.needsUpdate=true;R.G.scene.add(m);t.rings92=out;t.ringm92=m}
const dv92=new G;
function drone92(R,dt){const t=R.race,D=R.G.drone;if(t.ringm92===undefined){t.ringm92=null;rings92(R)}if(!t.rings92)return;const M=new zt,s1=new G,q1=new Vt,p1=new G;let ch=false;
 for(let i=0;i<t.rings92.length;i++){const r=t.rings92[i];if(r.t>0){r.t-=dt;const k=r.t>0?Math.max(.001,r.t>1.6?(r.t-1.6)*2.4:.001):1;t.ringm92.getMatrixAt(i,M);M.decompose(p1,q1,s1);s1.setScalar(r.t<=0?1:1+.4*(1-k));if(r.t>0&&r.t<1.6)s1.setScalar(.001);t.ringm92.setMatrixAt(i,M.compose(p1,q1,s1));ch=true;continue}
  dv92.subVectors(D.p,r.c);const z9=dv92.dot(r.n),side=Math.sqrt(Math.max(0,dv92.lengthSq()-z9*z9));if(r.z!=null&&r.z*z9<=0&&Math.abs(r.z-z9)<6&&side<1.45){push92(D,8);r.t=2;t.score92=(t.score92||0)+40;R.pop("BOOST RING");R.G.haptics?.rumble?.(.4,.5,160);R.G.audio?.packUi?.("shift2",.6)}r.z=z9}
 if(ch)t.ringm92.instanceMatrix.needsUpdate=true}
function gate92(R,g){const t=R.race,D=R.G.drone,l=g.local(D.p,dv92),k=g.w?Math.max(Math.abs(l.x)/g.w,Math.abs(l.y)/g.h)*2:Math.hypot(l.x,l.y)/g.R;if(k<.38){t.bull92=(t.bull92||0)+1;push92(D,3+Math.min(3,t.bull92*.6));t.score92=(t.score92||0)+20*Math.min(5,t.bull92);const e=R.q(".drPop");e.textContent="BULLSEYE"+(t.bull92>1?" \u00d7"+t.bull92:"")+" \u00b7 "+e.textContent;R.G.haptics?.rumble?.(.25,.35,90)}else t.bull92=0}
function dcash92(t){return Math.round(Math.min((t.C?.prize||500)*.35,(t.score92||0)*.8)/10)*10}
// starting places that are less than 2.7 m apart: the second car of the row stands a length further back
const seen92=new WeakSet();
function stag92(V,R){if(!V?.grid||seen92.has(V)||V.kart||V.gp||V.mx||R.typeOf(V)==="drag")return V;seen92.add(V);const g=V.grid;for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i];if(Math.hypot(a[0]-b[0],a[1]-b[1])<2.7){const n=b.slice();n[0]-=Math.cos(b[2])*4.2;n[1]-=Math.sin(b[2])*4.2;g[i]=n}}return V}
