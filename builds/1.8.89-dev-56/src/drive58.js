// ---- drivers with a character: the odd boy racer and Sunday driver, real overtaking where there are two lanes, and
// horns and a mouthful out of the window for whoever is in the way ----
function driver58(T,v){if(v.siren||v.kind!=="traffic"||v.model.startsWith("bus")||v.citySpeed||v.model==="moped")return;const h=P.world?.hours?.()??12,late=h>21||h<4.5,a=late?.11:.045,r=T.rand();
 if(r<a){v.style="racer";v.v0f=1.3+T.rand()*.25;v.amax=3.2+T.rand()*.9;v.T=.8+T.rand()*.2;v.s0=1.4+T.rand()*.4;v.bc=3;v.react=.12+T.rand()*.2;v.patience=6;v.wanderA*=.6}
 else if(r<a+(late?.02:.05)){v.style="dawdler";v.v0f=.64+T.rand()*.1;v.amax=1+T.rand()*.3;v.T=2.2+T.rand()*.6;v.s0=3+T.rand();v.react=1.3+T.rand();v.patience=40}}
// past a slower car by the next lane, then back in once clear
function pass58(T,v,dt,occ,gap,lv,vmax,rem){if(v.siren||v.busData||v.citySpeed||v.passing||rem<45)return;const n=T.net.laneCount(v.h);if(n<2)return;v.ld58=(v.ld58||0)-dt;if(v.ld58>0||v.v<4)return;
 const keen=v.style==="racer"?.95:v.style==="assertive"?.86:v.style==="normal"?.74:0;
 if(gap<10+v.v*1.6&&lv<vmax*keen){const was=v.lane;for(const to of v.style==="racer"?[was+1,was-1]:[was+1]){if(to<0||to>=n)continue;const L=occ.get(v.h)||[];let room=true;for(const o of L)if(o!==v&&o.lane===to&&(o.s>v.s-12-Math.max(0,o.v-v.v)*2.5&&o.s<v.s+16+v.v*.8)){room=false;break}if(room&&T.changeLane(v,to,occ)){v.ld58=3.5+T.rand()*2;v.back58=to>was;v.sig58=[to>was?2:1,1.8];return}}}
 else if(v.back58&&v.lane>0){const L=occ.get(v.h)||[];if(!L.some(o=>o!==v&&o.lane===v.lane-1&&o.s>v.s-14&&o.s<v.s+26+v.v*1.4)&&T.changeLane(v,v.lane-1,occ)){v.ld58=5;v.back58=false;v.sig58=[1,1.8]}}}
const road58S={t:0,next:0};
function road58(dt){if((road58S.t-=dt)>0)return;road58S.t=.4;const me=P.brothers?.me;if(!me||me.inside||P.wanted?.level>1||P.racing?.active||P.outbreak?.active)return;const R=me.vehicle?(me.vehicle.def?.L||4.4)*.5:.4,now=P.time||0;
 for(const v of P.traffic.list){if(v.player||v.parked||v.siren||v.busData||v.crashed||v.burnt||v.burning||v.kind!=="traffic"||v.citySpeed)continue;const dx=me.x-v.x,dz=me.z-v.z;if(dx*dx+dz*dz>2500)continue;if(v.v>.7){v.hk58=0;v.n58=0;continue}
  const c=Math.cos(v.heading),s=Math.sin(v.heading),ah=dx*c+dz*s-(v.len||4.4)/2-R,la=Math.abs(dz*c-dx*s),mine=ah>-1.2&&ah<7&&la<1.5+R*.35,o=v.leadObj,dead=o&&o.v<.2&&(o.brokenDown||o.crashed||o.player);if(!mine&&!dead){v.hk58=Math.max(0,(v.hk58||0)-.2);continue}
  v.hk58=(v.hk58||0)+.4;const t0={racer:1.2,assertive:2,normal:3.6,cautious:6,dawdler:8}[v.style]||3.6;if(v.hk58<t0||now<road58S.next)continue;v.n58=(v.n58||0)+1;v.hk58=t0-2-Math.random()*4;road58S.next=now+1.2;P.audio?.honk58?.(v.x,v.z,v.n58<2?.18+Math.random()*.15:.35+Math.random()*.9);
  if(v.n58>1&&Math.random()<.65){const w=v.dr58||={look:{female:Math.random()<.38}};w.x=v.x;w.y=v.y||0;w.z=v.z;setTimeout(()=>P.barks?.say(w,"driver")||P.barks?.say(w,"angry"),650)}}}
