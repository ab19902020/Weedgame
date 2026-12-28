// ---- police 1.9.05: a stolen car, a shot at a police car, and never stuck while getting into a car ----
// a car somebody could be about to get into: then the button opens the door and never puts the hands up
function carNear73(g,me,r=9){for(const v of g.traffic.list){if(v.hidden||v.dead||v.burnt||v.player)continue;const x=v.x-me.x,z=v.z-me.z;if(x*x+z*z<r*r)return true}return false}
// the player takes a car: the police computer lets go of it, he gets a moment to drive off, and whoever saw it calls it in
function took73(W,e){const g=W.G,me=g.brothers.me,v=e?.v;if(!v||e.by!==me)return;W.stillT=0;
 const h=W.hold;if(h&&(h.kind==="stun"||h.kind==="knocked"||h.kind==="surrender")){g.falls?.reset?.();g.brothers.actor[g.brothers.active].down=0;W.hold=null}
 const cop=!!v.law||v.kind==="police"||g.police.units.includes(v);
 if(cop){free73(W,v)}
 if(!(v.stolen||e.jacked)||g.outbreak?.active||g.royale?.active||g.shipment?.active)return;
 const what=cop?"a police car stolen":e.jacked?"a carjacking":"a stolen car";
 if(W.level){W.policeSee(me.x,me.y+1.5,me.z)&&(cop&&W.level<3&&W.setLevel(W.level+1,"Police: "+what),W.spotted(me));return}
 W.crime(v.x,v.z,cop?2:1,what,34,5,"theft")}
function free73(W,v){const g=W.G;v.law=null;v.siren=false;v.loud=false;v.lightsOnly=false;v.status=null;v.dest=null;v.route=null;v.boost=0;v.chase=1;v.persistent=false;for(const L of[W.units,g.police.units]){const i=L.indexOf(v);i>=0&&L.splice(i,1)}g.traffic.retiring?.delete?.(v)}
