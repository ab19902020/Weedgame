// Dirt-bike-only motion and 12 rider states. Metres, seconds, radians.
export const MX_STATES = Object.freeze(['idle','ride','accelerate','brake','left','right','stand','takeoff','air','land','crash','recover']);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function mxControl(v,ctl) {
  if (!ctl || v.model !== 'dirtbike') return ctl;
  const m=v._mx;
  if (m?.crash>0) return {...ctl,throttle:0,brake:1,steer:0,handbrake:false};
  if (m?.air) return {...ctl,throttle:Math.max(0,ctl.throttle||0)*.1,brake:0,steer:(ctl.steer||0)*.08,handbrake:false};
  // A dirt bike has no reverse gear or car-style handbrake. A rear brake is still useful on dirt.
  return {...ctl,throttle:Math.max(0,ctl.throttle||0),brake:Math.max(ctl.brake||0,ctl.handbrake?.34:0),handbrake:false};
}
// (v1.3.1) how long a spill lasts: thrown and tumbling (Cal's bike_crash clip), up again, a jog back to the bike
export const MX_CRASH=4.6;
export function mxImpact(v,impact) {
  if(v.model!=='dirtbike'||!(impact>=6.5))return false;
  const m=v._mx ||= {};
  if(m.crash>0 || m.cool>0)return false;
  m.crash=MX_CRASH; m.cool=6; m.air=false; m.vy=0; m.land=0;
  m.side=Math.sign(v.ph?.w||v.steer||1); m.crashGround=m.ground??v.y??0;
  // (v1.3.1) the rider's throw (mxRider.js): from where the bike was, the way it was going, as fast
  const vx=v.ph?.vx??Math.cos(v.heading)*(v.sp||0), vz=v.ph?.vz??Math.sin(v.heading)*(v.sp||0);
  m.thr={x:v.x,z:v.z,y:v.y??m.crashGround,h:Math.hypot(vx,vz)>1?Math.atan2(vz,vx):v.heading,sp:Math.hypot(vx,vz)};
  return true;
}
// (v1.3.6) a landing's hardness, m/s: the bike's fall less the ground's own fall beneath it (most of it: the
// suspension still takes a landing on a slope), and the fall it takes to come off
export const MX_LAND=9;
export const mxLanding=(vy,groundV)=>Math.max(0,-vy+Math.min(0,groundV)*.85);
export function mxFlight(v,ty,grade,sp,dt) {
  const m=v._mx ||= {};
  const stale=m.x==null||Math.hypot(v.x-m.x,v.z-m.z)>Math.max(4,sp*dt*3);
  if(stale){m.ground=ty;m.vy=0;m.air=false;m.slopeV=0;m.land=0;m.takeoff=0;}
  m.x=v.x;m.z=v.z;
  m.crash=Math.max(0,(m.crash||0)-dt);m.cool=Math.max(0,(m.cool||0)-dt);
  m.land=Math.max(0,(m.land||0)-dt);m.takeoff=Math.max(0,(m.takeoff||0)-dt);
  const slope=clamp((ty-(m.ground??ty))/Math.max(.001,dt),-12,12), old=m.slopeV||0;
  let y=v.y;
  if(!m.air&&!stale&&sp>6&&!m.crash && ((old>1.4&&slope<old-1.35&&grade<.13)||y-ty>.18+sp*dt*.15)){
    m.air=true;m.vy=clamp(old,0,6.5);m.takeoff=.16;
  }
  if(m.air){
    m.vy-=9.81*dt; y+=m.vy*dt;
    // (v1.3.6) how hard it lands is against the ground it lands on: touching down on a jump's far side, falling
    // away under the wheels, is soft; flat (or into a face) from up high is what throws the rider (MX_LAND)
    if(y<=ty){const hard=mxLanding(m.vy,slope);m.air=false;m.vy=0;m.land=.25+Math.min(.22,hard*.025);y=ty;
      if(hard>MX_LAND)mxImpact(v,hard);
    }
  } else y=ty;
  m.ground=ty;m.slopeV=slope;
  return y;
}
export function mxPoseState(v) {
  const m=v._mx||{}, ph=v.ph||{}, speed=Math.abs(v.sp??v.v??0), bank=v._sus?.bank||0;
  if(m.crash>0)return m.crash>1.55?'crash':'recover';
  if(m.takeoff>0)return 'takeoff'; if(m.air)return 'air'; if(m.land>0)return 'land';
  if(speed<.65)return 'idle';
  if(Math.abs(bank)>.14)return bank>0?'right':'left';
  if((ph.brk||0)>.32)return 'brake';
  if((ph.thr||0)>.64 && (ph.ax||0)>1.2)return 'accelerate';
  if(speed>5&&(ph.soft||Math.abs(v.pitch||0)>.09))return 'stand';
  return 'ride';
}
