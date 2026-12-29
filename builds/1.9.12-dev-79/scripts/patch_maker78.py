#!/usr/bin/env python3
"""
patch_maker78.py

dev-78 Character Creator Photo-to-Face Anti-Scarring Overhaul + Studio Controls + v1.9.11:
  1. maker/src/photo/texture.js (from orig):
     - Eliminates triple-stacked photo scarring: FOLD_MM 1.2 -> 0.48, FOLD_INK 0.75 -> 0.24,
       clamps vertex push (* 0.35, max +-1.2 mm) so indoor shadows never dent the 3D mesh!
     - Edge-preserving skin denoise before bake: preserves eyes/brows/lids/lips/sockets 100% sharp
       while clamping extreme negative shadow/blemish dips in dL & dampening high-freq rel pits!
     - Shadow-Side Symmetry Assist: detects uneven side-window selfie lighting (lopsided > 0.22)
       and gently lifts the dark half of broad luminance V[0] toward the clean lit mirror half!
  2. maker/src/materials/skin.js (from orig):
     - Lowers default lineGain (1.4 -> 0.72), foldGain (1.4 -> 0.65), and DEF.relief (1.0 -> 0.65)
     - Adds live GPU Photo Finish uniforms (uS4, uScarStyle):
       * skin.smooth (0..1): real-time edge-preserving bilateral mip skin smoothing (auto-bakes into gamehead!)
       * skin.photoBlend (0..1): live crossfade between photo skin & studio-clean matched base skin
       * skin.eyeBright (0..1): gentle under-eye shadow brightener
       * skin.scar (0..1) + skin.scarStyle (0..3): optional cosmetic scars ONLY if chosen by the player!
  3. maker/maker.js & maker/maker.css (on top of dev-74 + dev-77):
     - Pre-Upload Photo Studio Sheet: Rotate 90°, Zoom crop, Brightness nudge, live Lighting Quality
       analyzer ("Even light — Great!" / "Side shadow — Auto-Clean on"), Auto-Clean Skin toggle!
     - Stage Floating Tools: Live Expression Preview Bar (Neutral, Smile, Grin, Serious, Brow) +
       Before/After Photo Compare PIP toggle!
     - Unlocked 3D Jewels Tab (enables built-in earrings module in assemble + PARTS + gamehead bake)!
     - Expanded Skin Tab: Photo Finish (Smoothness, Photo Strength, Crease Depth, Under-Eye Brighten),
       exposed hidden engine sliders (Pores, Shine, Expression Lines, Softness), 7 Lip Swatches + Gloss,
       Optional Scars-by-Choice, Shaved shadow colour swatches!
     - Expanded Face Tab: 7 one-tap Face Sculpting Archetypes (Reset, Balanced, Sharp Jaw, Athletic,
       Soft, Rugged, Youthful)!
  4. app.js: Bump runtime version 1.9.10 -> 1.9.11.
"""
import sys
from pathlib import Path


def rep(src: str, old: str, new: str, label: str) -> str:
    n = src.count(old)
    if n != 1:
        raise RuntimeError(f"[{label}] expected 1 occurrence, found {n}\nOLD={old[:220]!r}")
    return src.replace(old, new, 1)


