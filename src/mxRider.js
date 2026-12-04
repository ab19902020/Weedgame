// Runtime contact IK for Cal's existing Meshy skeleton and the shared street NPC skeleton.
// The original ride/sit clip supplies the finger and torso pose; the bike supplies hand/foot contacts.
// Local rig axes: +Z forward, +X left, +Y up. Model-specific calibration is kept in one place.
import {Vector3, Quaternion} from 'three/webgpu';
import {mxPoseState, MX_CRASH} from './mxMotion.js';
import {PATHS, fAt} from './falls.js';
// (v1.3.1) Cal's bike_crash clip (Meshy, retargeted on to his rig: thrown forward off the pegs, a somersault on landing
// and a roll to a stop on his front): where his hips went, forward in metres, at 17 even steps through it (printed by
// tools/characters/prepare-meshy-hero.mjs; falls.js PATHS). It's played from 0.2 s (as he leaves the seat), a touch quick, until he's
// down (BC.len seconds), then he gets up
const PATH=PATHS.bike_crash, pathAt=t=>fAt(PATH,t);
export const BC={start:.2,scale:1.05,len:2.35};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z);
const find=(b,...names)=>names.map(n=>b.getObjectByName(n)).find(Boolean);
const profiles={
 idle:[.96,-.19,0,0],ride:[.96,-.19,.03,0],accelerate:[.99,-.13,.16,0],
 brake:[.95,-.25,-.09,0],left:[.99,-.15,.05,.09],right:[.99,-.15,.05,-.09],
 stand:[1.19,-.10,.12,0],takeoff:[1.12,-.13,.16,0],air:[1.17,-.16,.13,0],
 land:[1.03,-.15,.20,0],crash:[.96,-.19,0,0],recover:[.96,-.19,0,0]
};
// Move a bone so its child points in the desired world direction, without changing bone lengths.
function aim(b,child,dir) {
  const a=b.getWorldPosition(V()), c=child.getWorldPosition(V()).sub(a);
  if(c.lengthSq()<1e-9||dir.lengthSq()<1e-9)return;
  const world=new Quaternion().setFromUnitVectors(c.normalize(),dir.normalize());
  const parent=b.parent.getWorldQuaternion(new Quaternion());
  b.quaternion.premultiply(parent.clone().invert().multiply(world).multiply(parent));
  b.updateWorldMatrix(false,true);
}
function solve(chain,target,pole) {
  const [a,b,c]=chain;if(!a||!b||!c)return;
  const A=a.getWorldPosition(V()),B=b.getWorldPosition(V()),C=c.getWorldPosition(V());
  const l=A.distanceTo(B), k=B.distanceTo(C);if(l<.001||k<.001)return;
  const D=target.clone().sub(A),len=D.length();if(len<.001)return;
  D.divideScalar(len);
  const d=clamp(len,Math.abs(l-k)+.001,l+k-.001);
  const P=pole.clone().sub(A);P.addScaledVector(D,-P.dot(D));
  if(P.lengthSq()<1e-7)P.set(0,1,0).addScaledVector(D,-D.y);
  if(P.lengthSq()<1e-7)return;P.normalize();
  const along=(l*l+d*d-k*k)/(2*d), perpendicular=Math.sqrt(Math.max(0,l*l-along*along));
  const elbow=A.clone().addScaledVector(D,along).addScaledVector(P,perpendicular);
  aim(a,b,elbow.sub(A));aim(b,c,A.clone().addScaledVector(D,d).sub(b.getWorldPosition(V())));
}
function rig(slot) {
  if(slot.mxRig)return slot.mxRig;
  const b=slot.body;
  const limb=(s,k)=>k==='arm'?[find(b,s+'Arm',s==='Left'?'L_Upperarm':'R_Upperarm','Upper_Arm_'+s[0]),find(b,s+'ForeArm',s==='Left'?'L_Forearm':'R_Forearm','Lower_Arm_'+s[0]),find(b,s+'Hand',s==='Left'?'L_Hand':'R_Hand','hand_'+s[0])]:[find(b,s+'UpLeg','Upper_Leg_'+s[0]),find(b,s+'Leg','Lower_Leg_'+s[0]),find(b,s+'Foot','Foot_'+s[0])];
  return slot.mxRig={hips:find(b,'Hips'),head:find(b,'Head'),spine:find(b,'Spine02','Chest','Spine'),left:limb('Left','arm'),right:limb('Right','arm'),lf:limb('Left','leg'),rf:limb('Right','leg')};
}
// (v1.3.1) Off over the bars: thrown clear the way the bike was going (mxMotion.js mxImpact keeps where from and how
// fast), a tumble and a slide along the ground, lying there a moment, up again and a jog back to the bike. a.mxCrash
// says which (riggedPeople.js picks the clip: thrown, knocked down, getting up, running). ground(x, z): the height
// under him (the track's own, or the terrain)
export function setMxActor(a,v,ground) {
  a.mxBike=v; a.mxState=mxPoseState(v);a.helmet=true;a.mxHelmet=true;a.mxCrash=null;
  a.x=v.x;a.y=v.y||0;a.z=v.z;a.heading=v.heading;
  a.pose='ride';a.bank=v._sus?.bank||0;a.tiltX=-(v.pitch||0);a.speed=a.speedNow=a.gaitSpeed=0;
  const m=v._mx, t=m?.crash||0;
  if(t>0){
    const T=m.thr||{x:v.x,z:v.z,y:v.y||0,h:v.heading,sp:6}, tau=MX_CRASH-t, side=m.side||1, h=T.h+side*.22;
    // thrown: along the clip's own path (it carries him 3.2 m from the seat, over and down into a roll), stretched
    // for the speed he came off at, and lifted higher the faster that was (the clip has its own hop off the pegs)
    const k=clamp(T.sp*.2,.8,2.6), ct=Math.min(BC.start+tau*BC.scale,PATH.dur), f=(pathAt(ct)-pathAt(BC.start))*k;
    const fly=clamp((T.sp-7)*.07,0,.9)*Math.sin(Math.PI*clamp(tau/.95,0,1));
    let x=T.x+Math.cos(h)*f, z=T.z+Math.sin(h)*f, hd=h;
    a.mxCrash=t>MX_CRASH-BC.len?'throw':t>.85?'stand':'run'; a.mxCrashT=tau;
    if(a.mxCrash==='run'){
      // back to the bike: from where he got up to beside its seat
      const g=1-t/.85, e=g*g*(3-2*g), bx=v.x-Math.sin(v.heading)*side*.55, bz=v.z+Math.cos(v.heading)*side*.55;
      hd=Math.atan2(bz-z,bx-x); x+=(bx-x)*e; z+=(bz-z)*e;
      if(g>.8){const q=(g-.8)/.2;hd=Math.atan2(Math.sin(hd)*(1-q)+Math.sin(v.heading)*q,Math.cos(hd)*(1-q)+Math.cos(v.heading)*q);}
      a.speed=a.speedNow=a.gaitSpeed=3.5;
    }
    a.x=x;a.z=z;a.heading=hd;
    a.y=(ground?.(x,z)??m.crashGround??v.y??0)+fly;a.bank=0;a.tiltX=0;
  }
}
export function clearMxActor(a){a.mxBike=null;a.mxState=null;a.mxHelmet=false;a.helmet=false;a.tiltX=0;}
export function applyMxPose(slot,a,dt) {
  if(!a.mxBike||a.mxState==='crash'||a.mxState==='recover'){slot.mxBlend=null;return false;}
  const bones=rig(slot);if(!bones.hips)return false;
  const goal=profiles[a.mxState]||profiles.ride;
  const p=slot.mxBlend ||= goal.slice();const blend=1-Math.exp(-Math.max(0,dt)*12);
  for(let i=0;i<p.length;i++)p[i]+=(goal[i]-p[i])*blend;
  const root=slot.root, v=a.mxBike;
  root.updateMatrixWorld(true);
  const origin=root.getWorldPosition(V()), q=root.getWorldQuaternion(new Quaternion());
  const bikeM=v._bm; // actual sprung model pose (vehicleRenderer.draw precedes rider draw)
  const at=bikeM?(x,y,z)=>V(z,y,-x).applyMatrix4(bikeM):(x,y,z)=>V(x,y,z).applyQuaternion(q).add(origin);
  if(bikeM){const bp=V(),bq=new Quaternion(),bs=V();bikeM.decompose(bp,bq,bs);root.quaternion.copy(bq).multiply(new Quaternion().setFromAxisAngle(V(0,1,0),Math.PI/2));root.updateMatrixWorld(true);}
  // Seat/pegs/grips are in bike metres, not scaled with the person's body.
  const hip=at(p[3],p[0],p[1]);const actual=bones.hips.getWorldPosition(V());
  root.position.add(hip.sub(actual));root.updateMatrixWorld(true);
  // Weight shift on the chest, keeping the head from pitching with it. IK reapplies both grip contacts below.
  if(bones.spine){const axis=V(1,0,0).applyQuaternion(root.quaternion),turn=new Quaternion().setFromAxisAngle(axis,p[2]);const pp=bones.spine.parent.getWorldQuaternion(new Quaternion());bones.spine.quaternion.premultiply(pp.clone().invert().multiply(turn).multiply(pp));bones.spine.updateWorldMatrix(false,true);}
  // (v1.3.1) Cornering as a motocross rider does: the bike leant over under him, his body kept nearer upright (the
  // hips on the seat, the chest and head brought back towards level), the inside foot off its peg and out forwards by
  // the front wheel, the outside elbow up. lean: how far over the bike is (+ right), in = which side's the inside.
  const bank=a.mxBike._sus?.bank||0, grounded=!/takeoff|air|land/.test(a.mxState);
  const lean=grounded?clamp(bank,-.9,.9):0, k=clamp((Math.abs(lean)-.16)/.3,0,1), inS=lean>0?-1:1;
  slot.mxLeg=(slot.mxLeg||0)+((Math.abs(v.sp||0)>3.5?k:0)-(slot.mxLeg||0))*blend*.6;
  if(Math.abs(lean)>.02){
    const fwd=V(0,0,1).applyQuaternion(root.quaternion), up=V(0,1,0).applyQuaternion(root.quaternion);
    const want=V(0,1,0).addScaledVector(fwd,-fwd.y).normalize(), full=new Quaternion().setFromUnitVectors(up,want);
    const roll=(b,f)=>{if(!b)return;const q=new Quaternion().slerp(full,f),pp=b.parent.getWorldQuaternion(new Quaternion());b.quaternion.premultiply(pp.clone().invert().multiply(q).multiply(pp));b.updateWorldMatrix(false,true);};
    roll(bones.spine,.42);roll(bones.head,.38);
  }
  // (the grips are on the bars, which don't turn on the model: only the front wheel steers)
  for(const [s,arm,leg] of [[1,bones.left,bones.lf],[-1,bones.right,bones.rf]]){
    const sx=s*.34, barZ=.39, barY=1.12, outside=s!==inS&&k>0?k:0;
    solve(arm,at(sx,barY,barZ),at(s*(.68+outside*.12),.98+outside*.22,-.05+p[2]));
    const down=a.mxState==='idle'&&s===1, out=s===inS?slot.mxLeg:0;
    const fx=s*(down?.27:.22+out*.2), fy=down?.11:.44-out*.16, fz=down?-.08:-.03+out*.5;
    solve(leg,at(fx,fy,fz),at(s*(.44+out*.12),.70,.65+out*.2));
  }
  root.updateMatrixWorld(true);return true;
}
