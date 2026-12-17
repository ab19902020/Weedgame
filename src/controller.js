// PlayStation controller (DualShock 4 / DualSense, or any pad with the standard mapping), laid out as GTA V:
//   on foot   left stick move (L3 click sprints, the default; or Cross held, in Settings), right stick camera (R3 camera
//             behind), Square jump,
//             Triangle enter / exit a vehicle and every interaction, Circle reload (melee with no gun), R2 fire /
//             attack, L2 aim (free aim; with Lock-on aiming in Settings, flick the right stick to switch target),
//             L1 weapon wheel (hold, point a stick, let go), R1 or D-pad right pick up / grab, D-pad up the phone, D-pad down start a race (at a start line)
//             (Kerb rides, phone.js), touchpad or Share the map, Options pause
//   driving   R2 accelerate, L2 brake / reverse, R1 handbrake (Cross too), L3 horn, R3 look behind (held), Square (or L3 +
//             R3) the special (Focus Drive), Triangle get out, D-pad left radio (tap: next station, hold: the wheel), D-pad right
//             headlights / full beam (held: the neon), touchpad camera, D-pad up the phone, D-pad down start a race /
//             reset the car in a race, Circle nitro in a race
//   dirt bike as driving, and the left stick leans the rider: pulled back on a jump's face and let go at the lip it
//             pops, pushed forward with steering it scrubs; in the air back / forward pitch the bike (all the way
//             round: a flip), sideways whips it, and Square / Circle / Cross / R1 / L1 throw a Superman / Heel Clicker /
//             Can-Can / Nac-Nac / No-Hander, held as long as the button (mxTricks.js). (Keyboard: Shift leans back,
//             Ctrl or Z forward, 1 to 5 the tricks; touch: the Lean fwd / Lean back buttons, and the Trick button,
//             held a Superman, slid up / left / right / down for the others: hud.js, input.js bindTrick)
//   mod shop  D-pad / left stick move, Cross preview then buy (or open), Circle back, Triangle camera, Square spin,
//             right stick orbit, L2 / R2 zoom, L1 / R1 jump, Options leave (Triangle at a garage drives in)
//   menus     D-pad or left stick move between buttons (any direction), Cross choose, Circle back, Options close;
//             on the map: left stick pans, L1 / R1 zoom, Triangle drops a waypoint
//   pointer   the pub games and the console games in the living room get a pointer on the left stick:
//             Cross is a click (hold and move to drag: aim a dart, line up a cue), Triangle Enter, Circle Escape,
//             D-pad the arrow keys, Options leaves
// Rumble and the DualSense's triggers: haptics.js.
import { stationFromStick } from './radio.js';
import { aimFrom, stickCurve, deadzone } from './aimSettings.js';

const X = 0, O = 1, SQ = 2, TRI = 3, L1 = 4, R1 = 5, L2 = 6, R2 = 7, SHARE = 8, OPT = 9, L3 = 10, R3 = 11, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15, PS = 16, PAD = 17;
const dz = x => Math.sign(x) * Math.max(0, Math.abs(x) - 0.14) / 0.86;
const KEYS = { [UP]: ['ArrowUp', 38], [DOWN]: ['ArrowDown', 40], [LEFT]: ['ArrowLeft', 37], [RIGHT]: ['ArrowRight', 39], [TRI]: ['Enter', 13], [O]: ['Escape', 27] };

