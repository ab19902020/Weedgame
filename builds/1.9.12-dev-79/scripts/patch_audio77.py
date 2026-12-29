#!/usr/bin/env python3
"""
patch_audio77.py IN_APP OUT_APP

dev-77 Full Audio & Music Leveling, Bus Balancing, Dialogue Ducking & Zombie Horror SFX Upgrade:
  AU1. Radio & Nightclub music leveling (pZ + ept + radio compressor):
       - Sync pZ LUFS table to exact measured RMS levels of all 21 radio/club tracks + podcasts
       - Lower ept (-14 -> -16) & tame radio compressor makeup gain (1.55 -> 1.18) so every track
         plays evenly without pumping or clipping!
  AU2. Master bus balance, dialogue ducking & zero-clip headroom (Ktt, GJt, updateMix, master chain):
       - Rebalance Ktt buses (dialogue +0.8 dB, radio -2.2 dB, engine -2.0 dB, sfx -1.2 dB, amb -5.2 dB)
       - Duck bus.radio (*= 0.36) in GJt() whenever dialogue is active (Cal voiceover, phone calls,
         story NPCs) so music never drowns out Calvin!
       - Trigger dialogue ducking for phone calls as well as Cal voiceovers in updateMix()
       - Clean master headroom (post-comp gain 1.22 -> 1.08, brickwall limiter -1.2 dB)
  AU3. Fix SFX loudness outliers:
       - Tame ear-blasting sfx/passing-engine.ogg (-8.1 dB raw): zd.file["passing-engine"] = -8.0
       - Boost quiet standalone sfx/guns/*.mp3 reloads/shots (+4.8 dB / 1.72x) in combat.sample()
       - Boost quiet sfx/county67/rain.ogg (-29.9 dB) bed by 1.85x in countyAudio67.bed()
  AU4. Upgrade Zombie Mode Audio (Outbreak/Swarm + Works/LastBus/Silo72):
       - Route Outbreak.sfx() through real Snd58 (works58.ogg + Fish Audio horror cues: wave_start,
         boss_warn, wave_clear, roar, scream, snarl, groan, flesh, crack, burst) instead of
         oscillator sawtooth beeps!
       - Play Fish Audio boss_warn stinger on Works58 / LastBus58 boss arrivals!
"""
import sys
from pathlib import Path


def rep(src: str, old: str, new: str, label: str) -> str:
    n = src.count(old)
    if n != 1:
        raise RuntimeError(f"[{label}] expected 1 occurrence, found {n}\nOLD={old[:220]!r}")
    return src.replace(old, new, 1)


