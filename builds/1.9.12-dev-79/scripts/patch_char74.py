#!/usr/bin/env python3
"""
dev-74 In-Game Custom Character Visual Upgrade + Start-Screen Pop-Up & Wardrobe Quick-Switcher
+ Version Bump (1.9.06 -> 1.9.07).
Applies strictly on top of dev-73 patched app.js and hud.css.
Every replacement asserts count == 1.
"""
import sys
from pathlib import Path


def rep(src: str, old: str, new: str, label: str) -> str:
    n = src.count(old)
    if n != 1:
        raise RuntimeError(f"[{label}] expected 1 occurrence, found {n}\nOLD={old[:220]!r}")
    return src.replace(old, new, 1)


def apply_char_app_patches(s: str) -> str:
    # -------------------------------------------------------------------------
    # 1. pic92 + skinmat92: Baked Normal & Roughness maps + Indoor IN58 lighting
    #    + Rain Wetness (Z.wet) + Subsurface Wrap SSS + Corneal Eye Catchlights
    #    + Hair Anisotropic Rim Sheen (100% backward-compatible with old saves!)
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'async function pic92(color,alpha,W=2048){const o={colorSpaceConversion:"none",premultiplyAlpha:"none"},q=W<2048?{...o,resizeWidth:W,resizeHeight:W/2,resizeQuality:"high"}:o,[A,B]=await Promise.all([createImageBitmap(color,q),createImageBitmap(alpha,o)]),mk=(im,c)=>{const t=new Ae(im);t.flipY=false;if(c)t.colorSpace=ie;t.generateMipmaps=true;t.minFilter=sn;t.magFilter=fs;t.anisotropy=4;t.needsUpdate=true;return t};return{c:mk(A,true),a:mk(B,false),dispose(){this.c.dispose();this.a.dispose()}}}',
        'async function pic92(color,alpha,W=2048,norm=null,rough=null){const o={colorSpaceConversion:"none",premultiplyAlpha:"none"},q=W<2048?{...o,resizeWidth:W,resizeHeight:W/2,resizeQuality:"high"}:o,[A,B,N8,R8]=await Promise.all([createImageBitmap(color,q),createImageBitmap(alpha,o),norm?createImageBitmap(norm,o).catch(()=>null):null,rough?createImageBitmap(rough,o).catch(()=>null):null]),mk=(im,c)=>{if(!im)return null;const t=new Ae(im);t.flipY=false;if(c)t.colorSpace=ie;t.generateMipmaps=true;t.minFilter=sn;t.magFilter=fs;t.anisotropy=4;t.needsUpdate=true;return t};return{c:mk(A,true),a:mk(B,false),n:mk(N8,false),r:mk(R8,false),dispose(){this.c.dispose();this.a.dispose();this.n?.dispose();this.r?.dispose()}}}',
        'CH1: pic92 decode optional baked facial normal and roughness maps',
    )

    s = rep(
        s,
        'function skinmat92(T,hair){const m=new vt({roughness:.55,metalness:0}),k=mat92(T);if(hair){m.colorNode=k.c.mul(1.05).mul(Sa(de));m.opacityNode=k.al;m.alphaTest=.375;m.side=Ot;m.roughnessNode=z(.82)}else{m.colorNode=k.c.mul(Sa(de));m.roughnessNode=Q(Q(z(.56),z(.12),k.eye),z(.4),k.mouth)}\n'
        ' // light goes a little way through skin: its shadow side stays warm\n'
        ' m.emissiveNode=(hair?H(0,0,0):k.c.mul(H(.055,.018,.012)).mul(k.skin)).add(Ji(de).mul(k.c));return m}',
        'function skinmat92(T,hair){const m=new vt({roughness:.55,metalness:0}),k=mat92(T),rx=de.x.sub(IN58.o.x),rz=de.z.sub(IN58.o.y),lx=rx.mul(IN58.a.x).add(rz.mul(IN58.a.y)),ly=rx.mul(IN58.a.z).add(rz.mul(IN58.a.w)),room=V(-.2,lx).mul(V(lx,IN58.s.x.add(.2))).mul(V(-.2,ly)).mul(V(ly,IN58.s.y.add(.2))).mul(IN58.s.z),wet=Z.wet.mul(z(1).sub(room.clamp(0,1))),vDir=Ie(qe.sub(de)),ndV=yt(z(0),$t(Yn,vDir)),fres=z(1).sub(ndV).pow(3.2),ndL=$t(Yn,Z.sunDir),dayK=z(1).sub(Z.night.mul(.78));'
        'if(hair){const hc=k.c.mul(1.06).mul(z(1).sub(wet.mul(.12)));m.colorNode=hc.mul(Sa(de));m.opacityNode=k.al;m.alphaTest=.34;m.side=Ot;m.roughnessNode=Q(z(.74),z(.38),wet.mul(.55));const hRim=fres.mul(K(z(-.25),z(.75),Yn.y)).mul(hc.add(H(.09,.08,.07))).mul(dayK.mul(.18).add(room.mul(.14)));m.emissiveNode=hc.mul(room).mul(Yn.y.mul(.3).add(.82)).add(Ji(de).mul(hc)).add(hRim)}else{'
        'const suv=It(re().x.mul(2).clamp(.001,.999),re().y),sc=k.c.mul(z(1).sub(wet.mul(.10).mul(k.skin)));m.colorNode=sc.mul(Sa(de));'
        'if(T.n)m.normalNode=ae.TSL.normalMap(pe(T.n,suv),It(k.skin.mul(1.44),k.skin.mul(-.72)));'
        'const skR=T.r?pe(T.r,suv).r.clamp(.34,.82):z(.52),baseR=Q(Q(skR,z(.07),k.eye),z(.38),k.mouth);m.roughnessNode=Q(baseR,z(.22),wet.mul(.55).mul(k.skin));'
        'const wrap=K(z(-.35),z(.65),ndL).mul(z(1).sub(K(z(.15),z(.85),ndL))),sss=sc.mul(H(.088,.028,.015)).mul(wrap.mul(.8).add(.26)).mul(dayK).mul(k.skin),skinRim=sc.mul(fres).mul(dayK).mul(Sa(de)).mul(.055).mul(k.skin),rv=vDir.negate(),refl=rv.sub(Yn.mul($t(rv,Yn).mul(2))),sunGlint=yt(z(0),$t(refl,Z.sunDir)).pow(96).mul(H(Z.sunCol)).mul(dayK).mul(.65),skyGlint=K(z(.2),z(.85),refl.y).mul(H(.12,.14,.18)).mul(dayK.mul(.65).add(room.mul(.55))),eyeSpec=k.eye.mul(sunGlint.add(skyGlint)),roomGlow=sc.mul(room).mul(Yn.y.mul(.34).add(.86));'
        'm.emissiveNode=sss.add(skinRim).add(eyeSpec).add(roomGlow).add(Ji(de).mul(sc))}return m}',
        'CH2: skinmat92 upgrade with normal/roughness maps, IN58 indoor lighting, wetness, SSS wrap, eye catchlights, hair rim',
    )

    # -------------------------------------------------------------------------
    # 2. Hero92.load pass norm/rough + faces92 clear skin tint on revert to Cal
    #    + improved clamped perceptual skin-tone matching in tint92()
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'async load(){const p=this.p,[f,tex,B]=await Promise.all([Promise.resolve(open92(p.bin,0)),pic92(p.color,p.alpha,P.quality==="low"?1024:2048),load92()]);',
        'async load(){const p=this.p,[f,tex,B]=await Promise.all([Promise.resolve(open92(p.bin,0)),pic92(p.color,p.alpha,P.quality==="low"?1024:2048,p.norm||null,p.rough||null),load92()]);',
        'CH3: Hero92.load pass baked normal and roughness blobs to pic92',
    )

    s = rep(
        s,
        'M.colorNode=Q(c,c.mul(skin92u.xyz.div(H(s[0],s[1],s[2]))),like);',
        'M.colorNode=Q(c,c.mul(skin92u.xyz.div(H(s[0],s[1],s[2])).clamp(H(.08),H(2.4))).clamp(H(0),H(1)),like);',
        'CH4: tint92 clamp skin ratio cleanly across pale and deep skin tones',
    )

    s = rep(
        s,
        'if(FC92.hero&&FC92.hero.p.id!==h?.id){FC92.hero.dispose();FC92.hero=null}if(h&&!FC92.hero){const H8=new Hero92(h);FC92.hero=H8;try{await H8.load()}catch(e){console.warn("faces92",e);FC92.hero=null}}FC92.rev++;return L}',
        'if(FC92.hero&&FC92.hero.p.id!==h?.id){FC92.hero.dispose();FC92.hero=null}if(!h)skin92u.value.w=0;if(h&&!FC92.hero){const H8=new Hero92(h);FC92.hero=H8;try{await H8.load()}catch(e){console.warn("faces92",e);FC92.hero=null}}FC92.rev++;P._onFaces74?.();return L}',
        'CH5: faces92 reset hand skin tint when switching back to Cal and notify UI listeners',
    )

    # -------------------------------------------------------------------------
    # 3. maker92 options (fresh/edit) + live zero-reload switchHero92()
    #    + Start-Screen Pop-Up (pop92) + Title Quick-Switcher + Wardrobe Quick-Switcher
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'function maker92(G,playing){const busy=playing&&(G.outbreak?.active||G.royale?.active||G.race?.active||G.karts?.active||G.mx?.active);if(busy)return G.hud?.toast?.("Finish this game first, then change your character",3);if(playing&&G.net63?.party)return G.hud?.toast?.("Leave your party first, then change your character",3);if(playing)G.save?.now?.();try{sessionStorage.setItem("maker92",JSON.stringify({url:location.href,playing:!!playing}))}catch{}location.href="maker/index.html"}',
        'function maker92(G,playing,opts={}){const busy=playing&&(G.outbreak?.active||G.royale?.active||G.race?.active||G.karts?.active||G.mx?.active);if(busy)return G.hud?.toast?.("Finish this game first, then change your character",3);if(playing&&G.net63?.party)return G.hud?.toast?.("Leave your party first, then change your character",3);if(playing)G.save?.now?.();try{sessionStorage.setItem("maker92",JSON.stringify({url:location.href,playing:!!playing,fresh:!!opts.fresh,edit:opts.edit||null}))}catch{}location.href="maker/index.html"}\n'
        'async function switchHero92(id,G){try{const L=await all92();for(const x of L){const on=!!id&&x.id===id;if(!!x.use?.hero!==on){x.use={...(x.use||{}),hero:on};await put92(x)}}await faces92();const h=FC92.list.find(p=>p.use?.hero);G?.hud?.toast?.(h?"Playing as "+h.name:"Playing as Cal",2.2);if(G?.phone?.open&&G.phone.screen==="wardrobe40")G.phone.render(true);return h||null}catch(e){console.warn("switchHero92",e);return null}}',
        'CH6: maker92 fresh/edit options + live zero-reload switchHero92()',
    )

    ch7_old = (
        'function title92(menu,n){const G=menu.hud.G,box=n.querySelector(".titleBtns"),b=document.createElement("button");b.className="tBtn face92";b.dataset.t="face92";const draw=()=>{const h=FC92.list.find(p=>p.use?.hero),u=facePic92(h);b.innerHTML="<span>"+(h?"Your character":"Make your character")+"<small></small></span><i"+(u?" style=\\"background-image:url("+u+")\\"":"")+"></i>";b.querySelector("small").textContent=h?h.name:"Use a photo of yourself"};draw();b.addEventListener("click",e=>{e.stopPropagation();maker92(G,false)});box.insertBefore(b,box.querySelector(".row63"));all92().then(L=>{FC92.list=L;draw()}).catch(()=>{})}\n'
        '// in the wardrobe\n'
        r'''function ward92(){const h=FC92.list.find(p=>p.use?.hero),n=FC92.list.length,u=facePic92(h),s=FC92.list.filter(p=>p.use?.street).length;return'<button class="ward92" data-act="maker92"><i'+(u?' style="background-image:url('+u+')"':"")+'></i><span><b>'+(h?"Your face: "+esc92(h.name):"Make your character")+"</b><small>"+(n?n+" made"+(s?", "+s+" in the streets":"")+". Change or add":"Use a photo of yourself, or start from a face")+"</small></span></button>"}'''
    )
    ch7_new = r'''function pop92(menu,n,opts={}){const G=menu.hud.G;let ov=n.querySelector(".charPop74");if(!ov){ov=document.createElement("div");ov.className="charPop74";n.append(ov)}const saved=FC92.list||[],onSkip=()=>{try{localStorage.setItem("county.charPrompt74","1");sessionStorage.setItem("skipPop74","1")}catch{}ov.hidden=true;opts.onSkip?.()};const chips=saved.length?'<div class="cpStrip74">'+saved.map(p=>{const u=facePic92(p);return'<button type="button" class="cpChip74" data-pick74="'+esc92(p.id)+'"><i'+(u?' style="background-image:url('+u+')"':"")+'></i><span>'+esc92(p.name)+'</span></button>'}).join("")+"</div>":"";ov.innerHTML='<div class="cpCard74" role="dialog" aria-modal="true" aria-label="Create your character"><div class="cpBadge74">CUSTOM CHARACTER</div><h2>'+(saved.length?"Choose or make your character":"Create your character")+'</h2><p>'+(saved.length?"Pick one of your saved faces below, create a new one from a photo or preset, or jump straight in as Cal.":"Put your own face in Green County from a photo or 19 lifelike presets, or jump straight in as Cal.")+'</p>'+chips+'<div class="cpBtns74"><button type="button" class="tBtn go" data-cp="make"><span>Make my character<small>Photo or 19 presets</small></span></button><button type="button" class="tBtn" data-cp="skip"><span>'+(opts.fresh?"Skip · Play as Cal":"Play as Cal")+'</span></button></div></div>';ov.hidden=false;ov.onclick=async e=>{e.stopPropagation();const chip=e.target.closest("[data-pick74]");if(chip){try{localStorage.setItem("county.charPrompt74","1")}catch{}await switchHero92(chip.dataset.pick74,G);ov.hidden=true;opts.onSkip?.();return}const act=e.target.closest("[data-cp]")?.dataset.cp;if(act==="make"){try{localStorage.setItem("county.charPrompt74","1")}catch{}maker92(G,false,{fresh:!!opts.fresh})}else if(act==="skip"||e.target===ov)onSkip()};ov.querySelector("[data-cp=make]")?.focus()}
function title92(menu,n){const G=menu.hud.G,box=n.querySelector(".titleBtns"),wrap=document.createElement("div");wrap.className="faceWrap74";const b=document.createElement("button");b.className="tBtn face92";b.dataset.t="face92";const strip=document.createElement("div");strip.className="faceStrip74";const draw=()=>{const h=FC92.list.find(p=>p.use?.hero),u=facePic92(h);b.innerHTML="<span>"+(h?"Your character: "+esc92(h.name):"Make your character")+"<small></small></span><i"+(u?' style="background-image:url('+u+')"':"")+"></i>";b.querySelector("small").textContent=h?"Tap to edit · photo or presets":"Use a photo of yourself or 19 presets";if(FC92.list.length){strip.hidden=false;strip.innerHTML='<button type="button" class="fsChip74'+(!h?" on":"")+'" data-sw74=""><i>C</i><span>Cal</span></button>'+FC92.list.map(p=>{const pu=facePic92(p);return'<button type="button" class="fsChip74'+(h?.id===p.id?" on":"")+'" data-sw74="'+esc92(p.id)+'"><i'+(pu?' style="background-image:url('+pu+')"':"")+'></i><span>'+esc92(p.name)+'</span></button>'}).join("")}else strip.hidden=true};draw();b.addEventListener("click",e=>{e.stopPropagation();const h=FC92.list.find(p=>p.use?.hero);maker92(G,false,{edit:h?.id||null})});strip.addEventListener("click",async e=>{const btn=e.target.closest("[data-sw74]");if(!btn)return;e.stopPropagation();await switchHero92(btn.dataset.sw74||null,G);draw()});wrap.append(b,strip);box.insertBefore(wrap,box.querySelector(".row63"));P._onFaces74=draw;G._pop92=(opts)=>pop92(menu,n,opts);all92().then(L=>{FC92.list=L;draw();const hasHero=L.some(p=>p.use?.hero),prompted=(()=>{try{return!!localStorage.getItem("county.charPrompt74")}catch{return true}})(),auto=!G.Q?.get("qa")&&!G.Q?.get("bench")&&!G.Q?.get("fp")&&!sessionStorage.getItem("go63")&&!sessionStorage.getItem("fresh74");if(!hasHero&&!prompted&&auto&&!menu.el.hidden)pop92(menu,n,{fresh:false})}).catch(()=>{})}
// in the wardrobe
function ward92(){const h=FC92.list.find(p=>p.use?.hero),n=FC92.list.length,u=facePic92(h),s=FC92.list.filter(p=>p.use?.street).length;const strip=n?'<div class="wardStrip74"><button class="wsChip74'+(!h?" on":"")+'" data-act="hero74" data-arg=""><i>C</i><span>Cal</span></button>'+FC92.list.map(p=>{const pu=facePic92(p);return'<button class="wsChip74'+(h?.id===p.id?" on":"")+'" data-act="hero74" data-arg="'+esc92(p.id)+'"><i'+(pu?' style="background-image:url('+pu+')"':"")+'></i><span>'+esc92(p.name)+'</span></button>'}).join("")+"</div>":"";return'<button class="ward92" data-act="maker92"><i'+(u?' style="background-image:url('+u+')"':"")+'></i><span><b>'+(h?"Your face: "+esc92(h.name):"Make your character")+"</b><small>"+(n?n+" made"+(s?", "+s+" in the streets":"")+". Tap to edit or add":"Use a photo of yourself, or start from a face")+"</small></span></button>"+strip}'''
    s = rep(
        s,
        ch7_old,
        ch7_new,
        'CH7: add start-screen pop92 modal, title quick-switcher, and Wardrobe quick-switcher',
    )

    # -------------------------------------------------------------------------
    # 4. Hook Fresh Start in title63 + resume63 for fresh74 seamless return
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'function resume63(G){try{if(!sessionStorage.getItem("go63"))return;sessionStorage.removeItem("go63")}catch{return}if(!G.hud.menu.el.hidden)G.hud.menu.close()}',
        'function resume63(G){let f74=false;try{f74=!!sessionStorage.getItem("fresh74");sessionStorage.removeItem("fresh74");if(!sessionStorage.getItem("go63")&&!f74)return;sessionStorage.removeItem("go63")}catch{return}if(f74&&mode63()!=="fresh")return go63(G,"fresh",true);if(!G.hud.menu.el.hidden)G.hud.menu.close()}',
        'CH8: resume63 cleanly enters Fresh Start after creating character',
    )

    s = rep(
        s,
        '  const show=(mm,sure)=>{const D=peek63(mm);if(!D){if(mm===m&&!cur)return menu.close();return go63(G,mm,true)}',
        '  const startFresh74=()=>{const go=()=>{if("fresh"===m&&!cur)return menu.close();return go63(G,"fresh",true)};const hasHero=FC92.list.some(p=>p.use?.hero),skip=(()=>{try{return!!sessionStorage.getItem("skipPop74")}catch{return false}})();if(!hasHero&&!skip&&G._pop92)return G._pop92({fresh:true,onSkip:go});go()};\n'
        '  const show=(mm,sure)=>{const D=peek63(mm);if(!D){if(mm==="fresh")return startFresh74();if(mm===m&&!cur)return menu.close();return go63(G,mm,true)}',
        'CH9a: trigger Create Your Character pop-up on new Fresh Start when no hero is active',
    )

    s = rep(
        s,
        'else if(k==="wipe")go63(G,mm,true)},true)}',
        'else if(k==="wipe"){if(mm==="fresh"&&!FC92.list.some(p=>p.use?.hero)&&G._pop92){ask.hidden=true;G._pop92({fresh:true,onSkip:()=>go63(G,"fresh",true)})}else go63(G,mm,true)}},true)}',
        'CH9b: trigger Create Your Character pop-up on Fresh Start wipe when no hero is active',
    )

    # -------------------------------------------------------------------------
    # 5. Phone Wardrobe: dynamic character name + hero74 quick-switch action
    #    + pass active hero edit id into maker92
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'case"maker92":return maker92(s,true);',
        'case"maker92":return maker92(s,true,{edit:FC92.hero?.p?.id||null});case"hero74":return switchHero92(e||null,s);',
        'CH10: wire phone Wardrobe hero74 live switcher and active-hero edit',
    )

    s = rep(
        s,
        'return `<div class="phApp-head"><b>Wardrobe</b><span>Calvin · Mix &amp; Match</span></div>${ward92()}${bar}${summary}${grid}`',
        'return `<div class="phApp-head"><b>Wardrobe</b><span>${esc92(this.G.brothers?.me?.short||"Cal")} · Mix &amp; Match</span></div>${ward92()}${bar}${summary}${grid}`',
        'CH11: Phone Wardrobe header displays custom character name instead of hardcoded Calvin',
    )

    # -------------------------------------------------------------------------
    # 6. Bump runtime version 1.9.06 -> 1.9.07 (save keys untouched!)
    # -------------------------------------------------------------------------
    s = rep(s, 'var bht="1.9.06",nc=[];', 'var bht="1.9.07",nc=[];', 'VER74_1: error log version')
    s = rep(s, 'kind:"save",version:"1.9.06",', 'kind:"save",version:"1.9.07",', 'VER74_2: save export version')
    s = rep(s, 'mS="greenCounty.backend",AS="1.9.06";', 'mS="greenCounty.backend",AS="1.9.07";', 'VER74_3: runtime display version AS')

    return s


