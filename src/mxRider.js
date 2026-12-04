// Runtime contact IK for Cal's existing Meshy skeleton and the shared street NPC skeleton.
// The original ride/sit clip supplies the finger and torso pose; the bike supplies hand/foot contacts.
// Local rig axes: +Z forward, +X left, +Y up. Model-specific calibration is kept in one place.
import {Vector3, Quaternion} from 'three/webgpu';
import {mxPoseState} from './mxMotion.js';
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
export function setMxActor(a,v) {
  a.mxBike=v; a.mxState=mxPoseState(v);a.helmet=true;a.mxHelmet=true;
  a.x=v.x;a.y=v.y||0;a.z=v.z;a.heading=v.heading;
  a.pose='ride';a.bank=v._sus?.bank||0;a.tiltX=-(v.pitch||0);a.speed=a.speedNow=a.gaitSpeed=0;
  const t=v._mx?.crash||0;
  if(t>0){const side=v._mx.side||1,progress=clamp((3.7-t)/.55,0,1);
    a.x-=Math.sin(v.heading)*side*progress*1.25;a.z+=Math.cos(v.heading)*side*progress*1.25;
    a.y=v._mx.crashGround??v.y??0;a.bank=0;a.tiltX=0;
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
  const steer=clamp(v.player?(v.steer||0):(v.steerVis||0),-.48,.48);
  for(const [s,arm,leg] of [[1,bones.left,bones.lf],[-1,bones.right,bones.rf]]){
    const sx=s*.34, barZ=.39, barY=1.12;
    const gx=sx*Math.cos(steer)+barZ*Math.sin(steer), gz=barZ*Math.cos(steer)-sx*Math.sin(steer);
    solve(arm,at(gx,barY,gz),at(s*.68,.98,-.05+p[2]));
    const down=a.mxState==='idle'&&s===1;
    solve(leg,at(s*(down?.27:.22),down?.11:.44,down?-.08:-.03),at(s*.44,.70,.65));
  }
  root.updateMatrixWorld(true);return true;
}
