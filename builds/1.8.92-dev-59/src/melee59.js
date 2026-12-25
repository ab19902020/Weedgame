// Fists, kicks and knives, in first person too (dev-59). In first person the fight routine used to stop before it looked for hits and
// drew no hands at all; now the same blows land in both views, with boxing hands, his own leg for a kick and real knife work.
var FM59={jab:"jabL",cross:"crossR",hook:"hookL",shortHook:"hookL",lUpper:"upperL",rUpper:"upperR",overhand:"overR",elbow:"hookR",flurry:["jabL","crossR","hookL"]},KF59=["spartan","frontKick"];
// the order the blows come in, when each lands and how long it takes, how hard it is, and the body's own move under it
var KM59={"":["stab","slash","stab","back","over"],long:["chop","chopL","chop","slash","over"],claw:["slash","rip","back","stab","rip"]};
var KT59={stab:[.18,.50,1.25,"bx_cross",.30,.67],slash:[.166,.46,1,"bx_cross",.30,.67],back:[.166,.46,1,"bx_lhook",.05,.33],over:[.223,.62,1.5,"bx_rupperhook",.40,.83],chop:[.20,.56,1.3,"bx_rupperhook",.40,.83],chopL:[.20,.56,1.2,"bx_lhook",.05,.33],rip:[.158,.44,1.15,"bx_rupper",.35,.71]};
var w59=a=>Math.atan2(Math.sin(a),Math.cos(a)),e59=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
function slash59(C,t){const g=C.G,B=g.brothers,b=B.b[t],s=C.s[t],w=C.weapon(t),a=B.actor[t],k=s.slash;if(k&&k.t<k.dur*.72){if(k.t>k.dur*.3)k.next=true;return}
 const L=KM59[w?.d58?.k9||""],sp=Math.max(.82,Math.min(1.22,(150/(w?.rpm||150))**.5));s.kc59=(g.time-(s.kt59??-9)<1.15?(s.kc59??-1)+1:0)%L.length;s.kt59=g.time;let n=L[s.kc59];
 const tg=C.frontTarget(b,3.1),dn=tg?null:C.downedNear(b,1.8);if(dn)n="over";const o=tg||dn,[at,dur,mul,clip,c0,c1]=KT59[n];
 if(o){b.heading=Math.atan2(o.z-b.z,o.x-b.x);a&&(a.heading=b.heading)}
 s.slash={t:0,landed:false,k:n,at:at*sp,dur:dur*sp,mul,side:n==="back"||n==="chopL"?-1:1,target:o};s.guard=2.6;
 if(a&&!B.firstPerson){a.act={clip,start:c0,scale:(c1-c0)/(at*sp),id:"k"+ ++jtt,owner:"combat"}}
 C.fpArms?.slash?.(t,n,dur*sp);g.audio?.play?.("swing",b.x,b.y+1.2,b.z,n==="stab"?.18:.27)}
