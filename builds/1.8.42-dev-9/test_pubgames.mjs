import fs from "fs";

const scratch = ".";
const code = fs.readFileSync(`${scratch}/pubgames_improved.js`, "utf8");
const aStart = code.indexOf("aL=class{");
const aEnd = code.indexOf("var uZt=");
const slice = code.slice(aStart, aEnd);

const makeCtx2D = () => ({
  save(){}, restore(){}, translate(){}, rotate(){}, scale(){}, beginPath(){}, closePath(){},
  moveTo(){}, lineTo(){}, arc(){}, arcTo(){}, quadraticCurveTo(){}, bezierCurveTo(){}, ellipse(){}, rect(){}, roundRect(){}, fill(){}, stroke(){},
  fillRect(){}, strokeRect(){}, clearRect(){}, fillText(){}, strokeText(){}, setLineDash(){},
  createRadialGradient: () => ({ addColorStop(){} }),
  createLinearGradient: () => ({ addColorStop(){} }),
  measureText: () => ({ width: 20 }),
  setTransform(){}, clip(){}, drawImage(){}
});

const makeEl = (tag = "div") => {
  const el = {
    tagName: tag.toUpperCase(),
    id: "", className: "", innerHTML: "", textContent: "", hidden: false, disabled: false,
    dataset: {}, children: [], style: {}, width: 800, height: 600,
    clientWidth: 800, clientHeight: 600, _parent: null,
    get firstChild(){ return this.children[0]; },
    get lastChild(){ return this.children[this.children.length - 1]; },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
    getContext: () => makeCtx2D(),
    setPointerCapture(){},
    classList: {
      _s: new Set(),
      add(...a){ a.forEach(x => this._s.add(x)); },
      remove(...a){ a.forEach(x => this._s.delete(x)); },
      toggle(x, v){ v ? this._s.add(x) : this._s.delete(x); },
      contains(x){ return this._s.has(x); }
    },
    append(...a){ for (const x of a) if (x && typeof x === "object") { x._parent = el; el.children.push(x); } },
    appendChild(x){ if (x && typeof x === "object") { x._parent = el; el.children.push(x); } return x; },
    remove(){ if (el._parent) { const i = el._parent.children.indexOf(el); if (i >= 0) el._parent.children.splice(i, 1); } },
    addEventListener(){}, removeEventListener(){},
    querySelector(sel){
      if (sel === "canvas") return el._cv ||= makeEl("canvas");
      return makeEl();
    },
    querySelectorAll(){ return []; },
    focus(){}
  };
  return el;
};

let fakeNow = 10000; // ms
const pendingTimers = [];
const syncTimeout = (fn) => { pendingTimers.push(fn); return pendingTimers.length; };
const flushTimers = () => { while (pendingTimers.length) pendingTimers.shift()(); };

globalThis.document = {
  createElement: (t) => makeEl(t),
  getElementById: () => null,
  body: makeEl("body"),
  head: makeEl("head"),
  hidden: false
};
globalThis.window = {
  addEventListener(){}, removeEventListener(){}, devicePixelRatio: 1,
  innerWidth: 800, innerHeight: 600
};
globalThis.devicePixelRatio = 1;
globalThis.requestAnimationFrame = () => 1;
globalThis.cancelAnimationFrame = () => {};
globalThis.performance = { now: () => fakeNow };

const wrapped = `
const Vgt = ["Baz", "Bev", "Tommo", "Jan", "Wayne"];
const Ga = (x, a, b) => Math.max(a, Math.min(b, x));
const He = (p) => p?.cash ?? 0;
const dh = (v) => "£" + (Math.round(v * 100) / 100).toFixed(2).replace(/\\.00$/, "");
const BF = () => true;
const badge28 = () => {};
const ltt = () => 0; // deterministic zero-jitter Gaussian for exact unit testing
const setTimeout = _syncTimeout;
var aL;
${slice}
return { aL, ctt, htt, dtt, utt, Qgt, oZt };
`;

const { aL, ctt, dtt, utt, oZt } = new Function("_syncTimeout", wrapped)(syncTimeout);

function makeMockG() {
  return {
    _fps: 60,
    brothers: { me: { cash: 250, x: 0, y: 0, z: 0 } },
    audio: { tap(){}, play(){}, raceGo(){}, raceFinish(){}, checkpoint(){} },
    hud: { toast(){}, banner(){} },
    input: { release(){} },
    save: { now(){} },
    time: 10
  };
}

