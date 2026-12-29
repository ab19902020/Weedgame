#!/usr/bin/env python3
"""
patch_hud75.py IN_APP OUT_APP IN_CSS OUT_CSS

dev-75 Zombies & Mini-Games On-Screen HUD/Alert Overhaul + Version Bump (1.9.07 -> 1.9.08):
  H1. Outbreak / Swarm popFeed(): coalesce rapid kill/headshot/points alerts, cap max 2 visible,
      snappy 1.5s fade, docked cleanly top-right instead of dead-center over the crosshair!
  H2. Last Bus / Silo 72 earn(): coalesce rapid point gains within 300ms & cap to 3 floating badges!
  H3. Works / Last Bus / Mall / Trafford / Silo say(): keep big callout duration crisp & non-lingering
  H4. Ship / Arena #shipHud: move .msg to top edge & .pops to top-right (max 3), never blocking crosshair!
  H5. hud.css unified non-blocking HUD polish for ALL zombie modes (#swarmFeed, #lastLightHud, #swarmFx,
      #works58 .big / .pr / .pt / .bo / .gt72) AND all mini-games (#royaleHud .d58kill, #race .st92 / .rcPop,
      #droneRace .drPop / .drFeed / .drMiss, #mxHud .mxPop, .g92 medals, #net63hud .pops / .feed,
      #hud #banner & #hud #toast).
  H6. Bump runtime version 1.9.07 -> 1.9.08 (save keys untouched!).
"""
import sys
from pathlib import Path


def rep(src: str, old: str, new: str, label: str) -> str:
    n = src.count(old)
    if n != 1:
        raise RuntimeError(f"[{label}] expected 1 occurrence, found {n}\nOLD={old[:220]!r}")
    return src.replace(old, new, 1)


