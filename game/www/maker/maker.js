// "Make your character" for Run the County. The engine under src/ is Photohuman (MIT, (c) 2026 Shawn Wilkinson, see LICENSES.txt); this screen, the head for the game (src/gamehead.js, src/pack92.js) and the storage are the game's own.
const $ = i => document.getElementById(i), h = (tag, o = {}, ...kids) => { const [t, ...c] = tag.split('.'), e = document.createElement(t || 'div'); if (c.length) e.className = c.join(' '); for (const k in o) { const v = o[k]; if (v == null || v === false) continue; k.startsWith('on') ? e.addEventListener(k.slice(2), v) : k === 'style' ? Object.assign(e.style, v) : k in e && typeof v !== 'string' ? e[k] = v : e.setAttribute(k, v === true ? '' : v); } e.append(...kids.flat().filter(x => x != null && x !== false)); return e; };
const wait = ms => new Promise(r => setTimeout(r, ms)), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mb = n => (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + ' MB', Q = new URLSearchParams(location.search);
let toastT = 0; const toast = (t, ms = 3200) => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), ms); };

// ---------- the people kept on this device: the same store the game reads ----------
const db = () => new Promise((ok, no) => { const q = indexedDB.open('county-people', 1); q.onupgradeneeded = () => q.result.objectStoreNames.contains('p') || q.result.createObjectStore('p', { keyPath: 'id' }); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
const tx = async (mode, run) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction('p', mode), r = run(t.objectStore('p')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
const people = { list: [], async read() { try { this.list = (await tx('readonly', s => s.getAll())).sort((a, b) => b.made - a.made); } catch (e) { console.warn(e); this.list = []; } return this.list; }, put: p => tx('readwrite', s => s.put(p)), del: id => tx('readwrite', s => s.delete(id)) };
async function use(p, what, on) { // one main character, up to 12 in the streets
  if (what === 'street' && on && people.list.filter(x => x.use.street && x.id !== p.id).length >= 12) return toast('Twelve of your people can walk the streets at once. Take one out first.');
  if (what === 'hero' && on) for (const x of people.list) if (x.use.hero && x.id !== p.id) { x.use = { ...x.use, hero: false }; await people.put(x); } p.use = { ...p.use, [what]: on }; await people.put(p); await people.read();
}

// ---------- back to the game ----------
const from = (() => { try { return JSON.parse(sessionStorage.getItem('maker92')) || {}; } catch { return {}; } })();
const leave = (goNow = false) => { let to = '../index.html'; try { const u = new URL(from.url || to, location.href); if (u.origin === location.origin && !/\/maker\//.test(u.pathname)) to = u.href; if (from.playing || goNow || from.fresh) sessionStorage.setItem('go63', '1'); if (from.fresh) sessionStorage.setItem('fresh74', '1'); sessionStorage.removeItem('maker92'); } catch { } location.replace(to); };
$('back').onclick = () => $('sheet').hidden ? leave() : sheet.cancel?.();

// ---------- the loading screen ----------
const load = { need: 0, got: new Map(), text(t) { $('ltext').textContent = t; }, note(t) { $('lnote').textContent = t; }, bar(f) { $('lbar').style.transform = `scaleX(${clamp(f)})`; } };
const NET = self.MAKER_NET, FILES = self.MAKER_FILES?.list || {}; const counting = new Set(); let lost = null; const heard = m => { if (m?.lost) lost = m; if (m?.file) { load.got.set(m.file, m.got); for (const f of counting) f(); } }; if (NET) { NET.heard = heard; if (NET.line) NET.line.onmessage = e => heard(e.data); }
const PHOTO = Object.keys(FILES).filter(k => /^assets\/photo\/|^vendor\//.test(k));
/** Follows a download: f(share, bytes so far, bytes in all). */
function follow(names, f) { let all = 0; const base = new Map(names.map(k => [k, 0])); const tell = () => { let n = 0; for (const k of names) n += load.got.get(k) || 0; f(all ? clamp(n / all) : 1, n, all); }; NET?.has(names).then(n => { all = n; tell(); }); counting.add(tell); return () => counting.delete(tell); }
function trouble(title, text, note = '', hand = false) { $('load').classList.remove('gone'); $('load').querySelector('h2').textContent = title; load.text(text); load.note(note); load.bar(0); $('lbtns').replaceChildren(h('button.go', { onclick: () => location.reload() }, 'Try again'), hand ? byHand(ok => ok ? location.reload() : load.note('That is not the character file.')) : '', h('button.ghost', { onclick: leave }, 'Back to the game')); }
/** The character files from a file on the device, for when they cannot be downloaded. */
function byHand(done) { const f = h('input', { type: 'file', hidden: '' }); f.onchange = async () => { const x = f.files[0]; f.value = ''; if (!x) return; b.disabled = true; b.textContent = 'Reading'; let ok = false; try { ok = await NET.take(x); } catch (e) { console.warn(e); } b.disabled = false; b.textContent = 'Use a file'; done(ok); }; const b = h('button.ghost', { onclick: () => f.click() }, 'Use a file'); return h('span', {}, b, f); }
const reason = () => lost ? `${lost.lost.split('/').pop()}: ${lost.why}` : '';

// ---------- the engine and the picture ----------
let E, H, dirty = 0, cam = { yaw: -14, pitch: 2, dist: 1, y: 0, vy: 0 }, camGoal = null, lightIdx = 0, scale = 1, slow = 0, stopped = false; const canvas = $('view'), wake = (ms = 900) => { dirty = Math.max(dirty, performance.now() + ms); };
const LIGHTS74 = [{ name: 'Studio', yaw: 25, exp: 1.14 }, { name: 'Side', yaw: 88, exp: 1.16 }, { name: 'Bright', yaw: -18, exp: 1.24 }, { name: 'Dramatic', yaw: 140, exp: 1.04 }];
const TAB_CAM74 = { Sculpt:{dist:.76,y:-.016,pitch:0}, Who: { dist: 1.04, y: .015, pitch: 2 }, Hair: { dist: 1.04, y: .02, pitch: 2 }, Face: { dist: .86, y: -.01, pitch: 1 }, Skin: { dist: .84, y: -.01, pitch: 1 }, Eyes: { dist: .70, y: .025, pitch: 0 }, Glasses: { dist: .74, y: .02, pitch: 0 }, Beard: { dist: .78, y: -.055, pitch: 3 }, Jewels: { dist: .68, y: -.02, pitch: 0 } };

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
  let rot = 0, zoom = 1, bright = 0, autoClean = true, panX=0,panY=0,tilt=0,mirror=false;
  const abort=new AbortController();
  const rotate82=(angle,dx,dy)=>[dx*Math.cos(angle)-dy*Math.sin(angle),dx*Math.sin(angle)+dy*Math.cos(angle)];
  function constrain82(){
   const r=rot*Math.PI/2+tilt*Math.PI/180;
   let [x,y]=rotate82(-r,panX,panY);
   const scale=zoom/Math.min(bmp.width,bmp.height),margin=(Math.abs(Math.sin(r))+Math.abs(Math.cos(r)))/2;
   const ax=Math.max(0,bmp.width*scale/2-margin),ay=Math.max(0,bmp.height*scale/2-margin);
   [panX,panY]=rotate82(r,clamp(x,-ax,ax),clamp(y,-ay,ay));
  }
  const cv = h('canvas', { width: 320, height: 320 }), badge = h('div.phBadge78', {}, 'Analyzing lighting…');
  const zLbl = h('output', {}, '1.0×'), bLbl = h('output', {}, '0%');
  const zInp = h('input', { type: 'range', min: '1', max: '6', step: '0.01', value: '1' });
  const bInp = h('input', { type: 'range', min: '-25', max: '35', step: '1', value: '0' });

  const renderPrev = (outCv = cv, outSz = 320) => {
    outCv.width = outCv.height = outSz;
    const x = outCv.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.fillStyle = '#11151d'; x.fillRect(0, 0, outSz, outSz);
    x.save();
    x.filter = `brightness(${1 + bright / 100})`;
    constrain82();
    x.translate(outSz*(.5+panX),outSz*(.5+panY));
    x.rotate(rot*Math.PI/2+tilt*Math.PI/180);
    x.scale(mirror?-1:1,1);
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
      if (Math.min(bmp.width, bmp.height) < 320) { badge.className = 'phBadge78 warn'; badge.textContent = '⚠ Low resolution · Try a larger portrait'; }
      else if (avg < .22) { badge.className = 'phBadge78 warn'; badge.textContent = '☀ Dark photo · Nudge Brightness up or use Auto-Clean'; }
      else if (asym > .28) { badge.className = 'phBadge78 info'; badge.textContent = '◐ Side shadow detected · Try softer lighting'; }
      else { badge.className = 'phBadge78 good'; badge.textContent = '✓ Balanced lighting'; }
    }
  };
  let drag=null;
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,panX,panY]};
  cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=()=>drag=null;
  cv.onpointermove=e=>{
    if(!drag)return;
    panX=drag[2]+(e.clientX-drag[0])/cv.clientWidth;
    panY=drag[3]+(e.clientY-drag[1])/cv.clientHeight;renderPrev();
  };
  const angleOut=h('output',{},'0°'),angle=h('input',{type:'range',min:'-24',max:'24',step:'.5',value:'0','aria-label':'Straighten',oninput:()=>{
    tilt=+angle.value;angleOut.textContent=tilt+'°';
    const rad=tilt*Math.PI/180;
    zoom=Math.max(zoom,Math.abs(Math.sin(rad))+Math.abs(Math.cos(rad)));zInp.value=zoom;zLbl.textContent=zoom.toFixed(2)+'×';renderPrev();
  }});
  const flip=h('button.ghost',{'aria-pressed':'false',onclick:()=>{mirror=!mirror;flip.setAttribute('aria-pressed',String(mirror));renderPrev()}},'Mirror');
  const advice=h('p.note',{},'Drag the picture to centre your face. Keep the hairline and chin inside the frame.');
  const locate=h('button.go',{onclick:async()=>{
    locate.disabled=go.disabled=true;advice.textContent='Looking for faces on this device…';
    let D;
    try{
     const P=await import('./src/photo/person.js');D=await import('./src/photo/detect.js');
     const pic=await P.readPhoto(bmp);
     const faces=await D.findFaces(pic,{base:E.base,signal:abort.signal});
     if(!faces.length)throw Error();
     const idx=(locate.nextFace||0)%faces.length,F=faces[idx],[x,y,w,h]=F.box;
     locate.nextFace=idx+1;
     zoom=clamp(.61*Math.min(pic.width,pic.height)/Math.max(w,h),1,6);
     const s=zoom/Math.min(pic.width,pic.height);
     rot=tilt=0;angle.value=0;angleOut.textContent='0°';
     panX=(mirror?-1:1)*(pic.width/2-x-w/2)*s;panY=(pic.height/2-y-.44*h)*s;
     zInp.value=zoom;zLbl.textContent=zoom.toFixed(2)+'×';renderPrev();
     locate.textContent=faces.length>1?'Next face':'Centre face';
     const adviceText=Math.abs(F.yaw)>28||Math.abs(F.pitch)>24?'A straighter portrait will give a closer fit.':Math.min(w,h)<160?'Use a closer photo for finer detail.':'Check the crop, then create your face.';
     advice.textContent='Face '+(idx+1)+' of '+faces.length+' · '+adviceText;
    }catch{advice.textContent='Could not centre automatically. Drag and zoom or try a front-facing photo.'}
    finally{D?.release();locate.disabled=go.disabled=false}
  }},'Find my face');
  zInp.oninput = () => { zoom = +zInp.value; zLbl.textContent = zoom.toFixed(1) + '×'; renderPrev(); };
  bInp.oninput = () => { bright = +bInp.value; bLbl.textContent = (bright > 0 ? '+' : '') + bright + '%'; renderPrev(); };

  const go = h('button.go', {
    onclick: async () => {
      go.disabled = true; go.textContent = 'Preparing…';
      let outFile = file;
      if (rot || zoom !== 1 || bright || mirror || panX || panY || tilt) {
        const expSz = Math.round(Math.min(2048, Math.max(480, Math.min(bmp.width, bmp.height)/zoom)));
        const expCv = document.createElement('canvas');
        renderPrev(expCv, expSz);
        const blob = await new Promise(r => expCv.toBlob(r, 'image/jpeg', .975));
        if (blob) outFile = new File([blob], 'photo.jpg', { type: 'image/jpeg' });
      }
      bmp.close?.();
      photo(outFile, { autoClean78: autoClean });
    }
  }, 'Create 3D Face');

  const card = h('div.card.one.phStudio78', {}, h('div', {},
    h('h2', {}, 'Portrait studio'),
    h('div.phPrev78', {}, cv, h('div.phGuide78')),
    badge,advice,h('div.phTools78',{},locate,flip),
    h('div.phTools78', {},
      h('button.ghost', { type: 'button', onclick: () => { rot = (rot + 3) % 4; renderPrev(); } }, '↺ Rotate'),
      h('button.ghost', { type: 'button', onclick: () => { rot = (rot + 1) % 4; renderPrev(); } }, '↻ Rotate'),
      h('button.ghost', { type: 'button', onclick: () => { panX=panY=tilt=0;mirror=false;flip.setAttribute('aria-pressed','false');angle.value=0;angleOut.textContent='0°';rot = 0; zoom = 1; bright = 0; zInp.value = '1'; bInp.value = '0'; zLbl.textContent = '1.0×'; bLbl.textContent = '0%'; renderPrev(); } }, 'Reset')
    ),
    h('div.row', {}, h('label', {}, 'Zoom crop'), zInp, zLbl),h('div.row',{},h('label',{},'Straighten'),angle,angleOut),
    h('div.row', {}, h('label', {}, 'Brightness'), bInp, bLbl),
    toggle('Auto-Clean Skin', 'Soften fine lines and reduce under-eye shadows', autoClean, v => { autoClean = v; }),
    h('div.btns', {}, go, h('button.ghost', { onclick: () => { abort.abort();bmp.close?.(); sheet(); } }, 'Cancel'))
  ));
  sheet(card, () => { abort.abort();bmp.close?.(); sheet(); });
  renderPrev();
}

function setLight74(i) { lightIdx = i; const L = LIGHTS74[i] || LIGHTS74[0]; if (E) { E.params.exposure = L.exp; if (E.env) E.env.yaw = L.yaw * Math.PI / 180; E.reset = true; } const bar = $('lightBar'); if (bar) [...bar.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); wake(1600); }
function size() { const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.75), w = Math.max(2, Math.round(r.width * d)), q = Math.max(2, Math.round(r.height * d)); if (canvas.width !== w || canvas.height !== q) { canvas.width = w; canvas.height = q; E.reset = true; wake(); } }
const eyeY = () => { const y = H.eyes; return y ? (y[0][1] + y[1][1]) / 2 : 1.6; }, TALL = { afro: .05, curls: .035, highpony: .04, bun: .03 };
function aim() { const r = canvas.width / canvas.height, fit = Math.max(1, .78 / r), up = (TALL[E.params.hair?.style] || 0), C = E.camera; C.target = [0, eyeY() - .045 + up * .4 + cam.y, .02]; C.yaw = cam.yaw; C.pitch = cam.pitch; C.fov = 23; C.dist = (1.02 + up * 1.5) * cam.dist * fit; }
let last = 0; function loop(now) {
  if (stopped) return; requestAnimationFrame(loop); if (document.hidden || E.taken || !$('load').classList.contains('gone') && last) { last = now; if (document.hidden || E.taken) return; } if (E.gl.isContextLost()) { stopped = true; return trouble('The picture stopped', 'The graphics chip ran out of memory. Everything you saved is safe.'); }
  if (camGoal) { let left = 0; for (const k of ['dist', 'y', 'pitch']) { const d = camGoal[k] - cam[k]; if (Math.abs(d) > .002) { cam[k] += d * .16; left = 1; } else cam[k] = camGoal[k]; } if (left) wake(300); else camGoal = null; }
  if (Math.abs(cam.vy) > .05) { cam.yaw += cam.vy; cam.vy *= .92; wake(300); } tickExpr78(); pad(now); if (loop.fitting82) { last = 0; return; } const work = E.hair?.busy; $('busy').hidden = !work || !$('busy').dataset.on && now - (loop.since ||= now) < 500; if (!work) loop.since = 0; else { wake(500); $('busy').lastChild.textContent = 'Growing the hair'; } if (now > dirty) { last = 0; return; }
  const dt = last ? Math.min(.1, (now - last) / 1000) : 1 / 60; if (last) { slow = slow * .9 + (now - last) * .1; if (slow > 42 && scale > .5) { scale = Math.max(.5, scale - .1); slow = 30; } else if (slow < 20 && scale < 1) { scale = Math.min(1, scale + .02); } E.params.scale = scale; } last = now; size(); aim(); try { E.render(dt); } catch (e) { console.warn(e); if (++loop.bad > 20) { stopped = true; trouble('The picture stopped', String(e.message || e)); } }
} loop.bad = 0;
{ const at = new Map(); let gap = 0; const up = e => { at.delete(e.pointerId); gap = 0; }; canvas.addEventListener('pointerdown', e => { at.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); cam.vy = 0; camGoal = null; }); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointermove', e => { const p = at.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; at.set(e.pointerId, [e.clientX, e.clientY]); if (at.size === 1) { cam.yaw -= dx * .38; cam.vy = -dx * .1; cam.pitch = clamp(cam.pitch + dy * .22, -22, 40); } else { const [a, b] = [...at.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) cam.dist = clamp(cam.dist * gap / d, .45, 1.9); gap = d; } wake(); });
  canvas.addEventListener('wheel', e => { e.preventDefault(); camGoal = null; cam.dist = clamp(cam.dist * Math.exp(e.deltaY * .001), .45, 1.9); wake(); }, { passive: false }); addEventListener('resize', () => wake()); }

// ---------- changing somebody ----------
const deep = (o, k) => k.split('.').reduce((a, x) => a?.[x], o), get = k => k.startsWith('face:') ? H.sliders.face[k.slice(5)] : deep(E.params, k);
function set(k, v) { if (k.startsWith('face:')) H.setFace(k.slice(5), v); else { const p = {}, L = k.split('.'); let o = p; L.forEach((x, i) => { o = o[x] = i === L.length - 1 ? v : {}; }); E.set(p); } wake(1200); }
const PARTS = ['hair', 'beard', 'brows', 'lashes', 'eyes', 'skin', 'glasses', 'earrings'], state = () => { const p = {}; for (const g of PARTS) p[g] = structuredClone(E.params[g] || {}); return { p, face: { ...H.sliders.face } }; };
const past = []; let step = null; const mark = k => { const now = performance.now(); if (k && step?.k === k && now - step.t < 900) { step.t = now; return; } step = { k, t: now }; past.push(state()); if (past.length > 60) past.shift(); $('undo').disabled = false; };
const put = s => { E.set(structuredClone(s.p)); for (const n in s.face) if (H.sliders.face[n] !== s.face[n]) H.setFace(n, s.face[n]); wake(1500); }; $('undo').onclick = () => { const s = past.pop(); if (s) put(s); $('undo').disabled = !past.length; step = null; show(tab); };
const change = (k, v) => { mark(k); set(k, v); };

let now = { name: '', body: null, id: null }; // who is being made
const who = () => { const c = E.people.current, e = E.people.find?.(c?.id) || c; $('who').replaceChildren(now.name || e?.name || 'Somebody', h('small', {}, now.id ? 'One of yours' : c?.local ? 'From your photo' : 'Change anything you like, or use a photo of yourself')); };
async function bring(id, s, own) { $('busy').hidden = false; $('busy').dataset.on = '1'; $('busy').lastChild.textContent = 'Coming in'; try { await E.people.load(id); if (E.params.clothes) E.set({ clothes: { top: 'tee', topColor: '#23262d' } }); if (s) put(s); now = own || { name: '', body: null, id: null }; past.length = 0; $('undo').disabled = true; cam.vy = 0; who(); wake(2500); } catch (e) { console.warn(e); toast('That face could not be loaded. Check the internet, then try again.'); } finally { delete $('busy').dataset.on; $('busy').hidden = true; } }

// ---------- the panel ----------
const TABS = ['Who', 'Face', 'Sculpt', 'Skin', 'Hair', 'Beard', 'Eyes', 'Glasses', 'Jewels']; let tab = 'Who', beside = null; // the face in the photo, shown until the skin is right

import {details82} from './src/core/sculpt82.js';
const FACE = { Head: { masculine: ['Softer', 'Stronger'], faceWidth: 'Width', faceLength: 'Length', foreheadHeight: 'Forehead', foreheadSlope:'Forehead angle', cheekbones: 'Cheekbones', cheeks: 'Cheeks' }, Nose: { noseLength: 'Length', noseWidth: 'Width', noseBridge: 'Bridge', noseTip: 'Tip', noseTurn: 'Turned up' }, Mouth: { mouthWidth: 'Width', upperLip: 'Upper lip', lowerLip: 'Lower lip', lipForward:'Lip projection' }, 'Jaw and chin': { jawWidth: 'Jaw', chinHeight: 'Chin height', chinWidth: 'Chin width', chinForward: 'Chin forward' }, 'Eyes and brow': { eyeSize: 'Eye size', eyeSpacing: 'Eye spacing', eyeTilt: 'Eye tilt', browHeight: 'Brow height', browRidge: 'Brow ridge' }, Ears: { earSize: 'Size', earAngle: 'Stick out' } };
const zones82={'Bone structure':['templeWidth','malar','hollow','jawAngle','chinRound','chinCleft'],'Nose detail':['noseRoot','ala','noseShift'],'Lip detail':['philtrum','lipBow','mouthCorners','smileBias'],'Brow and ear':['browTail','earLobe']};
const view82=()=>h('div.set.views82',{},...['Front','¾','Profile','Back'].map((v,i)=>h('button.pick',{onclick:()=>{camGoal=null;cam.yaw=[0,-38,-90,180][i];cam.vy=cam.pitch=0;wake(700)}},v)));
const slider = (k, label, a = 0, b = 1, d = 0) => { const v0 = Number(get(k) ?? d), out = h('output', {}, ''), i = h('input', { type: 'range', min: String(a), max: String(b), step: String((b - a) / (k.startsWith('face:')?200:100)), 'aria-label': label }), tell = () => { const f = (i.value - a) / (b - a); i.style.setProperty('--f', f * 100 + '%'); out.textContent = a < 0 ? Math.round((f - .5) * 200) : Math.round(f * 100); }; i.value = v0; i.oninput = () => { change(k, +i.value); tell(); }; tell(); const reset=h('button.val82',{title:'Reset '+label,'aria-label':'Reset '+label,onclick:()=>{i.value=deep(E.defaults,k)??d;i.oninput()}},out);
 return h('div.row', {}, h('label', {}, label),i,reset); };
const picks = (k, list, after) => { const el = h('div.set', { role: 'group' }), draw = () => el.replaceChildren(...list.map(([v, l]) => h('button.pick', { 'aria-pressed': String(get(k) === v), onclick: () => { change(k, v); after?.(v); draw(); } }, l))); draw(); return el; };
const swatches = (list, is, run) => { const el = h('div.set', { role: 'group' }), draw = () => el.replaceChildren(...list.map(([v, l, c]) => h('button.sw', { 'aria-label': l, title: l, style: { background: c }, 'aria-pressed': String(is(v)), onclick: () => { run(v); draw(); } }))); draw(); return el; };
const options = k => (E.controls.find(c => c.key === k && c.type === 'choice')?.options || []).map(o => [o.value, o.label]), T = t => h('h3', {}, t), answers = k => { const c = E.controls.find(c => c.key === k); return !c || !c.when || c.when(); };
const TONES = [['Black', .97, .1, 0, '#15110f'], ['Dark brown', .84, .15, 0, '#35231a'], ['Brown', .66, .2, 0, '#5b3b26'], ['Light brown', .5, .2, 0, '#83593a'], ['Auburn', .55, .75, 0, '#7a3018'], ['Ginger', .33, 1, 0, '#b4561f'], ['Dark blonde', .36, .15, 0, '#a5804f'], ['Blonde', .2, .08, 0, '#d1b07a'], ['Grey', .6, .1, .6, '#8b8781'], ['White', .4, 0, .97, '#e2dfd8']], DYE = [['#2f6df0', 'Blue'], ['#13a06f', 'Green'], ['#e0398c', 'Pink'], ['#7a35c9', 'Purple'], ['#d0202c', 'Red'], ['#e9e4d6', 'Platinum']];
const near = (a, b) => Math.abs((a || 0) - b) < .02;
const BUILD = {
  Who() {
    const ps = E.people.list.filter(p => !p.local), cells = ps.map(p => h('button', { 'aria-pressed': String(E.people.current?.id === p.id && !now.id), style: { backgroundImage: `url(thumbs/${p.id}.jpg)` }, onclick: async () => { await bring(p.id); show('Who'); } }, h('span', {}, p.name)));
    const mine = people.list.map(p => { const pic = h('i'); if (p.thumb) pic.style.backgroundImage = `url(${thumb(p)})`; return h('article', {}, pic, h('div', {}, h('b', {}, p.name), h('em', {}, [p.use.hero && 'Main character', p.use.street && 'In the streets'].filter(Boolean).join(' · ') || 'Not in the game right now')), h('div', {}, h('button', { onclick: () => card(p) }, 'Use'), h('button', { onclick: () => edit(p) }, 'Edit'), h('button.del', { 'aria-label': 'Delete ' + p.name, onclick: () => remove(p) }, 'Delete'))); });
    const hero = people.list.find(p => p.use.hero);
    return [h('div.big', {}, h('button.main', { onclick: pickPhoto }, 'Use my photo', h('small', {}, 'Your own face in the game')), h('button', { onclick: async () => { const id = E.people.random(); if (id) await bring(id); shuffle(); show('Who'); } }, 'Surprise me', h('small', {}, 'Somebody new every time'))),
      h('p.note', {}, 'Use a photo of yourself, or of an adult who said yes. It stays on this device.'), ...(mine.length ? [T('Yours'), h('div.mine', {}, mine), hero && h('button.ghost', { style: { marginTop: '10px' }, onclick: async () => { await use(hero, 'hero', false); toast('The original main character is back.'); show('Who'); } }, 'Play as the original')] : []), T('Start from a face'), h('div.faces', {}, cells)];
  },
  Sculpt: () => [view82(),h('p.note',{},'Tap a value to reset it. Use the right stick to inspect both sides.'),
    ...Object.entries(zones82).flatMap(([name,keys])=>[T(name),...keys.map(k=>slider('face:'+k,details82[k],-1,1))]),
    h('button.ghost',{onclick:()=>{mark();for(const k in details82)H.setFace(k,0);wake();show('Sculpt',true)}},'Reset detail only')],
  Face: () => [view82(),T('Quick presets'), h('div.archBar78', {}, ...ARCHETYPES78.map(([lbl, vals]) => h('button', { type: 'button', onclick: () => applyArchetype78(vals) }, lbl))), ...Object.entries(FACE).flatMap(([t, o]) => [T(t), ...Object.entries(o).filter(([n]) => n in H.sliders.face).map(([n, l]) => slider('face:' + n, Array.isArray(l) ? 'Soft to strong' : l, -1, 1))])],
  Skin: () => [...(beside ? [h('div.beside', {}, beside, h('div', {}, h('b', {}, 'Photo Finish Studio'), h('p.note', {}, 'Use Smoothness, Photo Strength & Crease Depth below to dial in a clean, natural look.'), h('button.go', { onclick: () => { beside = null; updateCompare78(); show('Hair'); } }, 'Looks like me')))] : []), T('Photo Finish'), slider('skin.smooth', 'Skin smoothness', 0, 1, 0), slider('skin.photoBlend', 'Photo strength', 0, 1, 1), slider('skin.relief', 'Crease depth', 0, 2, .65), slider('skin.eyeBright', 'Under-eye brighten', 0, 1, 0), T('Tone & Surface'), slider('skin.tone', 'Lighter, darker', -1, 1), slider('skin.warmth', 'Warmth', -1, 1), slider('skin.redness', 'Redness', -1, 1), slider('skin.pores', 'Pores', 0, 2, .85), slider('skin.shine', 'Shine / Matte', 0, 2, 1), slider('skin.wrinkles', 'Expression lines', 0, 2, .85), slider('skin.softness', 'Softness / Glow', 0, 2, 1.05), slider('skin.freckles', 'Freckles'), T('Makeup & Lips'), slider('skin.blush', 'Blush'), slider('skin.lipTint', 'Lip colour'), slider('skin.lipGloss', 'Lip gloss'), swatches([['#a9674f', 'Natural', '#a9674f'], ['#c78d79', 'Nude', '#c78d79'], ['#b8576a', 'Rose', '#b8576a'], ['#d45d56', 'Coral', '#d45d56'], ['#a8322f', 'Red', '#a8322f'], ['#7d2f3f', 'Berry', '#7d2f3f'], ['#5e2640', 'Plum', '#5e2640']], v => String(get('skin.lipColor')).toLowerCase() === v, v => { change('skin.lipColor', v); if (!(get('skin.lipTint') > .3)) { set('skin.lipTint', .6); show('Skin', true); } }), T('Optional Scars'), picks('skin.scarStyle', [[0, 'None'], [1, 'Brow slash'], [2, 'Cheek scar'], [3, 'Nose bridge']], v => { if (v > 0 && !(get('skin.scar') > .1)) set('skin.scar', .65); show('Skin', true); }), ...(get('skin.scarStyle') > 0 ? [slider('skin.scar', 'Scar intensity', 0, 1, .65)] : []), T('Shaved'), slider('skin.stubble', 'Beard shadow'), slider('skin.scalp', 'Shaved head'), swatches([['#1c1714', 'Black', '#1c1714'], ['#3f3530', 'Dark brown', '#3f3530'], ['#6b5542', 'Brown', '#6b5542'], ['#8a7357', 'Blonde', '#8a7357'], ['#8b8a88', 'Grey', '#8b8a88']], v => String(get('skin.stubbleColor')).toLowerCase() === v, v => change('skin.stubbleColor', v))],
  Hair: () => { const st = get('hair.style'), bald = st === 'bald', S = [['hair.length', 'Length', .4, 1.6, 1], ['hair.volume', 'Volume', 0, 1], ['hair.curl', 'Curl', 0, 1], ['hair.part', 'Parting', -1, 1], ['hair.fade', 'Fade', 0, 1], ['hair.hairline', 'Hairline', 0, 1], ['hair.density', 'Thickness', .3, 1.2, 1], ['hair.thinning', 'Thinning', 0, 1],['hair.frizz','Frizz',0,1,.5],['hair.clump','Clumping',0,1,.5],['hair.temples','Temple line',0,1.5,0],['hair.peak','Widow’s peak'],['hair.ears','Tuck behind ears'],['hair.tie','Tie height',-1,1],['hair.variation','Colour variation',0,1,.2],['hair.grey','Silver strands'],['hair.dyeAmount','Dye strength']].filter(s => answers(s[0]));
    const cuts=options('hair.style'),loc=v=>/^(starter|locBob|loc|micro|chunk|rope|twist|box)82$/.test(v);
    const group=items=>picks('hair.style',items,()=>show('Hair',true));
    return [view82(),T('Locs, twists & braids'),group(cuts.filter(([v])=>loc(v)||v==='braids')),
    ...(loc(st)?[T('Sections'),slider('hair.locCount82','Section count',0,1,.5),slider('hair.locWidth82','Strand width',0,1,.5),slider('hair.locTwist82','Twist tightness',0,1,.5),...(st==='box82'?[]:[slider('hair.locEnds82','Tip taper',0,1,.5)])]:[]),
    T('Cuts & texture'),group(cuts.filter(([v])=>!loc(v)&&v!=='braids')),T('Colour'), swatches(TONES.map(t => [t[0], t[0], t[4]]), n => { const t = TONES.find(t => t[0] === n); return !(get('hair.dyeAmount') > .1) && near(get('hair.melanin'), t[1]) && near(get('hair.redness'), t[2]) && near(get('hair.grey'), t[3]); }, n => { const t = TONES.find(t => t[0] === n); mark('tone'); set('hair.melanin', t[1]); set('hair.redness', t[2]); set('hair.grey', t[3]); set('hair.dyeAmount', 0); show('Hair', true); }), swatches(DYE.map(([c, l]) => [c, l, c]), v => get('hair.dyeAmount') > .1 && String(get('hair.dye')).toLowerCase() === v, v => { mark('dye'); set('hair.dye', v); set('hair.dyeAmount', .85); show('Hair', true); }), ...(bald ? [] : [T('Shape'), ...S.map(s => slider(...s))])]; },
  Beard: () => [T('Beard'), picks('beard.style', options('beard.style'), () => show('Beard', true)), ...(get('beard.style') === 'none' ? [] : [slider('beard.length', 'Length', .4, 2, 1), slider('beard.density', 'Thickness', .2, 1.5, 1), slider('beard.patchy', 'Patchy'), slider('beard.grey', 'Grey'), slider('beard.shade', 'Lighter, darker', -1, 1),slider('beard.frizz','Texture',0,1,.5),slider('beard.curl','Curl',0,1,.5),
 ...['moustache','cheek','chin','jaw'].flatMap(z=>[T(z),slider('beard.'+z+'Density','Density',0,2,1),slider('beard.'+z+'Length','Length',0,2,1),slider('beard.'+z+'Grey','Grey',0,1,0)])]), T('Eyebrows'), slider('brows.density', 'Thickness', 0, 1.5), slider('brows.thickness', 'Height', .2, 1), slider('brows.arch', 'Arch', -1, 1), slider('brows.height', 'Position', -1, 1), slider('brows.shade', 'Lighter, darker', -1, 1)],
  Eyes: () => { const C = { darkbrown: '#2e1a10', brown: '#5a3218', amber: '#a5671f', hazel: '#7b6a35', green: '#5d7d4a', blue: '#4f86b8', greyblue: '#7f97a8', grey: '#8d9396' }; return [T('Colour'), swatches(options('eyes.color').map(([v, l]) => [v, l, C[v] || '#888']), v => get('eyes.color') === v, v => change('eyes.color', v)), T('Shape'), slider('eyes.irisSize', 'Iris size', .88, 1.14, 1), slider('eyes.lids', 'Open, sleepy', -.4, .5), slider('eyes.redness', 'Red eyes'), T('Lashes'), slider('lashes.length', 'Length', 0, 1.5, .6), slider('lashes.density', 'Thickness', 0, 1.5, .7)]; },
  Glasses: () => { const on = get('glasses.style') !== 'none', C = { black: '#17181b', tortoise: '#6b4122', brown: '#4d3222', navy: '#1f2c4a', wine: '#5c1f2d', green: '#29452f', honey: '#b57a2c', grey: '#7d8086', gold: '#c9a24a', silver: '#c9ccd2', rose: '#c98f83', gunmetal: '#4a4d54', blackmetal: '#24262a' }; return [T('Glasses'), picks('glasses.style', options('glasses.style'), () => show('Glasses', true)), ...(on ? [T('Colour'), swatches(options('glasses.color').map(([v, l]) => [v, l, C[v] || '#888']), v => get('glasses.color') === v, v => change('glasses.color', v)), slider('glasses.size', 'Size', .88, 1.14, 1), slider('glasses.height', 'Height', -8, 3), T('Sunglasses'), slider('glasses.tint', 'Dark lenses')] : [])]; }, Jewels: () => { const on = get('earrings.style') && get('earrings.style') !== 'none', M = { gold: '#c9a24f', silver: '#b9bcc0', rose: '#c08a74', black: '#1b1b1d' }; return [T('Earrings & Jewellery'), picks('earrings.style', options('earrings.style'), () => show('Jewels', true)), ...(on ? [T('Metal'), swatches(options('earrings.metal').map(([v, l]) => [v, l, M[v] || '#c9a24f']), v => get('earrings.metal') === v, v => change('earrings.metal', v)), slider('earrings.size', 'Size', .7, 1.4, 1)] : [h('p.note', {}, 'Pick a style above to add 3D earrings baked directly onto your in-game character.')])]; } };
function show(t, keep) { const prevTab = tab; tab = t; if (!keep && prevTab !== t && TAB_CAM74[t]) { camGoal = { ...TAB_CAM74[t] }; wake(1200); } const y = $('body').scrollTop; for (const b of $('tabs').children) { const on = b.textContent === t; b.setAttribute('aria-selected', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } const f = document.activeElement, name = f?.closest('#body') && f.textContent; $('body').replaceChildren(...BUILD[t]().flat().filter(Boolean)); $('body').scrollTop = keep ? y : 0; if (keep && name) [...$('body').querySelectorAll('button')].find(b => b.textContent === name)?.focus({ preventScroll: true }); }
function shuffle() { const r = (a = .35) => (Math.random() * 2 - 1) * a; past.length = 0; for (const o of Object.values(FACE)) for (const n in o) if (n in H.sliders.face && Math.random() < .55) H.setFace(n, clamp(H.sliders.face[n] + r(n === 'masculine' ? .12 : .4), -1, 1)); wake(2000); }
const thumbs = new Map(), thumb = p => { let u = thumbs.get(p.id); if (!u) thumbs.set(p.id, u = URL.createObjectURL(p.thumb)); return u; };
async function edit(p) { const id = p.edit?.person; if (!id || !E.people.find(id)) return toast('This face can be used, but not changed any more: the photo version is no longer on this device.', 5000); await bring(id, p.edit.look, { name: p.name, body: p.body, id: p.id }); show('Face'); }
function remove(p) { sheet(h('div.card.one', {}, h('div', {}, h('h2', {}, 'Delete ' + p.name + '?'), h('p.note', {}, 'This face goes from this device for good.'), h('div.btns', {}, h('button.go', { onclick: async () => { await people.del(p.id); if (p.edit?.local && E.people.find(p.edit.person)) await E.people.remove(p.edit.person).catch(() => { }); thumbs.delete(p.id); if (now.id === p.id) now.id = null; await people.read(); sheet(); show('Who'); toast('Deleted.'); } }, 'Delete'), h('button.ghost', { onclick: () => sheet() }, 'Keep'))))); }

// ---------- a sheet over everything ----------
function sheet(el, cancel) { const s = $('sheet'); sheet.cancel = el ? cancel || (() => sheet()) : null; s.replaceChildren(...(el ? [el] : [])); s.hidden = !el; $('app').inert = !!el; if (el) (el.querySelector('.go') || el.querySelector('button'))?.focus({ preventScroll: true }); wake(); }
const toggle = (title, text, v, run) => { const b = h('button.sw2', { 'aria-pressed': String(v), onclick: async () => { const n = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', n); if (await run(n) === false) b.setAttribute('aria-pressed', !n); } }, h('span', {}, h('b', {}, title), h('small', {}, text)), h('i')); return b; };
const bodies = (v, run) => { const el = h('div.set'), draw = () => el.replaceChildren(...[['m', 'Man'], ['f', 'Woman']].map(([k, l]) => h('button.pick', { 'aria-pressed': String(v === k), onclick: () => { v = k; run(k); draw(); } }, l))); draw(); return el; };
function card(p) { sheet(h('div.card.one', {}, h('div', {}, h('h2', {}, p.name), toggle('Main character', 'You play as this person', !!p.use.hero, v => use(p, 'hero', v)), toggle('In the streets', 'Walks about town with everybody else', !!p.use.street, async v => { await use(p, 'street', v); return !!p.use.street === v; }), h('div.btns', {}, h('button.go', { onclick: () => { sheet(); show('Who'); } }, 'Done'), h('button.ghost', { onclick: () => leave(true) }, 'Play now'))))); }

// ---------- a photo ----------
const STEPS = [['read', 'Reading the photo'], ['find', 'Finding the face'], ['shape', 'Fitting the head'], ['skin', 'Taking the skin'], ['hair', 'Matching the hair']], SAY = { unreadable: ['This file would not open', 'Use a JPEG or PNG photo.'], 'no-face': ['No face found', 'Use a photo with the whole face, from the front, in even light.'], 'too-small': ['The face is too small', 'Use a photo taken from closer.'], 'too-turned': ['The face is turned too far', 'Look towards the camera, with both eyes showing.'], covered: ['Part of the face is covered', 'Sunglasses, a mask, a hand or hair hide its shape. Use a photo with the face in the clear.'], 'cut-off': ['Part of the face is outside the picture', 'Use a photo that shows the whole head with some room around it.'], memory: ['This device ran out of memory', 'Close other apps, then try again.'], model: ['The face reader did not load', 'Check the internet, then try again. It is only needed the first time.'] };
async function pickPhoto() {
  const more = NET ? await NET.has(PHOTO) : 0; const go = () => $('file').click(); if (location.hostname==='appassets.androidplatform.net'||more < 1e6) return go();
  sheet(h('div.card.one', {}, h('div', {}, h('h2', {}, 'Your face in the game'), h('p.note', {}, `Preparing the on-device face reader · ${mb(more)}. After that it works without internet. Your photo never leaves this device.`), h('p.note', {}, 'Best photo: from the front, whole head in the picture, even light, no sunglasses or hat.'), h('div.btns', {}, h('button.go', { onclick: () => { sheet(); go(); } }, 'Choose a photo'), h('button.ghost', { onclick: () => sheet() }, 'Not now')))));
}
$('file').onchange = () => { const f = $('file').files[0]; $('file').value = ''; if (f) photoStudio78(f); };
async function photo(file, was) {
  const ctl = new AbortController(), run = { body: was?.body ?? null }, cv = h('canvas'), shot = h('div.shot', {}, cv), title = h('h2', {}, 'Reading the photo'), text = h('p.note', {}, 'The photo stays on this device.'), list = h('ol', {}, STEPS.map(([, l]) => h('li', {}, l))), bar = h('i'), small = h('small.note', {}, ''), btns = h('div.btns', {}, h('button.ghost', { onclick: () => stop() }, 'Cancel'));
  const pick = h('div', {}, h('p.note', { style: { margin: '10px 0 6px' } }, 'Body in the game'), bodies(run.body, v => { run.body = v; })), stop = () => { ctl.abort(); sheet(); }; sheet(h('div.card', {}, shot, h('div', {}, title, text, list, h('div.bar', {}, bar), small, pick, btns)), stop);
  let im = null, box = null, dots = null, t0 = performance.now(); const draw = () => { const r = shot.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), W = cv.width = Math.max(2, r.width * d | 0), G = cv.height = Math.max(2, r.height * d | 0), x = cv.getContext('2d'); if (!im) return; let s = Math.min(W / im.width, G / im.height), cx = im.width / 2, cy = im.height / 2; if (box) { const k = clamp((performance.now() - t0) / 700), z = k * k * (3 - 2 * k), s2 = Math.min(W / (box[2] * 2.1), G / (box[3] * 2.1)); s += (Math.max(s, s2) - s) * z; cx += (box[0] + box[2] / 2 - cx) * z; cy += (box[1] + box[3] / 2 - cy) * z; }
    draw.at = (a, b) => [(W / 2 + (a - cx) * s) / d, (G / 2 + (b - cy) * s) / d, s / d]; x.imageSmoothingQuality = 'high'; x.drawImage(im, W / 2 - cx * s, G / 2 - cy * s, im.width * s, im.height * s); if (dots) { x.fillStyle = '#b1ff00'; const n = dots.length / 2, on = clamp((performance.now() - dots.t) / 1400) * n; for (let i = 0; i < on; i++) { x.beginPath(); x.arc(W / 2 + (dots[i * 2] - cx) * s, G / 2 + (dots[i * 2 + 1] - cy) * s, 1.25 * d, 0, 7); x.fill(); } } };
  let alive = true; (function tick() { if (!alive) return; requestAnimationFrame(tick); draw(); })(); createImageBitmap(file, { imageOrientation: 'from-image' }).then(b => { im ||= b; }, () => { });
  const on = (name, info = {}) => { loop.fitting82 = ['read','find','shape','skin'].includes(name); let i = STEPS.findIndex(s => s[0] === name); if (name === 'done') i = STEPS.length; const { photo: ph, face, points, fit, fraction = 0 } = info; if (ph && !run.photo) { run.photo = ph; const c = document.createElement('canvas'); c.width = ph.width; c.height = ph.height; c.getContext('2d').putImageData(ph.data instanceof ImageData ? ph.data : new ImageData(new Uint8ClampedArray(ph.data.buffer, ph.data.byteOffset, ph.data.length), ph.width, ph.height), 0, 0); im = c; } if (face?.box && !box) { box = face.box; t0 = performance.now(); } const seen = points || face?.points?.p || face?.points || fit?.lm2d; if (!dots && seen?.length > 200) { dots = Float32Array.from(seen); dots.t = performance.now(); } if (i >= 0) { title.textContent = STEPS[i]?.[1] || 'Nearly there'; [...list.children].forEach((l, k) => { l.className = k < i ? 'past' : k === i ? 'now' : ''; }); bar.style.transform = `scaleX(${clamp((i + clamp(fraction)) / STEPS.length)})`; } };
  const off = PHOTO.length ? follow(PHOTO, (f, n, all) => { small.textContent = all > 1e6 && f < 1 ? `Face reader: ${mb(n)} of ${mb(all)}` : ''; }) : () => { };
  const choose = async (found, ph) => { if (found.length < 2) return 0; on('find', { photo: ph }); title.textContent = 'Which one is it?'; text.textContent = `There are ${found.length} faces in this photo. Tap one.`; await wait(60); return new Promise((ok, no) => { const bs = found.map((f, i) => h('button', { 'aria-label': 'Face ' + (i + 1), onclick: () => { bs.forEach(b => b.remove()); text.textContent = 'The photo stays on this device.'; ok(i); } })); shot.append(...bs); draw(); bs.forEach((b, i) => { const [x, y, w, q] = found[i].box, [a, c, s] = draw.at(x, y); Object.assign(b.style, { left: a + 'px', top: c + 'px', width: w * s + 'px', height: q * s + 'px' }); }); bs[0].focus(); ctl.signal.addEventListener('abort', () => no(Object.assign(new Error('cancelled'), { code: 'cancelled' }))); }); };
  const before = { id: E.people.current?.id, s: state(), now };
  try { await E.people.fromPhoto(file, { signal: ctl.signal, figure: () => run.body === 'f' ? -1 : run.body === 'm' ? 1 : 0, onStep: on, choose }); if (ctl.signal.aborted) throw Object.assign(new Error('cancelled'), { code: 'cancelled' }); on('done'); now = { name: '', body: run.body, id: null }; past.length = 0; const ac78 = was?.autoClean78 !== false; E.set({ clothes: { top: 'tee', topColor: '#23262d' }, skin: ac78 ? { smooth: .20, photoBlend: 1, relief: .64, eyeBright: .10, scar: 0, scarStyle: 0 } : { smooth: 0, photoBlend: 1, relief: .65, eyeBright: 0, scar: 0, scarStyle: 0 } }); cam = { yaw: -14, pitch: 2, dist: 1, y: 0, vy: 0 }; wake(3000); await wait(500); alive = false; sheet(); who(); beside = null; if (im && box) { const c = document.createElement('canvas'), q = Math.max(box[2], box[3]) * 1.55, k = Math.min(1, 300 / q); c.width = c.height = Math.max(2, q * k | 0); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, box[0] + box[2] / 2 - q / 2, box[1] + box[3] * .46 - q / 2, q, q, 0, 0, c.width, c.height); beside = c; } updateCompare78(); show(beside ? 'Skin' : 'Hair'); toast(beside ? 'That is you. First compare the skin with your photo.' : 'That is you. Change anything you like, then save.', 4500); }
  catch (e) { alive = false; if (e?.code === 'cancelled' || ctl.signal.aborted) { if (E.people.current?.id !== before.id) await bring(before.id, before.s, before.now); return; } console.warn(e); if (E.people.current?.id !== before.id) await bring(before.id, before.s, before.now); const [t, x] = SAY[e?.code] || ['This photo did not work', 'Try once more, or use another photo.']; alive = true; (function tick() { if (!alive) return; requestAnimationFrame(tick); draw(); })(); title.textContent = t; text.textContent = e?.code === 'model' && reason() ? `${x} (${reason()})` : x; list.remove(); bar.parentNode.remove(); pick.remove(); small.remove(); const shut = () => { alive = false; sheet(); }; sheet.cancel = shut; btns.replaceChildren(h('button.go', { onclick: () => { shut(); $('file').click(); } }, 'Another photo'), h('button.ghost', { onclick: () => { shut(); photo(file, run); } }, 'Try again'), e?.code === 'model' && NET?.take ? byHand(ok => { if (ok) { shut(); photo(file, run); } else text.textContent = 'That is not the character file.'; }) : '', h('button.ghost', { onclick: shut }, 'Close')); btns.firstChild.focus(); }
  finally { loop.fitting82 = false; wake(900); off(); }
}

// ---------- saving: a head for the game ----------
const WOMEN = new Set(['ingrid', 'mei', 'rosa', 'ellen', 'anjali', 'clara', 'helen', 'ruth', 'freya']);
const portrait = () => { clearExpr78(); const keep = { ...cam }, kExp = E.params.exposure, kYaw = E.env?.yaw; E.params.exposure = 1.14; if (E.env) E.env.yaw = 25 * Math.PI / 180; Object.assign(cam, { yaw: -12, pitch: 2, dist: .88, y: 0 }); size(); aim(); for (let i = 0; i < 12; i++) E.render(i ? 1e-3 : 1 / 60); const w = canvas.width, q = canvas.height, s = Math.min(w, q), c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(canvas, (w - s) / 2, (q - s) / 2, s, s, 0, 0, 256, 256); E.params.exposure = kExp; if (E.env && kYaw != null) E.env.yaw = kYaw; Object.assign(cam, keep); wake(); return new Promise(r => c.toBlob(r, 'image/jpeg', .90)); };

// dev-77 inline voiced name picker helper inside Character Maker
let _nmMeta77 = null, _nmBuf77 = null, _nmCtx77 = null;
async function loadNames77() {
  if (_nmMeta77) return _nmMeta77;
  try { const r = await fetch('../audio/names77.json'); if (r.ok) _nmMeta77 = await r.json(); } catch {}
  return _nmMeta77;
}
async function previewName77(nm) {
  const m = await loadNames77(); if (!m) return;
  const low = String(nm || '').trim().toLowerCase();
  const row = m.n.find(r => r[0].toLowerCase() === low) || m.n.find(r => r[0].toLowerCase() === low.split(/\s+/)[0]) || m.n.find(r => r[0] === 'Cal');
  if (!row) return;
  if (!_nmCtx77) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) _nmCtx77 = new AC(); }
  if (!_nmCtx77) return;
  if (_nmCtx77.state === 'suspended') try { await _nmCtx77.resume(); } catch {}
  if (!_nmBuf77) {
    try { const r = await fetch('../audio/names77.opus'); if (r.ok) _nmBuf77 = await _nmCtx77.decodeAudioData(await r.arrayBuffer()); } catch { return; }
  }
  if (!_nmBuf77) return;
  const src = _nmCtx77.createBufferSource(); src.buffer = _nmBuf77; src.connect(_nmCtx77.destination);
  src.start(_nmCtx77.currentTime + 0.01, row[3], row[4]);
}
function buildMakerNamePicker77(nameInput) {
  const box = h('div.nmPick77'), status = h('div.nmStat77', {}, 'Loading voiced names…'), tabs = h('div.nmTabs77'), list = h('div.nmList77');
  let tab = 'all', rows = [], fb = 'Cal';
  try { fb = localStorage.getItem('county.voiceName77') || 'Cal'; } catch {}
  const FBS = ['Cal', 'Calvin', 'Boss', 'Bruv', 'Chief', 'Legend', 'Mate', 'King', 'Queen'];
  const updateStat = () => {
    const v = nameInput.value.trim().toLowerCase();
    const hit = rows.find(r => r[0].toLowerCase() === v) || rows.find(r => r[0].toLowerCase() === v.split(/\s+/)[0]);
    if (hit) {
      status.replaceChildren(h('span.ok', {}, '🔊 Voiced: ' + hit[0]), h('button.hear', { type: 'button', onclick: () => previewName77(hit[0]) }, 'Hear'));
      box._fb77 = hit[0];
    } else {
      const sel = h('select', { onchange: e => { fb = e.target.value; box._fb77 = fb; previewName77(fb); } }, ...FBS.map(f => h('option', { value: f, selected: f === fb }, f)));
      box._fb77 = fb;
      status.replaceChildren(h('span.fb', {}, 'Voice fallback: '), sel, h('button.hear', { type: 'button', onclick: () => previewName77(fb) }, '🔊'));
    }
  };
  const draw = () => {
    const q = nameInput.value.trim().toLowerCase();
    const out = rows.filter(r => {
      if (tab === 'uk' && r[2] === 'us') return false;
      if (tab === 'us' && r[2] === 'uk') return false;
      if (tab === 'm' && r[1] !== 'm' && r[1] !== 'u') return false;
      if (tab === 'f' && r[1] !== 'f' && r[1] !== 'u') return false;
      if (tab === 'n' && r[1] !== 'n') return false;
      return !q || r[0].toLowerCase().includes(q);
    });
    if (q) out.sort((a, b) => (b[0].toLowerCase().startsWith(q) ? 1 : 0) - (a[0].toLowerCase().startsWith(q) ? 1 : 0));
    list.replaceChildren(...out.slice(0, 48).map(r => h('button.nmChip77' + (r[0].toLowerCase() === q ? '.on' : ''), {
      type: 'button',
      onclick: () => { nameInput.value = r[0]; updateStat(); draw(); previewName77(r[0]); }
    }, r[0] + ' 🔊')));
  };
  for (const [id, lbl] of [['all', 'All'], ['uk', 'UK'], ['us', 'US'], ['m', 'Male'], ['f', 'Female'], ['n', 'Nicknames']]) {
    const b = h('button' + (id === 'all' ? '.on' : ''), { type: 'button', onclick: () => { tab = id; [...tabs.children].forEach(x => x.classList.toggle('on', x === b)); draw(); } }, lbl);
    tabs.append(b);
  }
  box.append(status, tabs, list);
  nameInput.addEventListener('input', () => { updateStat(); draw(); });
  loadNames77().then(m => { rows = m?.n || []; updateStat(); draw(); });
  return box;
}

$('save').onclick = () => {
  const mine = now.id && people.list.find(p => p.id === now.id), first = !people.list.some(p => p.use.hero), cast = E.people.current && !E.people.current.local ? (WOMEN.has(E.people.current.id) ? 'f' : 'm') : null, o = { body: now.body ?? mine?.body ?? cast, hero: mine ? !!mine.use.hero : true, street: mine ? !!mine.use.street : false }, name = h('input.name', { maxlength: '24', placeholder: 'Name', 'aria-label': 'Name', value: now.name || '' }), note = h('p.note', {}, '');
  name.value = now.name || (E.people.current?.local ? 'Me' : E.people.current?.name || ''); const nmPick = buildMakerNamePicker77(name); const go = h('button.go', { onclick: () => { if (!o.body) { note.textContent = 'Choose a body first: man or woman.'; return; } const chosen = name.value.trim() || 'Cal'; try { if (o.hero) { localStorage.setItem('county.playerName77', chosen); localStorage.setItem('county.voiceName77', nmPick._fb77 || 'Cal'); } } catch {} write(o, chosen, mine); } }, 'Save');
  sheet(h('div.card.one', {}, h('div', {}, h('h2', {}, mine ? 'Save changes' : 'Save character'), name, nmPick, h('p.note', { style: { margin: '0 0 6px' } }, 'Body in the game'), bodies(o.body, v => { o.body = v; note.textContent = ''; }), toggle('Main character', 'You play as this person', o.hero, v => { o.hero = v; }), toggle('In the streets', 'Walks about town with everybody else', o.street, v => { o.street = v; }), note, h('div.btns', {}, go, h('button.ghost', { onclick: () => sheet() }, 'Not yet')))));
};
async function write(o, name, mine) {
  const bar = h('i'), t = h('p.note', {}, 'Getting the face ready for the game. This takes a few seconds.'); sheet(h('div.card.one', {}, h('div', {}, h('h2', {}, 'Saving ' + name), t, h('div.bar', {}, bar))), () => { });
  try {
    E.params.scale = 1; const pic = await portrait(); await wait(60); const [{ makeHead }, { pack }] = await Promise.all([import('./src/gamehead.js'), import('./src/pack92.js')]); const head = await makeHead(E, { near:[13500,1700,1050],hairK:/82$/.test(E.params.hair.style)?.46:.36,onProgress: f => { bar.style.transform = `scaleX(${clamp(f)})`; } }), c = E.people.current;
    const p = { id: mine?.id || 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, body: o.body, use: { hero: false, street: false }, bin: pack(head), color: head.color, alpha: head.alpha, norm: head.norm || null, rough: head.rough || null, thumb: pic, made: mine?.made || Date.now(), edit: { person: c.id, local: !!c.local, look: state() } };
    thumbs.delete(p.id); await people.put(p); await people.read(); const q = people.list.find(x => x.id === p.id); if (o.hero) await use(q, 'hero', true); if (o.street) await use(people.list.find(x => x.id === p.id), 'street', true); navigator.storage?.persist?.().catch(() => { }); now = { name, body: o.body, id: p.id }; who(); show('Who');
    sheet(h('div.card.one', {}, h('div', {}, h('h2', {}, name + ' is ready'), h('p.note', {}, [o.hero && 'You now play as this person.', o.street && 'You will meet them in the streets.'].filter(Boolean).join(' ') || 'Saved. Turn them on under “Yours” whenever you like.'), h('div.btns', {}, h('button.go', { onclick: () => leave(true) }, 'Play'), h('button.ghost', { onclick: () => sheet() }, 'Make another')))));
  } catch (e) { console.warn(e); const full = /quota/i.test(e?.name || ''); sheet(h('div.card.one', {}, h('div', {}, h('h2', {}, full ? 'No room on this device' : 'It could not be saved'), h('p.note', {}, full ? 'Delete a character or free some space, then try again.' : 'Try once more. If it happens again, close other apps first.'), h('div.btns', {}, h('button.go', { onclick: () => sheet() }, 'Back'))))); }
}

// ---------- a game pad ----------
const held = {}; function pad(t) {
  const g = [...(navigator.getGamepads?.() || [])].find(x => x?.connected); if (!g) return; const b = i => !!g.buttons[i]?.pressed, ax = i => Math.abs(g.axes[i] || 0) > .16 ? g.axes[i] : 0, hit = (k, on, again) => { if (!on) { held[k] = 0; return false; } if (!held[k]) { held[k] = t + 380; return true; } if (again && t > held[k]) { held[k] = t + 110; return true; } return false; };
  if (ax(2)) { cam.yaw += ax(2) * 2.6; wake(); } if (ax(3)) { cam.pitch = clamp(cam.pitch + ax(3) * 1.2, -22, 40); wake(); } if (b(6) || b(7)) { cam.dist = clamp(cam.dist * (b(7) ? .985 : 1.015), .45, 1.9); wake(); }
  const L = hit('l', b(14) || ax(0) < -.5, 1), R = hit('r', b(15) || ax(0) > .5, 1), U = hit('u', b(12) || ax(1) < -.5, 1), D = hit('d', b(13) || ax(1) > .5, 1), any = L || R || U || D; if (any || b(0)) document.body.classList.add('pad'); const box = $('sheet').hidden ? document : $('sheet'), f = document.activeElement;
  if ($('sheet').hidden) for (const [k, i, d] of [['lb', 4, -1], ['rb', 5, 1]]) if (hit(k, b(i))) { show(TABS[(TABS.indexOf(tab) + d + TABS.length) % TABS.length]); $('body').querySelector('button,input')?.focus(); }
  if ((L || R) && f?.type === 'range') { f.value = +f.value + (R ? 1 : -1) * (b(2)?Number(f.step):(f.max - f.min) / 40); f.dispatchEvent(new Event('input')); }
  else if (any) { const all = [...box.querySelectorAll('button,input')].filter(e => !e.disabled && e.offsetParent && !e.closest('[inert]')), r = f?.getBoundingClientRect?.(), cx = r ? r.left + r.width / 2 : 0, cy = r ? r.top + r.height / 2 : 0; let best = null, d = 1e9; for (const e of all) { if (e === f) continue; const q = e.getBoundingClientRect(), x = q.left + q.width / 2 - cx, y = q.top + q.height / 2 - cy, a = R ? x : L ? -x : D ? y : -y, c = R || L ? Math.abs(y) : Math.abs(x) * .6; if (a < 4) continue; const s = a + c * 2.2; if (s < d) { d = s; best = e; } } if (!r || f === document.body) best = all[0]; best?.focus(); best?.scrollIntoView({ block: 'nearest' }); }
  if (hit('a', b(0))) f?.click?.(); if (hit('b', b(1))) $('back').click(); if (hit('x', b(2)) && f?.type!=='range' && !$('undo').disabled) $('undo').click(); if (hit('s', b(9)) && $('sheet').hidden) $('save').click();
}
// keys on a keyboard: Escape goes back
addEventListener('keydown', e => { if (e.key === 'Escape') $('back').click(); });

// ---------- start ----------
async function start() {
  $('lbtns').replaceChildren(h('button.ghost', { onclick: () => leave(false) }, 'Back to the game')); await people.read(); const activeHero = people.list.find(p => p.use?.hero && p.edit?.person); const mine = people.list.find(p => p.id === from.edit) || (!Q.get('person') && activeHero) || null, first = mine?.edit && !mine.edit.local ? mine.edit.person : Q.get('person') || 'marco';
  const core = Object.keys(FILES).filter(k => !PHOTO.includes(k) && (!/^assets\/people\/[a-z]+\//.test(k) || k.includes('/' + first + '/'))), need = NET ? await NET.has(core) : 0; load.text(need > 1e6 ? 'Preparing character assets' : 'Getting ready'); load.note(need > 1e6 ? `${mb(need)}, only the first time. After that it works without internet.` : ''); const off = need > 1e6 ? follow(core, (f, n, all) => { load.bar(f * .8); load.note(`${mb(n)} of ${mb(all)}, only the first time`); }) : () => { };
  const STAGE = { people: 'Calling everybody in', skin: 'Mixing skin', eyes: 'Setting the eyes', hair: 'Growing hair', clothes: 'Finding a T-shirt', person: 'Nearly there' }; let n = 0; const { Engine } = await import('./src/core/renderer.js'), { assemble } = await import('./src/assemble.js');
  E = new Engine(canvas, { base: 'assets/' }); E.params.env = 'office'; size(); await assemble(E, { only: ['people', 'skin', 'eyes', 'hair', 'clothes', 'glasses', 'earrings'], person: first, onStage: k => { n++; if (STAGE[k]) load.text(STAGE[k]); load.bar(.8 + n * .03); } }); off(); H = E.human; if (!E.people?.current) throw Object.assign(new Error('nobody'), { net: true });
  E.params.exposure = 1.14; if (E.env) E.env.yaw = 25 * Math.PI / 180; E.set({ clothes: { top: 'tee', topColor: '#23262d' } });
  const lbar = h('div', { id: 'lightBar', role: 'group', 'aria-label': 'Lighting preview' }, ...LIGHTS74.map((L, i) => h('button', { 'aria-pressed': String(i === 0), onclick: () => setLight74(i) }, L.name))); const ebar = h('div', { id: 'exprBar78', role: 'group', 'aria-label': 'Expression preview' }, ...EXPRS78.map((X, i) => h('button', { 'aria-pressed': String(i === 0), onclick: () => setExpr78(i) }, X.name))); const cbtn = h('button', { id: 'cmpBtn78', hidden: '', 'aria-pressed': 'false', onclick: () => { compareOn78 = !compareOn78; updateCompare78(); } }, 'Before / After'); const cpip = h('div', { id: 'cmpPip78', hidden: '' }, h('canvas'), h('span', {}, 'Original Photo')); $('stage').append(lbar, ebar, cbtn, cpip); for (const t of TABS) $('tabs').append(h('button', { role: 'tab', 'aria-selected': 'false', onclick: () => show(t) }, t)); $('undo').disabled = true; if (mine?.edit) await edit(mine); who(); show(mine ? 'Face' : 'Who'); wake(4000); requestAnimationFrame(loop); await wait(500); load.bar(1); load.note(''); $('load').classList.add('gone'); self.maker = { E, portrait, people, show, bring, photo, write, state, cam, wake, get, set, NET }; self.ready = true;
}
start().catch(e => { console.error(e); const m = String(e?.message || e), gl = /webgl2|float/i.test(m); trouble(gl ? 'Not on this device' : 'It did not load', gl ? 'The character maker needs a newer graphics chip or browser.' : navigator.onLine === false ? 'The first time it needs the internet. Connect, then try again.' : 'A file did not arrive. Check the internet, then try again.', gl ? m : reason() || m, !gl && !!NET?.take); self.ready = true; });
