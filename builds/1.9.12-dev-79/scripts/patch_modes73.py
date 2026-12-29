#!/usr/bin/env python3
"""
dev-73 All-Modes & Zombie Performance Patch (Zero Visual Downgrades) + Version 1.9.06.
Applies strictly on top of orig/app.js -> patch_npc73.py -> patch_perf73.py.
Every replacement asserts count == 1 so nothing can drift or partially apply.
"""
import sys
from pathlib import Path


def rep(src: str, old: str, new: str, label: str) -> str:
    n = src.count(old)
    if n != 1:
        raise RuntimeError(f"[{label}] expected 1 occurrence, found {n}\nOLD={old[:220]!r}")
    return src.replace(old, new, 1)


def apply_modes_patches(s: str) -> str:
    # =========================================================================
    # A. WHOLE-MODE ISOLATION & MAIN LOOP GATING (M1 - M5)
    # =========================================================================

    # M1: PlayStack 5 Party Mode — update party net63 & return without rendering hidden 3D county
    s = rep(
        s,
        'if(P.stack72){P.input.pressed.clear();P.input.takeLook();if(!P.net63?.party){lO=t;return}}',
        'if(P.stack72){P.input.pressed.clear();P.input.takeLook();if(P.net63?.party)P.net63.update(s);lO=t;return}',
        'M1: PlayStack 5 party mode avoid rendering hidden 3D county',
    )

    # M2a: Indoor Karting sealed-hall detection + safe exterior-only before73/after73 culling
    s = rep(
        s,
        'camOut(t,e,s,i){let n=this.hallVenue;if(!n)return false;let[a,r]=n.local(t,e);if(Math.abs(a)>n.box.W/2||Math.abs(r)>n.box.D/2)return false;let[l,c]=n.local(s,i);return Math.abs(l)>n.box.W/2-.4||Math.abs(c)>n.box.D/2-.4}',
        'camOut(t,e,s,i){let n=this.hallVenue;if(!n)return false;let[a,r]=n.local(t,e);if(Math.abs(a)>n.box.W/2||Math.abs(r)>n.box.D/2)return false;let[l,c]=n.local(s,i);return Math.abs(l)>n.box.W/2-.4||Math.abs(c)>n.box.D/2-.4}'
        'isSealed73(){const v=this.session?.v;if(!v?.indoor||!v.built?.grp||this.hall<.99)return false;const c=this.G.camera.position,[lx,lz]=v.local(c.x,c.z);return Math.abs(lx)<v.box.W/2-.15&&Math.abs(lz)<v.box.D/2-.15&&c.y>v.floorY-.1&&c.y<v.floorY+v.T.hall.H-.1}'
        'before73(){if(!this.isSealed73())return;const G=this.G,H=this._hid73||=[];H.length=0;const hd=o=>{if(o&&o.visible){o.visible=false;H.push(o)}};if(G.tiles?.tiles)for(const tl of G.tiles.tiles.values())hd(tl.group);hd(G.ocean?.mesh);hd(G.ocean?.spray?.mesh);hd(G.grass?.mesh);hd(G.landmarks?.group);hd(G.cityWorld?.group);hd(G.bridges?.group);if(G.cityFar?.L)for(const x of G.cityFar.L)hd(x.g);if(G.nearTrees?.meshes)for(const m of G.nearTrees.meshes.values())hd(m);if(G.signalRenderer){hd(G.signalRenderer.poles);hd(G.signalRenderer.lamps);hd(G.signalRenderer.beacons);hd(G.signalRenderer.globes)}hd(G.lampGlow?.mesh);hd(G.skyFx?.bolt);this._bn73=G.scene.backgroundNode;G.scene.backgroundNode=null}'
        'after73(){const H=this._hid73;if(H&&H.length){for(let i=0;i<H.length;i++)H[i].visible=true;H.length=0}if(this._bn73!==undefined&&this._bn73!==null){this.G.scene.backgroundNode=this._bn73;this._bn73=null}}',
        'M2a: Indoor Karting sealed-hall exterior culling helpers',
    )

    # M2b + M3 + M4: Myt main-loop gating for deepSilo (Site 72 underground),
    # kartSealed (Indoor Karting), and inShip (Shipment arena)
    s = rep(
        s,
        'P.tiles.fadeOn=!P._needGround&&Hst,P.tiles.update(i.x,i.z,b)}P.nearTrees.update(o14),P.signals.update(o14);let n=e.vehicleOf(s);{let p=P._obst||=[{x:0,z:0,r:0,v:0}],m=p[0];n?(m.x=n.x,m.z=n.z,m.r=n.def.L/2,m.b58=n,m.v=Math.abs(n.sp||0)):(m.x=s.x,m.z=s.z,m.r=.5,m.b58=null,m.v=0),P.traffic.obstacles=P.transit.ride?P._noObst||=[]:p}let a=P.racing?.race?.state==="racing"&&!P.racing.open67,r=a&&!!P.racing.race.full;if(P.duty34)try{P.duty34.update(o14)}catch(error){console.error(error);P.duty34?.end("Duty interrupted",true)}const rKart=!!P.racing?.race?.kart,rMx=!!P.racing?.race?.V?.mx;if(P.traffic.update(o14,P.focus,$o),road58(o14),(!a||rKart)&&P.karting.update(o14),!a&&P.skatepark.update(o14),!a&&P.surf.update(o14),!a&&P.boards.update(o14),distance84(P,o14),tick92(P,o14),!a&&P.boat.update(o14),(!a||P.island?.isSea)&&(P.yachts.update(o14),P.distantBoats.update(o14),P.beachProps.update()),(!a||rMx)&&P.motocross.update(o14),P.racing.update(o14),P.streetNos.update(o14),P.streetRaces.update(o14),P.carDyn.update(o14),P.tyreFx.update(o14,P.world.wind,P.camera),P.breakables.update(o14),P.buildingDamage.update(o14),P.wreckage.update(o14),P.crumble.update(o14),step61(P,o14),tick66(P,o14),P.outbreak.active?(folk59(P,o14,$o),P.outbreak.update(o14),P.outbreak.active&&!P.outbreak.over&&cal59(P.outbreak,o14),horde58(P,o14)):P.peds.update(o14,P.focus,$o),P.outbreak.active?(P.gore.update(o14),P.fightFx.update(o14),P.buses.update(o14,P.focus,$o),P.barks.update(o14),tick59(P,o14),life58(o14),P.wildlife.update(o14)):a?(P.gore.update(o14),r&&P.wildlife.update(o14)):(P.buses.update(o14,P.focus,$o),P.barks.update(o14),life58(o14),P.calVoice.update(o14),P.farms.update(o14),!P.atms.atms.length&&P.interiors.ready&&P.atms.load(P.interiors.sites),P.atms.update(o14),P.prison.update(o14),P.gore.update(o14),P.fightFx.update(o14),P.wildlife.update(o14),P.police.update(o14),P.cashVans.update(o14),P.cones.update(o14)),P.haptics.update(o14),P.circuit?.update(o14),P.f1Drivers?.update(),(!a||(P.frame&1)===0)&&P.trains.update(a?o14*2:o14),a||(P.neighbourhood.update(o14),P.outbreak.active||P.emergency.update(o14),P.vfire.update(o14),P.forget.update(o14)),P.fireFx.update(o14),P.net63.update(o14),P.arms63.update(o14),(P.night67||=new Night67(P)).update(o14),a||P.taxis.update(o14),P.atmos.updateCover(s.x,s.z),P.atmos.updateLights(s.x,s.z),P.atmos.updateNearLights(P.camera.position),P.cityWorld.update(o14),P.bridges.update(),P.cityFar.update(o14),P.airports?.update(o14),!a){P.landmarks.update(),P.interiors.update(o14),P.silo72?.update(o14),P.breakIns.update(o14),P.heist.update(o14),P.grow.update(o14),P.grow.hud(),P.estate.update(o14),P.stadium.approach(),P.buyableHomes.update(o14),P.houseGarages.update(o14),P.carOrders.update(o14),P.calls.update(o14),P.mick.update(o14),P.trevor.update(o14),P.royale.update(o14),P.coastalResorts?.update(P.camera.position,s);for(let p of P.ports)p.update(P.camera.position);P.techShop.update(o14),P.fuel.update(o14),P.garage.update(o14),P.dealers.update(o14),P.art58.update(o14),(P.traf68||new Traf68(P)).update(o14),P.ocean?.update?.(P.camera.position,o14,P.camera)}',
        'const deepSilo=s.inside==="silo"&&!!P.silo72?.D&&!P.silo72.seesOut()&&!P.silo72.D.where.r?.screens?.length&&!P.outbreak?.active&&!P.shipment?.active&&!P.royale?.active,inShip=!!P.shipment?.active,kartSealed=!deepSilo&&!!P.karting?.isSealed73?.();'
        'P.tiles.fadeOn=!P._needGround&&Hst,!deepSilo&&P.tiles.update(i.x,i.z,b)}'
        'const deepSilo=s.inside==="silo"&&!!P.silo72?.D&&!P.silo72.seesOut()&&!P.silo72.D.where.r?.screens?.length&&!P.outbreak?.active&&!P.shipment?.active&&!P.royale?.active,inShip=!!P.shipment?.active,kartSealed=!deepSilo&&!!P.karting?.isSealed73?.();'
        '!deepSilo&&!kartSealed&&(P.nearTrees.update(o14),P.signals.update(o14));'
        'let n=e.vehicleOf(s);{let p=P._obst||=[{x:0,z:0,r:0,v:0}],m=p[0];n?(m.x=n.x,m.z=n.z,m.r=n.def.L/2,m.b58=n,m.v=Math.abs(n.sp||0)):(m.x=s.x,m.z=s.z,m.r=.5,m.b58=null,m.v=0),P.traffic.obstacles=P.transit.ride?P._noObst||=[]:p}'
        'let a=P.racing?.race?.state==="racing"&&!P.racing.open67,r=a&&!!P.racing.race.full;'
        'if(P.duty34&&!deepSilo&&!inShip)try{P.duty34.update(o14)}catch(error){console.error(error);P.duty34?.end("Duty interrupted",true)}'
        'const rKart=!!P.racing?.race?.kart,rMx=!!P.racing?.race?.V?.mx,noWorld=a||inShip;'
        'if(deepSilo){P.gore.update(o14),P.fightFx.update(o14),P.haptics.update(o14),P.fireFx.update(o14),P.net63.update(o14),P.arms63.update(o14),P.interiors.update(o14),P.silo72?.update(o14)}else{'
        'P.traffic.update(o14,P.focus,$o),!inShip&&road58(o14),(!noWorld||rKart)&&P.karting.update(o14),!noWorld&&P.skatepark.update(o14),!noWorld&&P.surf.update(o14),!noWorld&&P.boards.update(o14),!inShip&&distance84(P,o14),!inShip&&tick92(P,o14),!noWorld&&P.boat.update(o14),(!noWorld||P.island?.isSea&&!inShip)&&(P.yachts.update(o14),P.distantBoats.update(o14),P.beachProps.update()),(!noWorld||rMx)&&P.motocross.update(o14),!inShip&&P.racing.update(o14),!inShip&&P.streetNos.update(o14),!inShip&&P.streetRaces.update(o14),P.carDyn.update(o14),P.tyreFx.update(o14,P.world.wind,P.camera),P.breakables.update(o14),P.buildingDamage.update(o14),P.wreckage.update(o14),P.crumble.update(o14),!inShip&&step61(P,o14),!inShip&&tick66(P,o14),'
        'P.outbreak.active?(folk59(P,o14,$o),P.outbreak.update(o14),P.outbreak.active&&!P.outbreak.over&&cal59(P.outbreak,o14),horde58(P,o14)):(!inShip&&P.peds.update(o14,P.focus,$o)),'
        'P.outbreak.active?(P.gore.update(o14),P.fightFx.update(o14),P.buses.update(o14,P.focus,$o),P.barks.update(o14),tick59(P,o14),life58(o14),P.wildlife.update(o14)):noWorld?(P.gore.update(o14),inShip&&P.fightFx.update(o14),r&&P.wildlife.update(o14)):(P.buses.update(o14,P.focus,$o),P.barks.update(o14),life58(o14),P.calVoice.update(o14),P.farms.update(o14),!P.atms.atms.length&&P.interiors.ready&&P.atms.load(P.interiors.sites),P.atms.update(o14),P.prison.update(o14),P.gore.update(o14),P.fightFx.update(o14),P.wildlife.update(o14),P.police.update(o14),P.cashVans.update(o14),P.cones.update(o14)),'
        'P.haptics.update(o14),!inShip&&P.circuit?.update(o14),!inShip&&P.f1Drivers?.update(),(!noWorld||(P.frame&1)===0&&!inShip)&&P.trains.update(a?o14*2:o14),'
        'noWorld||(P.neighbourhood.update(o14),P.outbreak.active||P.emergency.update(o14),P.vfire.update(o14),P.forget.update(o14)),'
        'P.fireFx.update(o14),P.net63.update(o14),P.arms63.update(o14),!inShip&&(P.night67||=new Night67(P)).update(o14),noWorld||P.taxis.update(o14),'
        'P.atmos.updateCover(s.x,s.z),P.atmos.updateLights(s.x,s.z),P.atmos.updateNearLights(P.camera.position),'
        '!kartSealed&&(P.cityWorld.update(o14),P.bridges.update(),P.cityFar.update(o14),P.airports?.update(o14));'
        'if(!a){if(inShip){P.landmarks.update(),P.interiors.update(o14);for(let p of P.ports)p.update(P.camera.position);P.ocean?.update?.(P.camera.position,o14,P.camera)}else{P.landmarks.update(),P.interiors.update(o14),P.silo72?.update(o14),P.breakIns.update(o14),P.heist.update(o14),P.grow.update(o14),P.grow.hud(),P.estate.update(o14),P.stadium.approach(),P.buyableHomes.update(o14),P.houseGarages.update(o14),P.carOrders.update(o14),P.calls.update(o14),P.mick.update(o14),P.trevor.update(o14),P.royale.update(o14),P.coastalResorts?.update(P.camera.position,s);for(let p of P.ports)p.update(P.camera.position);P.techShop.update(o14),P.fuel.update(o14),P.garage.update(o14),P.dealers.update(o14),P.art58.update(o14),(P.traf68||new Traf68(P)).update(o14),!kartSealed&&P.ocean?.update?.(P.camera.position,o14,P.camera)}}}',
        'M2b+M3+M4: Myt update gating for deepSilo, kartSealed, and inShip',
    )

    # M2c + M3b + M4b: Myt draw-phase gating for deepSilo, kartSealed, and inShip
    s = rep(
        s,
        'let l=P.camera.position;P.vehicleRenderer.draw(P.traffic.list,l,P.budget.vehicleDist,$o,P.budget),(MK61&&MK61.frame(),P.cashVans.sync(o14)),P.carLights.update(P.traffic.list,l),P.trains.draw(l,Math.max(600,P.budget.vehicleDist*2));',
        'let l=P.camera.position;if(!deepSilo){P.vehicleRenderer.draw(P.traffic.list,l,P.budget.vehicleDist,$o,P.budget),!inShip&&(MK61&&MK61.frame(),P.cashVans.sync(o14)),P.carLights.update(P.traffic.list,l),!inShip&&!kartSealed&&P.trains.draw(l,Math.max(600,P.budget.vehicleDist*2))}',
        'M2c+M3b: Myt skip surface vehicle/train draws in deepSilo/kartSealed/inShip',
    )

    s = rep(
        s,
        'P.people.rigs.countyTime=P.time,P.peds.draw(P.people,c,l,o14);',
        'P.people.rigs.countyTime=P.time;if(deepSilo){const _pl73=P.peds.list;P.peds.list=[];try{P.peds.draw(P.people,c,l,o14)}finally{P.peds.list=_pl73}}else P.peds.draw(P.people,c,l,o14);',
        'M3c: Myt skip surface ped drawing while deep underground in Site 72',
    )

    s = rep(
        s,
        'if(u.ridingId&&d&&(d._rigShown=P.people.rigs.active.has(u.id)),a&&!r?P._raceWildHidden||(P._raceWildHidden=true,P.wildlife.R.begin(),P.wildlife.R.end(),P.wildlife.leads.count=0):(P._raceWildHidden=false,P.wildlife.draw(l)),P.signalRenderer.draw(l,P._groundAt||=(p,m)=>P.tiles.ground(p,m),P.time),P.lampGlow.update(),P.wet54.update(),P.hud.update(o14),P.navArrows.update(o14),P.droneHud.update(o14),P.fishingHud.update(o14),P.flightHud.update(o14),P.phone.update(o14),P.localJobs.update(o14),P.drift.update(o14),P.combat?.updateAircraftCrashes(o14),P.flyovers?.update(o14),P.ufo?.update(o14),P.secrets?.update(o14),P.heli?.update(o14),P.airAmb?.update(o14),P.audio?.heli?.(Math.max(P.heli?.vol||0,P.airAmb?.vol||0)),P.airfield.update(o14),P.flight.update(o14),P.shipment?.update(o14),P.threats?.update(),P.audio.update(o14,P),P.updateLighting(),P.placeSun(s.x,s.y,s.z),P.U.t.value=P.time,P.U.breeze.value=lAt(P.time,P.world.cur.wind),P.U.roomsAwake.value=cAt($o.hour),P.tiles.signAtlas.flush(P.renderer),',
        'if(u.ridingId&&d&&(d._rigShown=P.people.rigs.active.has(u.id)),(a&&!r||deepSilo||inShip)?P._raceWildHidden||(P._raceWildHidden=true,P.wildlife.R.begin(),P.wildlife.R.end(),P.wildlife.leads.count=0):(P._raceWildHidden=false,P.wildlife.draw(l)),!deepSilo&&!kartSealed&&(P.signalRenderer.draw(l,P._groundAt||=(p,m)=>P.tiles.ground(p,m),P.time),P.lampGlow.update(),P.wet54.update()),P.hud.update(o14),!deepSilo&&!inShip&&(P.navArrows.update(o14),P.droneHud.update(o14),P.fishingHud.update(o14),P.flightHud.update(o14)),P.phone.update(o14),!deepSilo&&!inShip&&(P.localJobs.update(o14),P.drift.update(o14)),!deepSilo&&P.combat?.updateAircraftCrashes(o14),!deepSilo&&!kartSealed&&P.flyovers?.update(o14),!deepSilo&&!kartSealed&&!inShip&&(P.ufo?.update(o14),P.secrets?.update(o14),P.heli?.update(o14),P.airAmb?.update(o14),P.audio?.heli?.(Math.max(P.heli?.vol||0,P.airAmb?.vol||0)),P.airfield.update(o14),P.flight.update(o14)),!deepSilo&&P.shipment?.update(o14),P.threats?.update(),P.audio.update(o14,P),P.updateLighting(),!deepSilo&&P.placeSun(s.x,s.y,s.z),P.U.t.value=P.time,P.U.breeze.value=lAt(P.time,P.world.cur.wind),P.U.roomsAwake.value=cAt($o.hour),!deepSilo&&P.tiles.signAtlas.flush(P.renderer),',
        'M2d+M3d+M4c: Myt skip outdoor HUD/aircraft/signals/lamps in deepSilo/kartSealed/inShip',
    )

    s = rep(
        s,
        'P.droneSky.update(o14),P.thermal.update(o14),P.skyBake?.update(o14),P.ibl?.update(o14),0;if(P.grass?.update(P.camera.position),P.heroCars?.upload?.(P.renderer),',
        '!deepSilo&&!kartSealed&&P.droneSky.update(o14),P.thermal.update(o14),!deepSilo&&!kartSealed&&(P.skyBake?.update(o14),P.ibl?.update(o14)),0;if(!deepSilo&&!kartSealed&&P.grass?.update(P.camera.position),!deepSilo&&P.heroCars?.upload?.(P.renderer),',
        'M2e+M3e: Myt skip skyBake/IBL/grass/heroCars in deepSilo and kartSealed',
    )

    s = rep(
        s,
        'P.cockpit?.renderMirror(),P.silo72?.before(),P.post?P.post.render():P.renderer.render(P.scene,P.camera),P.silo72?.after(),P.frame++',
        '!deepSilo&&P.cockpit?.renderMirror(),P.silo72?.before(),P.karting?.before73?.(),P.post?P.post.render():P.renderer.render(P.scene,P.camera),P.karting?.after73?.(),P.silo72?.after(),P.frame++',
        'M2f+M3f: Hook karting before73/after73 and skip cockpit mirror in deepSilo',
    )

    # M5: Last Bus (City58.world + City58.draw)
    s = rep(
        s,
        'g.atmos.updateCover(x,w);g.atmos.updateLights(x,w);g.atmos.updateNearLights(c.position);g.cityWorld.update(dt);g.bridges.update();g.cityFar.update(dt);g.landmarks.update();g.ocean?.update?.(c.position,dt,c)}',
        'g.atmos.updateCover(x,w);g.atmos.updateLights(x,w);g.atmos.updateNearLights(c.position)}',
        'M5a: City58.world skip distant invisible city/bridges/landmarks/ocean behind Last Bus fog',
    )

    s = rep(
        s,
        'const ps=g.peds,pl=ps.list;ps.list=[];const f63=g.fight28?.net63?g.net63:null,a63=[];f63?.add(a63);if(a63.length)g.combat.beginFrame();try{ps.draw(g.people,a63,l,dt)}finally{ps.list=pl}f63?.hands();',
        'const ps=g.peds,pl=ps.list;const f63=g.fight28?.net63?g.net63:null,a63=this._a63||=[];a63.length=0;f63?.add(a63);if(a63.length||!this._pClr73){this._pClr73=a63.length===0;ps.list=[];if(a63.length)g.combat.beginFrame();try{ps.draw(g.people,a63,l,dt)}finally{ps.list=pl}}f63?.hands();',
        'M5b: City58.draw skip empty solo ped draw after initial clear',
    )

    s = rep(
        s,
        'g.grass?.update?.(l);g.heroCars?.upload?.();g.post?g.post.render()',
        'g.grass?.update?.(l);g.post?g.post.render()',
        'M5c: City58.draw remove redundant argless heroCars.upload()',
    )

    # =========================================================================
    # B. ZOMBIE MODES CORE (Z1 - Z10)
    # =========================================================================

    # Z1: Crowd58.end() — only upload pose texture when rows were actually written
    s = rep(
        s,
        'const J=s.p.J,X=this.X,D=this.D,o0=s.row*W58*4;',
        'this._texDirty73=true;const J=s.p.J,X=this.X,D=this.D,o0=s.row*W58*4;',
        'Z1a: Crowd58.pose mark pose texture dirty',
    )
    s = rep(
        s,
        'const D=this.D,o=s.row*W58*4;if(s.fresh){',
        'this._texDirty73=true;const D=this.D,o=s.row*W58*4;if(s.fresh){',
        'Z1b: Crowd58.take mark pose texture dirty',
    )
    s = rep(
        s,
        'if(this.live.size)this.tex.needsUpdate=true}',
        'if(this._texDirty73){this._texDirty73=false;this.tex.needsUpdate=true}}',
        'Z1c: Crowd58.end upload pose texture only when dirty',
    )

    # Z2 + Z3: Zed58 — O(1) _inZ73 flag, skip upload on resting limbs, dirty tex & partial batch ranges
    s = rep(
        s,
        'this.list.push(R);this.pose(R,.001);return R}\n remove(z8){const i=this.list.indexOf(z8);if(i<0)return;this.list.splice(i,1);this.free.push(z8.row)}',
        'R._inZ73=true;this.list.push(R);this.pose(R,.001);return R}\n remove(z8){const i=this.list.indexOf(z8);if(i<0)return;z8._inZ73=false;this.list.splice(i,1);this.free.push(z8.row)}',
        'Z3a: Zed58 track O(1) _inZ73 membership',
    )
    s = rep(
        s,
        'if(!z8||!Z.list.includes(z8)){',
        'if(!z8||!z8._inZ73){',
        'Z3b: Horde58 O(1) zombie membership check',
    )
    s = rep(
        s,
        'if(!g||g.on){if((this.fr+z8.row)%ev===0){this.pose(z8,Math.min(.1,z8.acc));z8.acc=0;this.upload(z8)}else z8.step=0}else if(z8.dirty){this.upload(z8);z8.dirty=false}',
        'if(!g||g.on){if((this.fr+z8.row)%ev===0){this.pose(z8,Math.min(.1,z8.acc));z8.acc=0;this.upload(z8);this._td73=true}else z8.step=0}else if(z8.dirty){this.upload(z8);this._td73=true;z8.dirty=false}',
        'Z2a: Zed58 track pose texture dirty on zombie upload',
    )
    s = rep(
        s,
        'zq58(e,0,p.w[0]*s,p.w[1]*s,p.w[2]*s,Math.cos(a/2));zmul58(p.q,0,e,0,p.q,0)}}this.upload(p);const d=Math.hypot(p.x-c.x,p.z-c.z);sp.center.set(p.x,p.y,p.z);sp.radius=.9;put(p,d+5,!cam||F.intersectsSphere(sp))}\n  this.tex.needsUpdate=true;for(const k in this.batch){const b=this.batch[k];b.m.geometry.instanceCount=b.n;b.m.visible=b.n>0;if(b.n)b.I.needsUpdate=true}',
        'zq58(e,0,p.w[0]*s,p.w[1]*s,p.w[2]*s,Math.cos(a/2));zmul58(p.q,0,e,0,p.q,0)}}if(!p.rest||!p._up73){this.upload(p);this._td73=true;if(p.rest)p._up73=true}const d=Math.hypot(p.x-c.x,p.z-c.z);sp.center.set(p.x,p.y,p.z);sp.radius=.9;put(p,d+5,!cam||F.intersectsSphere(sp))}\n  if(this._td73){this._td73=false;this.tex.needsUpdate=true}for(const k in this.batch){const b=this.batch[k];b.m.geometry.instanceCount=b.n;b.m.visible=b.n>0;if(b.n){b.I.clearUpdateRanges?.();b.I.addUpdateRange?.(0,b.n);b.I.needsUpdate=true}}',
        'Z2b: Zed58 skip resting limb uploads + dirty tex + partial batch addUpdateRange',
    )

    # Z4: Outbreak (sD) — 2m spatial grid for zombie separation (O(N) instead of O(N_zombies * N_peds))
    s = rep(
        s,
        '    let h=0,d=0;\n'
        '    if(i<12)for(let f of n.peds.list){\n'
        '      if(f===t||f.dead||Math.abs(t.x-f.x)>.93||Math.abs(t.z-f.z)>.93||Math.abs(t.y-f.y)>1.2)continue;\n'
        '      let p=t.x-f.x,m=t.z-f.z,A=p*p+m*m;\n'
        '      if(A<.85&&A>1e-4){let g=.92/Math.sqrt(A)-1;h+=p*g,d+=m*g}\n'
        '    }',
        '    let h=0,d=0;\n'
        '    if(i<12){const gr=this._zg73;if(gr){const cx=Math.floor(t.x*.5),cz=Math.floor(t.z*.5);for(let oz=-1;oz<=1;oz++)for(let ox=-1;ox<=1;ox++){const bk=gr.get((cx+ox)*65536+(cz+oz));if(!bk)continue;for(let bi=0;bi<bk.length;bi++){const f=bk[bi];if(f===t||f.dead||Math.abs(t.x-f.x)>.93||Math.abs(t.z-f.z)>.93||Math.abs(t.y-f.y)>1.2)continue;let p=t.x-f.x,m=t.z-f.z,A=p*p+m*m;if(A<.85&&A>1e-4){let g=.92/Math.sqrt(A)-1;h+=p*g,d+=m*g}}}}else for(let f of n.peds.list){if(f===t||f.dead||Math.abs(t.x-f.x)>.93||Math.abs(t.z-f.z)>.93||Math.abs(t.y-f.y)>1.2)continue;let p=t.x-f.x,m=t.z-f.z,A=p*p+m*m;if(A<.85&&A>1e-4){let g=.92/Math.sqrt(A)-1;h+=p*g,d+=m*g}}}',
        'Z4a: Outbreak sD.step 2m spatial grid separation',
    )
    s = rep(
        s,
        '    if(this.fxEl)this.fxEl.classList.toggle("low",s.hp>0&&s.hp<32);',
        '    {const low73=s.hp>0&&s.hp<32;if(this.fxEl&&this._fxLow73!==low73){this._fxLow73=low73;this.fxEl.classList.toggle("low",low73)}}'
        '{const gr=this._zg73||=new Map,pl=this._zp73||=[];let pn=0;for(const bk of gr.values()){bk.length=0;pl[pn++]=bk}gr.clear();const sx=s.x,sz=s.z;for(let j=0;j<i.length;j++){const f=i[j];if(f.dead||Math.abs(f.x-sx)>14||Math.abs(f.z-sz)>14)continue;const k=Math.floor(f.x*.5)*65536+Math.floor(f.z*.5);let bk=gr.get(k);if(!bk){bk=pn>0?pl[--pn]:[];gr.set(k,bk)}bk.push(f)}}',
        'Z4b: Outbreak sD.update build zero-alloc 2m spatial grid + dirty-check low HP class',
    )

    # Z5: Open59 & Swarm — iterate r.zs59 for ring count + dirty-check HUD innerHTML
    s = rep(
        s,
        '  let ring=0;for(const q of g.peds.list)if(q.infected&&!q.dead&&!q.prey59&&SA(q,me)<6)ring++;',
        '  let ring=0;for(const q of r.zs59||g.peds.list)if(q.infected&&!q.dead&&!q.prey59&&SA(q,me)<6)ring++;',
        'Z5a: Open59 count ring using r.zs59 instead of full peds list',
    )
    s = rep(
        s,
        '  r.box.classList.toggle("danger",p.hp<35||!!bossAlive);r.box.innerHTML=\'<div class="swTop">OUTBREAK  \\xb7  \'+String(Math.floor(h)).padStart(2,"0")+":"+String(Math.floor(h%1*60)).padStart(2,"0")+"  \\xb7  "+this.score.toLocaleString()+\' PTS</div><div class="swSub">\'+sub.join("  \\xb7  ")+\'</div><div class="swBars"><span class="swArm" title="Armour"><i style="width:\'+arm+\'%"></i></span>\'+(this.combo>=2?\'<span class="swCmb"><i style="width:\'+Math.round(100*this.comboT/4.8)+\'%"></i></span>\':"")+"</div>"+(bossAlive?\'<div class="swBoss"><b>JUGGERNAUT</b><span><i style="width:\'+Math.max(0,Math.round(100*this.boss.hp/this.boss.maxHp))+\'%"></i></span></div>\':"")}',
        '  const dg73=p.hp<35||!!bossAlive;if(this._dg73!==dg73){this._dg73=dg73;r.box.classList.toggle("danger",dg73)}const hh73=\'<div class="swTop">OUTBREAK  \\xb7  \'+String(Math.floor(h)).padStart(2,"0")+":"+String(Math.floor(h%1*60)).padStart(2,"0")+"  \\xb7  "+this.score.toLocaleString()+\' PTS</div><div class="swSub">\'+sub.join("  \\xb7  ")+\'</div><div class="swBars"><span class="swArm" title="Armour"><i style="width:\'+arm+\'%"></i></span>\'+(this.combo>=2?\'<span class="swCmb"><i style="width:\'+Math.round(100*this.comboT/4.8)+\'%"></i></span>\':"")+"</div>"+(bossAlive?\'<div class="swBoss"><b>JUGGERNAUT</b><span><i style="width:\'+Math.max(0,Math.round(100*this.boss.hp/this.boss.maxHp))+\'%"></i></span></div>\':"");if(this._hh73!==hh73){this._hh73=hh73;r.box.innerHTML=hh73}}',
        'Z5b: Open59 dirty-check HUD innerHTML & danger class',
    )
    s = rep(
        s,
        '    r.box.classList.toggle("danger",p.hp<35||bossAlive);\n'
        '    r.box.innerHTML=\'<div class="swTop">\'+topLine+\'</div>\'\n'
        '      +\'<div class="swSub">\'+subParts.join("  \\xB7  ")+\'</div>\'\n'
        '      +\'<div class="swBars"><span class="swArm" title="Armour"><i style="width:\'+armPct+\'%"></i></span>\'\n'
        '      +(this.combo>=2?\'<span class="swCmb"><i style="width:\'+Math.round(100*this.comboT/4.8)+\'%"></i></span>\':"")+\'</div>\'\n'
        '      +(bossAlive?\'<div class="swBoss"><b>JUGGERNAUT</b><span><i style="width:\'+bossPct+\'%"></i></span></div>\':"")',
        '    const dg73=p.hp<35||!!bossAlive;if(this._dg73!==dg73){this._dg73=dg73;r.box.classList.toggle("danger",dg73)}\n'
        '    const hh73=\'<div class="swTop">\'+topLine+\'</div>\'\n'
        '      +\'<div class="swSub">\'+subParts.join("  \\xB7  ")+\'</div>\'\n'
        '      +\'<div class="swBars"><span class="swArm" title="Armour"><i style="width:\'+armPct+\'%"></i></span>\'\n'
        '      +(this.combo>=2?\'<span class="swCmb"><i style="width:\'+Math.round(100*this.comboT/4.8)+\'%"></i></span>\':"")+\'</div>\'\n'
        '      +(bossAlive?\'<div class="swBoss"><b>JUGGERNAUT</b><span><i style="width:\'+bossPct+\'%"></i></span></div>\':"");\n'
        '    if(this._hh73!==hh73){this._hh73=hh73;r.box.innerHTML=hh73}',
        'Z5c: Swarm dirty-check HUD innerHTML & danger class',
    )

    # Z6: Panic88 in-place compaction & Zdog88 avoid empty alloc
    s = rep(
        s,
        'if(j.out)j.x=1}this.c=this.c.filter(j=>!j.x);',
        'if(j.out)j.x=1}{let w=0;for(let ci=0;ci<this.c.length;ci++)if(!this.c[ci].x)this.c[w++]=this.c[ci];this.c.length=w}',
        'Z6a: Panic88 in-place car list compaction',
    )

    # Z7: Unroll 4-neighbor BFS loop in Stage58.flow() and Climb72.flood() (eliminates 50k+ array allocs/0.2s!)
    s = rep(
        s,
        'while(h<t){const e=q[h++],v=d[e]+10,i=e%n.NX;for(const[o,g]of[[-1,i>0],[1,i<n.NX-1],[-n.NX,e>=n.NX],[n.NX,e<n.b.length-n.NX]]){const f=e+o;if(g&&!n.b[f]&&d[f]>v){d[f]=v;q[t++]=f}}}',
        'const nx=n.NX,bl=n.b.length,nb=n.b,hi=bl-nx;while(h<t){const e=q[h++],v=d[e]+10,i=e%nx;let f;if(i>0){f=e-1;if(!nb[f]&&d[f]>v){d[f]=v;q[t++]=f}}if(i<nx-1){f=e+1;if(!nb[f]&&d[f]>v){d[f]=v;q[t++]=f}}if(e>=nx){f=e-nx;if(!nb[f]&&d[f]>v){d[f]=v;q[t++]=f}}if(e<hi){f=e+nx;if(!nb[f]&&d[f]>v){d[f]=v;q[t++]=f}}}',
        'Z7a: Stage58.flow unroll 4-neighbor BFS loop (zero allocations)',
    )
    s = rep(
        s,
        'while(h<t){const e=q[h++],v=d[e]+1,i=e%n.NX;for(const[o,g]of[[-1,i>0],[1,i<n.NX-1],[-n.NX,e>=n.NX],[n.NX,e<n.b.length-n.NX]]){const f=e+o;if(g&&!n.b[f]&&d[f]>v){d[f]=v;q[t++]=f}}}',
        'const nx=n.NX,bl=n.b.length,nb=n.b,hi=bl-nx;while(h<t){const e=q[h++],v=d[e]+1,i=e%nx;let f;if(i>0){f=e-1;if(!nb[f]&&d[f]>v){d[f]=v;q[t++]=f}}if(i<nx-1){f=e+1;if(!nb[f]&&d[f]>v){d[f]=v;q[t++]=f}}if(e>=nx){f=e-nx;if(!nb[f]&&d[f]>v){d[f]=v;q[t++]=f}}if(e<hi){f=e+nx;if(!nb[f]&&d[f]>v){d[f]=v;q[t++]=f}}}',
        'Z7b: Climb72.flood unroll 4-neighbor BFS loop (zero allocations)',
    )

    # Z8: Stage58.hit scalar ray-AABB + Fx58 zero-alloc puff + idle early-return + partial upload
    s = rep(
        s,
        ' hit(o,d,max){let t=max,n=null;const iv=[1/(d.x||1e-9),1/(d.y||1e-9),1/(d.z||1e-9)],p=[o.x,o.y,o.z];for(const s of this.solid){if(s===this.soft)continue;let a=0,b=t,ax=-1;for(let k=0;k<3;k++){let u=(s[k]-p[k])*iv[k],v=(s[k+3]-p[k])*iv[k];if(u>v){const e=u;u=v;v=e}if(u>a){a=u;ax=k}if(v<b)b=v;if(a>b)break}if(a<=b&&a>0&&a<t&&ax>=0){t=a;n=[0,0,0];n[ax]=-Math.sign([d.x,d.y,d.z][ax])}}',
        ' hit(o,d,max){let t=max,n=null;const dx=d.x,dy=d.y,dz=d.z,ix=1/(dx||1e-9),iy=1/(dy||1e-9),iz=1/(dz||1e-9),ox=o.x,oy=o.y,oz=o.z,S=this.solid,sf=this.soft;for(let si=0;si<S.length;si++){const s=S[si];if(s===sf)continue;let a=0,b=t,ax=-1,u=(s[0]-ox)*ix,v=(s[3]-ox)*ix;if(u>v){const e=u;u=v;v=e}if(u>a){a=u;ax=0}if(v<b)b=v;if(a>b)continue;u=(s[1]-oy)*iy;v=(s[4]-oy)*iy;if(u>v){const e=u;u=v;v=e}if(u>a){a=u;ax=1}if(v<b)b=v;if(a>b)continue;u=(s[2]-oz)*iz;v=(s[5]-oz)*iz;if(u>v){const e=u;u=v;v=e}if(u>a){a=u;ax=2}if(v<b)b=v;if(a<=b&&a>0&&a<t&&ax>=0){t=a;n=ax===0?[-Math.sign(dx),0,0]:ax===1?[0,-Math.sign(dy),0]:[0,0,-Math.sign(dz)]}}',
        'Z8a: Stage58.hit scalar ray-AABB (zero inner allocations)',
    )
    s = rep(
        s,
        ' puff(k,x,y,w,vx,vy,vz,s0,s1,r,g,b,a,life,o={}){const j=this.i;this.i=(j+1)%this.N;const d=this.d[j];this.p.set([x,y,w],j*3);this.v.set([vx,vy,vz],j*3);Object.assign(d,{on:true,k,t:0,L:life,s0,s1,c:[r,g,b],a,r:o.r??Math.random()*6.28,w:o.w??(Math.random()-.5)*.8,g:o.g||0,dr:o.dr??1.6,st:o.st||0,sd:Math.random(),blood:o.blood||0,late:o.late||0})}\n'
        ' update(dt){const[P8,C8,V8,K8]=this.a,p=this.p,v=this.v,S=this.S;let n=0;',
        ' puff(k,x,y,w,vx,vy,vz,s0,s1,r,g,b,a,life,o={}){this._has73=true;const j=this.i;this.i=(j+1)%this.N;const d=this.d[j],i3=j*3;this.p[i3]=x;this.p[i3+1]=y;this.p[i3+2]=w;this.v[i3]=vx;this.v[i3+1]=vy;this.v[i3+2]=vz;d.on=true;d.k=k;d.t=0;d.L=life;d.s0=s0;d.s1=s1;if(d.c){d.c[0]=r;d.c[1]=g;d.c[2]=b}else d.c=[r,g,b];d.a=a;d.r=o.r??Math.random()*6.28;d.w=o.w??(Math.random()-.5)*.8;d.g=o.g||0;d.dr=o.dr??1.6;d.st=o.st||0;d.sd=Math.random();d.blood=o.blood||0;d.late=o.late||0}\n'
        ' update(dt){if(!this._has73&&!this.grow.length)return;const[P8,C8,V8,K8]=this.a,p=this.p,v=this.v,S=this.S;let n=0;',
        'Z8b: Fx58.puff zero-alloc + Fx58.update idle early-return',
    )
    s = rep(
        s,
        '  this.m.geometry.instanceCount=n;this.m.visible=n>0;for(const b of this.a)b.needsUpdate=true;\n'
        '  if(this.grow.length){for(const g of this.grow){g.t+=dt;const u=Math.min(1,g.t/(g.s>.4?2.6:.35)),e=1-(1-u)**3;this.b[0].setW(g.j,g.s*(.35+.65*e));this.b[2].setZ(g.j,.55*(1-e))}this.grow=this.grow.filter(g=>g.t<(g.s>.4?2.6:.35));this.b[0].needsUpdate=this.b[2].needsUpdate=true}}',
        '  if(n===0)this._has73=false;this.m.geometry.instanceCount=n;this.m.visible=n>0;if(n)for(const b of this.a){b.clearUpdateRanges?.();b.addUpdateRange?.(0,n*4);b.needsUpdate=true}\n'
        '  if(this.grow.length){let gw=0;for(let gi=0;gi<this.grow.length;gi++){const g=this.grow[gi],lim=g.s>.4?2.6:.35;g.t+=dt;const u=Math.min(1,g.t/lim),e=1-(1-u)**3;this.b[0].setW(g.j,g.s*(.35+.65*e));this.b[2].setZ(g.j,.55*(1-e));if(g.t<lim)this.grow[gw++]=g}this.grow.length=gw;this.b[0].needsUpdate=this.b[2].needsUpdate=true}}',
        'Z8c: Fx58.update guard GPU upload when n===0 + partial addUpdateRange + in-place grow',
    )

    # Z9: Works58.brain reusable snapshot + Works58.hud dirty-check CSS + LastBus58.fallStep early-return
    s = rep(
        s,
        '  for(const q of[...this.live]){const E=q.foe,',
        '  const _sn73=this._sn73||=[];_sn73.length=0;for(let _i=0;_i<this.live.length;_i++)_sn73.push(this.live[_i]);for(let _i=0;_i<_sn73.length;_i++){const q=_sn73[_i],E=q.foe,',
        'Z9a: Works58.brain zero-alloc live snapshot',
    )
    s = rep(
        s,
        'E.hp.style.setProperty("--s",p.st.toFixed(2));E.hp.style.setProperty("--so",p.st<.98?.9:0);E.med.style.opacity=p.meds?1:.35;E.nade.style.opacity=p.nades?1:.35;',
        'const st73=p.st.toFixed(2);if(set(E.hp,"s",st73))E.hp.style.setProperty("--s",st73);const so73=p.st<.98?.9:0;if(set(E.hp,"so",so73))E.hp.style.setProperty("--so",so73);const mo73=p.meds?1:.35;if(set(E.med,"o",mo73))E.med.style.opacity=mo73;const no73=p.nades?1:.35;if(set(E.nade,"o",no73))E.nade.style.opacity=no73;',
        'Z9b: Works58.hud dirty-check stamina and med/nade CSS writes',
    )
    s = rep(
        s,
        'if(set(E.am,"n",n))E.am.children[2].textContent=n;E.am.style.opacity=1}else E.am.style.opacity=0;\n'
        '  const aim=(s.fpAds||0)>.55,off=aim||p.run||s.reloadT>0||!W||this.gone||p.kick>.1||this.kn9;E.x.classList.toggle("off",!!off);if(!off)E.x.style.setProperty("--g",(4+((W.spread||.01)*(1+p.sp*.12)+(s.bloom||0))*430*(W.pellets?.62:1)).toFixed(1)+"px");',
        'if(set(E.am,"n",n))E.am.children[2].textContent=n;if(set(E.am,"o",1))E.am.style.opacity=1}else if(set(E.am,"o",0))E.am.style.opacity=0;\n'
        '  const aim=(s.fpAds||0)>.55,off=!!(aim||p.run||s.reloadT>0||!W||this.gone||p.kick>.1||this.kn9);if(set(E.x,"off",off))E.x.classList.toggle("off",off);if(!off){const g73=(4+((W.spread||.01)*(1+p.sp*.12)+(s.bloom||0))*430*(W.pellets?.62:1)).toFixed(1)+"px";if(set(E.x,"g",g73))E.x.style.setProperty("--g",g73)}',
        'Z9c: Works58.hud dirty-check ammo opacity & crosshair spread CSS',
    )
    s = rep(
        s,
        ' fallStep(dt){for(let i=this.falls.length;i--;){',
        ' fallStep(dt){if(!this.falls.length)return;for(let i=this.falls.length;i--;){',
        'Z9d: LastBus58.fallStep early return when no falling boards',
    )
    s = rep(
        s,
        'q.w=q.w.map(v=>v*.4);',
        'q.w[0]*=.4;q.w[1]*=.4;q.w[2]*=.4;',
        'Z9e: LastBus58.fallStep avoid array allocation on bounce spin',
    )

    # Z10: Site 72 & Silo 72 Zombies (Deep72.doors, Deep72.shine, Site72.light, Climb72.story)
    s = rep(
        s,
        'const M=new THREE.Matrix4,T=new THREE.Matrix4;let n=0;const L=[];for(let l=this.level-1;l<=this.level+1;l++){if(l<1||l>SILO.levels)continue;for(const d of this.lv(l).doors){const a=d.w*TAU/6,x=Math.cos(a)*O7,z=Math.sin(a)*O7,near=l===this.level&&Math.abs(p.y-levelY(l))<2&&(p.x-x)**2+(p.z-z)**2<(d.amount>.3?16:9.5),lock=this.o.locked?.(l,d.w),go=d.room&&!lock&&(near||d.hold||OPEN7.has(d.type)&&l===this.level)?1:0;if(go!==d.go){d.go=go;if(near||d.amount>.02)this.o.sound?.(go?\'door\':\'shut\',{x,y:levelY(l)+1.5,z})}d.amount+=Math.sign(go-d.amount)*Math.min(Math.abs(go-d.amount),dt*1.35);const q=d.amount*d.amount*(3-2*d.amount);\n'
        '    M.makeRotationY(Math.PI/2-a).setPosition(x,levelY(l),z);this.frame7.setMatrixAt(n,M);for(const s of[-1,1]){T.makeRotationY(s*q*Math.PI*.52).setPosition(s*1.95,0,0);(s<0?this.leafL:this.leafR).setMatrixAt(n,T.premultiply(M))}n++}}\n'
        '  for(const m of[this.leafL,this.leafR,this.frame7]){m.count=n;m.instanceMatrix.needsUpdate=true}',
        'const M=this._dM73||=new THREE.Matrix4,T=this._dT73||=new THREE.Matrix4;let n=0,dChg=this._dLv73!==this.level;this._dLv73=this.level;for(let l=this.level-1;l<=this.level+1;l++){if(l<1||l>SILO.levels)continue;const ds=this.lv(l).doors;for(let di=0;di<ds.length;di++){const d=ds[di],a=d.w*TAU/6,x=Math.cos(a)*O7,z=Math.sin(a)*O7,near=l===this.level&&Math.abs(p.y-levelY(l))<2&&(p.x-x)**2+(p.z-z)**2<(d.amount>.3?16:9.5),lock=this.o.locked?.(l,d.w),go=d.room&&!lock&&(near||d.hold||OPEN7.has(d.type)&&l===this.level)?1:0;if(go!==d.go){d.go=go;dChg=true;if(near||d.amount>.02)this.o.sound?.(go?\'door\':\'shut\',{x,y:levelY(l)+1.5,z})}const prevA=d.amount;d.amount+=Math.sign(go-d.amount)*Math.min(Math.abs(go-d.amount),dt*1.35);if(d.amount!==prevA)dChg=true;n++}}if(dChg||this.frame7.count!==n){let k=0;for(let l=this.level-1;l<=this.level+1;l++){if(l<1||l>SILO.levels)continue;const ds=this.lv(l).doors,ly=levelY(l);for(let di=0;di<ds.length;di++){const d=ds[di],a=d.w*TAU/6,x=Math.cos(a)*O7,z=Math.sin(a)*O7,q=d.amount*d.amount*(3-2*d.amount);M.makeRotationY(Math.PI/2-a).setPosition(x,ly,z);this.frame7.setMatrixAt(k,M);T.makeRotationY(-q*Math.PI*.52).setPosition(-1.95,0,0);this.leafL.setMatrixAt(k,T.premultiply(M));T.makeRotationY(q*Math.PI*.52).setPosition(1.95,0,0);this.leafR.setMatrixAt(k,T.premultiply(M));k++}}this.leafL.count=this.leafR.count=this.frame7.count=k;this.leafL.instanceMatrix.needsUpdate=this.leafR.instanceMatrix.needsUpdate=this.frame7.instanceMatrix.needsUpdate=true}',
        'Z10a: Deep72.doors hoist Matrix4s and upload only when doors move or level changes',
    )
    s = rep(
        s,
        ' shine(p){// the three lamps that shine on wet and polished things\n'
        '  const U=this.look.U,W=this.where,L=[];',
        ' shine(p){// the three lamps that shine on wet and polished things\n'
        '  const U=this.look.U,W=this.where;if(this.nearLamps&&this._shLv73===this.level&&this._shWk73===W.k&&this._shWr73===W.r&&(p.x-this._shX73)**2+(p.y-this._shY73)**2+(p.z-this._shZ73)**2<.06)return;this._shLv73=this.level;this._shWk73=W.k;this._shWr73=W.r;this._shX73=p.x;this._shY73=p.y;this._shZ73=p.z;const L=this._shL73||=[];L.length=0;',
        'Z10b: Deep72.shine cache nearest lamps within 0.25m + reuse scratch list',
    )
    s = rep(
        s,
        ' light(k){const G=this.G,N=G.sun,F=G.hemi,S=G.scene,L=this.D.nearLamps||[],s=this.lit={n:N?.intensity,f:F?.intensity,e:S.environmentIntensity,np:N?.position.clone(),nc:N?.color.clone(),fc:F?.color.clone(),fg:F?.groundColor?.clone(),sh:N?.shadow?.intensity,au:N?.shadow?.autoUpdate,nu:N?.shadow?.needsUpdate};',
        ' light(k){const G=this.G,N=G.sun,F=G.hemi,S=G.scene,L=this.D.nearLamps||[],s=this.lit=this._lit73||={np:new G.camera.position.constructor,nc:new THREE.Color,fc:new THREE.Color,fg:new THREE.Color};s.n=N?.intensity;s.f=F?.intensity;s.e=S.environmentIntensity;s.ex=null;if(N){s.np.copy(N.position);s.nc.copy(N.color);s.sh=N.shadow?.intensity;s.au=N.shadow?.autoUpdate;s.nu=N.shadow?.needsUpdate}if(F){s.fc.copy(F.color);if(F.groundColor)s.fg.copy(F.groundColor)}',
        'Z10c: Site72.light reuse scratch Vector3/Color instead of cloning every frame',
    )
    s = rep(
        s,
        '  const near=this.pick,on=near.filter(e=>Math.abs(e.y-p.y)<2.2);this.pick=on;const was=[...on];this.uses=this.sp72.filter(u=>Math.abs(u.y-1-p.y)<2.2);const had=this.boss,bd=this.boss?.dead;super.story(dt,o);const cur=this.pick;this.pick=near.filter(e=>!was.includes(e)||cur.includes(e));for(const e of cur)if(!this.pick.includes(e))this.pick.push(e);',
        '  const near=this.pick,on=this._on73||=[],was=this._was73||=[],us=this._us73||=[];on.length=0;was.length=0;us.length=0;for(let i=0;i<near.length;i++){const e=near[i];if(Math.abs(e.y-p.y)<2.2){on.push(e);was.push(e)}}for(let i=0;i<this.sp72.length;i++){const u=this.sp72[i];if(Math.abs(u.y-1-p.y)<2.2)us.push(u)}this.pick=on;this.uses=us;const had=this.boss,bd=this.boss?.dead;super.story(dt,o);const cur=this.pick;let w=0;for(let i=0;i<near.length;i++){const e=near[i];if(was.indexOf(e)<0||cur.indexOf(e)>=0)near[w++]=e}near.length=w;for(let i=0;i<cur.length;i++){const e=cur[i];if(near.indexOf(e)<0)near.push(e)}this.pick=near;',
        'Z10d: Climb72.story zero-alloc floor filtering',
    )

    # =========================================================================
    # C. ALL MINI-GAMES & SHARED VFX (G1 - G6)
    # =========================================================================

    # G1: Pub Games (aL.size) — stop calling getBoundingClientRect() at 60Hz (eliminates forced reflow!)
    s = rep(
        s,
        '  size(){\n'
        '    let t=this.cv,e=t.getBoundingClientRect(),s=Math.min(2,devicePixelRatio||1),i=Math.round(e.width*s),n=Math.round(e.height*s);\n'
        '    (t.width!==i||t.height!==n)&&(t.width=i,t.height=n),this.W=e.width,this.H=e.height,this.ctx.setTransform(s,0,0,s,0,0)\n'
        '  }',
        '  size(){\n'
        '    let t=this.cv,s=Math.min(2,devicePixelRatio||1);\n'
        '    if(!this._rzOn73){this._rzOn73=()=>{this._szD73=true};addEventListener("resize",this._rzOn73)}\n'
        '    if(this._szD73||!this.W||!this.H||this._cv73!==t||this._dpr73!==s){\n'
        '      let e=t.getBoundingClientRect(),i=Math.round(e.width*s),n=Math.round(e.height*s);\n'
        '      (t.width!==i||t.height!==n)&&(t.width=i,t.height=n),this.W=e.width,this.H=e.height,this._cv73=t,this._dpr73=s,this._szD73=false\n'
        '    }\n'
        '    this.ctx.setTransform(s,0,0,s,0,0)\n'
        '  }',
        'G1: Pub Games cache canvas rect instead of 60Hz getBoundingClientRect reflow',
    )

    # G2: PlayStack 5 (Gl72 bufferSubData, RACE72 dead sort, Arena.draw explosions, FOOT72 ring buffer, pad72 dirty-check)
    s = rep(
        s,
        'g.bindBuffer(g.ARRAY_BUFFER,this.sb);for(let i=0;i<2;i++){g.enableVertexAttribArray(3+i);g.vertexAttribPointer(3+i,4,g.FLOAT,false,32,i*16);g.vertexAttribDivisor(3+i,1)}g.bindVertexArray(null);this.meshes=[];this.spr=new Float32Array(8*1400);',
        'this.spr=new Float32Array(8*1400);g.bindBuffer(g.ARRAY_BUFFER,this.sb);g.bufferData(g.ARRAY_BUFFER,this.spr.byteLength,g.DYNAMIC_DRAW);for(let i=0;i<2;i++){g.enableVertexAttribArray(3+i);g.vertexAttribPointer(3+i,4,g.FLOAT,false,32,i*16);g.vertexAttribDivisor(3+i,1)}g.bindVertexArray(null);this.meshes=[];',
        'G2a: Gl72 preallocate sprite GPU buffer once',
    )
    s = rep(
        s,
        'g.bindBuffer(g.ARRAY_BUFFER,this.sb);g.bufferData(g.ARRAY_BUFFER,this.spr.subarray(0,n*8),g.DYNAMIC_DRAW);',
        'g.bindBuffer(g.ARRAY_BUFFER,this.sb);g.bufferSubData(g.ARRAY_BUFFER,0,this.spr,0,n*8);',
        'G2b: Gl72.view use bufferSubData instead of GPU reallocation every frame',
    )
    s = rep(
        s,
        '  G.puff.sort((a,b)=>0)}',
        '  }',
        'G2c: RACE72 remove dead O(N log N) no-op puff.sort',
    )
    s = rep(
        s,
        '   const E=s.explosions.filter(e=>e.r===r);if(E.length){c.globalCompositeOperation=\'lighter\';for(const e of E){const m=Math.sin(clamp(e.timer/e.maxTimer,0,1)*Math.PI);if(m<=0)continue;const im=this.fire[e.isDirty?\'d\':e.isMega?\'m\':\'n\'],w=T*(1.1+.75*m)+rnd(7),x=(e.c+.5)*T+rnd(4,-4),y=(e.r+.5)*T-4+rnd(4,-4);c.globalAlpha=Math.min(1,m*1.5);c.drawImage(im,x-w/2,y-w/2,w,w);c.globalAlpha=Math.min(1,m)*.7;c.drawImage(im,x-w*.3,y-w*.62-m*8,w*.6,w*.9)}c.globalAlpha=1;c.globalCompositeOperation=\'source-over\'}',
        '   let _exOn=false;for(let ei=0;ei<s.explosions.length;ei++){const e=s.explosions[ei];if(e.r!==r)continue;const m=Math.sin(clamp(e.timer/e.maxTimer,0,1)*Math.PI);if(m<=0)continue;if(!_exOn){_exOn=true;c.globalCompositeOperation=\'lighter\'}const im=this.fire[e.isDirty?\'d\':e.isMega?\'m\':\'n\'],w=T*(1.1+.75*m)+rnd(7),x=(e.c+.5)*T+rnd(4,-4),y=(e.r+.5)*T-4+rnd(4,-4);c.globalAlpha=Math.min(1,m*1.5);c.drawImage(im,x-w/2,y-w/2,w,w);c.globalAlpha=Math.min(1,m)*.7;c.drawImage(im,x-w*.3,y-w*.62-m*8,w*.6,w*.9)}if(_exOn){c.globalAlpha=1;c.globalCompositeOperation=\'source-over\'}',
        'G2d: PlayStack Arena.draw remove per-row explosions.filter allocation',
    )
    # FOOT72 zero-alloc circular replay ring buffer (materializes chronological this.rec once on goal replay)
    s = rep(
        s,
        'if(this.mode===\'match\'&&this.rec.length>60&&!this.skipR){this.st=\'replay\';this.rp=Math.max(0,this.rec.length-150);this.rq=1;return}this.next()}\n'
        ' next(){this.st=\'wait\';if(this.gold)return this.end();this.rec=[];',
        'if(this.mode===\'match\'&&(this._recN73||0)>60&&!this.skipR){const n=this._recN73,b=this._recB73,st=(this._recW73-n+300)%300;this.rec.length=n;for(let i=0;i<n;i++)this.rec[i]=b[(st+i)%300];this.st=\'replay\';this.rp=Math.max(0,n-150);this.rq=1;return}this.next()}\n'
        ' next(){this.st=\'wait\';if(this.gold)return this.end();this.rec=[];this._recW73=0;this._recN73=0;',
        'G2e: FOOT72 materialize circular replay buffer on goal replay',
    )
    s = rep(
        s,
        ' snap(){const a=[];for(const m of this.men)a.push(m.x,m.z,m.h,m.ph,m.sp,m.ki,m.sl,m.dv,m.dd,m.dn,m.y,m.ce,m.hold);const B=this.ball;a.push(B.x,B.y,B.z,B.rx,B.rz);return Float32Array.from(a)}',
        ' snap(out){const a=out||new Float32Array(this.men.length*13+5);let k=0;for(let i=0;i<this.men.length;i++){const m=this.men[i];a[k++]=m.x;a[k++]=m.z;a[k++]=m.h;a[k++]=m.ph;a[k++]=m.sp;a[k++]=m.ki;a[k++]=m.sl;a[k++]=m.dv;a[k++]=m.dd;a[k++]=m.dn;a[k++]=m.y;a[k++]=m.ce;a[k++]=m.hold}const B=this.ball;a[k++]=B.x;a[k++]=B.y;a[k++]=B.z;a[k++]=B.rx;a[k++]=B.rz;return a}',
        'G2f: FOOT72 zero-alloc snap() writing directly into Float32Array',
    )
    s = rep(
        s,
        'if(this.mode===\'match\'&&(this.st===\'play\'||this.st===\'goal\'&&this.sT>1.7)){this.rec.push(this.snap());if(this.rec.length>300)this.rec.shift()}',
        'if(this.mode===\'match\'&&(this.st===\'play\'||this.st===\'goal\'&&this.sT>1.7)){const B7=this._recB73||=Array.from({length:300},()=>new Float32Array(this.men.length*13+5)),w7=this._recW73||0;this.snap(B7[w7]);this._recW73=(w7+1)%300;if((this._recN73||0)<300)this._recN73=(this._recN73||0)+1}',
        'G2g: FOOT72 circular ring buffer write (no 60Hz alloc or O(300) shift)',
    )
    s = rep(
        s,
        'this.gov(e);document.body.classList.toggle(\'pad72\',!!I.padNow||!!I.kb);',
        'this.gov(e);{const _p73=!!I.padNow||!!I.kb;if(this._pad73!==_p73){this._pad73=_p73;document.body.classList.toggle(\'pad72\',_p73)}}',
        'G2h: Stack72 dirty-check pad72 body class toggle',
    )

    # G3: Drop Zone Battle Royale (_P + Puffs58)
    s = rep(
        s,
        'let l=i.ground?.(r.x,r.z,(i.terrain?.(r.x,r.z)??40)+2)??i.terrain?.(r.x,r.z)??40;',
        'let l=r._gy73;if(l==null||r.y<l+45||(r._gt73=(r._gt73||0)-t)<=0){r._gt73=.25;const tr=i.terrain?.(r.x,r.z)??40;l=r._gy73=i.ground?.(r.x,r.z,tr+2)??tr}',
        'G3a: Royale throttle skydiver ground queries when >45m AGL',
    )
    s = rep(
        s,
        'this.state!=="over"){let i=this.teams.filter(n=>n.alive>0);i.length<=1&&this.finish(i[0]?.id===0)}',
        'this.state!=="over"){let ac=0,last=null;for(let ti=0;ti<this.teams.length;ti++)if(this.teams[ti].alive>0){ac++;last=this.teams[ti]}ac<=1&&this.finish(last?.id===0)}',
        'G3b: Royale zero-alloc alive team count',
    )
    s = rep(
        s,
        ' step(t,Z8){const L=this.L=this.L.filter(p=>p.fix||(p.t+=t)<p.life),A=this.a.array,C=this.c.array;let i=0;for(const p of L){p.x+=p.vx*t;p.y+=p.vy*t;p.z+=p.vz*t;p.s+=p.gr*t;p.gr*=1-Math.min(1,t*.5);const u=p.fix?1:Math.min(1,p.t*5)*(1-p.t/p.life)**.8;A.set([p.x,p.y,p.z,p.s],i*4);C.set([p.r,p.g,p.b,p.a*u],i*4);i++}this.g.instanceCount=i;this.m.visible=i>0;if(i){this.a.needsUpdate=this.c.needsUpdate=true;',
        ' step(t,Z8){const L=this.L,A=this.a.array,C=this.c.array;let w=0,i=0;for(let li=0;li<L.length;li++){const p=L[li];if(!p.fix&&(p.t+=t)>=p.life)continue;L[w++]=p;p.x+=p.vx*t;p.y+=p.vy*t;p.z+=p.vz*t;p.s+=p.gr*t;p.gr*=1-Math.min(1,t*.5);const u=p.fix?1:Math.min(1,p.t*5)*(1-p.t/p.life)**.8,o=i*4;A[o]=p.x;A[o+1]=p.y;A[o+2]=p.z;A[o+3]=p.s;C[o]=p.r;C[o+1]=p.g;C[o+2]=p.b;C[o+3]=p.a*u;i++}L.length=w;this.g.instanceCount=i;this.m.visible=i>0;if(i){this.a.clearUpdateRanges?.();this.a.addUpdateRange?.(0,i*4);this.c.clearUpdateRanges?.();this.c.addUpdateRange?.(0,i*4);this.a.needsUpdate=this.c.needsUpdate=true;',
        'G3c: Drop58 Puffs58 zero-alloc in-place step + partial addUpdateRange',
    )

    # G4: Shipment (oS.hudUpdate + oS.updateTags)
    s = rep(
        s,
        '    document.body.appendChild(t),this.hud=t,this._btnDirty=true;',
        '    document.body.appendChild(t),this.hud=t,this._btnDirty=true,this._hd73={hx:t.querySelector(".hitx"),vig:t.querySelector(".vig"),sup:t.querySelector(".sup"),frag:t.querySelector(".btns .frag"),cls:t.querySelector(".btns .cls"),s0:t.querySelector(".s0"),s1:t.querySelector(".s1"),tm:t.querySelector(".t"),alive:t.querySelector(".alive"),flags:t.querySelector(".flags"),streak:t.querySelector(".streak")};',
        'G4a: Shipment cache HUD DOM elements in hudBuild()',
    )
    s = rep(
        s,
        '    let hx=e.querySelector(".hitx");\n'
        '    if(hx){\n'
        '      hx.classList.toggle("on",this.hitX>0),hx.classList.toggle("crit",this.hitX>0&&this.hitCrit)\n'
        '    }\n'
        '    let vig=e.querySelector(".vig"),hp=this.G.brothers.me.hp??100;\n'
        '    if(vig)vig.style.opacity=this.me.alive&&hp<65?((65-hp)/65*.75).toFixed(2):"0";\n'
        '    let sup=e.querySelector(".sup");\n'
        '    if(sup)sup.style.opacity=this.me.alive&&this.suppT>.05?(this.suppT*.55).toFixed(2):"0";\n'
        '    if(this._btnDirty){\n'
        '      this._btnDirty=false;\n'
        '      let fb=e.querySelector(".btns .frag"),fc=this.me.frags||0;\n'
        '      if(fb){fb.textContent=`FRAG (${fc}) [G]`,fb.disabled=fc<=0}\n'
        '      let cb=e.querySelector(".btns .cls"),ck=this.nextCls||this.activeCls||"assault";\n'
        '      if(cb)cb.textContent=`${c8s[ck].name.split(" ")[0].toUpperCase()}${this.nextCls?"*":""}`\n'
        '    }',
        '    const hd=this._hd73||{};\n'
        '    let hx=hd.hx||e.querySelector(".hitx");\n'
        '    if(hx){\n'
        '      const hOn=this.hitX>0,hCr=hOn&&!!this.hitCrit;if(this._hxOn73!==hOn){this._hxOn73=hOn;hx.classList.toggle("on",hOn)}if(this._hxCr73!==hCr){this._hxCr73=hCr;hx.classList.toggle("crit",hCr)}\n'
        '    }\n'
        '    let vig=hd.vig||e.querySelector(".vig"),hp=this.G.brothers.me.hp??100;\n'
        '    if(vig){const vo=this.me.alive&&hp<65?((65-hp)/65*.75).toFixed(2):"0";if(this._vo73!==vo){this._vo73=vo;vig.style.opacity=vo}}\n'
        '    let sup=hd.sup||e.querySelector(".sup");\n'
        '    if(sup){const so=this.me.alive&&this.suppT>.05?(this.suppT*.55).toFixed(2):"0";if(this._so73!==so){this._so73=so;sup.style.opacity=so}}\n'
        '    if(this._btnDirty){\n'
        '      this._btnDirty=false;\n'
        '      let fb=hd.frag||e.querySelector(".btns .frag"),fc=this.me.frags||0;\n'
        '      if(fb){fb.textContent=`FRAG (${fc}) [G]`,fb.disabled=fc<=0}\n'
        '      let cb=hd.cls||e.querySelector(".btns .cls"),ck=this.nextCls||this.activeCls||"assault";\n'
        '      if(cb)cb.textContent=`${c8s[ck].name.split(" ")[0].toUpperCase()}${this.nextCls?"*":""}`\n'
        '    }',
        'G4b: Shipment hudUpdate use cached DOM refs & dirty-check style/class writes',
    )
    s = rep(
        s,
        '      let p=e.querySelector(".alive"),ts=this.teamSize||4;\n'
        '      if(a){\n'
        '        let x=[0,1].map(b=>this.friendsOf(b).length);\n'
        '        p.hidden=false,p.innerHTML=`<span style="color:${Po[s].color}">${"●".repeat(x[s])}${"○".repeat(Math.max(0,ts-x[s]))}</span> · ROUND ${this.round} · ${s===this.attack?"ATTACK":"DEFEND"} · <span style="color:${Po[i].color}">${"●".repeat(x[i])}${"○".repeat(Math.max(0,ts-x[i]))}</span>`\n'
        '      }else p.innerHTML=`${n.short} ${ts}v${ts} · ${r[s]===r[i]?"LEVEL":r[s]>r[i]?"LEAD +"+(r[s]-r[i]):"TRAIL "+(r[i]-r[s])} · ${Math.max(0,n.goal-r[s])} TO WIN${this.uav[s]>0?\' · <b style="color:#ffb020">UAV</b>\':""}${this.uav[i]>0?\' · <b style="color:#ff5340">ENEMY UAV</b>\':""}`;\n'
        '      if(this.ring28?.token)p.textContent+=" · RINGS "+this.ring28.count+"/3";\n'
        '      let flBox=e.querySelector(".flags");\n'
        '      if(flBox){\n'
        '        if(n===wh.dom&&this.flags.length){\n'
        '          flBox.hidden=false;\n'
        '          flBox.innerHTML=this.flags.map(fl=>{\n'
        '            let cl="fl"+(fl.owner===0?" t0":fl.owner===1?" t1":"")+(fl.contested?" cont":"");\n'
        '            let fillCol=fl.capTeam===0?Po[0].color:fl.capTeam===1?Po[1].color:"#ffb020";\n'
        '            return`<div class="${cl}"><i style="height:${Math.round(fl.prog*100)}%;background:${fillCol}"></i><b>${fl.id}</b></div>`\n'
        '          }).join("")\n'
        '        }else flBox.hidden=true\n'
        '      }',
        '      let p=hd.alive||e.querySelector(".alive"),ts=this.teamSize||4,alH="";\n'
        '      if(a){\n'
        '        let x0=this.friendsOf(0).length,x1=this.friendsOf(1).length,xs=s?x1:x0,xi=s?x0:x1;\n'
        '        p.hidden=false;alH=`<span style="color:${Po[s].color}">${"●".repeat(xs)}${"○".repeat(Math.max(0,ts-xs))}</span> · ROUND ${this.round} · ${s===this.attack?"ATTACK":"DEFEND"} · <span style="color:${Po[i].color}">${"●".repeat(xi)}${"○".repeat(Math.max(0,ts-xi))}</span>`\n'
        '      }else alH=`${n.short} ${ts}v${ts} · ${r[s]===r[i]?"LEVEL":r[s]>r[i]?"LEAD +"+(r[s]-r[i]):"TRAIL "+(r[i]-r[s])} · ${Math.max(0,n.goal-r[s])} TO WIN${this.uav[s]>0?\' · <b style="color:#ffb020">UAV</b>\':""}${this.uav[i]>0?\' · <b style="color:#ff5340">ENEMY UAV</b>\':""}`;\n'
        '      if(this.ring28?.token)alH+=" · RINGS "+this.ring28.count+"/3";\n'
        '      if(this._alH73!==alH){this._alH73=alH;p.innerHTML=alH}\n'
        '      let flBox=hd.flags||e.querySelector(".flags");\n'
        '      if(flBox){\n'
        '        if(n===wh.dom&&this.flags.length){\n'
        '          flBox.hidden=false;\n'
        '          const fH=this.flags.map(fl=>{\n'
        '            let cl="fl"+(fl.owner===0?" t0":fl.owner===1?" t1":"")+(fl.contested?" cont":"");\n'
        '            let fillCol=fl.capTeam===0?Po[0].color:fl.capTeam===1?Po[1].color:"#ffb020";\n'
        '            return`<div class="${cl}"><i style="height:${Math.round(fl.prog*100)}%;background:${fillCol}"></i><b>${fl.id}</b></div>`\n'
        '          }).join("");if(this._flH73!==fH){this._flH73=fH;flBox.innerHTML=fH}\n'
        '        }else if(!flBox.hidden)flBox.hidden=true\n'
        '      }',
        'G4c: Shipment hudUpdate dirty-check alive and domination flags innerHTML',
    )
    s = rep(
        s,
        '      let i=[...this.bots.filter(a=>!a.dead)];\n'
        '      this.me.alive&&i.push(this.meUnit());\n'
        '      let n=null;\n'
        '      for(let a of i)if(Math.hypot(a.u-s.u,a.v-s.v)<1.1){n=a;break}',
        '      let n=null;\n'
        '      for(let bi=0;bi<this.bots.length;bi++){let a=this.bots[bi];if(!a.dead&&Math.hypot(a.u-s.u,a.v-s.v)<1.1){n=a;break}}\n'
        '      if(!n&&this.me.alive){let mu=this.meUnit();if(Math.hypot(mu.u-s.u,mu.v-s.v)<1.1)n=mu}',
        'G4d: Shipment updateTags zero-alloc bot check',
    )

    # G5: Drone Race (oP bot avoidance + oP.hud dirty-rect canvas clear & cached DOM + rH.step)
    s = rep(
        s,
        'for(let D of[...e.bots,{p:r.p}]){if(D===d)continue;let F=d.p.x-D.p.x,N=d.p.y-D.p.y,I=d.p.z-D.p.z,L=F*F+N*N+I*I;if(L<9&&L>1e-4){let U=(3-Math.sqrt(L))*.9;S.x+=F*U,S.y+=N*U+.4*U,S.z+=I*U}}',
        'for(let bi=0;bi<=e.bots.length;bi++){let D=bi<e.bots.length?e.bots[bi]:null,Dp=D?D.p:r.p;if(D===d)continue;let F=d.p.x-Dp.x,N=d.p.y-Dp.y,I=d.p.z-Dp.z,L=F*F+N*N+I*I;if(L<9&&L>1e-4){let U=(3-Math.sqrt(L))*.9;S.x+=F*U,S.y+=N*U+.4*U,S.z+=I*U}}',
        'G5a: Drone Race bot avoidance zero-alloc loop',
    )
    s = rep(
        s,
        'let r=s(".drMark"),l=innerWidth,c=innerHeight,h=Math.min(2,devicePixelRatio||1);r.width!==Math.round(l*h)&&(r.width=Math.round(l*h),r.height=Math.round(c*h));let d=r.getContext("2d");if(d.setTransform(h,0,0,h,0,0),d.clearRect(0,0,l,c),t.state!=="racing"||t.done!=null)return;',
        'let r=this._drM73||(this._drM73=s(".drMark")),l=innerWidth,c=innerHeight,h=Math.min(2,devicePixelRatio||1),rw=Math.round(l*h),rh=Math.round(c*h),rz73=r.width!==rw||r.height!==rh;if(rz73){r.width=rw;r.height=rh;this._dmB73=null}let d=this._drC73||(this._drC73=r.getContext("2d"));d.setTransform(h,0,0,h,0,0);if(this._dmB73){const B=this._dmB73;d.clearRect(B[0],B[1],B[2],B[3]);this._dmB73=null}else if(!rz73)d.clearRect(0,0,l,c);if(t.state!=="racing"||t.done!=null)return;',
        'G5b: Drone Race drMark dirty-rect clear instead of full-screen clearRect',
    )
    s = rep(
        s,
        'd.fillText(`${Math.round(p)} m`,m,A+b+16)}else{g&&(m=l-m,A=c-A);let b=l/2,y=c/2,w=Math.atan2(A-y,m-b),M=b+Math.cos(w)*(l/2-46),v=y+Math.sin(w)*(c/2-46);d.translate(M,v),d.rotate(w),d.beginPath(),d.moveTo(16,0),d.lineTo(-10,-12),d.lineTo(-4,0),d.lineTo(-10,12),d.closePath(),d.fill(),d.stroke(),d.rotate(-w),d.shadowBlur=0,d.font="800 12px GCSans,system-ui",d.textAlign="center",d.fillStyle="#fff",d.fillText(`${Math.round(p)} m`,0,28)}d.restore()}',
        'd.fillText(`${Math.round(p)} m`,m,A+b+16);this._dmB73=[Math.max(0,m-60),Math.max(0,A-b-20),120,b*2+60]}else{g&&(m=l-m,A=c-A);let b=l/2,y=c/2,w=Math.atan2(A-y,m-b),M=b+Math.cos(w)*(l/2-46),v=y+Math.sin(w)*(c/2-46);d.translate(M,v),d.rotate(w),d.beginPath(),d.moveTo(16,0),d.lineTo(-10,-12),d.lineTo(-4,0),d.lineTo(-10,12),d.closePath(),d.fill(),d.stroke(),d.rotate(-w),d.shadowBlur=0,d.font="800 12px GCSans,system-ui",d.textAlign="center",d.fillStyle="#fff",d.fillText(`${Math.round(p)} m`,0,28);this._dmB73=[Math.max(0,M-60),Math.max(0,v-40),120,90]}d.restore()}',
        'G5c: Drone Race record drMark dirty rect bounds',
    )
    s = rep(
        s,
        'step(t){let e=this.spec,s=e.mass,i=s*nH,n=i*e.twr,a=this.stick,r=aH[this.mode],l=this.up.clone(),',
        'step(t){let e=this.spec,s=e.mass,i=s*nH,n=i*e.twr,a=this.stick,r=aH[this.mode],l=(this._up73||=new G).copy(this.up),',
        'G5d: Drone rH.step reuse scratch up vector at 120Hz',
    )

    # G6: Racing / Garden / Stadium / Heist / Fishing / Brawl / Gore / FightFx / Crumble58
    s = rep(
        s,
        'all(){return[...this.venues,...this.events||[],...this.custom,...this.G.motocross?.venues||[]]}',
        'all(){const ev=this.events,mx=this.G.motocross?.venues,k=(this.venues.length<<20)^((ev?.length||0)<<12)^((this.custom.length)<<6)^(mx?.length||0);if(this._all73&&this._allK73===k)return this._all73;this._allK73=k;const o=this._all73||=[];o.length=0;for(let i=0;i<this.venues.length;i++)o.push(this.venues[i]);if(ev)for(let i=0;i<ev.length;i++)o.push(ev[i]);for(let i=0;i<this.custom.length;i++)o.push(this.custom[i]);if(mx)for(let i=0;i<mx.length;i++)o.push(mx[i]);return o}',
        'G6a: Racing BN.all() cached array',
    )
    s = rep(
        s,
        'const dv92=new G;\n'
        'function drone92(R,dt){const t=R.race,D=R.G.drone;if(t.ringm92===undefined){t.ringm92=null;rings92(R)}if(!t.rings92)return;const M=new zt,s1=new G,q1=new Vt,p1=new G;let ch=false;',
        'const dv92=new G,_dM73=new zt,_ds73=new G,_dq73=new Vt,_dp73=new G;\n'
        'function drone92(R,dt){const t=R.race,D=R.G.drone;if(t.ringm92===undefined){t.ringm92=null;rings92(R)}if(!t.rings92)return;const M=_dM73,s1=_ds73,q1=_dq73,p1=_dp73;let ch=false;',
        'G6b: drone92 hoist scratch Matrix4/Vector3/Quaternion',
    )
    s = rep(
        s,
        '  for(const o of this.slick){o.t-=dt;o.age+=dt}this.slick=this.slick.filter(o=>o.t>0);',
        '  {let sw=0;for(let si=0;si<this.slick.length;si++){const o=this.slick[si];o.t-=dt;o.age+=dt;if(o.t>0)this.slick[sw++]=o}this.slick.length=sw}',
        'G6c: Fun92 slick in-place compaction',
    )
    s = rep(
        s,
        '    for(let[_,C]of Object.entries(HYt))if(r.has(_)&&!this.previous.has(_)){',
        '    const _he73=this._hyt73||=Object.entries(HYt);for(let hi=0;hi<_he73.length;hi++){const[_,C]=_he73[hi];if(r.has(_)&&!this.previous.has(_)){',
        'G6d: Garden precompute Object.entries(HYt)',
    )
    s = rep(
        s,
        'if(!this.active)return true}\n'
        '    this.previous.clear();',
        'if(!this.active)return true}}\n'
        '    this.previous.clear();',
        'G6d2: Garden close hoisted HYt loop',
    )
    s = rep(
        s,
        '    n.parentElement.classList.toggle("flash73",!!e.goal);',
        '    {const fg73=!!e.goal;if(this._fg73!==fg73){this._fg73=fg73;n.parentElement.classList.toggle("flash73",fg73)}}',
        'G6e: Stadium Football dirty-check flash73 toggle',
    )
    s = rep(
        s,
        '      (document.getElementById("hud")||document.body).appendChild(s)\n'
        '    }\n'
        '    let t=this.alarm,bj=this.I()?.bankJobs?.job,w=this.G.wanted;\n'
        '    let inSiege=!t&&w?.level>=3&&w.phase==="active"&&(this.G.brothers?.me?.inside||bj);\n'
        '    if(!t&&!bj&&!inSiege){\n'
        '      this.el.hidden||(this.el.hidden=true);\n'
        '    }else{\n'
        '      this.el.hidden=false;\n'
        '      let sm=this.el.querySelector("small"),bEl=this.el.querySelector("b"),bar=this.el.querySelector("i");',
        '      (document.getElementById("hud")||document.body).appendChild(s);this._sm73=s.querySelector("small");this._b73=s.querySelector("b");this._i73=s.querySelector("i")\n'
        '    }\n'
        '    let t=this.alarm,bj=this.I()?.bankJobs?.job,w=this.G.wanted;\n'
        '    let inSiege=!t&&w?.level>=3&&w.phase==="active"&&(this.G.brothers?.me?.inside||bj);\n'
        '    if(!t&&!bj&&!inSiege){\n'
        '      this.el.hidden||(this.el.hidden=true);\n'
        '    }else{\n'
        '      this.el.hidden&&(this.el.hidden=false);\n'
        '      let sm=this._sm73,bEl=this._b73,bar=this._i73;',
        'G6f: Heist gL.draw cache small/b/i DOM refs',
    )
    s = rep(
        s,
        'let p=i.setRod(this.butt(),this.rodDir(),u,f/(this.rodSpec().tc*G1)+(this.state==="windup"?.15+this.charge*.25:0),r,this.crank),m=[];if(h){let g=p.clone(),x=h.clone(),b=24,y=g.distanceTo(x),w=c?Math.max(0,this.line-y):l?.flying?0:Math.max(.05,(this.line||y)-y)+(a==="float"?.3:.05);for(let M=0;M<=b;M++){let v=M/b,E=g.clone().lerp(x,v);E.y-=Math.sin(Math.PI*v)*Math.min(y*.12,w*.6+(c?0:.02*y)),E.y<n.level-.01&&M<b&&!c&&(E.y=Math.max(E.y,n.level-.01)),m.push(E)}}',
        'let p=i.setRod(this.butt(),this.rodDir(),u,f/(this.rodSpec().tc*G1)+(this.state==="windup"?.15+this.charge*.25:0),r,this.crank),m=this._lm73||=[];m.length=0;if(h){let bp=this._lp73||=Array.from({length:25},()=>new G),b=24,y=p.distanceTo(h),w=c?Math.max(0,this.line-y):l?.flying?0:Math.max(.05,(this.line||y)-y)+(a==="float"?.3:.05),sag=Math.min(y*.12,w*.6+(c?0:.02*y));for(let M=0;M<=b;M++){let v=M/b,E=bp[M].copy(p).lerp(h,v);E.y-=Math.sin(Math.PI*v)*sag,E.y<n.level-.01&&M<b&&!c&&(E.y=Math.max(E.y,n.level-.01)),m.push(E)}}',
        'G6g: Fishing EH.draw preallocate 25 line Vector3 points',
    )
    s = rep(
        s,
        'for(let a of[...this.fighters])this.fighter(a,t,n);',
        'if(this.fighters.size){const fs=this._fs73||=[];fs.length=0;for(let a of this.fighters)fs.push(a);for(let fi=0;fi<fs.length;fi++)this.fighter(fs[fi],t,n)}',
        'G6h: Brawl RH.update skip array spread when no active fighters',
    )
    s = rep(
        s,
        'if(this.growing.length){for(let s of this.growing){if(this.fx31.gen[s.i]!==s.token||!this.fx31.end[s.i]){s.t=s.secs;continue}s.t+=t;let i=.04+.96*Math.sqrt(Math.min(1,s.t/s.secs));this.decals.getMatrixAt(s.i,Wl);let n=C0.setFromMatrixColumn(Wl,0).length(),a=Cm.setFromMatrixColumn(Wl,1).length(),r=s.size*i;if(n>0){C0.multiplyScalar(r/n),Cm.multiplyScalar(r/Math.max(1e-6,a)),p8.setFromMatrixColumn(Wl,2);let l=Wl.elements[12],c=Wl.elements[13],h=Wl.elements[14];Wl.makeBasis(C0,Cm,p8),Wl.setPosition(l,c,h),this.decals.setMatrixAt(s.i,Wl),this.decals.instanceMatrix.needsUpdate=true}}this.growing=this.growing.filter(s=>s.t<s.secs)}',
        'if(this.growing.length){let gw=0,gUp=false;for(let gi=0;gi<this.growing.length;gi++){let s=this.growing[gi];if(this.fx31.gen[s.i]!==s.token||!this.fx31.end[s.i]){s.t=s.secs;continue}s.t+=t;let i=.04+.96*Math.sqrt(Math.min(1,s.t/s.secs));this.decals.getMatrixAt(s.i,Wl);let n=C0.setFromMatrixColumn(Wl,0).length(),a=Cm.setFromMatrixColumn(Wl,1).length(),r=s.size*i;if(n>0){C0.multiplyScalar(r/n),Cm.multiplyScalar(r/Math.max(1e-6,a)),p8.setFromMatrixColumn(Wl,2);let l=Wl.elements[12],c=Wl.elements[13],h=Wl.elements[14];Wl.makeBasis(C0,Cm,p8),Wl.setPosition(l,c,h),this.decals.setMatrixAt(s.i,Wl);gUp=true}if(s.t<s.secs)this.growing[gw++]=s}this.growing.length=gw;if(gUp)this.decals.instanceMatrix.needsUpdate=true}',
        'G6i: Gore growing blood pools in-place compaction + single needsUpdate',
    )
    s = rep(
        s,
        'return l.visible=false,l.frustumCulled=false,l.renderOrder=7,t.scene.add(l),{s:l,t:9,life:1}}',
        'return l.visible=false,l.frustumCulled=false,l.renderOrder=7,t.scene.add(l),{s:l,t:9,life:1,v:new G}}',
        'G6j1: FightFx preallocate velocity Vector3 on pool entries',
    )
    s = rep(
        s,
        'd.v=new G(e.x+(Math.random()-.5)*.9,e.y+.25+Math.random()*.6,e.z+(Math.random()-.5)*.9).normalize().multiplyScalar(u),',
        'd.v.set(e.x+(Math.random()-.5)*.9,e.y+.25+Math.random()*.6,e.z+(Math.random()-.5)*.9).normalize().multiplyScalar(u),',
        'G6j2: FightFx.hit reuse preallocated d.v',
    )
    s = rep(
        s,
        'a.v=new G(Math.cos(r)*.9,.35+Math.random()*.3,Math.sin(r)*.9),',
        'a.v.set(Math.cos(r)*.9,.35+Math.random()*.3,Math.sin(r)*.9),',
        'G6j3: FightFx.dustAt reuse preallocated a.v',
    )
    s = rep(
        s,
        'for(const b of this.bodies.slice()){const rb=b.rb;',
        'const _bs73=this._bs73||=[];_bs73.length=0;for(let bi=0;bi<this.bodies.length;bi++)_bs73.push(this.bodies[bi]);for(let bi=0;bi<_bs73.length;bi++){const b=_bs73[bi],rb=b.rb;',
        'G6k: Crumble58.update reuse bodies snapshot instead of slice() every frame',
    )

    # =========================================================================
    # D. VERSION BUMP (1.9.05 -> 1.9.06) — save keys preserved untouched!
    # =========================================================================
    s = rep(s, 'var bht="1.9.05",nc=[];', 'var bht="1.9.06",nc=[];', 'VER1: error log version')
    s = rep(s, 'kind:"save",version:"1.9.05",', 'kind:"save",version:"1.9.06",', 'VER2: save export version')
    s = rep(s, 'mS="greenCounty.backend",AS="1.9.05";', 'mS="greenCounty.backend",AS="1.9.06";', 'VER3: runtime display version AS')

    return s


if __name__ == '__main__':
    app_in, app_out = sys.argv[1:3]
    src = Path(app_in).read_text()
    out = apply_modes_patches(src)
    Path(app_out).write_text(out)
    print(f"Modes & Zombies patches + v1.9.06 applied cleanly: app.js {len(src)} -> {len(out)} (+{len(out)-len(src)})")