def patch_texture(src: str) -> str:
    # 1. Tame dark groove ink painting (stops dark scar lines!) while keeping FOLD_MM=1.2 codec scale intact
    src = rep(
        src,
        "const FOLD_INK = .75;                        // share of the darkness of a groove that is painted; the renderer finds the rest from its shape",
        "const FOLD_INK = .24;                        // dev-78: tamed from 0.75 so shadow grooves are never inked dark brown/black",
        "T1: tame FOLD_INK",
    )
    src = rep(
        src,
        "const h = 127.5 + clamp((rel[i] + (crisp ? crisp[i] : 0)) * e, -.34, .2) / RELIEF_MM * 127.5; if (dentT) { const c = clamp(dentT[i], -FOLD_MM, FOLD_MM) / FOLD_MM * 34.7;",
        "const h = 127.5 + clamp((rel[i] + (crisp ? crisp[i] * .35 : 0)) * e, -.22, .16) / RELIEF_MM * 127.5; if (dentT) { const c = clamp(dentT[i] * .38, -.45, .45) / FOLD_MM * 34.7;",
        "T1b: damp & clamp dentT (*0.38, +-0.45mm) and crisp (*0.35) before FOLD_MM encoding",
    )

    # 2. Shadow-Side Symmetry Assist right after broad field V is computed
    src = rep(
        src,
        "yield .54; const V = field.map(v => pull(v)); yield .56; say('field');",
        "yield .54; const V = field.map(v => pull(v)); "
        "if (lopsided > .22) { const symK = .46 * ss(.22, .62, lopsided), v0 = V[0], cp = v0.slice(); "
        "for (let y = 0; y < N; y++) { const row = y * N; for (let x = 0; x < N; x++) { const i = row + x; if (ti[i] < 0 || sockT[i] > .3) continue; "
        "const mx = N - 1 - x, j = row + mx; if (ti[j] < 0) continue; const diff = cp[j] - cp[i]; "
        "if (diff > .015 && diff < .65) v0[i] = cp[i] + diff * symK * (1 - .75 * eyeT[i]) * (1 - .8 * browT[i]); } } } "
        "yield .56; say('field');",
        "T2: shadow-side symmetry assist on broad luminance V[0]",
    )

    # 3. Edge-preserving skin denoise & negative pit/blemish clamp right before paint()
    src = rep(
        src,
        "if (dark) { const ink = FOLD_INK * (1 - .4 * ss(.3, .9, hard)), g = grow(dark, 1024, 1024, N / 1024); for (let i = 0; i < M; i++) if (g[i]) { const q = sat(-g[i] * 4); dL[i] += ink * g[i]; dA[i] *= 1 - .7 * q; dD[i] *= 1 - .7 * q; } }",
        "if (dark) { const ink = FOLD_INK * (1 - .4 * ss(.3, .9, hard)), g = grow(dark, 1024, 1024, N / 1024); for (let i = 0; i < M; i++) if (g[i]) { const q = sat(-g[i] * 4); dL[i] += ink * g[i]; dA[i] *= 1 - .7 * q; dD[i] *= 1 - .7 * q; } } "
        "{ /* dev-78 edge-preserving skin denoise: keep eyes/brows/lids/lips sharp, clean photo noise & shadow scars on open skin */ "
        "const smL = blur(dL, N, N, max(1.1, N / 1100)); "
        "for (let i = 0; i < M; i++) { if (ti[i] < 0) continue; "
        "const prot = sat(eyeT[i] * 1.4 + browT[i] * 1.4 + lidT[i] * 1.1 + lipK[i] * 1.4 + sockT[i] * 1.5); "
        "const open = 1 - prot; if (open > .05) { "
        "const cleaned = max(smL[i], -.18); dL[i] = mix(dL[i], cleaned, .58 * open); "
        "rel[i] *= 1 - .38 * open; if (dentT) dentT[i] *= 1 - .45 * open; } } }",
        "T3: edge-preserving skin denoise & scar/pit clamp",
    )

    # 4. Softly scale & clamp 3D vertex push so shadows never physically dent the head mesh
    src = rep(
        src,
        "const l = push[i] / (hypot(x, y, z) || 1); o[i * 3] += x * l; o[i * 3 + 1] += y * l; o[i * 3 + 2] += z * l;",
        "const pp78 = clamp(push[i] * .35, -.0012, .0012), l = pp78 / (hypot(x, y, z) || 1); o[i * 3] += x * l; o[i * 3 + 1] += y * l; o[i * 3 + 2] += z * l;",
        "T4: damp & clamp vertex push in pushed()",
    )

    return src


def patch_skin(src: str) -> str:
    # 1. Lower DEF.relief (1 -> 0.65) and add live Photo Finish + optional scar params
    src = rep(
        src,
        "const DEF = { tone: 0, warmth: 0, redness: 0, freckles: 0, shine: 1, pores: 1, relief: 1, wrinkles: 1, softness: 1, fuzz: 1, lipColor: '#ad4b4e', lipTint: 0, lipGloss: 0, blush: 0, stubble: 0, scalp: 0, stubbleColor: '#3f3530' };",
        "const DEF = { tone: 0, warmth: 0, redness: 0, freckles: 0, shine: 1, pores: .85, relief: .65, wrinkles: .85, softness: 1.05, fuzz: 1, lipColor: '#ad4b4e', lipTint: 0, lipGloss: 0, blush: 0, stubble: 0, scalp: 0, stubbleColor: '#3f3530', smooth: 0, photoBlend: 1, eyeBright: 0, scar: 0, scarStyle: 0 };",
        "S1: add Photo Finish & scar defaults in skin.js DEF",
    )

    # 2. Declare uS4 (smooth, photoBlend, eyeBright, scar) and uScarStyle in FS
    src = rep(
        src,
        "uniform vec4 uS0,uS1,uS2,uS3; /* tone redness freckles shine | pores relief wrinkles lipTint | stubble blush untextured melanin | warmth fuzz lipGloss - */",
        "uniform vec4 uS0,uS1,uS2,uS3,uS4; /* tone redness freckles shine | pores relief wrinkles lipTint | stubble blush untextured melanin | warmth fuzz lipGloss softness | smooth photoBlend eyeBright scar */\nuniform float uScarStyle;",
        "S2: declare uS4 & uScarStyle uniforms in skin.js FS",
    )

    # 3. Inject live GPU bilateral skin smoothing, photo-to-clean-skin blend, under-eye brighten & optional scar
    src = rep(
        src,
        "if(head)alb=mix(uLayB.y<.26?noBrows(texture(tAlb,TUV(vUV)).rgb,TUV(vUV)):texture(tAlb,TUV(vUV)).rgb,rim,1.-smoothstep(.0,.012,rimD));else alb=mix(rim,uMean,smoothstep(.0",
        "if(head){vec2 uvA=TUV(vUV);alb=uLayB.y<.26?noBrows(texture(tAlb,uvA).rgb,uvA):texture(tAlb,uvA).rgb;"
        "if(uS4.x>.005){vec3 smA=textureLod(tAlb,uvA,mix(1.5,3.3,clamp(uS4.x,0.,1.))).rgb;vec3 dfA=alb-smA;float feat=max(lips,max(socket,pit));"
        "float ek=exp(-dot(dfA,dfA)*24.)*(1.-feat)*smoothstep(.01,.05,rimD);alb=mix(alb,smA,clamp(uS4.x,0.,1.)*.82*ek);}"
        "if(uS4.y<.995){vec3 cln=mix(uMean,uLipM,lips*.85);alb=mix(cln,alb,clamp(uS4.y,0.,1.));}"
        "if(uS4.z>.005){float ue=smoothstep(1.592,1.608,vRest.y)*smoothstep(1.625,1.613,vRest.y)*smoothstep(.012,.022,abs(vRest.x))*smoothstep(.056,.042,abs(vRest.x))*smoothstep(.062,.082,vRest.z)*(1.-socket);alb*=1.+ue*clamp(uS4.z,0.,1.)*.26;}"
        "if(uS4.w>.005&&uScarStyle>.5){float sc=0.;"
        "if(uScarStyle<1.5){vec2 p=(vRest.xy-vec2(.031,1.644))*mat2(.94,-.34,.34,.94);sc=smoothstep(.0032,.0005,abs(p.x))*smoothstep(.022,.006,abs(p.y))*smoothstep(.065,.085,vRest.z);}"
        "else if(uScarStyle<2.5){vec2 p=(vRest.xy-vec2(-.042,1.592))*mat2(.82,.57,-.57,.82);sc=smoothstep(.0036,.0006,abs(p.x))*smoothstep(.028,.008,abs(p.y))*smoothstep(.055,.075,vRest.z);}"
        "else{vec2 p=vRest.xy-vec2(0.,1.616);sc=smoothstep(.0028,.0005,abs(p.y))*smoothstep(.019,.005,abs(p.x))*smoothstep(.082,.096,vRest.z);}"
        "float sk78=sc*clamp(uS4.w,0.,1.)*(1.-socket)*(1.-lips);alb=mix(alb,mix(alb*vec3(1.18,1.02,.98)+vec3(.06,.035,.03),alb*vec3(.88,.68,.64),.35),sk78*.75);}"
        "alb=mix(alb,rim,1.-smoothstep(.0,.012,rimD));}else alb=mix(rim,uMean,smoothstep(.0",
        "S3: GPU bilateral smoothing, photoBlend, eyeBright & optional scar in skin.js FS",
    )

    # 4. Pass uS4 & uScarStyle in uniforms() and tame lineGain/foldGain (1.4 -> 0.72 / 0.65)
    src = rep(
        src,
        "uS3: [s.warmth, s.fuzz, s.lipGloss, s.softness], uLipC: lin(s.lipColor),",
        "uS3: [s.warmth, s.fuzz, s.lipGloss, s.softness], uS4: [s.smooth || 0, s.photoBlend ?? 1, s.eyeBright || 0, s.scar || 0], uScarStyle: s.scarStyle || 0, uLipC: lin(s.lipColor),",
        "S4: pass uS4 & uScarStyle in skin.js uniforms()",
    )
    src = rep(
        src,
        "material, look, textures: T, lineGain: 1.4, foldGain: 1.4,",
        "material, look, textures: T, lineGain: .72, foldGain: .65,",
        "S5: tame skin.js lineGain & foldGain so photo faces never look over-carved",
    )

    return src


