// ---- on two wheels and in a kart: his own hands on the grips, seen by himself and by everybody else ----
// a bike's right-hand grip, measured on each model in the bike's own metres: ahead, up, to the side, its radius, and how it runs back and down towards the end
const BAR93={bicycle:[.3105,1.01,.255,.0185,0,0],ebike:[.3105,1.01,.255,.0185,0,0],bmx:[.424,.924,.222,.014,0,0],escooter:[.2765,1.119,.258,.021,0,0],moped:[.373,1.007,.30,.019,0,0],motorcycle:[.362,1.002,.27,.018,0,0],dirtbike:[.40,1.19,.32,.018,-.2,0],
 mx_orange:[.229,1.194,.42,.019,-.1,0],mx_yellow:[.199,1.194,.42,.019,-.1,0],mx_green:[.219,1.20,.42,.019,-.05,0],mx_redwhite:[.194,1.202,.385,.019,-.1,0],mx_scrambler:[.226,1.09,.40,.017,-.2,0],mx_blue77:[.194,1.218,.385,.015,-.15,0],cbr600:[.340,.822,.343,.02,-.75,-.5],superbike:[.345,.871,.310,.02,-.45,-.35],police_bike:[.210,1.077,.336,.018,-.4,-.05]};
// where his eyes are from the grips: back, up, and how far he looks down (radians)
const EYE93={bicycle:[.60,.42,.17],ebike:[.60,.42,.17],bmx:[.62,.45,.19],escooter:[.50,.47,.24],moped:[.60,.42,.17],motorcycle:[.60,.36,.13],dirtbike:[.58,.40,.16]};
const bar93=v=>BAR93[v.skin]||BAR93[v.model];
const new93=()=>({eye:new G,fwd:new G,up:new G,scale:1,hands:[0,1].map(()=>({p:new G,F:new G,N:new G,pole:new G,rimC:new G,rimT:new G,rimR:.018,thumb:.75}))});
const t93b=new G;
// an e-scooter stem long enough for a grown man: the bar at 1.12 m, not 0.96
function tall93(g,h){if(h==="escooter"){const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y>.35)p.setY(i,y+(y-.35)*.26)}p.needsUpdate=true;g.computeBoundingSphere()}return g}
const H93={me:new93(),out:new93(),m:new zt,w:new zt,z:new zt};
// both hands' places in the world for this vehicle, M = where it stands and how it leans. False when there is nothing to hold
function holds93(R,v,M,o){const h=o.hands;
 if(v.model==="kart"){const K=R.props?.karts?.active?.get(v.id);if(!K)return false;K.sw.updateMatrix();K.swTurn.updateMatrix();const W=H93.w.multiplyMatrices(M,H93.z.makeRotationY(Math.PI/2)).multiply(K.sw.matrix).multiply(K.swTurn.matrix);
  // the wheel's own axes: x to his right, y up, z towards him
  for(let i=0;i<2;i++){const A=i?-1:1,q=h[i],s=Math.sin(1.3),c=Math.cos(1.3),r=.14;q.rimC.set(A*s*r,c*r,0).applyMatrix4(W);q.rimT.set(A*c,-s,0).transformDirection(W);q.p.set(A*s*(r+.022),c*(r+.022),.027).applyMatrix4(W);q.F.set(-A*s*.3,.1-c*.3,-1).transformDirection(W);q.N.set(-A*s,-c,-.3).transformDirection(W);q.pole.set(-.25,-.75,A*.55).transformDirection(M);q.rimR=.0125;q.thumb=.8}return true}
 if(v.def?.f1Wheels||cab93(v)){const f1=!!v.def.f1Wheels,s71=v.seated71,D=v.def.driver;if(!f1&&!s71)return false;const wh=f1?null:s71.wh93;if(wh){const t=(s71.turn81||0)*.8,ca=Math.cos(wh[4]),sa=Math.sin(wh[4]);for(let i=0;i<2;i++){const m=i?-1:1,q=h[i],a=m*wh[5]+t,c=Math.cos(a),s=Math.sin(a),r=wh[3],r2=r+.020;q.rimC.set(wh[0]+r*c*sa,wh[1]+r*c*ca,wh[2]+r*s).applyMatrix4(M);q.rimT.set(-s*m*sa,-s*m*ca,c*m).transformDirection(M);q.p.set(wh[0]+r2*c*sa-.026*ca,wh[1]+r2*c*ca+.026*sa,wh[2]+r2*s).applyMatrix4(M);q.F.set(1,.05-c*.35,-s*.3).transformDirection(M);q.N.set(.3,-c,-s).transformDirection(M);q.pole.set(-.35,-.85,m*.4).transformDirection(M);q.rimR=.0165;q.thumb=.85}return true}
  const wx=f1?D.fwd+xK.fwd-.03:s71.x+.48,wy=f1?D.eye-xK.down-.035:s71.y-.365,wz=f1?0:s71.z,R9a=f1?.112:.162,t=f1?Math.max(-1.3,Math.min(1.3,(v.player?v.steer||0:v.steerVis||0)*3)):s71.turn81||0;
  for(let i=0;i<2;i++){const m=i?-1:1,q=h[i],a=m*(f1?1.5708:1.36)+t,c=Math.cos(a),s=Math.sin(a);q.rimC.set(wx,wy+R9a*c,wz+R9a*s).applyMatrix4(M);q.rimT.set(0,-s*m,c*m).transformDirection(M);q.p.set(wx-.027,wy+(R9a+.021)*c,wz+(R9a+.021)*s).applyMatrix4(M);q.F.set(1,.1-c*.3,-s*.3).transformDirection(M);q.N.set(.3,-c,-s).transformDirection(M);q.pole.set(f1?-.5:-.3,f1?-1:-.75,m*(f1?-.38:.5)).transformDirection(M);q.rimR=f1?.021:.0165;q.thumb=.85}return true}
 const b=bar93(v);if(!b)return false;const thr=/^(dirtbike|motorcycle|moped)$/.test(v.model)?Math.min(1,Math.max(0,v.ph?.thr||0)):0,sport=b[1]<.9;
 for(let i=0;i<2;i++){const m=i?-1:1,q=h[i],tw=i?0:thr*.32,down=sport?.10:-.02,f=Math.cos(down+tw),d=Math.sin(down+tw);
  q.rimC.set(b[0],b[1],m*b[2]).applyMatrix4(M);q.rimT.set(b[4],b[5],1).transformDirection(M);const Fx=f,Fy=-d-.0,Fz=-m*(sport?.30:.12);q.F.set(Fx,Fy,Fz).transformDirection(M);q.N.set(.22-d*.2,-.97,m*(sport?.25:.04)).transformDirection(M);q.p.set(b[0]-.020,b[1]+b[3]+.007,m*(b[2]+.004)).applyMatrix4(M);
  // bars that run well back: palm flat on the grip, fingers across it
  if(b[4]<-.3){const T=t93b.set(b[4],b[5],m).normalize();q.N.set(.22-d*.2,-.97,0);q.N.addScaledVector(T,-q.N.dot(T)).transformDirection(M);q.F.set(Fx,Fy,0);q.F.addScaledVector(T,-.7*q.F.dot(T)).transformDirection(M)}q.pole.set(-.25,-.45,m*(sport?.5:.8)).transformDirection(M);q.rimR=b[3];q.thumb=.75}
 return true}
