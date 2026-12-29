#!/usr/bin/env python3
"""
patch_driveby76.py IN_APP OUT_APP

dev-76 Drive-By Shooting Overhaul (Cars + Motorbikes/Dirtbikes/Push Bikes) + v1.9.09 Bump:
  D1. Enable drive-by shooting on BOTH cars AND two-wheelers (superbikes, sports bikes,
      dirtbikes, mopeds, e-bikes, bicycles, BMX) in countyFrame(), county9.canUseWindow(),
      countyReady(), and touch65().
  D2. Fix Car Drive-By visuals & aim alignment:
      - Cleaner outside-the-window camera clearance (W*.5 + .21) & smooth continuous side-switch
      - Mirror gun horizontal offset to match active window side (left vs right) with tighter focus
      - Tuck off-hand (fpArms.rig.L) cleanly inside cabin during one-handed drive-by so no floating
        second arm clips through the car pillar/roof (restored automatically on foot!)
      - Re-align gun barrel quaternion to exact crosshair ray after lateral clearance clamp so
        muzzle flash, barrel sightline, and bullets converge squarely on #countyDot!
      - Snappier window roll-down (14/s, ready at down > .45).
  D3. Authentic 3rd-Person & 1st-Person Motorbike / Bike Drive-By:
      - 3rd-person over-the-shoulder bike aim cam with full 360-degree free aim (forward, sides, rear)
      - Rider's LEFT hand stays locked on the left handlebar via ride93() while torso/neck/head
        twist smoothly toward the crosshair and RIGHT arm + 3D gun aim straight at the target!
      - Works on road motorbikes, superbikes, dirtbikes/MX, mopeds, and push bikes!
      - Seamless 1st-person handlebar aiming when cam.car === 3.
  D4. Bump runtime version 1.9.08 -> 1.9.09 (save keys untouched!).
"""
import sys
from pathlib import Path


def rep(src: str, old: str, new: str, label: str) -> str:
    n = src.count(old)
    if n != 1:
        raise RuntimeError(f"[{label}] expected 1 occurrence, found {n}\nOLD={old[:220]!r}")
    return src.replace(old, new, 1)