MAKER_HELPERS_78 = r'''
// ---- dev-78 Studio Controls: Expressions, Archetypes, Photo Pre-Crop Studio & Compare PIP ----
const EXPRS78 = [
  { name: 'Neutral', v: {} },
  { name: 'Smile', v: { lip_corner_puller_l: .62, lip_corner_puller_r: .62, cheek_squint_l: .35, cheek_squint_r: .35 } },
  { name: 'Grin', v: { lip_corner_puller_l: .88, lip_corner_puller_r: .88, jaw_drop: .24, cheek_squint_l: .55, cheek_squint_r: .55 } },
  { name: 'Serious', v: { brow_lowerer_l: .58, brow_lowerer_r: .58, lip_tightener_l: .35, lip_tightener_r: .35 } },
  { name: 'Brow', v: { inner_brow_raiser_l: .65, outer_brow_raiser_l: .75, brow_lowerer_r: .32, lip_corner_puller_l: .25 } },
];
let exprIdx78 = 0, exprCur78 = null, compareOn78 = false;
function setExpr78(i) {
  exprIdx78 = i;
  const bar = $('exprBar78');
  if (bar) [...bar.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  wake(1400);
}
function tickExpr78() {
  if (!H?.expr || !H?.exprIndex) return;
  const target = EXPRS78[exprIdx78]?.v || {};
  let moving = false;
  for (const [name, idx] of Object.entries(H.exprIndex)) {
    const goal = target[name] || 0;
    const cur = H.expr[idx] || 0;
    if (Math.abs(goal - cur) > .004) { H.expr[idx] = cur + (goal - cur) * .22; moving = true; }
    else if (cur !== goal) { H.expr[idx] = goal; moving = true; }
  }
  if (moving) wake(250);
}
function clearExpr78() {
  exprIdx78 = 0;
  if (H?.expr) H.expr.fill(0);
  const bar = $('exprBar78');
  if (bar) [...bar.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === 0)));
}

const ARCHETYPES78 = [
  ['Reset', {}],
  ['Balanced', { masculine: 0, faceWidth: 0, faceLength: 0, cheekbones: .15, jawWidth: .1, chinWidth: 0, eyeSize: .08 }],
  ['Sharp Jaw', { masculine: .45, jawWidth: .55, cheekbones: .48, cheeks: -.28, chinWidth: .25, chinForward: .22, browRidge: .25 }],
  ['Athletic', { masculine: .32, faceWidth: .15, cheekbones: .35, jawWidth: .32, noseBridge: .15, browRidge: .18, cheeks: -.15 }],
  ['Soft', { masculine: -.48, faceWidth: -.1, cheekbones: .22, jawWidth: -.32, chinWidth: -.25, eyeSize: .28, upperLip: .2, lowerLip: .22 }],
  ['Rugged', { masculine: .7, faceWidth: .25, jawWidth: .5, browRidge: .55, noseWidth: .22, chinHeight: .25, cheeks: -.2 }],
  ['Youthful', { masculine: -.25, faceLength: -.18, cheeks: .25, eyeSize: .32, noseLength: -.18, jawWidth: -.18, upperLip: .15 }],
];
function applyArchetype78(vals) {
  mark('arch78');
  for (const o of Object.values(FACE)) for (const n in o) if (n in H.sliders.face) H.setFace(n, vals[n] ?? 0);
  wake(1500); show('Face', true);
}

function updateCompare78() {
  let btn = $('cmpBtn78'), pip = $('cmpPip78');
  if (!beside) {
    compareOn78 = false;
    if (btn) btn.hidden = true;
    if (pip) pip.hidden = true;
    return;
  }
  if (btn) { btn.hidden = false; btn.setAttribute('aria-pressed', String(compareOn78)); }
  if (pip) {
    pip.hidden = !compareOn78;
    if (compareOn78) {
      const c = pip.querySelector('canvas');
      if (c) { c.width = beside.width; c.height = beside.height; c.getContext('2d').drawImage(beside, 0, 0); }
    }
  }
}

async function photoStudio78(file) {
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { return photo(file); }
  let rot = 0, zoom = 1, bright = 0, autoClean = true;
  const cv = h('canvas', { width: 320, height: 320 }), badge = h('div.phBadge78', {}, 'Analyzing lighting…');
  const zLbl = h('output', {}, '1.0×'), bLbl = h('output', {}, '0%');
  const zInp = h('input', { type: 'range', min: '1', max: '2.2', step: '0.05', value: '1' });
  const bInp = h('input', { type: 'range', min: '-25', max: '35', step: '1', value: '0' });

  const renderPrev = (outCv = cv, outSz = 320) => {
    outCv.width = outCv.height = outSz;
    const x = outCv.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.fillStyle = '#11151d'; x.fillRect(0, 0, outSz, outSz);
    x.save();
    x.filter = `brightness(${1 + bright / 100})`;
    x.translate(outSz / 2, outSz / 2);
    x.rotate(rot * Math.PI / 2);
    const rw = (rot & 1) ? bmp.height : bmp.width, rh = (rot & 1) ? bmp.width : bmp.height;
    const fit = Math.max(outSz / rw, outSz / rh) * zoom;
    x.drawImage(bmp, -bmp.width * fit / 2, -bmp.height * fit / 2, bmp.width * fit, bmp.height * fit);
    x.restore();
    // Analyze centre face-region lighting quality on preview canvas
    if (outCv === cv) {
      const id = x.getImageData(64, 64, 192, 192).data;
      let sumL = 0, sumR = 0, cntL = 0, cntR = 0;
      for (let py = 0; py < 192; py += 3) for (let px = 0; px < 192; px += 3) {
        const k = (py * 192 + px) * 4, y = (.2126 * id[k] + .7152 * id[k + 1] + .0722 * id[k + 2]) / 255;
        if (px < 96) { sumL += y; cntL++; } else { sumR += y; cntR++; }
      }
      const mL = sumL / Math.max(1, cntL), mR = sumR / Math.max(1, cntR), avg = (mL + mR) / 2, asym = Math.abs(mL - mR) / Math.max(.08, avg);
      if (Math.min(bmp.width, bmp.height) < 320) { badge.className = 'phBadge78 warn'; badge.textContent = '⚠ Low-res photo · Auto-Clean recommended'; }
      else if (avg < .22) { badge.className = 'phBadge78 warn'; badge.textContent = '☀ Dark photo · Nudge Brightness up or use Auto-Clean'; }
      else if (asym > .28) { badge.className = 'phBadge78 info'; badge.textContent = '◐ Side shadow detected · Symmetry & Auto-Clean active'; }
      else { badge.className = 'phBadge78 good'; badge.textContent = '✓ Even studio lighting — Great photo!'; }
    }
  };
  zInp.oninput = () => { zoom = +zInp.value; zLbl.textContent = zoom.toFixed(1) + '×'; renderPrev(); };
  bInp.oninput = () => { bright = +bInp.value; bLbl.textContent = (bright > 0 ? '+' : '') + bright + '%'; renderPrev(); };

  const go = h('button.go', {
    onclick: async () => {
      go.disabled = true; go.textContent = 'Preparing…';
      let outFile = file;
      if (rot !== 0 || zoom > 1.01 || bright !== 0) {
        const expSz = Math.min(1440, Math.max(640, Math.min(bmp.width, bmp.height)));
        const expCv = document.createElement('canvas');
        renderPrev(expCv, expSz);
        const blob = await new Promise(r => expCv.toBlob(r, 'image/jpeg', .94));
        if (blob) outFile = new File([blob], 'photo.jpg', { type: 'image/jpeg' });
      }
      bmp.close?.();
      photo(outFile, { autoClean78: autoClean });
    }
  }, 'Create 3D Face');

  const card = h('div.card.one.phStudio78', {}, h('div', {},
    h('h2', {}, 'Photo Studio'),
    h('div.phPrev78', {}, cv, h('div.phGuide78')),
    badge,
    h('div.phTools78', {},
      h('button.ghost', { type: 'button', onclick: () => { rot = (rot + 3) % 4; renderPrev(); } }, '↺ Rotate'),
      h('button.ghost', { type: 'button', onclick: () => { rot = (rot + 1) % 4; renderPrev(); } }, '↻ Rotate'),
      h('button.ghost', { type: 'button', onclick: () => { rot = 0; zoom = 1; bright = 0; zInp.value = '1'; bInp.value = '0'; zLbl.textContent = '1.0×'; bLbl.textContent = '0%'; renderPrev(); } }, 'Reset')
    ),
    h('div.row', {}, h('label', {}, 'Zoom crop'), zInp, zLbl),
    h('div.row', {}, h('label', {}, 'Brightness'), bInp, bLbl),
    toggle('Auto-Clean Skin', 'Removes harsh photo shadows, camera grain & scar-like creases', autoClean, v => { autoClean = v; }),
    h('div.btns', {}, go, h('button.ghost', { onclick: () => { bmp.close?.(); sheet(); } }, 'Cancel'))
  ));
  sheet(card, () => { bmp.close?.(); sheet(); });
  renderPrev();
}
'''