// in first person his eyes stay on the one he is hitting: firmly until the blow lands, loosely after it
function aim59(B,b,q,dt,f,h){if(!q||q.gone||q.dead&&f===1||!B.firstPerson||(q.x-b.x)**2+(q.z-b.z)**2>20)return;const Y=Math.atan2(b.z-q.z,b.x-q.x),k=Math.min(1,dt*15*f);B.cam.yaw+=w59(Y-B.cam.yaw)*k;const d=Math.max(.7,Math.hypot(q.x-b.x,q.z-b.z)),P0=Math.atan2(b.y+1.6-((q.y||0)+h),d);B.cam.pitch+=(P0-B.cam.pitch)*k*.6;B.cam.lastUser=B.G?.time??B.cam.lastUser}
// the blade: a step in, then what it does when it gets there
function blade59(C,t,dt){const g=C.G,b=g.brothers.b[t],s=C.s[t],k=s.slash;if(!k)return;const w=C.weapon(t)||fc.knife,q=k.target,R=w.reach||1.7;if(q&&!q.gone&&C.fpArms&&g.camera)C.fpArms.near59=Math.hypot(q.x-g.camera.position.x,q.z-g.camera.position.z)-(q.infected?.26:.2);aim59(g.brothers,b,q,dt,k.landed?.3:1,q?.crawling||q?.fall>.5?.3:1.3);
 if(q&&!k.landed&&!q.dead&&!q.gone){const dx=q.x-b.x,dz=q.z-b.z,d=Math.hypot(dx,dz)||1,go=d-Math.max(.82,R*.58);if(go>.02){const st=Math.min(go/Math.max(dt,k.at-k.t),5.6)*dt,x=b.x+dx/d*st,z=b.z+dz/d*st;if(!g.tiles.insideBuilding(x,z)){b.x=x;b.z=z}}}
 if(k.next&&k.t>k.dur*.72){s.slash=null;slash59(C,t);return}
 if(k.landed||k.t<k.at)return;k.landed=true;const c=Math.cos(b.heading),h=Math.sin(b.heading),ok=u=>u&&!u.dead&&!u.gone&&Math.abs((u.y||0)-b.y)<1.3,far=u=>Math.hypot(u.x-b.x,u.z-b.z);
 let d=ok(q)&&far(q)<R+.45?q:C.meleePool(b).find(u=>ok(u)&&far(u)<R&&((u.x-b.x)*c+(u.z-b.z)*h)/(far(u)||1)>.4);
 if(!d){g.wildlife?.melee?.(b,R,w.damage||55,"stabbed")&&(g.audio?.play?.("punch",b.x,b.y+.6,b.z,.4),C.fpArms?.cut59?.(C.s[t],1));return}
 const u=Math.atan2(d.z-b.z,d.x-b.x),back=!d.fight&&!d.infected&&Math.cos(w59((d.heading||0)-u))>.45,dm=Math.round((w.damage||55)*k.mul*(back?1.9:1)),was=!d.dead;
 g.interiors?.at?.(b)&&g.interiors.hurt?.shot?.(d);g.peds.hurt?.(d,u,"shot",dm,{s:k.k==="over"||/chop/.test(k.k)?1.15:.8,side:k.side,by:"player",how:"stabbed"});
 // a long blade takes things off the dead
 if(d.infected&&!d.boss35&&w.d58?.k9==="long"){if(was&&d.dead&&Math.random()<(k.k==="stab"?0:.55))d.headLost=true;else if(/chop/.test(k.k)&&Math.random()<.5)d.lostLimbs=(d.lostLimbs||0)|(k.side>0?1:2)}
 g.gore?.melee(d,u,{name:"blade",side:k.side});const p=new G(d.x-Math.cos(u)*.16,(d.y||0)+(d.crawling||d.fall>.5?.35:k.k==="over"||/chop/.test(k.k)?1.42:1.18),d.z-Math.sin(u)*.16),v=new G(Math.cos(u)*(k.k==="stab"?-.7:.15)-Math.sin(u)*-k.side*(k.k==="stab"?.1:.8),k.k==="rip"?.8:.25,Math.sin(u)*(k.k==="stab"?-.7:.15)+Math.cos(u)*-k.side*(k.k==="stab"?.1:.8)).normalize();
 g.gore?.hit?.(d,p,v,{zone:"torso",big:k.k==="over"||/chop/.test(k.k),sever:false,sprayScale:k.k==="stab"?.4:.6});
 if(!d.dead){d.whip={t:0,dir:u,head:k.k!=="stab",k:.6+k.mul*.25,side:k.side*.7};d.officer?g.events?.emit?.("copShot",{p:d}):g.brawl?.provoke?.(d)}
 g.audio?.play?.("punch",d.x,d.y+1.2,d.z,.45);g.horde58?.snd?.play?.("flesh",d.x,d.y+1.1,d.z,.7,.9+Math.random()*.25);t===g.brothers.active&&g.haptics?.hit?.(k.mul>1.2);g.slowmo=Math.max(g.slowmo||0,k.mul>1.2?.1:.06);s.shake+=.22+.1*k.mul;C.fpArms?.cut59?.(s,k.k==="stab"?1.4:1)}