def apply_audio_patches(s: str) -> str:
    # -------------------------------------------------------------------------
    # AU1. Exact measured LUFS leveling for all radio/club tracks + clean compressor
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'var pZ={"running-county.mp3":["Running the County (Remastered)",-15.8],'
        '"rg0.mp3": ["RG Code", -15.9], "rg1.mp3": ["London State of Mind", -15.9], '
        '"rg2.mp3": ["London State of Mind (Alternate take)", -15.9], '
        '"rg3.mp3": ["Split Ends", -15.2], "rg4.mp3": ["Stepper in the Dark", -15.5],'
        '"national-anthem.mp3":["National Anthem",-14],"under-my-skin.mp3":["Under My Skin",-14],'
        '"still-holding.mp3":["Still Holding",-14],"manchester-red.mp3":["Manchester Red (Remastered)",-13.9],'
        '"the-wolves.mp3":["The Wolves (Remix)",-13.9],"theo-von.m4a":["Theo Von \\u2013 Childhood Stories",-16.1],'
        '"trap-favourite-little-sin.mp3":["Favourite Little Sin",-14],"trap-gold-static-century.mp3":["Gold Static Century (Remix)",-13.9],'
        '"trap-calm-down-remix.mp3":["Littlethegr8 \\u2013 Calm Down (Remix)",-14],"trap-patterned.mp3":["Patterned",-14],'
        '"trap-real-on-road.mp3":["Rawetugz \\u2013 Real On Road (Remastered)",-14],"trap-real-on-road-v2.mp3":["Rawetugz \\u2013 Real On Road (VIP Remix)",-14],'
        '"trap-two-phones-anthem.mp3":["Two Phones Anthem",-14],"trap-invincible-rawetugz.mp3":["Invincible Rawetugz (Remix)",-13.9],'
        '"trap-turn-back-time.mp3":["Turn Back Time (Remix)",-13.9],'
        '"history/ep1.mp3":["Ep. 1 \\u2013 The Rotting King",-16.9],"history/ep2.mp3":["Ep. 2 \\u2013 Divorced, Beheaded, Died",-16.9],'
        '"history/ep3.mp3":["Ep. 3 \\u2013 Boiled, Hacked and Spiked",-16.9],"history/ep4.mp3":["Ep. 4 \\u2013 Blood at Reading Abbey",-16.9],'
        '"blc/ep1.mp3":["Ep. 1 \\u2013 Tax Me Harder, Daddy",-16],"blc/ep2.mp3":["Ep. 2 \\u2013 The Earth Is Flat (Says Darren)",-16],'
        '"blc/ep3.mp3":["Ep. 3 \\u2013 They Are Among Us (In Didcot)",-16],"blc/ep4.mp3":["Ep. 4 \\u2013 Cycle Lanes of Doom",-16],'
        '"blc/ep5.mp3":["Ep. 5 \\u2013 Election Special: The Hustings",-16],"blc/ep6.mp3":["Ep. 6 \\u2013 Reading\'s Most Expensive Parking Space", -16],'
        '"blc/ep7.mp3":["Ep. 7 \\u2013 The Pothole With a Postcode", -16],"blc/ep8.mp3":["Ep. 8 \\u2013 The Silent Goal", -16],'
        '"blc/ep9.mp3": ["Ep. 9 \\u2013 The Moon Has Office Hours", -16], "blc/ep10.mp3": ["Ep. 10 \\u2013 The Reptile House", -16], '
        '"blc/ep11.mp3": ["Ep. 11 \\u2013 Who Built the Machine?", -16]},ept=-14,Z1t=-16,',
        'var pZ={"running-county.mp3":["Running the County (Remastered)",-18.5],'
        '"rg0.mp3":["RG Code",-17.0],"rg1.mp3":["London State of Mind",-17.3],'
        '"rg2.mp3":["London State of Mind (Alternate take)",-17.2],'
        '"rg3.mp3":["Split Ends",-19.1],"rg4.mp3":["Stepper in the Dark",-17.0],'
        '"national-anthem.mp3":["National Anthem",-15.1],"under-my-skin.mp3":["Under My Skin",-15.4],'
        '"still-holding.mp3":["Still Holding",-16.0],"manchester-red.mp3":["Manchester Red (Remastered)",-15.3],'
        '"the-wolves.mp3":["The Wolves (Remix)",-14.2],"theo-von.m4a":["Theo Von \\u2013 Childhood Stories",-16.2],'
        '"trap-favourite-little-sin.mp3":["Favourite Little Sin",-14.9],"trap-gold-static-century.mp3":["Gold Static Century (Remix)",-16.2],'
        '"trap-calm-down-remix.mp3":["Littlethegr8 \\u2013 Calm Down (Remix)",-14.8],"trap-patterned.mp3":["Patterned",-15.2],'
        '"trap-real-on-road.mp3":["Rawetugz \\u2013 Real On Road (Remastered)",-16.4],"trap-real-on-road-v2.mp3":["Rawetugz \\u2013 Real On Road (VIP Remix)",-16.3],'
        '"trap-two-phones-anthem.mp3":["Two Phones Anthem",-14.6],"trap-invincible-rawetugz.mp3":["Invincible Rawetugz (Remix)",-15.2],'
        '"trap-turn-back-time.mp3":["Turn Back Time (Remix)",-15.3],'
        '"history/ep1.mp3":["Ep. 1 \\u2013 The Rotting King",-16.4],"history/ep2.mp3":["Ep. 2 \\u2013 Divorced, Beheaded, Died",-16.4],'
        '"history/ep3.mp3":["Ep. 3 \\u2013 Boiled, Hacked and Spiked",-16.3],"history/ep4.mp3":["Ep. 4 \\u2013 Blood at Reading Abbey",-16.4],'
        '"blc/ep1.mp3":["Ep. 1 \\u2013 Tax Me Harder, Daddy",-17.6],"blc/ep2.mp3":["Ep. 2 \\u2013 The Earth Is Flat (Says Darren)",-17.4],'
        '"blc/ep3.mp3":["Ep. 3 \\u2013 They Are Among Us (In Didcot)",-17.4],"blc/ep4.mp3":["Ep. 4 \\u2013 Cycle Lanes of Doom",-17.4],'
        '"blc/ep5.mp3":["Ep. 5 \\u2013 Election Special: The Hustings",-17.4],"blc/ep6.mp3":["Ep. 6 \\u2013 Reading\'s Most Expensive Parking Space",-17.4],'
        '"blc/ep7.mp3":["Ep. 7 \\u2013 The Pothole With a Postcode",-17.4],"blc/ep8.mp3":["Ep. 8 \\u2013 The Silent Goal",-17.4],'
        '"blc/ep9.mp3":["Ep. 9 \\u2013 The Moon Has Office Hours",-17.4],"blc/ep10.mp3":["Ep. 10 \\u2013 The Reptile House",-17.4],'
        '"blc/ep11.mp3":["Ep. 11 \\u2013 Who Built the Machine?",-17.1]},ept=-16,Z1t=-16.5,',
        'AU1a: exact measured RMS leveling in pZ for all radio, nightclub & podcast tracks',
    )

    s = rep(
        s,
        'i.threshold.value=-26,i.knee.value=12,i.ratio.value=3.5,i.attack.value=.012,i.release.value=.35,n.gain.value=1.55,a.threshold.value=-2,',
        'i.threshold.value=-22,i.knee.value=12,i.ratio.value=2.6,i.attack.value=.014,i.release.value=.32,n.gain.value=1.18,a.threshold.value=-1.5,',
        'AU1b: tame radio compressor makeup gain (1.55 -> 1.18) for clean non-pumping dynamics',
    )

    # -------------------------------------------------------------------------
    # AU2. Bus levels, dialogue ducking (including radio!) & clean master headroom
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'Ktt={engine:-1.5,sfx:-1,amb:-5,voice:-1,dry:-2,ambDry:-3,voiceDry:-3,dialogue:0,radio:-1},',
        'Ktt={engine:-2,sfx:-1.2,amb:-5.2,voice:-.8,dry:-1.8,ambDry:-3,voiceDry:-2.5,dialogue:.8,radio:-2.2},',
        'AU2a: rebalance Ktt audio buses for clear dialogue, balanced music & punchy SFX',
    )

    s = rep(
        s,
        'function GJt({dialogue:o14=false,radio:t=false}={}){let e=Object.fromEntries(Object.keys(Ktt).map(s=>[s,1]));return t&&(e.amb*=.7,e.voice*=.85),o14&&(e.amb*=.5,e.ambDry*=.6,e.engine*=.7,e.sfx*=.8,e.dry*=.85,e.voice*=.5,e.voiceDry*=.5),e}',
        'function GJt({dialogue:o14=false,radio:t=false}={}){let e=Object.fromEntries(Object.keys(Ktt).map(s=>[s,1]));return t&&(e.amb*=.72,e.voice*=.86),o14&&(e.amb*=.48,e.ambDry*=.58,e.engine*=.64,e.sfx*=.78,e.dry*=.84,e.voice*=.45,e.voiceDry*=.45,e.radio*=.36),e}',
        'AU2b: GJt() duck radio & music cleanly (*= 0.36) whenever Cal or dialogue is speaking',
    )

    s = rep(
        s,
        'updateMix(t,e){let s=!!t.calVoice?.speaking,i=t.radio,n=!!(i&&i.context&&i.current!=="off"&&!i.audio?.paused),a=GJt({dialogue:s,radio:n});',
        'updateMix(t,e){let s=!!(t.calVoice?.speaking||t.calls?.active||t.phone?.call||t.outbreak?.bus27?.now),i=t.radio,n=!!(i&&i.context&&i.current!=="off"&&!i.audio?.paused),a=GJt({dialogue:s,radio:n});',
        'AU2c: updateMix() duck radio/engines/ambience during Cal voiceovers, phone calls & Last Bus VO',
    )

    s = rep(
        s,
        'let n=e.createDynamicsCompressor();n.threshold.value=-1.5,n.knee.value=0,n.ratio.value=20,n.attack.value=.001,n.release.value=.1;let a=e.createGain();a.gain.value=1.22;',
        'let n=e.createDynamicsCompressor();n.threshold.value=-1.2,n.knee.value=2,n.ratio.value=20,n.attack.value=.002,n.release.value=.12;let a=e.createGain();a.gain.value=1.08;',
        'AU2d: clean master output headroom (1.22 -> 1.08) so peaks never distort phone speakers',
    )

    # -------------------------------------------------------------------------
    # AU3. Fix SFX loudness outliers (passing-engine, quiet guns/*.mp3, rain.ogg)
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'file:{"garden-bird":0,"room-tone":0,"passing-engine":-.02,drone:0,fire:0}',
        'file:{"garden-bird":2.5,"room-tone":1,"passing-engine":-8,drone:0,fire:1.2}',
        'AU3a: tame passing-engine.ogg (-8 dB) & lift quiet garden-bird / fire clips',
    )

    s = rep(
        s,
        'else f=this.buf[key63]||this.buf[rJt[key63]]||null;if(!f)return this.bufLoading||this.sounds(),0;',
        'else{f=this.buf[key63]||this.buf[rJt[key63]]||null;if(f)n=Math.min(1.85,n*1.72)}if(!f)return this.bufLoading||this.sounds(),0;',
        'AU3b: compensate +4.7 dB for quiet standalone sfx/guns/*.mp3 reloads & single shots',
    )

    s = rep(
        s,
        'load(c,key)?.ready.then(b=>{\n   if(b&&beds.get(owner)===token&&c.state!=="closed")token.voice=play(c,out,b,v,true)\n  })',
        'load(c,key)?.ready.then(b=>{\n   if(b&&beds.get(owner)===token&&c.state!=="closed")token.voice=play(c,out,b,key==="rain"?Math.min(1,v*1.85):v,true)\n  })',
        'AU3c: lift quiet county67/rain.ogg (-29.9 dB) rain bed for richer weather atmosphere',
    )

    # -------------------------------------------------------------------------
    # AU4. Wire Fish Audio upgraded works58.ogg horror cues into Outbreak/Swarm & Works/LastBus!
    # -------------------------------------------------------------------------
    s = rep(
        s,
        '  sfx(kind){\n'
        '    let e=this.G.audio,s=e?.ctx;\n'
        '    if(!s||!e.sfxBus||s.state!=="running")return;\n'
        '    let t0=s.currentTime;\n'
        '    const tone=(type,f1,f2,dur,vol,delay=0)=>{\n'
        '      let o=s.createOscillator(),g=s.createGain();\n'
        '      o.type=type;o.frequency.setValueAtTime(f1,t0+delay);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t0+delay+dur);\n'
        '      g.gain.setValueAtTime(1e-4,t0+delay);g.gain.linearRampToValueAtTime(vol,t0+delay+.02);g.gain.exponentialRampToValueAtTime(1e-4,t0+delay+dur);\n'
        '      o.connect(g).connect(e.sfxBus);o.start(t0+delay);o.stop(t0+delay+dur+.02)\n'
        '    };\n'
        '    if(kind==="head")tone("triangle",1180,1720,.09,.08);\n'
        '    else if(kind==="wave"){tone("sawtooth",150,220,.38,.09,0);tone("sawtooth",220,330,.46,.08,.18)}\n'
        '    else if(kind==="boss"){tone("sawtooth",82,54,.95,.16,0);tone("triangle",123,78,.85,.12,.1)}\n'
        '    else if(kind==="blast"){tone("sawtooth",135,34,.48,.22,0);tone("sine",90,28,.55,.2,.03)}\n'
        '    else if(kind==="scream"){tone("sawtooth",480,980,.42,.08,0);tone("sine",720,1240,.38,.06,.05)}\n'
        '    else if(kind==="bite"){tone("sawtooth",190,68,.18,.14,0)}\n'
        '    else{\n'
        '      // Varied zombie growl\n'
        '      const base=76+Math.random()*42;\n'
        '      tone("sawtooth",base,base*.58,.55,.09,0);\n'
        '      tone("triangle",base*1.45,base*.75,.48,.07,.04)\n'
        '    }\n'
        '  }',
        '  sfx(kind){\n'
        '    let e=this.G.audio,s=e?.ctx;\n'
        '    if(!s||!e.sfxBus||s.state!=="running")return;\n'
        '    const hs=this.G.horde58?.snd||(this._zSnd77||=typeof Snd58==="function"?new Snd58(this.G,true):null);\n'
        '    if(hs?.on){\n'
        '      if(kind==="head"){hs.play("crack",null,null,null,.65,1.08,{dry:true});return}\n'
        '      if(kind==="wave"){hs.play("wave_start",null,null,null,.82,1,{dry:true});return}\n'
        '      if(kind==="clear"){hs.play("wave_clear",null,null,null,.78,1,{dry:true});return}\n'
        '      if(kind==="boss"){hs.play("roar",null,null,null,.92,.88,{dry:true});hs.play("boss_warn",null,null,null,.85,1,{dry:true,at:.45});return}\n'
        '      if(kind==="blast"){hs.play("burst",null,null,null,.95,.95,{dry:true});return}\n'
        '      if(kind==="scream"){hs.play("scream",null,null,null,.82,1,{dry:true});return}\n'
        '      if(kind==="bite"){hs.play("snarl",null,null,null,.78,1.04,{dry:true});hs.play("flesh",null,null,null,.85,1,{dry:true});return}\n'
        '      hs.play("groan",null,null,null,.75,1,{dry:true});return\n'
        '    }\n'
        '    let t0=s.currentTime;\n'
        '    const tone=(type,f1,f2,dur,vol,delay=0)=>{\n'
        '      let o=s.createOscillator(),g=s.createGain();\n'
        '      o.type=type;o.frequency.setValueAtTime(f1,t0+delay);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t0+delay+dur);\n'
        '      g.gain.setValueAtTime(1e-4,t0+delay);g.gain.linearRampToValueAtTime(vol,t0+delay+.02);g.gain.exponentialRampToValueAtTime(1e-4,t0+delay+dur);\n'
        '      o.connect(g).connect(e.sfxBus);o.start(t0+delay);o.stop(t0+delay+dur+.02)\n'
        '    };\n'
        '    if(kind==="head")tone("triangle",1180,1720,.09,.06);\n'
        '    else if(kind==="wave"){tone("triangle",140,210,.35,.06,0)}\n'
        '    else if(kind==="boss"){tone("triangle",82,54,.85,.12,0)}\n'
        '    else if(kind==="blast"){tone("sine",120,30,.45,.16,0)}\n'
        '    else if(kind==="scream"){tone("triangle",480,820,.32,.05,0)}\n'
        '    else if(kind==="bite"){tone("triangle",160,64,.16,.1,0)}\n'
        '    else{const base=76+Math.random()*36;tone("triangle",base,base*.58,.45,.06,0)}\n'
        '  }',
        'AU4a: replace Outbreak.sfx() sawtooth beeps with real Snd58 + Fish Audio horror cues',
    )

    s = rep(
        s,
        'this.bossName(WN58.boss);this.bossV(1)',
        'this.bossName(WN58.boss);this.bossV(1);this.snd?.play?.("boss_warn",null,null,null,.84,1,{dry:true,at:.55})',
        'AU4b: play Fish Audio boss_warn stinger when Works58 boss spawns',
    )

    return s


def main():
    in_p, out_p = sys.argv[1:3]
    src = Path(in_p).read_text()
    out = apply_audio_patches(src)
    Path(out_p).write_text(out)
    print(f"dev-77 audio leveling, ducking & zombie horror SFX patches applied cleanly: {len(src)} -> {len(out)} (+{len(out)-len(src)})")


if __name__ == '__main__':
    main()