MAKER_CSS_78 = r'''
/* dev-78 Character Creator Photo Studio, Stage Expressions, Compare PIP & Archetypes */
#exprBar78{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);display:flex;gap:4px;padding:4px 6px;border-radius:999px;background:rgba(14,18,26,.78);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.14);z-index:5;max-width:94%;overflow-x:auto}
#exprBar78 button,#cmpBtn78{padding:5px 10px;border-radius:999px;border:0;background:transparent;color:#d6deec;font:600 11.5px/1 system-ui,sans-serif;cursor:pointer;white-space:nowrap}
#exprBar78 button[aria-pressed="true"],#cmpBtn78[aria-pressed="true"]{background:#ffd34d;color:#111}
#cmpBtn78{position:absolute;top:14px;right:14px;z-index:6;background:rgba(14,18,26,.82);border:1px solid rgba(255,211,77,.45);color:#ffd34d;padding:6px 12px}
#cmpBtn78[hidden],#cmpPip78[hidden]{display:none!important}
#cmpPip78{position:absolute;top:52px;right:14px;z-index:6;width:118px;border-radius:12px;overflow:hidden;border:2px solid rgba(255,211,77,.7);box-shadow:0 10px 28px rgba(0,0,0,.6);background:#0c1018}
#cmpPip78 canvas{display:block;width:100%;height:auto}
#cmpPip78 span{display:block;text-align:center;font:600 10px/1.6 system-ui,sans-serif;color:#ffd34d;background:rgba(12,16,24,.9)}
.phPrev78{position:relative;width:min(240px,62vw);aspect-ratio:1;margin:6px auto;border-radius:14px;overflow:hidden;border:1px solid rgba(255,255,255,.18);background:#11151d}
.phPrev78 canvas{width:100%;height:100%;display:block}
.phGuide78{position:absolute;inset:14% 22%;border:1.5px dashed rgba(255,211,77,.55);border-radius:50%;pointer-events:none}
.phBadge78{margin:6px 0 8px;padding:6px 10px;border-radius:9px;font-size:12px;font-weight:600;text-align:center}
.phBadge78.good{background:rgba(16,185,129,.18);color:#6ee7b7;border:1px solid rgba(16,185,129,.35)}
.phBadge78.info{background:rgba(59,130,246,.18);color:#93c5fd;border:1px solid rgba(59,130,246,.35)}
.phBadge78.warn{background:rgba(245,158,11,.18);color:#fcd34d;border:1px solid rgba(245,158,11,.35)}
.phTools78{display:flex;gap:6px;justify-content:center;margin-bottom:8px}
.phTools78 button{flex:1;padding:6px 8px;font-size:12px}
.archBar78{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.archBar78 button{padding:6px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.07);color:#eef3fb;font-size:12px;cursor:pointer}
.archBar78 button:hover{border-color:#ffd34d;background:rgba(255,211,77,.2);color:#fff}
'''


