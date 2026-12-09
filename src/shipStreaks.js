// (v1.5.7) SHIPMENT killstreaks you fly yourself (shipment.js earns them, this runs them). Earned, each one waits
// as READY until you call it in (the button under the streak list, D-pad right on a pad, Y on the keys):
//   3  RECON DRONE   the Kestrel (drone.js) off Cal's hand, already climbing, the camera in thermal: fly it over the
//                    stacks and anyone it sees is marked for your squad (a red diamond over him, through the steel,
//                    and on the minimap), and the whole enemy squad is on the minimap while it's up. 45 s; it can be
//                    shot down if it's flown low over them. Cal stands with the controller (and can be shot).
//   5  AIRSTRIKE     the map from straight above: move the target (left stick, drag, WASD), turn the run (right stick,
//                    the arrows, Q / E), call it in (R2, CALL IN, Space / click). The jet comes in along that line and
//                    nine bombs walk across the yard.
//   7  CHOPPER GUNNER the attack helicopter circles the yard and you're on its 25 mm cannon: look to aim (right stick,
//                    drag, the mouse), fire (R2, FIRE, hold the left button / J), L2 zooms. The enemy shows white-hot
//                    through the gun camera, every one of them marked. The barrel heats up on a long burst. 35 s.
// While the airstrike map or the gunner is up the camera is theirs (app.js hands the frame to control()), the pad is
// theirs (controller.js padInput) and the touch screen gets its own buttons. Die, and it's over.
import * as THREE from 'three/webgpu';

export const STREAKS = { drone: { at: 3, name: 'Recon drone' }, strike: { at: 5, name: 'Airstrike' }, gunner: { at: 7, name: 'Chopper gunner' } };
const DRONE_T = 45, GUN_T = 35, RUN = 34, BOMBS = 9;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _m = new THREE.Matrix4(), _up = new THREE.Vector3();

