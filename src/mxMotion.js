// Dirt-bike-only motion and 12 rider states. Metres, seconds, radians.
import {MX_G,MX_VY_MAX,MX_TAKEOFF_K,JUMP_ASSIST,mxGround,mxTakeoff,mxAir,mxLand,mxPredict,mxAiAir} from './mxTricks.js';
export const MX_STATES = Object.freeze(['idle','ride','accelerate','brake','left','right','stand','takeoff','air','land','crash','recover']);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function mxControl(v,ctl) {
  if (!ctl || v.model !== 'dirtbike') return ctl;
  const m=v._mx;
  if (m?.crash>0) return {...ctl,throttle:0,brake:1,steer:0,handbrake:false};
  if (m?.air) return {...ctl,throttle:Math.max(0,ctl.throttle||0)*.1,brake:0,steer:(ctl.steer||0)*.08,handbrake:false};
  // A dirt bike has no reverse gear or car-style handbrake. A rear brake is still useful on dirt. (v1.4.3: held on the
  // brake at a standstill, the rider puts his feet down and walks it backwards: carPhysics.js's walk-back)
  // (v1.4.8) the rider's weight on the ground, as the console motocross games have it: forward on the bars the front
  // bites and it turns in harder, sat back it pushes on wide; leant to the inside it turns tighter (even with the bars
  // straight: steered with the body). The rear brake (R1) is kept apart from the front, for the slide (carPhysics.js),
  // and the clutch held (L1) takes the drive off the back wheel (the engine revs free: carPhysics.js the launch)
  const lean=clamp(ctl.lean||0,-1,1), body=clamp(ctl.body||0,-1,1);
  const steer=clamp((ctl.steer||0)*(1+.28*Math.max(0,lean)-.3*Math.max(0,-lean))+body*.38,-1,1);
  const thr=(ctl.throttle||0)<0?ctl.throttle:ctl.clutch?0:Math.max(0,ctl.throttle||0);
  return {...ctl,steer,throttle:thr,brake:Math.max(ctl.brake||0,ctl.handbrake?.34:0),handbrake:false,rear:!!ctl.handbrake};
}
// (v1.4.8) the rear brake's slide: the back wheel locked and the bars turned, it steps out and the bike pivots round
// (yaw rate added, rad/s per second, fading in with the speed)
export const mxRearSlide=(steer,sp)=>sp>3?clamp(steer,-1,1)*2.6*Math.min(1,(sp-3)/6):0;
// (v1.4.8) the clutch: held while the throttle's open the engine revs free; let go on the revs (held a quarter of a
// second or more, throttle three quarters or more) it drives hard for a moment: a launch off the gate or out of a turn.
// Returns the push (m/s2) for pushT seconds, or 0
export function mxClutch(m,clutch,thr,sp,dt){
  if(clutch){m.clT=(m.clT||0)+dt;m.clRev=Math.max(m.clRev||0,thr);return 0;}
  const held=m.clT||0,rev=m.clRev||0;m.clT=0;m.clRev=0;
  if(held<.25||rev<.75||sp>16||m.air)return 0;
  return 7.5*(1-sp/16)+1.5;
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
// suspension still takes a landing on a slope), and the fall it takes to come off (racing.js's jump speeds; the flight
// itself judges its landings by mxLand, v1.3.5)
export const MX_LAND=9;
export const mxLanding=(vy,groundV)=>Math.max(0,-vy+Math.min(0,groundV)*.85);
// (v1.3.5) The flight: off a lip the bike is thrown up by the face it rode (the pop and the scrub, mxTricks.js), flies
// under a touch less than gravity while the rider pitches it, whips it and throws tricks, and the landing is judged.
// env: { slope (the ground's pitch under it now), probe(x, z) (the ground's height anywhere, for where it'll come
// down), jump(y) (the venue's jump it's leaving, if it is: motocross.js jumpAt, its lip and its landing) }. m.ev is this frame's moment, if it had one: { type: 'takeoff' | 'land', ... } (carPhysics.js acts on the
// landing's speed, mxFx.js shows and sounds it). A rival's rider (not v.player) flies by mxAiAir and lands true.
// (v1.6.1) the springs. Off a bump (not one of a venue's jumps) the bike leaves the ground at the crest only if the
// face it came up was a real one, MX_SKIM_H high or more (a mound, a ramp), and the body's still rising on its springs
// (the ground's rise smoothed over MX_SPRING s) at more than MX_SKIM m/s: whoops, rollers, logs and braking bumps (half a
// metre or less) are ridden over, the body skimming the tops on its springs (below), the wheels on the dirt, steering
// and driving, as a rider takes whoops flat out. Before, the bike was thrown off every one: at 18 m/s off Winnersh's
// whoops a second and a half in the air, steering and throttle gone, into the tuff blocks of the bend after them
export const MX_SPRING=.12, MX_SKIM=1.6, MX_SKIM_H=.62, MX_REACH=.24;
// (v1.6.1) a venue jump's flight aimed at its landing: the track bends on under a long jump (a triple's 30 m of air
// round a gentle curve came down 5 m off the side of its landing). The turn (rad, at most MX_AIM) from the way it's
// flying to the landing's middle, as far across it as the bike was across the lip (its lane kept), for the share of it
// the assist takes (`share`: yours with the assists on, every rival's); spread over the start of the flight by
// carPhysics.js
export const MX_AIM=.26;
export function mxAimTurn(v,J,share){
  if(!J?.lo||!J?.hi||!J?.lip||!(share>0))return 0;
  const vx=v.ph?.vx??Math.cos(v.heading), vz=v.ph?.vz??Math.sin(v.heading);
  let fx=J.lo.x-J.lip.x, fz=J.lo.z-J.lip.z; const fl=Math.hypot(fx,fz)||1; fx/=fl; fz/=fl;
  let dx=J.hi.x-J.lo.x, dz=J.hi.z-J.lo.z; const dl=Math.hypot(dx,dz)||1; dx/=dl; dz/=dl;
  const off=clamp(-fz*(v.x-J.lip.x)+fx*(v.z-J.lip.z),-4,4);
  const tx=(J.lo.x+J.hi.x)/2-dz*off, tz=(J.lo.z+J.hi.z)/2+dx*off;
  let e=Math.atan2(tz-v.z,tx-v.x)-Math.atan2(vz,vx); e=Math.atan2(Math.sin(e),Math.cos(e));
  return clamp(e,-MX_AIM,MX_AIM)*clamp(share,0,1);
}
// (v1.6.1) the rider's weight in the air: a whip laid out to one side carries the bike's flight round that way a
// little (rad/s at a full whip), so you can steer for a landing that bends away; the assist straightens the whip
// before it lands, as before
export const MX_AIR_TURN=.3;
export function mxFlight(v,ty,grade,sp,dt,env) {
  const m=v._mx ||= {};
  const stale=m.x==null||Math.hypot(v.x-m.x,v.z-m.z)>Math.max(4,sp*dt*3);
  if(stale){m.ground=ty;m.vy=0;m.air=false;m.slopeV=0;m.bvy=0;m.sy=ty;m.svy=0;m.land=0;m.takeoff=0;m.tr={};m.whip=0;m.yaw=0;m.aimTurn=0;}
  m.x=v.x;m.z=v.z;m.ev=null;
  m.crash=Math.max(0,(m.crash||0)-dt);m.cool=Math.max(0,(m.cool||0)-dt);
  m.land=Math.max(0,(m.land||0)-dt);m.takeoff=Math.max(0,(m.takeoff||0)-dt);m.wobble=Math.max(0,(m.wobble||0)-dt);
  const inp=m.inp||{}, slope=clamp((ty-(m.ground??ty))/Math.max(.001,dt),-14,14), old=m.slopeV||0, bvy=m.bvy??old;
  let y=v.y;
  // (the ground falling away under it: from where it was, not from the body skimming above it)
  const crest=old>1.4&&slope<old-1.35&&grade<.13, drop=(m.air?y:m.ground??y)-ty>.18+sp*dt*.15+Math.max(0,-old)*dt;
  if(!m.air&&!stale&&sp>6&&!m.crash&&(crest||drop)){
    // (the jump it's leaving, if it's one of a venue's: thrown off at its lip's angle, whatever the frame rate caught
    // of the face, and the landing it's built for, for the take-off assist; anything else, as the ground was rising,
    // or (v1.6.1) off a bump's crest as the body was, on its springs)
    const W=env?.jump?.(y), popped=(m.relT??9)<.35&&(m.relLoad||0)>.15;
    const vy0=W?MX_TAKEOFF_K*sp*Math.tan(W.jump.f.lip??.44):drop?old:Math.min(old,bvy);
    // (a bump's crest: ridden over if it's a small one, unless the rider pumped the springs and let them go for it: the pop)
    if(W||drop||(vy0>MX_SKIM&&((m.riseH||0)>=MX_SKIM_H||popped))){
      const T=mxTakeoff(m,clamp(vy0,0,MX_VY_MAX),sp,v.pitch||0,inp,W&&{lo:W.lo,hi:W.hi});
      m.air=true;m.vy=T.vy;m.takeoff=.16;m.y0=y;m.ev={type:'takeoff',pop:T.pop,scrub:T.scrub,vy:T.vy,assist:T.assist,jump:W?.jump?.name||''};
      m.aimTurn=W?mxAimTurn(v,W.jump,clamp(inp.jump??1,0,1)*(v.player?JUMP_ASSIST:1)):0;
      if(!v.player)m.ai=null;
    }
  }
  if(m.air){
    // where it'll come down (the assist's aim, the landing gauge, a rival's whip): every frame for you, every third for them
    const vx=v.ph?.vx??Math.cos(v.heading)*sp, vz=v.ph?.vz??Math.sin(v.heading)*sp;
    if(env?.probe&&(v.player||!m.pred||(m.predN=(m.predN||0)+1)%3===0)) m.pred=mxPredict(v.x,y,v.z,vx,m.vy,vz,env.probe,v.heading);
    else if(m.pred) m.pred.t-=dt;
    const toLand=m.pred?.t??Infinity, aim=m.pred?.slope??0;
    let use=inp;
    if(!v.player){const a=mxAiAir(m,v._mxSkill??.8,toLand,Math.random,!!v.racer);use={steer:a.steer,tricks:a.tricks,throttle:inp.throttle||0,brake:0,lean:0,assist:1,bias:m.aiBias??(m.aiBias=(Math.random()-.5)*.3*(1-(v._mxSkill??.8)))};}
    mxAir(m,use,dt,aim,toLand);
    // (the fall stepped exactly: the mean of the vertical speed over the frame, so the flight is the same parabola at any frame rate)
    const vyA=m.vy; m.vy-=MX_G*dt; y+=(vyA+m.vy)*.5*dt; m.hi=Math.max(m.hi||0,y-ty);
    if(y<=ty){
      const L=mxLand(m,env?.slope??Math.atan(grade||0),m.vy,sp);
      m.air=false;m.vy=0;y=ty;m.pred=null;m.aiBias=null;m.aimTurn=0;m.sy=ty;m.svy=slope;
      m.land=.25+Math.min(.22,L.vn*.025);m.wobble=L.wobble;
      m.ev={type:'land',...L};
      if(L.grade==='crash')mxImpact(v,Math.max(9,L.vn+6));
    }
  } else {
    // (v1.6.1) skimming: the body on its springs carries on over the dip after a sharp bump's top (falling as it
    // would), the forks reaching down into it as far as MX_REACH, and is caught by the next one: across whoops the
    // body rides the tops, the wheels pumping below it, instead of the whole bike dropping into every hollow
    // (never below the ground: the forks reach down, the body falls back onto them under gravity)
    let sy=m.sy??ty, svy=m.svy??0;
    if(sp<4||m.crash>0){sy=ty;svy=slope;}
    else{svy-=9.81*dt;sy+=svy*dt;if(sy<=ty){sy=ty;svy=Math.max(svy,slope);}else if(sy>ty+MX_REACH){sy=ty+MX_REACH;svy=Math.min(svy,slope);}}
    m.sy=sy;m.svy=svy;y=sy;
    mxGround(m,inp,dt);
  }
  // (the body's rise on its springs: the ground's, smoothed; in the air, its own. And how far the ground's risen since
  // it last levelled or fell: the height of the face it's on)
  m.bvy=m.air?m.vy:bvy+(slope-bvy)*(1-Math.exp(-dt/MX_SPRING));
  m.riseH=!m.air&&slope>.3?(m.riseH||0)+slope*dt:0;
  m.ground=ty;m.slopeV=slope;
  return y;
}
export function mxPoseState(v) {
  const m=v._mx||{}, ph=v.ph||{}, speed=Math.abs(v.sp??v.v??0), bank=v._sus?.bank||0;
  if(m.crash>0)return m.crash>1.55?'crash':'recover';
  if(m.takeoff>0)return 'takeoff'; if(m.air)return 'air'; if(m.land>0)return 'land';
  if(speed<.65||v.reversing)return 'idle';   // (v1.4.3: walking it backwards, sat up, feet down: mxRider.js)
  if(Math.abs(bank)>.14)return bank>0?'right':'left';
  if((ph.brk||0)>.32)return 'brake';
  if((ph.thr||0)>.64 && (ph.ax||0)>1.2)return 'accelerate';
  if(speed>5&&(ph.soft||Math.abs(v.pitch||0)>.09))return 'stand';
  return 'ride';
}
// ---------------------------------------------------------------- (v1.4.8) the handling, as the console bike games ride
// A motorbike doesn't turn the instant the bars do: it has to lean over first, and come up again out of it. The steering
// the player asks for is followed at the rate a bike tips in (quick at walking pace, slower and weightier at speed; a
// dirt bike flicks over faster than a road bike), and it stands back up a half quicker than it goes down. rad/s of the
// stick's -1..1 (carPhysics.js integrate, for your bike)
export const mxLeanRate=(model,u,back)=>(model==='dirtbike'?9/(1+Math.max(0,u)/14):7/(1+Math.max(0,u)/10))*(back?1.5:1);
export function mxLean(ph,model,steer,u,dt){
  const l=ph.lean||0, back=Math.abs(steer)<Math.abs(l)-1e-3||steer*l<0, r=mxLeanRate(model,u,back)*dt;
  return ph.lean=l+clamp(steer-l,-r,r);
}
// a berm: the track banked up round the outside of the turn pushes the tyres into it as a wall would, so the bike holds
// a far tighter, faster line round it (up to 1.6 times the grip); off-camber, leaning the wrong way, it slides out
// sooner. across: the rise of the ground per metre to the bike's right; turn: which way it's turning (+ right)
export function mxBerm(across,turn){
  if(!turn)return 1;
  const t=clamp(-across*Math.sign(turn),-1,1);   // (+: the ground rises on the outside of the turn)
  return t>0?1+Math.min(.6,t*1.5):Math.max(.78,1+t*.55);
}
// the throttle held open through a turn on the dirt: the back wheel spins up and steps out, and the bike comes round on
// it (a power slide: steered with the throttle, caught with the bars). Yaw added, rad/s per second
export const mxPowerSlide=(steer,thr,sp,soft)=>soft&&thr>.55&&sp>5&&sp<24?clamp(steer,-1,1)*(thr-.55)/.45*1.5*Math.min(1,(sp-5)/4)*Math.min(1,(24-sp)/6):0;
// the road bike's front brake squeezed hard while it's leant over: it wants to stand up and run wide. The share of the
// lean it keeps (1 when off the brake or slow)
export const mxStandUp=(brk,sp)=>1-.3*clamp(brk,0,1)*clamp((sp-6)/12,0,1);
