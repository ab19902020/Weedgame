// (dev-59) twice as much to say, and nothing said again until everything else that fits has had its turn
const COOL59={walk:16,drive:18,fast:12,chase:7,chase_foot:6,chase_up:14,chase_ram:12,kill:5,headshot:8,kill_multi:16,melee_hit:4,melee_ko:5,stab:5,dry:12,gun_out:90,low:30,stand:60,night:30,morning:60,sun:70,rain:60,run:45,near:22,fall:12,cash:20,horn:14,hit_ped:6,crash:8,carjack:8,hurt:5,
 reading:240,manchester:240,liverpool:240,london:240,bristol:240,zed_see:24,zed_kill:4.5,zed_head:7,zed_gore:7,zed_many:14,zed_hurt:6,zed_low:22,zed_dry:10,zed_round:4,zed_clear:4,zed_boss:25,zed_bus:26,zed_board:14,zed_crate:8,zed_drink:4,zed_power:4,zed_turn:10,zed_melee:4,zed_quiet:26};
// one from the list that has not been used yet; when all have, the ones used longest ago come round again
function bag59(B,L){if(!L.length)return null;const U=B.used59||=new Map;let F=L.filter(l=>!U.has(l.id));if(!F.length){F=[...L].sort((a,b)=>U.get(a.id)-U.get(b.id)).slice(0,Math.max(1,Math.ceil(L.length*.5)))}const l=F[Math.floor(Math.random()*F.length)];U.set(l.id,B.n59=(B.n59||0)+1);return l}
const DRV59=/_chase_(1\d|\d|59\d+)$/;
function pick59(V,cat,match){const c=V.ctx();return bag59(V,V.lines.filter(l=>l.cat===cat&&nie(l,c)&&(!match||match.test(l.text))&&(cat!=="sun"||!c.rain)))}
// the same moment, put another way: what he says depends on the hour, the weather and where he is
function alt59(V,t){const G=V.G,h=G.world?.hours?.()??12,sun=(G.world?.cur?.cover??1)<.45&&!(V.ctx().rain),r=Math.random();if(t==="walk"){const me=G.brothers?.me,city=me?isle57(Math.floor(me.x/256),Math.floor(me.z/256)):"";if((h<5||h>=22)&&r<.4)return"night";if(h>=5&&h<9&&r<.3)return"morning";if(sun&&h>9&&h<18&&r<.22)return"sun";if(r>.93)return city||"reading"}if(t==="chase"&&!G.brothers?.me?.vehicle)return"chase_foot";return t}
const has59=(V,t)=>V.lines.some(l=>l.cat===t);
// everything that happens to him that he has something to say about
function hook59(V){const G=V.G,E=G.events,S=V.s59={still:0,run:0,shots:[],lvl:0,fall:null,near:0,cars:new Map,city:null,aim:0,hp:100};
 E?.on("pedKilled",e=>{if(e?.by!=="player")return;const now=G.time||0;S.shots=S.shots.filter(t=>now-t<5);S.shots.push(now);if(e.p?.infected)return;const z8=e.p?.react?.zone;if(e.how==="stabbed")V.say("stab",{delay:.5,chance:.7});else if(e.how==="shot"&&S.shots.length>2)V.say("kill_multi",{delay:.4,chance:.7});else if(e.how==="shot"&&z8==="head")V.say("headshot",{delay:.5,chance:.65});else if(e.how!=="car"&&e.how!=="below")V.say("kill",{delay:.6,chance:.6})});
 E?.on("casualty",e=>{if(e?.p?.by58==="player"||/Assault/.test(e?.label||"")&&G.brothers?.me&&Math.hypot(e.p.x-G.brothers.me.x,e.p.z-G.brothers.me.z)<3)V.say("melee_ko",{delay:.5,chance:.75})});
 E?.on("impact",e=>{if(!e?.v?.player)return;S.near=-3;if((G.wanted?.level||0)>0&&e.car&&(e.car.kind==="police"||e.car.law))V.say("chase_ram",{delay:.25,chance:.6})});
 E?.on("horn",e=>{if(e?.v?.player)V.say("horn",{delay:.5,chance:.35})})}
function more59(V,dt){const G=V.G,me=G.brothers?.me,S=V.s59;if(!me||!S||!V.lines.length)return;const lvl=G.wanted?.level||0,car=me.vehicle?G.brothers.vehicleOf?.(me):null,race=G.racing?.race&&G.racing.race.state!=="finished",free=!race&&!me.inside&&!G.phone?.open&&!me.swimming&&!G.parachute?.state,now=G.time||0;
 if(lvl>S.lvl&&S.lvl>0)V.say("chase_up",{delay:.8,chance:.8});S.lvl=lvl;
 const hp=me.hp??100;if(hp<28&&S.hp>=28&&hp>0)V.say("low",{delay:1.2,chance:.9});S.hp=hp;
 const sp=Math.hypot(me.x-(S.x??me.x),me.z-(S.z??me.z))/Math.max(dt,.001);S.x=me.x;S.z=me.z;
 if(!me.vehicle&&free){S.still=sp<.15?S.still+dt:0;if(S.still>26&&!lvl){S.still=8;V.say("stand",{chance:.7})}S.run=sp>4.6&&sp<14?S.run+dt:0;if(S.run>9&&!lvl){S.run=2;V.say("run",{chance:.4})}
  const y=me.y??0;if(S.y!=null&&y<S.y-.02&&sp<30){S.fall=S.fall??S.y}else{if(S.fall!=null&&S.fall-y>3.2&&S.fall-y<60)V.say("fall",{delay:.5,chance:.8});S.fall=null}S.y=y;
  const c=G.combat?.s?.[G.combat.active??0];if(c){const dry=(c.reloadT||0)>0;if(dry&&!S.dry&&(lvl||now-(G.combat.lastShotAt||-99)<2.5))V.say("dry",{delay:.2,chance:.3});S.dry=dry;const aim=(c.aimT||0)>0&&!lvl;if(aim&&!S.aim)V.say("gun_out",{delay:.4,chance:.18});S.aim=aim}}else{S.still=S.run=0;S.fall=null;S.y=null}
 const cash=me.cash;if(cash!=null){if(S.cash!=null&&cash-S.cash>=60&&cash-S.cash<1e6)V.say("cash",{delay:.7,chance:.55});S.cash=cash}
 // a car missed by a hand's breadth at speed
 if(car&&!lvl&&Math.abs(car.sp??car.v??0)>15){S.near+=dt;if((S.nt=(S.nt||0)-dt)<=0){S.nt=.1;for(const o of G.traffic?.list||[]){if(o===car||o.parked)continue;const d=Math.hypot(o.x-car.x,o.z-car.z);if(d<3.1&&Math.abs((o.y||0)-(car.y||0))<2){S.close=now;break}}if(S.close&&now-S.close>.5&&now-S.close<1.5&&S.near>1){S.close=0;V.say("near",{chance:.55})}}}else{S.close=0;S.near=Math.min(S.near,0)}
 // a new city
 const city=isle57(Math.floor(me.x/256),Math.floor(me.z/256))||"reading";if(S.city&&city!==S.city&&free&&!G.flight?.active)V.say(city,{delay:1.5});if(free)S.city=city}
// for the zombie nights, which stop the town's own clockwork: they wind him up themselves
function say59(G,cat,o){const V=G.calVoice;if(!V||!V.lines?.length||V.hush59)return false;return V.say(cat,o)}
function tick59(G,dt){const V=G.calVoice;if(!V)return;for(const c in V.cool)V.cool[c]-=dt;if(V.gap>0)V.gap-=dt}