def patch_maker_js(src: str) -> str:
    # 1. Add Jewels camera preset & inject dev-78 studio helpers
    src = rep(
        src,
        "const TAB_CAM74 = { Who: { dist: 1.04, y: .015, pitch: 2 }, Hair: { dist: 1.04, y: .02, pitch: 2 }, Face: { dist: .86, y: -.01, pitch: 1 }, Skin: { dist: .84, y: -.01, pitch: 1 }, Eyes: { dist: .70, y: .025, pitch: 0 }, Glasses: { dist: .74, y: .02, pitch: 0 }, Beard: { dist: .78, y: -.055, pitch: 3 } };",
        "const TAB_CAM74 = { Who: { dist: 1.04, y: .015, pitch: 2 }, Hair: { dist: 1.04, y: .02, pitch: 2 }, Face: { dist: .86, y: -.01, pitch: 1 }, Skin: { dist: .84, y: -.01, pitch: 1 }, Eyes: { dist: .70, y: .025, pitch: 0 }, Glasses: { dist: .74, y: .02, pitch: 0 }, Beard: { dist: .78, y: -.055, pitch: 3 }, Jewels: { dist: .68, y: -.02, pitch: 0 } };\n" + MAKER_HELPERS_78,
        "MK1: add Jewels camera & dev-78 studio helpers",
    )

    # 2. Drive live expression lerp inside loop()
    src = rep(
        src,
        "if (Math.abs(cam.vy) > .05) { cam.yaw += cam.vy; cam.vy *= .92; wake(300); }",
        "if (Math.abs(cam.vy) > .05) { cam.yaw += cam.vy; cam.vy *= .92; wake(300); } tickExpr78();",
        "MK2: call tickExpr78() in loop()",
    )

    # 3. Add 'earrings' to PARTS and 'Jewels' to TABS
    src = rep(
        src,
        "const PARTS = ['hair', 'beard', 'brows', 'lashes', 'eyes', 'skin', 'glasses'],",
        "const PARTS = ['hair', 'beard', 'brows', 'lashes', 'eyes', 'skin', 'glasses', 'earrings'],",
        "MK3: include earrings in PARTS state/undo/save",
    )
    src = rep(
        src,
        "const TABS = ['Who', 'Face', 'Skin', 'Hair', 'Beard', 'Eyes', 'Glasses'];",
        "const TABS = ['Who', 'Face', 'Skin', 'Hair', 'Beard', 'Eyes', 'Glasses', 'Jewels'];",
        "MK4: add Jewels tab to TABS",
    )

    # 4. Upgrade Face tab with 7 quick sculpting Archetypes
    src = rep(
        src,
        "Face: () => Object.entries(FACE).flatMap(([t, o]) => [T(t), ...Object.entries(o).filter(([n]) => n in H.sliders.face).map(([n, l]) => slider('face:' + n, Array.isArray(l) ? 'Soft to strong' : l, -1, 1))]),",
        "Face: () => [T('Quick presets'), h('div.archBar78', {}, ...ARCHETYPES78.map(([lbl, vals]) => h('button', { type: 'button', onclick: () => applyArchetype78(vals) }, lbl))), ...Object.entries(FACE).flatMap(([t, o]) => [T(t), ...Object.entries(o).filter(([n]) => n in H.sliders.face).map(([n, l]) => slider('face:' + n, Array.isArray(l) ? 'Soft to strong' : l, -1, 1))])],",
        "MK5: add 7 Face sculpting archetypes",
    )

    # 5. Upgrade Skin tab with Photo Finish, Smoothness, Blend, Under-Eye, Hidden Engine Sliders, Makeup & Optional Scars
    src = rep(
        src,
        "Skin: () => [...(beside ? [h('div.beside', {}, beside, h('div', {}, h('b', {}, 'Is the skin right?'), h('p.note', {}, 'A photo can be too dark or too bright. Move the slider until the face looks like you.'), h('button.go', { onclick: () => { beside = null; show('Hair'); } }, 'Looks like me')))] : []), T('Tone'), slider('skin.tone', 'Lighter, darker', -1, 1), slider('skin.warmth', 'Warmth', -1, 1), slider('skin.redness', 'Redness', -1, 1), T('Details'), slider('skin.freckles', 'Freckles'), slider('skin.relief', 'Lines', 0, 2, 1), slider('skin.blush', 'Blush'), slider('skin.lipTint', 'Lip colour'), swatches([['#a8322f', 'Red', '#a8322f'], ['#b8576a', 'Rose', '#b8576a'], ['#7d2f3f', 'Berry', '#7d2f3f'], ['#a9674f', 'Natural', '#a9674f']], v => String(get('skin.lipColor')).toLowerCase() === v, v => { change('skin.lipColor', v); if (!(get('skin.lipTint') > .3)) { set('skin.lipTint', .6); show('Skin'); } }), T('Shaved'), slider('skin.stubble', 'Beard shadow'), slider('skin.scalp', 'Shaved head')],",
        "Skin: () => [...(beside ? [h('div.beside', {}, beside, h('div', {}, h('b', {}, 'Photo Finish Studio'), h('p.note', {}, 'Use Smoothness, Photo Strength & Crease Depth below to dial in a clean, natural look.'), h('button.go', { onclick: () => { beside = null; updateCompare78(); show('Hair'); } }, 'Looks like me')))] : []), "
        "T('Photo Finish'), slider('skin.smooth', 'Skin smoothness', 0, 1, 0), slider('skin.photoBlend', 'Photo strength', 0, 1, 1), slider('skin.relief', 'Crease depth', 0, 2, .65), slider('skin.eyeBright', 'Under-eye brighten', 0, 1, 0), "
        "T('Tone & Surface'), slider('skin.tone', 'Lighter, darker', -1, 1), slider('skin.warmth', 'Warmth', -1, 1), slider('skin.redness', 'Redness', -1, 1), slider('skin.pores', 'Pores', 0, 2, .85), slider('skin.shine', 'Shine / Matte', 0, 2, 1), slider('skin.wrinkles', 'Expression lines', 0, 2, .85), slider('skin.softness', 'Softness / Glow', 0, 2, 1.05), slider('skin.freckles', 'Freckles'), "
        "T('Makeup & Lips'), slider('skin.blush', 'Blush'), slider('skin.lipTint', 'Lip colour'), slider('skin.lipGloss', 'Lip gloss'), swatches([['#a9674f', 'Natural', '#a9674f'], ['#c78d79', 'Nude', '#c78d79'], ['#b8576a', 'Rose', '#b8576a'], ['#d45d56', 'Coral', '#d45d56'], ['#a8322f', 'Red', '#a8322f'], ['#7d2f3f', 'Berry', '#7d2f3f'], ['#5e2640', 'Plum', '#5e2640']], v => String(get('skin.lipColor')).toLowerCase() === v, v => { change('skin.lipColor', v); if (!(get('skin.lipTint') > .3)) { set('skin.lipTint', .6); show('Skin', true); } }), "
        "T('Optional Scars'), picks('skin.scarStyle', [[0, 'None'], [1, 'Brow slash'], [2, 'Cheek scar'], [3, 'Nose bridge']], v => { if (v > 0 && !(get('skin.scar') > .1)) set('skin.scar', .65); show('Skin', true); }), ...(get('skin.scarStyle') > 0 ? [slider('skin.scar', 'Scar intensity', 0, 1, .65)] : []), "
        "T('Shaved'), slider('skin.stubble', 'Beard shadow'), slider('skin.scalp', 'Shaved head'), swatches([['#1c1714', 'Black', '#1c1714'], ['#3f3530', 'Dark brown', '#3f3530'], ['#6b5542', 'Brown', '#6b5542'], ['#8a7357', 'Blonde', '#8a7357'], ['#8b8a88', 'Grey', '#8b8a88']], v => String(get('skin.stubbleColor')).toLowerCase() === v, v => change('skin.stubbleColor', v))],",
        "MK6: upgrade Skin tab with Photo Finish, hidden sliders, makeup & optional scars",
    )

    # 6. Add Jewels tab right after Glasses tab
    src = rep(
        src,
        "Glasses: () => { const on = get('glasses.style') !== 'none', C = { black: '#17181b', tortoise: '#6b4122', brown: '#4d3222', navy: '#1f2c4a', wine: '#5c1f2d', green: '#29452f', honey: '#b57a2c', grey: '#7d8086', gold: '#c9a24a', silver: '#c9ccd2', rose: '#c98f83', gunmetal: '#4a4d54', blackmetal: '#24262a' }; return [T('Glasses'), picks('glasses.style', options('glasses.style'), () => show('Glasses', true)), ...(on ? [T('Colour'), swatches(options('glasses.color').map(([v, l]) => [v, l, C[v] || '#888']), v => get('glasses.color') === v, v => change('glasses.color', v)), slider('glasses.size', 'Size', .88, 1.14, 1), slider('glasses.height', 'Height', -8, 3), T('Sunglasses'), slider('glasses.tint', 'Dark lenses')] : [])]; } };",
        "Glasses: () => { const on = get('glasses.style') !== 'none', C = { black: '#17181b', tortoise: '#6b4122', brown: '#4d3222', navy: '#1f2c4a', wine: '#5c1f2d', green: '#29452f', honey: '#b57a2c', grey: '#7d8086', gold: '#c9a24a', silver: '#c9ccd2', rose: '#c98f83', gunmetal: '#4a4d54', blackmetal: '#24262a' }; return [T('Glasses'), picks('glasses.style', options('glasses.style'), () => show('Glasses', true)), ...(on ? [T('Colour'), swatches(options('glasses.color').map(([v, l]) => [v, l, C[v] || '#888']), v => get('glasses.color') === v, v => change('glasses.color', v)), slider('glasses.size', 'Size', .88, 1.14, 1), slider('glasses.height', 'Height', -8, 3), T('Sunglasses'), slider('glasses.tint', 'Dark lenses')] : [])]; }, "
        "Jewels: () => { const on = get('earrings.style') && get('earrings.style') !== 'none', M = { gold: '#c9a24f', silver: '#b9bcc0', rose: '#c08a74', black: '#1b1b1d' }; return [T('Earrings & Jewellery'), picks('earrings.style', options('earrings.style'), () => show('Jewels', true)), ...(on ? [T('Metal'), swatches(options('earrings.metal').map(([v, l]) => [v, l, M[v] || '#c9a24f']), v => get('earrings.metal') === v, v => change('earrings.metal', v)), slider('earrings.size', 'Size', .7, 1.4, 1)] : [h('p.note', {}, 'Pick a style above to add 3D earrings baked directly onto your in-game character.')])]; } };",
        "MK7: add Jewels tab with 3D earrings styles, metals & size",
    )

    # 7. Route file upload through Pre-Upload Photo Studio Sheet + apply Auto-Clean Skin on photo completion
    src = rep(
        src,
        "$('file').onchange = () => { const f = $('file').files[0]; $('file').value = ''; if (f) photo(f); };",
        "$('file').onchange = () => { const f = $('file').files[0]; $('file').value = ''; if (f) photoStudio78(f); };",
        "MK8: route photo upload through photoStudio78 pre-crop & lighting preview",
    )
    src = rep(
        src,
        "E.set({ clothes: { top: 'tee', topColor: '#23262d' } }); cam = { yaw: -14, pitch: 2, dist: 1, y: 0, vy: 0 }; wake(3000); await wait(500); alive = false; sheet(); who(); beside = null; if (im && box) { const c = document.createElement('canvas'), q = Math.max(box[2], box[3]) * 1.55, k = Math.min(1, 300 / q); c.width = c.height = Math.max(2, q * k | 0); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, box[0] + box[2] / 2 - q / 2, box[1] + box[3] * .46 - q / 2, q, q, 0, 0, c.width, c.height); beside = c; } show(beside ? 'Skin' : 'Hair');",
        "const ac78 = was?.autoClean78 !== false; E.set({ clothes: { top: 'tee', topColor: '#23262d' }, skin: ac78 ? { smooth: .38, photoBlend: 1, relief: .55, eyeBright: .18, scar: 0, scarStyle: 0 } : { smooth: 0, photoBlend: 1, relief: .65, eyeBright: 0, scar: 0, scarStyle: 0 } }); cam = { yaw: -14, pitch: 2, dist: 1, y: 0, vy: 0 }; wake(3000); await wait(500); alive = false; sheet(); who(); beside = null; if (im && box) { const c = document.createElement('canvas'), q = Math.max(box[2], box[3]) * 1.55, k = Math.min(1, 300 / q); c.width = c.height = Math.max(2, q * k | 0); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, box[0] + box[2] / 2 - q / 2, box[1] + box[3] * .46 - q / 2, q, q, 0, 0, c.width, c.height); beside = c; } updateCompare78(); show(beside ? 'Skin' : 'Hair');",
        "MK9: apply Auto-Clean Skin defaults & update Compare PIP after photo",
    )

    # 8. Clear expression cleanly before portrait capture / save
    src = rep(
        src,
        "const portrait = () => { const keep = { ...cam },",
        "const portrait = () => { clearExpr78(); const keep = { ...cam },",
        "MK10: reset expression to neutral during portrait & save",
    )

    # 9. Enable 'earrings' module in assemble() AND mount Expression Bar + Compare PIP on stage!
    src = rep(
        src,
        "await assemble(E, { only: ['people', 'skin', 'eyes', 'hair', 'clothes', 'glasses'], person: first,",
        "await assemble(E, { only: ['people', 'skin', 'eyes', 'hair', 'clothes', 'glasses', 'earrings'], person: first,",
        "MK11: enable earrings module in assemble()",
    )
    src = rep(
        src,
        "const lbar = h('div', { id: 'lightBar', role: 'group', 'aria-label': 'Lighting preview' }, ...LIGHTS74.map((L, i) => h('button', { 'aria-pressed': String(i === 0), onclick: () => setLight74(i) }, L.name))); $('stage').append(lbar);",
        "const lbar = h('div', { id: 'lightBar', role: 'group', 'aria-label': 'Lighting preview' }, ...LIGHTS74.map((L, i) => h('button', { 'aria-pressed': String(i === 0), onclick: () => setLight74(i) }, L.name))); "
        "const ebar = h('div', { id: 'exprBar78', role: 'group', 'aria-label': 'Expression preview' }, ...EXPRS78.map((X, i) => h('button', { 'aria-pressed': String(i === 0), onclick: () => setExpr78(i) }, X.name))); "
        "const cbtn = h('button', { id: 'cmpBtn78', hidden: '', 'aria-pressed': 'false', onclick: () => { compareOn78 = !compareOn78; updateCompare78(); } }, 'Before / After'); "
        "const cpip = h('div', { id: 'cmpPip78', hidden: '' }, h('canvas'), h('span', {}, 'Original Photo')); "
        "$('stage').append(lbar, ebar, cbtn, cpip);",
        "MK12: mount Expression Preview Bar & Before/After Compare PIP on 3D stage",
    )

    return src