// third person: the arm goes where the blow goes. Places from the right shoulder: right, up, forward; F the knuckles, N the palm
var K3P59={rest:[[.10,-.40,.20],[0,-.35,.94],[-1,0,0]],
 stab:[[.42,[[.17,-.24,-.10],[0,-.45,.89],[-1,0,0]]],[1,[[-.13,-.07,.56],[-.08,-.78,.62],[-1,.05,-.1]]],[1.35,[[-.13,-.08,.54],[-.35,-.72,.60],[-.75,.60,.2]]]],
 slash:[[.5,[[.42,.08,.08],[.15,.2,.97],[-.1,1,-.2]]],[1,[[-.02,-.02,.56],[-.88,-.05,.46],[0,1,.1]]],[1.4,[[-.42,-.20,.26],[-.62,-.15,-.76],[0,1,-.1]]]],
 back:[[.5,[[-.42,.02,.24],[-.1,.1,.99],[0,-1,.1]]],[1,[[-.02,-.02,.56],[.86,0,.5],[0,-1,0]]],[1.4,[[.42,-.10,.18],[.72,-.1,-.68],[0,-1,.1]]]],
 over:[[.55,[[.12,.36,-.02],[0,.35,.94],[-1,0,0]]],[1,[[-.08,.02,.50],[0,-.86,.50],[-1,0,0]]],[1.35,[[-.10,-.34,.40],[0,-.96,-.28],[-1,0,0]]]],
 chop:[[.55,[[.30,.32,0],[.2,.4,.89],[-.85,.5,0]]],[1,[[-.05,.0,.52],[-.55,-.70,.46],[-.62,.72,.2]]],[1.4,[[-.38,-.38,.24],[-.6,-.74,-.3],[-.55,.62,-.4]]]],
 chopL:[[.55,[[-.28,.30,.20],[-.2,.4,.89],[-.6,-.8,.2]]],[1,[[.02,0,.52],[.5,-.74,.45],[-.76,-.62,0]]],[1.4,[[.34,-.36,.20],[.5,-.86,-.1],[-.82,-.5,0]]]],
 rip:[[.5,[[.02,-.52,.14],[0,-.35,.94],[-1,0,0]]],[1,[[-.08,-.08,.54],[0,.2,.98],[-1,0,0]]],[1.4,[[-.06,.22,.42],[0,.78,.62],[-1,0,0]]]]};
function knife59(C,t,s,i,n){const{shR:a,r,f:l}=n,w=C.weapon(t)||fc.knife,k=s.slash;
 if(k){const P=[[0,K3P59.rest],...K3P59[k.k||"slash"],[k.dur/k.at,K3P59.rest]],u=k.t/k.at;let j=0;while(j<P.length-2&&u>=P[j+1][0])j++;const x=Math.max(0,Math.min(1,(u-P[j][0])/(P[j+1][0]-P[j][0]))),y=j===1?x*x*(1.6-.6*x):e59(x),A=P[j][1],B8=P[j+1][1],m=q=>{const v=A[q].map((z8,o)=>z8+(B8[q][o]-z8)*y);return new G().addScaledVector(r,v[0]).addScaledVector(rn,v[1]).addScaledVector(l,v[2])};
  const F=m(1).normalize(),N=m(2);N.addScaledVector(F,-N.dot(F)).normalize();const W=Math.min(1,k.t*16,(k.dur-k.t)*9);if(W>0)i.reach("R",i.wristFor("R",m(0).add(a),F,N),F,N,new G().copy(rn).multiplyScalar(-.6).addScaledVector(r,.7),W)}
 if(i.curl("R",[1.3,1.35,.9],[1.35,1.4,.9],[.55,.7,.5],1),!s.gun)return;const c=i.palm("R"),h=c.X.clone(),d=c.F.clone().negate(),u=new G().crossVectors(d,h).normalize();d.crossVectors(h,u).normalize();s.gun.quaternion.setFromRotationMatrix($xt.makeBasis(u,d,h));s.gun.position.copy(c.p).sub(C.local(w.grip,w.scale,h,d,u))}
// ---- first person
var E59=new Is,Q59=new Vt;
// what the head does with a blow, and when he is hit himself
function lean59(A,h,c,dt){const o=A.ln59||=[0,0,0,0,0,0],f=A.hit59;let y=c?.[0]||0,p=c?.[1]||0,r=c?.[2]||0,z8=c?.[3]||0,sx=c?.[4]||0,sy=c?.[5]||0;if(f){f.t+=dt;const x=Math.exp(-f.t*7)*Math.min(1,f.t*30);if(f.t>.8)A.hit59=null;y+=f.y*x;p+=f.p*x;r+=f.r*x;z8-=.05*x;sx+=f.y*.006*x}
 const k=1-Math.exp(-dt*34);[y,p,r,z8,sx,sy].forEach((v,i)=>o[i]+=(v-o[i])*k);if(o.reduce((v,q)=>v+Math.abs(q),0)<.004)return;
 h.position.add(new G(o[4],o[5],-o[3]).applyQuaternion(h.quaternion));h.quaternion.multiply(Q59.setFromEuler(E59.set(o[1]*Math.PI/180,o[0]*Math.PI/180,o[2]*Math.PI/180,"YXZ")));h.updateMatrixWorld(true)}
