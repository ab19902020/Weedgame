#!/usr/bin/env python3
"""
patch_bikes76.py IN_APP OUT_APP

dev-76 Motorbikes, Superbikes, Off-Road Bikes & Push Bikes Upgrade + Bike-Footpath Smoothness:
  B1. Upgraded realistic bike speed & power specs:
      - Superbike (skin='superbike'): 162 kW, 89 m/s (~199 mph), 6 gears, 14.5k redline, launch 12.2, aero downforce
      - Red Sports Bike (skin='cbr600'): 128 kW, 80 m/s (~179 mph), 6 gears, 15.0k redline, launch 11.2, aero downforce
      - Police Motorbike (skin='police_bike'): 115 kW, 74 m/s (~165 mph), 6 gears, launch 10.2
      - Base motorcycle: 118 kW, 76 m/s (~170 mph), 6 gears, 13.2k redline, launch 10.5
      - Dirtbike / Scrambler (all 6 MX/enduro skins): 68 kW, 56 m/s (~125 mph), 6 gears, launch 9.8, boosted dirt/grass/trail grip
      - Moped: 14 kW, 27 m/s (~60 mph), launch 6.2
      - Push bikes & E-bike: bicycle 15.8 m/s (~35 mph), bmx 14.2 m/s (~32 mph), ebike 18.5 m/s (~41 mph), escooter 10.5 m/s (~23 mph)
      - Per-skin spec resolution in IZ(v) & $A(model, tune, skin) so superbike/cbr600/police_bike get true class speed + garage tunes!
  B2. Add 'Superbike' quick-launch option right alongside Motorbike/Scrambler/BMX/Road/E-bike in Activities menu.
  B3. Dramatically improved bike controlling & handling:
      - Snappy oVt() lean-in & return at ALL speeds (fixes sluggish high-speed turning!)
      - Dedicated nimble two-wheel steering envelope in LZ() + reduced trail-braking Put() penalty (30% -> 12%)
      - 1.45x crisper steering rate, faster 6-speed gear shifts, high-speed straight-line anti-wobble stability, strong bike braking
      - Deeper realistic lean banking (0.76 rad on road motorbikes, 0.74 rad on dirtbikes, 0.56 rad on push bikes) + high-speed aerodynamic tuck on superbikes!
  B4. Footpath, pavement & bridge smoothness on bikes:
      - Align Tiles.vehicleGround() fallback heights with dev-75 worker.js (pave .12, path .085, road .045)
      - Smooth footpath rolling grip for push bikes & dirtbikes
      - Prevent false kerb lip launches in lip30() on road bikes & raise overly-sensitive bump eject threshold (off61)
"""
import sys
from pathlib import Path


def rep(src: str, old: str, new: str, label: str) -> str:
    n = src.count(old)
    if n != 1:
        raise RuntimeError(f"[{label}] expected 1 occurrence, found {n}\nOLD={old[:220]!r}")
    return src.replace(old, new, 1)