def apply_char_css_patches(css: str) -> str:
    extra = (
        "\n/* dev-74 custom character start pop-up & quick-switcher styles */\n"
        ".faceWrap74{display:flex;flex-direction:column;gap:4px;width:100%}\n"
        ".faceStrip74{display:flex;gap:5px;overflow-x:auto;padding:1px 0;scrollbar-width:none}\n"
        ".faceStrip74[hidden]{display:none!important}\n"
        ".faceStrip74::-webkit-scrollbar{display:none}\n"
        ".fsChip74{flex:0 0 auto;display:flex;align-items:center;gap:5px;padding:3px 8px 3px 3px;border-radius:999px;border:1.5px solid #ffffff2b;background:#0d131ce6;color:#e6edf5;font:600 11px/1 system-ui;cursor:pointer}\n"
        ".fsChip74.on{border-color:#8dff2c;background:#192810f0;color:#fff}\n"
        ".fsChip74 i{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font:800 10px/1 system-ui;font-style:normal;background:#263345 center/cover;color:#dbe6f5;flex:none}\n"
        ".charPop74{position:fixed;inset:0;z-index:45;display:grid;place-items:center;padding:16px;background:rgba(6,10,14,.76);backdrop-filter:blur(8px)}\n"
        ".charPop74[hidden]{display:none!important}\n"
        ".cpCard74{width:min(430px,96vw);max-height:92dvh;overflow:auto;padding:20px 20px 18px;border-radius:14px;background:linear-gradient(165deg,#161d28fa,#0c1017fc);border:1.5px solid #8dff2c55;box-shadow:0 22px 60px #000d,0 0 28px #8dff2c22;color:#f3f6fb;text-align:left}\n"
        ".cpBadge74{display:inline-block;padding:3px 8px;border-radius:4px;background:#8dff2c22;color:#a6ff4d;font:800 10.5px/1.1 system-ui;letter-spacing:.08em;margin-bottom:8px}\n"
        ".cpCard74 h2{margin:0 0 8px;font:italic 900 24px/1.05 var(--f),system-ui;text-transform:uppercase;letter-spacing:.02em;color:#fff}\n"
        ".cpCard74 p{margin:0 0 14px;font:500 13px/1.45 system-ui;color:#b8c5d6}\n"
        ".cpStrip74{display:flex;gap:8px;overflow-x:auto;padding:2px 0 12px;scrollbar-width:none}\n"
        ".cpStrip74::-webkit-scrollbar{display:none}\n"
        ".cpChip74{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:4px;width:66px;padding:6px 4px;border-radius:10px;border:1.5px solid #ffffff24;background:#1a2232;color:#eef3f9;font:600 11px/1.1 system-ui;cursor:pointer}\n"
        ".cpChip74 i{width:44px;height:44px;border-radius:50%;background:#2b3648 center/cover;display:block;border:1.5px solid #8dff2c77}\n"
        ".cpChip74 span{max-width:60px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n"
        ".cpBtns74{display:flex;flex-direction:column;gap:8px}\n"
        ".cpBtns74 .tBtn{width:100%;height:auto;min-height:46px;padding:10px 16px;margin:0;clip-path:none;border-radius:8px;border-width:2px;font-size:17px;line-height:1.15;display:flex;align-items:center;justify-content:center}\n"
        ".cpBtns74 .tBtn span{display:flex;flex-direction:column;align-items:center;gap:2px}\n"
        ".cpBtns74 .tBtn small{font:600 11.5px/1.2 system-ui;text-transform:none;letter-spacing:0;opacity:.82;text-shadow:none}\n"
        ".wardStrip74{display:flex;gap:7px;overflow-x:auto;padding:2px 9px 8px;scrollbar-width:none}\n"
        ".wardStrip74::-webkit-scrollbar{display:none}\n"
        ".wsChip74{flex:0 0 auto;display:flex;align-items:center;gap:6px;padding:4px 10px 4px 4px;border-radius:999px;border:1.5px solid #324252;background:#14202d;color:#dce8f5;font:600 12px/1 system-ui;cursor:pointer}\n"
        ".wsChip74.on{border-color:#66dbb5;background:#16312a;color:#fff}\n"
        ".wsChip74 i{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font:800 11px/1 system-ui;font-style:normal;background:#24364a center/cover;color:#dbe6f5;flex:none}\n"
    )
    if '.charPop74' in css:
        raise RuntimeError('hud.css already patched with dev-74 styles!')
    return css + extra


if __name__ == '__main__':
    app_in, app_out, css_in, css_out = sys.argv[1:5]
    src = Path(app_in).read_text()
    out = apply_char_app_patches(src)
    Path(app_out).write_text(out)
    csrc = Path(css_in).read_text()
    cout = apply_char_css_patches(csrc)
    Path(css_out).write_text(cout)
    print(
        f"dev-74 custom character patches + v1.9.07 applied cleanly: "
        f"app.js {len(src)}->{len(out)} (+{len(out)-len(src)}), "
        f"hud.css {len(csrc)}->{len(cout)} (+{len(cout)-len(csrc)})"
    )