// his own view from the saddle: over the bars, leaning with the bike but only half as much
function bikeCam93(B,t,e){const s=B.cam,g=B.G,V=EYE93[t.model],b=bar93(t);if(!V||!b||t._mx?.crash>0)return false;const v=t.ph||{},T=s.head||={x:0,z:0,y:0,yaw:0},k=1-Math.exp(-e*8.5),S=(N,I)=>Math.max(-I,Math.min(I,N)),p=seatYaw71(s,t,g.time,e);T.x+=(S(-(v.ax||0)*.004,.04)-T.x)*k;T.z+=(S(-(v.ay||0)*.002,.02)-T.z)*k;const C=t.seat||={};
 C.x=b[0]-V[0]+T.x;C.y=b[1]+V[1];C.z=T.z;C.yaw=Sn(p,-1.25,1.25);C.ahead=12;C.dip=12*Math.tan(V[2]);C.lock=.5;if(g.input?.padLookBack){C.yaw=Math.PI;C.dip=.99}
 const n=t.heading,a=Math.cos(n),r=Math.sin(n),F=n+C.yaw;s.x=t.x+a*C.x-r*C.z;s.y=(t.y||0)+C.y;s.z=t.z+r*C.x+a*C.z;g.camera.position.set(s.x,s.y,s.z);g.camera.lookAt(s.x+Math.cos(F)*12,s.y-C.dip-(t.pitch||0)*12,s.z+Math.sin(F)*12);C.px=s.x;C.py=s.y;C.pz=s.z;B.setNear(.07);return true}