// the fist stops at the skin: a blow at someone close is a short one, at someone further off a long one, and only the blade goes in
function reach59(A,g,s,dt){const o=A.rq59||=[0,0],q=A.near59;A.near59=null;if(q!=null)o[1]=q;const F=.36-g[2],e=q!=null?e59((F-.38)/.1):0,v=e>0&&o[1]?Math.max(.27-F,Math.min(.17,o[1]-.07-F))*e:0;o[0]+=(v-o[0])*(1-Math.exp(-dt*45));if(Math.abs(o[0])<.002&&q==null){o[0]=0;return}g[2]-=o[0]}
Object.assign(Fp58.prototype,{
 slash(t,n,d){if(!this.live(t)||this.rig.D.kind!=="knife")return;this.rig.play(n&&lib58().ACT.knife[n]?n:"stab",d||.46)},
 // the blade bites: a short stop, and it comes out red
 cut59(s,k){if(this.on&&this.rig)this.rig.hs=.05*k;s.red59=Math.min(.72,(s.red59||0)+.26);s.redT59=this.G.time;if(s.gun&&!s.gun.userData.red59){s.gun.userData.red59=true;s.gun.traverse(o=>{if(o.isMesh&&/^G58_/.test(o.material?.name||""))o.material=red59(o.material)})}},
 // is anyone near who wants a fight?
 foe59(t,dt){this.fT=(this.fT||0)-dt;if(this.fT>0)return this.fN;this.fT=.25;const C=this.C,b=this.G.brothers.b[t];this.fN=false;for(const p of C.meleePool(b)){if(p.dead||p.gone||!(p.fight||p.infected))continue;if((p.x-b.x)**2+(p.z-b.z)**2<(p.infected?49:25)){this.fN=true;break}}return this.fN},
 guard59(t,s,dt){const R=this.rig,w=s.move||s.slash||s.guard>0||s.holdT>0||this.foe59(t,dt)?1:0,g=R.gd??0;R.gd=Math.max(0,Math.min(1,g+(w?dt*5.5:-dt*2.2)));return w},
 fists(t,dt){const C=this.C,G0=this.G,B=G0.brothers,s=C.s[t],b=B.b[t],a=B.actor[t],h=G0.camera;dt=Math.min(dt||.016,.05);this.load();const R=this.rig;
  const run=a?.running&&(B.speedNow||0)>3.2&&!(G0.hud?.phone?.open||a.pose==="phone")?1:0;if(this.state!==2){return}
  this.guard59(t,s,dt);this.rw=(this.rw||0)+(run-(this.rw||0))*Math.min(1,dt*7);const m=s.move;h.updateMatrixWorld(true);
  if(!m&&R.gd<=.004&&this.rw<.02){if(this.on||this.root.visible)this.hide();lean59(this,h,null,dt);return}
  if(this.key!=="fists"){this.flush();R.use(this.none59||=new Gt,this.D59||={kind:"fist",scale:1},"fists");this.key="fists";R.act=null;R.lf=null}this.on=true;
  // the blow that is on: which hand, and how far through
  if(m&&!m.dodge)aim59(B,b,m.target,dt,m.landed?.3:1,m.stamp?.25:1.38);
  if(m){let n,u;if(m.dodge||m.name==="feint"){n="dodge";u=m.t/m.dur}else{const H=m.hits||[m.at];let k=0;while(k<H.length-1&&m.t>(H[k]+H[k+1])/2)k++;const t0=k?(H[k-1]+H[k])/2:0,t1=k<H.length-1?(H[k]+H[k+1])/2:m.dur;n=m.kick?"kick":FM59[m.name]||"crossR";if(Array.isArray(n))n=n[k%n.length];u=m.t<H[k]?.36*(m.t-t0)/Math.max(.01,H[k]-t0):.36+.64*(m.t-H[k])/Math.max(.01,t1-H[k]);if(this.mv59!==m||this.mk59!==k){this.mk59=k;R.act=null}}
   if(this.mv59!==m||!R.act){this.mv59=m;if(R.play(n,1.0001))R.act.at=1}if(R.act)R.act.t=Math.max(0,Math.min(.9999,u))}else if(R.act?.at){R.stop(.14);this.mv59=null}
  R.rn={w:this.rw*(m?0:1),ph:a?.phase||0};const o=R.step(dt,null);let c9=R.f?.c;
  // out of the way: the head goes down and to the side, or straight back
  if(m?.dodge){m.sd59||=(this.sd59=-(this.sd59||1));const x=Math.sin(Math.PI*Math.min(1,m.t/(m.dur*.8)))**.8,D9=m.clip;c9=D9==="dodge_a"?[0,4*x,2*m.sd59*x,-.20*x,0,-.03*x]:D9==="dodge_b"||D9==="dodge_c"?[-1.5*m.sd59*x,3*x,-4*m.sd59*x,0,.09*m.sd59*x,-.30*x]:[-3*m.sd59*x,-2.5*x,-8*m.sd59*x,-.03*x,.21*m.sd59*x,-.13*x]}
  lean59(this,h,c9,dt);
  // sway behind the view, the walk, the boxer's bounce
  const v=this.sw59||={x:0,y:0},cm=B.cam,Y=this.yw59??cm.yaw,X=this.pt59??cm.pitch;v.x+=(Math.max(-.05,Math.min(.05,w59(cm.yaw-Y)*.55))-v.x)*Math.min(1,dt*9);v.y+=(Math.max(-.04,Math.min(.04,(cm.pitch-X)*.5))-v.y)*Math.min(1,dt*9);this.yw59=cm.yaw;this.pt59=cm.pitch;
  const T8=G0.time,w8=(B.speedNow||0)>.25?1-this.rw:0,ph=a?.phase||0,gb=R.gd*(m?.3:1);
  const P={p:new G(o.g[0]+v.x+Math.cos(ph)*.008*w8+Math.sin(T8*2.7)*.0045*gb,o.g[1]+v.y-Math.abs(Math.sin(ph))*.009*w8+Math.sin(T8*5.4)*.0042*gb+Math.sin(T8*1.7)*.0015,o.g[2]),q:new Vt};
  R.pose({p:h.position,q:h.quaternion},P)}
});
// his own leg: the body is shown for the kick with everything above the belt drawn in, a little higher than it is so the foot comes into view
var LG59=["Spine"];
function leg59(C,rig,actor,dt){const s=C.s[0],m=s.move,B=C.G.brothers,on=!!(B.firstPerson&&!B.scopeActive&&m?.kick&&!m.dodge&&m.t<m.dur*.93&&!B.me.vehicle);if(!rig?.root)return;
 if(!on){if(rig.leg59){for(const[o,v]of rig.leg59)o.scale.copy(v);rig.leg59=null}if(B.firstPerson||B.scopeActive)rig.root.visible=false;return}
 if(!rig.leg59){rig.leg59=[];for(const n of LG59){const o=rig.body.getObjectByName(n);if(o)rig.leg59.push([o,o.scale.clone()])}}
 for(const[o]of rig.leg59)o.scale.setScalar(.0008);rig.root.visible=true;const u=m.t/Math.max(.01,m.at),up=m.stamp?.02:.30*e59(u/.8)*(1-e59((m.t-m.at-.1)/(m.dur-m.at))),a=B.cam.yaw+Math.PI;
 rig.root.position.y+=up;rig.root.position.x-=Math.cos(a)*.10;rig.root.position.z-=Math.sin(a)*.10;rig.root.updateMatrixWorld(true)}