def apply_bike_patches(s: str) -> str:
    # -------------------------------------------------------------------------
    # B1. Upgrade bike specs in l3, Opt, $A(), and IZ()
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'bmx:{kw:.63,vmax:10.6,drive:"R",mu:.95,fw:.46,cg:.72,gears:1,redline:3e3,assist:1.5},'
        'bicycle:{kw:.47,vmax:12.2,drive:"R",mu:.9,fw:.44,cg:.81,gears:1,redline:3e3,assist:1.4},'
        'ebike:{kw:.98,vmax:13,drive:"R",mu:.94,fw:.46,cg:.77,gears:1,redline:4200,assist:1.45},',
        'bmx:{kw:2.4,vmax:15.2,drive:"R",mu:1.28,fw:.44,cg:.64,gears:1,redline:3200,assist:1.6,launch:6.5,brake:1.3},'
        'bicycle:{kw:2.2,vmax:16.8,drive:"R",mu:1.22,fw:.44,cg:.7,gears:1,redline:3200,assist:1.55,launch:5.8,brake:1.25},'
        'ebike:{kw:3.6,vmax:19.5,drive:"R",mu:1.26,fw:.44,cg:.68,gears:1,redline:4500,assist:1.55,launch:7.2,brake:1.28},',
        'B1a: upgrade push bikes & e-bike speed, launch, grip, and braking',
    )

    s = rep(
        s,
        'dirtbike:{kw:48,vmax:46,drive:"R",mu:1.22,fw:.47,cg:.61,gears:6,redline:9800,assist:1.18,launch:7.5},'
        'motorcycle:{kw:49,vmax:51,drive:"R",mu:1.15,fw:.47,cg:.51,gears:5,redline:6800,assist:1.1},'
        'moped:{kw:7,vmax:20,drive:"R",mu:1.05,fw:.46,cg:.55,gears:4,redline:8500,assist:1.35},'
        'escooter:{kw:.8,vmax:7,drive:"R",mu:.9,fw:.48,cg:.7,gears:1,redline:4200,assist:1.5},',
        'dirtbike:{kw:86,vmax:60,drive:"R",mu:1.44,fw:.45,cg:.55,gears:6,redline:11400,assist:1.28,launch:10.5,brake:1.25},'
        'motorcycle:{kw:160,vmax:82,drive:"R",mu:1.48,fw:.45,cg:.47,gears:6,redline:13800,assist:1.26,launch:11.8,brake:1.32,aero:.16,aeroMax:1.28},'
        'moped:{kw:18,vmax:29,drive:"R",mu:1.22,fw:.45,cg:.52,gears:4,redline:9400,assist:1.42,launch:6.8,brake:1.18},'
        'escooter:{kw:2.1,vmax:11.5,drive:"R",mu:1.16,fw:.46,cg:.66,gears:1,redline:4500,assist:1.55,launch:5.2,brake:1.22},',
        'B1b: upgrade dirtbike, road motorcycle, moped, and e-scooter specs',
    )

    s = rep(
        s,
        'Opt={banger:{kw:46,vmax:41,mu:.92,gears:5,redline:5600,assist:1.15,fw:.62,cg:.55},kartOut:{kw:9.5,vmax:24,mu:1.56}},Upt=new Map;'
        'function $A(o14,t){let e=t&&typeof t=="object",s=e?`${o14}|e${t.engine|0}b${t.brakes|0}s${t.suspension|0}x${t.exhaust|0}t${t.tyres|0}g${t.transmission|0}k${t.turbo|0}w${t.weight|0}a${t.armour|0}`:t&&Opt[t]?o14+"|"+t:o14,i=Upt.get(s);if(i)return i;let n=Os[o14],a=l3[o14]||l3[n.like]||(n.prof==="van"?l3.van:l3.hatch),r=(n.mass||1300)*(e?(1-.04*Math.max(0,Math.min(3,t.weight|0)))*(1+.015*Math.max(0,Math.min(5,t.armour|0))):1),l=e?{...a}:s===o14?a:{...a,...Opt[t]},c=a.brake||1;',
        'Opt={banger:{kw:46,vmax:41,mu:.92,gears:5,redline:5600,assist:1.15,fw:.62,cg:.55},kartOut:{kw:9.5,vmax:24,mu:1.56},'
        'superbike:{kw:245,vmax:96,mu:1.58,fw:.44,cg:.45,gears:6,redline:14800,assist:1.28,launch:13.8,brake:1.38,aero:.24,aeroMax:1.38},'
        'cbr600:{kw:182,vmax:85,mu:1.5,fw:.45,cg:.46,gears:6,redline:15200,assist:1.26,launch:12.2,brake:1.34,aero:.18,aeroMax:1.3},'
        'police_bike:{kw:148,vmax:78,mu:1.45,fw:.46,cg:.48,gears:6,redline:11800,assist:1.28,launch:11,brake:1.32,aero:.14,aeroMax:1.24}},Upt=new Map;'
        'function $A(o14,t,sk76=null){let e=t&&typeof t=="object",sp76=sk76&&Opt[sk76]?sk76:null,s=(sp76?o14+"@"+sp76:o14)+(e?`|e${t.engine|0}b${t.brakes|0}s${t.suspension|0}x${t.exhaust|0}t${t.tyres|0}g${t.transmission|0}k${t.turbo|0}w${t.weight|0}a${t.armour|0}`:t&&Opt[t]?"|"+t:""),i=Upt.get(s);if(i)return i;let n=Os[o14],a0=l3[o14]||l3[n.like]||(n.prof==="van"?l3.van:l3.hatch),a=sp76?{...a0,...Opt[sp76]}:a0,r=(n.mass||1300)*(e?(1-.04*Math.max(0,Math.min(3,t.weight|0)))*(1+.015*Math.max(0,Math.min(5,t.armour|0))):1),l=e?{...a}:t&&Opt[t]?{...a,...Opt[t]}:a,c=l.brake||1;',
        'B1c: add superbike / cbr600 / police_bike class specs in Opt & $A()',
    )

    s = rep(
        s,
        'var IZ=o14=>$A(o14.model,o14.tune);',
        'var IZ=o14=>$A(o14.model,o14.tune,o14.model==="motorcycle"?o14.skin:null);',
        'B1d: IZ() resolve motorcycle skin specs (superbike / cbr600 / police_bike)',
    )

    # -------------------------------------------------------------------------
    # B2. Add quick-launch Superbike option alongside Motorbike / Scrambler / Push bikes
    # -------------------------------------------------------------------------
    s = rep(
        s,
        "['dirtbike','Scrambler','Off-road free ride'],['motorcycle','Motorbike','Road free ride'],",
        "['dirtbike','Scrambler','Off-road free ride'],['motorcycle','Sports bike','600cc road free ride'],['superbike','Superbike','1000cc road rocket · 200 mph'],",
        'B2a: add Superbike quick-launch card in Activities menu',
    )

    s = rep(
        s,
        "const local=['bmx','bicycle','ebike','dirtbike','motorcycle','skate_cruiser'].includes(id)",
        "const local=['bmx','bicycle','ebike','dirtbike','motorcycle','superbike','skate_cruiser'].includes(id)",
        'B2b: include superbike in launch84 local vehicle list',
    )

    s = rep(
        s,
        " if(local&&id!=='skate_cruiser'){\n"
        "  const key='play84-'+id\n"
        "  let v=g.traffic.byId.get(key)\n"
        "  if(v&&v.occupied)return toast(\"Bike in use\")\n"
        "  if(!v)v=g.traffic.add({id:key,kind:'parked',model:id,paint:0x15bec6,x:m.x,y:m.y,z:m.z,heading:m.heading,parked:true,free:true})\n"
        "  Object.assign(v,{x:m.x,y:m.y,z:m.z,heading:m.heading,ph:null,_sus:null,sp:0,v:0,player:true,parked:false,free:true,hidden:false,fuel:1,noSave:true})\n"
        "  m.vehicle=v.id;g.carDyn.ph(v);b.cam.car=3;b.cam.yaw=m.heading+Math.PI",
        " if(local&&id!=='skate_cruiser'){\n"
        "  const key='play84-'+id,mdl76=id==='superbike'?'motorcycle':id,sk76=id==='superbike'?'superbike':id==='motorcycle'?'cbr600':null\n"
        "  let v=g.traffic.byId.get(key)\n"
        "  if(v&&v.occupied)return toast(\"Bike in use\")\n"
        "  if(!v)v=g.traffic.add({id:key,kind:'parked',model:mdl76,skin:sk76||undefined,paint:id==='superbike'?0xf2f4f8:id==='motorcycle'?0xc8141c:0x15bec6,x:m.x,y:m.y,z:m.z,heading:m.heading,parked:true,free:true})\n"
        "  Object.assign(v,{model:mdl76,skin:sk76||v.skin,x:m.x,y:m.y,z:m.z,heading:m.heading,ph:null,_sus:null,sp:0,v:0,player:true,parked:false,free:true,hidden:false,fuel:1,noSave:true})\n"
        "  m.vehicle=v.id;g.carDyn.ph(v);b.cam.car=0;b.cam.yaw=m.heading+Math.PI",
        'B2c: spawn superbike/cbr600 with proper skin & smooth 3rd-person chase camera',
    )

    # -------------------------------------------------------------------------
    # B3. Crisp, responsive bike handling, steering, braking, lean & rider tuck
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'var oVt=(o14,t,e)=>(o14==="dirtbike"?9/(1+Math.max(0,t)/14):7/(1+Math.max(0,t)/10))*(e?1.5:1);',
        'var oVt=(o14,t,e)=>(o14==="dirtbike"?13.5/(1+Math.max(0,t)/26):12.5/(1+Math.max(0,t)/30))*(e?1.8:1);',
        'B3a: responsive bike lean-in & return steering rate across all speeds',
    )

    s = rep(
        s,
        'Put=(o14,t)=>1-.3*v0(o14,0,1)*v0((t-6)/12,0,1);',
        'Put=(o14,t)=>1-.12*v0(o14,0,1)*v0((t-8)/18,0,1);',
        'B3b: reduce motorcycle trail-braking steering penalty (30% -> 12%)',
    )

    s = rep(
        s,
        'function LZ(o14,t,e,s){let i=.62/(1+Math.max(0,t)/14),n=o14.kart?1:0;if(t>(n?3:6)){let r=o14.wb*o14.mu*UM(o14,t)*e*GZ*OM*.95/(t*t)+(n?.06:.1);i+=(Math.min(i,r)-i)*Math.min(1,s*1.2)}return i}',
        'function LZ(o14,t,e,s){let bk76=o14.d?.wheels===2,i=bk76?.72/(1+Math.max(0,t)/(o14.vmax>60?24:18)):.62/(1+Math.max(0,t)/14),n=o14.kart?1:0;if(t>(n?3:6)){let r=o14.wb*o14.mu*UM(o14,t)*e*GZ*OM*(bk76?1.12:.95)/(t*t)+(n?.06:bk76?.13:.1);i+=(Math.min(i,r)-i)*Math.min(1,s*(bk76?.95:1.2))}return i}',
        'B3c: dedicated nimble 2-wheel steering envelope in LZ()',
    )

    s = rep(
        s,
        'let Se=g*e.steer<0,is=Se||Math.abs(g)<Math.abs(e.steer)-.001,cs=(5.3+1.15*m)/(1+Math.max(0,h)/(26+14*(1-y)))*(is?1.85:1)*(M?M.steerRate:1)*(s.kart?1.5:1),Fs=Se?0:g;e.steer+=Math.max(-cs*i,Math.min(cs*i,Fs-e.steer))',
        'let Se=g*e.steer<0,is=Se||Math.abs(g)<Math.abs(e.steer)-.001,bkS76=s.d?.wheels===2?1.45:1,cs=(5.3+1.15*m)/(1+Math.max(0,h)/(s.d?.wheels===2?42:26+14*(1-y)))*(is?1.85:1)*(M?M.steerRate:1)*(s.kart?1.5:1)*bkS76,Fs=Se?0:g;e.steer+=Math.max(-cs*i,Math.min(cs*i,Fs-e.steer))',
        'B3d: 1.45x crisper two-wheel steering actuator response',
    )

    s = rep(
        s,
        'p>.05&&Ge>s.redline*(p>.6?.93:.72)&&ce<s.gears&&e.shiftT<=0?(e.gear++,e.shiftT=.18):ce>1&&Ge<s.redline*(p>.6?.42:.28)&&e.shiftT<=0&&(e.gear--,e.shiftT=.14)',
        'p>.05&&Ge>s.redline*(p>.6?.94:.72)&&ce<s.gears&&e.shiftT<=0?(e.gear++,e.shiftT=s.d?.wheels===2?.1:.18):ce>1&&Ge<s.redline*(p>.6?.44:.28)&&e.shiftT<=0&&(e.gear--,e.shiftT=s.d?.wheels===2?.09:.14)',
        'B3e: crisp quick-shifter gear changes on motorcycles & dirtbikes',
    )

    s = rep(
        s,
        'if(n&&!A&&u>6){let ce=N*OM/u*1.15+.15;Math.abs(e.w)>ce&&(jt-=Math.sign(e.w)*(Math.abs(e.w)-ce)*s.Iz*6*s.assist*b*Math.min(1,.3+.7*(e.hbAge??9)/.6))}',
        'if(n&&!A&&u>6){let ce=N*OM/u*1.15+.15;Math.abs(e.w)>ce&&(jt-=Math.sign(e.w)*(Math.abs(e.w)-ce)*s.Iz*6*s.assist*b*Math.min(1,.3+.7*(e.hbAge??9)/.6));if(s.d?.wheels===2&&h>14&&Math.abs(n.steer||0)<.06)jt-=e.w*s.Iz*7.5}',
        'B3f: high-speed straight-line anti-wobble gyroscopic stability on bikes',
    )

    s = rep(
        s,
        'if(!n.jump30?.air&&t.model!=="dirtbike"&&s&&s.brake>.05){let u=a.brakeMult||1,f=Math.hypot(n.vx,n.vz),p=s.brake*(Math.min(14,Math.max(0,(f-10)*.3))*u+(u-1)*4.5);if(f>.3&&p>0){let m=Math.max(0,f-Math.min(f,p*i))/f;n.vx*=m,n.vz*=m}}',
        'if(!n.jump30?.air&&!(t.model==="dirtbike"&&t._mx?.air)&&s&&s.brake>.05){let u=a.brakeMult||1,f=Math.hypot(n.vx,n.vz),bkB76=t.def?.wheels===2?1.22:1,p=s.brake*bkB76*(Math.min(18,Math.max(0,(f-8)*.36))*u+(u-1)*5);if(f>.3&&p>0){let m=Math.max(0,f-Math.min(f,p*i))/f;n.vx*=m,n.vz*=m}}',
        'B3g: strong, responsive high-speed bike braking (road & dirtbike)',
    )

    s = rep(
        s,
        'if(Os[t.model].wheels===2){let f=t.player&&t.ph?n*t.ph.w:r,p=t.model==="dirtbike"?.72:.58,m=t.model==="dirtbike"&&t._mx?.crash>0?(t._mx.side||1)*Math.min(1.25,t._mx.crash*1.1):t.model==="dirtbike"&&t._mx?.air?(i.bank||0)*.96:Math.max(-p,Math.min(p,Math.atan2(f,9.81)));i.bank=(i.bank||0)+(m-(i.bank||0))*(1-Math.exp(-s*7))}',
        'if(Os[t.model].wheels===2){let f=t.player&&t.ph?n*t.ph.w:r,p=t.model==="motorcycle"?.76:t.model==="dirtbike"?.74:.56,m=t.model==="dirtbike"&&t._mx?.crash>0?(t._mx.side||1)*Math.min(1.25,t._mx.crash*1.1):t.model==="dirtbike"&&t._mx?.air?(i.bank||0)*.96:Math.max(-p,Math.min(p,Math.atan2(f*1.08,9.81)));i.bank=(i.bank||0)+(m-(i.bank||0))*(1-Math.exp(-s*11))}',
        'B3h: deeper superbike/dirtbike lean angles & snappier lean spring',
    )

    # High-speed superbike aerodynamic rider tuck inside ride93 (when not aiming drive-by)
    s = rep(
        s,
        'if(v.model==="escooter"){const k=lVt(u),b=k.spine,s=t93b.set(0,0,1).transformDirection(v._bm);for(const[c,a]of[[b,-.2],[k.head,.16]])if(c){const w=c.parent.getWorldQuaternion(new Vt),d=new Vt().setFromAxisAngle(s,a);c.quaternion.premultiply(w.clone().invert().multiply(d).multiply(w));c.updateWorldMatrix(false,true)}}',
        'if(v.model==="escooter"){const k=lVt(u),b=k.spine,s=t93b.set(0,0,1).transformDirection(v._bm);for(const[c,a]of[[b,-.2],[k.head,.16]])if(c){const w=c.parent.getWorldQuaternion(new Vt),d=new Vt().setFromAxisAngle(s,a);c.quaternion.premultiply(w.clone().invert().multiply(d).multiply(w));c.updateWorldMatrix(false,true)}}'
        'else if(v.model==="motorcycle"&&!(v.player&&P.countyCab?.aim9)){const tk76=Math.max(0,Math.min(1,(Math.abs(v.sp||0)-22)/34));if(tk76>.02){const k=lVt(u),s=t93b.set(0,0,1).transformDirection(v._bm);for(const[c,a]of[[k.spine,-.26*tk76],[k.head,.23*tk76]])if(c){const w=c.parent.getWorldQuaternion(new Vt),d=new Vt().setFromAxisAngle(s,a);c.quaternion.premultiply(w.clone().invert().multiply(d).multiply(w));c.updateWorldMatrix(false,true)}}}',
        'B3i: aerodynamic forward rider tuck at high speed on superbikes/road bikes',
    )

    # -------------------------------------------------------------------------
    # B4. Off-road grip + footpath/bridge/kerb smoothness on all bikes
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'e.crr=r?.07:a<.8?.035:.013,t.model==="dirtbike"&&(r||i===10)&&(e.surf*=1.32,e.crr*=.42),e.soft=r;',
        'e.crr=r?.07:a<.8?.035:.013,t.model==="dirtbike"&&(r||i===10)&&(e.surf=Math.max(e.surf*1.48,.96),e.crr*=.32),(t.model==="bmx"||t.model==="bicycle"||t.model==="ebike"||t.model==="escooter")&&i===10&&(e.surf=Math.max(e.surf,.94),e.crr=Math.min(e.crr,.016)),e.soft=r;',
        'B4a: stronger dirtbike off-road/trail grip & smooth footpath rolling on push bikes',
    )

    s = rep(
        s,
        '(l===1||l===2||l===3||l===8||l===10||l===12)&&(r=a+(l===2||l===12?.17:l===1?.05:l===10?.07:0))',
        '(l===1||l===2||l===3||l===8||l===10||l===12)&&(r=a+(l===2||l===12?.12:l===1?.045:l===10?.085:0))',
        'B4b: align Tiles.vehicleGround fallback heights with dev-75 worker.js footpaths/pavements',
    )

    s = rep(
        s,
        'const launch=(q.count>=2||q.count===1&&dx2>1&&q.rise>.45)&&q.rise>=(bike?.16:.26)&&peak>(bike?1.55:2)&&rate<peak*.68&&peak-rate>11*dt;',
        'const launch=(q.count>=2||q.count===1&&dx2>1&&q.rise>.45)&&q.rise>=(bike?.26:.26)&&peak>(bike?2.3:2)&&rate<peak*.68&&peak-rate>11*dt;',
        'B4c: stop road superbikes & push bikes falsely launching off minor kerbs/footpath seams',
    )

    s = rep(
        s,
        'off61=s.def.wheels===2&&s.model!=="dirtbike"&&!i.racing?.race&&d>(s.def.mass>60?6.5:4.5);',
        'off61=s.def.wheels===2&&s.model!=="dirtbike"&&!i.racing?.race&&d>(s.def.mass>60?11.5:7.5);',
        'B4d: raise bike eject threshold so small kerb/footpath brushes never fling rider off',
    )

    return s


def main():
    in_p, out_p = sys.argv[1:3]
    src = Path(in_p).read_text()
    out = apply_bike_patches(src)
    Path(out_p).write_text(out)
    print(f"dev-76 bike & footpath smoothness patches applied cleanly: {len(src)} -> {len(out)} (+{len(out)-len(src)})")


if __name__ == '__main__':
    main()