// first person: the arms from the steering wheels, put on the grips
function barArms93(R,v,M){const D=R.cockpit?.driveArms;if(!D||v.mxState==="crash"||v._mx?.crash>0)return;const o=H93.me;if(!holds93(R,v,M,o))return;const c=R.cockpit.G.camera;o.eye.copy(c.position);o.fwd.set(1,0,0).transformDirection(M);o.up.set(0,1,0).transformDirection(M);const kart=v.model==="kart";o.drop=kart?-.245:-.23;o.push=kart?-.03:-.06;D.pose(o)}
// ---- everybody else's view: the same places, held by his whole body
const SIT93={kart:{hip:[-.36,.255],lean:-.10,foot:[.50,.19,.135],knee:[.25,1.1,.32],helmet:true}};
// cars with a roof and glass he can be seen through; lorries, buses and the tractor keep their dark cabs
const cab93=v=>!!v?.def&&!v.def.open&&!v.def.prop&&v.def.wheels!==2&&v.def.H<2.62&&!v.hasCabin&&!v.burnt&&!v.burning&&!v.hidden;
// the wheel each bought model brings with it (turned to the right-hand seat by tools93/flipwheel.py): middle ahead, up, to the side, its radius, how far its top leans away, where the hands hold it (radians from the top), and the front of the seat's back
const WH93={compact:[.272,.826,.311,.204,.44,.85,-.335],coupe2:[.202,.801,.37,.171,.44,.8,-.525],hatch2:[.37,.857,.331,.204,.44,.8,-.285],minivan:[.902,1.086,.421,.204,.44,.8,.355],offroad:[.11,1.061,.442,.206,.43,.85,-.375],pickup:[.776,1.111,.427,.204,.44,.85,.285],sedan:[.415,.826,.328,.206,.44,.8,-.135],sport2:[.346,.634,.345,.163,.35,1.15,-.25],suv2:[.492,1.111,.423,.204,.44,.85,-.105],wagon:[.418,.828,.329,.207,.44,.8,-.135],
 bmwx3:[.353,1.089,.392,.184,.38,1.36,-.2],bmwm3:[.384,.926,.366,.183,.40,1.36,-.2],volvos60:[.414,.829,.399,.184,.31,1.2,-.2],mercedeseqc:[.376,.995,.387,.208,.52,1.3,-.2],jaguargt2:[.03,.702,.404,.156,.27,1.3,-.5]};
