# police: shots at their cars and stolen cars are answered, and the player never freezes while getting into a car
before(A,'var CG=class{constructor(t){this.G=t,this.byKey=new Map,t.tiles.listeners.push(',src('police73.js')+'\n')
rep(A,'}get active(){return this.level>0}onKill(',',t.events.on("tookVehicle",s=>took73(this,s))}get active(){return this.level>0}onKill(')
rep(A,'case"car":{let h=t.v;','case"car":{let h=t.v;(h.law||h.kind==="police")&&!h.player&&n.events.emit("copShot",{v:h});')
# the button that opens a car door put his hands up when an officer was within 30 m, and held him for 25 seconds
rep(A,'Math.hypot(s.x-e.x,s.z-e.z)<30)}giveUp(){','Math.hypot(s.x-e.x,s.z-e.z)<14)&&(t.brothers.speedNow||0)<.8&&!carNear73(t,e)}giveUp(){')
rep(A,'if(n.kind==="surrender"){r.down=0,n.t>25&&(this.hold=null);return}','if(n.kind==="surrender"){let c=i.input.axis();r.down=0,(n.t>25||n.t>.6&&Math.hypot(c.x,c.y)>.45)&&(this.hold=null);return}')
# knocked down or tasered half way through pulling a driver out: the job ends there
rep(A,'if(r.dead||r.player)return this.abort(),false;','if(r.dead||r.player||e.wanted?.hold||!e.traffic.byId.has(r.id))return this.abort(),false;')
# boxed in: a fair moment to get away before they open the door
rep(A,'this.stillT>(a(s.def.W/2+1.6)?2.2:4)','this.stillT>(a(s.def.W/2+1.6)?3.6:6)')
# a car the game has taken away can never hold him
rep(A,'let r=this.vehicleOf(i);if(s.interiors?.homeTV?.seated)','let r=this.vehicleOf(i);if(i.vehicle&&!r){if((this.gone73=(this.gone73||0)+t)>.8){i.vehicle=null;this.gone73=0;this.actor[this.active].visible=true}}else this.gone73=0;if(s.interiors?.homeTV?.seated)')
# only cars that were not his own were reported: a police car is always somebody else's
rep(A,'let a=!n.owner&&!n.free;n.forSale','let a=!n.owner&&!n.free||!!n.law||n.kind==="police";n.forSale')
# the wardrobe: an outfit that could not be put on is tried again, first as it was and then at half size; the old clothes never stay on in silence
rep(A,'compose92({...f},body8(t),t.net63||P.quality==="low"?1024:2048).then(cv=>{','compose92({...f},body8(t),t.net63||P.quality==="low"||t.try73>1?1024:2048).then(cv=>{t.try73=0;')
rep(A,'.catch(()=>{if(t.look40===sig)this.G.hud.toast("Outfit unavailable \\xB7 choose another look")});','.catch(e=>{console.warn("outfit",e);if(t.look40!==sig)return;if((t.try73=(t.try73||0)+1)<6){setTimeout(()=>{t.look40===sig&&(t.look40=null)},350*t.try73);return}t.try73=0;this.G.hud.toast("Outfit unavailable \\xB7 choose another look")});')
rep(A,'pic.onerror=()=>{if(t.look40===sig)','pic.onerror=()=>{if(t.look40===sig&&(t.try73=(t.try73||0)+1)<6){setTimeout(()=>{t.look40===sig&&(t.look40=null)},350*t.try73);return}t.try73=0;if(t.look40===sig)')
