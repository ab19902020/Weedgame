# life86/fun86: always something going on. Police on patrol in every town, chases, traffic stops, foot chases, road rage, scraps between
# groups, congas, flash mobs and more, all without the player
import re
before(A,'// one step of all of it; a slip here must never stop the game',src('life86.js')+'\n'+src('fun86.js')+'\n')
rep(A,'function life58(dt){try{P.street58.update(dt);P.kick58.update(dt)}','function life58(dt){life86At(dt);try{P.street58.update(dt);P.kick58.update(dt)}')
# a car on the run drives like one with a siren (but has none), and a car told to stop stops
s=F[A];a=s.index('leaderGap(t,e){let s=this.net,i=s.len[t.h>>1]');b=s.index('nearAnchor(t,e=f2t)',a);seg=s[a:b];n=len(re.findall(r'\bt\.siren\b',seg));assert n>=10,n
seg=re.sub(r'\bt\.siren\b(?!=[^=])','(t.siren||t.run86)',seg)
assert seg.count('let D=t.v*i;')==1
seg=seg.replace('let D=t.v*i;','if(t.hold86){t.v=Math.max(0,t.v-e*(t.v>9?8.5:6.5));t.accSmooth=0;t.brake=true}\nlet D=t.v*i;')
assert seg.count('t.citySpeed&&(l=Math.min(l,t.citySpeed)),')==1
seg=seg.replace('t.citySpeed&&(l=Math.min(l,t.citySpeed)),','t.citySpeed&&(l=Math.min(l,t.citySpeed)),t.run86&&(l=Math.min(31,Math.max(l*1.25,17)*t.run86)),')
F[A]=s[:a]+seg+s[b:]
rep(A,'if(!e.siren||e.parked||e.dead)continue;let s=Math.cos(e.heading)','if(!(e.siren||e.run86)||e.parked||e.dead||e.hold86)continue;let s=Math.cos(e.heading)')
rep(A,'if(n===e||n.siren&&!(e.law','if(n===e||n.run86||n.hold86||n.siren&&!(e.law')
rep(A,'blocking(t){return t?t==="obstacle"?true:!!(','blocking(t){return t?t==="obstacle"?true:!!(t.hold86||')
# patrol cars sent to the town you are in stay a while
rep(A,'Math.hypot(a.x-s.x,a.z-s.z)<180||Math.hypot(a.x-i.x,a.z-i.z)<120','Math.hypot(a.x-s.x,a.z-s.z)<(a.far86||180)||Math.hypot(a.x-i.x,a.z-i.z)<120')
# the nearest patrol car can be a city away: then one that is nearer comes
rep(A,'nearestUnit(t,e){let s=null,i=1e9;','nearestUnit(t,e){let s=null,i=1e9;const near86=()=>{const N=this.G.net,me=this.G.brothers?.me;if(!me||i<900||this.units.length>15||Math.hypot(t-me.x,e-me.z)>420)return s;for(let k=0;k<10;k++){const a=this.rand()*6.283,R=150+this.rand()*130,H=N.nearest(t+Math.cos(a)*R,e+Math.sin(a)*R,80,q=>N.flags[q]&16&&!/motorway|service|track/.test(N.clsName(q)));if(!H||Math.hypot(H.x-me.x,H.z-me.z)<90||this.G.peds?.info?.visible?.(H.x,(this.G.tiles.ground(H.x,H.z)??0)+1.5,H.z,5))continue;const u=this.spawnUnit(H,t,e);if(u){u.far86=500;return u}}return s};')
rep(A,'l<i&&(i=l,s=n)}return s}dispatch(','l<i&&(i=l,s=n)}return near86()}dispatch(')
# a shunt or a breakdown more often than once in five minutes
rep(A,'this.crashTimer=145+this.rand()*220','this.crashTimer=85+this.rand()*130')
rep(A,'this.crashTimer=110+this.rand()*190','this.crashTimer=60+this.rand()*90')
rep(A,'this.breakdownTimer=205+this.rand()*315','this.breakdownTimer=140+this.rand()*200')
# the driver of a broken-down car waits on the pavement, not in the oncoming lane
rep(A,'x:n.x+r*(n.def.W/2+2.2),y:n.y,z:n.z+l*(n.def.W/2+2.2)','x:n.x-r*(n.def.W/2+1.5),y:n.y,z:n.z-l*(n.def.W/2+1.5)')
# arms: on the shoulders in front (conga), or behind the back (cuffed)
rep(A,'if(/phone|text|call/.test(s.clip))s.prop="phone";','if(e.arms86){hold58(Q8,10,RA58,-1.32,0,.1,.93);hold58(Q8,11,RF58,-1.46,-.08,0,.93);hold58(Q8,6,LA58,-1.32,0,-.1,.93);hold58(Q8,7,LF58,-1.46,.08,0,.93);s.prop=null}else if(e.cuff86){hold58(Q8,10,RA58,.5,0,-.16,.95);hold58(Q8,11,RF58,.42,0,.5,.95);hold58(Q8,6,LA58,.5,0,.16,.95);hold58(Q8,7,LF58,.42,0,-.5,.95);s.prop=null}\n   if(/phone|text|call/.test(s.clip))s.prop="phone";')