// the same for the cars that borrow a modelled body, in their own size
const like93={};for(const[k,l]of Object.entries(BODY92))for(const[m]of l)like93[m]=k;
function wheel93(m){if(WH93[m])return WH93[m];const k=like93[m],w=WH93[k];if(!w)return null;const a=Os[m],b=Os[k];if(!a||!b)return null;const x=a.L/b.L,y=m==="van"?1.1:a.H/b.H,z=a.W/b.W;return WH93[m]=[w[0]*x,w[1]*y,w[2]*z,w[3]*(y+z)/2,w[4],w[5],w[6]*x]}
// the seat goes where that wheel can be reached
const MOVE93={renegade:[-.04,-.11],vwt1:[-.03,-.10]};
function seatAt93(v,a){const w=wheel93(v.model),d=MOVE93[v.model];if(d){a.x+=d[0];a.y+=d[1]}if(!w)return a;a.wh93=w;a.x=Math.max(w[6]+.1,w[0]-.45);a.z=w[2];return a}
const SITT93=.25;
// a dashboard for the cars whose model is empty inside: soft top falling to the glass, a hood over the dials in front of the driver, a lip along the bottom. One metre wide, scaled to the car; +z is the driver's side
function dash93(){const g=new St(1,1,1,5,4,22),p=g.attributes.position,s=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const top=y+.5,f=x+.5,hood=s(.05,.13,z)*(1-s(.33,.41,z));
  // x: 0 at the driver's edge, 1 at the glass
  y-=top*(.62*f*f+.10*(1-s(0,.16,f)));y+=top*hood*.42*(1-s(.25,.8,f));x-=top*hood*.12*(1-f);x+=(1-top)*(1-f)*.16;const e=Math.max(0,Math.abs(z)-.43)/.07;y-=top*e*e*.12;p.setXYZ(i,x,y,z)}
 g.computeVertexNormals();return g}
const DASH93={vwt1:[0,-.17],orange_super:[-.13,-.03],renegade:[-.05,-.02],lux_saloon:[-.05,-.02],lux_tourer:[-.04,-.02]};
const WHO93=new WeakMap;
function sit93(v){if(!v||v.player&&P.countyCab?.aim9)return null;const k=SIT93[v.model];if(k)return k;if(v.def?.f1Wheels){const m=v.def.helmet;return m?v._sit93||=f1sit93(m):null}if(!cab93(v))return null;const a=seat71(v,P.cockpit?.layout?.(v.model,v.def));return a.sit93||={eye:[a.x,a.y-.015,a.z],lean:-.2,foot:[a.x+.74,Math.max(.3,a.y-.9),.12],knee:[a.x+.3,a.y+.4,.2],glass:true}}
const f1sit93=m=>Object.defineProperty({eye:[m[0]+.075,m[1]+.145,0],lean:-.42,foot:[m[0]+1.25,.34,.08],knee:[m[0]+.7,1.2,.12],tuck:.5,helmet:true},"toJSON",{value:()=>void 0});
// the vehicles whose own driver's cab is drawn round him
function mine93(v){return cab93(v)&&!v.camInside&&seated93(v)}
function sitIn93(a,v){const s=sit93(v);if(!s)return false;WHO93.set(v,a);Object.assign(a,{x:v.x,z:v.z,y:v.y||0,heading:v.heading,pose:"seated",bank:0,act:null,down:0,swimPitch:0,pedal:0,speed:0,speedNow:0,gaitSpeed:0,sits93:v.id,helmet:!!s.helmet,visible:!s.glass||!!v.show71});return true}
function sitOut93(a){if(!a.sits93)return;a.sits93=null;a.helmet=false;if(a.pose==="seated")a.pose="walk"}
// is somebody's own body in this seat? Then the kart's stand-in driver stays away
const seated93=v=>!!(v&&(v.player&&v.camInside||WHO93.get(v)?.sits93===v.id));
const q93=new Vt,p93=new G,s93=new G,t93=new Vt;
function sitPose93(u,v,dt){const S=sit93(v),r=u.root,M=v._bm,k=lVt(u);if(!S||!k.hips)return false;const at=(x,y,z9)=>new G(x,y,z9).applyMatrix4(M);M.decompose(p93,q93,s93);r.quaternion.copy(q93).multiply(t93.setFromAxisAngle(new G(0,1,0),Math.PI/2));r.updateMatrixWorld(true);
 const ay=v.ph?.ay||0,ax=v.ph?.ax||0,h=u.sway93||={r:0,p:0},f=1-Math.exp(-(dt||.016)*7);h.r+=(Math.max(-.2,Math.min(.2,ay*.018))-h.r)*f;h.p+=(Math.max(-.12,Math.min(.16,-ax*.014))-h.p)*f;
 if(S.hip)r.position.add(at(S.hip[0],S.hip[1],0).sub(k.hips.getWorldPosition(p93)));r.updateMatrixWorld(true);
 const turn=(b,axis,a)=>{if(!b)return;const w=b.parent.getWorldQuaternion(new Vt),d=new Vt().setFromAxisAngle(axis,a);b.quaternion.premultiply(w.clone().invert().multiply(d).multiply(w));b.updateWorldMatrix(false,true)},side=new G(0,0,1).transformDirection(M),fw=new G(1,0,0).transformDirection(M);
 turn(k.spine,side,-(S.lean+h.p));turn(k.spine,fw,h.r);turn(k.head,side,S.lean*.8);turn(k.head,fw,-h.r*1.2);turn(k.head,new G(0,1,0).transformDirection(M),-Math.max(-.5,Math.min(.5,(v.ph?.steer||0)*1.4)));
 // the racing car's tub is narrow: shoulders down and forward
 if(S.tuck)for(const[m,n]of[[-1,"L_Clavicle"],[1,"R_Clavicle"]]){const b=u.body.getObjectByName(n);turn(b,fw,m*S.tuck*.8);turn(b,new G(0,1,0).transformDirection(M),m*S.tuck)}
 // under a roof the eyes say where he sits
 if(S.eye&&k.head){const e=k.head.getWorldPosition(new G),z9=S.eye[2];r.position.add(at(S.eye[0]-.075,S.eye[1]-.085,z9).sub(e));r.updateMatrixWorld(true)}
 const mid=S.eye?.[2]||0;for(const[m,leg]of[[-1,k.lf],[1,k.rf]])Qut(leg,at(S.foot[0],S.foot[1],mid+m*S.foot[2]),at(S.knee[0],S.knee[1],mid+m*S.knee[2]));r.updateMatrixWorld(true);return true}