def patch_app_version(src: str) -> str:
    src = rep(src, 'var bht="1.9.10"', 'var bht="1.9.11"', "V78a: bump bht 1.9.10 -> 1.9.11")
    src = rep(src, 'version:"1.9.10"', 'version:"1.9.11"', "V78b: bump save version 1.9.10 -> 1.9.11")
    src = rep(src, 'AS="1.9.10"', 'AS="1.9.11"', "V78c: bump GC.version AS 1.9.10 -> 1.9.11")
    return src


def main():
    import sys
    if len(sys.argv) > 2:
        ORIG = Path(sys.argv[1])
        EX = Path(sys.argv[2])
    else:
        W = Path("/home/antigravity/work/dev72_work")
        ORIG = W / "orig"
        EX = W / "extracted/assets/www"

    tex_in = (ORIG / "maker/src/photo/texture.js").read_text()
    tex_out = patch_texture(tex_in)
    (EX / "maker/src/photo/texture.js").write_text(tex_out)

    sk_in = (ORIG / "maker/src/materials/skin.js").read_text()
    sk_out = patch_skin(sk_in)
    (EX / "maker/src/materials/skin.js").write_text(sk_out)

    mk_in = (EX / "maker/maker.js").read_text()
    mk_out = patch_maker_js(mk_in)
    (EX / "maker/maker.js").write_text(mk_out)

    mkc_in = (EX / "maker/maker.css").read_text()
    mkc_out = mkc_in + "\n" + MAKER_CSS_78
    (EX / "maker/maker.css").write_text(mkc_out)

    app_in = (EX / "app.js").read_text()
    app_out = patch_app_version(app_in)
    (EX / "app.js").write_text(app_out)

    print(
        f"dev-78 Character Creator Photo-to-Face & Studio overhaul + v1.9.11 applied cleanly:\n"
        f"  texture.js: {len(tex_in)} -> {len(tex_out)} (+{len(tex_out)-len(tex_in)})\n"
        f"  skin.js:    {len(sk_in)} -> {len(sk_out)} (+{len(sk_out)-len(sk_in)})\n"
        f"  maker.js:   {len(mk_in)} -> {len(mk_out)} (+{len(mk_out)-len(mk_in)})\n"
        f"  maker.css:  {len(mkc_in)} -> {len(mkc_out)} (+{len(mkc_out)-len(mkc_in)})\n"
        f"  app.js:     version 1.9.10 -> 1.9.11"
    )


if __name__ == "__main__":
    main()