def apply_hud_app_patches(s: str) -> str:
    # H1. Outbreak / Swarm popFeed: coalesce rapid kill/points & cap at 2 crisp pills
    s = rep(
        s,
        '  popFeed(txt){\n'
        '    if(!this.feedEl)return;\n'
        '    const d=document.createElement("div");\n'
        '    d.textContent=txt;\n'
        '    this.feedEl.append(d);\n'
        '    while(this.feedEl.children.length>4)this.feedEl.firstChild.remove();\n'
        '    setTimeout(()=>d.remove(),2100)\n'
        '  }',
        '  popFeed(txt){\n'
        '    if(!this.feedEl)return;\n'
        '    const now=performance.now(),last=this.feedEl.lastElementChild;\n'
        '    if(last&&now-(last._t75||0)<420&&/HEADSHOT|PTS|\\+\\d/.test(txt)&&/HEADSHOT|PTS|\\+\\d/.test(last.textContent)){\n'
        '      last.textContent=txt;last._t75=now;clearTimeout(last._tm75);last._tm75=setTimeout(()=>last.remove(),1500);return\n'
        '    }\n'
        '    const d=document.createElement("div");\n'
        '    d.textContent=txt;d._t75=now;\n'
        '    this.feedEl.append(d);\n'
        '    while(this.feedEl.children.length>2)this.feedEl.firstChild.remove();\n'
        '    d._tm75=setTimeout(()=>d.remove(),1500)\n'
        '  }',
        'H1: Outbreak popFeed coalesce rapid kills/points & cap to 2 crisp items',
    )

    # H2. Last Bus / Silo 72 earn(): coalesce rapid point ticks within 300ms & cap at 3 badges
    s = rep(
        s,
        'earn(n,w){if(n>0&&w!=="back"){if(this.pwr.twice)n*=2;this.sum+=n}this.pts+=n;const e=this.e2.pt;e.firstChild.textContent=this.pts;const i=document.createElement("i");i.textContent=(n>0?"+":"")+n;if(n<0)i.className="n";i.style.setProperty("--y",Math.round((Math.random()*2-1)*20)+"px");e.append(i);setTimeout(()=>i.remove(),950);while(e.children.length>9)e.children[1].remove()}',
        'earn(n,w){if(n>0&&w!=="back"){if(this.pwr.twice)n*=2;this.sum+=n}this.pts+=n;const e=this.e2.pt;e.firstChild.textContent=this.pts;const now=performance.now(),last=e.lastElementChild;if(last&&last.tagName==="I"&&(last._s75>0)===(n>0)&&now-(last._t75||0)<320){last._s75+=n;last._t75=now;last.textContent=(last._s75>0?"+":"")+last._s75;clearTimeout(last._tm75);last._tm75=setTimeout(()=>last.remove(),850);return}const i=document.createElement("i");i._s75=n;i._t75=now;i.textContent=(n>0?"+":"")+n;if(n<0)i.className="n";i.style.setProperty("--y",Math.round((Math.random()*2-1)*10)+"px");e.append(i);i._tm75=setTimeout(()=>i.remove(),850);while(e.children.length>4)e.children[1].remove()}',
        'H2: Last Bus & Silo earn() coalesce rapid point popups & cap to 3 badges',
    )

    # H3. Works / Last Bus / Mall / Trafford / Silo say(): keep callout banner brief & non-lingering
    s = rep(
        s,
        'say(a,b="",t=2.6){const e=this.el.big;e.innerHTML="";if(a)e.append(a);if(b){const q=document.createElement("small");q.textContent=b;e.append(q)}e.classList.add("on");this.bigT=t}',
        'say(a,b="",t=2.6){const e=this.el.big;e.innerHTML="";if(a)e.append(a);if(b){const q=document.createElement("small");q.textContent=b;e.append(q)}e.classList.add("on");this.bigT=Math.min(t,2.1)}',
        'H3: works58/lastbus58/silo72 say() cap banner linger duration to 2.1s',
    )

    # H4. Ship / Arena #shipHud inline CSS & pop() cap to 3 items in top-right (clear of crosshair!)
    s = rep(
        s,
        '#shipHud .pops{position:absolute;top:58%;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:2px}\n'
        '#shipHud .pops div{font:900 17px Arial,sans-serif;color:#ffe08a;animation:shipPop 1.6s ease-out forwards}\n'
        '#shipHud .pops div.medal{font-size:21px;color:#fff;letter-spacing:2px;text-shadow:0 0 10px rgba(255,176,32,.75)}\n'
        '@keyframes shipPop{0%{opacity:0;transform:scale(1.4)}12%{opacity:1;transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:translateY(-14px)}}\n'
        '#shipHud .msg{position:absolute;top:24%;left:50%;transform:translateX(-50%);font:900 32px \'Arial Black\',Arial,sans-serif;letter-spacing:3px;text-align:center}\n'
        '#shipHud .msg small{display:block;font:700 15px Arial,sans-serif;letter-spacing:1px;color:#cfd6dc;margin-top:6px}',
        '#shipHud .pops{position:absolute;top:calc(64px + env(safe-area-inset-top));right:calc(14px + env(safe-area-inset-right));left:auto;transform:none;display:flex;flex-direction:column;align-items:flex-end;gap:3px;max-width:34vw}\n'
        '#shipHud .pops div{font:800 13px Arial,sans-serif;color:#ffe08a;background:rgba(10,14,18,.58);padding:2px 8px;border-radius:5px;border-right:2px solid #ffb020;animation:shipPop 1.35s ease-out forwards}\n'
        '#shipHud .pops div.medal{font-size:14.5px;color:#fff;letter-spacing:1px;text-shadow:0 0 8px rgba(255,176,32,.7)}\n'
        '@keyframes shipPop{0%{opacity:0;transform:translateX(12px)}14%{opacity:1;transform:none}82%{opacity:1}100%{opacity:0;transform:translateY(-8px)}}\n'
        '#shipHud .msg{position:absolute;top:calc(44px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);font:900 clamp(17px,4.2vh,24px) \'Arial Black\',Arial,sans-serif;letter-spacing:1.8px;text-align:center;background:rgba(10,14,18,.62);padding:4px 16px;border-radius:8px;max-width:66vw}\n'
        '#shipHud .msg small{display:block;font:600 12px Arial,sans-serif;letter-spacing:.6px;color:#cfd6dc;margin-top:3px}',
        'H4a: #shipHud reposition .msg & .pops out of center crosshair',
    )
    s = rep(
        s,
        '  pop(t,e=false){\n'
        '    let s=this.hud?.querySelector(".pops");\n'
        '    if(!s)return;\n'
        '    let i=document.createElement("div");\n'
        '    i.textContent=t,e&&(i.className="medal"),s.appendChild(i),setTimeout(()=>i.remove(),1700),e&&this.G.audio?.tap?.("tile",.2,1.4)\n'
        '  }',
        '  pop(t,e=false){\n'
        '    let s=this.hud?.querySelector(".pops");\n'
        '    if(!s)return;\n'
        '    let i=document.createElement("div");\n'
        '    i.textContent=t,e&&(i.className="medal"),s.appendChild(i);while(s.children.length>3)s.firstChild.remove();setTimeout(()=>i.remove(),1350),e&&this.G.audio?.tap?.("tile",.2,1.4)\n'
        '  }',
        'H4b: #shipHud cap .pops stack to 3 items',
    )

    # H6. Version bump 1.9.07 -> 1.9.08 (save keys untouched!)
    s = rep(s, 'var bht="1.9.07",nc=[];', 'var bht="1.9.08",nc=[];', 'V75a: error log version -> 1.9.08')
    s = rep(s, 'kind:"save",version:"1.9.07",', 'kind:"save",version:"1.9.08",', 'V75b: save export version -> 1.9.08')
    s = rep(s, 'mS="greenCounty.backend",AS="1.9.07";', 'mS="greenCounty.backend",AS="1.9.08";', 'V75c: runtime display version -> 1.9.08')

    return s