function ride93(u,l,dt){const id=l.sits93||l.ridingId;if(!id)return false;const A0=u.arms||=new p3(u.body);if(!A0.ok)return false;const v=P.traffic.byId.get(id);if(!v?._bm)return false;if(l.sits93&&!sitPose93(u,v,dt))return false;if(l.mxBike){if(l.mxState==="crash"||l.mxState==="recover")return false;for(const k in u.mxTrick||{})if(u.mxTrick[k]>.02&&vk[k]?.hands)return false}
 if(v.model==="escooter"){const k=lVt(u),b=k.spine,s=t93b.set(0,0,1).transformDirection(v._bm);for(const[c,a]of[[b,-.2],[k.head,.16]])if(c){const w=c.parent.getWorldQuaternion(new Vt),d=new Vt().setFromAxisAngle(s,a);c.quaternion.premultiply(w.clone().invert().multiply(d).multiply(w));c.updateWorldMatrix(false,true)}}
 const o=H93.out;if(!holds93(P.vehicleRenderer,v,v._bm,o))return !!l.sits93;const A=u.arms;["R","L"].forEach((s,i)=>{const h=o.hands[i],w=A.wristFor(s,h.p,h.F,h.N);A.reach(s,w,h.F,h.N,h.pole,1);A.grip(s,h.rimC,h.rimT,h.rimR+.009,h.thumb,1)});return true}
// the kart's stand-in driver makes room for him, and a kart left standing is empty
function own93(k,v){const on=f1man93(v);if(k.own93===on)return;k.own93=on;k.torso.visible=on;for(const a of k.arms)a.up.visible=a.fore.visible=on}
// off his feet: the first-person walking view ends here, and his body is shown again
const out93=B=>{(B.firstPerson||B.scopeActive)&&B.offFoot()};
