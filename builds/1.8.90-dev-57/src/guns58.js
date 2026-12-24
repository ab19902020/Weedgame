// The new guns and first-person hands in the game (dev-58): measurements per model, materials, the hands' part in every shot, reload, throw and swing
function guns58(items){for(const w of items){const f=w.file||{grenade:"frag58",sticky:"sticky58"}[w.key],D=G58D[f];if(!D)continue;w.file=f;w.d58=D;w.scale=D.scale;w.muzzle=D.muzzle;if(D.kind==="throw")continue;w.grip=D.grip;w.gripAxis=D.gripAxis;for(const k of["fore","butt","sight","blade"])if(D[k])w[k]=D[k]}return items}
var HP58={pistol:[.076,-.114,-.345],ar:[.115,-.135,-.30],ak:[.115,-.135,-.30],pump:[.115,-.135,-.28],mp5:[.115,-.135,-.31],uzi:[.115,-.13,-.33],break:[.11,-.15,-.30],bolt:[.12,-.14,-.28],rpg:[.17,-.12,-.30],throw:[.13,-.15,-.36],knife:[.15,-.15,-.36]};
var rigs58=null,mats58={},lib58=()=>rigs58||=rig58({Vector3:G,Quaternion:Vt,Matrix4:zt,Euler:Is});
function mat58(name){
  if(mats58[name])return mats58[name];const m=mats58[name]=new vt({vertexColors:true}),k=name.slice(4),u=Te("uv1","vec2");m.name=name;m.metalnessNode=u.x;m.roughnessNode=u.y;m.userData.countyFinish=true;
  const L=new Va,tx=(f,c)=>{const t=L.load("weapons/tex/"+f+".webp");t.wrapS=t.wrapT=Ss;t.flipY=false;t.anisotropy=4;if(c)t.colorSpace=ie;return t};
  m.normalMap=tx(k+"_n");m.normalScale.set(k==="grip"?1:.35,k==="grip"?1:.35);if(k==="wood")m.map=tx("wood_c",1);return m}
function dress58(o,arms){o.traverse(l=>{if(!l.isMesh)return;l.frustumCulled=false;const g=l.geometry;for(const n of["position","normal"]){const a=g.attributes[n];if(a&&!(a.array instanceof Float32Array)){const f=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){f[i*3]=a.getX(i);f[i*3+1]=a.getY(i);f[i*3+2]=a.getZ(i)}g.setAttribute(n,new Ye58(f,3))}}
  if(!arms&&/^G58_/.test(l.material?.name||""))l.material=mat58(l.material.name)})}
// a red dot rides on a pistol's slide
function slide58(r,w){if(w.d58?.kind!=="pistol")return;const o=r.getObjectByName("optic"),s=r.getObjectByName("g_slide");if(!o||!s)return;r.updateMatrixWorld(true);s.attach(o)}
// how a reload goes: its length and the moments its sounds come
function plan58(w,left){const D=w.d58,R=lib58();if(!D||!R.ACT[D.kind])return null;const dry=left<=0,need=Math.max(1,Math.min(4,w.mag-left));if(D.kind==="pump"){const a=R.shells(need,dry),d=w.reload*(.36+.16*need);return{n:"shells",d,o:{n:need,dry},cues:a.cues.map(([n,u])=>[n,u*d])}}
  const n=dry&&R.ACT[D.kind].empty?"empty":"reload",a=R.ACT[D.kind][n];if(!a)return null;const d=w.reload*(a.k||1);return{n,d,cues:a.cues.map(([c,u])=>[c,u*d])}}