// ======================================================
// 1. DARTS TESTS (301 double-out/bust, Bull Blitz scoreAt fix, Around the Clock 1->20->Bull)
// ======================================================
{
  const G = makeMockG();
  const host = new aL(G);
  host.frame("Darts");

  // 301 bust test: rem=10, throw at single 20 -> bust restores rem=10
  let d = host.game = new ctt(host, "Baz", 20, "301");
  d.rem[0] = 10;
  d.turnStart = 10;
  const [s20x, s20y] = oZt("S20");
  d.throwAt(s20x, s20y, 0); // single 20 > 10 => bust!
  flushTimers();
  if (d.rem[0] !== 10) throw new Error(`Expected bust to restore rem to 10, got ${d.rem[0]}`);

  // 301 double-out win: rem=50, hit Bull (0, 0) -> wins!
  d = host.game = new ctt(host, "Baz", 20, "301");
  d.rem[0] = 50;
  d.turnStart = 50;
  d.throwAt(0, 0, 0);
  flushTimers();
  if (d.rem[0] !== 0 || !d.over) throw new Error(`Expected 50 bull checkout win, rem=${d.rem[0]} over=${d.over}`);

  // Bull Blitz scoreAt() fix: inner bull = 50, outer bull = 25, inner ring = 10, outer = 5, miss = 0
  d = host.game = new ctt(host, "Baz", 0, "blitz");
  const sBull = d.scoreAt(0, 0);
  const sOuter = d.scoreAt(10, 0);
  const sInner = d.scoreAt(60, 0);
  const sMiss = d.scoreAt(185, 0);
  if (sBull.s !== 50 || sOuter.s !== 25 || sInner.s !== 10 || sMiss.s !== 0) {
    throw new Error(`Bull Blitz scoreAt broken: ${JSON.stringify([sBull, sOuter, sInner, sMiss])}`);
  }

  // Around the Clock 1 -> 20 -> Bull (21) -> Win!
  d = host.game = new ctt(host, "Baz", 5, "clock");
  if (d.clockTarget[0] !== 1) throw new Error(`Clock should start at 1, got ${d.clockTarget[0]}`);
  for (let tgt = 1; tgt <= 20; tgt++) {
    const [tx, ty] = oZt("S" + tgt);
    d.turn = 0;
    d.thrown = [];
    d.throwAt(tx, ty, 0);
    flushTimers();
    if (d.clockTarget[0] !== tgt + 1) {
      throw new Error(`Clock failed to advance from ${tgt} to ${tgt + 1} (got ${d.clockTarget[0]})`);
    }
  }
  d.turn = 0;
  d.thrown = [];
  d.throwAt(0, 0, 0); // Hit Bull (target 21)
  flushTimers();
  if (!d.over) throw new Error("Around the Clock did not win after hitting Bull!");
  d.frame(10.1);
  host.close();
  console.log("  [PASS] Darts: 301 bust/double-out, Bull Blitz scoreAt, Around the Clock 1->20->Bull, render OK");
}

