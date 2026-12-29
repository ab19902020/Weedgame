#!/usr/bin/env python3
"""
patch_cal77.py IN_APP OUT_APP

dev-77 Calvin ("Cal") Naming + Context-Accurate Voiceover Timing Engine + v1.9.10 Bump:
  C1. Main character is ALWAYS called Calvin / Cal even when wearing a custom character:
      - cg = { name: "Calvin", short: "Cal", ... }
      - named92(b) always returns "Cal" for b.short (never overwritten by custom slot name!)
      - BH.isCal() always returns true (Cal's full voiceover bank stays active on ALL custom looks!)
  C2. Smart BH.ctx() & BH.busy():
      - Tracks real weather (rain, heavyRain, cover, rainComing, clearSky), time (day, hour),
        region (city, berkshire), visited 128m neighborhood tiles (unfamiliar vs familiar),
        nearby NPCs (nearPeds), nearby traffic (nearCars), radio state (radioOn), and
        continuous walking time (walkDur)!
      - Real BH.busy() prevents Cal from talking over phone calls, radio DJs, news, or Last Bus VO!
  C3. Precision context gates in iie & active triggers in BH.update():
      - "Smells like rain, init." / "before it rains?" ONLY fire when overcast/approaching rain
        or light starting rain (NEVER in clear sunshine!), and actively trigger when rain rolls in!
      - "Who even lives round here?" / "Look at that house..." ONLY fire when walking through an
        unvisited/unfamiliar quiet neighborhood (NEVER on familiar streets or busy town centres!)
      - "Good to be back round here" ONLY in familiar visited areas
      - Woodley / Berkshire / A33 lines ONLY in Berkshire; "Berkshire by night" ONLY at night
      - "Stars are out" ONLY on clear nights; Manchester "not even raining" ONLY when dry
      - Crowd lines ONLY when >=3 NPCs nearby; quiet lines ONLY when <=2 NPCs nearby
      - Tired-walking lines ONLY after walking >20s; car/radio lines ONLY in cars with radio on!
      - Natural non-spammy cooldowns (walk 28s, drive 30s, fast 22s, rain 95s, stand 75s)
  C4. Bump runtime version 1.9.09 -> 1.9.10 (save keys untouched!).
"""
import sys
from pathlib import Path


def rep(src: str, old: str, new: str, label: str) -> str:
    n = src.count(old)
    if n != 1:
        raise RuntimeError(f"[{label}] expected 1 occurrence, found {n}\nOLD={old[:220]!r}")
    return src.replace(old, new, 1)