// a blade that has been used: red runs and spots on the metal, drying over a while
var redU59=null,redM59={};
function red59(m){if(m.userData.red59)return m;const k=m.name;if(redM59[k])return redM59[k];redU59||=Bt(0);const c=redM59[k]=m.clone();c.name=k;c.userData={...m.userData,red59:true};const p=Qs,n=kt(p.z.mul(190).add(kt(p.y.mul(420)).mul(1.6))).mul(kt(p.z.mul(71).add(p.y.mul(260)))).mul(.5).add(.5),z8=K(z(.012),z(.05),p.z),mk=z8.mul(K(z(.40),z(.72),n.mul(.62).add(redU59.mul(.58)))).mul(K(z(0),z(.12),redU59)).clamp(0,.94).toVar(),vc=Te("color","vec3");
 c.colorNode=Q(vc,H(.20,.005,.003),mk);c.roughnessNode=Q(Te("uv1","vec2").y,z(.42),mk);c.metalnessNode=Q(Te("uv1","vec2").x,z(.0),mk);c.customProgramCacheKey=()=>"red59"+k;return c}
function redtick59(C,dt){const s=C.s[C.G.brothers.active];if(!redU59)return;if((C.G.time-(s.redT59??-99))>9)s.red59=Math.max(0,(s.red59||0)-dt*.03);redU59.value+=((s.red59||0)-redU59.value)*Math.min(1,dt*8)}