def apply_hud_css_patches(c: str) -> str:
    hud75_css = """

/* ===== dev-75 Non-Blocking Zombies & Mini-Game HUD Alerts ===== */
/* 1. Outbreak / Swarm Zombies: dock kill & points feed cleanly top-right below toolbar, slim top wave bar, gentler hit vignette */
body #swarmFeed{top:calc(66px + env(safe-area-inset-top))!important;right:calc(12px + env(safe-area-inset-right))!important;left:auto!important;transform:none!important;align-items:flex-end!important;max-width:min(235px,36vw);gap:3px;z-index:35}
body #swarmFeed div{font:700 clamp(11px,2.2vh,13px)/1.2 var(--f,system-ui,sans-serif)!important;letter-spacing:.05em;color:#ffe49e;background:rgba(12,10,9,.68)!important;border:0!important;border-right:3px solid #ffb042!important;border-radius:6px!important;clip-path:none!important;padding:3px 10px!important;text-shadow:0 1px 3px #000}
body #lastLightHud,body #lastLightHud.swarmHud{top:calc(6px + env(safe-area-inset-top))!important;left:50%!important;transform:translateX(-50%)!important;width:auto!important;min-width:0!important;max-width:min(320px,46vw)!important;padding:4px 12px 5px!important;border-radius:8px!important;clip-path:none!important;background:rgba(13,11,9,.72)!important;backdrop-filter:blur(4px);border:1px solid rgba(255,140,90,.28)!important}
body #lastLightHud.swarmHud .swTop{font-size:clamp(11.5px,2.5vh,14px)!important;line-height:1.15!important}
body #lastLightHud.swarmHud .swSub{font-size:clamp(10px,1.9vh,11.5px)!important;margin-top:1px!important}
body #lastLightHud.swarmHud .swBars{margin-top:3px!important;gap:5px!important}
body #lastLightHud.swarmHud :is(.swArm,.swCmb){height:4px!important}
body #swarmFx{box-shadow:inset 0 0 54px 12px rgba(205,22,22,.42)!important}
body #swarmFx.low{opacity:.38!important}

/* 2. First-Person Zombie Modes (Last Bus, Works, Mall, Trafford, Silo 72): sleek top callout strip, lowered door-buy prompt, lighter hit vignette */
body #works58 .big,body #works58 .big.on{top:calc(44px + env(safe-area-inset-top))!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;width:auto!important;max-width:min(440px,66vw)!important;padding:5px 20px 6px!important;font-size:clamp(18px,4.5vh,32px)!important;line-height:1.08!important;background:linear-gradient(90deg,transparent,rgba(12,9,8,.72) 18%,rgba(12,9,8,.72) 82%,transparent)!important;-webkit-mask:none!important;mask:none!important;text-shadow:0 2px 10px #000!important}
body #works58 .big.on small{font-size:clamp(11px,2.2vh,13.5px)!important;margin-top:2px!important}
body #works58 .pr{top:auto!important;bottom:calc(62px + env(safe-area-inset-bottom))!important;padding:4px 12px!important;border-radius:999px;background:rgba(10,12,14,.68);font-size:13.5px!important}
body #works58 .pt b{font-size:20px!important;padding:2px 10px 3px 20px!important;background:linear-gradient(90deg,#0000,rgba(98,12,7,.58) 45%,rgba(98,12,7,.72))!important}
body #works58 .pt i{font-size:13.5px!important;right:92px!important}
body #works58[data-how=touch] .pt i{right:8px!important;top:30px!important}
body #works58 .bo{top:calc(10px + env(safe-area-inset-top))!important;width:min(280px,40vw)!important;font-size:13px!important}
body #works58 .gt72{top:calc(42px + env(safe-area-inset-top))!important;width:min(260px,38vw)!important;font-size:15px!important}
body #works58 .vg{background:radial-gradient(ellipse at center,#0000 62%,#7a040072 86%,#3a0000b4)!important}
body #works58 .pu span{width:40px!important;height:40px!important;font-size:18px!important}

/* 3. Global HUD Banners, Toasts & Medals: compact, semi-transparent, cleanly clear of top toolbar & center sightline */
body #hud #banner{top:calc(62px + env(safe-area-inset-top))!important;max-width:min(350px,52vw)!important;padding:3px 12px!important;font-size:clamp(11px,2.1vh,13px)!important;border-radius:8px!important;clip-path:none!important;background:rgba(14,16,22,.76)!important;backdrop-filter:blur(4px);z-index:40}
body #hud #toast{bottom:calc(52px + env(safe-area-inset-bottom))!important;max-width:min(340px,50vw)!important;padding:5px 12px!important;font-size:12px!important;border-radius:8px!important;clip-path:none!important;background:rgba(14,16,22,.76)!important}
body.mxOn #hud #toast{bottom:auto!important;top:calc(62px + env(safe-area-inset-top))!important}
body .g92{left:auto!important;right:calc(12px + env(safe-area-inset-right))!important;top:calc(102px + env(safe-area-inset-top))!important;transform:none!important;max-width:min(240px,36vw)!important;padding:5px 11px 5px 7px!important;gap:7px!important;border-radius:10px!important;background:rgba(13,18,24,.82)!important;font-size:11px!important}
body .g92 b{font-size:13.5px!important}
body .g92 .tick92{min-width:28px!important;height:28px!important;font-size:11.5px!important}

/* 4. Drop Zone / Royale, Racing / Karts, Drone Race, MX & Online Mini-Games: keep center view 100% clear */
body #royaleHud .d58kill{top:calc(66px + env(safe-area-inset-top))!important;right:calc(12px + env(safe-area-inset-right))!important;left:auto!important;transform:none!important;text-align:right!important;background:rgba(10,14,18,.68);padding:4px 10px;border-radius:8px;border-right:3px solid #ffb33d}
body #royaleHud .d58kill b{font-size:17px!important}
body #royaleHud .d58kill small,body #royaleHud .d58kill span{font-size:11px!important}
body #race .st92{top:calc(66px + env(safe-area-inset-top))!important;right:calc(14px + env(safe-area-inset-right))!important;left:auto!important;transform:none!important;font-size:clamp(13px,2.8vh,17px)!important;background:rgba(10,14,20,.62);padding:3px 10px;border-radius:7px}
body #race .st92.low{top:calc(98px + env(safe-area-inset-top))!important}
body #race .rcPop{top:calc(60px + env(safe-area-inset-top))!important;padding:3px 12px!important;background:rgba(10,14,22,.72)!important}
body #race .rcPop b{font-size:15px!important}
body #droneRace .drPop{top:calc(62px + env(safe-area-inset-top))!important;padding:3px 12px!important;font-size:14px!important}
body #droneRace .drFeed{top:calc(94px + env(safe-area-inset-top))!important;right:calc(12px + env(safe-area-inset-right))!important;left:auto!important;transform:none!important;align-items:flex-end!important}
body #droneRace .drMiss{top:calc(94px + env(safe-area-inset-top))!important;padding:4px 14px!important;font-size:14px!important}
body #mxHud .mxPop{max-width:24vw!important}
body #mxHud .mxPop b{font-size:clamp(14px,2vw,18px)!important}
body #net63hud .pops{max-width:min(340px,50vw)!important;width:auto!important}
body #net63hud .feed{left:auto!important;right:calc(12px + env(safe-area-inset-right))!important;bottom:auto!important;top:calc(86px + env(safe-area-inset-top))!important;transform:none!important;justify-items:end!important;font-size:12px!important}
"""
    return c + hud75_css


def main():
    app_in, app_out, css_in, css_out = sys.argv[1:5]
    src = Path(app_in).read_text()
    out = apply_hud_app_patches(src)
    Path(app_out).write_text(out)
    csrc = Path(css_in).read_text()
    cout = apply_hud_css_patches(csrc)
    Path(css_out).write_text(cout)
    print(
        f"dev-75 HUD alert cleanup + v1.9.08 applied cleanly: "
        f"app.js {len(src)}->{len(out)} (+{len(out)-len(src)}), "
        f"hud.css {len(csrc)}->{len(cout)} (+{len(cout)-len(csrc)})"
    )


if __name__ == '__main__':
    main()