// ======================================================
// 2. POOL TESTS (Real UK 8-ball 2-visits, Ball-in-Hand, Speed Clearance)
// ======================================================
{
  const G = makeMockG();
  const host = new aL(G);
  host.frame("Pool");

  // UK 8-ball: Player scratches white -> opponent gets 2 visits!
  let p = host.game = new dtt(host, "Baz", 20, "8ball");
  if (p.visits !== 1) throw new Error(`Expected initial visits=1, got ${p.visits}`);
  p.turn = 0; p.shooter = 0;
  p.sim.balls[0].in = true;
  p.sim.potted = [p.sim.balls[0]];
  p.sim.first = null;
  p.settle();
  if (p.turn !== 1 || p.visits !== 2) {
    throw new Error(`Expected opponent turn=1 with 2 visits on scratch, got turn=${p.turn}, visits=${p.visits}`);
  }
  if (p.sim.balls[0].in) throw new Error("Cue ball was not respotted after scratch!");

  // Rival scratches -> player gets turn=0, visits=2, ballInHand=true!
  p.turn = 1; p.shooter = 1;
  p.visits = 1;
  p.sim.balls[0].in = true;
  p.sim.potted = [p.sim.balls[0]];
  p.sim.first = null;
  p.settle();
  if (p.turn !== 0 || p.visits !== 2 || !p.ballInHand) {
    throw new Error(`Expected player turn=0, visits=2, ballInHand=true; got turn=${p.turn}, visits=${p.visits}, bih=${p.ballInHand}`);
  }
  // Take 1st of 2 visits without potting -> stays player's turn with visits=1!
  p.ballInHand = false; p.shooter = 0;
  p.sim.potted = [];
  p.sim.first = p.sim.balls[1];
  p.settle();
  if (p.turn !== 0 || p.visits !== 1) {
    throw new Error(`Expected player to keep 2nd visit (visits=1), got turn=${p.turn}, visits=${p.visits}`);
  }
  p.frame(10.1);

  // Speed Clearance solo mode
  p = host.game = new dtt(host, "Baz", 0, "speed");
  if (!p.speedMode) throw new Error("Speed Clearance mode did not activate");
  p.frame(10.0);
  p.frame(10.5);
  if (!(p.speedClock > 0)) throw new Error("Speed Clearance timer not advancing");
  const blackBall = p.sim.balls.find(b => b.c === "black");
  for (let i = 1; i < p.sim.balls.length; i++) p.sim.balls[i].in = true;
  p.shooter = 0;
  p.sim.potted = [blackBall];
  p.sim.first = blackBall;
  p.settle();
  if (!p.over) throw new Error("Speed Clearance did not complete when all 15 balls potted");
  host.close();
  console.log("  [PASS] Pool: UK 8-ball 2-visits on foul, Ball-in-Hand, Speed Clearance, render OK");
}

// ======================================================
// 3. FRUIT MACHINE TESTS (£1/£2/£5 stakes, Real Skill-Stop Gamble, Take Half, 3x★ Free Spins)
// ======================================================
{
  const G = makeMockG();
  const host = new aL(G);
  host.frame("Fruit machine");
  const f = host.game = new utt(host);

  // Stake cycle: £1 -> £2 -> £5 -> £1
  if (f.stake !== 1) throw new Error(`Expected initial stake=1, got ${f.stake}`);
  f.cycleStake();
  if (f.stake !== 2) throw new Error(`Expected stake=2, got ${f.stake}`);
  f.cycleStake();
  if (f.stake !== 5) throw new Error(`Expected stake=5, got ${f.stake}`);

  // Real Skill-Stop Gamble: litDouble is floor((now - t0) * 6.8) % 2 === 1
  f.mode = "win";
  f.bank = 10;
  fakeNow = 10000;
  f.startGamble();
  // Advance to 10000 + 200ms => (0.2 * 6.8 = 1.36) -> floor=1 -> odd -> DOUBLE LIT!
  fakeNow = 10200;
  f.stopGamble();
  if (f.bank !== 20 || f.mode !== "win") {
    throw new Error(`Skill-stop on LIT DOUBLE should double £10->£20, got bank=${f.bank} mode=${f.mode}`);
  }
  // Now test DARK lamp: advance to 10000 + 50ms => (0.05 * 6.8 = 0.34) -> floor=0 -> even -> LOSE!
  fakeNow = 10000;
  f.startGamble();
  fakeNow = 10050;
  f.stopGamble();
  if (f.bank !== 0) {
    throw new Error(`Skill-stop on DARK lamp should lose bank to 0, got ${f.bank}`);
  }

  // Take Half banking
  const cashBefore = G.brothers.me.cash;
  f.mode = "win";
  f.bank = 20;
  f.takeHalf();
  if (f.bank !== 10 || G.brothers.me.cash !== cashBefore + 10) {
    throw new Error(`Take Half broken: bank=${f.bank}, cashDelta=${G.brothers.me.cash - cashBefore}`);
  }

  // 3x Star awards 5 Free 2x Super Spins!
  for (let i = 0; i < 3; i++) {
    const idx = f.strips[i].indexOf("★");
    if (idx < 0) throw new Error(`Star missing from strip ${i}`);
    f.reels[i].pos = idx;
  }
  f.freeSpins = 0;
  f.bank = 0;
  f.mode = "spin";
  f.result();
  if (f.freeSpins !== 5) throw new Error(`3x Star should award 5 free spins, got ${f.freeSpins}`);
  f.frame(10.5);
  host.close();
  console.log("  [PASS] Fruit Machine: £1/£2/£5 stakes, real skill-stop Gamble, Take Half, 3x★ Free 2x Spins, render OK");
}

console.log("\nALL PUB MINI-GAMES SIMULATION TESTS PASSED!");
