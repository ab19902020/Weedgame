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
  if(v.n58>1&&Math.random()<.65){const w=v.seated71?.p58||(v.dr58||={look:{female:Math.random()<.38}});w.x=v.x;w.y=v.y||0;w.z=v.z;setTimeout(()=>P.barks?.say(w,"driver")||P.barks?.say(w,"angry"),650)}}}
// round whatever is stopped in the road: by the side with room, never into something coming, and not when it is only a red light
const half58=(o,h)=>{const W=(o.def?.W||1.9)/2,L=(o.def?.L||o.len||4.4)/2,d=(o.heading||0)-h;return Math.abs(Math.cos(d))*W+Math.abs(Math.sin(d))*L};
function around58(T,t,occ){const me=P.brothers?.me,n=T.net,e=t.h>>1,len=n.len[e],w=n.width[e];if(!me||t.siren||t.atStop)return false;
 const own=me.vehicle&&T.list.find(v=>v.player)||null,b=t.leadObj||own||me,hd=t.heading||0,c=Math.cos(hd),s=Math.sin(hd),f=(b.x-t.x)*c+(b.z-t.z)*s;if(!(f>-1.5&&f<15)||(b.v||b.sp||0)>.4)return false;
 const sB=t.s+f,at=n.stopAt.get(t.h);if(at)for(const[N,I,L]of at)if(L>t.s&&L-sB<32&&T.sig.aspect(N,I)!=="G")return false;if(sB+4>len)return false;
 const F=T.frameAt(t.h,Math.min(len,sB),[0,0,0,0,0]).slice(),dx=F[3],dz=F[4],lat=o=>(o.x-F[0])*dz-(o.z-F[2])*dx,yb=lat(b),h0=Math.atan2(dz,dx),hb=b===me?.45:half58(b,h0),need=hb+(t.def?.W||1.8)/2+.24,two=!(n.flags[e]&vu),lo=T.laneOffset(t.h,t.lane),now=lo+t.lat,lim=w/2-(t.def?.W||1.8)/2+.3;
 let best=null;for(const y of[yb+need,yb-need]){if(Math.abs(y)>lim)continue;let ok=true;const hw=(t.def?.W||1.8)/2;
  for(const o of T.list){if(o===t||o===b||o.dead||o.hidden)continue;const X=o.x-F[0],Z8=o.z-F[2];if(X*X+Z8*Z8>8100)continue;const al=X*dx+Z8*dz,la=Math.abs(lat(o)-y);if(la>hw+half58(o,h0)+.12)continue;const opp=two&&o.h===(t.h^1)&&y<hw+.2;if(al>-f+1&&al<9||opp&&al>0&&al<62&&(o.v||0)>.4){ok=false;break}}
  if(ok&&(!best||Math.abs(y-now)<Math.abs(best-now)))best=y}
 if(best==null){t.stuck=2.5;return false}
 t.latT=best-lo;t.passing=true;t.around58=true;t.passT=-6;t.stuck=0;t.sig58=[best<now?2:1,2.4];t.passUntil=sB+(b.def?.L||4.4)/2+(t.len||4.4)/2+2;return true}
// two or more cars each waiting for the other would sit there for ever: out of sight the least important one is taken away,
// in sight one of them edges through while the rest hold still
function ties58(T,dt){if((T.tie58=(T.tie58||0)-dt)>0)return;T.tie58=1;P.fn58||={exitBlocked71,reserve71};const done=new Set;
 for(const t of T.list){if(!t.near||t.kind!=="traffic"||t.parked||t.player||t.driven||!(t.wait>7)||done.has(t))continue;const path=[];let v=t;while(v&&typeof v==="object"&&!path.includes(v)&&path.length<16&&(v.wait>4)&&!v.parked&&!v.player&&!v.crashed&&!v.brokenDown){path.push(v);v=v.leadObj}
  const i=path.indexOf(v);if(i<0||v?.leadObj==null)continue;const ring=path.slice(i);for(const q of ring)done.add(q);if(ring.length<2||ring.some(q=>q.go58>T.clock))continue;
  const by=ring.slice().sort((a,b)=>T.vehiclePriority(a)-T.vehiclePriority(b)),out=by.find(q=>q.kind==="traffic"&&!q.owner&&!q.siren&&!q.mission);
  if(out&&!P.peds?.info?.visible(out.x,out.y+1,out.z,4)){T.remove(out);continue}
  const go=by.reverse().find(q=>q.spLead)||by[0];go.go58=T.clock+5;go.ring58=ring}}