export class ShipStreaks {
  constructor(S) {
    this.S = S; this.G = S.G;
    this.ready = []; this.cam = null; this.droneT = 0;
    this.pad = { lx: 0, ly: 0, rx: 0, ry: 0, r2: 0, l2: 0, go: false, back: false };
    this.marks = [];
  }
  reset() { this.end(); this.ready = []; for (const b of this.S.bots || []) b.markT = 0; this.drawMarks(true); }
  earn(kind) {
    if (this.ready.includes(kind)) return;
    this.css();
    this.ready.push(kind);
    this.G.calVoice?.say?.('streak', { force: true, delay: 0.8, chance: 0.8 });
    this.S.pop(`${STREAKS[kind].name.toUpperCase()} READY`, true);
    this.G.hud?.toast?.(`${STREAKS[kind].name} ready: D-pad right, Y, or tap it under your streak`, 3);
  }
  // ---------------------------------------------------------------- calling one in
  use(kind = this.ready[0]) {
    const S = this.S, G = this.G;
    if (!kind || this.cam || G.drone?.streak || !S.active || !S.me.alive || S.state !== 'live') return false;
    if (kind === 'drone' && !this.startDrone()) return false;
    this.ready.splice(this.ready.indexOf(kind), 1);
    if (kind === 'strike') this.begin({ kind: 'strike', u: 0, v: 0, ang: 0, t: 0 });
    if (kind === 'gunner') this.begin({ kind: 'gunner', t: 0, yaw: null, pitch: -0.9, zoom: 0, heat: 0, fireT: 0, hot: false, s: S.chopper(true) });
    return true;
  }
  begin(c) {
    const G = this.G;
    this.cam = c; this.saved = { fov: G.camera.fov, far: G.camera.far };
    G.input?.release?.(); G.input?.takeLook?.();
    const gun = G.combat?.s?.[G.brothers.active]?.gun; if (gun) gun.visible = false;
    G.combat?.fpArms?.hide?.();
    this.ui(c.kind); document.body.classList.add('streak-cam');
    if (c.kind === 'strike') { this.S.pop('MARK THE TARGET', true); this.markers(true); }
    else this.S.pop('CHOPPER GUNNER', true);
  }
  end() {
    const G = this.G, c = this.cam;
    if (G.drone?.streak) G.drone.pack('');
    if (!c) return;
    this.cam = null;
    if (c.kind === 'strike') this.markers(false);
    if (c.kind === 'gunner' && c.s) c.s.until = Math.min(c.s.until, G.time + 0.1);
    if (this.saved) { G.camera.fov = this.saved.fov; G.camera.far = this.saved.far; G.camera.updateProjectionMatrix(); }
    document.getElementById('streakUI')?.remove(); document.body.classList.remove('streak-cam');
    G.input?.takeLook?.();
  }
  // ---------------------------------------------------------------- the recon drone (drone.js does the flying)
  startDrone() {
    const G = this.G, D = G.drone; if (!D) return false;
    D.streak = { kit: { model: 'kestrel-t3', props: 4, battery: 1, upgrades: { guards: true } } };
    if (!D.deploy({ sticky: false })) { D.streak = null; return false; }
    D.mode = 'SPORT'; D.cam = 'thermal'; D.view = 'fpv'; D.gimbalWant = -0.6;
    D.takeoff?.();
    // straight up out of the stacks to start
    D.p.y += 1.2; D.v.y = 7;
    this.droneT = DRONE_T; this.S.uav[this.S.me.team] = DRONE_T;
    this.S.pop('RECON DRONE UP', true);
    G.hud?.toast?.('Anyone the drone sees is marked for your squad · Exit lands it', 3);
    return true;
  }
  updateDrone(dt) {
    const G = this.G, D = G.drone, S = this.S;
    if (!D?.streak) return;
    this.droneT -= dt; S.uav[S.me.team] = Math.max(S.uav[S.me.team], this.droneT);
    const far = Math.hypot(D.p.x - this.S.toWorld(0, 0)[0], D.p.z - this.S.toWorld(0, 0)[1]);
    if (this.droneT <= 0 || far > 160 || D.state === 'crashed' && (D.crashT || 0) > 1.2) { S.pop(this.droneT <= 0 ? 'DRONE BATTERY OUT' : far > 160 ? 'DRONE OUT OF RANGE' : 'DRONE DOWN', true); D.pack(''); return; }
    // what it sees: in front of the camera, within 85 m, not behind the steel
    const cam = G.camera, [du, dv] = S.toUV(D.p.x, D.p.z), dh = D.p.y - S.gy;
    for (const b of S.enemies()) {
      _v.set(b.x, S.gy + 1.2, b.z);
      const d = _v.distanceTo(D.p); if (d > 85) continue;
      _w.copy(_v).project(cam); if (_w.z > 1 || Math.abs(_w.x) > 1 || Math.abs(_w.y) > 1) continue;
      if (!S.grid.sight(du, dv, dh, b.u, b.v, 1.2)) continue;
      if (!(b.markT > 0)) S.pop('ENEMY MARKED');
      b.markT = 8; S.know[S.me.team] = { u: b.u, v: b.v, t: G.time };
      // flown low over them, they shoot it down
      if (dh < 26 && Math.hypot(b.u - du, b.v - dv) < 30 && !b.dead && Math.random() < dt * 0.1) { S.pop('DRONE SHOT DOWN', true); S.feedPush(`<b style="color:#ff5340">${b.name}</b> ▸ your drone`); D.pack(''); return; }
    }
  }
  // ---------------------------------------------------------------- every frame (shipment.update)
  update(dt) {
    const S = this.S;
    for (const b of S.bots) if (b.markT > 0) b.markT -= dt;
    this.updateDrone(dt);
    if (this.cam && (!S.me.alive || S.state !== 'live')) this.end();
    this.drawMarks();
  }
  // (app.js) the frame while the airstrike map or the gunner is up: the camera and the controls
  control(dt) {
    const c = this.cam; if (!c) return;
    const G = this.G, I = G.input, P = this.pad, k = I.keys || new Set();
    const ax = I.axis(), look = I.takeLook();
    c.t += dt;
    if (c.kind === 'strike') {
      // move the target: the left stick, the touch stick, WASD; drag the map
      const mv = 30 * dt;
      c.u = clamp(c.u + (ax.x + P.lx) * mv - look.dx * 0.06, -54, 54);
      c.v = clamp(c.v - (ax.y - P.ly) * mv + look.dy * 0.06, -28, 30);
      const turn = (P.rx + (k.has('KeyE') ? 1 : 0) - (k.has('KeyQ') ? 1 : 0) + (k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0) + (this.btn?.turn || 0));
      c.ang += turn * dt * 1.8;
      if (P.go || k.has('Space') || I.pressed?.has('hit') || this.btn?.go) { P.go = false; this.btn && (this.btn.go = false); I.pressed?.delete?.('hit'); this.callStrike(c); return; }
      if (P.back || this.btn?.back) { P.back = false; this.btn.back = false; this.ready.unshift('strike'); this.end(); return; }
      this.placeStrikeCam(c, dt); this.markers(true, c);
      return;
    }
    // the gunner
    const s = c.s;
    if (!s || !this.S.strikes.includes(s) || G.time > s.until - 0.2) { this.S.pop('GUNNER OFF STATION'); this.end(); return; }
    const sens = 0.0022 * (1 - c.zoom * 0.6);
    c.yaw ??= this.yawToYard(s);
    c.yaw -= look.dx * sens + P.rx * dt * 1.3 * (1 - c.zoom * 0.6);
    c.pitch = clamp(c.pitch - look.dy * sens + P.ry * dt * 1.0 * (1 - c.zoom * 0.6), -1.45, -0.25);
    c.zoom += ((P.l2 > 0.3 || I.held?.has('aim') || this.btn?.zoom ? 1 : 0) - c.zoom) * Math.min(1, dt * 8);
    const fire = P.r2 > 0.3 || I.held?.has('hit') || G.controller?.padFire || this.btn?.fire;
    c.heat = Math.max(0, c.heat - dt * (c.hot ? 0.35 : 0.5));
    if (c.hot && c.heat < 0.35) c.hot = false;
    c.fireT -= dt;
    this.placeGunCam(c, s, dt);
    if (fire && !c.hot && c.fireT <= 0) { c.fireT = 0.2; c.heat += 0.075; if (c.heat >= 1) { c.hot = true; this.S.pop('OVERHEATED'); } this.cannon(c, s); }
    this.gunHud(c);
  }
  // ---------------------------------------------------------------- the airstrike
  placeStrikeCam(c, dt) {
    const G = this.G, S = this.S, cam = G.camera;
    const [x, z] = S.toWorld(c.u * 0.35, c.v * 0.35);
    _v.set(x, S.gy + 92, z); _w.set(x, S.gy, z);
    const [ux, uz] = S.toWorld(0, -1), [ox, oz] = S.toWorld(0, 0);
    _up.set(ux - ox, 0, uz - oz).normalize();
    cam.position.copy(_v); _m.lookAt(_v, _w, _up); cam.quaternion.setFromRotationMatrix(_m);
    if (Math.abs(cam.fov - 52) > 0.1) { cam.fov = 52; }
    if (cam.far < 600) cam.far = 600;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); void dt;
  }
  markers(on, c) {
    const G = this.G, S = this.S;
    if (!on) { if (this.mk) { G.scene.remove(this.mk); this.mk.traverse(o => { o.geometry?.dispose?.(); }); this.mk = null; } return; }
    if (!this.mk) {
      const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.85, depthTest: false });
      const ring = new THREE.Mesh(new THREE.RingGeometry(4.2, 5.2, 40), mat); ring.rotation.x = -Math.PI / 2; g.add(ring);
      for (let i = 0; i < BOMBS; i++) { const d = new THREE.Mesh(new THREE.CircleGeometry(1.1, 16), mat); d.rotation.x = -Math.PI / 2; d.position.x = (i / (BOMBS - 1) - 0.5) * RUN; g.add(d); }
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(2.2, 5, 3), mat); arrow.rotation.z = -Math.PI / 2; arrow.position.x = RUN / 2 + 4; arrow.scale.y = 1; g.add(arrow);
      g.renderOrder = 10; g.traverse(o => { o.renderOrder = 10; o.frustumCulled = false; });
      G.scene.add(g); this.mk = g;
    }
    if (!c) return;
    const [x, z] = S.toWorld(c.u, c.v), [ax, az] = S.toWorld(c.u + Math.cos(c.ang), c.v + Math.sin(c.ang));
    this.mk.position.set(x, S.gy + 0.4, z); this.mk.rotation.y = -Math.atan2(az - z, ax - x);
    const p = 0.85 + Math.sin(c.t * 6) * 0.15; this.mk.children[0].scale.setScalar(p);
  }
  callStrike(c) {
    const S = this.S, G = this.G;
    const du = Math.cos(c.ang), dv = Math.sin(c.ang);
    for (let i = 0; i < BOMBS; i++) {
      const o = (i / (BOMBS - 1) - 0.5) * RUN;
      S.strikes.push({ kind: 'bomb', at: G.time + 3.2 + i * 0.13, u: c.u + du * o + (Math.random() - 0.5) * 1.5, v: c.v + dv * o + (Math.random() - 0.5) * 1.5 });
    }
    S.flyJet(c.u - du * 400, c.v - dv * 400, du, dv);
    S.pop('AIRSTRIKE INBOUND', true);
    this.end();
  }
  // ---------------------------------------------------------------- the chopper gunner
  yawToYard(s) { const S = this.S, [x, z] = S.toWorld(0, 0), [hx, hz] = S.toWorld(Math.cos(s.a) * 34, Math.sin(s.a) * 20); return Math.atan2(-(x - hx), -(z - hz)); }
  placeGunCam(c, s, dt) {
    const G = this.G, S = this.S, cam = G.camera;
    const [hx, hz] = S.toWorld(Math.cos(s.a) * 34, Math.sin(s.a) * 20);
    // the turret under the nose; the view stays on the yard as the helicopter goes round (it turns the camera
    // with the orbit so you don't have to)
    const bear = this.yawToYard(s); if (c.bear != null) c.yaw += Math.atan2(Math.sin(bear - c.bear), Math.cos(bear - c.bear)); c.bear = bear;
    cam.position.set(hx, S.gy + 40.6, hz);
    cam.quaternion.setFromEuler(new THREE.Euler(c.pitch, c.yaw, 0, 'YXZ'));
    cam.rotateZ(Math.sin(G.time * 1.7) * 0.004);
    const fov = 58 - c.zoom * 36; if (Math.abs(cam.fov - fov) > 0.05) cam.fov = fov;
    if (cam.far < 600) cam.far = 600;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); void dt;
  }
  // a round: down the view to the first steel or the ground, a burst there a moment later
  cannon(c, s) {
    const G = this.G, S = this.S, cam = G.camera, g = S.grid;
    const o = cam.position.clone(), d = _w.set(0, 0, -1).applyQuaternion(cam.quaternion).normalize().clone();
    d.x += (Math.random() - 0.5) * 0.006; d.z += (Math.random() - 0.5) * 0.006; d.normalize();
    let hit = null;
    for (let t = 2; t < 220; t += 0.4) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
      if (y <= S.gy) { hit = new THREE.Vector3(x, S.gy, z); break; }
      const [u, v] = S.toUV(x, z), cl = g.cell(u, v);
      if (cl >= 0 && g.top[cl] > 0 && y - S.gy < g.top[cl]) { hit = new THREE.Vector3(x, y, z); break; }
    }
    if (!hit) return;
    const dist = hit.distanceTo(o);
    G.combat.fx.tracer(_v.copy(o).addScaledVector(d, 3), d, dist - 3);
    G.combat.sample?.('ak', o.x, o.y - 2, o.z, 0.55, 0.55);
    G.haptics?.shot?.({ key: 'ak', hold: 'rifle' });
    setTimeout(() => {
      if (!S.active) return;
      G.audio?.explosion?.(hit.x, hit.y, hit.z, 0.45, true);
      G.combat.fx.flash(hit, _v.set(0, 1, 0), 1.1);
      G.combat.fx.puff(hit, _v.set(0, 2, 0), [0.3, 0.27, 0.24], 0.8, 0.6, 2.6, 1.3);
      const [hu, hv] = S.toUV(hit.x, hit.z);
      for (const b of S.bots) {
        if (b.dead || b.team === S.me.team) continue;
        const r = Math.hypot(b.u - hu, b.v - hv) + Math.abs(hit.y - S.gy) * 0.3; if (r > 3.6) continue;
        S.damage(b, r < 1.2 ? 200 : 140 * (1 - r / 3.6) + 30, S.me, false);
      }
    }, Math.min(400, dist * 2.2));
  }
  gunHud(c) {
    const el = document.getElementById('streakUI'); if (!el) return;
    const left = Math.max(0, c.s.until - this.G.time);
    el.querySelector('.st').textContent = `CHOPPER GUNNER · ${left.toFixed(0)} s${c.hot ? ' · OVERHEATED' : ''}`;
    el.querySelector('.heat i').style.width = `${Math.min(100, c.heat * 100)}%`;
    el.querySelector('.heat').classList.toggle('hot', c.hot);
  }
  // ---------------------------------------------------------------- the marks over the enemy (both views)
  drawMarks(clear) {
    const G = this.G, S = this.S, cam = G.camera;
    let host = document.getElementById('streakMarks');
    if (clear || !S.active) { host?.remove(); return; }
    if (!host) { host = document.createElement('div'); host.id = 'streakMarks'; document.body.appendChild(host); this.css(); }
    const all = this.cam?.kind === 'gunner' || G.drone?.streak;
    let n = 0;
    for (const b of S.bots) {
      if (b.dead || b.team === S.me.team || !(all || b.markT > 0)) continue;
      _v.set(b.x, S.gy + (b.crouch ? 1.6 : 2.15), b.z).project(cam);
      if (_v.z > 1 || Math.abs(_v.x) > 1.05 || Math.abs(_v.y) > 1.05) continue;
      let d = host.children[n]; if (!d) { d = document.createElement('i'); host.appendChild(d); }
      d.style.transform = `translate(${(_v.x * 0.5 + 0.5) * innerWidth - 7}px,${(-_v.y * 0.5 + 0.5) * innerHeight - 14}px) rotate(45deg)`;
      d.className = this.cam?.kind === 'gunner' ? 'hot' : '';
      n++;
    }
    while (host.children.length > n) host.lastChild.remove();
  }
  // ---------------------------------------------------------------- the touch buttons and the look of it
  ui(kind) {
    this.css(); document.getElementById('streakUI')?.remove();
    const el = document.createElement('div'); el.id = 'streakUI'; el.className = kind;
    this.btn = { go: false, back: false, turn: 0, fire: false, zoom: false };
    if (kind === 'strike') el.innerHTML = `<div class="st">AIRSTRIKE · drag or the stick moves the target · turn the run · CALL IN</div>
      <div class="bt"><button data-b="l">⟲</button><button data-b="r">⟳</button><button data-b="back">CANCEL</button><button data-b="go" class="go">CALL IN</button></div>`;
    else el.innerHTML = `<div class="scan"></div><div class="ret"><b></b><i></i></div><div class="st">CHOPPER GUNNER</div><div class="heat"><i></i></div>
      <div class="bt"><button data-b="zoom">ZOOM</button><button data-b="fire" class="go">FIRE</button></div>`;
    const hold = (b, on) => {
      const k = b.dataset.b;
      if (k === 'l') this.btn.turn = on ? -1 : 0; if (k === 'r') this.btn.turn = on ? 1 : 0;
      if (k === 'fire') this.btn.fire = on; if (k === 'zoom') this.btn.zoom = on;
      if (on && k === 'go') this.btn.go = true; if (on && k === 'back') this.btn.back = true;
    };
    for (const b of el.querySelectorAll('button')) {
      b.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); hold(b, true); });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, e => { e.stopPropagation(); hold(b, false); });
    }
    document.body.appendChild(el);
  }
  css() {
    if (document.getElementById('streakCss')) return;
    const s = document.createElement('style'); s.id = 'streakCss';
    s.textContent = `body.streak-cam #btns,body.streak-cam #ammo,body.streak-cam #speedo,body.streak-cam #road,body.streak-cam #guidance,body.streak-cam #shipHud .btns,body.drone-on #shipHud .streak,body.drone-on #shipHud .btns{display:none!important}
#streakMarks{position:fixed;inset:0;pointer-events:none;z-index:40}
#streakMarks i{position:absolute;left:0;top:0;width:12px;height:12px;border:2px solid #ff3a2a;background:rgba(255,58,42,.35);box-shadow:0 0 6px #ff3a2a}
#streakMarks i.hot{border-color:#fff;background:rgba(255,255,255,.25);box-shadow:0 0 8px #fff}
#streakUI{position:fixed;inset:0;z-index:45;pointer-events:none;font:700 13px Arial,sans-serif;color:#fff}
#streakUI .st{position:absolute;top:58px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.5);padding:5px 12px;letter-spacing:1px;white-space:nowrap}
#streakUI .bt{position:absolute;right:18px;bottom:22px;display:flex;gap:10px;pointer-events:auto}
#streakUI button{pointer-events:auto;min-width:74px;height:64px;border-radius:12px;border:2px solid rgba(255,255,255,.7);background:rgba(10,14,18,.6);color:#fff;font:800 15px Arial,sans-serif;touch-action:none}
#streakUI button.go{background:rgba(200,40,24,.8);border-color:#ffb0a0;min-width:110px}
#streakUI.gunner{background:radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,rgba(0,0,0,.55) 100%)}
#streakUI.gunner .scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 1px,transparent 1px 3px);mix-blend-mode:screen}
#streakUI .ret{position:absolute;left:50%;top:50%;width:90px;height:90px;transform:translate(-50%,-50%)}
#streakUI .ret b{position:absolute;inset:0;border:2px solid rgba(255,255,255,.85);border-radius:4px;clip-path:polygon(0 0,28% 0,28% 6%,6% 6%,6% 28%,0 28%,0 72%,6% 72%,6% 94%,28% 94%,28% 100%,72% 100%,72% 94%,94% 94%,94% 72%,100% 72%,100% 28%,94% 28%,94% 6%,72% 6%,72% 0,100% 0,100% 100%,0 100%)}
#streakUI .ret i{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#fff}
#streakUI .heat{position:absolute;top:88px;left:50%;transform:translateX(-50%);width:180px;height:6px;background:rgba(255,255,255,.2)}
#streakUI .heat i{display:block;height:100%;width:0;background:#ffd04a}
#streakUI .heat.hot i{background:#ff3a2a}
#shipHud .streak button.use{display:block;margin:3px 0;pointer-events:auto;background:#c82818;color:#fff;border:1px solid #ffb0a0;border-radius:6px;font:800 12px Arial,sans-serif;padding:5px 8px}`;
    document.head.appendChild(s);
  }
  // ---------------------------------------------------------------- the pad (controller.js, while the camera is ours)
  padInput(pad, tap, axis) {
    const P = this.pad;
    P.lx = axis(0); P.ly = -axis(1); P.rx = axis(2); P.ry = -axis(3);
    P.r2 = pad.buttons[7]?.value || 0; P.l2 = pad.buttons[6]?.value || 0;
    if (tap(0) || (this.cam?.kind === 'strike' && tap(7))) P.go = true;
    if (tap(1)) P.back = true;
  }
}