def apply_driveby_patches(s: str) -> str:
    # -------------------------------------------------------------------------
    # D1. Allow drive-by on two-wheelers & speed up car window roll-down
    # -------------------------------------------------------------------------
    s = rep(
        s,
        "function canUseWindow(v,w) {\n"
        "  return !!v?.def && v.def.wheels!==2 && !v.burnt && !v._air && !v._mx?.air &&\n"
        "    !!w && !w.melee && !w.launcher && !w.throwable &&\n"
        "    (w.hold==='pistol'||['uzi','smg','sawnoff'].includes(w.base49||w.key));\n"
        "}",
        "function canUseWindow(v,w) {\n"
        "  return !!v?.def && !v.burnt && !v._air && !v._mx?.air && !v.fallenBike &&\n"
        "    !!w && !w.melee && !w.launcher && !w.throwable &&\n"
        "    (w.hold==='pistol'||['uzi','smg','sawnoff'].includes(w.base49||w.key));\n"
        "}",
        'D1a: county9.canUseWindow allow two-wheelers (motorbikes, dirtbikes, push bikes)',
    )

    s = rep(
        s,
        "const ok2=!!(D&&D.W>1.3&&D.H>1&&!D.open&&!D.prop&&D.wheels!==2&&D.L<8&&!v.burnt);",
        "const isBike76=!!(D&&D.wheels===2&&!v.fallenBike&&!v.burnt);const ok2=isBike76||!!(D&&D.W>1.3&&D.H>1&&!D.open&&!D.prop&&D.L<8&&!v.burnt);",
        'D1b: countyFrame enable countyCab on two-wheelers as well as cars',
    )

    s = rep(
        s,
        "c.slide=step(c.slide||0,c.want?1:0,c.aim9?8:1.6);c.angle=c.travel*c.travel*(3-2*c.travel);c.down=c.slide*c.slide*(3-2*c.slide);if(c.angle>.015||c.down>.001)countyDoor(G10,c,c.display);else{if(c.mesh)c.mesh.visible=false;if(countyCut)countyCut[0].value.y=-1e4;if(!car)c.display=null}",
        "const bkD76=c.display.def?.wheels===2;if(bkD76){c.open=false;c.travel=c.angle=0;c.slide=c.down=1;if(c.mesh)c.mesh.visible=false;if(countyCut)countyCut[0].value.y=-1e4;if(!car)c.display=null}else{c.slide=step(c.slide||0,c.want?1:0,c.aim9?14:2.2);c.angle=c.travel*c.travel*(3-2*c.travel);c.down=c.slide*c.slide*(3-2*c.slide);if(c.angle>.015||c.down>.001)countyDoor(G10,c,c.display);else{if(c.mesh)c.mesh.visible=false;if(countyCut)countyCut[0].value.y=-1e4;if(!car)c.display=null}}",
        'D1c: instant ready on bikes (no car door/window) & faster window drop on cars',
    )

    s = rep(
        s,
        "return !!(c?.car&&c.car.id===G10.brothers.me.vehicle&&c.allowed&&c.aim9&&c.down>.78&&county9.canUseWindow(c.car,G10.combat.weapon(G10.brothers.active)));",
        "return !!(c?.car&&c.car.id===G10.brothers.me.vehicle&&c.allowed&&c.aim9&&(c.car.def?.wheels===2||c.down>.45)&&county9.canUseWindow(c.car,G10.combat.weapon(G10.brothers.active)));",
        'D1d: countyReady snappy readiness threshold (.45 on cars, instant on bikes)',
    )

    s = rep(
        s,
        "  if(aim.textContent!==(c.aim9?'Drive':'Aim'))aim.textContent=c.aim9?'Drive':'Aim';\n"
        "  side.hidden=!c.aim9",
        "  if(aim.textContent!==(c.aim9?'Drive':'Aim'))aim.textContent=c.aim9?'Drive':'Aim';\n"
        "  side.hidden=!c.aim9||c.car?.def?.wheels===2",
        'D1e: hide car-window Side button when on a bike (360-degree free aim)',
    )

    # -------------------------------------------------------------------------
    # D2. Upgraded cabLook65 & windowCam65 (Cars + 3P Over-the-Shoulder Bike Cam)
    # -------------------------------------------------------------------------
    s = rep(
        s,
        "function cabLook65(b,v,c,enabled){\n"
        " const h=b.cam\n"
        " if(enabled&&!c.aim9){\n"
        "  const off=Math.atan2(Math.sin(h.yaw-v.heading-Math.PI),Math.cos(h.yaw-v.heading-Math.PI))\n"
        "  c.restore65={yaw:h.yaw-v.heading,pitch:h.pitch}\n"
        "  c.side65=Math.abs(Math.sin(off))>.28?Math.sign(Math.sin(off)):1\n"
        "  const initial=Math.abs(off)>.34&&Math.abs(off)<2.78?Math.abs(off):.79\n"
        "  h.yaw=v.heading+Math.PI+c.side65*initial\n"
        "  h.pitch=h.car===3?.035:Sn((h.pitch||.035)*.45,-.13,.09)\n"
        "  c.heading65=v.heading;c.open=false;c.travel=0;c.angle=0\n"
        " }else if(!enabled&&c.aim9){\n"
        "  if(c.restore65){\n"
        "   h.yaw=v.heading+(h.car===3?Math.PI:c.restore65.yaw)\n"
        "   h.pitch=h.car===3?.06:c.restore65.pitch\n"
        "  }\n"
        "  h.viewCar71=null;c.restore65=null;c.pending65=0;c.held=c.press=c.switch65=false\n"
        "  b.setNear(.1)\n"
        " }\n"
        " if(!enabled)return\n"
        " h.yaw+=Math.atan2(Math.sin(v.heading-c.heading65),Math.cos(v.heading-c.heading65));c.heading65=v.heading\n"
        " let offset=Math.atan2(Math.sin(h.yaw-v.heading-Math.PI),Math.cos(h.yaw-v.heading-Math.PI))\n"
        " if(c.switch65){offset=-offset;c.side65=-c.side65;c.switch65=false}\n"
        " // Keep the same window through small stick reversals at the front and rear centre lines.\n"
        " if(Math.sin(offset)*c.side65<-.19)c.side65*=-1\n"
        " h.yaw=v.heading+Math.PI+offset\n"
        " h.pitch=Sn(h.pitch,-.46,.52)\n"
        "}\n"
        "function windowCam65(b,v,c){\n"
        " const cam=b.G.camera,h=b.cam,D=v.def,van=D.prof===\"van\"&&D.H>2\n"
        " const co=Math.cos(v.heading),si=Math.sin(v.heading)\n"
        " const layout=v.model&&D.wb&&!v.model.startsWith(\"bus\")?b.G.cockpit?.layout?.(v.model,D):null\n"
        " const f=layout?Sn(layout.eyeX+.12,-D.L*.2,D.L*.24):D.L*(van?.174:.041)\n"
        " const out=c.side65*(D.W*.5+.095)\n"
        " const height=layout?Sn(layout.eye,layout.belt+.08,layout.roofY-.06):D.H*(van?.704:.787)\n"
        " const m=v._bm?.elements\n"
        " const dy=Sn((v.pitch||0)*f-(v.roll||0)*out+(m?m[13]-v.y:0),-.19,.19)\n"
        " c.lift71=(c.lift71??dy)+(dy-(c.lift71??dy))*(-Math.expm1(-16*(b.G.dt||1/60)))\n"
        " h.x=v.x+co*f-si*out;h.y=v.y+height+c.lift71;h.z=v.z+si*f+co*out\n"
        " cam.position.set(h.x,h.y,h.z)\n"
        " const rel=h.yaw-v.heading-Math.PI\n"
        " const yaw=v.heading+Math.atan2(c.side65*Math.max(.045,c.side65*Math.sin(rel)),Math.cos(rel))\n"
        " cam.up.set(0,1,0);cam.lookAt(h.x+Math.cos(yaw),h.y-Math.tan(h.pitch),h.z+Math.sin(yaw))\n"
        " b.setNear(.035);cam.updateMatrixWorld(true)\n"
        "}",
        "function cabLook65(b,v,c,enabled){\n"
        " const h=b.cam,bk=v.def?.wheels===2\n"
        " if(enabled&&!c.aim9){\n"
        "  const off=Math.atan2(Math.sin(h.yaw-v.heading-Math.PI),Math.cos(h.yaw-v.heading-Math.PI))\n"
        "  c.restore65={yaw:h.yaw-v.heading,pitch:h.pitch}\n"
        "  c.side65=bk?1:(Math.abs(Math.sin(off))>.22?Math.sign(Math.sin(off)):1)\n"
        "  if(!bk){const initial=Math.abs(off)>.28&&Math.abs(off)<2.82?Math.abs(off):.72;h.yaw=v.heading+Math.PI+c.side65*initial}\n"
        "  h.pitch=h.car===3?.03:Sn((h.pitch||.05)*.5,-.16,.14)\n"
        "  c.heading65=v.heading;c.open=false;c.travel=0;c.angle=0\n"
        " }else if(!enabled&&c.aim9){\n"
        "  if(c.restore65){\n"
        "   h.yaw=v.heading+(h.car===3?Math.PI:c.restore65.yaw)\n"
        "   h.pitch=h.car===3?.06:c.restore65.pitch\n"
        "  }\n"
        "  h.viewCar71=null;c.restore65=null;c.pending65=0;c.held=c.press=c.switch65=false\n"
        "  b.setNear(.1)\n"
        " }\n"
        " if(!enabled)return\n"
        " h.yaw+=Math.atan2(Math.sin(v.heading-c.heading65),Math.cos(v.heading-c.heading65));c.heading65=v.heading\n"
        " let offset=Math.atan2(Math.sin(h.yaw-v.heading-Math.PI),Math.cos(h.yaw-v.heading-Math.PI))\n"
        " if(!bk){\n"
        "  if(c.switch65){offset=-offset;c.side65=-c.side65;c.switch65=false}\n"
        "  if(Math.sin(offset)*c.side65<-.12)c.side65*=-1\n"
        " }\n"
        " h.yaw=v.heading+Math.PI+offset\n"
        " h.pitch=Sn(h.pitch,-.48,.54)\n"
        "}\n"
        "function windowCam65(b,v,c){\n"
        " const cam=b.G.camera,h=b.cam,D=v.def\n"
        " if(D.wheels===2){\n"
        "  const aimY=h.yaw+Math.PI,cp=Math.cos(h.pitch),sp=Math.sin(h.pitch)\n"
        "  const fx=Math.cos(aimY)*cp,fy=-sp,fz=Math.sin(aimY)*cp\n"
        "  if(h.car===3){\n"
        "   const co=Math.cos(v.heading),si=Math.sin(v.heading)\n"
        "   h.x=v.x+co*.08;h.y=(v.y||0)+(v.model==='dirtbike'?1.46:1.34);h.z=v.z+si*.08\n"
        "   cam.position.set(h.x,h.y,h.z);cam.up.set(0,1,0);cam.lookAt(h.x+fx*10,h.y+fy*10,h.z+fz*10)\n"
        "   b.setNear(.04);cam.updateMatrixWorld(true);return\n"
        "  }\n"
        "  const rx=-Math.sin(aimY),rz=Math.cos(aimY)\n"
        "  const px=v.x+rx*.46,py=(v.y||0)+1.48,pz=v.z+rz*.46,dist=2.6\n"
        "  let cx=px-fx*dist,cy=py-fy*dist+.12,cz=pz-fz*dist\n"
        "  const gr=b.G.tiles?.ground?.(cx,cz,(v.y||0)+1.6)\n"
        "  if(gr!=null&&cy<gr+.38)cy=gr+.38\n"
        "  h.x=cx;h.y=cy;h.z=cz\n"
        "  cam.position.set(cx,cy,cz);cam.up.set(0,1,0);cam.lookAt(cx+fx*18,cy+fy*18,cz+fz*18)\n"
        "  b.setNear(.08);cam.updateMatrixWorld(true);return\n"
        " }\n"
        " const van=D.prof===\"van\"&&D.H>2\n"
        " const co=Math.cos(v.heading),si=Math.sin(v.heading)\n"
        " const layout=v.model&&D.wb&&!v.model.startsWith(\"bus\")?b.G.cockpit?.layout?.(v.model,D):null\n"
        " const f=layout?Sn(layout.eyeX+.14,-D.L*.2,D.L*.24):D.L*(van?.174:.048)\n"
        " const out=c.side65*(D.W*.5+.21)\n"
        " const height=layout?Sn(layout.eye+.03,layout.belt+.1,layout.roofY-.03):D.H*(van?.72:.805)\n"
        " const m=v._bm?.elements\n"
        " const dy=Sn((v.pitch||0)*f-(v.roll||0)*out+(m?m[13]-v.y:0),-.19,.19)\n"
        " c.lift71=(c.lift71??dy)+(dy-(c.lift71??dy))*(-Math.expm1(-16*(b.G.dt||1/60)))\n"
        " h.x=v.x+co*f-si*out;h.y=v.y+height+c.lift71;h.z=v.z+si*f+co*out\n"
        " cam.position.set(h.x,h.y,h.z)\n"
        " const rel=h.yaw-v.heading-Math.PI\n"
        " const yaw=v.heading+Math.atan2(c.side65*Math.max(-.02,c.side65*Math.sin(rel)),Math.cos(rel))\n"
        " cam.up.set(0,1,0);cam.lookAt(h.x+Math.cos(yaw),h.y-Math.tan(h.pitch),h.z+Math.sin(yaw))\n"
        " b.setNear(.035);cam.updateMatrixWorld(true)\n"
        "}",
        'D2a: cabLook65 & windowCam65 clean car lean-out + 360-deg over-the-shoulder bike aim cam',
    )

    # Preserve camInside properly on bikes when aiming in 1st-person vs 3rd-person!
    s = rep(
        s,
        "let g=cab9?.aim9?0:this.cam.car,",
        "let g=cab9?.aim9?(s.def?.wheels===2&&this.cam.car===3?3:0):this.cam.car,",
        'D2b: keep 1P handlebar view on bike if cam.car===3 during drive-by',
    )

    # -------------------------------------------------------------------------
    # D3. Fix Car 1P Gun Pose (mirror left/right window, hide floating left arm,
    #     converge barrel onto crosshair) + 3P Bike One-Handed Drive-By Pose!
    # -------------------------------------------------------------------------
    s = rep(
        s,
        "let l=s.countyCab?.acting?.48:i.cam.aimBlend||0,c=l*l*(3-2*l);",
        "let l=s.countyCab?.acting?.72:i.cam.aimBlend||0,c=l*l*(3-2*l);",
        'D3a: tighter focused gun aim blend during car/1P drive-by',
    )

    s = rep(
        s,
        "a.d58&&([w,M,v]=HP58[a.d58.kind]);",
        "a.d58&&([w,M,v]=HP58[a.d58.kind]);if(s.countyCab?.acting){const cs76=s.countyCab.car?.def?.wheels===2?1:(s.countyCab.side65||1);w=Math.abs(w)*.78*cs76;M+=.025;v-=.02}",
        'D3b: mirror drive-by gun horizontal offset to active window side so it never clips car pillar',
    )

    s = rep(
        s,
        "if(fp58){let q=this.fpArms.after(h,new G(tt,it,st),z8.clone().multiply(dJt));rt.copy(q.p).applyMatrix4(h.matrixWorld);n.gunQ.copy(h.quaternion).multiply(q.q)}",
        "if(fp58){let q=this.fpArms.after(h,new G(tt,it,st),z8.clone().multiply(dJt));rt.copy(q.p).applyMatrix4(h.matrixWorld);n.gunQ.copy(h.quaternion).multiply(q.q);const L76=this.fpArms.rig?.L;if(L76?.up){if(s.countyCab?.acting){L76.up.position.set(L76.upPos.x,L76.upPos.y-.45,L76.upPos.z+.22);L76.up.updateMatrixWorld(true)}else if(L76.up.position.y!==L76.upPos.y){L76.up.position.copy(L76.upPos);L76.up.updateMatrixWorld(true)}}}",
        'D3c: tuck floating off-hand inside cabin during car/1P drive-by, restore cleanly on foot',
    )

    s = rep(
        s,
        "function cabGun65(g,c,dt){\n"
        " const b=g.brothers,k=b.active,state=g.combat.s[k];\n"
        " g.combat.poseFirstPerson(k,dt);\n"
        " if(!state.gun||!state.posed)return;\n"
        " const v=c.car,dx=-Math.sin(v.heading)*c.side65,dz=Math.cos(v.heading)*c.side65;\n"
        " const dist=(state.muzzle.x-v.x)*dx+(state.muzzle.z-v.z)*dz;\n"
        " if(dist<v.def.W*.5+.025){\n"
        "  const adjust=v.def.W*.5+.025-dist;\n"
        "  state.gun.position.x+=dx*adjust;state.gun.position.z+=dz*adjust;const r58=g.combat.fpArms?.root;if(r58){r58.position.x+=dx*adjust;r58.position.z+=dz*adjust}\n"
        "  state.muzzle.x+=dx*adjust;state.muzzle.z+=dz*adjust;state.gun.updateMatrixWorld(true)\n"
        " }\n"
        "}\n"
        "function driveFire65(g,dt){\n"
        " const c=g.countyCab,B=g.brothers;\n"
        " if(!c?.car||!B.me.vehicle)return g.combat.update(dt,g.controller.hitPressed,g.controller.hitHeld);\n"
        " const state=g.combat.s[B.active],fire=countyReady(g)&&!g.hud.wheelOpen;\n"
        " if(c.aim9&&(c.press||g.controller.hitPressed))c.pending65=.43;\n"
        " else c.pending65=Math.max(0,(c.pending65||0)-dt);\n"
        " const pad=g.controller.padAim;\n"
        " c.acting=fire;\n"
        " if(fire){\n"
        "  state.posed=false;state.aimT=Math.max(state.aimT,.24);g.controller.padAim=true;\n"
        "  state.aim=Math.max(state.aim,.58);state.cross=null;\n"
        " }else{state.queued=false;if(!c.aim9)c.pending65=0}\n"
        " try{\n"
        "  if(fire)cabGun65(g,c,dt);\n"
        "  g.combat.update(dt,fire&&c.pending65>0,fire&&(c.held||c.pad||g.input.held.has('hit')));\n"
        "  if(fire)c.pending65=0\n"
        " }finally{c.press=false;c.acting=false;g.controller.padAim=pad}\n"
        "}",
        "function cabGun65(g,c,dt){\n"
        " const b=g.brothers,k=b.active,state=g.combat.s[k],wp=g.combat.weapon(k);\n"
        " g.combat.poseFirstPerson(k,dt);\n"
        " if(!state.gun||!state.posed||!wp)return;\n"
        " const v=c.car;\n"
        " if(v.def.wheels!==2){\n"
        "  const dx=-Math.sin(v.heading)*c.side65,dz=Math.cos(v.heading)*c.side65;\n"
        "  const dist=(state.muzzle.x-v.x)*dx+(state.muzzle.z-v.z)*dz;\n"
        "  if(dist<v.def.W*.5+.04){\n"
        "   const adjust=v.def.W*.5+.04-dist;\n"
        "   state.gun.position.x+=dx*adjust;state.gun.position.z+=dz*adjust;const r58=g.combat.fpArms?.root;if(r58){r58.position.x+=dx*adjust;r58.position.z+=dz*adjust}\n"
        "   state.gun.updateMatrixWorld(true)\n"
        "  }\n"
        " }\n"
        " const cl=g.combat.camLine(b.b[k]),cp=g.combat.crossPoint(k,wp);\n"
        " const aimPt=cp?.p&&cp.p.distanceTo(state.gun.position)>1.8?cp.p:cl.o.clone().addScaledVector(cl.d,40);\n"
        " const dir76=aimPt.clone().sub(state.gun.position).normalize();\n"
        " const up76=new G(0,1,0),rt76=new G().crossVectors(up76,dir76);\n"
        " if(rt76.lengthSq()>1e-5){rt76.normalize();const u76=new G().crossVectors(dir76,rt76).normalize();const qAim=new Vt().setFromRotationMatrix($xt.makeBasis(rt76,u76,dir76));state.gunQ.slerp(qAim,.85);state.gun.quaternion.copy(state.gunQ)}\n"
        " state.gun.updateMatrixWorld(true);\n"
        " const mz=wp.muzzle||[0,0,.25];\n"
        " state.muzzle.set(mz[0]*wp.scale,mz[1]*wp.scale,mz[2]*wp.scale).applyQuaternion(state.gunQ).add(state.gun.position)\n"
        "}\n"
        "function driveFire65(g,dt){\n"
        " const c=g.countyCab,B=g.brothers;\n"
        " if(!c?.car||!B.me.vehicle)return g.combat.update(dt,g.controller.hitPressed,g.controller.hitHeld);\n"
        " const state=g.combat.s[B.active],fire=countyReady(g)&&!g.hud.wheelOpen,bike3p76=c.car.def?.wheels===2&&!c.car.camInside;\n"
        " if(c.aim9&&(c.press||g.controller.hitPressed))c.pending65=.43;\n"
        " else c.pending65=Math.max(0,(c.pending65||0)-dt);\n"
        " const pad=g.controller.padAim;\n"
        " c.acting=fire;\n"
        " if(fire){\n"
        "  if(!bike3p76)state.posed=false;else g.combat.fpArms?.hide?.();\n"
        "  state.aimT=Math.max(state.aimT,.24);g.controller.padAim=true;\n"
        "  state.aim=Math.max(state.aim,bike3p76?.95:.58);state.cross=null;\n"
        " }else{state.queued=false;if(!c.aim9)c.pending65=0}\n"
        " try{\n"
        "  if(fire&&!bike3p76)cabGun65(g,c,dt);\n"
        "  g.combat.update(dt,fire&&c.pending65>0,fire&&(c.held||c.pad||g.input.held.has('hit')));\n"
        "  if(fire)c.pending65=0\n"
        " }finally{c.press=false;c.acting=false;g.controller.padAim=pad}\n"
        "}",
        'D3d: converge car drive-by gun barrel onto crosshair + clean 3P bike drive-by firing path',
    )

    # Bike 3P drive-by: in ride93(), keep LEFT hand on handlebar and free RIGHT arm when aiming on a 2-wheeler!
    s = rep(
        s,
        'const A=u.arms;["R","L"].forEach((s,i)=>{const h=o.hands[i],w=A.wristFor(s,h.p,h.F,h.N);A.reach(s,w,h.F,h.N,h.pole,1);A.grip(s,h.rimC,h.rimT,h.rimR+.009,h.thumb,1)});return true',
        'const A=u.arms,bkAim76=!!(v.player&&v.def?.wheels===2&&P.countyCab?.aim9&&!v.camInside);["R","L"].forEach((s,i)=>{if(bkAim76&&s==="R")return;const h=o.hands[i],w=A.wristFor(s,h.p,h.F,h.N);A.reach(s,w,h.F,h.N,h.pole,1);A.grip(s,h.rimC,h.rimT,h.rimR+.009,h.thumb,1)});return true',
        'D3e: ride93 keep LEFT hand locked on bike handlebar while freeing RIGHT arm for drive-by',
    )

    # Run combat.pose() AFTER ride93() when aiming on ANY bike (including dirtbike MX!) so 3P gun pose overlays cleanly
    s = rep(
        s,
        'd.hero&&(l.ridingId||l.sits93)&&ride93(u,l,s)&&(u.extra=true),',
        'd.hero&&(l.ridingId||l.sits93)&&ride93(u,l,s)&&(u.extra=true),d.hero&&l.ridingId&&P.countyCab?.aim9&&!P.traffic.byId.get(l.ridingId)?.camInside&&(P.combat.pose(u,l,s),u.extra=true),',
        'D3f: run combat.pose() after ride93/qut during 3P bike drive-by',
    )

    # Inside combat.pose(): support 3P one-handed bike drive-by cleanly (left hand untouched on handlebar, right arm + torso aiming gun straight at crosshair!)
    s = rep(
        s,
        'pose(t,e,s){let i=this.G.brothers;if(i?.me?.vehicle&&this.G.countyCab?.aim9)return;',
        'pose(t,e,s){let i=this.G.brothers,v76=i?.me?.vehicle?this.G.countyCab?.car:null,bkAim76=!!(v76&&this.G.countyCab?.aim9&&v76.def?.wheels===2&&!v76.camInside);if(i?.me?.vehicle&&!bkAim76){if(!this.G.countyCab?.aim9){this.ensureGun(0,null);this.s[0].posed=false}return}',
        'D3g: allow 3P bike drive-by inside combat.pose() and hide holstered gun while cruising on bikes',
    )

    # During bkAim76: update aimDir from live camera ray, extend right arm cleanly along aimDir clear of torso/helmet, skip left-arm IK (W=0)!
    s = rep(
        s,
        'if(r&&!r.melee&&t.rest){let O=a.aim*a.aim*(3-2*a.aim);O>.002&&(this.lockUpper(t,h,O),t.body.updateMatrixWorld(true))}',
        'if(bkAim76&&r){const cl76=this.camLine(i.b[n]),cp76=this.crossPoint(n,r),tp76=cp76?.p||cl76.o.clone().addScaledVector(cl76.d,50);a.aim=1;a.aimDir.set(tp76.x-e.x,tp76.y-(e.y+1.36),tp76.z-e.z).normalize();a.aimYaw=Math.atan2(tp76.z-e.z,tp76.x-e.x)}if(r&&!r.melee&&t.rest&&!bkAim76){let O=a.aim*a.aim*(3-2*a.aim);O>.002&&(this.lockUpper(t,h,O),t.body.updateMatrixWorld(true))}',
        'D3h: refresh live aimDir/aimYaw for 3P bike drive-by without locking out handlebar posture',
    )

    s = rep(
        s,
        'let d=a.aim>.02?co(qtt(a.aimYaw,e.heading),-Ytt,Ytt)*a.aim:0;',
        'let d=a.aim>.02?co(qtt(a.aimYaw,e.heading),bkAim76?-1.3:-Ytt,bkAim76?1.3:Ytt)*a.aim:0;',
        'D3i: natural torso/head twist range on bikes during 360-degree drive-by',
    )

    s = rep(
        s,
        'let S=r.bolt&&a.pump>0?Math.sin(co(1-a.pump/.9,0,1)*Math.PI):0;',
        'if(bkAim76){const clSide=E.dot(A);T.copy(u).addScaledVector(E,.46).addScaledVector(A,clSide<0?.16:.06).addScaledVector(rn,.02);w.copy(E).normalize();this.frame(w,M,v,0)}let S=r.bolt&&a.pump>0?Math.sin(co(1-a.pump/.9,0,1)*Math.PI):0;',
        'D3j1: position 3P bike drive-by right hand & aim basis before recoil & wrist IK',
    )

    s = rep(
        s,
        'D=r.hold==="pistol"&&b<.32,',
        'D=bkAim76||(r.hold==="pistol"&&b<.32),',
        'D3j2: skip left-arm IK (W=0) during 3P bike drive-by so left hand stays on handlebar',
    )

    # In combat.shoot(): when firing in 3P bike drive-by, use camLine from camera so bullets hit exact crosshair dot while tracers/flash originate from real gun barrel (a.muzzle)!
    s = rep(
        s,
        'return{o:i.clone().addScaledVector(s,this.G.countyCab?.acting?.035:n),d:s}',
        'return{o:i.clone().addScaledVector(s,this.G.countyCab?.acting?(this.G.countyCab.car?.def?.wheels===2&&!this.G.countyCab.car.camInside?Math.max(1.2,n):0.035):n),d:s}',
        'D3k: camLine ray starts cleanly past rider during 3P bike drive-by so self-body never blocks shots',
    )

    # -------------------------------------------------------------------------
    # D4. Bump runtime version 1.9.08 -> 1.9.09 (save keys untouched!)
    # -------------------------------------------------------------------------
    s = rep(s, 'var bht="1.9.08",nc=[];', 'var bht="1.9.09",nc=[];', 'V76a: error log version -> 1.9.09')
    s = rep(s, 'kind:"save",version:"1.9.08",', 'kind:"save",version:"1.9.09",', 'V76b: save export version -> 1.9.09')
    s = rep(s, 'mS="greenCounty.backend",AS="1.9.08";', 'mS="greenCounty.backend",AS="1.9.09";', 'V76c: runtime display version -> 1.9.09')

    return s


def main():
    in_p, out_p = sys.argv[1:3]
    src = Path(in_p).read_text()
    out = apply_driveby_patches(src)
    Path(out_p).write_text(out)
    print(f"dev-76 drive-by overhaul + v1.9.09 applied cleanly: {len(src)} -> {len(out)} (+{len(out)-len(src)})")


if __name__ == '__main__':
    main()