var Fp58=class{
  constructor(C){this.C=C;this.G=C.G;this.root=null;this.state=0;this.rig=null;this.seen=new Set;this.falls=[];this.busy=0;this.key=null;this.on=false;this.side=1}
  load(){if(this.state)return;this.state=1;new os().load("characters/fparms.glb",t=>{const e=t.scene;dress58(e,true);e.traverse(l=>{if(l.isMesh){l.castShadow=false;l.receiveShadow=true}});this.rig=new(lib58().Rig)(e,null);if(!this.rig.ok){this.state=3;return}e.visible=false;this.root=e;this.G.scene.add(e);this.state=2},void 0,t=>{console.warn("First-person arms failed to load",t);this.state=3})}
  hide(){if(this.root)this.root.visible=false;if(!this.on)return;this.on=false;this.flush();const r=this.rig;if(r?.gun){for(const k in r.n){const x=r.n[k];x.o.position.copy(x.p);x.o.quaternion.copy(x.q);x.o.visible=k!=="shell"}r.gun=null;r.act=null}this.key=null}
  flush(){const q=this.queue;if(q){this.queue=null;this.C.fireProjectile(q[0],q[1])}}
  live(t){return this.on&&t===this.G.brothers.active&&this.rig?.gun}
  shot(w,s,t){if(this.live(t)&&w.d58&&!w.d58.kind.match(/throw|knife/)){this.rig.shot();if(w.pump||w.bolt)this.rig.cycle();this.hot=1.3}}
  toss(t,w){if(!this.live(t)||w.d58?.kind!=="throw")return false;this.flush();this.queue=[t,w];this.rig.play("toss");return true}
  slash(t){if(this.live(t)&&this.rig.D.kind==="knife"){this.side=-this.side;this.rig.play(this.side>0?"stab":"slash",.42)}}
  // the gun's own part of the action this frame; null while the hands are not here yet
  before(w,s,dt,aim,run,speed){
    this.load();if(this.state!==2||!w.d58)return null;const R=this.rig,D=w.d58,G0=this.G;this.on=true;
    if(this.key!==w.key||R.gun!==s.gun){const swap=this.key!==w.key;this.flush();R.use(s.gun,D,w.key);this.key=w.key;this.relId=s.relId58;if(swap){R.draw(!this.seen.has(w.key));this.seen.add(w.key)}}
    const mag=s.mag[w.key]??w.mag,rel=s.reloadT>0&&s.rl58;
    if(rel&&(this.relId!==s.relId58||!R.act?.rel)){this.relId=s.relId58;const p=s.rl58;if(R.play(p.n,p.d,p.o))R.act.rel=true}else if(!rel&&R.act?.rel)R.stop(.1);
    if(R.act?.rel)R.act.t=Math.max(0,s.rl58.d-s.reloadT-dt);
    R.locked=D.kind==="pistol"&&mag===0;R.lockB=mag===0;R.spent=mag===0;
    this.hot=Math.max(0,(this.hot||0)-dt);const act=R.act;if(act&&!act.rel&&act.a.idle&&(aim>.1||run>.3))R.stop(.12);
    const b=G0.brothers.me,o=R.step(dt,{still:aim<.05&&speed<.3&&!this.hot&&!G0.wanted?.level&&D.kind!=="throw"&&!G0.countyCab?.acting,cue:c=>this.C.sample(c,b.x,b.y+1.3,b.z,.45)});
    R.offT=aim>.12||this.hot>0||D.kind==="throw"||D.kind==="knife"?0:1;R.pull=s.fireT>0&&w.automatic&&this.hot>1.2?1:0;
    if(this.queue&&(!R.act||R.act.n!=="toss"||R.u>.4))this.flush();
    const f=R.act?R.f:null,want=f&&(R.act.rel||R.act.a.idle)?1:0;this.busy+=(want-this.busy)*Math.min(1,dt*(want?14:7));
    return{g:o.g,free:1-this.busy}}
  after(h,pos,q){const R=this.rig,P={p:pos,q};R.dt=R.dt||.016;R.pose({p:h.position,q:h.quaternion},P);return P}
  // magazines and cases that are let go
  events(s){this.rig.events(0,(k,o,fling)=>{if(!o)return;o.updateWorldMatrix(true,false);const c=o.clone(true),h=this.G.camera,side=new G(-1,0,0).applyQuaternion(h.quaternion),back=new G(0,0,1).applyQuaternion(h.quaternion);o.matrixWorld.decompose(c.position,c.quaternion,c.scale);c.visible=true;c.traverse(l=>{l.castShadow=true});this.G.scene.add(c);
      const v=k==="mag"?side.multiplyScalar(.25+fling*.9).add(new G(0,-.5-fling*.5,0)):back.multiplyScalar(1.5+Math.random()*.5).addScaledVector(side,(Math.random()-.5)*.6).add(new G(0,1.5+Math.random()*.4,0));
      this.falls.push({o:c,v,w:new G((Math.random()-.5)*5,(Math.random()-.5)*5,(Math.random()-.5)*5+fling*4),t:0,ax:k==="mag"?new G(...this.rig.D.mag.ax):new G(0,0,1),rest:0});while(this.falls.length>7)this.G.scene.remove(this.falls.shift().o)})}
  drops(dt){for(let i=this.falls.length-1;i>=0;i--){const f=this.falls[i];f.t+=dt;if(f.t>14){this.G.scene.remove(f.o);this.falls.splice(i,1);continue}if(f.rest>1)continue;const p=f.o.position,y=(this.G.tiles?.ground?.(p.x,p.z,p.y+.3)??p.y-1)+.012;
      if(!f.rest){f.v.y-=9.81*dt;p.addScaledVector(f.v,dt);f.o.quaternion.premultiply(Q58.setFromEuler(E58.set(f.w.x*dt,f.w.y*dt,f.w.z*dt)));if(p.y<=y){p.y=y;if(f.v.y<-1.1){f.v.y*=-.28;f.v.x*=.5;f.v.z*=.5;f.w.multiplyScalar(.5);if(!f.hit){f.hit=1;this.G.audio?.tap?.("tile",.12,1.7)}}else f.rest=.01}}
      else{f.rest+=dt*4;const a=f.ax.clone().applyQuaternion(f.o.quaternion),b=a.clone();b.y=0;if(b.lengthSq()<1e-4)b.set(1,0,0);b.normalize();f.o.quaternion.premultiply(new Vt().slerp(Q58.setFromUnitVectors(a,b),Math.min(1,dt*14)));p.y=y}}}
};
var Q58=new Vt,E58=new Is;
// where a spent case leaves a gun, and which way
function eject58(w,a,at,dir){const D=w.d58;if(!D?.eject)return false;at.set(D.eject[0],D.eject[1],D.eject[2]).multiplyScalar(D.scale).applyQuaternion(a.gunQ).add(a.gun.position);dir.set(D.ejectDir[0],D.ejectDir[1],D.ejectDir[2]).normalize().applyQuaternion(a.gunQ);return true}
// Cal wears the same gloves from outside: the skin of the hands is darkened to fabric, the fingertips to leather
function gloves58(t,scene){if(t!=="cal")return;scene.traverse(m=>{if(!m.isSkinnedMesh||m.geometry.attributes.color)return;const B=m.skeleton.bones,k=B.map(b=>/_(Index|Mid|Ring|Pinky|Thumb)3$/.test(b.name)?2:/_(Hand|Index\d|Mid\d|Ring\d|Pinky\d|Thumb\d)$/.test(b.name)?1:0),J=m.geometry.attributes.skinIndex,W=m.geometry.attributes.skinWeight,c=new Float32Array(J.count*3).fill(1);let any=0;
  for(let i=0;i<J.count;i++){let h=0,f=0;for(let q=0;q<4;q++){const w=W.getComponent(i,q),z8=k[J.getComponent(i,q)];if(z8){h+=w;if(z8>1)f+=w}}if(h>.6){any++;const l=f>.6;c[i*3]=l?.62:.055;c[i*3+1]=l?.42:.065;c[i*3+2]=l?.28:.09}}
  if(any){m.geometry.setAttribute("color",new Ye58(c,3));m.material=m.material.clone();m.material.vertexColors=true}})}