def apply_cal_patches(s: str) -> str:
    # -------------------------------------------------------------------------
    # C1. Always Calvin / Cal + voiceovers ALWAYS active on custom characters!
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'cg={name:"Cal Ward",short:"Cal",outfit:{jacket:0,skin:0,hair:0}};',
        'cg={name:"Calvin",short:"Cal",outfit:{jacket:0,skin:0,hair:0}};',
        'C1a: main character canonical name Calvin / Cal',
    )

    s = rep(
        s,
        'function named92(b){return Object.defineProperty(b,"short",{configurable:true,enumerable:true,set(){},get(){const n=FC92.hero?.p?.name?.trim().split(/\\s+/)[0];return n?n.slice(0,12):"Cal"}})}',
        'function named92(b){return Object.defineProperty(b,"short",{configurable:true,enumerable:true,set(){},get(){return"Cal"}})}',
        'C1b: named92() always keeps main character called Cal even with custom characters',
    )

    s = rep(
        s,
        'isCal(){return FC92.hero?.p.body!=="f"}',
        'isCal(){return true}',
        'C1c: BH.isCal() always active so Calvin speaks with any custom character',
    )

    # -------------------------------------------------------------------------
    # C2. Context-accurate voiceover filter rules (iie) + natural cooldowns
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'iie=[[/helicopter/i,o14=>o14.heli],[/stinger/i,o14=>o14.stinger],[/Left, left|Through the gap|Don\'t crash|boxing me in/i,o14=>o14.inCar],[/walk past|Don\'t look at them/i,o14=>!o14.inCar],[/Windows down/i,o14=>o14.car&&!o14.rain],[/petrol station/i,o14=>o14.car&&o14.fuel<.4],[/Nice day|peak today|Lovely day/i,o14=>o14.day&&!o14.rain],[/Bare people out|everyone at today/i,o14=>o14.day],[/Smells like rain/i,o14=>!o14.rain],[/Bonnet|Insurance|write-off|bent now|paintwork|Who parks|Indicators/i,o14=>o14.car],[/motor|speed cameras|she\'s flying|clear road|cruise|Smooth, man/i,o14=>o14.motor]]',
        'iie=['
        '[/helicopter/i,c=>c.heli],'
        '[/stinger/i,c=>c.stinger],'
        '[/Left, left|Through the gap|Don\'t crash|boxing me in/i,c=>c.inCar],'
        '[/walk past|Don\'t look at them/i,c=>!c.inCar],'
        '[/Smells like rain|before it rains/i,c=>c.rainComing],'
        '[/coming down sideways|soaked right through|My socks are wet|even the ducks/i,c=>c.heavyRain||c.rain>.35],'
        '[/Who even lives round here|Look at that house/i,c=>c.unfamiliar&&!c.inCar],'
        '[/Good to be back round here/i,c=>c.familiar&&!c.inCar],'
        '[/Woodley, man|Classic Berkshire|A thirty three/i,c=>c.berkshire],'
        '[/Berkshire by night/i,c=>c.berkshire&&!c.day],'
        '[/Stars are out/i,c=>!c.day&&c.clearSky],'
        '[/It\'s not even raining/i,c=>!c.raining],'
        '[/Nice day|peak today|Lovely day|Fresh air|barbecue/i,c=>c.day&&!c.raining&&c.cover<.65],'
        '[/Bare people out|Everybody\'s in a rush/i,c=>c.day&&c.nearPeds>=3],'
        '[/Quiet round here|Quiet one today|everyone at today/i,c=>c.nearPeds<=2],'
        '[/Should\'ve got the bus|Should\'ve took the car|Trainers are killing me|Ten thousand steps|getting a cab/i,c=>!c.inCar&&c.walkDur>20],'
        '[/Radio on|tunes up|better playlist|on the radio|Turn it up/i,c=>c.car&&c.radioOn],'
        '[/Windows down/i,c=>c.car&&!c.raining],'
        '[/petrol station/i,c=>c.motor&&c.fuel<.55],'
        '[/Bonnet|Insurance|write-off|bent now|paintwork|Who parks|Indicators|this car|seats go back|car wash|crisps in here|One hand on the wheel/i,c=>c.car],'
        '[/Who taught these people|Who gave this guy|Indicate, will you|it\'s green|traffic light/i,c=>c.inCar&&c.nearCars>=1],'
        '[/motor|speed cameras|she\'s flying|clear road|cruise|Smooth, man/i,c=>c.motor]'
        ']',
        'C2a: strict real-world context gates for all rain, location, night, crowd, walk & car lines',
    )

    s = rep(
        s,
        'const COOL59={walk:16,drive:18,fast:12,chase:7,chase_foot:6,chase_up:14,chase_ram:12,kill:5,headshot:8,kill_multi:16,melee_hit:4,melee_ko:5,stab:5,dry:12,gun_out:90,low:30,stand:60,night:30,morning:60,sun:70,rain:60,run:45,near:22,fall:12,cash:20,horn:14,hit_ped:6,crash:8,carjack:8,hurt:5,',
        'const COOL59={walk:28,drive:30,fast:22,chase:9,chase_foot:8,chase_up:16,chase_ram:14,kill:6,headshot:9,kill_multi:16,melee_hit:5,melee_ko:6,stab:6,dry:14,gun_out:110,low:34,stand:75,night:55,morning:80,sun:95,rain:95,run:55,near:26,fall:14,cash:24,horn:18,hit_ped:7,crash:10,carjack:10,hurt:6,',
        'C2b: natural non-spammy cooldowns for Calvin voiceovers',
    )

    # -------------------------------------------------------------------------
    # C3. Rich BH.ctx(), real BH.busy(), visited-area tracking & weather-onset triggers
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'ctx(){let t=this.G,e=t.brothers?.me,s=e?.vehicle?t.brothers.vehicleOf?.(e):null,i=t.world,n=t.wanted?.block;return{inCar:!!s,car:!!s&&s.def?.wheels!==2,motor:!!s&&!/^(bicycle|bmx)$/.test(s.model),fuel:s?.fuel??1,rain:(i?.cur?.rain??0)>.3,day:(i?.day??1)>.5,stinger:!!(s&&n?.strip&&(n.out??0)>.2),heli:!!t.heli?.up&&t.heli.dist()<600}}busy(){return!1}',
        'ctx(){let t=this.G,e=t.brothers?.me,s=e?.vehicle?t.brothers.vehicleOf?.(e):null,i=t.world,n=t.wanted?.block;'
        'const rv=i?.cur?.rain??0,cv=i?.cur?.cover??0,nr=i?.next?.rain??i?.target?.rain??0;'
        'const raining=rv>.25,heavyRain=rv>.52,rainComing=(rv>.04&&rv<=.42)||(cv>=.56&&rv<=.42)||(nr>.25&&rv<=.42);'
        'const city=e?(isle57(Math.floor(e.x/256),Math.floor(e.z/256))||"reading"):"reading";'
        'let nearPeds=0,nearCars=0;'
        'if(e){for(const p of t.peds?.list||[])if(!p.dead&&!p.infected&&Math.hypot(p.x-e.x,p.z-e.z)<24)nearPeds++;'
        'for(const v of t.traffic?.list||[])if(v!==s&&!v.parked&&!v.hidden&&Math.hypot(v.x-e.x,v.z-e.z)<32)nearCars++}'
        'const cell=e?Math.floor(e.x/128)+"_"+Math.floor(e.z/128):null;'
        'const seen=this.seen77||=new Set,isNew=!!(cell&&seen.size>=2&&!seen.has(cell));'
        'return{inCar:!!s,car:!!s&&s.def?.wheels!==2,motor:!!s&&!/^(bicycle|bmx|ebike|escooter)$/.test(s.model),'
        'fuel:s?.fuel??1,rain:rv,raining,heavyRain,cover:cv,rainComing,clearSky:rv<.05&&cv<.45,'
        'day:(i?.day??1)>.5,city,berkshire:city==="reading",unfamiliar:isNew&&nearPeds<=4,familiar:seen.size>=4&&!isNew,'
        'nearPeds,nearCars,radioOn:!!(t.radio&&t.radio.current!=="off"&&!t.radio.audio?.paused),walkDur:this.s59?.walkDur77||0,'
        'stinger:!!(s&&n?.strip&&(n.out??0)>.2),heli:!!t.heli?.up&&t.heli.dist()<600}}'
        'busy(){let t=this.G;return!!(t.calls?.active||t.phone?.call||t.radio?.djSpeaking||t.outbreak?.bus27?.now||window.cinema38)}',
        'C3a: rich BH.ctx() (weather/clouds/rainComing, visited cells, NPCs, radio, walkDur) & real BH.busy()',
    )

    s = rep(
        s,
        'function alt59(V,t){const G=V.G,h=G.world?.hours?.()??12,sun=(G.world?.cur?.cover??1)<.45&&!(V.ctx().rain),r=Math.random();if(t==="walk"){const me=G.brothers?.me,city=me?isle57(Math.floor(me.x/256),Math.floor(me.z/256)):"";if((h<5||h>=22)&&r<.4)return"night";if(h>=5&&h<9&&r<.3)return"morning";if(sun&&h>9&&h<18&&r<.22)return"sun";if(r>.93)return city||"reading"}if(t==="chase"&&!G.brothers?.me?.vehicle)return"chase_foot";return t}',
        'function alt59(V,t){const G=V.G,c=V.ctx(),h=G.world?.hours?.()??12,sun=c.clearSky&&!c.raining,r=Math.random();if(t==="walk"){if(c.raining&&r<.55)return"rain";if((h<5||h>=22)&&r<.35)return"night";if(h>=5&&h<9&&r<.28)return"morning";if(sun&&h>9&&h<18&&r<.22)return"sun";if(r>.94)return c.city||"reading"}if(t==="chase"&&!G.brothers?.me?.vehicle)return"chase_foot";return t}',
        'C3b: alt59 use accurate rain/clearSky context from BH.ctx()',
    )

    # Track continuous walking time + visited 128m neighborhood cells + active rain-coming & new-area triggers in more59()
    s = rep(
        s,
        'if(!me.vehicle&&free){S.still=sp<.15?S.still+dt:0;if(S.still>26&&!lvl){S.still=8;V.say("stand",{chance:.7})}S.run=sp>4.6&&sp<14?S.run+dt:0;if(S.run>9&&!lvl){S.run=2;V.say("run",{chance:.4})}',
        'if(!me.vehicle&&free){S.walkDur77=sp>.35?(S.walkDur77||0)+dt:Math.max(0,(S.walkDur77||0)-dt*.5);'
        'const cell77=Math.floor(me.x/128)+"_"+Math.floor(me.z/128),seen77=V.seen77||=new Set;'
        'if(S.lastCell77!==cell77){const wasNew=seen77.size>=2&&!seen77.has(cell77);S.lastCell77=cell77;'
        'if(wasNew&&!lvl&&now-(S.unfamT77||-999)>180&&Math.random()<.45){S.unfamT77=now;V.say("walk",{match:/Who even lives round here|Look at that house/i,delay:1.4,chance:.85})}'
        'S.markCellT77=now+12;S.pendingCell77=cell77}else if(S.pendingCell77&&now>=(S.markCellT77||0)){seen77.add(S.pendingCell77);S.pendingCell77=null}'
        'const c77=V.ctx();if(c77.rainComing&&!S.rainWas77&&!lvl&&now-(S.rainHintT77||-999)>180){S.rainHintT77=now;V.say("walk",{match:/Smells like rain|before it rains/i,delay:1.2,chance:.85})}S.rainWas77=c77.rainComing;'
        'S.still=sp<.15?S.still+dt:0;if(S.still>32&&!lvl){S.still=10;V.say("stand",{chance:.65})}S.run=sp>4.6&&sp<14?S.run+dt:0;if(S.run>11&&!lvl){S.run=2;V.say("run",{chance:.38})}',
        'C3c: track walkDur, visited 128m cells & trigger rain-approaching / unfamiliar-area lines cleanly',
    )

    s = rep(
        s,
        '}else{S.still=S.run=0;S.fall=null;S.y=null}',
        '}else{S.still=S.run=S.walkDur77=0;S.fall=null;S.y=null}',
        'C3d: reset walkDur77 when entering vehicle or indoors',
    )

    # Also tune ambient walk/drive/rain trigger intervals in BH.update() so Cal speaks naturally, not nonstop
    s = rep(
        s,
        'd?f>38?Math.random()<t/8&&this.say("fast"):f>6&&Math.random()<t/16&&this.say("drive"):(e.brothers.speedNow??1)>.4&&Math.random()<t/14&&this.say("walk"),(e.world?.cur?.rain??0)>.5&&!d&&Math.random()<t/30&&this.say("rain")',
        'd?f>42?Math.random()<t/12&&this.say("fast"):f>6&&Math.random()<t/24&&this.say("drive"):(e.brothers.speedNow??1)>.4&&Math.random()<t/24&&this.say("walk"),(e.world?.cur?.rain??0)>.35&&!d&&Math.random()<t/36&&this.say("rain")',
        'C3e: natural ambient pacing for walk/drive/fast/rain voiceovers',
    )

    # -------------------------------------------------------------------------
    # C4. Bump runtime version 1.9.09 -> 1.9.10 (save keys untouched!)
    # -------------------------------------------------------------------------
    s = rep(s, 'var bht="1.9.09",nc=[];', 'var bht="1.9.10",nc=[];', 'V77a: error log version -> 1.9.10')
    s = rep(s, 'kind:"save",version:"1.9.09",', 'kind:"save",version:"1.9.10",', 'V77b: save export version -> 1.9.10')
    s = rep(s, 'mS="greenCounty.backend",AS="1.9.09";', 'mS="greenCounty.backend",AS="1.9.10";', 'V77c: runtime display version -> 1.9.10')

    return s


def main():
    in_p, out_p = sys.argv[1:3]
    src = Path(in_p).read_text()
    out = apply_cal_patches(src)
    Path(out_p).write_text(out)
    print(f"dev-77 Calvin naming & context-aware voiceover patches + v1.9.10 applied cleanly: {len(src)} -> {len(out)} (+{len(out)-len(src)})")


if __name__ == '__main__':
    main()