export class Controller {
  constructor(G) { this.G = G; this.previous = []; this.rep = 0; this.lastDir = null; this.cur = { x: innerWidth / 2, y: innerHeight / 2, el: null, down: false }; }
  pad() {
    // (v1.4.1) a pad with the standard mapping (every DualShock / DualSense, Xbox and most others), else any pad at all:
    // one that names no mapping still reports its buttons in the same order on Android and in Chrome
    const list = navigator.getGamepads?.() || [];
    let any = null;
    for (const p of list) if (p && p.connected) { if (p.mapping === 'standard') return p; if (!any && p.buttons.length >= 12 && p.axes.length >= 2) any = p; }
    return any;
  }
  poll(dt) {
    const G = this.G, I = G.input, H = G.hud, M = H.menu;
    const pad = this.pad();
    const buttons = pad ? pad.buttons.map(b => b.pressed) : [], tap = n => buttons[n] && !this.previous[n], up = n => !buttons[n] && this.previous[n];
    const axis = n => dz(pad?.axes[n] || 0);
    const car = !!G.brothers.me.vehicle;
    I.padX = 0; I.padY = 0; I.padRun = false; I.padBrake = false; I.padHorn = false; I.padLean = 0; I.padBody = 0; I.padClutch = false; I.padTricks = 0; I.padLookBack = false; I.padDive = false; I.padUp = false; this.padFire = false; this.padAim = false;
    G.padActive = !!pad;
    const continuingSprint = this.stickRunning;
    this.stickRunning = false;
    if (!pad) { this.showCursor(false); this.previous = []; this.had = false; return; }
    // (the pad in use: a pad just connected, or any button or stick moved; hud.js hides the touch controls)
    if (!this.had || buttons.some(Boolean) || pad.axes.some(a => Math.abs(a) > 0.35)) G.padInputT = performance.now();
    this.had = true;
    // ---- a game in the living room or the pub: a pointer
    const frame = document.querySelector('#homeTV.playing iframe'), pub = document.getElementById('gamePanel');
    if (frame || pub) { this.pointer(dt, pad, tap, up, axis, frame, pub); this.previous = buttons; return; }
    this.showCursor(false);
    // ---- the customs garage's mod shop (garage.js): its own menu, driven like GTA's
    if (G.garage?.open) { this.garagePad(dt, pad, tap, axis, buttons); this.previous = buttons; return; }
    // ---- (v1.3.4) a car dealer's listing (dealers.js): D-pad / L1 R1 browse, Cross buys, Square haggles, Circle leaves
    if (G.dealers?.open) { G.dealers.pad(tap, { X, O, SQ, TRI, LEFT, RIGHT, L1, R1, R2 }); this.previous = buttons; return; }
    // ---- Options: the pause menu (it closes any other panel first)
    if (tap(OPT) || tap(PS)) {
      if(G.radio?.opened){G.radio.close();this.previous=buttons;return;}
      if(G.phone?.open){G.phone.toggle(false);this.previous=buttons;return;}
      if (!M.el.hidden) M.close(); else if (!H.el('map').hidden) H.toggleMap(false); else M.open();
      this.previous = buttons; return;
    }
    // ---- menus and panels
    const panel = this.panel();
    if (panel) { this.menu(dt, panel, pad, tap, axis); this.previous = buttons; return; }
    // ---- flying the drone: the pad is its remote (Mode 2, droneHud.js); the touchpad still opens the map
    // (v1.5.4) flying an aircraft: the pad is its controls (flightHud.js). (v1.6.2) The touchpad is the camera there, as
    // in the cars; Share the map
    if (G.flight?.active) { G.flightHud.padInput(pad, tap, axis, buttons); if (tap(SHARE)) H.toggleMap(true); this.previous = buttons; return; }
    if (G.shipment?.streaks?.cam) { G.shipment.streaks.padInput(pad, tap, axis, buttons); this.previous = buttons; return; }   // (v1.5.7: the airstrike map, the chopper gunner)
    if (G.drone?.active) { G.droneHud.padInput(pad, tap, axis, buttons); if (tap(PAD) || tap(SHARE)) H.toggleMap(true); this.previous = buttons; return; }
    // ---- fishing: the pad is the rod and reel (fishingHud.js)
    if (G.fishing?.active) { G.fishingHud.padInput(pad, tap, axis, buttons); if (tap(PAD) || tap(SHARE)) H.toggleMap(true); this.previous = buttons; return; }
    // ---- the radio, as GTA's: hold the D-pad's left and the wheel opens, point either stick at a station and let go
    // to tune to it (v0.95: a tap of the left is only the neon, it no longer changes station). In the wheel: up and down set the volume, L1/R1 skip, Cross tunes,
    // Circle closes (v0.64)
    const R = G.radio;
    if (R && (R.opened || R.device())) {
      if (buttons[LEFT]) { this.radioHold = (this.radioHold || 0) + dt; if (this.radioHold > 0.28 && !R.opened) R.open('hold'); }
      if (up(LEFT)) {
        const held = this.radioHold || 0; this.radioHold = 0;
        if (R.opened && R.openedBy === 'hold') { R.tune(R.selected); R.close(); this.previous = buttons; return; }
        if (!R.opened && held <= 0.28) { R.cycle(1); this.previous = buttons; return; }   // (v1.4.1: a tap, the next station, as GTA V)
      }
    } else this.radioHold = 0;
    if (R?.opened) {
      const pick = (x, y) => { const id = stationFromStick(x, y); if (id) R.select(id); };
      pick(axis(2), axis(3)); pick(axis(0), axis(1));
      if (tap(RIGHT)) R.step(1);
      if (tap(LEFT) && R.openedBy !== 'hold') R.step(-1);
      if (tap(UP)) R.nudgeVolume(1); if (tap(DOWN)) R.nudgeVolume(-1);
      if (tap(X)) { R.tune(R.selected); R.close(); } else if (tap(O)) R.close();
      if (tap(L1)) R.skip(-1); if (tap(R1)) R.skip(1);
      this.previous = buttons; return;
    }
    // ---- weapon wheel: L1 held, a stick points at the weapon, let go to take it
    if (H.wheelOpen) { this.wheel(tap, up, axis, buttons); this.previous = buttons; return; }
    // ---- playing
    I.padX = axis(0);
    // the right stick turns the view on a curve: fine near the middle, full speed at the edge; aiming (L2), a steeper
    // curve so the crosshair can be laid on someone precisely (player.js slows it further while aiming)
    // Held hard over for a moment, the turn speeds up (by up to 60%), so swinging round to someone behind is quick.
    // (v1.5.4) Settings › Aim & look (aimSettings.js): the deadzone, the response curve, horizontal and vertical
    // sensitivity and invert, as a console shooter's
    const A = G.aim || aimFrom(), aimingNow = car ? buttons[L1] : buttons[L2], look = n => stickCurve(deadzone(pad?.axes[n] || 0, A.dead), A.curve, aimingNow);
    // (v1.4.8) on a dirt bike the right stick is the rider's weight (below), not the view: the camera follows the bike
    const bike = car && G.traffic?.byId?.get(G.brothers?.me?.vehicle)?.model === 'dirtbike';
    this.edgeT = Math.abs(look(2)) > 0.92 ? (this.edgeT || 0) + dt : 0;
    const boost = 1 + Math.min(0.6, Math.max(0, this.edgeT - 0.25) * 2);
    if (!bike) { I.look.dx += look(2) * dt * 260 * boost * A.padH; I.look.dy += look(3) * dt * 200 * A.padV * (A.invert ? -1 : 1); }
    // (v1.7.5) the phone ringing (episodes.js): Triangle answers, Circle declines (in a car too)
    if (G.episodes?.st === 'ring' && (tap(TRI) || tap(O))) { if (tap(TRI)) G.episodes.answer(); else G.episodes.decline(); this.previous = buttons; return; }
    // (v1.7.15) someone else ringing (calls.js): the same; and at the end of a job offer, Triangle yes, Circle no
    { const c = G.calls?.cur; if (c && (c.st === 'ring' || c.st === 'pick') && (tap(TRI) || tap(O))) { if (c.st === 'ring') { if (tap(TRI)) G.calls.answer(); else G.calls.decline(); } else G.calls.picked(tap(TRI) ? 0 : c.choices.length - 1); this.previous = buttons; return; } }
    // (Triangle at a customs garage, stopped in your car: drive in, garage.js)
    if (tap(TRI) && car && G.garage?.at && !G.garage.open) { G.garage.enter(); this.previous = buttons; return; }
    if (tap(TRI)) {
      const match = G.shipment;
      if (!car && match?.active && !match.plantPrompt(G.brothers.me)) match.quickSwap();
      else I.pressed.add('use');
    }
    // (v0.89) looking through a scope: D-pad up / down zoom in / out, L3 holds your breath
    const scoped = !car && G.brothers?.scopeActive;
    this.padBreath = scoped && buttons[L3];
    if (scoped && (tap(UP) || tap(DOWN))) { const z = G.combat?.scopeZoom || 1; if ((tap(UP) && z === 1) || (tap(DOWN) && z === 2)) G.combat?.toggleScopeZoom?.(); }
    else {
      if (tap(DOWN)) I.pressed.add('race');   // start a race at a start line; in a race, reset the car (racing.js)
      if (tap(UP)) G.phone?.toggle(true);
    }
    if (tap(SHARE) && !(G.shipment?.active && !car)) H.toggleMap(true);
    if (car) {
      I.padY = (pad.buttons[L2]?.value || 0) - (pad.buttons[R2]?.value || 0);
      this.padAim = !bike && !!buttons[L1];
      this.padFire = this.padAim && !!buttons[R1];
      if(this.padAim && tap(R1)) I.pressed.add('hit');
      if(this.padAim && tap(O)) I.pressed.add('reload');
      I.padBrake = (!this.padAim && buttons[R1]) || buttons[X];
      // (v1.3.5) on a dirt bike, in the air Square, Circle, Cross, R1 and L1 are tricks (mxTricks.js).
      // (v1.4.8, the way the console motocross games ride) the left stick steers the bike and the right stick is the
      // rider's weight, on its own: back and forward (pull back up a face and push at the lip to pop it; the bike's
      // pitch in the air), side to side (into a corner, the bike turns in tighter; at the lip a scrub, in the air a
      // whip). R2 throttle, L2 the front brake, R1 the rear (the back slides round), L1 the clutch (held, the engine
      // revs free; let go on the revs, a launch)
      I.padLean = bike ? axis(3) : 0;
      I.padBody = bike ? axis(2) : 0;
      I.padClutch = bike && buttons[L1];
      I.padTricks = bike ? (buttons[SQ] ? 1 : 0) | (buttons[O] ? 2 : 0) | (buttons[X] ? 4 : 0) | (buttons[R1] ? 8 : 0) | (buttons[L1] ? 16 : 0) : 0;
      I.padHorn = buttons[L3] && !buttons[R3];
      // (v1.4.1, as GTA V) R3 held looks behind; both sticks clicked together, the special (Focus Drive slow-mo)
      I.padLookBack = buttons[R3] && !buttons[L3];
      // (v1.5.5) Square is Focus Drive now, a button of its own (R3 is looking behind); on a dirt bike in the air
      // Square's the Superman, so there it's only on the ground. L3 + R3 still works too
      const bikeAir = bike && G.traffic?.byId?.get(G.brothers?.me?.vehicle)?._mx?.air;
      if ((tap(SQ) && !bikeAir) || (tap(L3) && buttons[R3]) || (tap(R3) && buttons[L3])) I.pressed.add('special');
      else if (tap(L3)) I.pressed.add('horn');
      if (!this.padAim && tap(O)) I.pressed.add('nitro');   // (in a race: racing.js)
      // (v1.4.1) D-pad right: a tap the headlights / full beam (GTA V), held the underglow; with no radio in the car, a
      // tap of the left is the underglow too
      if (buttons[RIGHT]) { this.beamHold = (this.beamHold || 0) + dt; if (this.beamHold > 0.35 && !this.beamHeld) { this.beamHeld = true; I.pressed.add('neon'); } }
      else { if (up(RIGHT) && !this.beamHeld) I.pressed.add('beam'); this.beamHold = 0; this.beamHeld = false; }
      if (tap(LEFT) && !(R && R.device())) I.pressed.add('neon');
      if (tap(PAD)) I.pressed.add('camera');
    } else {
      I.padY = axis(1); I.padLean = 0; I.padBody = 0; I.padClutch = false; I.padTricks = 0;
      const stickSprint = !!G.stickSprint;
      this.stickRunning = stickSprint && I.padY < -0.25 && !buttons[L2] && !buttons[R3] &&
        !tap(X) && (tap(L3) || continuingSprint);
      // (v1.6.2) swimming (swim.js): Cross held swims hard (whichever way sprinting's set), Circle dives (held, down
      // under the water), Square held swims up
      const swim = !!G.brothers?.me?.swimming;
      I.padRun = swim ? !!buttons[X] || this.stickRunning : stickSprint ? this.stickRunning : buttons[X];
      I.padDive = swim && !!buttons[O]; I.padUp = swim && !!buttons[SQ];
      // (v1.6.4) in a Shipment match the touchpad (or Share) shows the scores, as a console shooter's; elsewhere the map
      if (G.shipment?.active && (tap(PAD) || tap(SHARE))) G.shipment.toggleBoard?.();
      else if (tap(PAD)) H.toggleMap(true);
      if (tap(SQ)) I.pressed.add('jump');
      const w = G.combat?.status?.(), gun = w && !w.melee;
      // Circle: reload with a gun in hand, a punch or a slash without
      if (swim) { if (tap(O)) I.pressed.add('dive'); }
      else if (tap(O)) I.pressed.add(gun ? 'reload' : 'hit');
      if (tap(R2) && !swim) I.pressed.add('hit');
      this.padFire = !!buttons[R2];
      this.padAim = !!buttons[L2];
      if (gun && !scoped && ((buttons[L3] && tap(R3)) || (tap(L3) && (buttons[R3] || this.padAim)))) I.pressed.add('special');   // Dead Eye (RDR2)
      else if (!swim && (stickSprint ? tap(X) : tap(L3)) && !scoped && !buttons[R3]) I.pressed.add('crouch');   // (v0.99.5) crouch; running, a slide (parkour.js)
      if (tap(L1)) { I.pressed.add('wheel'); this.wheelPick = null; }
      if (tap(R1)) I.pressed.add(this.padAim && w?.mode ? 'fireMode' : 'pickup');
      // lock-on aiming (Settings): a flick of the right stick (or R3) moves the lock to the next target. Free aim:
      // the stick just aims
      const rx = axis(2), lockOn = !!G.aimAssist, flick = lockOn && this.padAim && Math.abs(rx) > 0.85 && !this.flicked;
      this.flicked = this.padAim && Math.abs(rx) > 0.5;
      if (flick || (lockOn && this.padAim && tap(R3))) I.pressed.add('nextTarget');
      else if (tap(R3) && !buttons[L3]) G.brothers.cam.yaw = G.brothers.me.heading + Math.PI;
      // D-pad right with a drone in the bag: fly it (drone.js); otherwise left / right swing the camera round
      // (v1.4.1) otherwise D-pad right picks up / grabs (GTA V's interact) and the left swings the camera round
      if (tap(RIGHT) && G.shipment?.active && G.shipment.streaks?.ready.length) G.shipment.streaks.use();   // (v1.5.7: a killstreak)
      else if (tap(RIGHT) && G.drone?.kit()) G.drone.deploy();
      else if (tap(RIGHT)) I.pressed.add('pickup');
      else if (tap(LEFT)) G.brothers.cam.yaw -= Math.PI / 2;
    }
    this.previous = buttons;
  }
  // the mod shop (v0.89): D-pad / left stick move (held: repeat), Cross preview → buy / open, Circle back, Triangle
  // camera angle, Square spin, right stick orbit, L2 / R2 zoom, L1 / R1 jump eight items, Options leave
  garagePad(dt, pad, tap, axis, buttons) {
    const Gr = this.G.garage;
    const sx = axis(0), sy = axis(1);
    let dir = tap(UP) ? [0, -1] : tap(DOWN) ? [0, 1] : tap(LEFT) ? [-1, 0] : tap(RIGHT) ? [1, 0] : null;
    const held = buttons[UP] ? [0, -1] : buttons[DOWN] ? [0, 1] : buttons[LEFT] ? [-1, 0] : buttons[RIGHT] ? [1, 0] : Math.hypot(sx, sy) > 0.6 ? (Math.abs(sx) > Math.abs(sy) ? [Math.sign(sx), 0] : [0, Math.sign(sy)]) : null;
    if (!dir && held) {
      const key = held.join(); this.rep -= dt;
      if (key !== this.lastDir) { dir = (buttons[UP] || buttons[DOWN] || buttons[LEFT] || buttons[RIGHT]) ? null : held; this.rep = 0.38; this.lastDir = key; }
      else if (this.rep <= 0) { dir = held; this.rep = 0.09; }
    } else if (!held) this.lastDir = null;
    if (dir) Gr.padMove(dir[0], dir[1]);
    if (tap(L1)) Gr.padMove(0, -8, true); if (tap(R1)) Gr.padMove(0, 8, true);
    if (tap(X)) Gr._activate(Gr.hi);
    else if (tap(O)) Gr._back();
    else if (tap(OPT) || tap(PS)) Gr.exitShop();
    if (tap(TRI)) Gr._cycleCamPreset();
    if (tap(SQ)) { Gr.autoOrbit = !Gr.autoOrbit; Gr._renderPanel(); }
    const rx = axis(2), ry = axis(3);
    if (Math.abs(rx) > 0.05 || Math.abs(ry) > 0.05) { Gr.autoOrbit = false; Gr.orbitYaw -= rx * dt * 2.2; Gr.orbitPitch = Math.max(0.05, Math.min(0.58, Gr.orbitPitch + ry * dt * 1.2)); }
    const zoom = (pad.buttons[L2]?.value || 0) - (pad.buttons[R2]?.value || 0);
    if (Math.abs(zoom) > 0.05) Gr.orbitDist = Math.max(3.5, Math.min(13, Gr.orbitDist + zoom * dt * 4));
    if (tap(R3) || tap(PAD)) Gr.toggleMenu();   // (v0.91) R3 / touchpad: hide the menu to see the whole car
  }
  // the panel the controller is in, if any (topmost first)
  panel() {
    const G = this.G, H = G.hud, M = H.menu, vis = e => e && e.isConnected && !e.hidden && e.getClientRects().length > 0;   // (fixed panels have no offsetParent)
    const tv = document.getElementById('homeTV');
    if (vis(tv)) return tv;
    if (G.interiors?.food?.panel) return G.interiors.food.panel;
    if (!M.el.hidden) return M.el;
    if (!H.el('map').hidden) return H.el('map');
    if (!H.el('dev').hidden) return H.el('dev');
    const other = [...document.querySelectorAll('[data-pad="menu"]')].find(vis);
    return other || null;
  }
  // move between the panel's buttons in the direction pushed (D-pad, or the left stick with repeat)
  menu(dt, panel, pad, tap, axis) {
    const G = this.G, H = G.hud, M = H.menu, isMap = panel === H.el('map');
    // (v0.97) the Road Atlas has its own controls: a cursor, the legend, the cards (atlasUI.js)
    if (isMap) { H.atlasUI.pad(dt, tap, axis, n => pad.buttons[n]?.value || 0); return; }
    const list = [...panel.querySelectorAll('button,select,input,[tabindex]')].filter(e => e.offsetWidth && !e.disabled);
    let el = list.includes(document.activeElement) ? document.activeElement : null;
    // a panel that has just opened (or changed its buttons) starts on its first button
    if (!el && list.length && !isMap) { this.focus(list[0]); el = list[0]; }
    const sx = isMap ? 0 : axis(0), sy = isMap ? 0 : axis(1);
    let dir = tap(UP) ? [0, -1] : tap(DOWN) ? [0, 1] : tap(LEFT) ? [-1, 0] : tap(RIGHT) ? [1, 0] : null;
    if (!dir && Math.hypot(sx, sy) > 0.6) {
      const d = Math.abs(sx) > Math.abs(sy) ? [Math.sign(sx), 0] : [0, Math.sign(sy)], key = d.join();
      this.rep -= dt;
      if (key !== this.lastDir || this.rep <= 0) { dir = d; this.rep = key !== this.lastDir ? 0.38 : 0.12; this.lastDir = key; }
    } else if (!dir) { this.lastDir = null; }
    if (el?.tagName === 'SELECT' && dir && dir[1] === 0) {
      el.selectedIndex = (el.selectedIndex + dir[0] + el.length) % el.length; el.dispatchEvent(new Event('change')); dir = null;
    }
    if (dir) {
      const next = el ? this.nearest(el, list, dir) : list[0];
      if (next && next !== el) { this.focus(next); G.haptics?.tick(); }
    }
    el = list.includes(document.activeElement) ? document.activeElement : null;
    if (tap(X)) { (el || list[0])?.click(); G.haptics?.select(); }
    if (tap(O)) {
      if (panel === M.el) { const back = [...M.el.querySelectorAll('.menuBack')].find(b => b.offsetWidth); if (back) back.click(); else M.close(); }   // (v1.4.1: the open page's Back, not its first button)
      else if (panel === H.el('dev')) H.toggleDev();
      else if (panel === G.interiors?.food?.panel) G.interiors.food.close();
      else {
        const back = list.find(b => /^(Back|TV menu|Return to console|Leave|Close|Cancel)$/i.test(b.textContent.trim())) || list.find(b => /^(Stand up|Turn TV off)$/i.test(b.textContent.trim()));
        back?.click();
      }
    }
    if (panel === H.el('dev') && (tap(L1) || tap(R1))) H.devMenu.step(tap(L1) ? -1 : 1);   // (tabs)
    // (v1.4.1) the right stick scrolls a long page (the Controls list, settings): the panel, or what scrolls inside it
    const ry = axis(3);
    if (Math.abs(ry) > 0.25) { let s = el || panel; while (s && s !== panel && !(s.scrollHeight > s.clientHeight + 4)) s = s.parentElement; (s && s.scrollHeight > s.clientHeight + 4 ? s : panel).scrollBy?.(0, Math.sign(ry) * (Math.abs(ry) - 0.25) * 1400 * dt); }
  }
  nearest(from, list, [dx, dy]) {
    const r = from.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let best = null, bs = Infinity;
    for (const e of list) {
      if (e === from) continue;
      const q = e.getBoundingClientRect(), ex = q.left + q.width / 2 - cx, ey = q.top + q.height / 2 - cy;
      const along = ex * dx + ey * dy, across = Math.abs(ex * dy - ey * dx);
      if (along <= 4) continue;
      const s = along + across * 2.2;
      if (s < bs) { bs = s; best = e; }
    }
    // nothing that way: wrap round to the far end of the row or column
    if (!best) { const far = list.filter(e => e !== from).sort((a, b) => { const A = a.getBoundingClientRect(), B = b.getBoundingClientRect(); return ((A.left - B.left) * dx + (A.top - B.top) * dy); }); best = far[0] || null; }
    return best;
  }
  focus(el) {
    document.querySelectorAll('.pad-focus').forEach(e => e.classList.remove('pad-focus'));
    el.classList.add('pad-focus'); el.focus({ preventScroll: false }); el.scrollIntoView?.({ block: 'nearest' });
  }
  // the weapon wheel: whichever weapon the stick points at lights up; letting go of L1 (or Cross) takes it
  wheel(tap, up, axis, buttons) {
    const G = this.G, H = G.hud, ring = H.el('wpnWheel').querySelector('.ring'), btns = [...ring.querySelectorAll('button')];
    let x = axis(2), y = axis(3); if (Math.hypot(x, y) < 0.5) { x = axis(0); y = axis(1); }
    if (Math.hypot(x, y) > 0.5) {
      const a = Math.atan2(y, x), r = ring.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let best = null, bd = 9;
      for (const b of btns) { const q = b.getBoundingClientRect(), ba = Math.atan2(q.top + q.height / 2 - cy, q.left + q.width / 2 - cx), d = Math.abs(Math.atan2(Math.sin(ba - a), Math.cos(ba - a))); if (d < bd) { bd = d; best = b; } }
      if (best && best !== this.wheelPick) {
        this.wheelPick = best; H.wheelFocus(best); G.haptics?.tick();
      }
    }
    const take = () => { if (this.wheelPick) { G.combat?.select(this.wheelPick.dataset.k || null); G.haptics?.select(); } H.toggleWheel(false); this.wheelPick = null; };
    if (up(L1) || tap(X)) take();
    else if (tap(O)) { H.toggleWheel(false); this.wheelPick = null; }
  }
  // ---- a pointer for the games on canvases and in the console (left stick moves it, Cross clicks and drags)
  showCursor(on) {
    let c = this.cursorEl;
    if (!on) { if (c) c.hidden = true; return; }
    if (!c) { c = this.cursorEl = document.createElement('div'); c.id = 'padCursor'; document.body.append(c); }
    c.hidden = false; c.style.transform = `translate(${this.cur.x}px,${this.cur.y}px)`;
  }
  pointer(dt, pad, tap, up, axis, frame, pub) {
    const cur = this.cur, sp = 900 * dt, lx = axis(0), ly = axis(1);
    cur.x = Math.max(0, Math.min(innerWidth - 1, cur.x + Math.sign(lx) * lx * lx * sp + (pad.buttons[RIGHT]?.pressed && !frame ? sp * 0.4 : 0) - (pad.buttons[LEFT]?.pressed && !frame ? sp * 0.4 : 0)));
    cur.y = Math.max(0, Math.min(innerHeight - 1, cur.y + Math.sign(ly) * ly * ly * sp + (pad.buttons[DOWN]?.pressed && !frame ? sp * 0.4 : 0) - (pad.buttons[UP]?.pressed && !frame ? sp * 0.4 : 0)));
    this.showCursor(true);
    // where the pointer is: inside the console's page, or on the main page
    let doc = document, win = window, px = cur.x, py = cur.y;
    if (frame) {
      const r = frame.getBoundingClientRect();
      if (cur.x >= r.left && cur.x < r.right && cur.y >= r.top && cur.y < r.bottom && frame.contentDocument) { doc = frame.contentDocument; win = frame.contentWindow; px = cur.x - r.left; py = cur.y - r.top; }
    }
    const target = doc.elementFromPoint(px, py) || doc.body;
    const fire = (type, el = target) => {
      const P = win.PointerEvent || win.MouseEvent, o = { bubbles: true, cancelable: true, composed: true, clientX: px, clientY: py, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: cur.down ? 1 : 0, view: win };
      if (el.setPointerCapture && !el._padCap) { el._padCap = true; const real = el.setPointerCapture; el.setPointerCapture = id => { try { real.call(el, id); } catch {} }; }
      el.dispatchEvent(new P('pointer' + type, o));
      el.dispatchEvent(new win.MouseEvent('mouse' + type, o));
    };
    if (tap(X)) { cur.down = true; cur.el = target; fire('down'); if (target.focus) target.focus(); }
    else if (cur.down && (lx || ly)) fire('move', cur.el && cur.el.isConnected ? cur.el : target);
    if (up(X) && cur.down) {
      cur.down = false; const el = cur.el && cur.el.isConnected ? cur.el : target; fire('up', el);
      if (el === target || el.contains?.(target)) target.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true, clientX: px, clientY: py, view: win }));
      this.G.haptics?.tick();
    }
    // keys for the console games (the football manager plays by Enter and Escape and the arrows)
    if (frame?.contentDocument) for (const [b, [key, code]] of Object.entries(KEYS)) {
      const n = +b, d = frame.contentDocument, t = d.activeElement || d.body;
      if (tap(n)) t.dispatchEvent(new frame.contentWindow.KeyboardEvent('keydown', { key, keyCode: code, which: code, bubbles: true }));
      if (up(n)) t.dispatchEvent(new frame.contentWindow.KeyboardEvent('keyup', { key, keyCode: code, which: code, bubbles: true }));
    }
    // the right stick scrolls whatever's under the pointer
    const sy = axis(3);
    if (Math.abs(sy) > 0.2) { let s = target; while (s && s !== doc.body && !(s.scrollHeight > s.clientHeight + 4)) s = s.parentElement; (s || doc.scrollingElement)?.scrollBy?.(0, sy * 900 * dt); }
    // Options: back out of the game
    if (tap(OPT) || tap(PS)) {
      if (frame) [...document.querySelectorAll('#homeTV button')].find(b => /Return to console/.test(b.textContent))?.click();
      else pub?.querySelector('.gp-x')?.click();
    }
  }
  actions(dt){
    const G=this.G,B=G.brothers,a=B.actor[B.active],me=B.me,I=G.input;
    // (v1.1.4) on a board (boards.js) its own jump, tricks and grabs take the buttons
    if(G.boards?.riding||G.boat?.driving)return;   // (v1.4.9: at a boat's helm, the pedals and the wheel only)
    if(G.droneHud?.askEl&&!G.droneHud.askEl.hidden){I.consume('jump');I.consume('hit');I.consume('pickup');this.hitPressed=false;this.hitHeld=false;return;}   // (v1.7.9: the drone's launch card has the buttons)
    // (v0.99.5) on foot, Space jumps too (it's the handbrake in a car)
    const jump=I.consume('jump')||(!me.vehicle&&I.consume('brake')),hit=I.consume('hit');I.consume('pickup');
    // Hit punches, slashes or fires (combat.js); held, it keeps an automatic firing
    this.hitPressed=hit&&!me.vehicle&&!me.swimming;this.hitHeld=!me.vehicle&&!me.swimming&&(I.held.has('hit')||this.padFire);   // (v1.6.2: not swimming)
    if(me.vehicle){
      this.hitPressed=hit;this.hitHeld=I.held.has('hit')||this.padFire;return;
    }
    // a real jump, a vault, a grab at a wall (parkour.js); indoors, the old hop on the spot
    if(jump && !me.swimming && !G.parkour?.jump() && !(a.jumpTime>0))a.jumpTime=.68;
    if(a.jumpTime>0){a.jumpTime=Math.max(0,a.jumpTime-dt);const t=1-a.jumpTime/.68;a.y=me.y+3.2*t*(1-t);}
  }
}
